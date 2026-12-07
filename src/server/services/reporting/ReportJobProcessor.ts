import { logger } from "~/lib/logger";
import { ARTIFACT_RETENTION_DAYS } from "./constants";
import type { ExportEngine } from "./exporters";
import type { ReportDataBuilder } from "./ReportDataBuilder";
import type {
  ArtifactStoragePort,
  ReportJobRepository,
} from "./ReportJobRepository";
import {
  extractRequestedFormats,
  type ReportData,
  type ReportFormat,
  type ReportJobRow,
} from "./types";

export function addDaysUtc(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function generateReportStorageKey(params: {
  jobId: string;
  format: ReportFormat;
}): string {
  return `reports/${params.jobId}/${params.jobId}.${params.format}`;
}

export function resolveJobOutcome(params: {
  isPartialMode: boolean;
  successfulCount: number;
  failedFormats: Array<{ format: ReportFormat; reason: string }>;
}): {
  finalStatus: "completed" | "partial_failed" | "failed";
  errorDetail: string | null;
} {
  if (params.failedFormats.length === 0) {
    return { finalStatus: "completed", errorDetail: null };
  }

  const errorDetail = params.failedFormats
    .map((entry) => `${entry.format}: ${entry.reason}`)
    .join(" | ");

  if (params.isPartialMode && params.successfulCount > 0) {
    return { finalStatus: "partial_failed", errorDetail };
  }

  return { finalStatus: "failed", errorDetail };
}

export class ReportJobProcessor {
  constructor(
    private readonly repository: ReportJobRepository,
    private readonly dataBuilder: ReportDataBuilder,
    private readonly exportEngine: ExportEngine,
    private readonly storage: ArtifactStoragePort,
  ) {}

  async processJob(
    job: ReportJobRow,
    actorId?: string,
  ): Promise<"skipped" | "completed" | "failed"> {
    try {
      const claimed = await this.repository.claimQueuedJob(job.id);
      if (!claimed) return "skipped";

      const requestFormats = extractRequestedFormats(job.snapshotMetadata);
      const data = await this.dataBuilder.build({
        reportType: job.reportType,
        scopeType: job.scopeType,
        scopeDistrictId: job.scopeDistrictId,
        scopeFarmId: job.scopeFarmId,
        scopeUserId: job.scopeUserId,
        timeRangeFrom: job.timeRangeFrom,
        timeRangeTo: job.timeRangeTo,
      });

      const isPartialMode = job.generationMode === "partial";
      const now = new Date();
      const successfulFormats: ReportFormat[] = [];
      const failedFormats: Array<{ format: ReportFormat; reason: string }> = [];

      for (const format of requestFormats) {
        try {
          await this.exportAndPersistFormat({ job, format, data, now });
          successfulFormats.push(format);
        } catch (error) {
          const reason =
            error instanceof Error
              ? error.message
              : "Unknown artifact generation error";
          failedFormats.push({ format, reason });

          if (!isPartialMode) {
            await this.repository.cleanupArtifactsForJob(job.id);
            throw new Error(
              `Strict generation failed for format ${format}: ${reason}`,
            );
          }
        }
      }

      const { finalStatus, errorDetail } = resolveJobOutcome({
        isPartialMode,
        successfulCount: successfulFormats.length,
        failedFormats,
      });

      await this.repository.finalizeJob({
        jobId: job.id,
        status: finalStatus,
        errorDetail,
        actorId,
        actionType: finalStatus === "completed" ? "completed" : finalStatus,
        auditDetails: {
          requestedFormats: requestFormats,
          successfulFormats,
          failedFormats,
          generationMode: job.generationMode,
        },
      });

      return finalStatus === "failed" ? "failed" : "completed";
    } catch (error) {
      await this.recordUnhandledFailure(job.id, error, actorId);
      return "failed";
    }
  }

  private async exportAndPersistFormat(params: {
    job: ReportJobRow;
    format: ReportFormat;
    data: ReportData;
    now: Date;
  }): Promise<void> {
    const [result] = await this.exportEngine.exportMany({
      formats: [params.format],
      data: params.data,
      templateVersion: params.job.templateVersion,
      metadata: {
        reportJobId: params.job.id,
        snapshotId: params.job.snapshotId,
        policyVersion: params.job.policyVersion,
        maskingRulesVersion: params.job.maskingRulesVersion,
      },
    });

    if (!result) {
      throw new Error("Exporter did not return a result");
    }

    const storageKey = generateReportStorageKey({
      jobId: params.job.id,
      format: result.format,
    });
    const persisted = await this.storage.persistArtifact({
      storageKey,
      payload: result.payload,
      contentType: result.contentType,
    });

    await this.repository.upsertReadyArtifact({
      reportJobId: params.job.id,
      format: result.format,
      storageKey,
      contentType: result.contentType,
      fileSizeBytes: persisted.sizeBytes,
      outputHash: result.outputHash,
      readyAt: params.now,
      expiresAt: addDaysUtc(params.now, ARTIFACT_RETENTION_DAYS),
    });
  }

  private async recordUnhandledFailure(
    jobId: string,
    error: unknown,
    actorId?: string,
  ): Promise<void> {
    const message =
      error instanceof Error ? error.message : "Unknown report worker error";

    await this.repository.finalizeJob({
      jobId,
      status: "failed",
      errorDetail: message,
      actorId,
      actionType: "failed",
      auditDetails: { message },
    });

    logger.error({ err: error, reportJobId: jobId }, "Report job failed");
  }
}
