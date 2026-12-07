import {
  CloudRain,
  FlaskConical,
  Gauge,
  ThermometerSun,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type {
  ConfidenceLevel,
  ForecastDay,
  LiveInputs,
  PlanView,
  QuotaState,
  WeatherInfo,
} from "./ai-plan.types";

export const DEFAULT_CONFIDENCE_PCT = 94;
export const DEFAULT_TARGET_MOISTURE_PCT = 65;
export const LITRES_PER_CUBIC_METER = 1000;
export const LATEST_PLAN_STALE_TIME_MS = 5 * 60 * 1000;
export const DEFAULT_MODEL_LABEL = "claude-sonnet";

export const ZONE_COLORS = ["#0ea5e9", "#14b8a6", "#f59e0b", "#64748b"] as const;

export const INPUT_METRIC_THRESHOLDS = {
  maxTempC: 32,
  maxEt0Mm: 8,
  minSoilMoisturePct: 50,
  minQuotaLitres: 10_000,
  quotaFallbackLitres: 99_999,
  moistureFallbackPct: 100,
} as const;

export function getZoneColor(idx: number): string {
  return ZONE_COLORS[idx % ZONE_COLORS.length] ?? ZONE_COLORS[0];
}

export function formatDate(d: Date | string): string {
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

export function resolveQuotaState(plan?: PlanView): QuotaState {
  return plan?.quotaWarning ? "warning" : "safe";
}

export function getSafeConfidence(confidence?: number): number {
  if (typeof confidence !== "number" || Number.isNaN(confidence)) {
    return DEFAULT_CONFIDENCE_PCT;
  }
  return Math.min(100, Math.max(0, Math.round(confidence)));
}

export function getZoneConfidence(level?: ConfidenceLevel): ConfidenceLevel {
  if (level === "LOW" || level === "MEDIUM" || level === "HIGH") return level;
  return "HIGH";
}

export function formatCubicMeters(litres: number): string {
  return (litres / LITRES_PER_CUBIC_METER).toFixed(1);
}

export interface InputMetricItem {
  id: string;
  icon: LucideIcon;
  label: string;
  caption: string;
  value: string | number;
  unit: string;
  warn: boolean;
  isGood: boolean;
  captionEmphasis: boolean;
}

export function buildInputMetrics(params: {
  plan?: PlanView;
  liveWeather?: WeatherInfo;
  liveForecast?: ForecastDay[];
  liveInputs?: LiveInputs;
}): InputMetricItem[] {
  const { plan, liveWeather, liveForecast, liveInputs } = params;

  const temp = liveWeather?.temp ?? plan?.temperatureC ?? "—";
  const et0 = liveForecast?.[0]?.et0 ?? plan?.et0 ?? "—";
  const rain = liveForecast?.[0]?.rain ?? plan?.rainfallForecastMm ?? 0;
  const hmd = liveInputs?.avgSoilMoisture ?? plan?.avgSoilMoisture ?? "—";
  const quota = liveInputs?.remainingQuotaLitres ?? plan?.remainingQuotaLitres;

  const rainIsPositive = Number(rain) > 0;

  return [
    {
      id: "temp",
      icon: ThermometerSun,
      label: "الحرارة",
      caption: "الحرارة",
      value: temp,
      unit: "°م",
      warn: Number(temp) > INPUT_METRIC_THRESHOLDS.maxTempC,
      isGood: false,
      captionEmphasis: false,
    },
    {
      id: "et0",
      icon: Wind,
      label: "ET₀",
      caption: "ET₀",
      value: et0,
      unit: "mm/يوم",
      warn: Number(et0) > INPUT_METRIC_THRESHOLDS.maxEt0Mm,
      isGood: false,
      captionEmphasis: false,
    },
    {
      id: "soil_moisture",
      icon: FlaskConical,
      label: "رطوبة التربة",
      caption: "رطوبة التربة",
      value: typeof hmd === "number" ? Math.round(hmd) : hmd,
      unit: "%",
      warn:
        Number(hmd ?? INPUT_METRIC_THRESHOLDS.moistureFallbackPct) <
        INPUT_METRIC_THRESHOLDS.minSoilMoisturePct,
      isGood: false,
      captionEmphasis: false,
    },
    {
      id: "rain",
      icon: CloudRain,
      label: "أمطار",
      caption: rainIsPositive ? "أمطار متوقعة اليوم" : "سماء صافية",
      value: rain,
      unit: "mm",
      warn: false,
      isGood: rainIsPositive,
      captionEmphasis: rainIsPositive,
    },
    {
      id: "quota",
      icon: Gauge,
      label: "الحصة المتبقية",
      caption: "الحصة المتبقية",
      value: quota ? formatCubicMeters(quota) : "—",
      unit: "م³",
      warn:
        (quota ?? INPUT_METRIC_THRESHOLDS.quotaFallbackLitres) <
        INPUT_METRIC_THRESHOLDS.minQuotaLitres,
      isGood: false,
      captionEmphasis: false,
    },
  ];
}
