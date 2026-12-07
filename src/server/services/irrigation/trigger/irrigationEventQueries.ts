import { and, desc, eq } from "drizzle-orm";

import { db } from "~/server/db";
import { irrigationEvent, irrigationSimulationRun } from "~/server/db/schema";

export type IrrigationEventStatusValue =
  (typeof irrigationEvent.$inferSelect)["status"];
export type IrrigationDebitStatusValue =
  (typeof irrigationEvent.$inferSelect)["quotaDebitStatus"];
export type SimulationRunStatusValue =
  (typeof irrigationSimulationRun.$inferSelect)["runStatus"];

export type EventStatusResult = {
  irrigationEventId: string;
  status: IrrigationEventStatusValue;
  startedAt: Date | null;
  endedAt: Date | null;
  quotaDebitStatus: IrrigationDebitStatusValue;
  quotaDebitAttempts: number;
  failureCode: string | null;
  failureMessage: string | null;
  simulationRun: {
    id: string;
    runStatus: SimulationRunStatusValue;
    engineVersion: string;
    hydrologyModelVersion: string;
    queueJobId: string | null;
    createdAt: Date;
    completedAt: Date | null;
  } | null;
};

export type ListRecentResult = {
  id: string;
  status: IrrigationEventStatusValue;
  durationMinutes: number;
  createdAt: Date;
  startedAt: Date | null;
  endedAt: Date | null;
  quotaDebitStatus: IrrigationDebitStatusValue;
};

export async function getIrrigationEventStatus(
  farmId: string,
  irrigationEventId: string,
): Promise<EventStatusResult | null> {
  const [event] = await db
    .select({
      id: irrigationEvent.id,
      status: irrigationEvent.status,
      startedAt: irrigationEvent.startedAt,
      endedAt: irrigationEvent.endedAt,
      quotaDebitStatus: irrigationEvent.quotaDebitStatus,
      quotaDebitAttempts: irrigationEvent.quotaDebitAttempts,
      failureCode: irrigationEvent.failureCode,
      failureMessage: irrigationEvent.failureMessage,
    })
    .from(irrigationEvent)
    .where(
      and(
        eq(irrigationEvent.id, irrigationEventId),
        eq(irrigationEvent.farmId, farmId),
      ),
    )
    .limit(1);

  if (!event) {
    return null;
  }

  const [run] = await db
    .select({
      id: irrigationSimulationRun.id,
      runStatus: irrigationSimulationRun.runStatus,
      engineVersion: irrigationSimulationRun.engineVersion,
      hydrologyModelVersion: irrigationSimulationRun.hydrologyModelVersion,
      queueJobId: irrigationSimulationRun.queueJobId,
      createdAt: irrigationSimulationRun.createdAt,
      completedAt: irrigationSimulationRun.completedAt,
    })
    .from(irrigationSimulationRun)
    .where(
      and(
        eq(irrigationSimulationRun.irrigationEventId, event.id),
        eq(irrigationSimulationRun.isPrimary, true),
      ),
    )
    .orderBy(desc(irrigationSimulationRun.createdAt))
    .limit(1);

  return {
    irrigationEventId: event.id,
    status: event.status,
    startedAt: event.startedAt,
    endedAt: event.endedAt,
    quotaDebitStatus: event.quotaDebitStatus,
    quotaDebitAttempts: event.quotaDebitAttempts,
    failureCode: event.failureCode,
    failureMessage: event.failureMessage,
    simulationRun: run
      ? {
          id: run.id,
          runStatus: run.runStatus,
          engineVersion: run.engineVersion,
          hydrologyModelVersion: run.hydrologyModelVersion,
          queueJobId: run.queueJobId,
          createdAt: run.createdAt,
          completedAt: run.completedAt,
        }
      : null,
  };
}

export async function listRecentIrrigationEvents(params: {
  farmId: string;
  limit: number;
  offset: number;
}): Promise<ListRecentResult[]> {
  return db
    .select({
      id: irrigationEvent.id,
      status: irrigationEvent.status,
      durationMinutes: irrigationEvent.durationMinutes,
      createdAt: irrigationEvent.createdAt,
      startedAt: irrigationEvent.startedAt,
      endedAt: irrigationEvent.endedAt,
      quotaDebitStatus: irrigationEvent.quotaDebitStatus,
    })
    .from(irrigationEvent)
    .where(eq(irrigationEvent.farmId, params.farmId))
    .orderBy(desc(irrigationEvent.createdAt))
    .limit(params.limit)
    .offset(params.offset);
}
