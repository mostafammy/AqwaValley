import { db } from "~/server/db";
import { well, alerts } from "~/server/db/schema";
import { count, isNull, and, inArray } from "drizzle-orm";
import { Suspense } from "react";
import { ScrollToHash } from "./_components/scroll-to-hash";
import { DistrictsClient } from "./_components/districts-client";
import { DistrictsV2Client } from "./_v2/districts-v2-client";
import type { DistrictWithWellsV2 } from "./_v2/types";
import { isDistrictsV2Enabled } from "~/flags";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const metadata = { title: "المراكز والآبار | AquaValley" };
export const dynamic = "force-dynamic";

function toSlug(name: string): string {
  const map: Record<string, string> = {
    "El Kharga": "kharga",
    "El Dakhla": "dakhla",
    "El Farafra": "farafra",
    Paris: "paris",
    Balat: "balat",
  };
  return map[name] ?? name.toLowerCase().replace(/\s+/g, "-");
}

function toNullableNumber(val: string | number | null | undefined): number | null {
  if (val == null) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

async function getDistrictsWithWells(): Promise<DistrictWithWellsV2[]> {
  const districts = await db.query.district.findMany();
  if (districts.length === 0) return [];

  const districtIds = districts.map((d) => d.id);

  const allWells = await db.query.well.findMany({
    where: inArray(well.districtId, districtIds),
  });

  const wellIds = allWells.map((w) => w.id);

  const activeAlerts =
    wellIds.length > 0
      ? await db
          .select({ wellId: alerts.wellId, count: count() })
          .from(alerts)
          .where(
            and(inArray(alerts.wellId, wellIds), isNull(alerts.acknowledgedAt)),
          )
          .groupBy(alerts.wellId)
      : [];

  const alertMap = new Map(activeAlerts.map((a) => [a.wellId, a.count ?? 0]));

  return districts.map((d) => {
    const slug = toSlug(d.name);
    const warningThresholdPct = toNullableNumber(d.warningThresholdPct);
    const criticalThresholdPct = toNullableNumber(d.criticalThresholdPct);

    const districtWells = allWells
      .filter((w) => w.districtId === d.id)
      .map((w) => ({
        id: w.id,
        name: w.name,
        status: w.status,
        levelPct: Number(w.currentLevelPct ?? 0),
        flowRate: w.baselineFlowRateM3Hr
          ? Number(w.baselineFlowRateM3Hr)
          : null,
        alertCount: alertMap.get(w.id) ?? 0,
        districtId: d.id,
        districtName: d.name,
        districtSlug: slug,
        depthM: toNullableNumber(w.depthM),
        targetFlowRateM3Hr: toNullableNumber(w.targetFlowRateM3Hr),
        maxFlowRateM3Hr: toNullableNumber(w.maxFlowRateM3Hr),
        valveState: w.valveState,
        hasSensor: w.hasSensor,
        warningThresholdPct,
        criticalThresholdPct,
      }));

    const totalWells = districtWells.length;
    const activeWells = districtWells.filter(
      (w) => w.status === "active",
    ).length;
    const avgLevelPct =
      totalWells > 0
        ? districtWells.reduce((sum, w) => sum + w.levelPct, 0) / totalWells
        : 0;
    const totalAlerts = districtWells.reduce((sum, w) => sum + w.alertCount, 0);

    return {
      id: slug, // slug for anchor
      dbId: d.id, // unique DB id for React key
      name: d.name,
      totalWells,
      activeWells,
      avgLevelPct,
      alertCount: totalAlerts,
      depletionRate: Number(d.annualDepletionRateM ?? 0),
      safeYieldM3Yr: toNullableNumber(d.safeYieldM3Yr),
      baselineDepthM: toNullableNumber(d.baselineDepthM),
      warningThresholdPct,
      criticalThresholdPct,
      wells: districtWells,
    };
  });
}

async function DistrictsContent() {
  const [districts, useV2] = await Promise.all([
    getDistrictsWithWells(),
    isDistrictsV2Enabled(),
  ]);

  if (useV2) {
    return <DistrictsV2Client districts={districts} />;
  }

  return (
    <>
      <Suspense fallback={null}>
        <ScrollToHash />
      </Suspense>

      <p className="text-xs text-gray-500 sm:text-sm">
        {districts.length} مراكز ·{" "}
        {districts.reduce((s, d) => s + d.totalWells, 0)} بئر إجمالي
      </p>

      <div className="mt-4 sm:mt-6">
        <DistrictsClient districts={districts} />
      </div>
    </>
  );
}

export default function DistrictsPage() {
  return (
    <div
      className="space-y-5 px-3 py-4 sm:space-y-6 sm:px-5 sm:py-5 md:p-6"
      dir="rtl"
      style={{ animation: "fadeSlideUp 0.4s ease-out both" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl md:text-3xl">المراكز والآبار</h1>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-[18px]" />
              ))}
            </div>
            <div className="flex flex-col gap-5 md:flex-row">
              <div className="w-full space-y-2.5 md:w-[30%] md:max-w-[360px]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-[18px]" />
                ))}
              </div>
              <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-44 rounded-[18px]" />
                ))}
              </div>
            </div>
          </div>
        }
      >
        <DistrictsContent />
      </Suspense>
    </div>
  );
}
