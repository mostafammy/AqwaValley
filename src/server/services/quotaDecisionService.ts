import { eq } from "drizzle-orm";

import { district, farm } from "~/server/db/schema";
import {
  getDistrictBaselineM3,
  getDistrictConsumptionM3,
  getFarmBaselineM3,
  getFarmConsumptionM3,
  isFarmAllocationOutOfRange,
} from "./quota/quotaConsumptionRepository";
import {
  maybeCreateBreachEvent,
  persistDistrictSnapshot,
  persistFarmSnapshot,
  resolveEffectiveState,
} from "./quota/quotaDecisionPersistence";
import {
  deriveDecision,
  getPeriodBounds,
  resolveDistrictQuota,
  resolveFarmQuota,
  round2,
} from "./quota/quotaPolicy";
import type { PeriodType, QuotaDb, QuotaDecision } from "./quota/types";

export type {
  PeriodType,
  QuotaDecision,
  QuotaState,
  TrendDirection,
} from "./quota/types";

export async function computeFarmQuotaDecision(params: {
  db: QuotaDb;
  farmId: string;
  periodType: PeriodType;
  anchor?: Date;
  baselineWindow: number;
}): Promise<QuotaDecision> {
  const { db, farmId, periodType, anchor, baselineWindow } = params;
  const farmRecord = await db
    .select({
      id: farm.id,
      districtId: farm.districtId,
      monthlyQuotaM3: farm.monthlyQuotaM3,
      annualQuotaM3: farm.annualQuotaM3,
    })
    .from(farm)
    .where(eq(farm.id, farmId))
    .limit(1);

  const targetFarm = farmRecord[0];
  if (!targetFarm) {
    throw new Error("Farm not found");
  }

  const { periodStart, periodEnd } = getPeriodBounds(periodType, anchor);
  const [consumptionM3, baselineConsumptionM3, hasQualityIssue] =
    await Promise.all([
      getFarmConsumptionM3(db, farmId, periodStart, periodEnd),
      getFarmBaselineM3(db, farmId, periodType, periodStart, baselineWindow),
      isFarmAllocationOutOfRange(db, farmId),
    ]);

  const monthlyQuota = Number(targetFarm.monthlyQuotaM3 ?? 0);
  const annualQuota = Number(targetFarm.annualQuotaM3 ?? 0);
  const quotaM3 = resolveFarmQuota(periodType, monthlyQuota, annualQuota);

  const derived = deriveDecision({
    quotaM3,
    consumptionM3,
    baselineConsumptionM3,
    hasQualityIssue,
  });

  const effectiveState = await resolveEffectiveState(
    db,
    "farm",
    targetFarm.districtId,
    derived.rawState,
    targetFarm.id,
  );

  const decision: QuotaDecision = {
    scope: "farm",
    scopeId: targetFarm.id,
    districtId: targetFarm.districtId,
    periodType,
    periodStart,
    periodEnd,
    quotaM3,
    consumptionM3: round2(consumptionM3),
    utilizationPct: derived.utilizationPct,
    baselineConsumptionM3,
    trendDirection: derived.trendDirection,
    trendDeltaPct: derived.trendDeltaPct,
    rawState: derived.rawState,
    effectiveState,
    reasons: derived.reasons,
    dataQualityFlag: hasQualityIssue ? "allocation_pct_out_of_tolerance" : null,
  };

  await persistFarmSnapshot(db, decision);
  await maybeCreateBreachEvent(db, decision);
  return decision;
}

export async function computeDistrictQuotaDecision(params: {
  db: QuotaDb;
  districtId: string;
  periodType: PeriodType;
  anchor?: Date;
  baselineWindow: number;
}): Promise<QuotaDecision> {
  const { db, districtId, periodType, anchor, baselineWindow } = params;

  const districtRecord = await db
    .select({ id: district.id, safeYieldM3Yr: district.safeYieldM3Yr })
    .from(district)
    .where(eq(district.id, districtId))
    .limit(1);

  const targetDistrict = districtRecord[0];
  if (!targetDistrict) {
    throw new Error("District not found");
  }

  const { periodStart, periodEnd } = getPeriodBounds(periodType, anchor);
  const [consumptionM3, baselineConsumptionM3] = await Promise.all([
    getDistrictConsumptionM3(db, districtId, periodStart, periodEnd),
    getDistrictBaselineM3(
      db,
      districtId,
      periodType,
      periodStart,
      baselineWindow,
    ),
  ]);

  const quotaM3 = resolveDistrictQuota(
    periodType,
    Number(targetDistrict.safeYieldM3Yr ?? 0),
  );

  const derived = deriveDecision({
    quotaM3,
    consumptionM3,
    baselineConsumptionM3,
    hasQualityIssue: false,
  });

  const effectiveState = await resolveEffectiveState(
    db,
    "district",
    districtId,
    derived.rawState,
  );

  const decision: QuotaDecision = {
    scope: "district",
    scopeId: districtId,
    districtId,
    periodType,
    periodStart,
    periodEnd,
    quotaM3,
    consumptionM3: round2(consumptionM3),
    utilizationPct: derived.utilizationPct,
    baselineConsumptionM3,
    trendDirection: derived.trendDirection,
    trendDeltaPct: derived.trendDeltaPct,
    rawState: derived.rawState,
    effectiveState,
    reasons: derived.reasons,
    dataQualityFlag: null,
  };

  await persistDistrictSnapshot(db, decision);
  await maybeCreateBreachEvent(db, decision);
  return decision;
}
