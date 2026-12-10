import type { ReportFormat, ReportStatus, ReportType } from "../_components/report-metadata";

export interface ReportDistrictOption {
  id: string;
  name: string;
}

export interface ReportKpiSummary {
  totalJobs: number;
  completedCount: number;
  activeCount: number;
  failedCount: number;
  readyRatioPct: number;
  avgGenerationSec: number | null;
}

export type PipelineStageId = "snapshot" | "masking" | "render" | "vault";
export type PipelineStageState = "done" | "active" | "pending" | "error";

export interface PipelineStageStep {
  id: PipelineStageId;
  label: string;
  state: PipelineStageState;
}

export interface DocumentPreviewSection {
  title: string;
  metricHint: string;
}

export interface DocumentPreviewBlueprint {
  code: string;
  title: string;
  subtitle: string;
  classification: string;
  accentHex: string;
  estimatedPages: string;
  sections: readonly DocumentPreviewSection[];
}

export interface ToastMessage {
  id: string;
  tone: "ok" | "danger" | "info";
  title: string;
  detail?: string;
}

export interface StudioSelectionState {
  reportType: ReportType | "";
  formats: ReportFormat[];
  scopeType: "global" | "district";
  districtName?: string;
}

export type StatusFilterValue = ReportStatus | "all";
