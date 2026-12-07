import { and, asc, desc, eq, inArray, not } from "drizzle-orm";

import { db } from "~/server/db";
import {
  farm,
  irrigationEvent,
  irrigationSimulationRun,
  sensors,
  well,
} from "~/server/db/schema";
import { hashCanonical, toCanonicalJsonObject } from "../simulationHashing";
import { recordValveClosureSequence } from "../valveAuditService";
import {
  PRICING_SNAPSHOT_VERSION,
  type SimulationOutput,
} from "./runMetricsAndCost";

export type IrrigationEventStatus = (typeof irrigationEvent.$inferSelect)["status"];
export type SimulationRunStatus =
  (typeof irrigationSimulationRun.$inferSelect)["runStatus"];

export type QueuedRunRecord = {
  irrigationEventId: string;
  simulationRunId: string;
  runCreatedAt: Date;
};

export interface ExecutionStatuses {
  eventStatus: IrrigationEventStatus | null;
  runStatus: SimulationRunStatus | null;
}

export function isCancelledState(statuses: ExecutionStatuses): boolean {
  return (
    statuses.eventStatus === "CANCELLED" || statuses.runStatus === "CANCELLED"
  );
}

export async function fetchQueuedRuns(
  limit: number,
): Promise<QueuedRunRecord[]> {
  return db
    .select({
      irrigationEventId: irrigationEvent.id,
      simulationRunId: irrigationSimulationRun.id,
      runCreatedAt: irrigationSimulationRun.createdAt,
    })
    .from(irrigationEvent)
    .innerJoin(
      irrigationSimulationRun,
      eq(irrigationSimulationRun.irrigationEventId, irrigationEvent.id),
    )
    .where(
      and(
        eq(irrigationEvent.status, "QUEUED"),
        eq(irrigationSimulationRun.runStatus, "QUEUED"),
      ),
    )
    .orderBy(asc(irrigationEvent.createdAt))
    .limit(Math.max(1, limit));
}

export async function loadEventRecord(irrigationEventId: string) {
  const [eventRecord] = await db
    .select({
      id: irrigationEvent.id,
      farmId: irrigationEvent.farmId,
      wellIds: irrigationEvent.wellIds,
      durationMinutes: irrigationEvent.durationMinutes,
      status: irrigationEvent.status,
    })
    .from(irrigationEvent)
    .where(eq(irrigationEvent.id, irrigationEventId))
    .limit(1);

  return eventRecord;
}

export async function loadExecutionStatuses(params: {
  irrigationEventId: string;
  simulationRunId: string;
}): Promise<ExecutionStatuses> {
  const [eventRow] = await db
    .select({ status: irrigationEvent.status })
    .from(irrigationEvent)
    .where(eq(irrigationEvent.id, params.irrigationEventId))
    .limit(1);

  const [runRow] = await db
    .select({ runStatus: irrigationSimulationRun.runStatus })
    .from(irrigationSimulationRun)
    .where(eq(irrigationSimulationRun.id, params.simulationRunId))
    .limit(1);

  return {
    eventStatus: eventRow?.status ?? null,
    runStatus: runRow?.runStatus ?? null,
  };
}

export async function markRunCancelled(
  simulationRunId: string,
  completedAt: Date,
  onlyIfNotCancelled = false,
): Promise<void> {
  const whereClause = onlyIfNotCancelled
    ? and(
        eq(irrigationSimulationRun.id, simulationRunId),
        not(eq(irrigationSimulationRun.runStatus, "CANCELLED")),
      )
    : eq(irrigationSimulationRun.id, simulationRunId);

  await db
    .update(irrigationSimulationRun)
    .set({ runStatus: "CANCELLED", completedAt })
    .where(whereClause);
}

export async function transitionToRunning(params: {
  irrigationEventId: string;
  simulationRunId: string;
  now: Date;
}): Promise<void> {
  await db
    .update(irrigationEvent)
    .set({
      status: "RUNNING",
      startedAt: params.now,
      updatedAt: params.now,
      failureCode: null,
      failureMessage: null,
    })
    .where(
      and(
        eq(irrigationEvent.id, params.irrigationEventId),
        not(eq(irrigationEvent.status, "CANCELLED")),
      ),
    );

  await db
    .update(irrigationSimulationRun)
    .set({ runStatus: "RUNNING" })
    .where(
      and(
        eq(irrigationSimulationRun.id, params.simulationRunId),
        not(eq(irrigationSimulationRun.runStatus, "CANCELLED")),
      ),
    );
}

export async function loadRunExecutionContext(params: {
  farmId: string;
  wellIds: readonly string[];
}) {
  const [farmRecord] = await db
    .select({
      totalAreaAcres: farm.totalAreaAcres,
      districtId: farm.districtId,
    })
    .from(farm)
    .where(eq(farm.id, params.farmId))
    .limit(1);

  const wellRecords = await db
    .select({
      id: well.id,
      baselineFlowRateM3Hr: well.baselineFlowRateM3Hr,
      maxFlowRateM3Hr: well.maxFlowRateM3Hr,
    })
    .from(well)
    .where(inArray(well.id, [...params.wellIds]));

  const sensorRecords = await db
    .select({
      id: sensors.id,
      wellId: sensors.wellId,
      type: sensors.type,
      unit: sensors.unit,
      isActive: sensors.isActive,
    })
    .from(sensors)
    .where(
      and(
        inArray(sensors.wellId, [...params.wellIds]),
        eq(sensors.isActive, true),
      ),
    );

  return { farmRecord, wellRecords, sensorRecords };
}

export async function persistRunInputMetadata(params: {
  simulationRunId: string;
  inputEnvelope: Record<string, unknown>;
  providerSnapshot: Record<string, unknown>;
  adapterUnitVersion: string;
}): Promise<void> {
  await db
    .update(irrigationSimulationRun)
    .set({
      inputHash: hashCanonical(params.inputEnvelope),
      inputEnvelopeJson: toCanonicalJsonObject(params.inputEnvelope),
      providerSnapshotHash: hashCanonical(params.providerSnapshot),
      providerSnapshotJson: toCanonicalJsonObject(params.providerSnapshot),
      adapterUnitVersion: params.adapterUnitVersion,
      pricingSnapshotVersion: PRICING_SNAPSHOT_VERSION,
    })
    .where(eq(irrigationSimulationRun.id, params.simulationRunId));
}

export async function persistRunCompletion(params: {
  irrigationEventId: string;
  simulationRunId: string;
  endedAt: Date;
  actualConsumptionM3: number;
  simulationOutput: SimulationOutput;
  readingCount: number;
  trajectoryHash: string;
  summaryHash: string;
  queueWaitTimeMs: number;
  executionTimeMs: number;
  runCostUsd: number;
  costBreakdown: Record<string, unknown>;
}): Promise<void> {
  await db
    .update(irrigationEvent)
    .set({
      status: "COMPLETED",
      endedAt: params.endedAt,
      updatedAt: params.endedAt,
      actualConsumptionM3: params.actualConsumptionM3.toFixed(4),
      quotaDebitM3: params.actualConsumptionM3.toFixed(4),
      quotaDebitStatus: "APPLIED",
      quotaDebitAttempts: 1,
    })
    .where(
      and(
        eq(irrigationEvent.id, params.irrigationEventId),
        not(eq(irrigationEvent.status, "CANCELLED")),
      ),
    );

  await db
    .update(irrigationSimulationRun)
    .set({
      runStatus: "COMPLETED",
      integrationStepCount: params.simulationOutput.integrationStepCount,
      retryCount: params.simulationOutput.retryCount,
      dtMinObservedS: Number(params.simulationOutput.dtMinObservedS).toFixed(4),
      dtMaxObservedS: Number(params.simulationOutput.dtMaxObservedS).toFixed(4),
      errorNormMax: params.simulationOutput.errorNormMax,
      errorNormP95: params.simulationOutput.errorNormP95,
      numericalDivergenceCount:
        params.simulationOutput.numericalDivergenceCount,
      massDebtPeakM3: Number(params.simulationOutput.massDebtPeakM3).toFixed(4),
      debtEventCount: params.simulationOutput.debtEventCount,
      trajectoryHash: params.trajectoryHash,
      summaryHash: params.summaryHash,
      phaseStepCountsJson: {
        total: params.simulationOutput.integrationStepCount,
      },
      qualityStateCountsJson: {
        VALID: params.readingCount,
        DEGRADED: 0,
        INVALID: 0,
      },
      anomalyCodeCountsJson: {},
      queueWaitTimeMs: params.queueWaitTimeMs,
      executionTimeMs: params.executionTimeMs,
      runCostUsd: params.runCostUsd.toFixed(6),
      runCostBreakdownJson: toCanonicalJsonObject(params.costBreakdown),
      completedAt: params.endedAt,
    })
    .where(
      and(
        eq(irrigationSimulationRun.id, params.simulationRunId),
        not(eq(irrigationSimulationRun.runStatus, "CANCELLED")),
      ),
    );
}

export async function findLatestCompletedBaseRun(params: {
  farmId: string;
  excludeRunId: string;
}) {
  const [baseRun] = await db
    .select({ id: irrigationSimulationRun.id })
    .from(irrigationSimulationRun)
    .innerJoin(
      irrigationEvent,
      eq(irrigationSimulationRun.irrigationEventId, irrigationEvent.id),
    )
    .where(
      and(
        eq(irrigationEvent.farmId, params.farmId),
        eq(irrigationSimulationRun.runStatus, "COMPLETED"),
        not(eq(irrigationSimulationRun.id, params.excludeRunId)),
      ),
    )
    .orderBy(
      desc(irrigationSimulationRun.completedAt),
      desc(irrigationSimulationRun.createdAt),
    )
    .limit(1);

  return baseRun;
}

export async function completeWithFailure(params: {
  irrigationEventId: string;
  simulationRunId: string;
  failureCode: string;
  failureMessage: string;
}): Promise<void> {
  const now = new Date();
  const statuses = await loadExecutionStatuses({
    irrigationEventId: params.irrigationEventId,
    simulationRunId: params.simulationRunId,
  });

  // Do not overwrite late cancellation with FAILED.
  if (isCancelledState(statuses)) {
    await markRunCancelled(params.simulationRunId, now, true);
    return;
  }

  const [event] = await db
    .select({ wellIds: irrigationEvent.wellIds })
    .from(irrigationEvent)
    .where(eq(irrigationEvent.id, params.irrigationEventId))
    .limit(1);

  await db
    .update(irrigationEvent)
    .set({
      status: "FAILED",
      endedAt: now,
      updatedAt: now,
      failureCode: params.failureCode,
      failureMessage: params.failureMessage,
      quotaDebitStatus: "FAILED",
    })
    .where(eq(irrigationEvent.id, params.irrigationEventId));

  await db
    .update(irrigationSimulationRun)
    .set({
      runStatus: "FAILED",
      completedAt: now,
    })
    .where(eq(irrigationSimulationRun.id, params.simulationRunId));

  if (event && event.wellIds.length > 0) {
    await recordValveClosureSequence({
      wellIds: event.wellIds,
      irrigationEventId: params.irrigationEventId,
      closingReason: `Run failed (${params.failureCode}), closing valves.`,
      closedReason: `Run failed (${params.failureCode}), valves closed.`,
      transitionedAt: now,
    });
  }
}
