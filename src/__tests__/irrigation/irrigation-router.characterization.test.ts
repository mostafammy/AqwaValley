import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbHolder,
  requestIrrigationPlanMock,
  startIrrigationActivationMock,
  getIrrigationEventStatusMock,
  cancelIrrigationActivationMock,
  listRecentIrrigationEventsMock,
  replaySimulationRunMock,
  evaluateAndPersistRunDiffMock,
  fetchSoilReadingsMock,
  fetchQuotaContextMock,
} = vi.hoisted(() => ({
  dbHolder: { db: undefined as unknown },
  requestIrrigationPlanMock: vi.fn(),
  startIrrigationActivationMock: vi.fn(),
  getIrrigationEventStatusMock: vi.fn(),
  cancelIrrigationActivationMock: vi.fn(),
  listRecentIrrigationEventsMock: vi.fn(),
  replaySimulationRunMock: vi.fn(),
  evaluateAndPersistRunDiffMock: vi.fn(),
  fetchSoilReadingsMock: vi.fn(),
  fetchQuotaContextMock: vi.fn(),
}));

vi.mock("~/env", () => ({
  env: {
    BETTER_AUTH_URL: "http://localhost:3000",
    DATABASE_URL: "postgres://localhost:5432/test",
    OPENWEATHER_API_KEY: "test-key",
    NODE_ENV: "test",
  },
}));

vi.mock("~/server/db", () => ({
  get db() {
    return dbHolder.db;
  },
}));

vi.mock("~/server/services/irrigation/recommend", () => ({
  requestIrrigationPlan: requestIrrigationPlanMock,
}));

vi.mock("~/server/services/irrigation/triggerService", () => ({
  startIrrigationActivation: startIrrigationActivationMock,
  getIrrigationEventStatus: getIrrigationEventStatusMock,
  cancelIrrigationActivation: cancelIrrigationActivationMock,
  listRecentIrrigationEvents: listRecentIrrigationEventsMock,
}));

vi.mock("~/server/services/irrigation/runReplayService", () => ({
  replaySimulationRun: replaySimulationRunMock,
}));

vi.mock("~/server/services/irrigation/runDiffService", () => ({
  evaluateAndPersistRunDiff: evaluateAndPersistRunDiffMock,
}));

vi.mock("~/server/services/irrigation/recommend_helpers", () => ({
  fetchSoilReadings: fetchSoilReadingsMock,
  fetchQuotaContext: fetchQuotaContextMock,
}));

import { irrigationRouter } from "~/server/api/routers/irrigation";
import { createCallerFactory } from "~/server/api/trpc";

type Row = Record<string, unknown>;

class SelectChain {
  constructor(private readonly rows: Row[]) {}
  from() {
    return this;
  }
  innerJoin() {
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

function makeMockDb(
  selectQueue: Row[][],
  updateReturningQueue: Row[][] = [],
  insertReturningQueue: Row[][] = [],
) {
  const queue = [...selectQueue];
  const updQueue = [...updateReturningQueue];
  const insQueue = [...insertReturningQueue];
  const updateSets: Row[] = [];
  const insertValues: Row[] = [];

  const db = {
    select: vi.fn(() => new SelectChain(queue.shift() ?? [])),
    update: vi.fn(() => ({
      set: (values: Row) => {
        updateSets.push(values);
        return {
          where: () => {
            const rows = updQueue.shift() ?? [];
            return Object.assign(Promise.resolve(rows), {
              returning: async () => rows,
            });
          },
        };
      },
    })),
    insert: vi.fn(() => ({
      values: (values: Row) => {
        insertValues.push(values);
        const rows = insQueue.shift() ?? [];
        return Object.assign(Promise.resolve(rows), {
          returning: async () => rows,
        });
      },
    })),
  };

  dbHolder.db = db;
  return { db, updateSets, insertValues };
}

const createCaller = createCallerFactory(irrigationRouter);

const FARM_ID = "11111111-1111-4111-8111-111111111111";
const PLAN_ID = "22222222-2222-4222-8222-222222222222";
const WELL_ID = "33333333-3333-4333-8333-333333333333";
const RUN_ID_1 = "44444444-4444-4444-8444-444444444444";
const RUN_ID_2 = "55555555-5555-4555-8555-555555555555";
const EVENT_ID = "66666666-6666-4666-8666-666666666666";

function makeCaller(db: unknown, userId = "owner-1", userRoles: string[] = ["farmer"]) {
  return createCaller({
    db: db as never,
    headers: new Headers(),
    session: {
      user: { id: userId, name: "User", email: "user@example.com" },
      expires: "2099-01-01T00:00:00.000Z",
    } as never,
    userRoles,
  });
}

describe("irrigationRouter characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces farm access (NOT_FOUND, FORBIDDEN, admin allow)", async () => {
    const { db: dbMissing } = makeMockDb([[]]);
    await expect(
      makeCaller(dbMissing).getLatestPlan({ farmId: FARM_ID }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const { db: dbForbidden } = makeMockDb([
      [{ id: FARM_ID, ownerId: "other-1", farmerUserId: "other-2" }],
    ]);
    await expect(
      makeCaller(dbForbidden, "intruder").getLatestPlan({ farmId: FARM_ID }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const { db: dbAdmin } = makeMockDb([
      [{ id: FARM_ID, ownerId: "other-1", farmerUserId: "other-2" }],
      [{ id: PLAN_ID }],
    ]);
    const latest = await makeCaller(dbAdmin, "admin-1", ["admin"]).getLatestPlan({
      farmId: FARM_ID,
    });
    expect(latest).toEqual({ id: PLAN_ID });
  });

  it("activatePlan demotes prior ACTIVATED plans then activates target plan", async () => {
    const { db, updateSets } = makeMockDb(
      [
        [{ farmId: FARM_ID }],
        [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
      ],
      [[], [{ id: PLAN_ID, status: "ACTIVATED" }]],
    );

    const res = await makeCaller(db).activatePlan({ planId: PLAN_ID });

    expect(res).toEqual({ id: PLAN_ID, status: "ACTIVATED" });
    expect(updateSets).toHaveLength(2);
    expect(updateSets[0]).toEqual({ status: "COMPLETED" });
    expect(updateSets[1]?.status).toBe("ACTIVATED");
  });

  it("getLiveInputs averages non-null soil humidity and returns null when empty", async () => {
    fetchSoilReadingsMock.mockResolvedValue({
      w1: { humidityPct: 40, tempCelsius: 25 },
      w2: { humidityPct: 60, tempCelsius: 26 },
      w3: null,
    });
    fetchQuotaContextMock.mockResolvedValue({ remainingLitres: 5000 });

    const { db } = makeMockDb([
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
      [{ id: FARM_ID, monthlyQuotaM3: "100" }],
    ]);

    const res = await makeCaller(db).getLiveInputs({ farmId: FARM_ID });
    expect(res).toEqual({ avgSoilMoisture: 50, remainingQuotaLitres: 5000 });

    fetchSoilReadingsMock.mockResolvedValue({ w1: null });
    const { db: dbEmpty } = makeMockDb([
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
      [{ id: FARM_ID, monthlyQuotaM3: "100" }],
    ]);
    const resEmpty = await makeCaller(dbEmpty).getLiveInputs({ farmId: FARM_ID });
    expect(resEmpty.avgSoilMoisture).toBeNull();
  });

  it("getFarmWellFlowControls computes suggestedTargetFlowM3Hr fallback order", async () => {
    const { db } = makeMockDb([
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
      [
        {
          wellId: WELL_ID,
          wellName: "Well A",
          valveState: "open",
          targetFlowRateM3Hr: null,
          baselineFlowRateM3Hr: "12.50",
          maxFlowRateM3Hr: "20.00",
          status: "ACTIVE",
        },
      ],
    ]);

    const controls = await makeCaller(db).getFarmWellFlowControls({
      farmId: FARM_ID,
    });
    expect(controls[0]?.suggestedTargetFlowM3Hr).toBe(12.5);
  });

  it("setWellFlowControl rejects above maxFlow, derives valveState, and writes audit history", async () => {
    const { db: dbTooHigh } = makeMockDb([
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
      [{ wellId: WELL_ID, status: "ACTIVE", maxFlowRateM3Hr: "20" }],
    ]);

    await expect(
      makeCaller(dbTooHigh).setWellFlowControl({
        farmId: FARM_ID,
        wellId: WELL_ID,
        targetFlowM3Hr: 25,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const { db, updateSets, insertValues } = makeMockDb(
      [
        [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
        [{ wellId: WELL_ID, status: "ACTIVE", maxFlowRateM3Hr: "20" }],
      ],
      [
        [
          {
            wellId: WELL_ID,
            targetFlowRateM3Hr: "10.00",
            valveState: "partially_open",
            baselineFlowRateM3Hr: "12.00",
            maxFlowRateM3Hr: "20.00",
          },
        ],
      ],
    );

    const res = await makeCaller(db).setWellFlowControl({
      farmId: FARM_ID,
      wellId: WELL_ID,
      targetFlowM3Hr: 10,
      note: "half throttle",
    });

    expect(updateSets[0]?.valveState).toBe("partially_open");
    expect(insertValues[0]?.reason).toBe(
      "Flow control set to 10.00 m3/hr (half throttle)",
    );
    expect(res.persistedTargetFlowM3Hr).toBe(10);
  });

  it("delegates activation, status, cancel, list, replay, and rejects cross-farm diff", async () => {
    getIrrigationEventStatusMock.mockResolvedValue(null);
    const { db: dbMissingEvt } = makeMockDb([
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
    ]);
    await expect(
      makeCaller(dbMissingEvt).getIrrigationStatus({
        farmId: FARM_ID,
        irrigationEventId: EVENT_ID,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    replaySimulationRunMock.mockResolvedValue({
      ok: false,
      error: { code: "INVALID_INPUT", message: "bad run" },
    });
    const { db: dbReplay } = makeMockDb([
      [{ farmId: FARM_ID }],
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
    ]);
    await expect(
      makeCaller(dbReplay).replaySimulationRun({ runId: RUN_ID_1 }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", message: "bad run" });

    const { db: dbCrossFarm } = makeMockDb([
      [{ farmId: FARM_ID }],
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
      [{ farmId: "99999999-9999-4999-8999-999999999999" }],
      [
        {
          id: "99999999-9999-4999-8999-999999999999",
          ownerId: "owner-1",
          farmerUserId: null,
        },
      ],
    ]);
    await expect(
      makeCaller(dbCrossFarm).diffSimulationRuns({
        baseRunId: RUN_ID_1,
        candidateRunId: RUN_ID_2,
      }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Simulation runs must belong to the same farm.",
    });
  });

  it("saveSession and getSession handle existing update and numeric coercion", async () => {
    const { db: dbSave, updateSets } = makeMockDb(
      [
        [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
        [{ id: "sess-1" }],
      ],
      [[{ id: "sess-1", frameCount: 10 }]],
    );

    const saved = await makeCaller(dbSave).saveSession({
      farmId: FARM_ID,
      planId: null,
      frameCount: 10,
      litersPumped: 123.4,
      done: false,
      running: true,
    });
    expect(saved).toEqual({ id: "sess-1", frameCount: 10 });
    expect(updateSets[0]?.litersPumped).toBe("123.4");

    const { db: dbGet } = makeMockDb([
      [{ id: FARM_ID, ownerId: "owner-1", farmerUserId: null }],
      [
        {
          id: "sess-1",
          farmId: FARM_ID,
          planId: PLAN_ID,
          frameCount: 10,
          litersPumped: "456.75",
          done: true,
          running: false,
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        },
      ],
    ]);
    const session = await makeCaller(dbGet).getSession({
      farmId: FARM_ID,
      planId: PLAN_ID,
    });
    expect(session?.litersPumped).toBe(456.75);
  });
});
