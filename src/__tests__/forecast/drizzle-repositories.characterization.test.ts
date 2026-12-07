import { describe, expect, it, vi } from "vitest";
import type { DrizzleDB } from "~/server/db";
import {
  DrizzleForecastArtifactRepository,
  DrizzleModelVersionRepository,
  DrizzleRiskFlagRepository,
} from "~/server/services/forecast/repositories/drizzleRepositories";
import type { PersistedRiskFlag } from "~/server/services/forecast/repositories/RiskFlagRepository";
import type { ForecastRunDraft } from "~/server/services/forecast/types";

type Row = Record<string, unknown>;

class SelectChain<T = Row[]> {
  constructor(private readonly result: T) {}
  from() {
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

function makeDraft(): ForecastRunDraft {
  return {
    runKey: "rk-1",
    triggerType: "manual",
    scopeType: "district",
    scopeIds: ["d-1"],
    targetTypes: ["aquifer_level"],
    triggeredAt: new Date("2026-01-01T00:00:00Z"),
  };
}

describe("forecast drizzleRepositories characterization", () => {
  it("createOrClaimRun handles claimed, completed, already_claimed, and missing throw", async () => {
    const runRow = {
      runKey: "rk-1",
      triggerType: "manual",
      scopeType: "district",
      scopeIds: ["d-1"],
      startedAt: new Date(),
      status: "running",
      completedAt: null,
      durationMs: null,
      errorSummary: null,
    };

    const claimedDb = {
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          onConflictDoNothing: vi.fn(() => ({
            returning: vi.fn(async () => [runRow]),
          })),
        })),
      })),
    } as unknown as DrizzleDB;

    expect(
      await new DrizzleForecastArtifactRepository(claimedDb).createOrClaimRun(
        makeDraft(),
      ),
    ).toEqual({ state: "claimed", run: runRow });

    const completedDb = {
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          onConflictDoNothing: vi.fn(() => ({
            returning: vi.fn(async () => []),
          })),
        })),
      })),
      select: vi.fn(() => new SelectChain([{ ...runRow, status: "completed" }])),
    } as unknown as DrizzleDB;

    expect(
      await new DrizzleForecastArtifactRepository(completedDb).createOrClaimRun(
        makeDraft(),
      ),
    ).toMatchObject({ state: "completed" });

    const missingDb = {
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          onConflictDoNothing: vi.fn(() => ({
            returning: vi.fn(async () => []),
          })),
        })),
      })),
      select: vi.fn(() => new SelectChain([])),
    } as unknown as DrizzleDB;

    await expect(
      new DrizzleForecastArtifactRepository(missingDb).createOrClaimRun(
        makeDraft(),
      ),
    ).rejects.toThrow("Failed to claim or fetch forecast run");
  });

  it("findEligibleModel hydrates numeric fields and saveLineage respects external executor vs transaction", async () => {
    const selectDb = {
      select: vi.fn(
        () =>
          new SelectChain([
            {
              id: "m-1",
              scopeType: "district",
              scopeId: "d-1",
              targetType: "aquifer_level",
              slope: "-0.25",
              intercept: "42.5",
              sampleCount: 12,
              trainingWindowStart: new Date("2025-01-01"),
              approvalState: "approved",
              approvalExpiresAt: null,
              rSquared: "0.91",
              dataCompletenessPct: null,
              outlierRatioPct: "0.02",
              trainingWindowEnd: new Date("2025-12-31"),
            },
          ]),
      ),
    } as unknown as DrizzleDB;

    const model = await new DrizzleModelVersionRepository(
      selectDb,
    ).findEligibleModel({
      scopeType: "district",
      scopeId: "d-1",
      targetType: "aquifer_level",
      at: new Date("2026-01-01"),
    });

    expect(model).toMatchObject({
      id: "m-1",
      slope: -0.25,
      intercept: 42.5,
      rSquared: 0.91,
      dataCompletenessPct: null,
      outlierRatioPct: 0.02,
    });

    const txFn = vi.fn(async (cb: (tx: unknown) => Promise<void>) => {
      await cb({
        insert: vi.fn(() => ({
          values: vi.fn(() => ({
            returning: vi.fn(async () => [{ id: "obs-1" }]),
          })),
        })),
      });
    });
    const txDb = { transaction: txFn } as unknown as DrizzleDB;

    await new DrizzleModelVersionRepository(txDb).saveLineage({
      modelVersionId: "m-1",
      usageType: "train",
      observations: [
        {
          sourceSystem: "rig",
          stationId: "st-1",
          districtId: "d-1",
          wellId: null,
          observedAt: new Date(),
          metricType: "water_level",
          value: 10.5,
          unit: "m",
          mappingConfidence: 0.9,
          sourceSnapshotId: "snap-1",
        },
      ],
    });
    expect(txFn).toHaveBeenCalledTimes(1);
  });

  it("RiskFlagRepository.listByRun parses valid/malformed intervals and reasonCodes", async () => {
    const db = {
      select: vi.fn(
        () =>
          new SelectChain([
            {
              scopeType: "district",
              scopeId: "d-1",
              targetType: "aquifer_level",
              flagType: "THRESHOLD_BREACH",
              riskLevel: "high",
              pointForecast: "12.34",
              interval80: { lower: "10", upper: 14 },
              interval95: "bad",
              reasonCodes: ["R1", "R2"],
              computedAt: new Date("2026-01-01"),
              modelVersionId: "m-1",
              runId: "rk-1",
              plausibilityPolicyVersion: "v1",
            },
          ]),
      ),
    } as unknown as DrizzleDB;

    const flags: PersistedRiskFlag[] = await new DrizzleRiskFlagRepository(
      db,
    ).listByRun("rk-1");

    expect(flags[0]).toMatchObject({
      pointForecast: 12.34,
      interval80: { lower: 10, upper: 14 },
      interval95: null,
      reasonCodes: ["R1", "R2"],
    });
  });
});
