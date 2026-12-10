import { Suspense } from "react";
import { db } from "~/server/db";
import { district } from "~/server/db/schema";
import { asc } from "drizzle-orm";
import { api } from "~/trpc/server";
import { isForecastV2Enabled } from "~/flags";
import { ForecastPageClient } from "./_components/ForecastPageClient";
import { ForecastV2Client } from "./_v2/forecast-v2-client";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const metadata = { title: "التوقعات المائية | AquaValley" };
export const dynamic = "force-dynamic";

async function ForecastContent() {
  const [districts, useV2] = await Promise.all([
    db.query.district.findMany({
      orderBy: [asc(district.name)],
    }),
    isForecastV2Enabled(),
  ]);

  const firstDistrictId = districts[0]?.id;
  const initialForecast = firstDistrictId
    ? await api.forecast.getDistrictForecast({ districtId: firstDistrictId })
    : undefined;

  const serializedDistricts = districts.map((d) => ({
    id: d.id,
    name: d.name,
    annualDepletionRateM: d.annualDepletionRateM
      ? Number(d.annualDepletionRateM)
      : null,
    safeYieldM3Yr: d.safeYieldM3Yr ? Number(d.safeYieldM3Yr) : null,
    baselineDepthM: d.baselineDepthM ? Number(d.baselineDepthM) : null,
    criticalThresholdPct: d.criticalThresholdPct
      ? Number(d.criticalThresholdPct)
      : null,
  }));

  if (useV2) {
    return (
      <ForecastV2Client
        districts={serializedDistricts}
        initialForecast={initialForecast}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-4 overflow-x-hidden md:space-y-6" dir="rtl">
      <div>
        <h1 className="text-xl leading-tight font-bold break-words sm:text-2xl md:text-3xl">
          التوقعات المائية
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-gray-500 sm:text-sm">
          النماذج التنبؤية لاستدامة الخزان الجوفي
        </p>
      </div>

      <ForecastPageClient
        districts={districts}
        initialForecast={initialForecast}
      />
    </div>
  );
}

export default function ForecastPage() {
  return (
    <div
      className="w-full min-w-0 space-y-5 px-3 py-4 sm:px-5 sm:py-5 md:space-y-6 md:p-6"
      dir="rtl"
    >
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <ForecastContent />
      </Suspense>
    </div>
  );
}
