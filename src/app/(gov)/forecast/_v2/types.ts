import type { RouterOutputs } from "~/trpc/react";

export type DistrictForecastPayload =
  RouterOutputs["forecast"]["getDistrictForecast"];

export type ForecastPointPayload =
  DistrictForecastPayload["monthlyPredictions"][number];

export type ForecastScenarioPayload =
  DistrictForecastPayload["scenarios"][number];

export type ForecastSummaryPayload = DistrictForecastPayload["summary"];

export type ModelGovernanceSnapshot =
  RouterOutputs["forecast"]["getDistrictGovernance"];

export interface ForecastDistrictOption {
  id: string;
  name: string;
  annualDepletionRateM?: number | null;
  safeYieldM3Yr?: number | null;
  baselineDepthM?: number | null;
  criticalThresholdPct?: number | null;
}

export type HorizonMonths = 12 | 24;

export interface PolicyLevers {
  /** Smart drip adoption percentage (0–100% of irrigated farms) */
  smartDripAdoptionPct: number;
  /** Seasonal quota cap reduction (0–14% extraction reduction) */
  seasonalQuotaCapPct: number;
  /** Network & well leak recovery (0–7% extraction reduction) */
  leakRecoveryPct: number;
}

export interface HumanImpactLedger {
  baselineCriticalYear: number | null;
  simulatedCriticalYear: number | null;
  yearsGained: number;
  waterSavedMillionM3: number;
  feddansProtected: number;
}

export interface OasisTriageItem {
  id: string;
  name: string;
  depletionRateM: number;
  urgency: "critical" | "declining" | "stable";
  estimatedYearsRemaining: number | null;
}

export interface SimulatedForecastPoint {
  date: string;
  monthIndex: number;
  predictedLevel: number;
  simulatedLevel: number;
  compareLevel?: number;
  primaryDeltaM: number;
  simulatedDeltaM: number;
  compareDeltaM?: number;
  lowerBound: number;
  upperBound: number;
  confidenceRange: [number, number];
  confidence80Range: [number, number];
  depthSavedM: number;
}

export interface OasisComparisonMetrics {
  primaryName: string;
  compareName: string;
  primaryDepthM: number;
  compareDepthM: number;
  primaryDepletionRateM: number;
  compareDepletionRateM: number;
  primaryScore: number;
  compareScore: number;
  primaryHorizonDropM: number;
  compareHorizonDropM: number;
  fasterDepletingName: string | null;
  depletionGapPct: number;
}

export interface SimulationMetrics {
  reductionPct: number;
  effectiveDepletionRateM: number;
  baseYearsUntilCritical: number;
  simulatedYearsUntilCritical: number;
  yearsGained: number;
  horizonBaselineLevelM: number;
  horizonSimulatedLevelM: number;
  depthSavedAtHorizonM: number;
  criticalDepthM: number;
}
