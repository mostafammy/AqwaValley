import { type Metadata } from "next";
import { api } from "~/trpc/server";
import { REPORTS_PAGE_SIZE } from "./_components/report-metadata";
import { ReportsClient } from "./_components/ReportsClient";

export const metadata: Metadata = {
  title: "التقارير | AqwaValley",
  description: "عرض وإدارة التقارير والنماذج",
};
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const initialJobs = await api.reports.listJobs({
    page: 1,
    pageSize: REPORTS_PAGE_SIZE,
    status: undefined,
  });

  return <ReportsClient initialJobs={initialJobs} />;
}
