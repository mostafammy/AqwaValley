import { beforeEach, describe, expect, it, vi } from "vitest";

const { computeFarmMock, computeDistrictMock } = vi.hoisted(() => ({
  computeFarmMock: vi.fn(),
  computeDistrictMock: vi.fn(),
}));

vi.mock("~/env", () => ({
  env: {
    BETTER_AUTH_URL: "http://localhost:3000",
    DATABASE_URL: "postgres://localhost:5432/test",
    OPENWEATHER_API_KEY: "test-key",
    QUOTA_BASELINE_MONTH_WINDOW: 3,
    QUOTA_WARNING_THRESHOLD_PCT: 75,
    QUOTA_CRITICAL_THRESHOLD_PCT: 90,
    NODE_ENV: "test",
  },
}));

vi.mock("~/server/services/quotaDecisionService", () => ({
  computeFarmQuotaDecision: computeFarmMock,
  computeDistrictQuotaDecision: computeDistrictMock,
}));

import { quotasRouter } from "~/server/api/routers/quotas";
import { createCallerFactory } from "~/server/api/trpc";

type Row = Record<string, unknown>;

class SelectChain {
  constructor(private readonly rows: Row[]) {}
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
    return this;
  }
  offset() {
    return Promise.resolve(this.rows);
  }
  then<TResult1 = Row[], TResult2 = never>(
    onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return Promise.resolve(this.rows).then(onfulfilled, onrejected);
  }
}

function makeQuotasDb(
  selectQueue: Row[][],
  updateReturningQueue: Row[][] = [],
  insertReturningQueue: Row[][] = [],
) {
  const sel = [...selectQueue];
  const upd = [...updateReturningQueue];
  const ins = [...insertReturningQueue];

  return {
    select: vi.fn(() => new SelectChain(sel.shift() ?? [])),
    update: vi.fn(() => ({
      set: () => ({
        where: () => ({
          returning: async () => upd.shift() ?? [],
        }),
      }),
    })),
    insert: vi.fn(() => ({
      values: () => ({
        returning: async () => ins.shift() ?? [],
      }),
    })),
  };
}

const createCaller = createCallerFactory(quotasRouter);
const FARM_ID = "11111111-1111-4111-8111-111111111111";
const DIST_ID = "22222222-2222-4222-8222-222222222222";
const OVR_ID = "33333333-3333-4333-8333-333333333333";

function makeCaller(db: unknown) {
  return createCaller({
    db: db as never,
    headers: new Headers(),
    session: {
      user: { id: "admin-1", name: "Admin", email: "admin@example.com" },
      expires: "2099-01-01T00:00:00.000Z",
    } as never,
    userRoles: ["admin"],
  });
}

describe("quotasRouter characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("farmStatus and districtStatus delegate with default baselineWindow", async () => {
    computeFarmMock.mockResolvedValue({ scope: "farm", effectiveState: "ok" });
    computeDistrictMock.mockResolvedValue({
      scope: "district",
      effectiveState: "warning",
    });

    const db = makeQuotasDb([]);
    const caller = makeCaller(db);

    const farmRes = await caller.farmStatus({ farmId: FARM_ID });
    expect(farmRes).toEqual({ scope: "farm", effectiveState: "ok" });
    expect(computeFarmMock).toHaveBeenCalledWith(
      expect.objectContaining({
        farmId: FARM_ID,
        periodType: "monthly",
        baselineWindow: 3,
      }),
    );

    const distRes = await caller.districtStatus({ districtId: DIST_ID });
    expect(distRes).toEqual({ scope: "district", effectiveState: "warning" });
  });

  it("listBreaches and listQuotaAlerts return paginated results with severity mapping", async () => {
    const dbBreaches = makeQuotasDb([[{ id: "b-1" }], [{ count: 1 }]]);
    const breaches = await makeCaller(dbBreaches).listBreaches({
      page: 1,
      pageSize: 10,
    });
    expect(breaches).toEqual({
      items: [{ id: "b-1" }],
      total: 1,
      page: 1,
      pageSize: 10,
    });

    const dbAlerts = makeQuotasDb([
      [
        { id: "a-1", rawState: "exceeded" },
        { id: "a-2", rawState: "warning" },
        { id: "a-3", rawState: "ok" },
      ],
      [{ count: 3 }],
    ]);
    const alerts = await makeCaller(dbAlerts).listQuotaAlerts({});
    expect(alerts.items.map((i) => i.severity)).toEqual([
      "critical",
      "warning",
      "info",
    ]);
    expect(alerts.total).toBe(3);
  });

  it("setFarmQuota and setDistrictQuota validate inputs and update records", async () => {
    await expect(
      makeCaller(makeQuotasDb([])).setFarmQuota({
        farmId: FARM_ID,
        reason: "adjust",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await expect(
      makeCaller(makeQuotasDb([])).setDistrictQuota({
        districtId: DIST_ID,
        safeYieldM3Yr: 1000,
        warningThresholdPct: 90,
        criticalThresholdPct: 80,
        reason: "invalid thresholds",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const dbOk = makeQuotasDb([], [[{ id: FARM_ID, monthlyQuotaM3: "500" }]]);
    const updated = await makeCaller(dbOk).setFarmQuota({
      farmId: FARM_ID,
      monthlyQuotaM3: 500,
      reason: "seasonal update",
    });
    expect(updated).toMatchObject({
      id: FARM_ID,
      monthlyQuotaM3: "500",
      reason: "seasonal update",
    });
  });

  it("createOverride resolves districtId for farm scope and revokeOverride updates status", async () => {
    const dbCreate = makeQuotasDb(
      [[{ districtId: DIST_ID }]],
      [],
      [[{ id: OVR_ID, status: "active" }]],
    );
    const created = await makeCaller(dbCreate).createOverride({
      scopeType: "farm",
      farmId: FARM_ID,
      stateOverride: "ok",
      reason: "manual review",
      startAt: new Date("2026-01-01T00:00:00.000Z"),
      endAt: new Date("2026-01-02T00:00:00.000Z"),
    });
    expect(created).toEqual({ id: OVR_ID, status: "active" });

    const dbRevoke = makeQuotasDb(
      [[{ id: OVR_ID, scopeType: "district", farmId: null, districtId: DIST_ID }]],
      [[{ id: OVR_ID, status: "revoked" }]],
    );
    const revoked = await makeCaller(dbRevoke).revokeOverride({
      overrideId: OVR_ID,
      revokedReason: "no longer needed",
    });
    expect(revoked).toEqual({ id: OVR_ID, status: "revoked" });
  });
});
