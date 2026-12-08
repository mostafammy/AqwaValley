import { type Metadata } from "next";
import { isReportsV2Enabled } from "~/flags";
import { db } from "~/server/db";
import { api } from "~/trpc/server";
import { REPORTS_PAGE_SIZE } from "./_components/report-metadata";
import { ReportsClient } from "./_components/ReportsClient";
import { ReportsV2Client } from "./_v2/reports-v2-client";

export const metadata: Metadata = {
  title: "التقارير | AqwaValley",
  description: "عرض وإدارة التقارير والنماذج",
};
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [initialJobs, useV2] = await Promise.all([
    api.reports.listJobs({
      page: 1,
      pageSize: REPORTS_PAGE_SIZE,
      status: undefined,
    }),
    isReportsV2Enabled(),
  ]);

  if (!useV2) {
    return <ReportsClient initialJobs={initialJobs} />;
  }

  const districts = await db.query.district.findMany({
    columns: {
      id: true,
      name: true,
    },
  });

  return <ReportsV2Client initialJobs={initialJobs} districts={districts} />;
}
