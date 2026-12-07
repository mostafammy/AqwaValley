import { and, asc, desc, eq, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

import type { DBConnection } from "~/server/db";
import { reportArtifact, reportAuditLog, reportJob } from "~/server/db/schema";
import {
  ARTIFACT_DEFAULT_METADATA,
  MAX_QUEUE_BATCH_SIZE,
} from "./constants";
import { isPrivilegedReportRole } from "./ReportAccessPolicy";
import {
  createArtifactDownloadLink,
  deleteArtifact,
  persistArtifact,
} from "./storage";
import type {
  ReportArtifactRow,
  ReportFormat,
  ReportJobRow,
  ReportJobStatus,
  ReportRequestInput,
} from "./types";

export interface ArtifactStoragePort {
  persistArtifact: typeof persistArtifact;
  deleteArtifact: typeof deleteArtifact;
  createArtifactDownloadLink: typeof createArtifactDownloadLink;
}

export const defaultArtifactStoragePort: ArtifactStoragePort = {
  persistArtifact,
  deleteArtifact,
  createArtifactDownloadLink,
};

export class ReportJobRepository {
  constructor(
    private readonly db: DBConnection,
    private readonly storage: ArtifactStoragePort = defaultArtifactStoragePort,
  ) {}

  async insertOrResolveJob(params: {
    actorId: string;
    input: ReportRequestInput;
    fingerprint: { hash: string; canonical: unknown };
  }): Promise<{ reportJobId: string; reused: boolean; status: ReportJobStatus }> {
    const [created] = await this.db
      .insert(reportJob)
      .values({
        reportType: params.input.reportType,
        status: "queued",
        generationMode: params.input.generationMode,
        requestedBy: params.actorId,
        scopeType: params.input.scope.scopeType,
        scopeDistrictId: params.input.scope.districtId,
        scopeFarmId: params.input.scope.farmId,
        scopeUserId: params.input.scope.userId,
        timeRangeFrom: params.input.timeRangeFrom,
        timeRangeTo: params.input.timeRangeTo,
        granularity: params.input.granularity,
        parameterSchemaVersion: params.input.parameterSchemaVersion,
        normalizedParametersHash: params.fingerprint.hash,
        snapshotId: params.input.snapshotId,
        snapshotType: params.input.snapshotType,
        snapshotMetadata: {
          ...params.input.snapshotMetadata,
          requestedFormats: params.input.formats,
          normalizedParameters: params.fingerprint.canonical,
          parameters: params.input.parameters,
        },
        templateVersion: params.input.templateVersion,
        policyVersion: params.input.policyVersion,
        maskingRulesVersion: params.input.maskingRulesVersion,
      })
      .onConflictDoNothing({
        target: [
          reportJob.reportType,
          reportJob.normalizedParametersHash,
          reportJob.snapshotId,
          reportJob.templateVersion,
          reportJob.policyVersion,
        ],
      })
      .returning({ id: reportJob.id, status: reportJob.status });

    if (!created) {
      const existing = await this.db.query.reportJob.findFirst({
        where: and(
          eq(reportJob.reportType, params.input.reportType),
          eq(reportJob.normalizedParametersHash, params.fingerprint.hash),
          eq(reportJob.snapshotId, params.input.snapshotId),
          eq(reportJob.templateVersion, params.input.templateVersion),
          eq(reportJob.policyVersion, params.input.policyVersion),
        ),
        columns: { id: true, status: true },
      });

      if (!existing) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create or resolve report job",
        });
      }

      return {
        reportJobId: existing.id,
        reused: true,
        status: existing.status,
      };
    }

    await this.db.insert(reportAuditLog).values({
      reportJobId: created.id,
      actorId: params.actorId,
      actionType: "requested",
      details: {
        reportType: params.input.reportType,
        formats: params.input.formats,
        snapshotId: params.input.snapshotId,
      },
    });

    return { reportJobId: created.id, reused: false, status: created.status };
  }

  async findQueuedJobs(maxJobs: number): Promise<ReportJobRow[]> {
    return this.db.query.reportJob.findMany({
      where: eq(reportJob.status, "queued"),
      orderBy: [asc(reportJob.createdAt)],
      limit: Math.max(1, Math.min(MAX_QUEUE_BATCH_SIZE, maxJobs)),
    });
  }

  async claimQueuedJob(jobId: string): Promise<boolean> {
    const updated = await this.db
      .update(reportJob)
      .set({
        status: "processing",
        startedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(reportJob.id, jobId), eq(reportJob.status, "queued")))
      .returning({ id: reportJob.id });

    return updated.length > 0;
  }

  async upsertReadyArtifact(params: {
    reportJobId: string;
    format: ReportFormat;
    storageKey: string;
    contentType: string;
    fileSizeBytes: number;
    outputHash: string;
    readyAt: Date;
    expiresAt: Date;
  }): Promise<void> {
    const sharedSet = {
      status: "ready" as const,
      storageKey: params.storageKey,
      contentType: params.contentType,
      fileSizeBytes: params.fileSizeBytes,
      outputHash: params.outputHash,
      metadata: { ...ARTIFACT_DEFAULT_METADATA },
      readyAt: params.readyAt,
      expiresAt: params.expiresAt,
    };

    await this.db
      .insert(reportArtifact)
      .values({
        reportJobId: params.reportJobId,
        format: params.format,
        ...sharedSet,
      })
      .onConflictDoUpdate({
        target: [reportArtifact.reportJobId, reportArtifact.format],
        set: sharedSet,
      });
  }

  async finalizeJob(params: {
    jobId: string;
    status: "completed" | "partial_failed" | "failed";
    errorDetail: string | null;
    actorId?: string;
    actionType: string;
    auditDetails: Record<string, unknown>;
  }): Promise<void> {
    await this.db
      .update(reportJob)
      .set({
        status: params.status,
        completedAt: new Date(),
        updatedAt: new Date(),
        errorDetail: params.errorDetail,
      })
      .where(eq(reportJob.id, params.jobId));

    await this.db.insert(reportAuditLog).values({
      reportJobId: params.jobId,
      actorId: params.actorId ?? null,
      actionType: params.actionType,
      details: params.auditDetails,
    });
  }

  async cleanupArtifactsForJob(
    reportJobId: string,
    connection: DBConnection = this.db,
  ): Promise<void> {
    const artifacts = await connection.query.reportArtifact.findMany({
      where: eq(reportArtifact.reportJobId, reportJobId),
      columns: { storageKey: true },
    });

    for (const artifact of artifacts) {
      try {
        await this.storage.deleteArtifact(artifact.storageKey);
      } catch {
        // Best-effort file cleanup; DB cleanup below is authoritative.
      }
    }

    await connection
      .delete(reportArtifact)
      .where(eq(reportArtifact.reportJobId, reportJobId));
  }

  async listJobs(params: {
    actorId: string;
    actorRoles: string[];
    status?: ReportJobStatus;
    page: number;
    pageSize: number;
  }): Promise<{ items: ReportJobRow[]; total: number }> {
    const conditions = [];

    if (params.status) conditions.push(eq(reportJob.status, params.status));
    if (!isPrivilegedReportRole(params.actorRoles)) {
      conditions.push(eq(reportJob.requestedBy, params.actorId));
    }

    const whereClause = conditions.length ? and(...conditions) : undefined;

    const [items, totalRows] = await Promise.all([
      this.db.query.reportJob.findMany({
        where: whereClause,
        orderBy: [desc(reportJob.createdAt)],
        limit: params.pageSize,
        offset: (params.page - 1) * params.pageSize,
      }),
      this.db
        .select({ count: sql<number>`count(*)` })
        .from(reportJob)
        .where(whereClause),
    ]);

    return {
      items,
      total: Number(totalRows[0]?.count ?? 0),
    };
  }

  async getJobWithArtifacts(jobId: string): Promise<{
    job: ReportJobRow;
    artifacts: ReportArtifactRow[];
  }> {
    const job = await this.db.query.reportJob.findFirst({
      where: eq(reportJob.id, jobId),
    });

    if (!job) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Report job not found",
      });
    }

    const artifacts = await this.db.query.reportArtifact.findMany({
      where: eq(reportArtifact.reportJobId, jobId),
      orderBy: [asc(reportArtifact.createdAt)],
    });

    return { job, artifacts };
  }

  async deleteJob(params: { jobId: string; actorId: string }): Promise<void> {
    await this.db.transaction(async (tx) => {
      await this.cleanupArtifactsForJob(params.jobId, tx);

      await tx.delete(reportJob).where(eq(reportJob.id, params.jobId));

      await tx.insert(reportAuditLog).values({
        reportJobId: null,
        actorId: params.actorId,
        actionType: "job_deleted",
        details: {
          deletedJobId: params.jobId,
        },
      });
    });
  }

  async findReadyArtifact(
    reportArtifactId: string,
  ): Promise<ReportArtifactRow | undefined> {
    return this.db.query.reportArtifact.findFirst({
      where: and(
        eq(reportArtifact.id, reportArtifactId),
        eq(reportArtifact.status, "ready"),
      ),
    });
  }

  async recordDownloadAudit(params: {
    reportJobId: string;
    reportArtifactId: string;
    actorId: string;
    storageKey: string;
  }): Promise<void> {
    await this.db.insert(reportAuditLog).values({
      reportJobId: params.reportJobId,
      reportArtifactId: params.reportArtifactId,
      actorId: params.actorId,
      actionType: "download_link_issued",
      details: {
        storageKey: params.storageKey,
      },
    });
  }
}
