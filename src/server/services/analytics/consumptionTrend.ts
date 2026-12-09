import { eq, sql } from "drizzle-orm";

import type { db as DbInstance } from "~/server/db";
import { sensorData, sensors, well } from "~/server/db/schema";

type Db = typeof DbInstance;

export type ConsumptionTrendPoint = {
  month: string;
  actual: number;
  quota: number;
};

// A month is only charted once its sensors collectively cover at least this
// much time. This drops partial edge months (e.g. the current month) and months
// with large telemetry gaps.
const MIN_COVERAGE_HOURS = 20 * 24;

function formatMonthAr(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", { month: "long" }).format(date);
}

type MonthAccumulator = {
  date: Date;
  firstReading: number;
  lastReading: number;
  volumeM3: number;
};

/**
 * Real monthly water volume compared against installed well capacity.
 *
 * Flow sensors report m³/h, so each sensor-month volume is `avg flow × its own
 * elapsed hours`, summed across sensors. This is independent of the sampling
 * frequency the simulator happened to use (summing raw readings inflated months
 * that were sampled more often), and still reflects real telemetry. Replaces the
 * previous hardcoded seasonal/actual factors.
 */
export async function getMonthlyConsumptionTrend(
  db: Db,
  months = 6,
): Promise<ConsumptionTrendPoint[]> {
  const monthBucket = sql`date_trunc('month', ${sensorData.timestamp})`;

  // One row per sensor per month so each well contributes its own covered span.
  const rows = await db
    .select({
      bucket: sql<string>`${monthBucket}`,
      avgFlow: sql<number>`avg(${sensorData.value})`,
      firstReading: sql<string>`min(${sensorData.timestamp})`,
      lastReading: sql<string>`max(${sensorData.timestamp})`,
    })
    .from(sensorData)
    .innerJoin(sensors, eq(sensors.id, sensorData.sensorId))
    .where(eq(sensors.type, "flow_rate"))
    .groupBy(monthBucket, sensorData.sensorId);

  const byMonth = new Map<string, MonthAccumulator>();

  for (const row of rows) {
    const date = new Date(row.bucket);
    if (!Number.isFinite(date.getTime())) continue;

    const first = new Date(row.firstReading).getTime();
    const last = new Date(row.lastReading).getTime();
    const avgFlow = Number(row.avgFlow);
    if (!Number.isFinite(first) || !Number.isFinite(last)) continue;
    if (!Number.isFinite(avgFlow)) continue;

    const coverageHours = Math.max(0, (last - first) / 3_600_000);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const current = byMonth.get(key);

    if (current) {
      current.firstReading = Math.min(current.firstReading, first);
      current.lastReading = Math.max(current.lastReading, last);
      current.volumeM3 += avgFlow * coverageHours;
    } else {
      byMonth.set(key, {
        date: new Date(date.getFullYear(), date.getMonth(), 1),
        firstReading: first,
        lastReading: last,
        volumeM3: avgFlow * coverageHours,
      });
    }
  }

  const completeMonths = [...byMonth.values()]
    .filter(
      (month) =>
        (month.lastReading - month.firstReading) / 3_600_000 >=
        MIN_COVERAGE_HOURS,
    )
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, months)
    .reverse();

  if (completeMonths.length === 0) return [];

  // Installed capacity: Σ(baseline flow m³/h) × 24h × days in month.
  const [capacityRow] = await db
    .select({
      hourly: sql<number>`sum(CAST(${well.baselineFlowRateM3Hr} AS NUMERIC))`,
    })
    .from(well);

  const capacityPerHour = Number(capacityRow?.hourly ?? 0);

  return completeMonths.map((month) => {
    const daysInMonth = new Date(
      month.date.getFullYear(),
      month.date.getMonth() + 1,
      0,
    ).getDate();

    return {
      month: formatMonthAr(month.date),
      actual: Math.round(month.volumeM3),
      quota: Math.round(capacityPerHour * 24 * daysInMonth),
    };
  });
}
