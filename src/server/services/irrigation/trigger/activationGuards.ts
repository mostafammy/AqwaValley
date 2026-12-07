import { TRPCError } from "@trpc/server";
import { and, eq, inArray, sql } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import {
  farmWell,
  irrigationEvent,
  irrigationRecommendation,
} from "~/server/db/schema";
import type { IrrigationEventStatus } from "../simulation";

const MAX_IRRIGATION_DURATION_MINUTES = 24 * 60;

export const NON_TERMINAL_EVENT_STATUSES: readonly IrrigationEventStatus[] = [
  "REQUESTED",
  "QUEUED",
  "RUNNING",
  "DEBIT_PENDING",
];

export const TERMINAL_EVENT_STATUSES: readonly IrrigationEventStatus[] = [
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

export type ReadExecutor = Pick<DBConnection, "select">;

export function assertDurationMinutes(value: number): void {
  if (
    !Number.isInteger(value) ||
    value <= 0 ||
    value > MAX_IRRIGATION_DURATION_MINUTES
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "durationMinutes must be an integer in range [1, 1440].",
    });
  }
}

export async function assertRecommendationBelongsToFarm(
  executor: ReadExecutor,
  farmId: string,
  recommendationId: string,
): Promise<void> {
  const [record] = await executor
    .select({ id: irrigationRecommendation.id })
    .from(irrigationRecommendation)
    .where(
      and(
        eq(irrigationRecommendation.id, recommendationId),
        eq(irrigationRecommendation.farmId, farmId),
      ),
    )
    .limit(1);

  if (!record) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Irrigation recommendation was not found for this farm.",
    });
  }
}

export async function assertWellsBelongToFarm(
  executor: ReadExecutor,
  farmId: string,
  wellIds: readonly string[],
): Promise<void> {
  if (wellIds.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "At least one well is required.",
    });
  }

  const links = await executor
    .select({ wellId: farmWell.wellId })
    .from(farmWell)
    .where(
      and(
        eq(farmWell.farmId, farmId),
        inArray(farmWell.wellId, [...wellIds]),
      ),
    );

  if (links.length !== wellIds.length) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "One or more selected wells are not assigned to the farm.",
    });
  }
}

export async function acquireWellAdvisoryLocks(
  tx: DBConnection,
  sortedWellIds: readonly string[],
): Promise<void> {
  // Sequential lock acquisition in sorted order prevents cross-request deadlocks.
  for (const wellId of sortedWellIds) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${wellId}))`);
  }
}

export async function assertNoWellClaimConflicts(
  executor: ReadExecutor,
  sortedWellIds: readonly string[],
): Promise<void> {
  const overlappingEvents = await executor
    .select({
      id: irrigationEvent.id,
      status: irrigationEvent.status,
      wellIds: irrigationEvent.wellIds,
    })
    .from(irrigationEvent)
    .where(inArray(irrigationEvent.status, [...NON_TERMINAL_EVENT_STATUSES]));

  const claimedWellIds = sortedWellIds.filter((wellId) =>
    overlappingEvents.some((event) => event.wellIds.includes(wellId)),
  );

  if (claimedWellIds.length > 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `One or more wells are already claimed by active irrigation events: ${claimedWellIds.join(", ")}.`,
    });
  }
}
