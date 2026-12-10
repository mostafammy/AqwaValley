"use client";

import { useCallback, useState } from "react";
import { useAutoDismissTimer } from "~/lib/hooks";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  DOWNLOAD_COOLDOWN_MS,
  formatShortJobId,
  REPORTS_PAGE_SIZE,
  type RequestGenerationInput,
} from "../_components/report-metadata";
import {
  computeReportKpis,
  hasActiveReportJobs,
  POLLING_INTERVAL_MS,
  TOAST_DISMISS_MS,
} from "./reports-v2-helpers";
import type { StatusFilterValue, ToastMessage } from "./types";

function triggerBrowserDownload(url: string, filename: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function useReportsV2Controller(
  initialJobs?: RouterOutputs["reports"]["listJobs"],
) {
  const utils = api.useUtils();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [activeDrawerJobId, setActiveDrawerJobId] = useState<string | null>(null);
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const { schedule: scheduleDownloadReset } = useAutoDismissTimer();

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      setTimeout(() => dismissToast(id), TOAST_DISMISS_MS);
    },
    [dismissToast],
  );

  const jobsQuery = api.reports.listJobs.useQuery(
    {
      page,
      pageSize: REPORTS_PAGE_SIZE,
      status: statusFilter === "all" ? undefined : statusFilter,
    },
    {
      initialData: page === 1 && statusFilter === "all" ? initialJobs : undefined,
      refetchInterval: (query) => {
        const items = query.state.data?.items ?? [];
        return hasActiveReportJobs(items) ? POLLING_INTERVAL_MS : false;
      },
    },
  );

  const supportedTypesQuery = api.reports.getSupportedReportTypes.useQuery();

  const generateMutation = api.reports.requestGeneration.useMutation({
    onSuccess: () => {
      pushToast({
        tone: "ok",
        title: "تمت جدولة التقرير بنجاح",
        detail: "يتم الآن تتبع مراحل المعالجة تلقائياً في السجل.",
      });
      void utils.reports.listJobs.invalidate();
    },
    onError: (err) => {
      pushToast({
        tone: "danger",
        title: "فشل في إنشاء التقرير",
        detail: err.message,
      });
    },
  });

  const monthlyPackMutation = api.reports.runMonthlyGovernancePack.useMutation({
    onSuccess: () => {
      pushToast({
        tone: "ok",
        title: "تم إصدار حزمة الحوكمة الشهرية",
        detail: "جارٍ تجهيز ملفات PDF و XLSX و CSV على المستوى الوطني.",
      });
      void utils.reports.listJobs.invalidate();
    },
    onError: (err) => {
      pushToast({
        tone: "danger",
        title: "تعذر إصدار الحزمة الشهرية",
        detail: err.message,
      });
    },
  });

  const processQueueMutation = api.reports.processQueue.useMutation({
    onSuccess: () => {
      pushToast({
        tone: "info",
        title: "تم تشغيل معالج الطابور",
        detail: "تمت معالجة المهام المنتظرة وتحديث السجل.",
      });
      void utils.reports.listJobs.invalidate();
    },
    onError: (err) => {
      pushToast({
        tone: "danger",
        title: "تعذر تشغيل معالج الطابور",
        detail: err.message,
      });
    },
  });

  const deleteMutation = api.reports.deleteJob.useMutation({
    onSuccess: () => {
      setDeletingJobId(null);
      pushToast({
        tone: "info",
        title: "تم حذف التقرير من السجل",
      });
      void utils.reports.listJobs.invalidate();
    },
    onError: (err) => {
      pushToast({
        tone: "danger",
        title: "فشل حذف التقرير",
        detail: err.message,
      });
    },
  });

  const handleGenerate = (payload: RequestGenerationInput, onDone: () => void) => {
    generateMutation.mutate(payload, {
      onSuccess: () => onDone(),
    });
  };

  const handleRunMonthlyPack = () => {
    monthlyPackMutation.mutate({
      snapshotId: `monthly-pack-${Date.now()}`,
      templateVersion: "v1",
      policyVersion: "policy-current",
      maskingRulesVersion: "masking-current",
    });
  };

  const handleProcessQueue = () => {
    processQueueMutation.mutate({ maxJobs: 10 });
  };

  const handleDeleteJob = (jobId: string, onDone?: () => void) => {
    deleteMutation.mutate(
      { reportJobId: jobId },
      { onSuccess: () => onDone?.() },
    );
  };

  const handleDownloadArtifact = async (artifactId: string, format: string) => {
    if (downloadingId !== null) return;
    setDownloadingId(artifactId);

    try {
      const result = await utils.reports.getDownloadLink.fetch({
        reportArtifactId: artifactId,
      });
      if (!result.signedUrl) {
        throw new Error("لم يتم إرجاع رابط تحميل صالح");
      }
      triggerBrowserDownload(
        result.signedUrl,
        `report-${formatShortJobId(artifactId)}.${format}`,
      );
      pushToast({
        tone: "ok",
        title: `بدأ تحميل ملف ${format.toUpperCase()}`,
      });
    } catch (err) {
      pushToast({
        tone: "danger",
        title: "فشل تحميل الملف",
        detail: err instanceof Error ? err.message : String(err),
      });
    } finally {
      scheduleDownloadReset(() => setDownloadingId(null), DOWNLOAD_COOLDOWN_MS);
    }
  };

  const jobs = jobsQuery.data?.items ?? [];
  const total = jobsQuery.data?.total ?? 0;
  const kpiSummary = computeReportKpis(jobs, total);
  const hasQueuedJobs = jobs.some((j) => j.status === "queued");

  return {
    jobs,
    total,
    page,
    statusFilter,
    kpiSummary,
    hasQueuedJobs,
    supportedTypes: supportedTypesQuery.data,
    isLoading: jobsQuery.isLoading,
    errorMessage: jobsQuery.error?.message,
    isSubmittingGeneration: generateMutation.isPending,
    isRunningMonthlyPack: monthlyPackMutation.isPending,
    isProcessingQueue: processQueueMutation.isPending,
    isDeletingJob: deleteMutation.isPending,
    activeDrawerJobId,
    deletingJobId,
    downloadingId,
    toasts,
    setPage,
    setStatusFilter: (next: StatusFilterValue) => {
      setStatusFilter(next);
      setPage(1);
    },
    setActiveDrawerJobId,
    setDeletingJobId,
    dismissToast,
    handleGenerate,
    handleRunMonthlyPack,
    handleProcessQueue,
    handleDeleteJob,
    handleDownloadArtifact,
  };
}
