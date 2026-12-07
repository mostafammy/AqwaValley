import { computeRunOutputHash } from "./runOutputHash";
import { simulateIrrigationRun } from "./simulateIrrigationRun";
import { createDomainError, err, ok, type Result } from "./simulation";
import {
  INITIAL_WATER_DEBT_M3,
  INITIAL_WATER_LEVEL_M,
  MAX_PRESSURE_MULTIPLIER,
  NOMINAL_PRESSURE_PA,
} from "./simulationPhysicsDefaults";
import { resolvePressurePa } from "./replay/pressureInterpolator";
import {
  parseEnvelope,
  parseProviderSnapshot,
} from "./replay/replayEnvelopeParser";
import {
  loadReplayRunRecord,
  persistReplayResult,
} from "./replay/replayRepository";

const DEFAULT_STRESS_COEFFICIENT = 0.9;

export type { PressurePoint } from "./replay/pressureInterpolator";
export type {
  StoredEnvelope,
  StoredProviderSnapshot,
} from "./replay/replayEnvelopeParser";

export interface ReplayRunResult {
  runId: string;
  replayStatus: "MATCH" | "NONDETERMINISTIC";
  expectedOutputHash: string | null;
  replayOutputHash: string;
}

export async function replaySimulationRun(
  runId: string,
): Promise<Result<ReplayRunResult>> {
  const runRecord = await loadReplayRunRecord(runId);

  if (!runRecord) {
    return err(
      createDomainError({
        code: "INVALID_INPUT",
        message: "Simulation run was not found for replay.",
        retryable: false,
        context: { runId },
      }),
    );
  }

  const envelope = parseEnvelope(runRecord.inputEnvelopeJson);
  const providerSnapshot = parseProviderSnapshot(
    runRecord.providerSnapshotJson,
  );

  if (!envelope || !providerSnapshot) {
    const message =
      "Stored simulation run envelope or provider snapshot is invalid for replay.";
    await persistReplayResult({
      runId,
      status: "ERROR",
      outputHash: null,
      errorMessage: message,
    });

    return err(
      createDomainError({
        code: "INVALID_INPUT",
        message,
        retryable: false,
        context: { runId },
      }),
    );
  }

  const runResult = simulateIrrigationRun({
    startTimestamp: new Date(envelope.startTimestamp),
    horizonSeconds: envelope.durationMinutes * 60,
    areaM2: envelope.areaM2,
    initialWaterLevelM: envelope.initialWaterLevelM ?? INITIAL_WATER_LEVEL_M,
    initialWaterDebtM3: envelope.initialWaterDebtM3 ?? INITIAL_WATER_DEBT_M3,
    getHydrologyInputsAt: ({ elapsedSeconds }) => ({
      et0DepthRateMps: providerSnapshot.weather.et0_value_si,
      kc: providerSnapshot.crop.kc_value,
      stressCoefficient:
        providerSnapshot.crop.stress_coefficient ?? DEFAULT_STRESS_COEFFICIENT,
      drainageCoefficientPerSecond: providerSnapshot.soil.ks_value_si,
      fieldCapacityDepthM: providerSnapshot.soil.field_capacity_depth_m,
      valveOpen: true,
      inflowMode: "pressure_aware",
      baseFlowRateM3s: envelope.baseFlowRateM3s,
      pressurePa: resolvePressurePa({
        elapsedSeconds,
        pressureSeries: envelope.pressureTimeSeriesJson,
      }),
      nominalPressurePa: NOMINAL_PRESSURE_PA,
      maxPressureMultiplier: MAX_PRESSURE_MULTIPLIER,
    }),
  });

  if (!runResult.ok) {
    await persistReplayResult({
      runId,
      status: "ERROR",
      outputHash: null,
      errorMessage: runResult.error.message,
    });

    return err(runResult.error);
  }

  const expectedOutputHash =
    typeof runRecord.trajectoryHash === "string"
      ? runRecord.trajectoryHash
      : null;
  const replayOutputHash = computeRunOutputHash(runResult.value);
  const replayStatus: "MATCH" | "NONDETERMINISTIC" =
    expectedOutputHash === replayOutputHash ? "MATCH" : "NONDETERMINISTIC";

  await persistReplayResult({
    runId,
    status: replayStatus,
    outputHash: replayOutputHash,
    errorMessage:
      replayStatus === "NONDETERMINISTIC"
        ? "Replay output hash mismatch against stored trajectory hash."
        : null,
  });

  return ok({
    runId,
    replayStatus,
    expectedOutputHash,
    replayOutputHash,
  });
}
