import { db, type DBConnection } from "~/server/db";
import { wellValveState } from "~/server/db/schema";

export type ValveAuditState = (typeof wellValveState.$inferInsert)["state"];

export async function recordValveTransition(params: {
  wellIds: readonly string[];
  state: ValveAuditState;
  irrigationEventId: string;
  reason: string;
  transitionedAt: Date;
  executor?: DBConnection;
}): Promise<void> {
  if (params.wellIds.length === 0) return;

  const conn = params.executor ?? db;
  await conn.insert(wellValveState).values(
    params.wellIds.map((wellId) => ({
      wellId,
      state: params.state,
      irrigationEventId: params.irrigationEventId,
      reason: params.reason,
      transitionedAt: params.transitionedAt,
    })),
  );
}

export async function recordValveClosureSequence(params: {
  wellIds: readonly string[];
  irrigationEventId: string;
  closingReason: string;
  closedReason: string;
  transitionedAt: Date;
  executor?: DBConnection;
}): Promise<void> {
  if (params.wellIds.length === 0) return;

  await recordValveTransition({
    wellIds: params.wellIds,
    state: "CLOSING",
    irrigationEventId: params.irrigationEventId,
    reason: params.closingReason,
    transitionedAt: params.transitionedAt,
    executor: params.executor,
  });

  await recordValveTransition({
    wellIds: params.wellIds,
    state: "CLOSED",
    irrigationEventId: params.irrigationEventId,
    reason: params.closedReason,
    transitionedAt: params.transitionedAt,
    executor: params.executor,
  });
}
