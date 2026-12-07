import { and, desc, eq, lt, sql } from "drizzle-orm";

import {
  districtPeriodConsumptionSnapshot,
  farmPeriodConsumptionSnapshot,
  farmWell,
} from "~/server/db/schema";
import { round2 } from "./quotaPolicy";
import type { PeriodType, QuotaDb } from "./types";

function extractConsumption(rows: unknown[]): number {
  return Number(
    (rows[0] as Record<string, unknown> | undefined)?.consumption ?? 0,
  );
}

export async function getFarmConsumptionM3(
  db: QuotaDb,
  farmId: string,
  periodStart: Date,
  periodEnd: Date,
): Promise<number> {
  const sensorRows = await db.execute(sql`
    SELECT COALESCE(SUM(sd.value * (fw.allocation_pct::numeric / 100)), 0) AS consumption
    FROM sensor_data sd
    INNER JOIN sensors s ON s.id = sd.sensor_id
    INNER JOIN farm_well fw ON fw.well_id = s.well_id
    WHERE fw.farm_id = ${farmId}::uuid
      AND s.type = 'flow_rate'
      AND sd.timestamp >= ${periodStart.toISOString()}::timestamptz
      AND sd.timestamp < ${periodEnd.toISOString()}::timestamptz
  `);

  const eventRows = await db.execute(sql`
    SELECT COALESCE(SUM(ie.actual_consumption_m3), 0) AS consumption
    FROM irrigation_event ie
    WHERE ie.farm_id = ${farmId}::uuid
      AND ie.actual_consumption_m3 IS NOT NULL
      AND ie.started_at >= ${periodStart.toISOString()}::timestamptz
      AND ie.started_at < ${periodEnd.toISOString()}::timestamptz
  `);

  const sessionRows = await db.execute(sql`
    SELECT COALESCE(SUM(isess.liters_pumped::numeric / 1000), 0) AS consumption
    FROM irrigation_session isess
    WHERE isess.farm_id = ${farmId}::uuid
      AND isess.updated_at >= ${periodStart.toISOString()}::timestamptz
      AND isess.updated_at < ${periodEnd.toISOString()}::timestamptz
  `);

  return round2(
    extractConsumption(sensorRows) +
      extractConsumption(eventRows) +
      extractConsumption(sessionRows),
  );
}

export async function getDistrictConsumptionM3(
  db: QuotaDb,
  districtId: string,
  periodStart: Date,
  periodEnd: Date,
): Promise<number> {
  const sensorRows = await db.execute(sql`
    SELECT COALESCE(SUM(sd.value), 0) AS consumption
    FROM sensor_data sd
    INNER JOIN sensors s ON s.id = sd.sensor_id
    INNER JOIN well w ON w.id = s.well_id
    WHERE w.district_id = ${districtId}::uuid
      AND s.type = 'flow_rate'
      AND sd.timestamp >= ${periodStart.toISOString()}::timestamptz
      AND sd.timestamp < ${periodEnd.toISOString()}::timestamptz
  `);

  const eventRows = await db.execute(sql`
    SELECT COALESCE(SUM(ie.actual_consumption_m3), 0) AS consumption
    FROM irrigation_event ie
    INNER JOIN farm f ON f.id = ie.farm_id
    WHERE f.district_id = ${districtId}::uuid
      AND ie.actual_consumption_m3 IS NOT NULL
      AND ie.started_at >= ${periodStart.toISOString()}::timestamptz
      AND ie.started_at < ${periodEnd.toISOString()}::timestamptz
  `);

  const sessionRows = await db.execute(sql`
    SELECT COALESCE(SUM(isess.liters_pumped::numeric / 1000), 0) AS consumption
    FROM irrigation_session isess
    INNER JOIN farm f ON f.id = isess.farm_id
    WHERE f.district_id = ${districtId}::uuid
      AND isess.updated_at >= ${periodStart.toISOString()}::timestamptz
      AND isess.updated_at < ${periodEnd.toISOString()}::timestamptz
  `);

  return round2(
    extractConsumption(sensorRows) +
      extractConsumption(eventRows) +
      extractConsumption(sessionRows),
  );
}

export async function getFarmBaselineM3(
  db: QuotaDb,
  farmId: string,
  periodType: PeriodType,
  periodStart: Date,
  baselineWindow: number,
): Promise<number | null> {
  const rows = await db
    .select({ consumptionM3: farmPeriodConsumptionSnapshot.consumptionM3 })
    .from(farmPeriodConsumptionSnapshot)
    .where(
      and(
        eq(farmPeriodConsumptionSnapshot.farmId, farmId),
        eq(farmPeriodConsumptionSnapshot.periodType, periodType),
        lt(farmPeriodConsumptionSnapshot.periodStart, periodStart),
      ),
    )
    .orderBy(desc(farmPeriodConsumptionSnapshot.periodStart))
    .limit(Math.max(1, baselineWindow));

  if (!rows.length) return null;

  const sum = rows.reduce(
    (acc, row) => acc + Number(row.consumptionM3 ?? 0),
    0,
  );
  return round2(sum / rows.length);
}

export async function getDistrictBaselineM3(
  db: QuotaDb,
  districtId: string,
  periodType: PeriodType,
  periodStart: Date,
  baselineWindow: number,
): Promise<number | null> {
  const rows = await db
    .select({
      consumptionM3: districtPeriodConsumptionSnapshot.consumptionM3,
    })
    .from(districtPeriodConsumptionSnapshot)
    .where(
      and(
        eq(districtPeriodConsumptionSnapshot.districtId, districtId),
        eq(districtPeriodConsumptionSnapshot.periodType, periodType),
        lt(districtPeriodConsumptionSnapshot.periodStart, periodStart),
      ),
    )
    .orderBy(desc(districtPeriodConsumptionSnapshot.periodStart))
    .limit(Math.max(1, baselineWindow));

  if (!rows.length) return null;

  const sum = rows.reduce(
    (acc, row) => acc + Number(row.consumptionM3 ?? 0),
    0,
  );
  return round2(sum / rows.length);
}

export async function isFarmAllocationOutOfRange(
  db: QuotaDb,
  farmId: string,
): Promise<boolean> {
  const allocation = await db
    .select({
      total: sql<number>`COALESCE(SUM(${farmWell.allocationPct}::numeric), 0)`,
    })
    .from(farmWell)
    .where(eq(farmWell.farmId, farmId));

  const total = Number(allocation[0]?.total ?? 0);
  return total > 0 && Math.abs(total - 100) > 0.5;
}
