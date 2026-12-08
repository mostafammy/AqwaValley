"use client";

import { Card } from "~/app/_components/UI/Card";
import type {
  SimulatedForecastPoint,
  SimulationMetrics,
} from "./types";

interface AquiferStrataVisualProps {
  districtName: string;
  currentLevelM: number;
  activePoint?: SimulatedForecastPoint;
  metrics: SimulationMetrics;
}

function toColumnPct(depthM: number, maxScaleM: number): number {
  if (maxScaleM <= 0) return 0;
  return Math.min(92, Math.max(8, (depthM / maxScaleM) * 100));
}

export function AquiferStrataVisual({
  districtName,
  currentLevelM,
  activePoint,
  metrics,
}: AquiferStrataVisualProps) {
  const baselineAtPlayhead =
    activePoint?.predictedLevel ?? metrics.horizonBaselineLevelM;
  const simulatedAtPlayhead =
    activePoint?.simulatedLevel ?? metrics.horizonSimulatedLevelM;
  const depthSavedAtPlayhead = Math.max(
    0,
    baselineAtPlayhead - simulatedAtPlayhead,
  );
  const monthLabel = activePoint
    ? `شهر ${activePoint.monthIndex}`
    : "نهاية الأفق";

  const maxScaleM = Math.max(metrics.criticalDepthM + 20, currentLevelM + 30);
  const baselinePct = toColumnPct(baselineAtPlayhead, maxScaleM);
  const simulatedPct = toColumnPct(simulatedAtPlayhead, maxScaleM);
  const criticalPct = toColumnPct(metrics.criticalDepthM, maxScaleM);
  const isConserving = metrics.reductionPct > 0;

  return (
    <Card className="flex min-w-0 flex-col justify-between p-4 sm:p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
            مقطع الخزان الجوفي
          </h2>
          <span className="rounded-full bg-[var(--color-blue-light)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-blue)] tabular-nums">
            {districtName} · {monthLabel}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-[var(--color-muted)]">
          مقارنة حية بين مسار الاستنزاف والترشيد عند الشهر المحدد
        </p>
      </div>

      {/* Architectural Strata Column */}
      <div className="my-4 flex items-stretch gap-4">
        <div
          role="img"
          aria-label={`مقطع عمق الخزان في ${monthLabel}: الأساس ${baselineAtPlayhead.toFixed(1)} متر، بعد الترشيد ${simulatedAtPlayhead.toFixed(1)} متر، الحد الحرج ${metrics.criticalDepthM.toFixed(1)} متر`}
          className="relative h-[230px] w-24 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-2)] bg-gradient-to-b from-[#f5efe2] via-[#e6dcc8] to-[#cfd8e3]"
        >
          {/* Surface Strata Line */}
          <div className="absolute inset-x-0 top-0 h-3 bg-[#c8a96a]/35" />

          {/* Saturated Aquifer Body below simulated level */}
          <div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-[#1d6fa8]/75 to-[#0a1628]/90 transition-all duration-200"
            style={{ top: `${simulatedPct}%` }}
          />

          {/* Glowing Preserved Water Band between Conserved and Baseline */}
          {isConserving && baselinePct > simulatedPct && (
            <div
              className="absolute inset-x-0 bg-[var(--color-teal)]/35 transition-all duration-200"
              style={{
                top: `${simulatedPct}%`,
                height: `${baselinePct - simulatedPct}%`,
              }}
            />
          )}

          {/* Critical Floor Marker */}
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-[var(--color-danger)]"
            style={{ top: `${criticalPct}%` }}
          />

          {/* Baseline Waterline Marker */}
          <div
            className="absolute inset-x-0 border-t-2 border-[var(--color-white)]/85 transition-all duration-200"
            style={{ top: `${baselinePct}%` }}
          />

          {/* Conserved Waterline Marker */}
          {isConserving && (
            <div
              className="absolute inset-x-0 border-t-2 border-[var(--color-teal)] transition-all duration-200"
              style={{ top: `${simulatedPct}%` }}
            />
          )}
        </div>

        {/* Depth Readout Legend */}
        <div className="flex flex-1 flex-col justify-between py-1 text-xs tabular-nums">
          <div className="rounded-[var(--radius-sm)] bg-[var(--color-bg)] px-2.5 py-2">
            <span className="block text-[11px] text-[var(--color-muted)]">
              المنسوب الحالي (الأساس)
            </span>
            <span className="font-bold text-[var(--color-text)]">
              {currentLevelM.toFixed(2)} م
            </span>
          </div>

          <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2">
            <span className="block text-[11px] text-[var(--color-muted)]">
              بدون ترشيد ({monthLabel})
            </span>
            <span className="font-bold text-[var(--color-blue)]">
              {baselineAtPlayhead.toFixed(2)} م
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
              بعد الترشيد ({monthLabel})
            </span>
            <span
              className={`font-bold ${
                isConserving
                  ? "text-[var(--color-teal)]"
                  : "text-[var(--color-text)]"
              }`}
            >
              {simulatedAtPlayhead.toFixed(2)} م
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

      <p className="rounded-[var(--radius-sm)] bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-muted)] tabular-nums">
        {isConserving
          ? `عمق مائي مُنقَذ عند ${monthLabel}: ${depthSavedAtPlayhead.toFixed(2)} متر.`
          : "اضغط تشغيل المحاكاة أو فعّل حزمة الترشيد لمقارنة المنسوب."}
      </p>
    </Card>
  );
}
