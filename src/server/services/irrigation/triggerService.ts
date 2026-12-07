import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

import { db } from "~/server/db";
import { irrigationEvent, irrigationSimulationRun } from "~/server/db/schema";
import { HydrologyModelV1, IrrigationPhysicsEngine } from "./simulation";
import {
  acquireWellAdvisoryLocks,
  assertDurationMinutes,
  assertNoWellClaimConflicts,
  assertRecommendationBelongsToFarm,
  assertWellsBelongToFarm,
  TERMINAL_EVENT_STATUSES,
} from "./trigger/activationGuards";
import {
  getIrrigationEventStatus,
  listRecentIrrigationEvents,
  type EventStatusResult,
  type ListRecentResult,
} from "./trigger/irrigationEventQueries";
import {
  recordValveClosureSequence,
  recordValveTransition,
} from "./valveAuditService";

export type ActivationInput = {
  farmId: string;
  recommendationId: string;
  requestedByUserId: string;
  wellIds: string[];
  durationMinutes: number;
  planSource?: string;
  modelMode?: "production" | "demo";
};

export type ActivationResult = {
  irrigationEventId: string;
  simulationRunId: string;
  status: "QUEUED";
  queueJobId: string;
};

export type { EventStatusResult, ListRecentResult };
export { getIrrigationEventStatus, listRecentIrrigationEvents };

const DEFAULT_ENGINE_VERSIONS = (() => {
  const engine = new IrrigationPhysicsEngine(new HydrologyModelV1());
  return {
    engineVersion: engine.engineVersion,
    hydrologyModelVersion: engine.hydrologyModelVersion,
  };
})();

export async function startIrrigationActivation(
  input: ActivationInput,
): Promise<ActivationResult> {
  assertDurationMinutes(input.durationMinutes);

  const requestedWellIds = [...new Set(input.wellIds)].sort();

  return db.transaction(async (tx) => {
    await assertRecommendationBelongsToFarm(
      tx,
      input.farmId,
      input.recommendationId,
    );
    await assertWellsBelongToFarm(tx, input.farmId, requestedWellIds);
    await acquireWellAdvisoryLocks(tx, requestedWellIds);
    await assertNoWellClaimConflicts(tx, requestedWellIds);

    const now = new Date();
    const queueJobId = `irrigation:${input.farmId}:${now.getTime()}`;

    const [event] = await tx
      .insert(irrigationEvent)
      .values({
        farmId: input.farmId,
        recommendationId: input.recommendationId,
        triggeredByUserId: input.requestedByUserId,
        wellIds: requestedWellIds,
        status: "QUEUED",
        planSource: input.planSource ?? "recommendation",
        durationMinutes: input.durationMinutes,
        quotaDebitStatus: "PENDING",
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: irrigationEvent.id });

    if (!event) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create irrigation event.",
      });
    }

    const [simRun] = await tx
      .insert(irrigationSimulationRun)
      .values({
        irrigationEventId: event.id,
        isPrimary: true,
        queueJobId,
        runStatus: "QUEUED",
        engineVersion: DEFAULT_ENGINE_VERSIONS.engineVersion,
        hydrologyModelVersion: DEFAULT_ENGINE_VERSIONS.hydrologyModelVersion,
        modelMode: input.modelMode ?? "production",
        startTimestamp: now,
        timezone: "UTC",
        createdAt: now,
      })
      .returning({ id: irrigationSimulationRun.id });

    if (!simRun) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create irrigation simulation run.",
      });
    }

    await recordValveTransition({
      wellIds: requestedWellIds,
      state: "OPENING",
      irrigationEventId: event.id,
      reason: "Irrigation activation accepted and queued.",
      transitionedAt: now,
      executor: tx,
    });

    return {
      irrigationEventId: event.id,
      simulationRunId: simRun.id,
      status: "QUEUED" as const,
      queueJobId,
    };
  });
}

export async function cancelIrrigationActivation(params: {
  farmId: string;
  irrigationEventId: string;
  cancelledByUserId: string;
}): Promise<{ irrigationEventId: string; status: "CANCELLED" }> {
  const [event] = await db
    .select({
      id: irrigationEvent.id,
      status: irrigationEvent.status,
      wellIds: irrigationEvent.wellIds,
    })
    .from(irrigationEvent)
    .where(
      and(
        eq(irrigationEvent.id, params.irrigationEventId),
        eq(irrigationEvent.farmId, params.farmId),
      ),
    )
    .limit(1);

  if (!event) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Irrigation event not found.",
    });
  }

  if (TERMINAL_EVENT_STATUSES.includes(event.status)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Irrigation event cannot be cancelled from status ${event.status}.`,
    });
  }

  const now = new Date();

  await db
    .update(irrigationEvent)
    .set({
      status: "CANCELLED",
      endedAt: now,
      updatedAt: now,
      failureCode: "CANCELLED_BY_USER",
      failureMessage: `Cancelled by user ${params.cancelledByUserId}.`,
    })
    .where(eq(irrigationEvent.id, event.id));

  await db
    .update(irrigationSimulationRun)
    .set({ runStatus: "CANCELLED", completedAt: now })
    .where(
      and(
        eq(irrigationSimulationRun.irrigationEventId, event.id),
        eq(irrigationSimulationRun.isPrimary, true),
      ),
    );

  await recordValveClosureSequence({
    wellIds: event.wellIds,
    irrigationEventId: event.id,
    closingReason: "Cancellation requested by user.",
    closedReason: "Irrigation cancelled and valves closed.",
    transitionedAt: now,
  });

  return {
    irrigationEventId: event.id,
    status: "CANCELLED",
  };
}
