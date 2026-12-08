"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState, type MouseEvent } from "react";
import { Badge } from "~/app/_components/UI/Badge";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { APPLE_EASE, tapFeedback } from "~/lib/motion";
import { api } from "~/trpc/react";
import {
  formatArtifactSizeKb,
  formatReportDate,
  getReportTypeMeta,
  REPORT_STATUS_CONFIG,
} from "../_components/report-metadata";
import { ReportPipelineStepper } from "./report-pipeline-stepper";
import {
  COPY_FEEDBACK_MS,
  isJobActiveStatus,
  POLLING_INTERVAL_MS,
} from "./reports-v2-helpers";

export function ReportDossierDrawerV2({
  jobId,
  downloadingId,
  isDeletingJob,
  onDownloadArtifact,
  onDeleteJob,
  onClose,
}: {
  jobId: string;
  downloadingId: string | null;
  isDeletingJob: boolean;
  onDownloadArtifact: (artifactId: string, format: string) => void;
  onDeleteJob: (jobId: string, onDone: () => void) => void;
  onClose: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const { data, isLoading, error } = api.reports.getJob.useQuery(
    { reportJobId: jobId },
    {
      refetchInterval: (query) => {
        const status = query.state.data?.job.status;
        return status && isJobActiveStatus(status) ? POLLING_INTERVAL_MS : false;
      },
    },
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), COPY_FEEDBACK_MS);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleBackdrop = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ملف تفاصيل التقرير"
      onClick={handleBackdrop}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm"
      dir="rtl"
    >
      <motion.aside
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ duration: 0.32, ease: APPLE_EASE }}
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-[var(--color-blue-light)] p-2 text-[var(--color-blue)]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--color-navy)]">
                ملف التقرير وسجل التوثيق
              </h3>
              <p className="font-mono text-[11px] font-semibold text-[var(--color-muted)]">
                {jobId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الدرج"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-[var(--color-navy)] transition-colors hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : error || !data ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center font-bold text-red-600">
              <AlertCircle className="h-8 w-8" />
              <span>تعذر تحميل تفاصيل التقرير</span>
            </div>
          ) : (
            <>
              {/* Status & Live Pipeline */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--color-muted)]">
                    الحالة الحالية
                  </span>
                  <Badge
                    variant={REPORT_STATUS_CONFIG[data.job.status].variant}
                    dot
                    pulse={isJobActiveStatus(data.job.status)}
                  >
                    {REPORT_STATUS_CONFIG[data.job.status].label}
                  </Badge>
                </div>
                <ReportPipelineStepper status={data.job.status} />
              </div>

              {/* Core Metadata Grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    label: "نوع التقرير",
                    value:
                      getReportTypeMeta(data.job.reportType)?.label ??
                      data.job.reportType,
                  },
                  {
                    label: "النطاق",
                    value:
                      data.job.scopeType === "global"
                        ? "الوطني الشامل"
                        : "مركز مخصص",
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
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <p className="text-[10px] font-extrabold text-[var(--color-muted)]">
                      {item.label}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[var(--color-navy)]">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Governance Lineage Ledger */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-navy)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--color-teal)]" />
                  <span>سلسلة التوثيق والسياسات (Governance Lineage)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    { key: "snapshotId", label: "معرّف اللقطة", value: data.job.snapshotId },
                    { key: "templateVersion", label: "إصدار القالب", value: data.job.templateVersion },
                    { key: "policyVersion", label: "إصدار السياسة", value: data.job.policyVersion },
                    { key: "maskingRulesVersion", label: "قواعد الإخفاء", value: data.job.maskingRulesVersion },
                  ].map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <span className="font-semibold text-[var(--color-muted)]">
                        {row.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(row.key, row.value)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-[var(--color-navy)] transition-colors hover:bg-slate-200"
                        title="نسخ"
                      >
                        <span>{row.value}</span>
                        {copiedKey === row.key ? (
                          <Check className="h-3 w-3 text-[var(--color-teal)]" />
                        ) : (
                          <Copy className="h-3 w-3 text-[var(--color-muted)]" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {data.job.errorDetail && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div className="text-xs text-red-800">
                    <p className="font-extrabold">تفاصيل الفشل</p>
                    <p className="mt-1 leading-relaxed">{data.job.errorDetail}</p>
                  </div>
                </div>
              )}

              {/* Artifacts */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-extrabold text-[var(--color-navy)]">
                  الملفات المستخرجة المتاحة
                </h4>
                {data.artifacts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs font-semibold text-[var(--color-muted)]">
                    لا توجد ملفات جاهزة للتحميل بعد
                  </div>
                ) : (
                  <div className="space-y-2">
                    {data.artifacts.map((artifact) => (
                      <div
                        key={artifact.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="rounded-lg bg-[var(--color-blue-light)] px-2.5 py-1 text-xs font-extrabold text-[var(--color-blue)] uppercase">
                            {artifact.format}
                          </span>
                          {artifact.fileSizeBytes && (
                            <span className="font-mono text-xs font-semibold text-[var(--color-muted)]">
                              {formatArtifactSizeKb(artifact.fileSizeBytes)}
                            </span>
                          )}
                        </div>
                        {artifact.status === "ready" ? (
                          <motion.button
                            type="button"
                            whileTap={tapFeedback}
                            onClick={() =>
                              onDownloadArtifact(artifact.id, artifact.format)
                            }
                            disabled={downloadingId === artifact.id}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--color-blue)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1a5f92] disabled:opacity-60"
                          >
                            {downloadingId === artifact.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {downloadingId === artifact.id
                                ? "جاري التحميل..."
                                : "تحميل الملف"}
                            </span>
                          </motion.button>
                        ) : (
                          <Badge variant="warn" dot>
                            قيد التحضير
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

        {/* Drawer Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-[#f8fafc] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[var(--color-navy)] transition-colors hover:bg-slate-50"
          >
            إغلاق
          </button>

          {data && !isLoading && (
            <AnimatePresence mode="wait">
              {!confirmDelete ? (
                <motion.button
                  key="ask-delete"
                  type="button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-600 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>حذف من السجل</span>
                </motion.button>
              ) : (
                <motion.div
                  key="confirm-delete"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onDeleteJob(jobId, () => {
                        setConfirmDelete(false);
                        onClose();
                      })
                    }
                    disabled={isDeletingJob}
                    className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {isDeletingJob ? "جاري الحذف..." : "تأكيد الحذف"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[var(--color-navy)] hover:bg-slate-50"
                  >
                    إلغاء
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </motion.aside>
    </div>
  );
}
