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

import { Card } from "~/app/_components/UI/Card";
import { CHART_COLORS } from "./forecast-v2-helpers";
import { ForecastChartTooltip } from "./forecast-chart-tooltip";
import type { HorizonMonths, SimulatedForecastPoint } from "./types";

interface AquiferTrajectoryChartProps {
  series: readonly SimulatedForecastPoint[];
  currentLevelM: number;
  criticalDepthM: number;
  horizonMonths: HorizonMonths;
  reductionPct: number;
  isVisible: boolean;
}

export function AquiferTrajectoryChart({
  series,
  currentLevelM,
  criticalDepthM,
  horizonMonths,
  reductionPct,
  isVisible,
}: AquiferTrajectoryChartProps) {
  const [showConfidenceBand, setShowConfidenceBand] = useState(true);
  const isConserving = reductionPct > 0;

  const minDepth = Math.min(
    currentLevelM - 4,
    ...series.map((p) => p.lowerBound),
  );
  const maxSeriesDepth = Math.max(
    currentLevelM + 4,
    ...series.map((p) => p.upperBound),
  );
  const showCriticalZone = criticalDepthM <= maxSeriesDepth + 12;
  const domainMax = Math.ceil(
    (showCriticalZone
      ? Math.max(maxSeriesDepth, criticalDepthM + 4)
      : maxSeriesDepth) + 1,
  );
  const domainMin = Math.floor(minDepth - 1);

  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
            مسار منسوب الخزان الجوفي ({horizonMonths} شهر)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            العمق بالمتر تحت سطح الأرض (الهبوط للأسفل يعني زيادة الاستنزاف)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--color-muted)]">
            <span className="h-0.5 w-4 bg-[var(--color-blue)]" />
            الاستهلاك الحالي
          </span>
          {isConserving && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-teal)]">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[var(--color-teal)]" />
              بعد الترشيد (-{reductionPct}%)
            </span>
          )}
          <button
            type="button"
            aria-pressed={showConfidenceBand}
            onClick={() => setShowConfidenceBand((prev) => !prev)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              showConfidenceBand
                ? "border-[var(--color-blue)]/30 bg-[var(--color-blue-light)] text-[var(--color-blue)]"
                : "border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-muted)]"
            }`}
          >
            {showConfidenceBand ? (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>نطاق الثقة 95%</span>
          </button>
        </div>
      </div>

      <div className="h-[280px] w-full sm:h-[340px]">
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
              domain={[domainMin, domainMax]}
              tick={{ fontSize: 11, fill: CHART_COLORS.axisText }}
              axisLine={false}
              tickLine={false}
              width={44}
              tickFormatter={(val: string | number) =>
                `${Number(val).toFixed(0)} م`
              }
            />
            <Tooltip
              content={<ForecastChartTooltip isConserving={isConserving} />}
            />

            {showConfidenceBand && (
              <Area
                type="monotone"
                dataKey="confidenceRange"
                stroke="none"
                fill={CHART_COLORS.confidenceFill}
                fillOpacity={0.14}
                isAnimationActive={false}
              />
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

            <ReferenceLine
              y={currentLevelM}
              stroke="#94a3b8"
              strokeDasharray="3 3"
              label={{
                value: "الحالي",
                position: "insideBottomRight",
                fill: "#64748b",
                fontSize: 10,
              }}
            />

            <Line
              type="monotone"
              dataKey="predictedLevel"
              name="الاستهلاك الحالي"
              stroke={CHART_COLORS.baseline}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={isVisible}
            />

            {isConserving && (
              <Line
                type="monotone"
                dataKey="simulatedLevel"
                name="بعد الترشيد"
                stroke={CHART_COLORS.simulated}
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
