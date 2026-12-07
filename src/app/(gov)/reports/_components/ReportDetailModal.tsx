"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Download,
  FileText,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { useState, type MouseEvent } from "react";
import { Badge } from "~/app/_components/UI/Badge";
import { Button } from "~/app/_components/UI/Button";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { tapFeedback, variants } from "~/lib/motion";
import { api } from "~/trpc/react";
import {
  formatArtifactSizeKb,
  formatReportDate,
  getReportTypeMeta,
  REPORT_STATUS_CONFIG,
} from "./report-metadata";
import { useArtifactDownload, useDeleteReportJob } from "./use-report-actions";

export function ReportDetailModal({
  jobId,
  onClose,
  onDeleted,
}: {
  jobId: string;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const { data, isLoading, isFetching, error } = api.reports.getJob.useQuery({
    reportJobId: jobId,
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const { downloadingId, downloadArtifact } = useArtifactDownload();

  const deleteMutation = useDeleteReportJob({
    onSuccess: () => {
      setIsDeleting(false);
      onDeleted?.();
      onClose();
    },
  });

  // Reset confirmation state on mutation error just like before
  const handleDelete = () => {
    if (deleteMutation.isPending) return;
    deleteMutation.mutate(
      { reportJobId: jobId },
      { onError: () => setIsDeleting(false) },
    );
  };

  const handleBackdrop = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={handleBackdrop}
    >
      <motion.div
        initial="hidden"
        animate="show"
        exit="exit"
        variants={variants.modal}
        className="flex max-h-[90vh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:max-w-lg sm:rounded-panal"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-blue-50 p-1">
              <FileText className="h-4 w-4 text-blue-600" />
            </div>
            <span className="font-bold text-slate-800">تفاصيل التقرير</span>
            {(isLoading || isFetching) && (
              <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
            )}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 transition-colors hover:bg-slate-200"
          >
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : error || !data ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center font-semibold text-red-500">
              <AlertCircle className="h-8 w-8" />
              <span>فشل تحميل تفاصيل التقرير</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    label: "نوع التقرير",
                    value:
                      getReportTypeMeta(data.job.reportType)?.label ??
                      data.job.reportType,
                  },
                  {
                    label: "نطاق التقرير",
                    value:
                      data.job.scopeType === "global" ? "عام" : "مركز مخصص",
                  },
                  {
                    label: "تاريخ الطلب",
                    value: formatReportDate(data.job.createdAt, "long"),
                  },
                  {
                    label: "تاريخ الإكمال",
                    value: data.job.completedAt
                      ? formatReportDate(data.job.completedAt, "long")
                      : "—",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5"
                  >
                    <div className="mb-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                      {item.label}
                    </div>
                    <div className="text-sm font-bold text-slate-800">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
                <span className="text-xs font-bold text-slate-500">
                  حالة معالجة التقرير
                </span>
                <Badge
                  variant={REPORT_STATUS_CONFIG[data.job.status].variant}
                  dot
                  pulse={data.job.status === "processing"}
                >
                  {REPORT_STATUS_CONFIG[data.job.status].label}
                </Badge>
              </div>

              {data.job.errorDetail && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/50 p-3.5">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <div className="text-xs font-extrabold text-red-700">
                      تفاصيل الفشل
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-red-600">
                      {data.job.errorDetail}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-sm font-bold text-slate-800">
                  الملفات المستخرجة المتاحة
                </div>
                {data.artifacts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/30 p-6 text-center text-sm text-slate-400">
                    لا توجد ملفات جاهزة للتحميل بعد
                  </div>
                ) : (
                  <div className="space-y-2">
                    {data.artifacts.map((artifact) => (
                      <div
                        key={artifact.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-3 shadow-sm transition-all hover:border-slate-200"
                      >
                        <div className="flex items-center gap-3">
                          <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 uppercase ring-1 ring-blue-500/10">
                            {artifact.format}
                          </span>
                          {artifact.fileSizeBytes && (
                            <span className="text-xs font-medium text-slate-400">
                              {formatArtifactSizeKb(artifact.fileSizeBytes)}
                            </span>
                          )}
                        </div>
                        {artifact.status === "ready" ? (
                          <motion.button
                            whileTap={tapFeedback}
                            onClick={() =>
                              downloadArtifact(artifact.id, artifact.format)
                            }
                            disabled={downloadingId === artifact.id}
                            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white transition-all hover:bg-blue-700 disabled:opacity-50"
                          >
                            {downloadingId === artifact.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            {downloadingId === artifact.id
                              ? "جاري التحميل..."
                              : "تحميل"}
                          </motion.button>
                        ) : (
                          <Badge variant="warn" dot>
                            جاري التحضير
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
          <Button
            variant="secondary"
            onClick={onClose}
            className="flex-1 rounded-xl py-2.5 text-sm font-semibold"
          >
            إغلاق
          </Button>

          {data && !isLoading && (
            <AnimatePresence>
              {!isDeleting ? (
                <motion.button
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onClick={() => setIsDeleting(true)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 transition-all hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  حذف من السجل
                </motion.button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex gap-2"
                >
                  <button
                    onClick={handleDelete}
                    disabled={deleteMutation.isPending}
                    className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-red-700"
                  >
                    {deleteMutation.isPending ? "جاري الحذف..." : "تأكيد الحذف"}
                  </button>
                  <button
                    onClick={() => setIsDeleting(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition-all hover:bg-slate-100"
                  >
                    إلغاء
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </motion.div>
    </div>
  );
}
