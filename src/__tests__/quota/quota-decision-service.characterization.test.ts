import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/env", () => ({
  env: {
    QUOTA_WARNING_THRESHOLD_PCT: 75,
    QUOTA_CRITICAL_THRESHOLD_PCT: 90,
  },
}));

import {
  computeDistrictQuotaDecision,
  computeFarmQuotaDecision,
} from "~/server/services/quotaDecisionService";

type Row = Record<string, unknown>;

function makeSelectChain(rows: Row[]) {
  const result = Promise.resolve(rows);
  return Object.assign(result, {
    from: () => makeSelectChain(rows),
    where: () => makeSelectChain(rows),
    orderBy: () => makeSelectChain(rows),
    limit: async () => rows,
  });
}

function makeQuotaDb(params: {
  selectQueue: Row[][];
  executeQueue: Row[][];
}) {
  const sel = [...params.selectQueue];
  const exe = [...params.executeQueue];
  const inserted: Array<{ values: Row; hasConflict: boolean }> = [];

  const db = {
    select: vi.fn(() => makeSelectChain(sel.shift() ?? [])),
    execute: vi.fn(async () => exe.shift() ?? []),
    insert: vi.fn(() => ({
      values: (values: Row) => {
        const entry = { values, hasConflict: false };
        inserted.push(entry);
        return Object.assign(Promise.resolve([]), {
          onConflictDoUpdate: async () => {
            entry.hasConflict = true;
            return [];
          },
        });
      },
    })),
  };

  return { db, inserted };
}

describe("quotaDecisionService characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes farm quota decision with allocation warning -> needs_review and skips breach insert", async () => {
    const { db, inserted } = makeQuotaDb({
      selectQueue: [
        [
          {
            id: "farm-1",
            districtId: "dist-1",
            monthlyQuotaM3: "1000",
            annualQuotaM3: "12000",
          },
        ],
        [{ consumptionM3: "500" }],
        [{ total: 80 }],
        [],
      ],
      executeQueue: [
        [{ consumption: 200 }],
        [{ consumption: 100 }],
        [{ consumption: 50 }],
      ],
    });

    const decision = await computeFarmQuotaDecision({
      db: db as never,
      farmId: "farm-1",
      periodType: "monthly",
      anchor: new Date("2026-03-15T12:00:00.000Z"),
      baselineWindow: 3,
    });

    expect(decision.consumptionM3).toBe(350);
    expect(decision.utilizationPct).toBe(35);
    expect(decision.trendDirection).toBe("decrease");
    expect(decision.rawState).toBe("needs_review");
    expect(decision.dataQualityFlag).toBe("allocation_pct_out_of_tolerance");
    expect(decision.reasons).toContain("allocation_integrity_warning");
    expect(inserted).toHaveLength(1);
    expect(inserted[0]?.hasConflict).toBe(true);
  });

  it("applies active quotaOverride to effectiveState while keeping rawState and creates breach event when none open", async () => {
    const { db, inserted } = makeQuotaDb({
      selectQueue: [
        [
          {
            id: "farm-1",
            districtId: "dist-1",
            monthlyQuotaM3: "0",
            annualQuotaM3: "36500",
          },
        ],
        [],
        [{ total: 100 }],
        [{ stateOverride: "ok" }],
        [],
      ],
      executeQueue: [
        [{ consumption: 95 }],
        [{ consumption: 0 }],
        [{ consumption: 0 }],
      ],
    });

    const decision = await computeFarmQuotaDecision({
      db: db as never,
      farmId: "farm-1",
      periodType: "daily",
      anchor: new Date("2026-03-15T12:00:00.000Z"),
      baselineWindow: 3,
    });

    expect(decision.quotaM3).toBe(100);
    expect(decision.rawState).toBe("critical");
    expect(decision.effectiveState).toBe("ok");
    expect(inserted).toHaveLength(2);
    expect(inserted[1]?.values).toMatchObject({
      scopeType: "farm",
      rawState: "critical",
      effectiveState: "ok",
    });
  });

  it("computes district quota decision and handles zero safeYield as needs_review", async () => {
    const { db, inserted } = makeQuotaDb({
      selectQueue: [
        [{ id: "dist-1", safeYieldM3Yr: "0" }],
        [],
        [],
      ],
      executeQueue: [
        [{ consumption: 10 }],
        [{ consumption: 5 }],
        [{ consumption: 0 }],
      ],
    });

    const decision = await computeDistrictQuotaDecision({
      db: db as never,
      districtId: "dist-1",
      periodType: "monthly",
      anchor: new Date("2026-03-15T12:00:00.000Z"),
      baselineWindow: 3,
    });

    expect(decision.scope).toBe("district");
    expect(decision.rawState).toBe("needs_review");
    expect(decision.reasons).toEqual(["missing_or_zero_quota"]);
    expect(inserted).toHaveLength(1);
  });
});
