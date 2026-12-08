"use client";

import { useState } from "react";
import { Eye, EyeOff, Pause, Play, RotateCcw } from "lucide-react";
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
  compareDistrictName?: string | null;
  activeIndex: number;
  isPlaying: boolean;
  prefersReducedMotion: boolean;
  onTogglePlay: () => void;
  onScrub: (index: number) => void;
  onResetPlayhead: () => void;
  isVisible: boolean;
}

export function AquiferTrajectoryChart({
  series,
  currentLevelM,
  criticalDepthM,
  horizonMonths,
  reductionPct,
  compareDistrictName,
  activeIndex,
  isPlaying,
  prefersReducedMotion,
  onTogglePlay,
  onScrub,
  onResetPlayhead,
  isVisible,
}: AquiferTrajectoryChartProps) {
  const [showConfidenceBand, setShowConfidenceBand] = useState(true);
  const isConserving = reductionPct > 0;
  const maxIndex = Math.max(0, series.length - 1);
  const activePoint = series[Math.min(activeIndex, maxIndex)];

  const minDepth = Math.min(
    currentLevelM - 4,
    ...series.map((p) =>
      p.compareLevel != null ? Math.min(p.lowerBound, p.compareLevel) : p.lowerBound,
    ),
  );
  const maxSeriesDepth = Math.max(
    currentLevelM + 4,
    ...series.map((p) =>
      p.compareLevel != null ? Math.max(p.upperBound, p.compareLevel) : p.upperBound,
    ),
  );
  const showCriticalZone = criticalDepthM <= maxSeriesDepth + 12;
  const domainMax = Math.ceil(
    (showCriticalZone
      ? Math.max(maxSeriesDepth, criticalDepthM + 4)
      : maxSeriesDepth) + 1,
  );
  const domainMin = Math.floor(minDepth - 1);

  const formattedPlayheadDate = activePoint
    ? new Date(activePoint.date).toLocaleDateString("ar-EG", {
        month: "short",
        year: "numeric",
      })
    : "";

  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
            مسار منسوب الخزان الجوفي ({horizonMonths} شهر)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            نطاقات الثقة المتداخلة (80% / 95%) — الهبوط للأسفل يعني زيادة الاستنزاف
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
          {compareDistrictName && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-warn)]">
              <span className="h-0.5 w-4 border-t-2 border-dotted border-[var(--color-warn)]" />
              {compareDistrictName}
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
            <span>نطاق الثقة 80/95%</span>
          </button>
        </div>
      </div>

      {/* Time-Machine Playback Bar */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/70 px-3 py-2">
        <button
          type="button"
          disabled={prefersReducedMotion}
          onClick={onTogglePlay}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--color-blue)] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-btn-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isPlaying ? "إيقاف" : "تشغيل المحاكاة"}</span>
        </button>

        <input
          type="range"
          aria-label="الخط الزمني للمحاكاة"
          min={0}
          max={maxIndex}
          step={1}
          value={activeIndex}
          onChange={(e) => onScrub(Number(e.target.value))}
          className="h-1.5 min-w-[120px] flex-1 cursor-pointer accent-[var(--color-blue)]"
        />

        <span className="rounded-full bg-[var(--color-card)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-text)] tabular-nums shadow-2xs">
          شهر {activeIndex} · {formattedPlayheadDate}
        </span>

        {activeIndex < maxIndex && (
          <button
            type="button"
            onClick={onResetPlayhead}
            aria-label="العودة لنهاية الأفق"
            className="cursor-pointer rounded-full p-1 text-[var(--color-muted)] hover:bg-[var(--color-card)] hover:text-[var(--color-text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="h-[270px] w-full sm:h-[320px]">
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
              <>
                <Area
                  type="monotone"
                  dataKey="confidenceRange"
                  stroke="none"
                  fill={CHART_COLORS.confidenceFill}
                  fillOpacity={0.09}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="confidence80Range"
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

            {activePoint && (
              <ReferenceLine
                x={activePoint.date}
                stroke={CHART_COLORS.baseline}
                strokeOpacity={0.45}
                strokeWidth={2}
              />
            )}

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

            {compareDistrictName && (
              <Line
                type="monotone"
                dataKey="compareLevel"
                name={compareDistrictName}
                stroke={CHART_COLORS.compare}
                strokeWidth={2}
                strokeDasharray="3 3"
                dot={false}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
