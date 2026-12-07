import { logger } from "~/lib/logger";
import { resolveProviderInputsForRun } from "./providerResolver";
import { evaluateAndPersistRunDiff } from "./runDiffService";
import { computeRunOutputHash } from "./runOutputHash";
import { writeSimulationReadings } from "./shadowIngestService";
import { simulateIrrigationRun } from "./simulateIrrigationRun";
import { assertIrrigationTransition } from "./simulation";
import {
  INITIAL_WATER_DEBT_M3,
  INITIAL_WATER_LEVEL_M,
  MAX_PRESSURE_MULTIPLIER,
  NOMINAL_PRESSURE_PA,
  syntheticPressurePa,
} from "./simulationPhysicsDefaults";
import {
  recordValveClosureSequence,
  recordValveTransition,
} from "./valveAuditService";
import {
  completeWithFailure,
  fetchQueuedRuns,
  findLatestCompletedBaseRun,
  isCancelledState,
  loadEventRecord,
  loadExecutionStatuses,
  loadRunExecutionContext,
  markRunCancelled,
  persistRunCompletion,
  persistRunInputMetadata,
  type QueuedRunRecord,
  transitionToRunning,
} from "./worker/irrigationRunRepository";
import {
  buildInputEnvelope,
  buildSummaryHash,
  computeActualConsumptionM3,
  computeAreaM2,
  computeRunCostBreakdown,
  computeTotalBaselineFlowM3Hr,
  SHADOW_GENERATOR_VERSION,
  SHADOW_READING_CHUNK_SIZE,
} from "./worker/runMetricsAndCost";
import { synthesizeShadowReadings } from "./worker/sensorTelemetrySynthesizer";

export type WorkerSummary = {
  scanned: number;
  started: number;
  completed: number;
  failed: number;
  cancelled: number;
};

type RunOutcome = "completed" | "failed" | "cancelled";

async function failRun(
  queued: QueuedRunRecord,
  failureCode: string,
  failureMessage: string,
): Promise<"failed"> {
  await completeWithFailure({
    irrigationEventId: queued.irrigationEventId,
    simulationRunId: queued.simulationRunId,
    failureCode,
    failureMessage,
  });
  return "failed";
}

async function processQueuedRun(queued: QueuedRunRecord): Promise<RunOutcome> {
  const eventRecord = await loadEventRecord(queued.irrigationEventId);
  if (!eventRecord) {
    return failRun(
      queued,
      "MISSING_EVENT",
      "Irrigation event disappeared before worker execution.",
    );
  }

  if (eventRecord.status === "CANCELLED") {
    await markRunCancelled(queued.simulationRunId, new Date());
    return "cancelled";
  }

  const preRunStatuses = await loadExecutionStatuses({
    irrigationEventId: eventRecord.id,
    simulationRunId: queued.simulationRunId,
  });

  if (isCancelledState(preRunStatuses)) {
    await markRunCancelled(queued.simulationRunId, new Date());
    return "cancelled";
  }

  if (!preRunStatuses.eventStatus) {
    return failRun(
      queued,
      "MISSING_EVENT",
      "Irrigation event disappeared before RUNNING transition.",
    );
  }

  assertIrrigationTransition(preRunStatuses.eventStatus, "RUNNING");

  const now = new Date();
  await transitionToRunning({
    irrigationEventId: eventRecord.id,
    simulationRunId: queued.simulationRunId,
    now,
  });

  const postRunningStatuses = await loadExecutionStatuses({
    irrigationEventId: eventRecord.id,
    simulationRunId: queued.simulationRunId,
  });

  if (isCancelledState(postRunningStatuses)) {
    await markRunCancelled(queued.simulationRunId, now);
    return "cancelled";
  }

  await recordValveTransition({
    wellIds: eventRecord.wellIds,
    state: "OPEN",
    irrigationEventId: eventRecord.id,
    reason: "Worker started execution.",
    transitionedAt: now,
  });

  const { farmRecord, wellRecords, sensorRecords } =
    await loadRunExecutionContext({
      farmId: eventRecord.farmId,
      wellIds: eventRecord.wellIds,
    });

  // Preserve NO_ACTIVE_SENSORS precedence before MISSING_FARM.
  if (sensorRecords.length === 0) {
    return failRun(
      queued,
      "NO_ACTIVE_SENSORS",
      "No active sensors available for the selected wells.",
    );
  }

  const areaM2 = computeAreaM2(farmRecord?.totalAreaAcres);
  if (!farmRecord) {
    return failRun(
      queued,
      "MISSING_FARM",
      "Farm record not found while processing irrigation event.",
    );
  }

  const providerInputs = await resolveProviderInputsForRun({
    farmId: eventRecord.farmId,
    districtId: farmRecord.districtId,
    at: now,
  });

  if (!providerInputs.ok) {
    return failRun(
      queued,
      providerInputs.error.code,
      providerInputs.error.message,
    );
  }

  const totalBaselineFlowM3Hr = computeTotalBaselineFlowM3Hr(wellRecords);
  const inputEnvelope = buildInputEnvelope({
    farmId: eventRecord.farmId,
    irrigationEventId: eventRecord.id,
    wellIds: eventRecord.wellIds,
    durationMinutes: eventRecord.durationMinutes,
    areaM2,
    startTimestamp: now,
    totalBaselineFlowM3Hr,
  });

  await persistRunInputMetadata({
    simulationRunId: queued.simulationRunId,
    inputEnvelope,
    providerSnapshot: providerInputs.value.providerSnapshot,
    adapterUnitVersion: providerInputs.value.adapterUnitVersion,
  });

  const runResult = simulateIrrigationRun({
    startTimestamp: now,
    horizonSeconds: eventRecord.durationMinutes * 60,
    areaM2,
    initialWaterLevelM: INITIAL_WATER_LEVEL_M,
    initialWaterDebtM3: INITIAL_WATER_DEBT_M3,
    getHydrologyInputsAt: ({ elapsedSeconds }) => ({
      et0DepthRateMps: providerInputs.value.et0DepthRateMps,
      kc: providerInputs.value.kc,
      stressCoefficient: providerInputs.value.stressCoefficient,
      drainageCoefficientPerSecond:
        providerInputs.value.drainageCoefficientPerSecond,
      fieldCapacityDepthM: providerInputs.value.fieldCapacityDepthM,
      valveOpen: true,
      inflowMode: "pressure_aware",
      baseFlowRateM3s: totalBaselineFlowM3Hr / 3600,
      pressurePa: syntheticPressurePa(elapsedSeconds),
      nominalPressurePa: NOMINAL_PRESSURE_PA,
      maxPressureMultiplier: MAX_PRESSURE_MULTIPLIER,
    }),
    shouldCancel: () => false,
  });

  if (!runResult.ok) {
    return failRun(queued, runResult.error.code, runResult.error.message);
  }

  const readings = synthesizeShadowReadings(
    runResult.value.samples,
    sensorRecords,
    totalBaselineFlowM3Hr,
  );

  await writeSimulationReadings({
    simulationRunId: queued.simulationRunId,
    irrigationEventId: eventRecord.id,
    generatorVersion: SHADOW_GENERATOR_VERSION,
    readings,
    chunkSize: SHADOW_READING_CHUNK_SIZE,
  });

  const endedAt = new Date();
  const actualConsumptionM3 = computeActualConsumptionM3(
    totalBaselineFlowM3Hr,
    eventRecord.durationMinutes,
  );
  const { runCostUsd, costBreakdown } = computeRunCostBreakdown({
    integrationStepCount: runResult.value.integrationStepCount,
    readingCount: readings.length,
  });

  const preCompleteStatuses = await loadExecutionStatuses({
    irrigationEventId: eventRecord.id,
    simulationRunId: queued.simulationRunId,
  });

  if (isCancelledState(preCompleteStatuses)) {
    await markRunCancelled(queued.simulationRunId, endedAt);
    return "cancelled";
  }

  if (!preCompleteStatuses.eventStatus) {
    return failRun(
      queued,
      "MISSING_EVENT",
      "Irrigation event disappeared before COMPLETED transition.",
    );
  }

  assertIrrigationTransition(preCompleteStatuses.eventStatus, "COMPLETED");

  await persistRunCompletion({
    irrigationEventId: eventRecord.id,
    simulationRunId: queued.simulationRunId,
    endedAt,
    actualConsumptionM3,
    simulationOutput: runResult.value,
    readingCount: runResult.value.samples.length,
    trajectoryHash: computeRunOutputHash(runResult.value),
    summaryHash: buildSummaryHash(runResult.value, readings.length),
    queueWaitTimeMs: Math.max(0, now.getTime() - queued.runCreatedAt.getTime()),
    executionTimeMs: Math.max(0, endedAt.getTime() - now.getTime()),
    runCostUsd,
    costBreakdown,
  });

  const baseRun = await findLatestCompletedBaseRun({
    farmId: eventRecord.farmId,
    excludeRunId: queued.simulationRunId,
  });

  if (baseRun) {
    const diffResult = await evaluateAndPersistRunDiff({
      baseRunId: baseRun.id,
      candidateRunId: queued.simulationRunId,
    });

    if (!diffResult.ok) {
      logger.warn(
        {
          baseRunId: baseRun.id,
          candidateRunId: queued.simulationRunId,
          error: diffResult.error,
        },
        "irrigation.worker.run_diff_failed",
      );
    }
  }

  await recordValveClosureSequence({
    wellIds: eventRecord.wellIds,
    irrigationEventId: eventRecord.id,
    closingReason: "Run completed, closing valves.",
    closedReason: "Run completed and valves closed.",
    transitionedAt: endedAt,
  });

  logger.info(
    {
      irrigationEventId: eventRecord.id,
      simulationRunId: queued.simulationRunId,
      sampleCount: runResult.value.samples.length,
      readingCount: readings.length,
      districtId: farmRecord.districtId,
    },
    "irrigation.worker.completed",
  );

  return "completed";
}

export async function processQueuedIrrigationEvents(
  limit = 10,
): Promise<WorkerSummary> {
  const queued = await fetchQueuedRuns(limit);

  const summary: WorkerSummary = {
    scanned: queued.length,
    started: queued.length,
    completed: 0,
    failed: 0,
    cancelled: 0,
  };

  for (const item of queued) {
    try {
      const result = await processQueuedRun(item);
      if (result === "completed") summary.completed += 1;
      if (result === "failed") summary.failed += 1;
      if (result === "cancelled") summary.cancelled += 1;
    } catch (error) {
      summary.failed += 1;
      logger.error(
        {
          irrigationEventId: item.irrigationEventId,
          simulationRunId: item.simulationRunId,
          error,
        },
        "irrigation.worker.unhandled_error",
      );

      await completeWithFailure({
        irrigationEventId: item.irrigationEventId,
        simulationRunId: item.simulationRunId,
        failureCode: "WORKER_UNHANDLED_ERROR",
        failureMessage:
          error instanceof Error
            ? error.message
            : "Unhandled worker execution error.",
      });
    }
  }

  return summary;
}
