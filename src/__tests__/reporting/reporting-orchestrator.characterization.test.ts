import { TRPCError } from "@trpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DBConnection } from "~/server/db";
import type { ReportRequestInput } from "~/server/services/reporting/types";

const {
  mockPersistArtifact,
  mockDeleteArtifact,
  mockCreateDownloadLink,
  mockExportMany,
  mockLogger,
} = vi.hoisted(() => ({
  mockPersistArtifact: vi.fn(),
  mockDeleteArtifact: vi.fn(),
  mockCreateDownloadLink: vi.fn(),
  mockExportMany: vi.fn(),
  mockLogger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));

vi.mock("~/server/services/reporting/storage", () => ({
  persistArtifact: mockPersistArtifact,
  deleteArtifact: mockDeleteArtifact,
  createArtifactDownloadLink: mockCreateDownloadLink,
}));

vi.mock("~/server/services/reporting/exporters", () => ({
  PdfExportStrategy: class {},
  CsvExportStrategy: class {},
  XlsxExportStrategy: class {},
  ExportEngine: class {
    exportMany = mockExportMany;
  },
}));

vi.mock("~/lib/logger", () => ({
  logger: mockLogger,
}));

import { ReportingOrchestrator } from "~/server/services/reporting/ReportingOrchestrator";

type Row = Record<string, unknown>;

class SelectChain<T = Row[]> {
  constructor(private readonly result: T) {}
  from() {
    return this;
  }
  leftJoin() {
    return this;
  }
  where() {
    return this;
  }
  orderBy() {
    return this;
  }
  limit() {
    return Promise.resolve(this.result);
  }
  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return Promise.resolve(this.result).then(onfulfilled, onrejected);
  }
}

function makeBaseInput(
  overrides: Partial<ReportRequestInput> = {},
): ReportRequestInput {
  return {
    reportType: "user_activity",
    formats: ["pdf"],
    generationMode: "strict",
    granularity: "monthly",
    scope: { scopeType: "global" },
    parameterSchemaVersion: "report-params-v1",
    templateVersion: "v1",
    policyVersion: "policy-current",
    maskingRulesVersion: "masking-current",
    snapshotId: "snap-1",
    snapshotType: "logical",
    parameters: {},
    ...overrides,
  };
}

function createMockDb(config: {
  insertReturning?: Row[];
  findFirstJob?: Row | undefined;
  findManyJobs?: Row[];
  findManyArtifacts?: Row[];
  findFirstArtifact?: Row | undefined;
  updateReturning?: Row[];
  selectResults?: Row[][];
} = {}) {
  const selectQueue = [...(config.selectResults ?? [])];
  const insertedValues: Row[] = [];
  const updatedSets: Row[] = [];
  const deletedTables: unknown[] = [];

  const makeInsert = () => ({
    values: vi.fn((val: Row | Row[]) => {
      const list = Array.isArray(val) ? val : [val];
      insertedValues.push(...list);
      return {
        onConflictDoNothing: vi.fn(() => ({
          returning: vi.fn(async () => config.insertReturning ?? []),
        })),
        onConflictDoUpdate: vi.fn(async () => undefined),
      };
    }),
  });

  const makeUpdate = () => ({
    set: vi.fn((val: Row) => {
      updatedSets.push(val);
      return {
        where: vi.fn(() => ({
          returning: vi.fn(async () => config.updateReturning ?? [{ id: "job-1" }]),
        })),
      };
    }),
  });

  const makeDelete = () => ({
    where: vi.fn(async () => {
      deletedTables.push("deleted");
      return undefined;
    }),
  });

  const baseDb = {
    insert: vi.fn(() => makeInsert()),
    update: vi.fn(() => makeUpdate()),
    delete: vi.fn(() => makeDelete()),
    select: vi.fn(() => new SelectChain(selectQueue.shift() ?? [])),
    query: {
      reportJob: {
        findFirst: vi.fn(async () => config.findFirstJob),
        findMany: vi.fn(async () => config.findManyJobs ?? []),
      },
      reportArtifact: {
        findFirst: vi.fn(async () => config.findFirstArtifact),
        findMany: vi.fn(async () => config.findManyArtifacts ?? []),
      },
    },
    transaction: vi.fn(async (cb: (tx: typeof baseDb) => Promise<void>) => {
      await cb(baseDb);
    }),
  };

  return {
    db: baseDb as unknown as DBConnection,
    raw: baseDb,
    insertedValues,
    updatedSets,
    deletedTables,
  };
}

describe("ReportingOrchestrator characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPersistArtifact.mockResolvedValue({ sizeBytes: 123 });
    mockDeleteArtifact.mockResolvedValue(undefined);
    mockCreateDownloadLink.mockResolvedValue(null);
  });

  describe("requestReport", () => {
    it("creates a new job and appends a requested audit log", async () => {
      const { db, insertedValues } = createMockDb({
        insertReturning: [{ id: "job-new", status: "queued" }],
      });
      const orchestrator = new ReportingOrchestrator(db);

      const res = await orchestrator.requestReport({
        actorId: "actor-1",
        input: makeBaseInput(),
      });

      expect(res).toEqual({
        reportJobId: "job-new",
        reused: false,
        status: "queued",
      });
      expect(insertedValues).toHaveLength(2);
      expect(insertedValues[1]).toMatchObject({
        reportJobId: "job-new",
        actorId: "actor-1",
        actionType: "requested",
      });
    });

    it("reuses existing job on conflict without writing audit log", async () => {
      const { db, insertedValues } = createMockDb({
        insertReturning: [],
        findFirstJob: { id: "job-existing", status: "completed" },
      });
      const orchestrator = new ReportingOrchestrator(db);

      const res = await orchestrator.requestReport({
        actorId: "actor-1",
        input: makeBaseInput(),
      });

      expect(res).toEqual({
        reportJobId: "job-existing",
        reused: true,
        status: "completed",
      });
      expect(insertedValues).toHaveLength(1);
    });

    it("throws INTERNAL_SERVER_ERROR when conflict occurs and existing job is missing", async () => {
      const { db } = createMockDb({
        insertReturning: [],
        findFirstJob: undefined,
      });
      const orchestrator = new ReportingOrchestrator(db);

      await expect(
        orchestrator.requestReport({
          actorId: "actor-1",
          input: makeBaseInput(),
        }),
      ).rejects.toThrowError(TRPCError);
    });
  });

  describe("processQueue", () => {
    it("clamps maxJobs between 1 and 50", async () => {
      const { db, raw } = createMockDb({ findManyJobs: [] });
      const orchestrator = new ReportingOrchestrator(db);

      await orchestrator.processQueue({ maxJobs: 0 });
      expect(raw.query.reportJob.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 1 }),
      );

      await orchestrator.processQueue({ maxJobs: 999 });
      expect(raw.query.reportJob.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 50 }),
      );
    });

    it("skips jobs already claimed by another worker", async () => {
      const { db } = createMockDb({
        findManyJobs: [
          {
            id: "job-1",
            reportType: "user_activity",
            scopeType: "global",
            scopeDistrictId: null,
            scopeFarmId: null,
            scopeUserId: null,
            timeRangeFrom: null,
            timeRangeTo: null,
            generationMode: "strict",
            templateVersion: "v1",
            snapshotId: "snap-1",
            policyVersion: "policy-current",
            maskingRulesVersion: "masking-current",
            snapshotMetadata: { requestedFormats: ["pdf"] },
          },
        ],
        updateReturning: [],
      });
      const orchestrator = new ReportingOrchestrator(db);

      const summary = await orchestrator.processQueue({ maxJobs: 10 });
      expect(summary).toEqual({ scanned: 1, completed: 0, failed: 0 });
      expect(mockExportMany).not.toHaveBeenCalled();
    });

    it("strict mode cleans up prior artifacts on second-format failure and increments failed", async () => {
      mockExportMany
        .mockResolvedValueOnce([
          {
            format: "pdf",
            fileExtension: "pdf",
            contentType: "application/pdf",
            payload: Buffer.from("pdf"),
            outputHash: "h1",
          },
        ])
        .mockRejectedValueOnce(new Error("csv boom"));

      const { db, updatedSets } = createMockDb({
        findManyJobs: [
          {
            id: "job-strict",
            reportType: "user_activity",
            scopeType: "global",
            scopeDistrictId: null,
            scopeFarmId: null,
            scopeUserId: null,
            timeRangeFrom: null,
            timeRangeTo: null,
            generationMode: "strict",
            templateVersion: "v1",
            snapshotId: "snap-1",
            policyVersion: "policy-current",
            maskingRulesVersion: "masking-current",
            snapshotMetadata: { requestedFormats: ["pdf", "csv"] },
          },
        ],
        findManyArtifacts: [{ storageKey: "reports/job-strict/job-strict.pdf" }],
        selectResults: [[]],
      });
      const orchestrator = new ReportingOrchestrator(db);

      const summary = await orchestrator.processQueue({ maxJobs: 10 });
      expect(summary).toEqual({ scanned: 1, completed: 0, failed: 1 });
      expect(mockDeleteArtifact).toHaveBeenCalledWith(
        "reports/job-strict/job-strict.pdf",
      );
      expect(updatedSets.at(-1)).toMatchObject({
        status: "failed",
        errorDetail: "Strict generation failed for format csv: csv boom",
      });
    });

    it("partial mode with 1 success and 1 failure sets partial_failed and increments completed", async () => {
      mockExportMany
        .mockResolvedValueOnce([
          {
            format: "pdf",
            fileExtension: "pdf",
            contentType: "application/pdf",
            payload: Buffer.from("pdf"),
            outputHash: "h1",
          },
        ])
        .mockRejectedValueOnce(new Error("xlsx fail"));

      const { db, updatedSets } = createMockDb({
        findManyJobs: [
          {
            id: "job-partial",
            reportType: "user_activity",
            scopeType: "district",
            scopeDistrictId: "dist-1",
            scopeFarmId: null,
            scopeUserId: null,
            timeRangeFrom: null,
            timeRangeTo: null,
            generationMode: "partial",
            templateVersion: "v1",
            snapshotId: "snap-1",
            policyVersion: "policy-current",
            maskingRulesVersion: "masking-current",
            snapshotMetadata: { requestedFormats: ["pdf", "xlsx"] },
          },
        ],
        // empty districtUserIds short-circuits buildReportData to rows: []
        selectResults: [[]],
      });
      const orchestrator = new ReportingOrchestrator(db);

      const summary = await orchestrator.processQueue({ maxJobs: 5 });
      expect(summary).toEqual({ scanned: 1, completed: 1, failed: 0 });
      expect(updatedSets.at(-1)).toMatchObject({
        status: "partial_failed",
        errorDetail: "xlsx: xlsx fail",
      });
      expect(mockExportMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            reportType: "user_activity",
            generatedAtIso: "1970-01-01T00:00:00.000Z",
            scope: {
              scopeType: "district",
              districtId: "dist-1",
              farmId: undefined,
              userId: undefined,
            },
            rows: [],
          },
        }),
      );
    });
  });

  describe("listJobs, getJobWithArtifacts, deleteJob, resolveDownload", () => {
    it("getJobWithArtifacts throws NOT_FOUND when missing", async () => {
      const { db } = createMockDb({ findFirstJob: undefined });
      const orchestrator = new ReportingOrchestrator(db);

      await expect(
        orchestrator.getJobWithArtifacts("missing-id"),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("deleteJob tolerates deleteArtifact rejection and inserts job_deleted audit with reportJobId null", async () => {
      mockDeleteArtifact.mockRejectedValueOnce(new Error("fs error"));
      const { db, insertedValues, deletedTables } = createMockDb({
        findManyArtifacts: [{ storageKey: "reports/j1/j1.pdf" }],
      });
      const orchestrator = new ReportingOrchestrator(db);

      await orchestrator.deleteJob({ jobId: "j1", actorId: "actor-1" });

      expect(deletedTables).toHaveLength(2);
      expect(insertedValues).toContainEqual({
        reportJobId: null,
        actorId: "actor-1",
        actionType: "job_deleted",
        details: { deletedJobId: "j1" },
      });
    });

    it("resolveDownload rejects expired artifact and returns fallback URL when presigned is null", async () => {
      const expired = createMockDb({
        findFirstArtifact: {
          id: "art-1",
          reportJobId: "j1",
          storageKey: "k1",
          contentType: "application/pdf",
          format: "pdf",
          expiresAt: new Date(Date.now() - 10_000),
        },
      });
      await expect(
        new ReportingOrchestrator(expired.db).resolveDownload({
          actorId: "a1",
          reportArtifactId: "art-1",
        }),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });

      const valid = createMockDb({
        findFirstArtifact: {
          id: "art-2",
          reportJobId: "j1",
          storageKey: "k2",
          contentType: "application/pdf",
          format: "pdf",
          expiresAt: new Date(Date.now() + 60_000),
        },
      });
      const res = await new ReportingOrchestrator(valid.db).resolveDownload({
        actorId: "a1",
        reportArtifactId: "art-2",
      });
      expect(res.signedUrl).toBe("/api/reports/download/art-2");
      expect(res.contentType).toBe("application/pdf");
    });
  });
});
