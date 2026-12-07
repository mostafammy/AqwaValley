import { TRPCError } from "@trpc/server";

import type { DBConnection } from "~/server/db";
import { DOWNLOAD_LINK_TTL_SECONDS } from "./constants";
import {
  CsvExportStrategy,
  ExportEngine,
  PdfExportStrategy,
  XlsxExportStrategy,
} from "./exporters";
import { buildReportFingerprint } from "./normalization";
import { ReportDataBuilder } from "./ReportDataBuilder";
import { addDaysUtc, ReportJobProcessor } from "./ReportJobProcessor";
import {
  type ArtifactStoragePort,
  defaultArtifactStoragePort,
  ReportJobRepository,
} from "./ReportJobRepository";
import type {
  ReportArtifactRow,
  ReportJobRow,
  ReportJobStatus,
  ReportRequestInput,
} from "./types";

function addDays(date: Date, days: number): Date {
  return addDaysUtc(date, days);
}

export interface ReportingOrchestratorDeps {
  exportEngine: ExportEngine;
  storage: ArtifactStoragePort;
  repository: ReportJobRepository;
  dataBuilder: ReportDataBuilder;
  processor: ReportJobProcessor;
}

export class ReportingOrchestrator {
  private readonly storage: ArtifactStoragePort;
  private readonly repository: ReportJobRepository;
  private readonly processor: ReportJobProcessor;

  constructor(
    private readonly db: DBConnection,
    deps: Partial<ReportingOrchestratorDeps> = {},
  ) {
    this.storage = deps.storage ?? defaultArtifactStoragePort;
    const exportEngine =
      deps.exportEngine ??
      new ExportEngine([
        new PdfExportStrategy(),
        new CsvExportStrategy(),
        new XlsxExportStrategy(),
      ]);
    this.repository =
      deps.repository ?? new ReportJobRepository(this.db, this.storage);
    const dataBuilder = deps.dataBuilder ?? new ReportDataBuilder(this.db);
    this.processor =
      deps.processor ??
      new ReportJobProcessor(
        this.repository,
        dataBuilder,
        exportEngine,
        this.storage,
      );
  }

  async requestReport(params: {
    actorId: string;
    input: ReportRequestInput;
  }): Promise<{ reportJobId: string; reused: boolean; status: ReportJobStatus }> {
    const fingerprint = buildReportFingerprint({
      reportType: params.input.reportType,
      parameters: params.input.parameters,
      scope: params.input.scope,
      timeRangeFrom: params.input.timeRangeFrom,
      timeRangeTo: params.input.timeRangeTo,
      granularity: params.input.granularity,
      snapshotId: params.input.snapshotId,
      templateVersion: params.input.templateVersion,
      policyVersion: params.input.policyVersion,
    });

    return this.repository.insertOrResolveJob({
      actorId: params.actorId,
      input: params.input,
      fingerprint,
    });
  }

  async processQueue(params: {
    actorId?: string;
    maxJobs: number;
  }): Promise<{ scanned: number; completed: number; failed: number }> {
    const queued = await this.repository.findQueuedJobs(params.maxJobs);

    let completed = 0;
    let failed = 0;

    for (const job of queued) {
      const outcome = await this.processor.processJob(job, params.actorId);
      if (outcome === "completed") completed += 1;
      else if (outcome === "failed") failed += 1;
    }

    return {
      scanned: queued.length,
      completed,
      failed,
    };
  }

  async listJobs(params: {
    actorId: string;
    actorRoles: string[];
    status?: ReportJobStatus;
    page: number;
    pageSize: number;
  }): Promise<{ items: ReportJobRow[]; total: number }> {
    return this.repository.listJobs(params);
  }

  async getJobWithArtifacts(jobId: string): Promise<{
    job: ReportJobRow;
    artifacts: ReportArtifactRow[];
  }> {
    return this.repository.getJobWithArtifacts(jobId);
  }

  async deleteJob(params: {
    jobId: string;
    actorId: string;
  }): Promise<void> {
    return this.repository.deleteJob(params);
  }

  async resolveDownload(params: {
    actorId: string;
    reportArtifactId: string;
  }): Promise<{ signedUrl: string; expiresAt: Date; contentType: string }> {
    const artifact = await this.repository.findReadyArtifact(
      params.reportArtifactId,
    );

    if (!artifact) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Report artifact is not available",
      });
    }

    if (artifact.expiresAt && artifact.expiresAt < new Date()) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Report artifact has expired",
      });
    }

    await this.repository.recordDownloadAudit({
      reportJobId: artifact.reportJobId,
      reportArtifactId: artifact.id,
      actorId: params.actorId,
      storageKey: artifact.storageKey,
    });

    const expiresAt = addDays(new Date(), 1);
    const presigned = await this.storage.createArtifactDownloadLink({
      storageKey: artifact.storageKey,
      expiresInSeconds: DOWNLOAD_LINK_TTL_SECONDS,
      contentType: artifact.contentType,
      filename: `${artifact.id}.${artifact.format}`,
    });

    return {
      signedUrl: presigned?.url ?? `/api/reports/download/${artifact.id}`,
      expiresAt: presigned?.expiresAt ?? expiresAt,
      contentType: artifact.contentType,
    };
  }
}
