import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockResolveProviderInputsForRun,
  mockSimulateIrrigationRun,
  mockWriteSimulationReadings,
  mockComputeRunOutputHash,
  mockEvaluateAndPersistRunDiff,
  mockLogger,
  dbHolder,
} = vi.hoisted(() => ({
  mockResolveProviderInputsForRun: vi.fn(),
  mockSimulateIrrigationRun: vi.fn(),
  mockWriteSimulationReadings: vi.fn(),
  mockComputeRunOutputHash: vi.fn(() => "traj-hash-1"),
  mockEvaluateAndPersistRunDiff: vi.fn(),
  mockLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  dbHolder: { db: undefined as unknown },
}));

vi.mock("~/server/db", () => ({
  get db() {
    return dbHolder.db;
  },
}));

vi.mock("~/lib/logger", () => ({
  logger: mockLogger,
}));

vi.mock("~/server/services/irrigation/providerResolver", () => ({
  resolveProviderInputsForRun: mockResolveProviderInputsForRun,
}));

vi.mock("~/server/services/irrigation/simulateIrrigationRun", () => ({
  simulateIrrigationRun: mockSimulateIrrigationRun,
}));

vi.mock("~/server/services/irrigation/shadowIngestService", () => ({
  writeSimulationReadings: mockWriteSimulationReadings,
}));

vi.mock("~/server/services/irrigation/runOutputHash", () => ({
  computeRunOutputHash: mockComputeRunOutputHash,
}));

vi.mock("~/server/services/irrigation/runDiffService", () => ({
  evaluateAndPersistRunDiff: mockEvaluateAndPersistRunDiff,
}));

import { processQueuedIrrigationEvents } from "~/server/services/irrigation/irrigationQueueWorker";

type Row = Record<string, unknown>;

class SelectChain<T = Row[]> {
  constructor(private readonly result: T) {}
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
    return Promise.resolve(this.result);
  }
  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return Promise.resolve(this.result).then(onfulfilled, onrejected);
  }
}

function setupWorkerDb(selectQueue: Row[][]) {
  const insertedValveRows: Row[] = [];
  const updateSets: Row[] = [];

  const queue = [...selectQueue];
  const db = {
    select: vi.fn(() => new SelectChain(queue.shift() ?? [])),
    update: vi.fn(() => ({
      set: vi.fn((val: Row) => {
        updateSets.push(val);
        return {
          where: vi.fn(async () => undefined),
        };
      }),
    })),
    insert: vi.fn(() => ({
      values: vi.fn(async (vals: Row | Row[]) => {
        const list = Array.isArray(vals) ? vals : [vals];
        insertedValveRows.push(...list);
        return undefined;
      }),
    })),
  };

  dbHolder.db = db;
  return { db, insertedValveRows, updateSets };
}

describe("irrigationQueueWorker characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveProviderInputsForRun.mockResolvedValue({
      ok: true,
      value: {
        providerSnapshot: { tempC: 28 },
        adapterUnitVersion: "v1",
        et0DepthRateMps: 0.00001,
        kc: 1.0,
        stressCoefficient: 1.0,
        drainageCoefficientPerSecond: 0.0001,
        fieldCapacityDepthM: 0.3,
      },
    });
    mockSimulateIrrigationRun.mockReturnValue({
      ok: true,
      value: {
        status: "COMPLETED",
        integrationStepCount: 100,
        retryCount: 0,
        dtMinObservedS: 1,
        dtMaxObservedS: 10,
        errorNormMax: 0.001,
        errorNormP95: 0.0005,
        numericalDivergenceCount: 0,
        massDebtPeakM3: 0,
        debtEventCount: 0,
        samples: [
          {
            elapsedSeconds: 0,
            waterLevelM: 1,
            timestamp: new Date("2026-01-01T00:00:00Z"),
          },
        ],
      },
    });
    mockWriteSimulationReadings.mockResolvedValue(undefined);
    mockEvaluateAndPersistRunDiff.mockResolvedValue({ ok: true });
  });

  it("executes happy path QUEUED -> RUNNING -> COMPLETED with OPEN -> CLOSING -> CLOSED valves and non-fatal diff", async () => {
    mockEvaluateAndPersistRunDiff.mockResolvedValueOnce({
      ok: false,
      error: "diff warning",
    });

    const { insertedValveRows, updateSets } = setupWorkerDb([
      // 1. queued runs
      [
        {
          irrigationEventId: "evt-1",
          simulationRunId: "run-1",
          runCreatedAt: new Date("2026-01-01T00:00:00Z"),
        },
      ],
      // 2. eventRecord
      [
        {
          id: "evt-1",
          farmId: "farm-1",
          wellIds: ["well-1"],
          durationMinutes: 60,
          status: "QUEUED",
        },
      ],
      // 3-4. preRunStatuses
      [{ status: "QUEUED" }],
      [{ runStatus: "QUEUED" }],
      // 5-6. postRunningStatuses
      [{ status: "RUNNING" }],
      [{ runStatus: "RUNNING" }],
      // 7. farmRecord
      [{ totalAreaAcres: "2", districtId: "dist-1" }],
      // 8. wellRecords
      [{ id: "well-1", baselineFlowRateM3Hr: "10", maxFlowRateM3Hr: "12" }],
      // 9. sensorRecords
      [
        {
          id: "sens-1",
          wellId: "well-1",
          type: "flow_rate",
          unit: "m3/hr",
          isActive: true,
        },
      ],
      // 10-11. preCompleteStatuses
      [{ status: "RUNNING" }],
      [{ runStatus: "RUNNING" }],
      // 12. baseRun
      [{ id: "base-run-0" }],
    ]);

    const summary = await processQueuedIrrigationEvents(10);

    expect(summary).toEqual({
      scanned: 1,
      started: 1,
      completed: 1,
      failed: 0,
      cancelled: 0,
    });
    expect(insertedValveRows.map((r) => r.state)).toEqual([
      "OPEN",
      "CLOSING",
      "CLOSED",
    ]);
    expect(updateSets).toContainEqual(
      expect.objectContaining({
        status: "COMPLETED",
        quotaDebitStatus: "APPLIED",
      }),
    );
    expect(mockLogger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ baseRunId: "base-run-0" }),
      "irrigation.worker.run_diff_failed",
    );
  });

  it("checks NO_ACTIVE_SENSORS before MISSING_FARM and writes CLOSING -> CLOSED on failure", async () => {
    const { insertedValveRows, updateSets } = setupWorkerDb([
      [
        {
          irrigationEventId: "evt-2",
          simulationRunId: "run-2",
          runCreatedAt: new Date(),
        },
      ],
      [
        {
          id: "evt-2",
          farmId: "farm-missing",
          wellIds: ["well-1"],
          durationMinutes: 30,
          status: "QUEUED",
        },
      ],
      [{ status: "QUEUED" }],
      [{ runStatus: "QUEUED" }],
      [{ status: "RUNNING" }],
      [{ runStatus: "RUNNING" }],
      // farmRecord empty
      [],
      // wellRecords
      [],
      // sensorRecords empty -> triggers NO_ACTIVE_SENSORS before MISSING_FARM
      [],
      // completeWithFailure -> loadExecutionStatuses
      [{ status: "RUNNING" }],
      [{ runStatus: "RUNNING" }],
      // completeWithFailure -> event wellIds
      [{ wellIds: ["well-1"] }],
    ]);

    const summary = await processQueuedIrrigationEvents(10);
    expect(summary.failed).toBe(1);
    expect(updateSets).toContainEqual(
      expect.objectContaining({
        status: "FAILED",
        failureCode: "NO_ACTIVE_SENSORS",
      }),
    );
    expect(insertedValveRows.map((r) => r.state)).toEqual([
      "OPEN",
      "CLOSING",
      "CLOSED",
    ]);
  });

  it("handles late cancellation without overwriting with FAILED", async () => {
    const { updateSets } = setupWorkerDb([
      [
        {
          irrigationEventId: "evt-3",
          simulationRunId: "run-3",
          runCreatedAt: new Date(),
        },
      ],
      [
        {
          id: "evt-3",
          farmId: "farm-1",
          wellIds: ["well-1"],
          durationMinutes: 30,
          status: "QUEUED",
        },
      ],
      [{ status: "CANCELLED" }],
      [{ runStatus: "QUEUED" }],
    ]);

    const summary = await processQueuedIrrigationEvents(10);
    expect(summary).toEqual({
      scanned: 1,
      started: 1,
      completed: 0,
      failed: 0,
      cancelled: 1,
    });
    expect(updateSets).toContainEqual(
      expect.objectContaining({ runStatus: "CANCELLED" }),
    );
  });
});
