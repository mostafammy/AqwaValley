"use client";

import { AlertCircle, Clock, ShieldCheck, TrendingDown } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { Card } from "~/app/_components/UI/Card";
import {
  clampSustainabilityScore,
  getSustainabilityBarColor,
  getTrendBadge,
  type ForecastSummary,
} from "./forecast-helpers";

interface ForecastSummaryCardsProps {
  summary: ForecastSummary;
}

export function ForecastSummaryCards({ summary }: ForecastSummaryCardsProps) {
  const clampedScore = clampSustainabilityScore(summary.sustainabilityScore);
  const trendBadge = getTrendBadge(summary.trend);

  return (
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      <Card className="min-w-0 border-l-4 border-l-blue-500 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-gray-500 sm:text-sm">
            حالة الاستدامة
          </p>
          <ShieldCheck className="h-4 w-4 shrink-0 text-blue-500" />
        </div>
        <p className="text-xl font-bold text-gray-900 sm:text-2xl">
          {Math.round(clampedScore)}%
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full ${getSustainabilityBarColor(summary.sustainabilityScore)}`}
            style={{ width: `${clampedScore}%` }}
          />
        </div>
      </Card>

      <Card className="min-w-0 border-l-4 border-l-red-500 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-gray-500 sm:text-sm">
            معدل الاستنزاف
          </p>
          <TrendingDown className="h-4 w-4 shrink-0 text-red-500" />
        </div>
        <p className="text-xl font-bold text-gray-900 sm:text-2xl">
          {summary.annualDepletionRateM.toFixed(2)}
        </p>
        <p className="mt-0.5 text-xs text-gray-400">متر / سنة</p>
      </Card>

      <Card className="min-w-0 border-l-4 border-l-amber-500 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-gray-500 sm:text-sm">
            السنوات المتبقية
          </p>
          <Clock className="h-4 w-4 shrink-0 text-amber-500" />
        </div>
        <p className="text-xl font-bold text-gray-900 sm:text-2xl">
          {summary.yearsUntilCritical}
        </p>
        <p className="mt-0.5 text-xs leading-tight text-gray-400">
          حتى الوصول للمستوى الحرج
        </p>
      </Card>

      <Card className="min-w-0 border-l-4 border-l-gray-800 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-gray-500 sm:text-sm">آخر تحديث</p>
          <AlertCircle className="h-4 w-4 shrink-0 text-gray-400" />
        </div>
        <p className="text-base font-bold text-gray-900 sm:text-lg">
          {new Date(summary.lastUpdated).toLocaleDateString("ar-EG")}
        </p>
        <div className="mt-1">
          <Badge variant={trendBadge.variant}>{trendBadge.label}</Badge>
        </div>
      </Card>
    </div>
  );
}
