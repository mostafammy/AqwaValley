"use client";

import { Clock, Droplets, ShieldCheck, TrendingDown } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { Card } from "~/app/_components/UI/Card";
import {
  clampSustainabilityScore,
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

  return (
    <section
      aria-label="مؤشرات استدامة الخزان"
      className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 sm:gap-4 lg:grid-cols-4"
    >
      {/* 1. Sustainability Score + Threshold Markers */}
      <Card accent="blue" lift className="min-w-0 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium text-[var(--color-muted)] sm:text-sm">
            حالة الاستدامة
          </p>
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[var(--color-blue)]"
            aria-hidden="true"
          />
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-2xl font-bold text-[var(--color-text)] tabular-nums">
            {Math.round(clampedScore)}%
          </p>
          <Badge variant={scoreMeta.badgeVariant}>{scoreMeta.label}</Badge>
        </div>
        <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-[var(--color-bg-2)]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${scoreMeta.barClass}`}
            style={{ width: `${clampedScore}%` }}
          />
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 w-0.5 bg-[var(--color-navy)]/30"
            style={{ right: `${SUSTAINABILITY_THRESHOLDS.WARNING}%` }}
          />
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 w-0.5 bg-[var(--color-navy)]/30"
            style={{ right: `${SUSTAINABILITY_THRESHOLDS.SAFE}%` }}
          />
        </div>
      </Card>

      {/* 2. Annual Depletion Rate */}
      <Card accent="danger" lift className="min-w-0 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium text-[var(--color-muted)] sm:text-sm">
            معدل الاستنزاف السنوي
          </p>
          <TrendingDown
            className="h-4 w-4 shrink-0 text-[var(--color-danger)]"
            aria-hidden="true"
          />
        </div>
        <div className="flex flex-wrap items-baseline gap-2">
          <p className="text-2xl font-bold text-[var(--color-text)] tabular-nums">
            {metrics.effectiveDepletionRateM.toFixed(2)}
          </p>
          {isConserving && (
            <span className="text-xs text-[var(--color-light-text)] line-through tabular-nums">
              {summary.annualDepletionRateM.toFixed(2)}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          متر / سنة {isConserving ? `(-${metrics.reductionPct}% ترشيد)` : ""}
        </p>
      </Card>

      {/* 3. Years Until Critical + Live Years Gained */}
      <Card accent="warn" lift className="min-w-0 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium text-[var(--color-muted)] sm:text-sm">
            السنوات المتبقية
          </p>
          <Clock
            className="h-4 w-4 shrink-0 text-[var(--color-warn)]"
            aria-hidden="true"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-2xl font-bold text-[var(--color-text)] tabular-nums">
            {Number.isFinite(metrics.simulatedYearsUntilCritical)
              ? metrics.simulatedYearsUntilCritical.toFixed(1)
              : "∞"}
          </p>
          {metrics.yearsGained > 0 && (
            <Badge variant="ok" className="tabular-nums">
              +{metrics.yearsGained.toFixed(1)} سنة إضافية
            </Badge>
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          حتى الوصول للحد الحرج ({metrics.criticalDepthM.toFixed(1)} م)
        </p>
      </Card>

      {/* 4. Current Water Depth + Depth Saved */}
      <Card accent="teal" lift className="min-w-0 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium text-[var(--color-muted)] sm:text-sm">
            المنسوب الحالي
          </p>
          <Droplets
            className="h-4 w-4 shrink-0 text-[var(--color-teal)]"
            aria-hidden="true"
          />
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-2xl font-bold text-[var(--color-text)] tabular-nums">
            {summary.currentLevelM.toFixed(2)}{" "}
            <span className="text-sm font-semibold text-[var(--color-muted)]">
              م
            </span>
          </p>
          {metrics.depthSavedAtHorizonM > 0 && (
            <Badge variant="info" className="tabular-nums">
              إنقاذ {metrics.depthSavedAtHorizonM.toFixed(2)} م
            </Badge>
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          العمق تحت سطح الأرض في {summary.districtName}
        </p>
      </Card>
    </section>
  );
}
