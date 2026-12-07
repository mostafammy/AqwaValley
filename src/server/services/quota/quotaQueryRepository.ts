import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import type { DBConnection } from "~/server/db";
import {
  districtPeriodConsumptionSnapshot,
  farmPeriodConsumptionSnapshot,
  quotaBreachEvent,
  quotaOverride,
} from "~/server/db/schema";
import { extractCount, toPagination } from "~/server/lib/pagination";
import type { PeriodType, QuotaState } from "./types";

function breachSeverityFromState(
  state: QuotaState,
): "info" | "warning" | "critical" {
  if (state === "critical" || state === "exceeded") return "critical";
  if (state === "warning") return "warning";
  return "info";
}

function buildDistrictScopeCondition(
  column: AnyPgColumn,
  accessibleDistricts: string[] | null,
) {
  if (accessibleDistricts === null) return undefined;
  if (accessibleDistricts.length === 0) return sql`1 = 0`;
  return inArray(column, accessibleDistricts);
}

export async function queryFarmTrend(
  db: DBConnection,
  input: {
    farmId: string;
    periodType: PeriodType;
    from: Date;
    to: Date;
  },
) {
  return db
    .select({
      periodStart: farmPeriodConsumptionSnapshot.periodStart,
      periodEnd: farmPeriodConsumptionSnapshot.periodEnd,
      quotaM3: farmPeriodConsumptionSnapshot.quotaM3,
      consumptionM3: farmPeriodConsumptionSnapshot.consumptionM3,
      utilizationPct: farmPeriodConsumptionSnapshot.utilizationPct,
      baselineConsumptionM3:
        farmPeriodConsumptionSnapshot.baselineConsumptionM3,
      trendDirection: farmPeriodConsumptionSnapshot.trendDirection,
      trendDeltaPct: farmPeriodConsumptionSnapshot.trendDeltaPct,
      rawState: farmPeriodConsumptionSnapshot.rawState,
      effectiveState: farmPeriodConsumptionSnapshot.effectiveState,
      dataQualityFlag: farmPeriodConsumptionSnapshot.dataQualityFlag,
      computedAt: farmPeriodConsumptionSnapshot.computedAt,
    })
    .from(farmPeriodConsumptionSnapshot)
    .where(
      and(
        eq(farmPeriodConsumptionSnapshot.farmId, input.farmId),
        eq(farmPeriodConsumptionSnapshot.periodType, input.periodType),
        gte(farmPeriodConsumptionSnapshot.periodStart, input.from),
        lte(farmPeriodConsumptionSnapshot.periodStart, input.to),
      ),
    )
    .orderBy(asc(farmPeriodConsumptionSnapshot.periodStart));
}

export async function queryDistrictTrend(
  db: DBConnection,
  input: {
    districtId: string;
    periodType: PeriodType;
    from: Date;
    to: Date;
  },
) {
  return db
    .select({
      periodStart: districtPeriodConsumptionSnapshot.periodStart,
      periodEnd: districtPeriodConsumptionSnapshot.periodEnd,
      quotaM3: districtPeriodConsumptionSnapshot.quotaM3,
      consumptionM3: districtPeriodConsumptionSnapshot.consumptionM3,
      utilizationPct: districtPeriodConsumptionSnapshot.utilizationPct,
      baselineConsumptionM3:
        districtPeriodConsumptionSnapshot.baselineConsumptionM3,
      trendDirection: districtPeriodConsumptionSnapshot.trendDirection,
      trendDeltaPct: districtPeriodConsumptionSnapshot.trendDeltaPct,
      rawState: districtPeriodConsumptionSnapshot.rawState,
      effectiveState: districtPeriodConsumptionSnapshot.effectiveState,
      dataQualityFlag: districtPeriodConsumptionSnapshot.dataQualityFlag,
      computedAt: districtPeriodConsumptionSnapshot.computedAt,
    })
    .from(districtPeriodConsumptionSnapshot)
    .where(
      and(
        eq(districtPeriodConsumptionSnapshot.districtId, input.districtId),
        eq(districtPeriodConsumptionSnapshot.periodType, input.periodType),
        gte(districtPeriodConsumptionSnapshot.periodStart, input.from),
        lte(districtPeriodConsumptionSnapshot.periodStart, input.to),
      ),
    )
    .orderBy(asc(districtPeriodConsumptionSnapshot.periodStart));
}

export async function queryBreaches(
  db: DBConnection,
  accessibleDistricts: string[] | null,
  input: {
    scopeType?: "farm" | "district";
    farmId?: string;
    districtId?: string;
    status?: "open" | "resolved";
    page: number;
    pageSize: number;
  },
) {
  const { limit, offset } = toPagination(input.page, input.pageSize);
  const conditions = [
    buildDistrictScopeCondition(
      quotaBreachEvent.districtId,
      accessibleDistricts,
    ),
    input.scopeType
      ? eq(quotaBreachEvent.scopeType, input.scopeType)
      : undefined,
    input.farmId ? eq(quotaBreachEvent.farmId, input.farmId) : undefined,
    input.districtId
      ? eq(quotaBreachEvent.districtId, input.districtId)
      : undefined,
    input.status ? eq(quotaBreachEvent.status, input.status) : undefined,
  ].filter(Boolean);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [items, countResult] = await Promise.all([
    db
      .select()
      .from(quotaBreachEvent)
      .where(whereClause)
      .orderBy(desc(quotaBreachEvent.triggeredAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(quotaBreachEvent)
      .where(whereClause),
  ]);

  return {
    items,
    total: extractCount(countResult),
    page: input.page,
    pageSize: input.pageSize,
  };
}

export async function queryQuotaAlerts(
  db: DBConnection,
  accessibleDistricts: string[] | null,
  input: {
    districtId?: string;
    scopeType?: "farm" | "district";
    page: number;
    pageSize: number;
  },
) {
  const { limit, offset } = toPagination(input.page, input.pageSize);
  const conditions = [
    buildDistrictScopeCondition(
      quotaBreachEvent.districtId,
      accessibleDistricts,
    ),
    eq(quotaBreachEvent.status, "open"),
    input.scopeType
      ? eq(quotaBreachEvent.scopeType, input.scopeType)
      : undefined,
    input.districtId
      ? eq(quotaBreachEvent.districtId, input.districtId)
      : undefined,
  ].filter(Boolean);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [items, countResult] = await Promise.all([
    db
      .select({
        id: quotaBreachEvent.id,
        scopeType: quotaBreachEvent.scopeType,
        farmId: quotaBreachEvent.farmId,
        districtId: quotaBreachEvent.districtId,
        periodType: quotaBreachEvent.periodType,
        periodStart: quotaBreachEvent.periodStart,
        periodEnd: quotaBreachEvent.periodEnd,
        rawState: quotaBreachEvent.rawState,
        effectiveState: quotaBreachEvent.effectiveState,
        utilizationPct: quotaBreachEvent.utilizationPct,
        message: quotaBreachEvent.message,
        reasonCodes: quotaBreachEvent.reasonCodes,
        triggeredAt: quotaBreachEvent.triggeredAt,
      })
      .from(quotaBreachEvent)
      .where(whereClause)
      .orderBy(desc(quotaBreachEvent.triggeredAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(quotaBreachEvent)
      .where(whereClause),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      severity: breachSeverityFromState(item.rawState),
    })),
    total: extractCount(countResult),
    page: input.page,
    pageSize: input.pageSize,
  };
}

export async function queryOverrides(
  db: DBConnection,
  accessibleDistricts: string[] | null,
  input: {
    scopeType?: "farm" | "district";
    farmId?: string;
    districtId?: string;
    status?: "active" | "revoked" | "expired";
    page: number;
    pageSize: number;
  },
) {
  const { limit, offset } = toPagination(input.page, input.pageSize);
  const conditions = [
    buildDistrictScopeCondition(quotaOverride.districtId, accessibleDistricts),
    input.scopeType ? eq(quotaOverride.scopeType, input.scopeType) : undefined,
    input.farmId ? eq(quotaOverride.farmId, input.farmId) : undefined,
    input.districtId
      ? eq(quotaOverride.districtId, input.districtId)
      : undefined,
    input.status ? eq(quotaOverride.status, input.status) : undefined,
  ].filter(Boolean);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [items, countResult] = await Promise.all([
    db
      .select()
      .from(quotaOverride)
      .where(whereClause)
      .orderBy(desc(quotaOverride.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(quotaOverride)
      .where(whereClause),
  ]);

  return {
    items,
    total: extractCount(countResult),
    page: input.page,
    pageSize: input.pageSize,
  };
}
