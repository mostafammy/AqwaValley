import { Suspense } from "react";
import { db } from "~/server/db";
import { district } from "~/server/db/schema";
import { asc } from "drizzle-orm";
import { api } from "~/trpc/server";
import { ForecastPageClient } from "./_components/ForecastPageClient";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const metadata = { title: "التوقعات المائية | AquaValley" };
export const dynamic = "force-dynamic";

async function ForecastContent() {
  const districts = await db.query.district.findMany({
    orderBy: [asc(district.name)],
  });

  const firstDistrictId = districts[0]?.id;
  const initialForecast = firstDistrictId
    ? await api.forecast.getDistrictForecast({ districtId: firstDistrictId })
    : undefined;

  return (
    <ForecastPageClient
      districts={districts}
      initialForecast={initialForecast}
    />
  );
}

export default function ForecastPage() {
  return (
    <div className="min-w-0 space-y-3 overflow-x-hidden md:space-y-6" dir="rtl">
      <div>
        <h1 className="text-xl leading-tight font-bold break-words sm:text-2xl md:text-3xl">
          التوقعات المائية
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-gray-500 sm:text-sm">
          النماذج التنبؤية لاستدامة الخزان الجوفي
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <ForecastContent />
      </Suspense>
    </div>
  );
}
