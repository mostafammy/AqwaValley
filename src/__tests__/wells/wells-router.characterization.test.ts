import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/env", () => ({
  env: {
    BETTER_AUTH_URL: "http://localhost:3000",
    DATABASE_URL: "postgres://localhost:5432/test",
    OPENWEATHER_API_KEY: "test-key",
    NODE_ENV: "test",
  },
}));

import { wellsRouter } from "~/server/api/routers/wells";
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

function makeWellsDb(
  selectQueue: Row[][],
  insertReturningQueue: Row[][] = [],
  updateReturningQueue: Row[][] = [],
) {
  const sel = [...selectQueue];
  const ins = [...insertReturningQueue];
  const upd = [...updateReturningQueue];
  const insertedHistory: Row[] = [];
  const updateSets: Row[] = [];

  return {
    insertedHistory,
    updateSets,
    db: {
      select: vi.fn(() => new SelectChain(sel.shift() ?? [])),
      insert: vi.fn(() => ({
        values: (values: Row) => {
          insertedHistory.push(values);
          const rows = ins.shift() ?? [];
          return Object.assign(Promise.resolve(rows), {
            returning: async () => rows,
          });
        },
      })),
      update: vi.fn(() => ({
        set: (values: Row) => {
          updateSets.push(values);
          return {
            where: () => {
              const rows = upd.shift() ?? [];
              return Object.assign(Promise.resolve(rows), {
                returning: async () => rows,
              });
            },
          };
        },
      })),
    },
  };
}

const createCaller = createCallerFactory(wellsRouter);
const DIST_ID = "11111111-1111-4111-8111-111111111111";
const WELL_ID = "22222222-2222-4222-8222-222222222222";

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

describe("wellsRouter characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("create inserts well and initial wellStatusHistory", async () => {
    const { db, insertedHistory } = makeWellsDb(
      [],
      [[{ id: WELL_ID, name: "Well 1", status: "active" }], []],
    );

    const created = await makeCaller(db).create({
      name: "Well 1",
      districtId: DIST_ID,
      latitude: 25.44,
      longitude: 30.54,
      depthM: 120,
    });

    expect(created).toEqual({ id: WELL_ID, name: "Well 1", status: "active" });
    expect(insertedHistory).toHaveLength(2);
    expect(insertedHistory[1]).toMatchObject({
      wellId: WELL_ID,
      toStatus: "active",
      reason: "Well created",
    });
  });

  it("list and statusHistory return paginated responses", async () => {
    const { db: dbList } = makeWellsDb([[{ id: WELL_ID }], [{ count: 1 }]]);
    const listRes = await makeCaller(dbList).list({ page: 1, pageSize: 20 });
    expect(listRes).toEqual({
      items: [{ id: WELL_ID }],
      total: 1,
      page: 1,
      pageSize: 20,
    });

    const { db: dbHist } = makeWellsDb([[{ id: "h-1" }], [{ count: 1 }]]);
    const histRes = await makeCaller(dbHist).statusHistory({
      wellId: WELL_ID,
      page: 1,
      pageSize: 10,
    });
    expect(histRes.total).toBe(1);
    expect(histRes.items).toEqual([{ id: "h-1" }]);
  });

  it("getById returns NOT_FOUND when missing and hydrates sensors/states/alerts when found", async () => {
    const { db: dbMissing } = makeWellsDb([[]]);
    await expect(
      makeCaller(dbMissing).getById({ wellId: WELL_ID }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const { db: dbFound } = makeWellsDb([
      [{ id: WELL_ID, name: "Well 1" }],
      [{ id: "s-1" }],
      [{ sensorId: "s-1" }],
      [{ id: "a-1" }],
    ]);
    const res = await makeCaller(dbFound).getById({ wellId: WELL_ID });
    expect(res).toMatchObject({
      id: WELL_ID,
      sensors: [{ id: "s-1" }],
      latestStates: [{ sensorId: "s-1" }],
      recentAlerts: [{ id: "a-1" }],
    });
  });

  it("update records status history only on status change; updateValveState & delete record history", async () => {
    const { db, insertedHistory } = makeWellsDb(
      [[{ status: "active" }]],
      [],
      [[{ id: WELL_ID, status: "maintenance" }]],
    );
    const updated = await makeCaller(db).update({
      wellId: WELL_ID,
      status: "maintenance",
      depthM: null,
    });
    expect(updated?.status).toBe("maintenance");
    expect(insertedHistory[0]).toMatchObject({
      wellId: WELL_ID,
      fromStatus: "active",
      toStatus: "maintenance",
      reason: "Status changed to maintenance",
    });

    const { db: dbValve, insertedHistory: valveHist } = makeWellsDb(
      [],
      [],
      [[{ id: WELL_ID, status: "active", valveState: "closed" }]],
    );
    await makeCaller(dbValve).updateValveState({
      wellId: WELL_ID,
      valveState: "closed",
      reason: "scheduled",
    });
    expect(valveHist[0]).toMatchObject({
      toStatus: "active",
      reason: "Valve set to closed: scheduled",
    });

    const { db: dbDel, insertedHistory: delHist } = makeWellsDb([
      [{ status: "active" }],
    ]);
    const delRes = await makeCaller(dbDel).delete({
      wellId: WELL_ID,
      reason: "retired",
    });
    expect(delRes).toEqual({ success: true });
    expect(delHist[0]).toMatchObject({
      fromStatus: "active",
      toStatus: "inactive",
      reason: "retired",
    });
  });
});
