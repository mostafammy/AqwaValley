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
  primaryDistrictName?: string;
  compareDistrictName?: string | null;
}

export function ForecastChartTooltip({
  active,
  payload,
  label,
  isConserving,
  primaryDistrictName,
  compareDistrictName,
}: ForecastChartTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  const isComparing = Boolean(compareDistrictName && point.compareDeltaM != null);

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
      className="min-w-[225px] rounded-xl border border-slate-200 bg-white/95 p-3 text-right shadow-lg backdrop-blur-md"
    >
      <p className="mb-2 border-b border-slate-100 pb-1.5 text-xs font-bold text-[#0a1628]">
        {formattedDate}
      </p>

      <div className="space-y-1.5 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full bg-[#1d6fa8]" />
            {primaryDistrictName ?? "الاستهلاك الحالي"}
          </span>
          <span className="font-bold text-[#0a1628]">
            {isComparing
              ? `${point.primaryDeltaM >= 0 ? "+" : ""}${point.primaryDeltaM.toFixed(2)} م (${point.predictedLevel.toFixed(1)} م)`
              : `${point.predictedLevel.toFixed(2)} م`}
          </span>
        </div>

        {!isComparing && (
          <div className="flex items-center justify-between gap-4 text-[11px] text-slate-500">
            <span>نطاق الثقة (95%)</span>
            <span>
              {point.lowerBound.toFixed(1)} – {point.upperBound.toFixed(1)} م
            </span>
          </div>
        )}

        {isConserving && (
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5">
            <span className="flex items-center gap-1.5 font-medium text-[#0d9e7e]">
              <span className="h-2 w-2 rounded-full bg-[#0d9e7e]" />
              بعد الترشيد
            </span>
            <span className="font-bold text-[#0d9e7e]">
              {isComparing
                ? `${point.simulatedDeltaM >= 0 ? "+" : ""}${point.simulatedDeltaM.toFixed(2)} م`
                : `${point.simulatedLevel.toFixed(2)} م (-${point.depthSavedM.toFixed(2)})`}
            </span>
          </div>
        )}

        {isComparing && point.compareDeltaM != null && point.compareLevel != null && (
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5">
            <span className="flex items-center gap-1.5 font-medium text-amber-700">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {compareDistrictName}
            </span>
            <span className="font-bold text-amber-800">
              {point.compareDeltaM >= 0 ? "+" : ""}
              {point.compareDeltaM.toFixed(2)} م ({point.compareLevel.toFixed(1)} م)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
