import { describe, expect, it } from "vitest";
import {
  buildGenerationPayload,
  formatArtifactSizeKb,
  formatReportDate,
  formatShortJobId,
  REPORT_STATUS_CONFIG,
  REPORT_TYPE_CONFIG,
} from "~/app/(gov)/reports/_components/report-metadata";

describe("report-metadata characterization", () => {
  it("locks down all 6 report statuses and 5 report types", () => {
    expect(Object.keys(REPORT_STATUS_CONFIG)).toEqual([
      "queued",
      "processing",
      "completed",
      "partial_failed",
      "failed",
      "cancelled",
    ]);
    expect(REPORT_STATUS_CONFIG.completed).toEqual({
      label: "مكتمل",
      variant: "ok",
    });
    expect(REPORT_STATUS_CONFIG.partial_failed).toEqual({
      label: "فشل جزئي",
      variant: "danger",
    });

    expect(Object.keys(REPORT_TYPE_CONFIG)).toEqual([
      "user_activity",
      "district_governance",
      "compliance",
      "audit_trail",
      "monthly_governance_pack",
    ]);
    expect(REPORT_TYPE_CONFIG.compliance.label).toBe("الامتثال والتجاوزات");
  });

  it("buildGenerationPayload produces exact protocol defaults and trims districtId", () => {
    expect(
      buildGenerationPayload({
        reportType: "user_activity",
        formats: ["pdf", "csv"],
        scopeType: "district",
        districtId: "  d6c873a7-1111-2222-3333-444455556666  ",
        nowMs: 123456,
      }),
    ).toEqual({
      reportType: "user_activity",
      formats: ["pdf", "csv"],
      generationMode: "strict",
      granularity: "monthly",
      parameterSchemaVersion: "report-params-v1",
      templateVersion: "v1",
      policyVersion: "policy-current",
      maskingRulesVersion: "masking-current",
      snapshotId: "manual-123456",
      snapshotType: "logical",
      scope: {
        scopeType: "district",
        districtId: "d6c873a7-1111-2222-3333-444455556666",
      },
      parameters: {},
    });

    expect(
      buildGenerationPayload({
        reportType: "compliance",
        formats: ["pdf"],
        scopeType: "global",
        districtId: "ignored",
        nowMs: 99,
      }).scope,
    ).toEqual({
      scopeType: "global",
      districtId: undefined,
    });
  });

  it("formats short IDs, KB sizes, and ar-EG dates consistently", () => {
    expect(formatShortJobId("12345678-abcd-ef00")).toBe("12345678");
    expect(formatArtifactSizeKb(1536)).toBe("1.5 KB");
    expect(formatReportDate("2026-03-15T00:00:00Z", "long")).toBe(
      new Date("2026-03-15T00:00:00Z").toLocaleDateString("ar-EG", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
  });
});
