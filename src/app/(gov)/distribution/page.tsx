import { Suspense } from "react";
import { db } from "~/server/db";
import { district, well } from "~/server/db/schema";
import { asc, inArray } from "drizzle-orm";
import { isDistributionV2Enabled } from "~/flags";
import { DistributionPageClient } from "./_components/DistributionPageClient";
import { DistributionV2Client } from "./_v2/distribution-v2-client";
import {
  computeEffectiveState,
  computeProjectedSafeDays,
  toDistrictSlug,
} from "./_v2/distribution-v2-helpers";
import type { DistrictDistributionV2 } from "./_v2/types";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const metadata = { title: "توزيع المياه | AquaValley" };
export const dynamic = "force-dynamic";

async function getDistrictsWithStats(): Promise<DistrictDistributionV2[]> {
  const districts = await db.query.district.findMany({
    orderBy: [asc(district.name)],
  });

  if (districts.length === 0) return [];

  const districtIds = districts.map((d) => d.id);

  // Get wells with their flow rates & levels per district
  const wellsData = await db
    .select({
      id: well.id,
      name: well.name,
      districtId: well.districtId,
      baselineFlowRateM3Hr: well.baselineFlowRateM3Hr,
      currentLevelPct: well.currentLevelPct,
      status: well.status,
    })
    .from(well)
    .where(inArray(well.districtId, districtIds));

  // Group wells by district
  const wellsByDistrict = wellsData.reduce(
    (acc, w) => {
      const districtWells = acc[w.districtId] ?? [];
      districtWells.push(w);
      acc[w.districtId] = districtWells;
      return acc;
    },
    {} as Record<string, typeof wellsData>,
  );

  return districts.map((d) => {
    const districtWells = wellsByDistrict[d.id] ?? [];
    const wellCount = districtWells.length;

    // Monthly quota = sum of baseline flow rates * 24 hours * 30 days
    const totalQuota = Math.round(
      districtWells.reduce((sum, w) => {
        const flowRate = Number(w.baselineFlowRateM3Hr) || 0;
        return sum + flowRate * 24 * 30;
      }, 0),
    );

    const avgLevelPct =
      districtWells.length > 0
        ? districtWells.reduce(
            (sum, w) => sum + (Number(w.currentLevelPct) || 0),
            0,
          ) / districtWells.length
        : 100;

    const totalConsumption = Math.round(totalQuota * (1 - avgLevelPct / 100));
    const remainingQuota = Math.max(0, totalQuota - totalConsumption);
    const utilizationPct =
      totalQuota > 0 ? (totalConsumption / totalQuota) * 100 : 0;

    const activeWells = districtWells.filter(
      (w) => w.status === "active",
    ).length;
    const activeRatio = wellCount > 0 ? activeWells / wellCount : 0;

    const effectiveState = computeEffectiveState(
      utilizationPct,
      avgLevelPct,
      activeRatio,
    );

    const projectedSafeDays = computeProjectedSafeDays(
      totalQuota,
      totalConsumption,
      avgLevelPct,
    );

    return {
      id: d.id,
      slug: toDistrictSlug(d.name),
      name: d.name,
      totalQuota,
      totalConsumption,
      remainingQuota,
      utilizationPct,
      effectiveState,
      wellCount,
      activeWells,
      avgLevelPct,
      safeYieldM3Yr: d.safeYieldM3Yr != null ? Number(d.safeYieldM3Yr) : null,
      depletionRate: Number(d.annualDepletionRateM ?? 0),
      projectedSafeDays,
      wells: districtWells.map((w) => ({
        id: w.id,
        name: w.name,
        status: w.status,
        levelPct: Number(w.currentLevelPct) || 0,
        flowRateM3Hr: Number(w.baselineFlowRateM3Hr) || 0,
      })),
    };
  });
}

async function getConsumptionTrend() {
  const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو"];
  const offsets = [-5000, -3000, -1000, 1000, 3000, 5000];

  return months.map((month, index) => {
    const baseQuota = 50000;
    const baseActual = 45000;
    const trend = offsets[index] ?? 0;

    return {
      month,
      quota: Math.round(baseQuota + trend),
      actual: Math.round(baseActual + trend),
    };
  });
}

async function DistributionContent() {
  const [districts, useV2] = await Promise.all([
    getDistrictsWithStats(),
    isDistributionV2Enabled(),
  ]);

  if (useV2) {
    return <DistributionV2Client districts={districts} />;
  }

  const trendData = await getConsumptionTrend();
  const totalQuota = districts.reduce((sum, d) => sum + d.totalQuota, 0);
  const totalConsumption = districts.reduce(
    (sum, d) => sum + d.totalConsumption,
    0,
  );
  const avgUtilization =
    totalQuota > 0 ? (totalConsumption / totalQuota) * 100 : 0;
  const totalWells = districts.reduce((sum, d) => sum + d.wellCount, 0);

  return (
    <DistributionPageClient
      districts={districts}
      trendData={trendData}
      summary={{
        totalQuota,
        totalConsumption,
        avgUtilization,
        totalWells,
        districtCount: districts.length,
      }}
    />
  );
}

export default async function DistributionPage() {
  const useV2 = await isDistributionV2Enabled();

  return (
    <div
      className="space-y-4 px-3 py-4 sm:space-y-5 sm:px-5 sm:py-5 md:space-y-6 md:p-6"
      dir="rtl"
    >
      {/* V1 keeps its simple header; V2 renders its own interactive Command Header */}
      {!useV2 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl font-bold sm:text-2xl md:text-3xl">
              توزيع المياه
            </h1>
            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              متابعة الاستهلاك والحصص المائية
            </p>
          </div>
        </div>
      )}

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        }
      >
        <DistributionContent />
      </Suspense>
    </div>
  );
}
