"use client";

import type { SimulatedForecastPoint } from "./types";

interface TooltipPayloadEntry {
  payload?: SimulatedForecastPoint;
}

interface ForecastChartTooltipProps {
  active?: boolean;
  payload?: readonly TooltipPayloadEntry[];
  label?: string | number;
  isConserving: boolean;
}

export function ForecastChartTooltip({
  active,
  payload,
  label,
  isConserving,
}: ForecastChartTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  const formattedDate =
    typeof label === "string" || typeof label === "number"
      ? new Date(label).toLocaleDateString("ar-EG", {
          month: "long",
          year: "numeric",
        })
      : "";

  return (
    <div
      dir="rtl"
      className="min-w-[210px] rounded-[var(--radius-md)] border border-[var(--color-border-card)] bg-[var(--color-card)]/95 p-3 text-right shadow-[var(--shadow-card-lifted)] backdrop-blur-md"
    >
      <p className="mb-2 border-b border-[var(--color-border)] pb-1.5 text-xs font-bold text-[var(--color-text)]">
        {formattedDate}
      </p>

      <div className="space-y-1.5 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--color-muted)]">
            <span className="h-2 w-2 rounded-full bg-[var(--color-blue)]" />
            الاستهلاك الحالي
          </span>
          <span className="font-bold text-[var(--color-text)]">
            {point.predictedLevel.toFixed(2)} م
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 text-[11px] text-[var(--color-light-text)]">
          <span>نطاق الثقة (95%)</span>
          <span>
            {point.lowerBound.toFixed(1)} – {point.upperBound.toFixed(1)} م
          </span>
        </div>

        {isConserving && (
          <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-[var(--color-border)] pt-1.5">
            <span className="flex items-center gap-1.5 font-medium text-[var(--color-teal)]">
              <span className="h-2 w-2 rounded-full bg-[var(--color-teal)]" />
              بعد الترشيد
            </span>
            <span className="font-bold text-[var(--color-teal)]">
              {point.simulatedLevel.toFixed(2)} م (-{point.depthSavedM.toFixed(2)})
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
