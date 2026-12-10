"use client";

import { Clock, Droplets, ShieldCheck, TrendingDown } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import {
  clampSustainabilityScore,
  formatYearsGainedBadge,
  getSustainabilityMeta,
  SUSTAINABILITY_THRESHOLDS,
} from "./forecast-v2-helpers";
import type { ForecastSummaryPayload, SimulationMetrics } from "./types";

interface ForecastKpiStripProps {
  summary: ForecastSummaryPayload;
  metrics: SimulationMetrics;
}

export function ForecastKpiStrip({ summary, metrics }: ForecastKpiStripProps) {
  const clampedScore = clampSustainabilityScore(summary.sustainabilityScore);
  const scoreMeta = getSustainabilityMeta(clampedScore);
  const isConserving = metrics.reductionPct > 0;
  const yearsGainedLabel = formatYearsGainedBadge(metrics);
  const yearsDisplay = !Number.isFinite(metrics.simulatedYearsUntilCritical)
    ? "∞"
    : metrics.simulatedYearsUntilCritical > 80
      ? "+80"
      : metrics.simulatedYearsUntilCritical.toFixed(1);

  return (
    <section
      aria-label="مؤشرات استدامة الخزان"
      className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4"
    >
      {/* 1. Sustainability Score */}
      <div className="card-accent-blue flex flex-col justify-between rounded-[18px] border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(10,22,40,0.04)] transition-transform duration-200 hover:-translate-y-0.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-600">حالة الاستدامة</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black tracking-tight text-[#0a1628] tabular-nums">
                {Math.round(clampedScore)}%
              </p>
              <Badge variant={scoreMeta.badgeVariant}>{scoreMeta.label}</Badge>
            </div>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ebf4fb] text-[#1d6fa8]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3">
          <div
            role="progressbar"
            aria-label="مؤشر حالة الاستدامة"
            aria-valuenow={Math.round(clampedScore)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative h-2 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${scoreMeta.barClass}`}
              style={{ width: `${clampedScore}%` }}
            />
            <span
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-0.5 bg-[#0a1628]/25"
              style={{ right: `${SUSTAINABILITY_THRESHOLDS.WARNING}%` }}
            />
            <span
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-0.5 bg-[#0a1628]/25"
              style={{ right: `${SUSTAINABILITY_THRESHOLDS.SAFE}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-400 tabular-nums">
            <span>حرج (&lt;40%)</span>
            <span>آمن (70%+)</span>
          </div>
        </div>
      </div>

      {/* 2. Annual Depletion Rate */}
      <div className="card-accent-danger flex flex-col justify-between rounded-[18px] border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(10,22,40,0.04)] transition-transform duration-200 hover:-translate-y-0.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-600">
              معدل الاستنزاف السنوي
            </p>
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="text-2xl font-black tracking-tight text-[#0a1628] tabular-nums">
                {metrics.effectiveDepletionRateM.toFixed(2)}
              </p>
              {isConserving && (
                <span className="text-xs font-semibold text-slate-400 line-through tabular-nums">
                  {summary.annualDepletionRateM.toFixed(2)}
                </span>
              )}
            </div>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <TrendingDown className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2 text-xs font-medium text-slate-500">
          متر / سنة{" "}
          {isConserving ? (
            <span className="font-bold text-[#0d9e7e]">
              (-{metrics.reductionPct}% ترشيد)
            </span>
          ) : (
            "بالمعدل الحالي"
          )}
        </p>
      </div>

      {/* 3. Years Until Critical */}
      <div className="card-accent-warn flex flex-col justify-between rounded-[18px] border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(10,22,40,0.04)] transition-transform duration-200 hover:-translate-y-0.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-600">السنوات المتبقية</p>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-2xl font-black tracking-tight text-[#0a1628] tabular-nums">
                {yearsDisplay}
              </p>
              {yearsGainedLabel && (
                <Badge variant="ok" className="tabular-nums">
                  {yearsGainedLabel}
                </Badge>
              )}
            </div>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2 text-xs font-medium text-slate-500 tabular-nums">
          حتى الوصول للحد الحرج ({metrics.criticalDepthM.toFixed(1)} م)
        </p>
      </div>

      {/* 4. Current Water Depth */}
      <div className="card-accent-teal flex flex-col justify-between rounded-[18px] border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(10,22,40,0.04)] transition-transform duration-200 hover:-translate-y-0.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-600">المنسوب الحالي</p>
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="text-2xl font-black tracking-tight text-[#0a1628] tabular-nums">
                {summary.currentLevelM.toFixed(2)}{" "}
                <span className="text-sm font-bold text-slate-500">م</span>
              </p>
              {metrics.depthSavedAtHorizonM > 0 && (
                <Badge variant="info" className="tabular-nums">
                  إنقاذ {metrics.depthSavedAtHorizonM.toFixed(2)} م
                </Badge>
              )}
            </div>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f2] text-[#0d9e7e]">
            <Droplets className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-2 text-xs font-medium text-slate-500">
          العمق تحت سطح الأرض في {summary.districtName}
        </p>
      </div>
    </section>
  );
}
