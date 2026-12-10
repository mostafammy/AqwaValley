import { db } from "~/server/db";
import { latestSensorState, sensors, well, district } from "~/server/db/schema";
import { eq, sql } from "drizzle-orm";
import { type ConsumptionPoint, type DistributionPoint } from "./charts";
import { DashboardCharts } from "./DashboardChartsDynamic";
import { getMonthlyConsumptionTrend } from "~/server/services/analytics/consumptionTrend";

function computeInsight(data: ConsumptionPoint[]): string | null {
  const latest = data.at(-1);
  if (!latest || latest.quota <= 0) return null;

  const pctDiff = ((latest.actual - latest.quota) / latest.quota) * 100;
  const dir = pctDiff < 0 ? "أقل" : "أكثر";
  const abs = Math.abs(Math.round(pctDiff));

  return `الاستهلاك الحالي ${abs}% ${dir} من الطاقة التشغيلية المخصصة لهذا الشهر.`;
}

const DISTRICT_ARABIC: Record<string, string> = {
  "El Kharga": "الخارجة",
  "El Dakhla": "الداخلة",
  "El Farafra": "الفرافرة",
  Paris: "باريس",
  Balat: "بلاط",
};

export async function ChartsContainer() {
  // 1. Current daily distribution per district, from each flow sensor's latest
  //    state (sum of flow m³/h × 24h). No synthetic variance or backfill.
  const distributionRows = await db
    .select({
      districtName: district.name,
      m3PerDay: sql<number>`sum(${latestSensorState.value}) * 24`,
    })
    .from(latestSensorState)
    .innerJoin(sensors, eq(sensors.id, latestSensorState.sensorId))
    .innerJoin(well, eq(well.id, sensors.wellId))
    .innerJoin(district, eq(district.id, well.districtId))
    .where(eq(sensors.type, "flow_rate"))
    .groupBy(district.name);

  const distributionData: DistributionPoint[] = distributionRows
    .map((row) => ({
      label: DISTRICT_ARABIC[row.districtName] ?? row.districtName,
      "القيمة (متر مكعب)": Math.max(0, Math.round(Number(row.m3PerDay ?? 0))),
    }))
    .sort((a, b) => b["القيمة (متر مكعب)"] - a["القيمة (متر مكعب)"]);

  // 2. Monthly trend from real flow telemetry vs. installed capacity.
  const consumptionData: ConsumptionPoint[] = await getMonthlyConsumptionTrend(
    db,
    6,
  );

  const insight = computeInsight(consumptionData);

  return (
    <DashboardCharts
      consumptionData={consumptionData}
      distributionData={distributionData}
      insight={insight}
    />
  );
}
