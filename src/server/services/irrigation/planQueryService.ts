import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import { farm, irrigationRecommendation } from "~/server/db/schema";
import {
  ensureUserCanAccessFarm,
  type FarmAccessContext,
} from "./farmAccessGuard";
import { fetchQuotaContext, fetchSoilReadings } from "./recommend_helpers";

type SoilReadingValue = Awaited<ReturnType<typeof fetchSoilReadings>>[string];

export async function getLatestPlan(db: DBConnection, farmId: string) {
  const [latest] = await db
    .select()
    .from(irrigationRecommendation)
    .where(eq(irrigationRecommendation.farmId, farmId))
    .orderBy(desc(irrigationRecommendation.createdAt))
    .limit(1);

  return latest ?? null;
}

export async function activatePlan(ctx: FarmAccessContext, planId: string) {
  const [planRecord] = await ctx.db
    .select({ farmId: irrigationRecommendation.farmId })
    .from(irrigationRecommendation)
    .where(eq(irrigationRecommendation.id, planId))
    .limit(1);

  if (!planRecord) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Irrigation plan not found",
    });
  }

  await ensureUserCanAccessFarm(ctx, planRecord.farmId);

  await ctx.db
    .update(irrigationRecommendation)
    .set({ status: "COMPLETED" })
    .where(
      and(
        eq(irrigationRecommendation.farmId, planRecord.farmId),
        eq(irrigationRecommendation.status, "ACTIVATED"),
      ),
    );

  const [updated] = await ctx.db
    .update(irrigationRecommendation)
    .set({
      status: "ACTIVATED",
      activatedAt: new Date(),
    })
    .where(eq(irrigationRecommendation.id, planId))
    .returning();

  if (!updated) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message:
        "Could not activate plan: recommendation not found or deleted.",
    });
  }

  return updated;
}

export async function listPlans(
  db: DBConnection,
  farmId: string,
  limit: number,
  offset: number,
) {
  return db
    .select({
      id: irrigationRecommendation.id,
      farmId: irrigationRecommendation.farmId,
      totalLitres: irrigationRecommendation.totalLitres,
      modelUsed: irrigationRecommendation.modelUsed,
      fallback: irrigationRecommendation.fallback,
      status: irrigationRecommendation.status,
      createdAt: irrigationRecommendation.createdAt,
      activatedAt: irrigationRecommendation.activatedAt,
      plan: irrigationRecommendation.plan,
    })
    .from(irrigationRecommendation)
    .where(eq(irrigationRecommendation.farmId, farmId))
    .orderBy(desc(irrigationRecommendation.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getFarmLiveInputs(db: DBConnection, farmId: string) {
  const [farmRecord] = await db
    .select({
      id: farm.id,
      monthlyQuotaM3: farm.monthlyQuotaM3,
    })
    .from(farm)
    .where(eq(farm.id, farmId))
    .limit(1);

  if (!farmRecord) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Farm not found",
    });
  }

  const [soilReadingMap, quota] = await Promise.all([
    fetchSoilReadings(farmId),
    fetchQuotaContext(farmId, farmRecord.monthlyQuotaM3),
  ]);

  const readings = Object.values(soilReadingMap).filter(
    (r): r is NonNullable<SoilReadingValue> & { humidityPct: number } =>
      r !== null && r.humidityPct !== null,
  );
  const avgSoilMoisture =
    readings.length > 0
      ? readings.reduce((sum, r) => sum + r.humidityPct, 0) / readings.length
      : null;

  return {
    avgSoilMoisture,
    remainingQuotaLitres: quota.remainingLitres,
  };
}
