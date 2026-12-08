export type DistributionState = "ok" | "warning" | "critical";

export type TimeframeKey = "3m" | "6m" | "12m";

export type StatusFilter = "all" | DistributionState;

export type SortKey = "utilization" | "remaining" | "quota" | "wells" | "name";

export type SortDir = "asc" | "desc";

export interface WellSummaryV2 {
  id: string;
  name: string;
  status: string;
  levelPct: number;
  flowRateM3Hr: number;
}

export interface DistrictDistributionV2 {
  id: string;
  slug: string;
  name: string;
  totalQuota: number;
  totalConsumption: number;
  remainingQuota: number;
  utilizationPct: number;
  effectiveState: DistributionState;
  wellCount: number;
  activeWells: number;
  avgLevelPct: number;
  safeYieldM3Yr: number | null;
  depletionRate: number;
  projectedSafeDays: number;
  wells: WellSummaryV2[];
}

export interface ReallocationTransfer {
  id: string;
  fromDistrictId: string;
  toDistrictId: string;
  amountM3: number;
}

export interface SimulatedDistrictV2 extends DistrictDistributionV2 {
  baselineQuota: number;
  baselineUtilizationPct: number;
  baselineState: DistributionState;
  baselineSafeDays: number;
  quotaDeltaM3: number;
}

export interface DistributionKpiSummaryV2 {
  totalQuota: number;
  baselineQuota: number;
  totalConsumption: number;
  avgUtilization: number;
  baselineUtilization: number;
  totalWells: number;
  activeWells: number;
  districtCount: number;
  criticalCount: number;
  warningCount: number;
  okCount: number;
  momDeltaPct: number;
}

export interface DeterministicTrendPoint {
  month: string;
  actual: number;
  quota: number;
  baselineQuota: number;
  delta: number;
}

export interface ConsumerSectorSlice {
  name: "farmlands" | "residential" | "industrial";
  label: string;
  pct: number;
  volumeM3: number;
  color: string;
}

export interface SimulationImpactMetrics {
  rescuedDistricts: number;
  avgUtilizationDeltaPct: number;
  safeDaysGained: number;
  totalTransferredM3: number;
}
