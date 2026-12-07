import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import { farmWell, well, wellStatusHistory } from "~/server/db/schema";

type WellValveState = (typeof well.$inferInsert)["valveState"];

export function toNullableNumber(value: unknown): number | null {
  return value != null ? Number(value) : null;
}

export function deriveValveState(
  targetFlowM3Hr: number,
  maxFlow: number | null,
): WellValveState {
  if (targetFlowM3Hr <= 0) return "closed";
  if (maxFlow != null && targetFlowM3Hr >= maxFlow) return "open";
  return "partially_open";
}

export async function getFarmWellFlowControls(
  db: DBConnection,
  farmId: string,
) {
  const rows = await db
    .select({
      wellId: well.id,
      wellName: well.name,
      valveState: well.valveState,
      targetFlowRateM3Hr: well.targetFlowRateM3Hr,
      baselineFlowRateM3Hr: well.baselineFlowRateM3Hr,
      maxFlowRateM3Hr: well.maxFlowRateM3Hr,
      status: well.status,
    })
    .from(farmWell)
    .innerJoin(well, eq(farmWell.wellId, well.id))
    .where(eq(farmWell.farmId, farmId))
    .orderBy(well.name);

  return rows.map((row) => {
    const baseline = toNullableNumber(row.baselineFlowRateM3Hr);
    const target = toNullableNumber(row.targetFlowRateM3Hr);
    const max = toNullableNumber(row.maxFlowRateM3Hr);
    const suggestedTarget = target ?? baseline ?? max ?? 0;

    return {
      wellId: row.wellId,
      wellName: row.wellName,
      valveState: row.valveState,
      status: row.status,
      targetFlowRateM3Hr: target,
      baselineFlowRateM3Hr: baseline,
      maxFlowRateM3Hr: max,
      suggestedTargetFlowM3Hr: suggestedTarget,
    };
  });
}

export async function setWellFlowControl(
  db: DBConnection,
  params: {
    farmId: string;
    wellId: string;
    targetFlowM3Hr: number;
    note?: string;
    changedBy: string;
  },
) {
  const [farmWellRecord] = await db
    .select({
      wellId: well.id,
      status: well.status,
      targetFlowRateM3Hr: well.targetFlowRateM3Hr,
      baselineFlowRateM3Hr: well.baselineFlowRateM3Hr,
      maxFlowRateM3Hr: well.maxFlowRateM3Hr,
    })
    .from(farmWell)
    .innerJoin(well, eq(farmWell.wellId, well.id))
    .where(
      and(eq(farmWell.farmId, params.farmId), eq(well.id, params.wellId)),
    )
    .limit(1);

  if (!farmWellRecord) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Well is not assigned to this farm.",
    });
  }

  const maxFlow = toNullableNumber(farmWellRecord.maxFlowRateM3Hr);

  if (maxFlow != null && params.targetFlowM3Hr > maxFlow) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Requested flow exceeds maximum allowed flow (${maxFlow} m3/hr).`,
    });
  }

  const nextValveState = deriveValveState(params.targetFlowM3Hr, maxFlow);

  const [updated] = await db
    .update(well)
    .set({
      targetFlowRateM3Hr: params.targetFlowM3Hr.toFixed(2),
      valveState: nextValveState,
      updatedAt: new Date(),
    })
    .where(eq(well.id, params.wellId))
    .returning({
      wellId: well.id,
      targetFlowRateM3Hr: well.targetFlowRateM3Hr,
      valveState: well.valveState,
      baselineFlowRateM3Hr: well.baselineFlowRateM3Hr,
      maxFlowRateM3Hr: well.maxFlowRateM3Hr,
    });

  if (!updated) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Well not found.",
    });
  }

  await db.insert(wellStatusHistory).values({
    wellId: params.wellId,
    changedBy: params.changedBy,
    toStatus: farmWellRecord.status,
    reason:
      `Flow control set to ${params.targetFlowM3Hr.toFixed(2)} m3/hr` +
      (params.note ? ` (${params.note})` : ""),
  });

  return {
    wellId: updated.wellId,
    targetFlowM3Hr: params.targetFlowM3Hr,
    persistedTargetFlowM3Hr: toNullableNumber(updated.targetFlowRateM3Hr),
    valveState: updated.valveState,
    baselineFlowRateM3Hr: toNullableNumber(updated.baselineFlowRateM3Hr),
    maxFlowRateM3Hr: toNullableNumber(updated.maxFlowRateM3Hr),
  };
}
