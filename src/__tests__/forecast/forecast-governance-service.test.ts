import { describe, expect, it } from "vitest";

import { getDistrictGovernanceSnapshot } from "~/server/services/forecast/forecastGovernanceService";

function createMockDb(options: {
  districtRows: Array<{ id: string; annualDepletionRateM: string | null }>;
  modelRows?: Array<Record<string, unknown>>;
  riskRows?: Array<Record<string, unknown>>;
  runRows?: Array<Record<string, unknown>>;
}) {
  let selectCall = 0;

  return {
    select: () => ({
      from: () => ({
        where: () => {
          const callIndex = selectCall++;
          if (callIndex === 0) {
            return { limit: async () => options.districtRows };
          }
          if (callIndex === 1) {
            return {
              orderBy: () => ({
                limit: async () => options.modelRows ?? [],
              }),
            };
          }
          if (callIndex === 2) {
            return {
              orderBy: () => ({
                limit: async () => options.riskRows ?? [],
              }),
            };
          }
          return { limit: async () => options.runRows ?? [] };
        },
      }),
    }),
  };
}

describe("forecastGovernanceService", () => {
  it("falls back to calibrated_baseline when no ML run is persisted", async () => {
    const db = createMockDb({
      districtRows: [{ id: "d1", annualDepletionRateM: "1.65" }],
    });

    const snapshot = await getDistrictGovernanceSnapshot(
      db as unknown as Parameters<typeof getDistrictGovernanceSnapshot>[0],
      "d1",
    );

    expect(snapshot.source).toBe("calibrated_baseline");
    expect(snapshot.risk.compositeLevel).toBe("critical");
    expect(snapshot.risk.reasonCodes).toContain("DEPLETION_RATE_CRITICAL");
    expect(snapshot.model.slope).toBe(1.65);
    expect(snapshot.hydrologyInputs.annualDepletionRateM).toBe(1.65);
  });

  it("maps persisted ML model, risk flag, and run telemetry when present", async () => {
    const now = new Date("2026-12-08T12:00:00.000Z");
    const db = createMockDb({
      districtRows: [{ id: "d1", annualDepletionRateM: "0.95" }],
      modelRows: [
        {
          id: "m1",
          approvalState: "approved",
          rSquared: "0.912500",
          sampleCount: 720,
          dataCompletenessPct: "98.5000",
          outlierRatioPct: "1.2000",
          slope: "0.940000",
          createdAt: now,
        },
      ],
      riskRows: [
        {
          flagType: "composite",
          riskLevel: "high",
          reasonCodes: ["ELEVATED_EXTRACTION_TREND"],
          plausibilityPolicyVersion: "v2.1",
          runId: "r1",
        },
      ],
      runRows: [
        {
          runKey: "manual-d1-123",
          triggerType: "manual",
          status: "completed",
          durationMs: 412,
          completedAt: now,
        },
      ],
    });

    const snapshot = await getDistrictGovernanceSnapshot(
      db as unknown as Parameters<typeof getDistrictGovernanceSnapshot>[0],
      "d1",
    );

    expect(snapshot.source).toBe("persisted_ml_run");
    expect(snapshot.model.rSquared).toBe(0.9125);
    expect(snapshot.model.dataCompletenessPct).toBe(98.5);
    expect(snapshot.latestRun.durationMs).toBe(412);
    expect(snapshot.risk.compositeLevel).toBe("high");
    expect(snapshot.risk.plausibilityPolicyVersion).toBe("v2.1");
  });
});
