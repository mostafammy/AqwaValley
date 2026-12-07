import { and, desc, eq, gt, lte } from "drizzle-orm";

import {
  districtPeriodConsumptionSnapshot,
  farmPeriodConsumptionSnapshot,
  quotaBreachEvent,
  quotaOverride,
} from "~/server/db/schema";
import { round2 } from "./quotaPolicy";
import type { QuotaDb, QuotaDecision, QuotaState } from "./types";

export async function resolveEffectiveState(
  db: QuotaDb,
  scopeType: "farm" | "district",
  districtId: string,
  rawState: QuotaState,
  farmId?: string,
): Promise<QuotaState> {
  const now = new Date();

  const currentOverride = await db
    .select({ stateOverride: quotaOverride.stateOverride })
    .from(quotaOverride)
    .where(
      and(
        eq(quotaOverride.scopeType, scopeType),
        scopeType === "farm" && farmId
          ? eq(quotaOverride.farmId, farmId)
          : eq(quotaOverride.districtId, districtId),
        eq(quotaOverride.status, "active"),
        lte(quotaOverride.startAt, now),
        gt(quotaOverride.endAt, now),
      ),
    )
    .orderBy(desc(quotaOverride.createdAt))
    .limit(1);

  return currentOverride[0]?.stateOverride ?? rawState;
}

function buildSnapshotPayload(decision: QuotaDecision) {
  const now = new Date();
  return {
    periodEnd: decision.periodEnd,
    quotaM3: String(decision.quotaM3),
    consumptionM3: String(decision.consumptionM3),
    utilizationPct: String(decision.utilizationPct),
    baselineConsumptionM3:
      decision.baselineConsumptionM3 != null
        ? String(decision.baselineConsumptionM3)
        : null,
    trendDirection: decision.trendDirection,
    trendDeltaPct:
      decision.trendDeltaPct != null ? String(decision.trendDeltaPct) : null,
    rawState: decision.rawState,
    effectiveState: decision.effectiveState,
    dataQualityFlag: decision.dataQualityFlag,
    decisionReasons: decision.reasons,
    updatedAt: now,
    computedAt: now,
  };
}

export async function persistFarmSnapshot(
  db: QuotaDb,
  decision: QuotaDecision,
): Promise<void> {
  const shared = buildSnapshotPayload(decision);

  await db
    .insert(farmPeriodConsumptionSnapshot)
    .values({
      farmId: decision.scopeId,
      districtId: decision.districtId,
      periodType: decision.periodType,
      periodStart: decision.periodStart,
      ...shared,
    })
    .onConflictDoUpdate({
      target: [
        farmPeriodConsumptionSnapshot.farmId,
        farmPeriodConsumptionSnapshot.periodType,
        farmPeriodConsumptionSnapshot.periodStart,
      ],
      set: shared,
    });
}

export async function persistDistrictSnapshot(
  db: QuotaDb,
  decision: QuotaDecision,
): Promise<void> {
  const shared = buildSnapshotPayload(decision);

  await db
    .insert(districtPeriodConsumptionSnapshot)
    .values({
      districtId: decision.scopeId,
      periodType: decision.periodType,
      periodStart: decision.periodStart,
      ...shared,
    })
    .onConflictDoUpdate({
      target: [
        districtPeriodConsumptionSnapshot.districtId,
        districtPeriodConsumptionSnapshot.periodType,
        districtPeriodConsumptionSnapshot.periodStart,
      ],
      set: shared,
    });
}

export async function maybeCreateBreachEvent(
  db: QuotaDb,
  decision: QuotaDecision,
): Promise<void> {
  if (!["warning", "critical", "exceeded"].includes(decision.rawState)) {
    return;
  }

  const existing = await db
    .select({ id: quotaBreachEvent.id })
    .from(quotaBreachEvent)
    .where(
      and(
        eq(quotaBreachEvent.scopeType, decision.scope),
        decision.scope === "farm"
          ? eq(quotaBreachEvent.farmId, decision.scopeId)
          : eq(quotaBreachEvent.districtId, decision.scopeId),
        eq(quotaBreachEvent.periodType, decision.periodType),
        eq(quotaBreachEvent.periodStart, decision.periodStart),
        eq(quotaBreachEvent.rawState, decision.rawState),
        eq(quotaBreachEvent.status, "open"),
      ),
    )
    .limit(1);

  if (existing[0]) return;

  await db.insert(quotaBreachEvent).values({
    scopeType: decision.scope,
    farmId: decision.scope === "farm" ? decision.scopeId : null,
    districtId: decision.districtId,
    periodType: decision.periodType,
    periodStart: decision.periodStart,
    periodEnd: decision.periodEnd,
    rawState: decision.rawState,
    effectiveState: decision.effectiveState,
    quotaM3: String(decision.quotaM3),
    consumptionM3: String(decision.consumptionM3),
    utilizationPct: String(decision.utilizationPct),
    deltaM3: String(round2(decision.consumptionM3 - decision.quotaM3)),
    reasonCodes: decision.reasons,
    message: `${decision.scope} quota ${decision.rawState}`,
  });
}
