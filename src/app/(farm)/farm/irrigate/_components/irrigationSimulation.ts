import type { RouterOutputs } from "~/trpc/react";
import type { IrrigationPlan } from "~/server/services/irrigation/schemas";

export const SIMULATION_FRAME_MS = 50;
export const SIMULATION_TOTAL_DURATION_MS = 10 * 60 * 1000;
export const AUTO_SAVE_FRAME_INTERVAL = 5;
export const LITERS_PER_CUBIC_METER = 1000;
export const WELL_CONTROLS_STALE_TIME_MS = 30 * 1000;
export const LATEST_PLAN_STALE_TIME_MS = 5 * 60 * 1000;
export const COUNT_UP_DURATION_MS = 600;

export const ZONE_COLORS = ["#0ea5e9", "#14b8a6", "#f59e0b", "#64748b"] as const;

export type FarmWellControl =
  RouterOutputs["irrigation"]["getFarmWellFlowControls"][number];
export type ValveState = FarmWellControl["valveState"];

export function getZoneColor(idx: number): string {
  return ZONE_COLORS[idx % ZONE_COLORS.length] ?? ZONE_COLORS[0];
}

export function computeElapsedSeconds(frameCount: number): number {
  return frameCount * (SIMULATION_FRAME_MS / 1000);
}

export function formatElapsedClock(seconds: number): {
  minutes: string;
  secs: string;
} {
  return {
    minutes: Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0"),
    secs: Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0"),
  };
}

export function computeOverallProgress(
  litersPumped: number,
  totalLiters: number,
): number {
  return totalLiters > 0 ? (litersPumped / totalLiters) * 100 : 0;
}

export function computeZoneProgress(params: {
  recommendedLitres: number;
  litersPumped: number;
  totalLiters: number;
}): {
  inactive: boolean;
  zonePumped: number;
  zonePct: number;
  isDone: boolean;
} {
  const inactive = !params.recommendedLitres || params.recommendedLitres === 0;
  const overallFraction =
    params.totalLiters > 0 ? params.litersPumped / params.totalLiters : 0;
  const zonePumped = Math.min(
    params.recommendedLitres,
    Math.round(overallFraction * params.recommendedLitres),
  );
  const zonePct =
    params.recommendedLitres > 0
      ? (zonePumped / params.recommendedLitres) * 100
      : 0;
  const isDone = zonePct >= 100;

  return { inactive, zonePumped, zonePct, isDone };
}

export function parseIrrigationPlan(raw: unknown): IrrigationPlan | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const record = raw as Record<string, unknown>;
  if (typeof record.totalLitres !== "number") {
    return undefined;
  }
  if (record.zones !== undefined && !Array.isArray(record.zones)) {
    return undefined;
  }
  return raw as IrrigationPlan;
}

export const VALVE_STATE_BADGE_MAP: Record<
  ValveState,
  { label: string; variant: "warn" | "ok" }
> = {
  closed: { label: "مغلق", variant: "warn" },
  partially_open: { label: "تدفق جزئي", variant: "ok" },
  open: { label: "مفتوح", variant: "ok" },
  auto: { label: "تلقائي", variant: "ok" },
};

export const CONFIDENCE_LABEL_MAP: Record<
  "HIGH" | "MEDIUM" | "LOW",
  string
> = {
  HIGH: "ثقة عالية",
  MEDIUM: "ثقة متوسطة",
  LOW: "ثقة منخفضة",
};

export function getConfidenceLabel(level?: string): string {
  if (level === "HIGH") return CONFIDENCE_LABEL_MAP.HIGH;
  if (level === "MEDIUM") return CONFIDENCE_LABEL_MAP.MEDIUM;
  return CONFIDENCE_LABEL_MAP.LOW;
}

export function getIrrigationStatusMeta(running: boolean, done: boolean) {
  if (done) {
    return {
      titleText: "اكتمل الري",
      subtitleText: "تم ضخ المياه بنجاح",
      dotClass: "bg-emerald-500",
      badgeVariant: "ok" as const,
      badgeLabel: "مكتمل",
    };
  }
  if (running) {
    return {
      titleText: "الري جاري",
      subtitleText: "الأنابيب تعمل",
      dotClass: "animate-pulse bg-blue-500",
      badgeVariant: "warn" as const,
      badgeLabel: "تشغيل",
    };
  }
  return {
    titleText: "تشغيل الري",
    subtitleText: "جاهز للتشغيل",
    dotClass: "bg-slate-300",
    badgeVariant: "info" as const,
    badgeLabel: "جاهز",
  };
}
