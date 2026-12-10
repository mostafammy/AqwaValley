import {
  REPORT_STATUS_CONFIG,
  type ReportJob,
  type ReportStatus,
  type ReportType,
} from "../_components/report-metadata";
import type {
  DocumentPreviewBlueprint,
  PipelineStageId,
  PipelineStageState,
  PipelineStageStep,
  ReportKpiSummary,
  StatusFilterValue,
} from "./types";

export const POLLING_INTERVAL_MS = 2500;
export const TOAST_DISMISS_MS = 4500;
export const COPY_FEEDBACK_MS = 1800;

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

export const PIPELINE_STAGES: ReadonlyArray<{ id: PipelineStageId; label: string }> = [
  { id: "snapshot", label: "تجميد اللقطة" },
  { id: "masking", label: "سياسات الإخفاء" },
  { id: "render", label: "بناء الملفات" },
  { id: "vault", label: "التوقيع والخزنة" },
];

/**
 * Strategy map for live A4 Sovereign Dossier preview in ReportStudioV2.
 */
export const REPORT_PREVIEW_STRATEGIES: Record<ReportType, DocumentPreviewBlueprint> = {
  user_activity: {
    code: "AQV-USR-01",
    title: "تقرير نشاط المستخدمين والوصول",
    subtitle: "تحليل الجلسات، صلاحيات المشغلين، وسجلات التفاعل الميداني مع الآبار",
    classification: "تشغيلي · داخلي",
    accentHex: "#1d6fa8",
    estimatedPages: "6–10 صفحات",
    sections: [
      { title: "ملخص الجلسات النشطة حسب الدور", metricHint: "RBAC Matrix" },
      { title: "توزيع عمليات المراقبة والتحكم عن بُعد", metricHint: "Telemetry Ops" },
      { title: "تنبيهات الوصول غير المعتاد", metricHint: "Anomaly Guard" },
    ],
  },
  district_governance: {
    code: "AQV-DST-02",
    title: "تقرير حوكمة المركز والحصص المائية",
    subtitle: "موازنة السحب الفعلي مقابل الحصة الآمنة ومؤشرات استدامة الخزان الجوفي",
    classification: "حوكمة إقليمية",
    accentHex: "#0d9e7e",
    estimatedPages: "8–14 صفحة",
    sections: [
      { title: "كفاءة استهلاك الحصة الآمنة للمركز", metricHint: "Safe-Yield %" },
      { title: "تصنيف الآبار النشطة والحرجة", metricHint: "Well Health" },
      { title: "معدل الهبوط السنوي ومقارنة الأشهر", metricHint: "Depletion Trend" },
    ],
  },
  compliance: {
    code: "AQV-CMP-03",
    title: "تقرير الامتثال وتجاوزات السحب",
    subtitle: "رصد حالات تجاوز الحد الأقصى للتدفق وإجراءات الامتثال التنظيمية",
    classification: "رقابي · عالي الأهمية",
    accentHex: "#b45309",
    estimatedPages: "5–9 صفحات",
    sections: [
      { title: "سجل التجاوزات الحرجة ومستويات الشدة", metricHint: "Breach Ledger" },
      { title: "زمن الاستجابة وإغلاق التنبيهات", metricHint: "SLA Response" },
      { title: "توصيات إعادة التوزيع والضبط", metricHint: "Action Plan" },
    ],
  },
  audit_trail: {
    code: "AQV-AUD-04",
    title: "سجل التدقيق الجنائي والعمليات الحساسة",
    subtitle: "تتبع غير قابل للتعديل لكافة أوامر الصمامات وتعديلات السياسات",
    classification: "سيادي · مقيد",
    accentHex: "#0a1628",
    estimatedPages: "10–18 صفحة",
    sections: [
      { title: "سلسلة الأحداث الموقعة زمنياً", metricHint: "Immutable Hash" },
      { title: "تغييرات الصلاحيات ومعايير الإخفاء", metricHint: "Policy Diff" },
      { title: "توقيعات التحقق وسلامة اللقطة", metricHint: "Snapshot Proof" },
    ],
  },
  monthly_governance_pack: {
    code: "AQV-GOV-PACK",
    title: "حزمة الحوكمة الشهرية التنفيذية",
    subtitle: "التقرير السيادي الموحد للقيادة التنفيذية شاملاً الامتثال، المراكز، والتدقيق",
    classification: "حزمة قيادية · PDF + XLSX + CSV",
    accentHex: "#c8a96a",
    estimatedPages: "18–26 صفحة",
    sections: [
      { title: "المؤشر الوطني للأمن المائي", metricHint: "Executive KPI" },
      { title: "مقارنة أداء المراكز الخمسة", metricHint: "5-District Matrix" },
      { title: "ملحق الامتثال والتدقيق المعتمد", metricHint: "Signed Annex" },
    ],
  },
};

export function isJobActiveStatus(status: ReportStatus): boolean {
  return status === "queued" || status === "processing";
}

export function hasActiveReportJobs(jobs: readonly ReportJob[]): boolean {
  return jobs.some((job) => isJobActiveStatus(job.status));
}

export function computeGenerationDurationSec(job: ReportJob): number | null {
  if (!job.completedAt) return null;
  const startMs = new Date(job.createdAt).getTime();
  const endMs = new Date(job.completedAt).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return null;
  }
  return Math.round((endMs - startMs) / MS_PER_SECOND);
}

export function computeReportKpis(
  jobs: readonly ReportJob[],
  totalFromServer: number,
): ReportKpiSummary {
  const totalJobs = Math.max(totalFromServer, jobs.length);
  let completedCount = 0;
  let activeCount = 0;
  let failedCount = 0;
  const durations: number[] = [];

  for (const job of jobs) {
    if (job.status === "completed") {
      completedCount += 1;
      const dur = computeGenerationDurationSec(job);
      if (dur !== null) durations.push(dur);
    } else if (isJobActiveStatus(job.status)) {
      activeCount += 1;
    } else if (job.status === "failed" || job.status === "partial_failed") {
      failedCount += 1;
    }
  }

  const readyRatioPct =
    jobs.length > 0 ? Math.round((completedCount / jobs.length) * 100) : 0;

  const avgGenerationSec =
    durations.length > 0
      ? Math.round(durations.reduce((sum, d) => sum + d, 0) / durations.length)
      : null;

  return {
    totalJobs,
    completedCount,
    activeCount,
    failedCount,
    readyRatioPct,
    avgGenerationSec,
  };
}

export function formatDurationArabic(seconds: number | null): string {
  if (seconds === null) return "—";
  if (seconds < SECONDS_PER_MINUTE) return `${seconds} ث`;
  const mins = Math.floor(seconds / SECONDS_PER_MINUTE);
  const rem = seconds % SECONDS_PER_MINUTE;
  return rem > 0 ? `${mins} د ${rem} ث` : `${mins} د`;
}

export function resolvePipelineStages(status: ReportStatus): PipelineStageStep[] {
  const statesByStatus: Record<ReportStatus, readonly PipelineStageState[]> = {
    queued: ["done", "active", "pending", "pending"],
    processing: ["done", "done", "active", "pending"],
    completed: ["done", "done", "done", "done"],
    partial_failed: ["done", "done", "error", "pending"],
    failed: ["done", "error", "pending", "pending"],
    cancelled: ["done", "pending", "pending", "pending"],
  };

  const states = statesByStatus[status];
  return PIPELINE_STAGES.map((stage, idx) => ({
    ...stage,
    state: states[idx] ?? "pending",
  }));
}

export function computeStatusCounts(
  jobs: readonly ReportJob[],
  totalFromServer: number,
): Record<StatusFilterValue, number> {
  const counts: Record<StatusFilterValue, number> = {
    all: Math.max(totalFromServer, jobs.length),
    queued: 0,
    processing: 0,
    completed: 0,
    partial_failed: 0,
    failed: 0,
    cancelled: 0,
  };

  for (const job of jobs) {
    counts[job.status] += 1;
  }
  return counts;
}

export const FILTER_TAB_ORDER: ReadonlyArray<{
  value: StatusFilterValue;
  label: string;
}> = [
  { value: "all", label: "الكل" },
  { value: "completed", label: REPORT_STATUS_CONFIG.completed.label },
  { value: "processing", label: REPORT_STATUS_CONFIG.processing.label },
  { value: "queued", label: REPORT_STATUS_CONFIG.queued.label },
  { value: "failed", label: REPORT_STATUS_CONFIG.failed.label },
];
