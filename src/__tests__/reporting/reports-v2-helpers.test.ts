import { describe, expect, it } from "vitest";
import { REPORT_TYPE_VALUES, type ReportJob } from "~/app/(gov)/reports/_components/report-metadata";
import {
  computeGenerationDurationSec,
  computeReportKpis,
  computeStatusCounts,
  formatDurationArabic,
  hasActiveReportJobs,
  REPORT_PREVIEW_STRATEGIES,
  resolvePipelineStages,
} from "~/app/(gov)/reports/_v2/reports-v2-helpers";

function makeJob(overrides: Partial<ReportJob> = {}): ReportJob {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    reportType: "compliance",
    status: "completed",
    scopeType: "global",
    districtId: null,
    granularity: "monthly",
    generationMode: "strict",
    snapshotId: "manual-1000",
    snapshotType: "logical",
    templateVersion: "v1",
    policyVersion: "policy-current",
    maskingRulesVersion: "masking-current",
    parameterSchemaVersion: "report-params-v1",
    requestedBy: "user-1",
    errorDetail: null,
    createdAt: new Date("2026-12-08T10:00:00Z"),
    completedAt: new Date("2026-12-08T10:00:12Z"),
    ...overrides,
  } as ReportJob;
}

describe("reports-v2-helpers", () => {
  it("provides a complete document preview strategy for every report type", () => {
    for (const type of REPORT_TYPE_VALUES) {
      const strategy = REPORT_PREVIEW_STRATEGIES[type];
      expect(strategy).toBeDefined();
      expect(strategy.code).toBeTruthy();
      expect(strategy.sections.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("computes KPI summary and SLA duration accurately", () => {
    const jobs = [
      makeJob({
        id: "1",
        status: "completed",
        createdAt: new Date("2026-12-08T10:00:00Z"),
        completedAt: new Date("2026-12-08T10:00:10Z"),
      }),
      makeJob({
        id: "2",
        status: "completed",
        createdAt: new Date("2026-12-08T10:01:00Z"),
        completedAt: new Date("2026-12-08T10:01:20Z"),
      }),
      makeJob({ id: "3", status: "queued", completedAt: null }),
      makeJob({ id: "4", status: "failed", completedAt: null }),
    ];

    const summary = computeReportKpis(jobs, 12);
    expect(summary).toEqual({
      totalJobs: 12,
      completedCount: 2,
      activeCount: 1,
      failedCount: 1,
      readyRatioPct: 50,
      avgGenerationSec: 15,
    });

    expect(hasActiveReportJobs(jobs)).toBe(true);
    expect(hasActiveReportJobs([makeJob({ status: "completed" })])).toBe(false);
  });

  it("handles empty jobs and invalid timestamps gracefully", () => {
    expect(computeReportKpis([], 0)).toEqual({
      totalJobs: 0,
      completedCount: 0,
      activeCount: 0,
      failedCount: 0,
      readyRatioPct: 0,
      avgGenerationSec: null,
    });

    const inverted = makeJob({
      createdAt: new Date("2026-12-08T10:05:00Z"),
      completedAt: new Date("2026-12-08T10:00:00Z"),
    });
    expect(computeGenerationDurationSec(inverted)).toBeNull();
  });

  it("formats Arabic duration strings cleanly", () => {
    expect(formatDurationArabic(null)).toBe("—");
    expect(formatDurationArabic(18)).toBe("18 ث");
    expect(formatDurationArabic(120)).toBe("2 د");
    expect(formatDurationArabic(75)).toBe("1 د 15 ث");
  });

  it("resolves 4-stage pipeline states for every status", () => {
    expect(resolvePipelineStages("queued").map((s) => s.state)).toEqual([
      "done",
      "active",
      "pending",
      "pending",
    ]);
    expect(resolvePipelineStages("processing").map((s) => s.state)).toEqual([
      "done",
      "done",
      "active",
      "pending",
    ]);
    expect(resolvePipelineStages("completed").map((s) => s.state)).toEqual([
      "done",
      "done",
      "done",
      "done",
    ]);
    expect(resolvePipelineStages("failed").map((s) => s.state)).toEqual([
      "done",
      "error",
      "pending",
      "pending",
    ]);
  });

  it("computes status filter counts accurately", () => {
    const counts = computeStatusCounts(
      [
        makeJob({ status: "completed" }),
        makeJob({ status: "completed" }),
        makeJob({ status: "processing" }),
      ],
      10,
    );
    expect(counts.all).toBe(10);
    expect(counts.completed).toBe(2);
    expect(counts.processing).toBe(1);
    expect(counts.queued).toBe(0);
  });
});
