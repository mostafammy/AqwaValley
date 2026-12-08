"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  RotateCcw,
} from "lucide-react";
import { Badge } from "~/app/_components/UI/Badge";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { springs, tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";
import {
  formatReportDate,
  formatShortJobId,
  getReportTypeMeta,
  REPORT_STATUS_CONFIG,
  REPORTS_PAGE_SIZE,
  type ReportJob,
} from "../_components/report-metadata";
import { ReportJobActions } from "../_components/ReportJobActions";
import { ReportPipelineStepper } from "./report-pipeline-stepper";
import {
  computeStatusCounts,
  FILTER_TAB_ORDER,
  isJobActiveStatus,
} from "./reports-v2-helpers";
import type { StatusFilterValue } from "./types";

export function ReportsLedgerV2({
  jobs,
  total,
  page,
  statusFilter,
  isLoading,
  errorMessage,
  activeDrawerJobId,
  deletingJobId,
  isDeleting,
  onStatusFilterChange,
  onPageChange,
  onViewReport,
  onStartDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  jobs: readonly ReportJob[];
  total: number;
  page: number;
  statusFilter: StatusFilterValue;
  isLoading: boolean;
  errorMessage?: string;
  activeDrawerJobId: string | null;
  deletingJobId: string | null;
  isDeleting: boolean;
  onStatusFilterChange: (next: StatusFilterValue) => void;
  onPageChange: (nextPage: number) => void;
  onViewReport: (jobId: string) => void;
  onStartDelete: (jobId: string) => void;
  onConfirmDelete: (jobId: string) => void;
  onCancelDelete: () => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / REPORTS_PAGE_SIZE));
  const counts = computeStatusCounts(jobs, total);

  if (errorMessage) {
    return (
      <section className="rounded-[var(--radius-card)] border border-red-200 bg-red-50/40 p-10 text-center">
        <div className="mx-auto flex max-w-md flex-col items-center gap-2">
          <AlertCircle className="h-8 w-8 text-red-600" />
          <p className="text-sm font-bold text-red-800">
            تعذر تحميل سجل التقارير
          </p>
          <p className="text-xs font-medium text-red-700/80">{errorMessage}</p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="سجل التقارير المستخرجة"
      className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-white"
    >
      {/* Header + Segmented Filter Pills */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-[#f8fafc] px-5 py-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-base font-extrabold text-[var(--color-navy)]">
            سجل التقارير والعمليات
          </h2>
          <p className="text-xs font-medium text-[var(--color-muted)]">
            انقر على أي صف لفتح ملف التقرير الكامل وسلسلة التوثيق
          </p>
        </div>

        <div
          role="tablist"
          aria-label="تصفية حسب حالة التقرير"
          className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-200/60 p-1"
        >
          {FILTER_TAB_ORDER.map((tab) => {
            const isActive = statusFilter === tab.value;
            const count = counts[tab.value];
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onStatusFilterChange(tab.value)}
                className={cn(
                  "relative z-10 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                  isActive
                    ? "text-[var(--color-navy)]"
                    : "text-[var(--color-muted)] hover:text-[var(--color-navy)]",
                )}
              >
                <span>{tab.label}</span>
                {tab.value === "all" || count > 0 ? (
                  <span className="rounded-md bg-black/5 px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
                    {count}
                  </span>
                ) : null}
                {isActive && (
                  <motion.div
                    layoutId="reportsV2FilterPill"
                    transition={springs.silk}
                    className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="block divide-y divide-slate-100 sm:hidden">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2.5 p-4">
              <Skeleton className="h-5 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-1/2 rounded-lg" />
            </div>
          ))
        ) : jobs.length === 0 ? (
          <EmptyLedgerState
            hasFilter={statusFilter !== "all"}
            onResetFilter={() => onStatusFilterChange("all")}
          />
        ) : (
          <div className="space-y-3 p-4">
            {jobs.map((job) => {
              const statusCfg = REPORT_STATUS_CONFIG[job.status];
              const isActive = isJobActiveStatus(job.status);
              return (
                <div
                  key={job.id}
                  className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onViewReport(job.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onViewReport(job.id);
                      }
                    }}
                    className="flex cursor-pointer items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[var(--color-navy)]">
                        {getReportTypeMeta(job.reportType)?.label ??
                          job.reportType}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)]">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatReportDate(job.createdAt)}</span>
                      </p>
                    </div>
                    <Badge variant={statusCfg.variant} dot pulse={isActive}>
                      {statusCfg.label}
                    </Badge>
                  </div>

                  {isActive && (
                    <div className="rounded-lg bg-slate-50 px-3 py-2">
                      <ReportPipelineStepper status={job.status} />
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <span className="font-mono text-[11px] font-semibold text-[var(--color-muted)]">
                      #{formatShortJobId(job.id)}
                    </span>
                    <ReportJobActions
                      variant="mobile"
                      isConfirmingDelete={deletingJobId === job.id}
                      isDeleting={isDeleting}
                      isOpening={activeDrawerJobId === job.id}
                      disableView={false}
                      onView={() => onViewReport(job.id)}
                      onStartDelete={() => onStartDelete(job.id)}
                      onConfirmDelete={() => onConfirmDelete(job.id)}
                      onCancelDelete={onCancelDelete}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-right text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70">
              <th className="px-5 py-3.5 text-xs font-extrabold text-[var(--color-muted)]">
                المعرف
              </th>
              <th className="px-5 py-3.5 text-xs font-extrabold text-[var(--color-muted)]">
                نوع التقرير
              </th>
              <th className="px-5 py-3.5 text-xs font-extrabold text-[var(--color-muted)]">
                الحالة / المسار
              </th>
              <th className="px-5 py-3.5 text-xs font-extrabold text-[var(--color-muted)]">
                تاريخ الإنشاء
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-extrabold text-[var(--color-muted)]">
                الإجراءات
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 5 }).map((__, j) => (
                    <td key={j} className="px-5 py-4">
                      <Skeleton className="h-4 rounded" />
                    </td>
                  ))}
                </tr>
              ))
            ) : jobs.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <EmptyLedgerState
                    hasFilter={statusFilter !== "all"}
                    onResetFilter={() => onStatusFilterChange("all")}
                  />
                </td>
              </tr>
            ) : (
              jobs.map((job) => {
                const statusCfg = REPORT_STATUS_CONFIG[job.status];
                const isActive = isJobActiveStatus(job.status);
                return (
                  <tr
                    key={job.id}
                    onClick={() => onViewReport(job.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[var(--color-muted)]">
                      #{formatShortJobId(job.id)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-[var(--color-navy)]">
                        {getReportTypeMeta(job.reportType)?.label ??
                          job.reportType}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <Badge variant={statusCfg.variant} dot pulse={isActive}>
                          {statusCfg.label}
                        </Badge>
                        {isActive && <ReportPipelineStepper status={job.status} />}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-[var(--color-muted)]">
                      {formatReportDate(job.createdAt, "short")}
                    </td>
                    <td
                      className="px-5 py-3.5 text-left"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        <ReportJobActions
                          variant="desktop"
                          isConfirmingDelete={deletingJobId === job.id}
                          isDeleting={isDeleting}
                          isOpening={activeDrawerJobId === job.id}
                          disableView={false}
                          onView={() => onViewReport(job.id)}
                          onStartDelete={() => onStartDelete(job.id)}
                          onConfirmDelete={() => onConfirmDelete(job.id)}
                          onCancelDelete={onCancelDelete}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > REPORTS_PAGE_SIZE && (
        <div className="flex items-center justify-between border-t border-slate-100 bg-[#f8fafc] px-5 py-3.5">
          <span className="text-xs font-semibold text-[var(--color-muted)] tabular-nums">
            عرض {Math.min(page * REPORTS_PAGE_SIZE, total)} من {total} تقرير
          </span>
          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={tapFeedback}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page === 1}
              aria-label="الصفحة السابقة"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[var(--color-navy)] transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.button>
            <span className="text-xs font-bold text-[var(--color-navy)] tabular-nums">
              {page} / {totalPages}
            </span>
            <motion.button
              type="button"
              whileTap={tapFeedback}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              aria-label="الصفحة التالية"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[var(--color-navy)] transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.button>
          </div>
        </div>
      )}
    </section>
  );
}

function EmptyLedgerState({
  hasFilter,
  onResetFilter,
}: {
  hasFilter: boolean;
  onResetFilter: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-[var(--color-muted)]">
        <FileSearch className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-bold text-[var(--color-navy)]">
          {hasFilter
            ? "لا توجد تقارير مطابقة للتصفية الحالية"
            : "لا توجد تقارير في السجل بعد"}
        </p>
        <p className="text-xs font-medium text-[var(--color-muted)]">
          {hasFilter
            ? "يمكنك إعادة ضبط الفلتر لعرض كافة التقارير."
            : "استخدم استوديو التقارير أعلاه لإصدار أول تقرير."}
        </p>
      </div>
      {hasFilter && (
        <button
          type="button"
          onClick={onResetFilter}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[var(--color-navy)] hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>عرض كل التقارير</span>
        </button>
      )}
    </div>
  );
}
