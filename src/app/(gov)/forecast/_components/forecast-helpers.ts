export type ForecastTrend = "stable" | "declining" | "critical" | (string & {});

export interface ForecastSummary {
  sustainabilityScore: number;
  annualDepletionRateM: number;
  yearsUntilCritical: number;
  lastUpdated: Date | string;
  trend: ForecastTrend;
  currentLevelM: number;
}

export interface ForecastScenario {
  id: string;
  name: string;
  description: string;
  impactOnDepletionPct: number;
  predictedLevelAfter12m: number;
}

export function clampSustainabilityScore(score: number): number {
  return Math.min(100, Math.max(0, score));
}

export function getSustainabilityBarColor(score: number): string {
  if (score > 70) return "bg-green-500";
  if (score > 40) return "bg-yellow-500";
  return "bg-red-500";
}

export function getTrendBadge(trend: ForecastTrend): {
  variant: "ok" | "warn" | "danger";
  label: string;
} {
  if (trend === "stable") return { variant: "ok", label: "مستقر" };
  if (trend === "declining") return { variant: "warn", label: "متناقص" };
  return { variant: "danger", label: "حرج" };
}

export function getScenarioBarColor(impactOnDepletionPct: number): string {
  if (impactOnDepletionPct < 0) return "#10b981";
  if (impactOnDepletionPct === 0) return "#3b82f6";
  return "#ef4444";
}

export function getScenarioBadgeVariant(
  impactOnDepletionPct: number,
): "ok" | "gray" | "danger" {
  if (impactOnDepletionPct < 0) return "ok";
  if (impactOnDepletionPct === 0) return "gray";
  return "danger";
}
