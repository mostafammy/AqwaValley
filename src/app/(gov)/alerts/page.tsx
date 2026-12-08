import { db } from "~/server/db";
import { alerts } from "~/server/db/schema";
import { eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { api } from "~/trpc/server";
import { AlertsTable } from "./_components/AlertsTable";

export const metadata = { title: "التنبيهات | AquaValley" };
export const dynamic = "force-dynamic";

async function getAlertStats() {
  const [stats] = await db
    .select({
      open: sql<number>`count(*)`,
      critical: sql<number>`count(*) filter (where ${eq(alerts.severity, "critical")})`,
    })
    .from(alerts)
    .where(isNull(alerts.acknowledgedAt));

  return {
    open: Number(stats?.open ?? 0),
    critical: Number(stats?.critical ?? 0),
  };
}

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ wellId?: string }>;
}) {
  const { wellId: rawWellId } = await searchParams;
  const parsedWellId = z.string().uuid().safeParse(rawWellId);
  const validWellId = parsedWellId.success ? parsedWellId.data : undefined;

  const [stats, initialAlerts] = await Promise.all([
    getAlertStats(),
    api.alerts.list({
      wellId: validWellId,
      severity: undefined,
      acknowledged: undefined,
      page: 1,
      pageSize: 15,
    }),
  ]);

  return (
    <div
      className="flex w-full flex-col gap-2 space-y-5 px-3 py-4 sm:px-5 sm:py-5 md:space-y-6 md:p-6"
      dir="rtl"
      style={{ animation: "fadeSlideUp 0.4s ease-out both" }}
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl md:text-3xl">التنبيهات</h1>
          <p className="mt-1 text-xs text-gray-500 sm:text-sm">
            إدارة ومتابعة جميع التنبيهات
          </p>
        </div>

        {/* Quick Stats */}
        <div className="flex gap-2 sm:gap-3">
          <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-center sm:px-4">
            <div className="text-xl font-bold text-orange-500 sm:text-2xl">
              {stats.open}
            </div>
            <div className="text-[10px] text-gray-500 sm:text-xs">تنبيه مفتوح</div>
          </div>
          <div className="rounded-lg border border-red-200 bg-white px-3 py-2 text-center sm:px-4">
            <div className="text-xl font-bold text-red-500 sm:text-2xl">
              {stats.critical}
            </div>
            <div className="text-[10px] text-gray-500 sm:text-xs">حرج</div>
          </div>
        </div>
      </div>

      {/* Alerts Table with Filters */}
      <AlertsTable initialData={initialAlerts} initialWellId={validWellId} />
    </div>
  );
}
