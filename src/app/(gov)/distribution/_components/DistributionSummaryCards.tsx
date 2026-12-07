"use client";

import { Card } from "~/app/_components/UI/Card";
import {
  getUtilizationTone,
  type DistributionSummary,
} from "./distribution-helpers";

interface DistributionSummaryCardsProps {
  summary: DistributionSummary;
}

export function DistributionSummaryCards({
  summary,
}: DistributionSummaryCardsProps) {
  const tone = getUtilizationTone(summary.avgUtilization);

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      <Card className="p-3 sm:p-4">
        <p className="mb-1 text-[11px] text-gray-500 sm:text-sm">إجمالي الحصة</p>
        <p className="text-lg font-bold text-gray-900 sm:text-2xl">
          {summary.totalQuota.toLocaleString("ar-EG")}
        </p>
        <p className="text-[10px] text-gray-400 sm:text-xs">متر مكعب / شهر</p>
      </Card>

      <Card className="p-3 sm:p-4">
        <p className="mb-1 text-[11px] text-gray-500 sm:text-sm">
          الاستهلاك المقدر
        </p>
        <p className="text-lg font-bold text-blue-600 sm:text-2xl">
          {summary.totalConsumption.toLocaleString("ar-EG")}
        </p>
        <p className="text-[10px] text-gray-400 sm:text-xs">متر مكعب / شهر</p>
      </Card>

      <Card className="p-3 sm:p-4">
        <p className="mb-1 text-[11px] text-gray-500 sm:text-sm">
          نسبة الاستغلال
        </p>
        <p className={`text-lg font-bold sm:text-2xl ${tone.textClass}`}>
          {summary.avgUtilization.toFixed(1)}%
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200 sm:h-2">
          <div
            className={`h-full rounded-full transition-all ${tone.barClass}`}
            style={{ width: `${Math.min(summary.avgUtilization, 100)}%` }}
          />
        </div>
      </Card>

      <Card className="p-3 sm:p-4">
        <p className="mb-1 text-[11px] text-gray-500 sm:text-sm">عدد الآبار</p>
        <p className="text-lg font-bold text-gray-900 sm:text-2xl">
          {summary.totalWells}
        </p>
        <p className="text-[10px] text-gray-400 sm:text-xs">
          في {summary.districtCount} مركز
        </p>
      </Card>
    </div>
  );
}
