import {
  Building2,
  FileSpreadsheet,
  History,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { RouterInputs, RouterOutputs } from "~/trpc/react";

export type ReportJob = RouterOutputs["reports"]["listJobs"]["items"][number];
export type ReportStatus = ReportJob["status"];
export type ReportJobDetail = RouterOutputs["reports"]["getJob"];
export type ReportArtifact = ReportJobDetail["artifacts"][number];
export type RequestGenerationInput =
  RouterInputs["reports"]["requestGeneration"];
export type ReportType = RequestGenerationInput["reportType"];
export type ReportFormat = RequestGenerationInput["formats"][number];
export type BadgeVariant = "ok" | "warn" | "danger" | "gray";

export const REPORTS_PAGE_SIZE = 10;
export const DOWNLOAD_COOLDOWN_MS = 1000;
export const BYTES_PER_KB = 1024;
export const SHORT_ID_LENGTH = 8;

export const REPORT_FORMATS: readonly ReportFormat[] = ["pdf", "csv", "xlsx"];

export const REPORT_TYPE_VALUES: readonly ReportType[] = [
  "user_activity",
  "district_governance",
  "compliance",
  "audit_trail",
  "monthly_governance_pack",
];

export const DEFAULT_GENERATION_OPTIONS = {
  generationMode: "strict",
  granularity: "monthly",
  parameterSchemaVersion: "report-params-v1",
  templateVersion: "v1",
  policyVersion: "policy-current",
  maskingRulesVersion: "masking-current",
  snapshotType: "logical",
} as const;

export const REPORT_STATUS_CONFIG: Record<
  ReportStatus,
  { label: string; variant: BadgeVariant }
> = {
  queued: { label: "في الانتظار", variant: "warn" },
  processing: { label: "قيد المعالجة", variant: "warn" },
  completed: { label: "مكتمل", variant: "ok" },
  partial_failed: { label: "فشل جزئي", variant: "danger" },
  failed: { label: "فشل", variant: "danger" },
  cancelled: { label: "ملغى", variant: "gray" },
};

export interface ReportTypeMeta {
  label: string;
  description: string;
  icon: LucideIcon;
}

export const REPORT_TYPE_CONFIG: Record<ReportType, ReportTypeMeta> = {
  user_activity: {
    label: "نشاط المستخدمين",
    description: "إحصائيات تفصيلية لعمليات الدخول واستخدام النظام والآبار",
    icon: Users,
  },
  district_governance: {
    label: "حوكمة المركز",
    description: "متابعة توزيع المياه والحصص المقررة في المراكز والمحافظات",
    icon: Building2,
  },
  compliance: {
    label: "الامتثال والتجاوزات",
    description: "مراقبة تجاوزات السحب والالتزام بالحصص المقررة للآبار",
    icon: ShieldCheck,
  },
  audit_trail: {
    label: "سجل التدقيق والعمليات",
    description:
      "تتبع جميع التغييرات والعمليات الحساسة في قاعدة البيانات للأمان",
    icon: History,
  },
  monthly_governance_pack: {
    label: "حزمة الحوكمة الشهرية",
    description: "حزمة التقارير الشهرية الشاملة لجميع العمليات والامتثال",
    icon: FileSpreadsheet,
  },
};

export function getReportTypeMeta(type: string): ReportTypeMeta | undefined {
  return (REPORT_TYPE_CONFIG as Record<string, ReportTypeMeta | undefined>)[
    type
  ];
}

export function formatShortJobId(id: string): string {
  return id.slice(0, SHORT_ID_LENGTH);
}

export function formatArtifactSizeKb(fileSizeBytes: number): string {
  return `${(fileSizeBytes / BYTES_PER_KB).toFixed(1)} KB`;
}

export function formatReportDate(
  value: Date | string,
  monthStyle?: "short" | "long",
): string {
  const date = new Date(value);
  if (!monthStyle) {
    return date.toLocaleDateString("ar-EG");
  }
  return date.toLocaleDateString("ar-EG", {
    day: "numeric",
    month: monthStyle,
    year: "numeric",
  });
}

export function buildGenerationPayload(params: {
  reportType: ReportType;
  formats: ReportFormat[];
  scopeType: "global" | "district";
  districtId: string;
  nowMs?: number;
}): RequestGenerationInput {
  return {
    reportType: params.reportType,
    formats: params.formats,
    ...DEFAULT_GENERATION_OPTIONS,
    scope: {
      scopeType: params.scopeType,
      districtId:
        params.scopeType === "district"
          ? params.districtId.trim() || undefined
          : undefined,
    },
    snapshotId: `manual-${params.nowMs ?? Date.now()}`,
    parameters: {},
  };
}
