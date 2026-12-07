import { env } from "~/env";
import type { PeriodType, QuotaState, TrendDirection } from "./types";

export interface DecisionInput {
  quotaM3: number;
  consumptionM3: number;
  baselineConsumptionM3: number | null;
  hasQualityIssue: boolean;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getPeriodBounds(
  periodType: PeriodType,
  anchor?: Date,
): { periodStart: Date; periodEnd: Date } {
  const base = anchor ? new Date(anchor) : new Date();
  const periodStart = new Date(base);
  const periodEnd = new Date(base);

  if (periodType === "daily") {
    periodStart.setUTCHours(0, 0, 0, 0);
    periodEnd.setUTCDate(periodStart.getUTCDate() + 1);
    return { periodStart, periodEnd };
  }

  periodStart.setUTCDate(1);
  periodStart.setUTCHours(0, 0, 0, 0);
  periodEnd.setUTCMonth(periodStart.getUTCMonth() + 1);
  return { periodStart, periodEnd };
}

export function deriveDecision(input: DecisionInput): {
  utilizationPct: number;
  trendDirection: TrendDirection;
  trendDeltaPct: number | null;
  rawState: QuotaState;
  reasons: string[];
} {
  const reasons: string[] = [];

  if (input.hasQualityIssue) {
    reasons.push("allocation_integrity_warning");
  }

  if (input.quotaM3 <= 0) {
    reasons.push("missing_or_zero_quota");
    return {
      utilizationPct: 0,
      trendDirection: "flat",
      trendDeltaPct: null,
      rawState: "needs_review",
      reasons,
    };
  }

  const utilizationPct = round2((input.consumptionM3 / input.quotaM3) * 100);

  let trendDirection: TrendDirection = "flat";
  let trendDeltaPct: number | null = null;

  if (input.baselineConsumptionM3 != null) {
    if (input.baselineConsumptionM3 === 0) {
      trendDeltaPct = input.consumptionM3 > 0 ? 100 : 0;
    } else {
      trendDeltaPct = round2(
        ((input.consumptionM3 - input.baselineConsumptionM3) /
          input.baselineConsumptionM3) *
          100,
      );
    }

    if (trendDeltaPct > 2) trendDirection = "increase";
    else if (trendDeltaPct < -2) trendDirection = "decrease";
  }

  let rawState: QuotaState = "ok";
  if (input.hasQualityIssue) rawState = "needs_review";
  else if (utilizationPct > 100) rawState = "exceeded";
  else if (utilizationPct >= env.QUOTA_CRITICAL_THRESHOLD_PCT)
    rawState = "critical";
  else if (utilizationPct >= env.QUOTA_WARNING_THRESHOLD_PCT)
    rawState = "warning";

  reasons.push(`utilization_${rawState}`);

  return {
    utilizationPct,
    trendDirection,
    trendDeltaPct,
    rawState,
    reasons,
  };
}

export function resolveFarmQuota(
  periodType: PeriodType,
  monthlyQuota: number,
  annualQuota: number,
): number {
  if (periodType === "monthly") return monthlyQuota;
  if (monthlyQuota > 0) return round2(monthlyQuota / 30);
  return round2(annualQuota / 365);
}

export function resolveDistrictQuota(
  periodType: PeriodType,
  safeYieldM3Yr: number,
): number {
  if (periodType === "monthly") return round2(safeYieldM3Yr / 12);
  return round2(safeYieldM3Yr / 365);
}
