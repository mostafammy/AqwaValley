import { Suspense } from "react";
import { db } from "~/server/db";
import { well } from "~/server/db/schema";
import { and, isNotNull } from "drizzle-orm";
import { MapPageClient } from "./_components/MapPageClient";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const metadata = { title: "خريطة الآبار | AquaValley" };
export const dynamic = "force-dynamic";

async function getWellsWithLocation() {
  const wells = await db.query.well.findMany({
    where: and(isNotNull(well.latitude), isNotNull(well.longitude)),
    with: {
      district: true,
    },
  });

  return wells.map((w) => ({
    id: w.id,
    name: w.name,
    lat: Number(w.latitude),
    lng: Number(w.longitude),
    status: w.status,
    levelPct: Number(w.currentLevelPct ?? 0),
    district: w.district?.name ?? "",
    districtId: w.districtId,
  }));
}

async function getDistricts() {
  const districts = await db.query.district.findMany({
    orderBy: (d, { asc }) => [asc(d.name)],
  });

  return districts.map((d) => ({
    id: d.id,
    name: d.name,
  }));
}

async function MapContent({
  districtParam,
  wellIdParam,
}: {
  districtParam?: string;
  wellIdParam?: string;
}) {
  const [wells, districts] = await Promise.all([
    getWellsWithLocation(),
    getDistricts(),
  ]);

  const wellCount = wells.length;
  const statusCounts = wells.reduce(
    (acc, w) => {
      acc[w.status] = (acc[w.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-500">{wellCount} بئر مسجلة</p>

        {/* Status summary badges */}
        <div className="hidden items-center gap-2 md:flex">
          <span className="text-xs text-gray-500">الحالة:</span>
          {wells.length > 0 && (
            <>
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs text-green-700">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                {statusCounts.active ?? 0} نشط
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-xs text-red-700">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                {(statusCounts.offline ?? 0) +
                  (statusCounts.restricted ?? 0)}{" "}
                حرجة
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-1 text-xs text-yellow-700">
                <span className="h-2 w-2 rounded-full bg-yellow-500" />
                {statusCounts.maintenance ?? 0} صيانة
              </span>
            </>
          )}
        </div>
      </div>

      {/* Map with filters */}
      <MapPageClient
        initialWells={wells}
        districts={districts}
        initialDistrictParam={districtParam}
        initialWellIdParam={wellIdParam}
      />
    </>
  );
}

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ district?: string; wellId?: string }>;
}) {
  const { district, wellId } = await searchParams;

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">خريطة الآبار</h1>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-5 w-32 rounded-md" />
            <Skeleton className="h-[520px] w-full rounded-2xl" />
          </div>
        }
      >
        <MapContent districtParam={district} wellIdParam={wellId} />
      </Suspense>
    </div>
  );
}
