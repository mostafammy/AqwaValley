"use client";

import {
  Activity,
  Droplets,
  Gauge,
  Layers,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { cn } from "~/lib/utils";
import { STATE_META } from "./distribution-v2-helpers";
import type { DistributionKpiSummaryV2 } from "./types";

interface DistributionKpiStripProps {
  summary: DistributionKpiSummaryV2;
  hasSimulation: boolean;
}

export function DistributionKpiStrip({
  summary,
  hasSimulation,
}: DistributionKpiStripProps) {
  const quotaDelta = summary.totalQuota - summary.baselineQuota;
  const utilTone =
    summary.avgUtilization >= 90
      ? STATE_META.critical
      : summary.avgUtilization >= 75
        ? STATE_META.warning
        : STATE_META.ok;

  const activePct =
    summary.totalWells > 0 ? (summary.activeWells / summary.totalWells) * 100 : 0;

  return (
    <section
      aria-label="ملخص مؤشرات توزيع المياه"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
    >
      {/* 1. Total Monthly Quota */}
      <div className="card-accent-blue flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-muted)]">
            إجمالي الحصة الشهرية
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-blue-light)] text-[var(--color-blue)]">
            <Layers size={16} aria-hidden="true" />
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums">
          <span className="text-xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-2xl">
            {summary.totalQuota.toLocaleString("ar-EG")}
          </span>
          <span className="text-xs font-medium text-[var(--color-muted)]">
            م³ / شهر
          </span>
        </div>

        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold">
          {hasSimulation && quotaDelta !== 0 ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 tabular-nums",
                quotaDelta > 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800",
              )}
            >
              {quotaDelta > 0 ? "+" : ""}
              {quotaDelta.toLocaleString("ar-EG")} م³ بالمحاكاة
            </span>
          ) : (
            <span className="text-[var(--color-muted)]">
              موزعة على {summary.districtCount} مراكز
            </span>
          )}
        </div>
      </div>

      {/* 2. Estimated Consumption */}
      <div className="card-accent-teal flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-muted)]">
            الاستهلاك المقدر
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-teal-light)] text-[var(--color-teal)]">
            <Droplets size={16} aria-hidden="true" />
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums">
          <span className="text-xl font-extrabold tracking-tight text-[var(--color-blue)] sm:text-2xl">
            {summary.totalConsumption.toLocaleString("ar-EG")}
          </span>
          <span className="text-xs font-medium text-[var(--color-muted)]">
            م³ / شهر
          </span>
        </div>

        <div className="mt-2 flex items-center gap-1 text-[11px] font-semibold tabular-nums">
          {summary.momDeltaPct > 0 ? (
            <span className="inline-flex items-center gap-1 text-amber-700">
              <TrendingUp size={13} aria-hidden="true" />+
              {summary.momDeltaPct}% عن المتوسط المرجعي
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <TrendingDown size={13} aria-hidden="true" />
              {summary.momDeltaPct}% عن المتوسط المرجعي
            </span>
          )}
        </div>
      </div>

      {/* 3. Utilization Rate + Threshold Gauge */}
      <div className="card-accent-warn flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-muted)]">
            نسبة الاستغلال الكلية
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
            <Gauge size={16} aria-hidden="true" />
          </span>
        </div>

        <div className="mt-2 flex items-baseline gap-2 tabular-nums">
          <span className={cn("text-xl font-extrabold sm:text-2xl", utilTone.textClass)}>
            {summary.avgUtilization.toFixed(1)}%
          </span>
          {hasSimulation &&
            Math.abs(summary.avgUtilization - summary.baselineUtilization) >= 0.1 && (
              <span className="text-[11px] font-semibold text-[var(--color-muted)]">
                (قبل: {summary.baselineUtilization.toFixed(1)}%)
              </span>
            )}
        </div>

        {/* Segmented threshold bar with 75% warning marker */}
        <div className="mt-3">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                utilTone.barClass,
              )}
              style={{ width: `${Math.min(summary.avgUtilization, 100)}%` }}
            />
            <span
              className="absolute top-0 bottom-0 w-0.5 bg-slate-700/60"
              style={{ right: "75%" }}
              title="حد التحذير 75%"
              aria-hidden="true"
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-medium text-[var(--color-muted)] tabular-nums">
            <span>0%</span>
            <span>حد الآمان 75%</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      {/* 4. Active Wells & District Status */}
      <div className="card-accent-navy flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-muted)]">
            جاهزية الآبار والمراكز
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[var(--color-navy)]">
            <Activity size={16} aria-hidden="true" />
          </span>
        </div>

        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-xl font-extrabold text-[var(--color-text)] sm:text-2xl">
            {summary.activeWells}
          </span>
          <span className="text-xs font-semibold text-[var(--color-muted)] sm:text-sm">
            / {summary.totalWells} بئر نشط ({activePct.toFixed(0)}%)
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tabular-nums">
          {summary.criticalCount > 0 && (
            <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700">
              {summary.criticalCount} حرج
            </span>
          )}
          {summary.warningCount > 0 && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">
              {summary.warningCount} تحذير
            </span>
          )}
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
            {summary.okCount} طبيعي
          </span>
        </div>
      </div>
    </section>
  );
}
