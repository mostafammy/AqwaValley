"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "~/app/_components/UI/Badge";
import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/app/_components/UI/Card";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { api, type RouterOutputs } from "~/trpc/react";
import { CustomSelect } from "./CustomSelect";
import {
  formatReportDate,
  formatShortJobId,
  getReportTypeMeta,
  REPORT_STATUS_CONFIG,
  REPORTS_PAGE_SIZE,
  type ReportJob,
  type ReportStatus,
} from "./report-metadata";
import { ReportJobActions } from "./ReportJobActions";
import { useDeleteReportJob } from "./use-report-actions";

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: ReportStatus | "all";
  label: string;
}> = [
  { value: "all", label: "كل التقارير" },
  ...(
    Object.entries(REPORT_STATUS_CONFIG) as Array<
      [ReportStatus, { label: string }]
    >
  ).map(([value, cfg]) => ({ value, label: cfg.label })),
];

export function ReportsTable({
  onViewReport,
  initialData,
}: {
  onViewReport: (jobId: string) => void;
  initialData?: RouterOutputs["reports"]["listJobs"];
}) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "all">("all");
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);
  const [openingJobId, setOpeningJobId] = useState<string | null>(null);

  const { data, isLoading, error } = api.reports.listJobs.useQuery(
    {
      page,
      pageSize: REPORTS_PAGE_SIZE,
      status: statusFilter === "all" ? undefined : statusFilter,
    },
    {
      initialData: page === 1 && statusFilter === "all" ? initialData : undefined,
    },
  );

  const deleteMutation = useDeleteReportJob({
    onSuccess: () => setDeletingJobId(null),
  });

  const handleDelete = (jobId: string) => {
    deleteMutation.mutate({ reportJobId: jobId });
  };

  const handleView = (jobId: string) => {
    setOpeningJobId(jobId);
    onViewReport(jobId);
  };

  const jobs = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / REPORTS_PAGE_SIZE);

  if (error) {
    return (
      <Card className="border border-red-100 bg-red-50/30">
        <CardBody className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <AlertCircle className="h-8 w-8 animate-bounce text-red-600" />
          <p className="font-bold text-red-700">
            تعذر تحميل قائمة التقارير التاريخية
          </p>
          <p className="text-xs text-slate-400">
            يرجى التأكد من اتصال قاعدة البيانات وتشغيل عمليات الهجرة بشكل صحيح
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border border-slate-100 shadow-md">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <CardTitle>سجل التقارير المستخرجة</CardTitle>
          </div>
          <div className="w-full sm:w-64">
            <CustomSelect<ReportStatus | "all">
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val || "all");
                setPage(1);
              }}
              placeholder="كل الحالات"
              options={STATUS_FILTER_OPTIONS}
            />
          </div>
        </div>
      </CardHeader>

      <ReportJobMobileCards
        jobs={jobs}
        isLoading={isLoading}
        openingJobId={openingJobId}
        deletingJobId={deletingJobId}
        isDeleting={deleteMutation.isPending}
        onView={handleView}
        onStartDelete={setDeletingJobId}
        onConfirmDelete={handleDelete}
        onCancelDelete={() => setDeletingJobId(null)}
      />

      <ReportJobDesktopTable
        jobs={jobs}
        isLoading={isLoading}
        openingJobId={openingJobId}
        deletingJobId={deletingJobId}
        isDeleting={deleteMutation.isPending}
        onView={handleView}
        onStartDelete={setDeletingJobId}
        onConfirmDelete={handleDelete}
        onCancelDelete={() => setDeletingJobId(null)}
      />

      {total > REPORTS_PAGE_SIZE && (
        <CardFooter className="flex items-center justify-between border-t border-slate-100 bg-slate-50/20 px-6 py-4">
          <span className="text-xs font-semibold text-slate-400">
            عرض {Math.min(page * REPORTS_PAGE_SIZE, total)} من {total} تقرير
          </span>
          <div className="flex items-center gap-3">
            <motion.button
              whileTap={tapFeedback}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white transition-all hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </motion.button>
            <span className="text-xs font-bold text-slate-600">
              {page} / {totalPages}
            </span>
            <motion.button
              whileTap={tapFeedback}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white transition-all hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </motion.button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

interface ReportJobsListProps {
  jobs: ReportJob[];
  isLoading: boolean;
  openingJobId: string | null;
  deletingJobId: string | null;
  isDeleting: boolean;
  onView: (jobId: string) => void;
  onStartDelete: (jobId: string) => void;
  onConfirmDelete: (jobId: string) => void;
  onCancelDelete: () => void;
}

function ReportJobMobileCards({
  jobs,
  isLoading,
  openingJobId,
  deletingJobId,
  isDeleting,
  onView,
  onStartDelete,
  onConfirmDelete,
  onCancelDelete,
}: ReportJobsListProps) {
  return (
    <div className="block divide-y divide-slate-100 sm:hidden">
      {isLoading ? (
        Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-3 p-5">
            <Skeleton className="h-5 w-3/4 rounded-lg" />
            <Skeleton className="h-4 w-1/2 rounded-lg" />
          </div>
        ))
      ) : jobs.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          لا توجد تقارير في السجل حالياً
        </div>
      ) : (
        <div className="space-y-3 p-4">
          {jobs.map((job) => {
            const statusCfg = REPORT_STATUS_CONFIG[job.status];
            return (
              <motion.div
                key={job.id}
                whileTap={{ scale: 0.99 }}
                className="relative flex flex-col gap-3.5 overflow-hidden rounded-xl border border-slate-100 bg-white p-4 shadow-sm transition-all hover:border-slate-200"
              >
                <div
                  className={cn(
                    "flex cursor-pointer items-start justify-between",
                    openingJobId === job.id && "pointer-events-none opacity-60",
                  )}
                  onClick={() => onView(job.id)}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 truncate text-sm font-bold text-slate-800">
                      {openingJobId === job.id && (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-500" />
                      )}
                      <span className="truncate">
                        {getReportTypeMeta(job.reportType)?.label ??
                          job.reportType}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>{formatReportDate(job.createdAt)}</span>
                    </div>
                  </div>
                  <Badge variant={statusCfg.variant} dot>
                    {statusCfg.label}
                  </Badge>
                </div>

                <div className="flex items-center justify-between border-t border-slate-50 pt-3">
                  <span className="font-mono text-[10px] text-slate-400">
                    ID: {formatShortJobId(job.id)}
                  </span>
                  <ReportJobActions
                    variant="mobile"
                    isConfirmingDelete={deletingJobId === job.id}
                    isDeleting={isDeleting}
                    isOpening={openingJobId === job.id}
                    disableView={openingJobId !== null}
                    onView={() => onView(job.id)}
                    onStartDelete={() => onStartDelete(job.id)}
                    onConfirmDelete={() => onConfirmDelete(job.id)}
                    onCancelDelete={onCancelDelete}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ReportJobDesktopTable({
  jobs,
  isLoading,
  openingJobId,
  deletingJobId,
  isDeleting,
  onView,
  onStartDelete,
  onConfirmDelete,
  onCancelDelete,
}: ReportJobsListProps) {
  return (
    <div className="hidden overflow-x-auto sm:block">
      <table className="w-full text-right text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/70">
            <th className="px-6 py-4 text-xs font-bold tracking-wider text-slate-500 uppercase">
              معرف التقرير
            </th>
            <th className="px-6 py-4 text-xs font-bold tracking-wider text-slate-500 uppercase">
              النوع
            </th>
            <th className="px-6 py-4 text-xs font-bold tracking-wider text-slate-500 uppercase">
              الحالة
            </th>
            <th className="px-6 py-4 text-xs font-bold tracking-wider text-slate-500 uppercase">
              تاريخ الإنشاء
            </th>
            <th className="px-6 py-4 text-left text-xs font-bold tracking-wider text-slate-500 uppercase">
              العمليات
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>
                {Array.from({ length: 5 }).map((__, j) => (
                  <td key={j} className="px-6 py-4">
                    <Skeleton className="h-4 rounded" />
                  </td>
                ))}
              </tr>
            ))
          ) : jobs.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="px-6 py-12 text-center text-sm font-semibold text-slate-400"
              >
                لا توجد تقارير في السجل حالياً
              </td>
            </tr>
          ) : (
            jobs.map((job) => {
              const statusCfg = REPORT_STATUS_CONFIG[job.status];
              return (
                <motion.tr
                  key={job.id}
                  whileHover={{ backgroundColor: "rgba(248, 250, 252, 0.5)" }}
                  className={cn(
                    "transition-colors duration-150",
                    openingJobId === job.id ? "cursor-wait" : "cursor-pointer",
                  )}
                  onClick={() => onView(job.id)}
                >
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      {openingJobId === job.id && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" />
                      )}
                      {formatShortJobId(job.id)}...
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-800">
                    {getReportTypeMeta(job.reportType)?.label ?? job.reportType}
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={statusCfg.variant} dot>
                      {statusCfg.label}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-400">
                    {formatReportDate(job.createdAt, "short")}
                  </td>
                  <td
                    className="px-6 py-4 text-left"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-3">
                      <ReportJobActions
                        variant="desktop"
                        isConfirmingDelete={deletingJobId === job.id}
                        isDeleting={isDeleting}
                        isOpening={openingJobId === job.id}
                        disableView={openingJobId !== null}
                        onView={() => onView(job.id)}
                        onStartDelete={() => onStartDelete(job.id)}
                        onConfirmDelete={() => onConfirmDelete(job.id)}
                        onCancelDelete={onCancelDelete}
                      />
                    </div>
                  </td>
                </motion.tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
