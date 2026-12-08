"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useIntersectionObserver } from "~/lib/hooks";

const ConsumerTypeChart = dynamic(
  () => import("./ConsumerTypeChart").then((m) => m.ConsumerTypeChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-64 w-full rounded-xl" />,
  },
);
import {
  buildDistributionViewModel,
  PIE_COLORS,
  type DistrictStats,
  type DistributionSummary,
  type TrendPoint,
} from "./distribution-helpers";
import { DistributionDistrictDetails } from "./DistributionDistrictDetails";
import { DistributionSummaryCards } from "./DistributionSummaryCards";

interface DistributionPageClientProps {
  districts: DistrictStats[];
  trendData: TrendPoint[];
  summary: DistributionSummary;
}

const CHART_TOOLTIP_STYLE = {
  fontFamily: "Cairo",
  borderRadius: "8px",
  border: "1px solid #e5e7eb",
  fontSize: "12px",
};

export function DistributionPageClient({
  districts,
  trendData,
  summary: _summary,
}: DistributionPageClientProps) {
  const { targetRef: trendRef, isVisible: trendVisible } =
    useIntersectionObserver();
  const { targetRef: barRef, isVisible: barVisible } =
    useIntersectionObserver();
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");

  const { filteredDistricts, pieData, summary, barData } = useMemo(
    () => buildDistributionViewModel(districts, selectedDistrict),
    [districts, selectedDistrict],
  );

  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <DistributionSummaryCards summary={summary} />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:gap-3 sm:p-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
          <label
            htmlFor="district-select"
            className="text-xs font-medium text-gray-600 sm:text-sm"
          >
            المركز:
          </label>
          <select
            id="district-select"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none sm:flex-none sm:px-3 sm:py-2 sm:text-sm"
          >
            <option value="all">الكل</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        ref={trendRef}
        className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2"
      >
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-5">
          <h3 className="mb-3 text-right text-xs font-semibold sm:mb-4 sm:text-sm">
            اتجاه الاستهلاك
          </h3>
          <ResponsiveContainer width="100%" height={220} minHeight={220}>
            <AreaChart
              data={trendVisible ? trendData : []}
              margin={{ top: 5, right: 5, left: -10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1D6FA8" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#1D6FA8" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorQuota" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0D9E7E" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#0D9E7E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 10, fontFamily: "Cairo" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={20}
              />
              <YAxis
                tick={{ fontSize: 9, fontFamily: "Cairo" }}
                axisLine={false}
                tickLine={false}
                width={45}
                tickFormatter={(val: number) => val.toLocaleString("ar-EG")}
              />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontFamily: "Cairo", fontSize: "11px" }} />
              <Area
                type="monotone"
                dataKey="actual"
                name="الفعلي"
                stroke="#1D6FA8"
                strokeWidth={2}
                fill="url(#colorActual)"
                dot={{ r: 3, fill: "#1D6FA8" }}
                isAnimationActive={trendVisible}
              />
              <Area
                type="monotone"
                dataKey="quota"
                name="الحصة"
                stroke="#0D9E7E"
                strokeWidth={2}
                strokeDasharray="5 5"
                fill="url(#colorQuota)"
                dot={false}
                isAnimationActive={trendVisible}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-5">
          <h3 className="mb-3 text-right text-xs font-semibold sm:mb-4 sm:text-sm">
            توزيع الحصص على المراكز
          </h3>
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <div className="h-[200px] w-full sm:h-[240px] sm:w-1/2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={trendVisible ? pieData : []}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    isAnimationActive={trendVisible}
                  >
                    {pieData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full space-y-1.5 sm:w-1/2">
              {pieData.map((entry, index) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-2.5 py-1.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <div
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[index % PIE_COLORS.length],
                      }}
                    />
                    <span className="truncate text-xs text-gray-700 sm:text-sm">
                      {entry.name}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-gray-800 tabular-nums sm:text-sm">
                    {entry.value.toLocaleString("ar-EG")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
        <ConsumerTypeChart />
        <div
          ref={barRef}
          className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-5"
        >
          <h3 className="mb-3 text-right text-xs font-semibold sm:mb-4 sm:text-sm">
            الاستهلاك مقابل الحصة المتبقية
          </h3>
          <ResponsiveContainer width="100%" height={240} minHeight={240}>
            <BarChart
              data={barVisible ? barData : []}
              barCategoryGap="20%"
              margin={{ top: 5, right: 5, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#f0f0f0"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fontFamily: "Cairo" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={20}
              />
              <YAxis
                tick={{ fontSize: 9, fontFamily: "Cairo" }}
                axisLine={false}
                tickLine={false}
                width={45}
                tickFormatter={(val: number) => val.toLocaleString("ar-EG")}
              />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                cursor={{ fill: "rgba(0,0,0,0.04)" }}
              />
              <Legend wrapperStyle={{ fontFamily: "Cairo", fontSize: "11px" }} />
              <Bar
                dataKey="الاستهلاك (م³)"
                fill="#1D6FA8"
                name="الاستهلاك"
                radius={[4, 4, 0, 0]}
                isAnimationActive={barVisible}
              />
              <Bar
                dataKey="المتبقي (م³)"
                fill="#0D9E7E"
                name="المتبقي"
                radius={[4, 4, 0, 0]}
                isAnimationActive={barVisible}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DistributionDistrictDetails districts={filteredDistricts} />
    </div>
  );
}
