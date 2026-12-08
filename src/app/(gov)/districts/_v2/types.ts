import {
  type DistrictWithWells,
  type WellWithAlerts,
} from "../_components/districts-client";

export type ValveState = "open" | "closed" | "partially_open" | "auto";

export interface WellWithTelemetryV2 extends WellWithAlerts {
  districtId: string;
  districtName: string;
  districtSlug: string;
  depthM: number | null;
  targetFlowRateM3Hr: number | null;
  maxFlowRateM3Hr: number | null;
  valveState: ValveState;
  hasSensor: boolean;
  warningThresholdPct: number | null;
  criticalThresholdPct: number | null;
}

export interface DistrictWithWellsV2 extends Omit<DistrictWithWells, "wells"> {
  safeYieldM3Yr: number | null;
  baselineDepthM: number | null;
  warningThresholdPct: number | null;
  criticalThresholdPct: number | null;
  wells: WellWithTelemetryV2[];
}

export type WellStatusFilter =
  | "all"
  | "active"
  | "warning"
  | "offline"
  | "alerts";

export type WellSortKey = "critical" | "level_asc" | "flow_desc" | "name";

export type WellViewMode = "grid" | "table";

export interface DistrictFilterState {
  search: string;
  status: WellStatusFilter;
  sortBy: WellSortKey;
}

export interface GovernorateSummary {
  districtCount: number;
  totalWells: number;
  activeWells: number;
  warningWells: number;
  offlineWells: number;
  inactiveWells: number;
  totalAlerts: number;
  totalFlowRateM3Hr: number;
  avgLevelPct: number;
}

export interface BulletGaugeMetrics {
  clampedLevelPct: number;
  warningPct: number;
  criticalPct: number;
  zone: "critical" | "warning" | "healthy";
}
