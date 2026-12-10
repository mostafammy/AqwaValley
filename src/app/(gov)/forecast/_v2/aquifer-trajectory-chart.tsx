"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CHART_COLORS } from "./forecast-v2-helpers";
import { ForecastChartTooltip } from "./forecast-chart-tooltip";
import type { HorizonMonths, SimulatedForecastPoint } from "./types";

interface AquiferTrajectoryChartProps {
  series: readonly SimulatedForecastPoint[];
  primaryDistrictName: string;
  currentLevelM: number;
  criticalDepthM: number;
  horizonMonths: HorizonMonths;
  reductionPct: number;
  compareDistrictName?: string | null;
  isVisible: boolean;
}

export function AquiferTrajectoryChart({
  series,
  primaryDistrictName,
  currentLevelM,
  criticalDepthM,
  horizonMonths,
  reductionPct,
  compareDistrictName,
  isVisible,
}: AquiferTrajectoryChartProps) {
  const [showConfidenceBand, setShowConfidenceBand] = useState(true);
  const isConserving = reductionPct > 0;
  const isComparing = Boolean(compareDistrictName);
  const firstPoint = series[0];
  const lastPoint = series[series.length - 1];

  // When comparing two oases at different absolute depths, plot normalized drawdown (Δ m from today)
  // so both curves start at 0.0m and divergence is immediately visible.
  const depthValues = series.flatMap((p) => {
    if (isComparing) {
      const vals = [p.primaryDeltaM, p.simulatedDeltaM];
      if (p.compareDeltaM != null) vals.push(p.compareDeltaM);
      return vals;
    }

    const vals = [p.predictedLevel, p.simulatedLevel];
    if (showConfidenceBand) {
      vals.push(p.lowerBound, p.upperBound);
    }
    return vals;
  });

  const minDepth =
    depthValues.length > 0
      ? Math.min(...depthValues)
      : isComparing
        ? -2
        : currentLevelM - 2;
  const maxSeriesDepth =
    depthValues.length > 0
      ? Math.max(...depthValues)
      : isComparing
        ? 2
        : currentLevelM + 2;

  const showCriticalZone =
    !isComparing && criticalDepthM <= maxSeriesDepth + 4;
  const rawMax = showCriticalZone
    ? Math.max(maxSeriesDepth, criticalDepthM + 1.5)
    : maxSeriesDepth;
  const padding = Math.max(0.5, (rawMax - minDepth) * 0.14);

  const domainMin = Number((minDepth - padding).toFixed(1));
  const domainMax = Number((rawMax + padding).toFixed(1));

  const baselineNetDropM =
    firstPoint && lastPoint
      ? Number((lastPoint.predictedLevel - firstPoint.predictedLevel).toFixed(2))
      : 0;
  const simulatedNetDropM =
    firstPoint && lastPoint
      ? Number((lastPoint.simulatedLevel - firstPoint.simulatedLevel).toFixed(2))
      : 0;

  return (
    <div className="flex h-full w-full min-w-0 flex-col justify-between rounded-[18px] border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(10,22,40,0.05)] sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-[#0a1628] sm:text-base">
              {isComparing
                ? `مقارنة التغير التراكمي للمنسوب (${horizonMonths} شهر)`
                : `مسار منسوب الخزان الجوفي (${horizonMonths} شهر)`}
            </h2>
            {isComparing ? (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                تطبيع نسبي (Δ م عن اليوم)
              </span>
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
                انخفاض الأساس: {baselineNetDropM >= 0 ? "+" : ""}
                {baselineNetDropM.toFixed(2)} م
              </span>
            )}
            {isConserving && (
              <span className="rounded-full bg-[#e6f7f2] px-2.5 py-0.5 text-[11px] font-bold text-[#065f46] tabular-nums">
                بعد الترشيد: {simulatedNetDropM >= 0 ? "+" : ""}
                {simulatedNetDropM.toFixed(2)} م
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {isComparing
              ? "مقارنة سرعة الهبوط النسبية انطلاقاً من نقطة الصفر اليوم"
              : `نطاقات الثقة المتداخلة (80% / 95%) — الهبوط للأسفل يعني زيادة الاستنزاف · الحد الحرج: ${criticalDepthM.toFixed(1)} م`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="h-0.5 w-4 bg-[#1d6fa8]" />
            {primaryDistrictName}
          </span>
          {isConserving && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0d9e7e]">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#0d9e7e]" />
              بعد الترشيد (-{reductionPct}%)
            </span>
          )}
          {compareDistrictName && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#b45309]">
              <span className="h-0.5 w-4 border-t-2 border-dotted border-[#d97706]" />
              {compareDistrictName}
            </span>
          )}
          {!isComparing && (
            <button
              type="button"
              aria-pressed={showConfidenceBand}
              onClick={() => setShowConfidenceBand((prev) => !prev)}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#1d6fa8] focus-visible:outline-none ${
                showConfidenceBand
                  ? "border-[#1d6fa8]/30 bg-[#ebf4fb] text-[#135a8a]"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              {showConfidenceBand ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>نطاق الثقة 80/95%</span>
            </button>
          )}
        </div>
      </div>

      <div className="h-[300px] w-full sm:h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={isVisible ? [...series] : []}
            margin={{ top: 10, right: 8, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={CHART_COLORS.grid}
            />
            <XAxis
              dataKey="date"
              tickFormatter={(val: string | number) =>
                new Date(val).toLocaleDateString("ar-EG", {
                  month: "short",
                  year: "2-digit",
                })
              }
              tick={{ fontSize: 11, fill: CHART_COLORS.axisText }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={18}
            />
            <YAxis
              reversed
              allowDataOverflow
              domain={[domainMin, domainMax]}
              tick={{ fontSize: 11, fill: CHART_COLORS.axisText }}
              axisLine={false}
              tickLine={false}
              width={52}
              tickFormatter={(val: string | number) => {
                const n = Number(val);
                if (isComparing) {
                  return `${n > 0 ? "+" : ""}${n.toFixed(1)} م`;
                }
                return `${n.toFixed(1)} م`;
              }}
            />
            <Tooltip
              content={
                <ForecastChartTooltip
                  isConserving={isConserving}
                  primaryDistrictName={primaryDistrictName}
                  compareDistrictName={compareDistrictName}
                />
              }
            />

            {isComparing && (
              <ReferenceLine
                y={0}
                stroke="#94a3b8"
                strokeDasharray="3 3"
                label={{
                  value: "خط الأساس اليوم (0.0 م)",
                  position: "insideTopRight",
                  fill: "#64748b",
                  fontSize: 10,
                }}
              />
            )}

            {!isComparing && showConfidenceBand && (
              <>
                <Area
                  type="monotone"
                  dataKey="confidenceRange"
                  baseValue="dataMin"
                  stroke="none"
                  fill={CHART_COLORS.confidenceFill}
                  fillOpacity={0.09}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="confidence80Range"
                  baseValue="dataMin"
                  stroke="none"
                  fill={CHART_COLORS.confidenceFill}
                  fillOpacity={0.14}
                  isAnimationActive={false}
                />
              </>
            )}

            {showCriticalZone && (
              <>
                <ReferenceArea
                  y1={criticalDepthM}
                  y2={domainMax}
                  fill={CHART_COLORS.critical}
                  fillOpacity={0.06}
                />
                <ReferenceLine
                  y={criticalDepthM}
                  stroke={CHART_COLORS.critical}
                  strokeDasharray="4 4"
                  label={{
                    value: `الحد الحرج (${criticalDepthM.toFixed(0)} م)`,
                    position: "insideTopRight",
                    fill: CHART_COLORS.critical,
                    fontSize: 11,
                  }}
                />
              </>
            )}

            <Line
              type="monotone"
              dataKey={isComparing ? "primaryDeltaM" : "predictedLevel"}
              name={primaryDistrictName}
              stroke={CHART_COLORS.baseline}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
              isAnimationActive={isVisible}
            />

            {isConserving && (
              <Line
                type="monotone"
                dataKey={isComparing ? "simulatedDeltaM" : "simulatedLevel"}
                name="بعد الترشيد"
                stroke={CHART_COLORS.simulated}
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={false}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            )}

            {compareDistrictName && (
              <Line
                type="monotone"
                dataKey="compareDeltaM"
                name={compareDistrictName}
                stroke={CHART_COLORS.compare}
                strokeWidth={2.5}
                strokeDasharray="4 3"
                dot={false}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
