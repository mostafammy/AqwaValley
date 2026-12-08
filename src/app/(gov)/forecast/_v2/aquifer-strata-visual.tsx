"use client";

import { Card } from "~/app/_components/UI/Card";
import type { HorizonMonths, SimulationMetrics } from "./types";

interface AquiferStrataVisualProps {
  districtName: string;
  currentLevelM: number;
  horizonMonths: HorizonMonths;
  metrics: SimulationMetrics;
}

function toColumnPct(depthM: number, maxScaleM: number): number {
  if (maxScaleM <= 0) return 0;
  return Math.min(92, Math.max(8, (depthM / maxScaleM) * 100));
}

export function AquiferStrataVisual({
  districtName,
  currentLevelM,
  horizonMonths,
  metrics,
}: AquiferStrataVisualProps) {
  const maxScaleM = Math.max(metrics.criticalDepthM + 20, currentLevelM + 30);
  const currentPct = toColumnPct(currentLevelM, maxScaleM);
  const simulatedPct = toColumnPct(metrics.horizonSimulatedLevelM, maxScaleM);
  const criticalPct = toColumnPct(metrics.criticalDepthM, maxScaleM);
  const isConserving = metrics.reductionPct > 0;

  return (
    <Card className="flex min-w-0 flex-col justify-between p-4 sm:p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
            مقطع الخزان الجوفي
          </h2>
          <span className="rounded-full bg-[var(--color-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-muted)]">
            {districtName}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-[var(--color-muted)]">
          مقارنة العمق المتوقع بعد {horizonMonths} شهر مع الحد الحرج
        </p>
      </div>

      {/* Architectural Strata Column */}
      <div className="my-4 flex items-stretch gap-4">
        <div
          role="img"
          aria-label={`مقطع عمق الخزان: المنسوب الحالي ${currentLevelM.toFixed(1)} متر، المتوقع ${metrics.horizonSimulatedLevelM.toFixed(1)} متر، الحد الحرج ${metrics.criticalDepthM.toFixed(1)} متر`}
          className="relative h-[220px] w-24 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-2)] bg-gradient-to-b from-[#f5efe2] via-[#e6dcc8] to-[#cfd8e3]"
        >
          {/* Surface Strata Line */}
          <div className="absolute inset-x-0 top-0 h-3 bg-[#c8a96a]/35" />

          {/* Saturated Aquifer Body below simulated level */}
          <div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-[#1d6fa8]/75 to-[#0a1628]/90 transition-all duration-300"
            style={{ top: `${simulatedPct}%` }}
          />

          {/* Critical Floor Marker */}
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-[var(--color-danger)]"
            style={{ top: `${criticalPct}%` }}
          />

          {/* Current Level Marker */}
          <div
            className="absolute inset-x-0 border-t-2 border-[var(--color-white)]/90"
            style={{ top: `${currentPct}%` }}
          />

          {/* Simulated Horizon Level Marker */}
          <div
            className={`absolute inset-x-0 border-t-2 transition-all duration-300 ${
              isConserving
                ? "border-[var(--color-teal)]"
                : "border-[var(--color-blue-2)]"
            }`}
            style={{ top: `${simulatedPct}%` }}
          />
        </div>

        {/* Depth Readout Legend */}
        <div className="flex flex-1 flex-col justify-between py-1 text-xs tabular-nums">
          <div className="rounded-[var(--radius-sm)] bg-[var(--color-bg)] px-2.5 py-2">
            <span className="block text-[11px] text-[var(--color-muted)]">
              سطح الأرض
            </span>
            <span className="font-bold text-[var(--color-text)]">0.0 م</span>
          </div>

          <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2">
            <span className="block text-[11px] text-[var(--color-muted)]">
              المنسوب الحالي
            </span>
            <span className="font-bold text-[var(--color-blue)]">
              {currentLevelM.toFixed(2)} م
            </span>
          </div>

          <div
            className={`rounded-[var(--radius-sm)] border px-2.5 py-2 transition-colors ${
              isConserving
                ? "border-[var(--color-teal)]/40 bg-[var(--color-teal-light)]"
                : "border-[var(--color-border)] bg-[var(--color-card)]"
            }`}
          >
            <span className="block text-[11px] text-[var(--color-muted)]">
              المتوقع ({horizonMonths} شهر)
            </span>
            <span
              className={`font-bold ${
                isConserving
                  ? "text-[var(--color-teal)]"
                  : "text-[var(--color-text)]"
              }`}
            >
              {metrics.horizonSimulatedLevelM.toFixed(2)} م
            </span>
          </div>

          <div className="rounded-[var(--radius-sm)] border border-[var(--color-danger)]/20 bg-[var(--color-danger-bg)]/60 px-2.5 py-2">
            <span className="block text-[11px] text-[var(--color-danger-text)]">
              الحد الحرج
            </span>
            <span className="font-bold text-[var(--color-danger-text)]">
              {metrics.criticalDepthM.toFixed(1)} م
            </span>
          </div>
        </div>
      </div>

      {/* Footer insight */}
      <p className="rounded-[var(--radius-sm)] bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-muted)] tabular-nums">
        {isConserving
          ? `الترشيد بنسبة ${metrics.reductionPct}% يحافظ على ${metrics.depthSavedAtHorizonM.toFixed(2)} م من منسوب الخزان.`
          : "حرّك شريط الترشيد بالأسفل لمحاكاة أثر سياسات الري الذكي."}
      </p>
    </Card>
  );
}
