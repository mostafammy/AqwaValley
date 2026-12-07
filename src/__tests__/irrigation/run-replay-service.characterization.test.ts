import { describe, expect, it, vi } from "vitest";

const { dbHolder } = vi.hoisted(() => ({
  dbHolder: { db: undefined as unknown },
}));

vi.mock("~/server/db", () => ({
  get db() {
    return dbHolder.db;
  },
}));

import { replaySimulationRun } from "~/server/services/irrigation/runReplayService";
import { computeRunOutputHash } from "~/server/services/irrigation/runOutputHash";
import { simulateIrrigationRun } from "~/server/services/irrigation/simulateIrrigationRun";
import {
  INITIAL_WATER_DEBT_M3,
  INITIAL_WATER_LEVEL_M,
  MAX_PRESSURE_MULTIPLIER,
  NOMINAL_PRESSURE_PA,
  syntheticPressurePa,
} from "~/server/services/irrigation/simulationPhysicsDefaults";

interface MockReplayRow {
  id: string;
  input_envelope_json: unknown;
  provider_snapshot_json: unknown;
  trajectory_hash: string | null;
  inputEnvelopeJson: unknown;
  providerSnapshotJson: unknown;
  trajectoryHash: string | null;
}

function makeDb(row: Partial<MockReplayRow> | null) {
  let executeCalls = 0;
  const updates: Array<Record<string, unknown>> = [];

  const fullRow: MockReplayRow | null = row
    ? {
        id: row.id ?? "run-1",
        input_envelope_json: row.inputEnvelopeJson ?? row.input_envelope_json ?? null,
        provider_snapshot_json:
          row.providerSnapshotJson ?? row.provider_snapshot_json ?? null,
        trajectory_hash:
          row.trajectoryHash !== undefined
            ? row.trajectoryHash
            : (row.trajectory_hash ?? null),
        inputEnvelopeJson: row.inputEnvelopeJson ?? row.input_envelope_json ?? null,
        providerSnapshotJson:
          row.providerSnapshotJson ?? row.provider_snapshot_json ?? null,
        trajectoryHash:
          row.trajectoryHash !== undefined
            ? row.trajectoryHash
            : (row.trajectory_hash ?? null),
      }
    : null;

  const db = {
    execute: vi.fn(async () => {
      executeCalls += 1;
      if (executeCalls === 1) {
        return fullRow ? [fullRow] : [];
      }
      updates.push({ via: "execute" });
      return [];
    }),
    select: vi.fn(() => ({
      from: () => ({
        where: () => ({
          limit: async () => (fullRow ? [fullRow] : []),
        }),
      }),
    })),
    update: vi.fn(() => ({
      set: (values: Record<string, unknown>) => ({
        where: async () => {
          updates.push(values);
          return [];
        },
      }),
    })),
  };

  dbHolder.db = db;
  return { db, updates };
}

function makeValidEnvelope(overrides: Record<string, unknown> = {}) {
  return {
    farmId: "farm-1",
    irrigationEventId: "evt-1",
    wellIds: ["well-1"],
    durationMinutes: 2,
    areaM2: 1000,
    startTimestamp: "2026-01-01T00:00:00.000Z",
    baseFlowRateM3s: 0.02,
    pressureTimeSeriesJson: [
      { elapsedSeconds: 0, pressurePa: 200_000 },
      { elapsedSeconds: 120, pressurePa: 240_000 },
    ],
    ...overrides,
  };
}

function makeValidSnapshot() {
  return {
    weather: {
      et0_value_si: 5e-8,
      source: "open-meteo",
      freshness: "fresh",
      age_minutes: 5,
      provider_timestamp: "2026-01-01T00:00:00.000Z",
      provider_version: "1.0",
    },
    crop: {
      crop_type: "wheat",
      growth_stage: "vegetative",
      kc_value: 1.05,
      stress_coefficient: 0.9,
      provider_version: "1.0",
    },
    soil: {
      soil_type: "sandy",
      ks_value_si: 1e-6,
      field_capacity_depth_m: 0.3,
      provider_version: "1.0",
    },
  };
}

function computeExpectedHash(
  envelope: ReturnType<typeof makeValidEnvelope>,
  snapshot: {
    weather: { et0_value_si: number };
    crop: { kc_value: number; stress_coefficient?: number };
    soil: { ks_value_si: number; field_capacity_depth_m: number };
  },
  pressureFn: (t: number) => number,
) {
  const sim = simulateIrrigationRun({
    startTimestamp: new Date(envelope.startTimestamp),
    horizonSeconds: envelope.durationMinutes * 60,
    areaM2: envelope.areaM2,
    initialWaterLevelM: INITIAL_WATER_LEVEL_M,
    initialWaterDebtM3: INITIAL_WATER_DEBT_M3,
    getHydrologyInputsAt: ({ elapsedSeconds }) => ({
      et0DepthRateMps: snapshot.weather.et0_value_si,
      kc: snapshot.crop.kc_value,
      stressCoefficient: snapshot.crop.stress_coefficient ?? 0.9,
      drainageCoefficientPerSecond: snapshot.soil.ks_value_si,
      fieldCapacityDepthM: snapshot.soil.field_capacity_depth_m,
      valveOpen: true,
      inflowMode: "pressure_aware",
      baseFlowRateM3s: envelope.baseFlowRateM3s,
      pressurePa: pressureFn(elapsedSeconds),
      nominalPressurePa: NOMINAL_PRESSURE_PA,
      maxPressureMultiplier: MAX_PRESSURE_MULTIPLIER,
    }),
  });

  if (!sim.ok) throw new Error(sim.error.message);
  return computeRunOutputHash(sim.value);
}

describe("runReplayService characterization", () => {
  it("returns INVALID_INPUT without writing when run is missing", async () => {
    const { updates } = makeDb(null);

    const res = await replaySimulationRun("missing-run");

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe("INVALID_INPUT");
    }
    expect(updates).toHaveLength(0);
  });

  it("persists ERROR and returns INVALID_INPUT when envelope or snapshot is malformed", async () => {
    const { updates } = makeDb({
      id: "run-bad",
      inputEnvelopeJson: { farmId: "farm-1" },
      providerSnapshotJson: makeValidSnapshot(),
      trajectoryHash: "abc",
    });

    const res = await replaySimulationRun("run-bad");

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe("INVALID_INPUT");
    }
    expect(updates).toHaveLength(1);
  });

  it("replays a matching run using piecewise-linear pressure interpolation", async () => {
    const envelope = makeValidEnvelope();
    const snapshot = makeValidSnapshot();
    const expectedHash = computeExpectedHash(envelope, snapshot, (t) => {
      if (t <= 0) return 200_000;
      if (t >= 120) return 240_000;
      return 200_000 + (40_000 * t) / 120;
    });

    const { updates } = makeDb({
      id: "run-match",
      inputEnvelopeJson: envelope,
      providerSnapshotJson: snapshot,
      trajectoryHash: expectedHash,
    });

    const res = await replaySimulationRun("run-match");

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.replayStatus).toBe("MATCH");
      expect(res.value.expectedOutputHash).toBe(expectedHash);
      expect(res.value.replayOutputHash).toBe(expectedHash);
    }
    expect(updates).toHaveLength(1);
  });

  it("falls back to syntheticPressurePa when pressureTimeSeriesJson is empty and accepts legacy metadata", async () => {
    const envelope = makeValidEnvelope({
      pressureTimeSeriesJson: [],
      initialWaterLevelM: Number.NaN,
    });
    const snapshot = {
      weather: { et0_value_si: 5e-8 },
      crop: { kc_value: 1.05 },
      soil: { ks_value_si: 1e-6, field_capacity_depth_m: 0.3 },
    };
    const expectedHash = computeExpectedHash(envelope, snapshot, syntheticPressurePa);

    makeDb({
      id: "run-legacy",
      inputEnvelopeJson: envelope,
      providerSnapshotJson: snapshot,
      trajectoryHash: expectedHash,
    });

    const res = await replaySimulationRun("run-legacy");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.replayStatus).toBe("MATCH");
    }
  });

  it("returns NONDETERMINISTIC on hash mismatch or null trajectoryHash", async () => {
    const envelope = makeValidEnvelope({
      pressureTimeSeriesJson: [{ elapsedSeconds: 10, pressurePa: 210_000 }],
    });
    const snapshot = makeValidSnapshot();

    makeDb({
      id: "run-mismatch",
      inputEnvelopeJson: envelope,
      providerSnapshotJson: snapshot,
      trajectoryHash: null,
    });

    const res = await replaySimulationRun("run-mismatch");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.replayStatus).toBe("NONDETERMINISTIC");
      expect(res.value.expectedOutputHash).toBeNull();
      expect(res.value.replayOutputHash).toHaveLength(64);
    }
  });
});
