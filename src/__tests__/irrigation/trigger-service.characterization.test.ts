import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbHolder } = vi.hoisted(() => ({
  dbHolder: { db: undefined as unknown },
}));

vi.mock("~/server/db", () => ({
  get db() {
    return dbHolder.db;
  },
}));

import {
  cancelIrrigationActivation,
  getIrrigationEventStatus,
  listRecentIrrigationEvents,
  startIrrigationActivation,
} from "~/server/services/irrigation/triggerService";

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
    return this;
  }
  offset() {
    return Promise.resolve(this.result);
  }
  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return Promise.resolve(this.result).then(onfulfilled, onrejected);
  }
}

function setupTriggerDb(selectQueue: Row[][]) {
  const queue = [...selectQueue];
  const executedCount = { count: 0 };
  const insertedRows: Row[] = [];
  const updatedSets: Row[] = [];

  const insertReturningQueue: Row[][] = [
    [{ id: "evt-1" }],
    [{ id: "run-1" }],
  ];

  const tx = {
    select: vi.fn(() => new SelectChain(queue.shift() ?? [])),
    execute: vi.fn(async () => {
      executedCount.count += 1;
      return [];
    }),
    insert: vi.fn(() => ({
      values: vi.fn((vals: Row | Row[]) => {
        const list = Array.isArray(vals) ? vals : [vals];
        insertedRows.push(...list);
        return {
          returning: vi.fn(async () => insertReturningQueue.shift() ?? []),
        };
      }),
    })),
    update: vi.fn(() => ({
      set: vi.fn((val: Row) => {
        updatedSets.push(val);
        return { where: vi.fn(async () => undefined) };
      }),
    })),
  };

  const db = {
    ...tx,
    transaction: vi.fn(async (cb: (trx: typeof tx) => Promise<unknown>) =>
      cb(tx),
    ),
  };

  dbHolder.db = db;
  return { db, executedCount, insertedRows, updatedSets };
}

describe("triggerService characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates durationMinutes bounds", async () => {
    setupTriggerDb([]);
    await expect(
      startIrrigationActivation({
        farmId: "f1",
        recommendationId: "r1",
        requestedByUserId: "u1",
        wellIds: ["w1"],
        durationMinutes: 0,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await expect(
      startIrrigationActivation({
        farmId: "f1",
        recommendationId: "r1",
        requestedByUserId: "u1",
        wellIds: ["w1"],
        durationMinutes: 1441,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("acquires advisory locks, detects well conflicts, and writes OPENING valve state", async () => {
    const { executedCount, insertedRows } = setupTriggerDb([
      [{ id: "r1" }], // recommendation belongs to farm
      [{ wellId: "w1" }, { wellId: "w2" }], // wells belong to farm
      [], // overlappingEvents
    ]);

    const res = await startIrrigationActivation({
      farmId: "f1",
      recommendationId: "r1",
      requestedByUserId: "u1",
      wellIds: ["w2", "w1", "w1"],
      durationMinutes: 30,
    });

    expect(res).toMatchObject({
      irrigationEventId: "evt-1",
      simulationRunId: "run-1",
      status: "QUEUED",
    });
    expect(executedCount.count).toBe(2);
    expect(insertedRows.filter((r) => r.state === "OPENING")).toHaveLength(2);
  });

  it("cancelIrrigationActivation rejects terminal statuses and writes CLOSING -> CLOSED", async () => {
    setupTriggerDb([[{ id: "evt-1", status: "COMPLETED", wellIds: ["w1"] }]]);
    await expect(
      cancelIrrigationActivation({
        farmId: "f1",
        irrigationEventId: "evt-1",
        cancelledByUserId: "u1",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const { insertedRows } = setupTriggerDb([
      [{ id: "evt-2", status: "QUEUED", wellIds: ["w1"] }],
    ]);
    const res = await cancelIrrigationActivation({
      farmId: "f1",
      irrigationEventId: "evt-2",
      cancelledByUserId: "u1",
    });
    expect(res).toEqual({ irrigationEventId: "evt-2", status: "CANCELLED" });
    expect(insertedRows.map((r) => r.state)).toEqual(["CLOSING", "CLOSED"]);
  });

  it("getIrrigationEventStatus and listRecentIrrigationEvents return expected projections", async () => {
    setupTriggerDb([[]]);
    expect(await getIrrigationEventStatus("f1", "missing")).toBeNull();

    setupTriggerDb([
      [
        {
          id: "evt-1",
          status: "RUNNING",
          durationMinutes: 30,
          createdAt: new Date("2026-01-01"),
          startedAt: null,
          endedAt: null,
          quotaDebitStatus: "PENDING",
        },
      ],
    ]);
    const recent = await listRecentIrrigationEvents({
      farmId: "f1",
      limit: 10,
      offset: 0,
    });
    expect(recent).toHaveLength(1);
  });
});
