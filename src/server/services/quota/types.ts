import type { db as DbInstance } from "~/server/db";

export type PeriodType = "daily" | "monthly";

export type QuotaState =
  | "ok"
  | "warning"
  | "critical"
  | "exceeded"
  | "needs_review";

export type TrendDirection = "increase" | "decrease" | "flat";

export type QuotaDecision = {
  scope: "farm" | "district";
  scopeId: string;
  districtId: string;
  periodType: PeriodType;
  periodStart: Date;
  periodEnd: Date;
  quotaM3: number;
  consumptionM3: number;
  utilizationPct: number;
  baselineConsumptionM3: number | null;
  trendDirection: TrendDirection;
  trendDeltaPct: number | null;
  rawState: QuotaState;
  effectiveState: QuotaState;
  reasons: string[];
  dataQualityFlag: string | null;
};

export type QuotaDb = typeof DbInstance;
