"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "~/lib/utils";
import type { DeterministicTrendPoint, TimeframeKey } from "./types";

interface ConsumptionTrajectoryChartProps {
  data: readonly DeterministicTrendPoint[];
  timeframe: TimeframeKey;
  onChangeTimeframe: (tf: TimeframeKey) => void;
  hasSimulation: boolean;
}

const TIMEFRAMES: Array<{ key: TimeframeKey; label: string }> = [
  { key: "3m", label: "3 أشهر" },
  { key: "6m", label: "6 أشهر" },
  { key: "12m", label: "سنة" },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: DeterministicTrendPoint;
  }>;
  hasSimulation: boolean;
}

function TrajectoryTooltip({
  active,
  payload,
  hasSimulation,
}: CustomTooltipProps) {
  if (!active || !payload?.[0]) return null;
  const pt = payload[0].payload;
  const isDeficit = pt.delta < 0;

  return (
    <div
      className="min-w-[190px] rounded-xl border border-slate-200/80 bg-white/95 p-3 text-xs shadow-lg backdrop-blur-md"
      dir="rtl"
    >
      <p className="mb-2 font-bold text-[var(--color-text)]">{pt.month}</p>
      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--color-muted)]">
            <span className="h-2 w-2 rounded-full bg-[#1D6FA8]" />
            الاستهلاك الفعلي
          </span>
          <span className="font-bold text-[var(--color-text)]">
            {pt.actual.toLocaleString("ar-EG")} م³
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--color-muted)]">
            <span className="h-2 w-2 rounded-full bg-[#0D9E7E]" />
            {hasSimulation ? "الحصة المحاكاة" : "الحصة المقررة"}
          </span>
          <span className="font-bold text-emerald-700">
            {pt.quota.toLocaleString("ar-EG")} م³
          </span>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5">
          <span className="text-[var(--color-muted)]">الرصيد</span>
          <span
            className={cn(
              "font-bold",
              isDeficit ? "text-red-600" : "text-emerald-700",
            )}
          >
            {isDeficit ? "عجز " : "فائض "}
            {Math.abs(pt.delta).toLocaleString("ar-EG")} م³
          </span>
        </div>
      </div>
    </div>
  );
}

export function ConsumptionTrajectoryChart({
  data,
  timeframe,
  onChangeTimeframe,
  hasSimulation,
}: ConsumptionTrajectoryChartProps) {
  const quotaVal = data[0]?.quota ?? 0;

  return (
    <div className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
            مسار الاستهلاك مقابل الحصة المائية
          </h2>
          <p className="text-xs text-[var(--color-muted)]">
            مقارنة الطلب الفعلي بالسقف الآمن للتوزيع الشهري
          </p>
        </div>

        <div
          role="group"
          aria-label="الفترة الزمنية"
          className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1"
        >
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.key}
              type="button"
              onClick={() => onChangeTimeframe(tf.key)}
              aria-pressed={timeframe === tf.key}
              className={cn(
                "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                timeframe === tf.key
                  ? "bg-white text-[var(--color-text)] shadow-xs"
                  : "text-[var(--color-muted)] hover:text-[var(--color-text)]",
              )}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={[...data]}
            margin={{ top: 10, right: 8, left: -8, bottom: 0 }}
          >
            <defs>
              <linearGradient id="v2ActualGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1D6FA8" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#1D6FA8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="v2QuotaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0D9E7E" stopOpacity={0.14} />
                <stop offset="95%" stopColor="#0D9E7E" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fontFamily: "Cairo", fill: "#475569" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fontFamily: "Cairo", fill: "#475569" }}
              axisLine={false}
              tickLine={false}
              width={52}
              tickFormatter={(val: number) => val.toLocaleString("ar-EG")}
            />
            <Tooltip content={<TrajectoryTooltip hasSimulation={hasSimulation} />} />
            <Legend
              wrapperStyle={{ fontFamily: "Cairo", fontSize: "12px", paddingTop: "8px" }}
            />
            {quotaVal > 0 && (
              <ReferenceLine
                y={quotaVal * 0.85}
                stroke="#D97706"
                strokeDasharray="4 4"
                strokeOpacity={0.65}
              />
            )}
            <Area
              type="monotone"
              dataKey="actual"
              name="الاستهلاك الفعلي"
              stroke="#1D6FA8"
              strokeWidth={2.5}
              fill="url(#v2ActualGrad)"
              dot={{ r: 3, fill: "#1D6FA8", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <Area
              type="monotone"
              dataKey="quota"
              name={hasSimulation ? "الحصة المحاكاة" : "الحصة المقررة"}
              stroke="#0D9E7E"
              strokeWidth={2}
              strokeDasharray="6 4"
              fill="url(#v2QuotaGrad)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
