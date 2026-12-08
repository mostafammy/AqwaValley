"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useIntersectionObserver } from "~/lib/hooks";
import { tapFeedback } from "~/lib/motion";
import { api, type RouterOutputs } from "~/trpc/react";
import ForecastLoading from "../loading";
import { getScenarioBarColor } from "./forecast-helpers";
import { ForecastScenariosTable } from "./ForecastScenariosTable";
import { ForecastSummaryCards } from "./ForecastSummaryCards";

interface District {
  id: string;
  name: string;
}

interface ForecastPageClientProps {
  districts: District[];
  initialForecast?: RouterOutputs["forecast"]["getDistrictForecast"];
}

export function ForecastPageClient({
  districts,
  initialForecast,
}: ForecastPageClientProps) {
  const { targetRef, isVisible } = useIntersectionObserver();
  const initialDistrictId = districts[0]?.id ?? "";
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    initialDistrictId,
  );

  const { data: forecast, isLoading } =
    api.forecast.getDistrictForecast.useQuery(
      { districtId: selectedDistrictId },
      {
        enabled: !!selectedDistrictId,
        initialData:
          selectedDistrictId === initialDistrictId ? initialForecast : undefined,
      },
    );

  const { summary, monthlyPredictions, scenarios } = forecast ?? {};

  return (
    <div
      ref={targetRef}
      className="min-w-0 w-full space-y-4 overflow-x-hidden md:space-y-6"
    >
      {isLoading ? (
        <ForecastLoading />
      ) : !forecast || !summary || !monthlyPredictions || !scenarios ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white px-4 py-16 text-center shadow-sm sm:py-20">
          <AlertCircle className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="mb-2 text-base font-bold text-gray-900 sm:text-lg">
            لا توجد بيانات توقعات
          </h3>
          <p className="mx-auto mb-6 max-w-xs text-sm leading-relaxed text-gray-500">
            لم يتم العثور على بيانات توقعات لهذا المركز حالياً. يرجى المحاولة
            مرة أخرى لاحقاً أو اختيار مركز آخر.
          </p>
          <motion.button
            whileTap={tapFeedback}
            onClick={() => window.location.reload()}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 active:bg-blue-800"
          >
            إعادة المحاولة
          </motion.button>
        </div>
      ) : (
        <>
          <ForecastSummaryCards summary={summary} />

          <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:p-4">
            <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
              <label
                htmlFor="district-select"
                className="shrink-0 text-xs font-medium text-gray-600 sm:text-sm"
              >
                المركز:
              </label>
              <select
                id="district-select"
                value={selectedDistrictId}
                onChange={(e) => setSelectedDistrictId(e.target.value)}
                className="w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none sm:w-auto sm:px-4"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4 md:p-5">
              <div className="mb-4 flex flex-col gap-1 text-right sm:mb-6 md:flex-row md:items-center md:justify-between">
                <h3 className="text-sm leading-snug font-semibold break-words">
                  توقعات منسوب الخزان الجوفي (24 شهر)
                </h3>
                <span className="text-xs font-normal text-gray-400">
                  العمق بالمتر
                </span>
              </div>
              <div className="h-[260px] w-full sm:h-[340px] md:h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={isVisible ? monthlyPredictions : []}
                    margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="colorLevel"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#3b82f6"
                          stopOpacity={0.1}
                        />
                        <stop
                          offset="95%"
                          stopColor="#3b82f6"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(val: string | number) =>
                        new Date(val).toLocaleDateString("ar-EG", {
                          month: "short",
                          year: "2-digit",
                        })
                      }
                      tick={{ fontSize: 10, fill: "#64748b" }}
                      axisLine={false}
                      interval="preserveStartEnd"
                      minTickGap={12}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      tick={{ fontSize: 10, fill: "#64748b" }}
                      axisLine={false}
                      tickFormatter={(val: string | number) =>
                        Number(val).toLocaleString("ar-EG")
                      }
                      width={36}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                      }}
                      labelFormatter={(label: unknown) => {
                        if (
                          typeof label === "string" ||
                          typeof label === "number"
                        ) {
                          return new Date(label).toLocaleDateString("ar-EG", {
                            month: "long",
                            year: "numeric",
                          });
                        }
                        return "";
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="predictedLevel"
                      name="المنسوب المتوقع"
                      stroke="#3b82f6"
                      fillOpacity={1}
                      fill="url(#colorLevel)"
                      strokeWidth={2}
                      isAnimationActive={isVisible}
                    />
                    <ReferenceLine
                      y={summary.currentLevelM}
                      label={{
                        value: "الحالي",
                        position: "right",
                        fill: "#94a3b8",
                        fontSize: 10,
                      }}
                      stroke="#94a3b8"
                      strokeDasharray="3 3"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4 md:p-5">
              <h3 className="mb-4 text-right text-sm leading-snug font-semibold sm:mb-6">
                تحليل سيناريوهات الاستهلاك المائي
              </h3>
              <div className="h-[260px] w-full sm:h-[340px] md:h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={isVisible ? scenarios : []}
                    margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: "#64748b" }}
                      axisLine={false}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      tick={{ fontSize: 10, fill: "#64748b" }}
                      axisLine={false}
                      tickFormatter={(val: string | number) =>
                        Number(val).toLocaleString("ar-EG")
                      }
                      width={36}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="predictedLevelAfter12m"
                      name="المنسوب المتوقع بعد سنة"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={isVisible}
                    >
                      {scenarios.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={getScenarioBarColor(entry.impactOnDepletionPct)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <ForecastScenariosTable scenarios={scenarios} />
        </>
      )}
    </div>
  );
}
