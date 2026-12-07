import { aquiferForecastRun } from "~/server/db/schema";
import type { PersistedRiskFlag } from "~/server/services/forecast/repositories/RiskFlagRepository";

export interface ConfidenceInterval {
  lower: number;
  upper: number;
}

export const FORECAST_RUN_COLUMNS = {
  runKey: aquiferForecastRun.runKey,
  triggerType: aquiferForecastRun.triggerType,
  scopeType: aquiferForecastRun.scopeType,
  scopeIds: aquiferForecastRun.scopeIds,
  startedAt: aquiferForecastRun.startedAt,
  status: aquiferForecastRun.status,
  completedAt: aquiferForecastRun.completedAt,
  durationMs: aquiferForecastRun.durationMs,
  errorSummary: aquiferForecastRun.errorSummary,
} as const;

export function toNullableDecimal(
  value: number | null | undefined,
): string | null {
  return value == null ? null : value.toString();
}

export function fromNullableNumeric(
  value: string | null | undefined,
): number | null {
  return value == null ? null : Number(value);
}

export function serializeConfidenceInterval(
  interval: ConfidenceInterval | null | undefined,
): ConfidenceInterval | null {
  return interval == null
    ? null
    : { lower: interval.lower, upper: interval.upper };
}

function isIntervalRecord(
  value: unknown,
): value is { lower: unknown; upper: unknown } {
  return (
    value !== null &&
    typeof value === "object" &&
    "lower" in value &&
    "upper" in value
  );
}

export function parseConfidenceInterval(
  value: unknown,
): ConfidenceInterval | null {
  if (!isIntervalRecord(value)) return null;
  return {
    lower: Number(value.lower),
    upper: Number(value.upper),
  };
}

export function parseReasonCodes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function parseRiskFlagType(
  value: string,
): PersistedRiskFlag["flagType"] {
  return value as PersistedRiskFlag["flagType"];
}
