"use client";

import { GitCompareArrows, X } from "lucide-react";

import type { HorizonMonths, OasisComparisonMetrics } from "./types";

interface OasisComparisonPanelProps {
  comparison: OasisComparisonMetrics;
  horizonMonths: HorizonMonths;
  onClearComparison: () => void;
}

export function OasisComparisonPanel({
  comparison,
  horizonMonths,
  onClearComparison,
}: OasisComparisonPanelProps) {
  return (
    <section
      aria-label="لوحة المقارنة المباشرة بين مركزين"
      className="w-full rounded-[18px] border border-[#d97706]/30 bg-[#fbf5e8]/45 p-4 shadow-[0_1px_3px_rgba(10,22,40,0.05)] sm:p-5"
    >
      {/* Header + Executive Insight */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#0a1628] sm:text-base">
              مقارنة مباشرة: {comparison.primaryName} مقابل{" "}
              {comparison.compareName}
            </h2>
            <p className="text-xs font-medium text-slate-600">
              {comparison.fasterDepletingName
                ? `مركز ${comparison.fasterDepletingName} يستنزف بمعدل أسرع بنسبة ${comparison.depletionGapPct}% سنوياً`
                : "المركزان يسجلان معدل استنزاف سنوي متقارب"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearComparison}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>إنهاء المقارنة</span>
        </button>
      </div>

      {/* 4 Head-to-Head Metric Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Annual Depletion Rate */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs tabular-nums">
          <span className="block text-[11px] font-bold text-slate-500">
            معدل الاستنزاف السنوي
          </span>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#1d6fa8]">
                {comparison.primaryName}
              </span>
              <span className="font-black text-[#0a1628]">
                {comparison.primaryDepletionRateM.toFixed(2)} م/سنة
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-amber-700">
                {comparison.compareName}
              </span>
              <span className="font-black text-[#0a1628]">
                {comparison.compareDepletionRateM.toFixed(2)} م/سنة
              </span>
            </div>
          </div>
        </div>

        {/* 2. Horizon Net Drawdown */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs tabular-nums">
          <span className="block text-[11px] font-bold text-slate-500">
            الهبوط التراكمي ({horizonMonths} شهر)
          </span>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#1d6fa8]">
                {comparison.primaryName}
              </span>
              <span className="font-black text-[#0a1628]">
                +{comparison.primaryHorizonDropM.toFixed(2)} م
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-amber-700">
                {comparison.compareName}
              </span>
              <span className="font-black text-[#0a1628]">
                +{comparison.compareHorizonDropM.toFixed(2)} م
              </span>
            </div>
          </div>
        </div>

        {/* 3. Sustainability Score */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs tabular-nums">
          <span className="block text-[11px] font-bold text-slate-500">
            مؤشر الاستدامة
          </span>
          <div className="mt-2 space-y-2 text-xs">
            <div>
              <div className="mb-1 flex justify-between">
                <span className="font-semibold text-[#1d6fa8]">
                  {comparison.primaryName}
                </span>
                <span className="font-black text-[#0a1628]">
                  {Math.round(comparison.primaryScore)}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#1d6fa8]"
                  style={{ width: `${comparison.primaryScore}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between">
                <span className="font-semibold text-amber-700">
                  {comparison.compareName}
                </span>
                <span className="font-black text-[#0a1628]">
                  {Math.round(comparison.compareScore)}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-amber-500"
                  style={{ width: `${comparison.compareScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Current Depth */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs tabular-nums">
          <span className="block text-[11px] font-bold text-slate-500">
            العمق الحالي عن السطح
          </span>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#1d6fa8]">
                {comparison.primaryName}
              </span>
              <span className="font-black text-[#0a1628]">
                {comparison.primaryDepthM.toFixed(2)} م
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-amber-700">
                {comparison.compareName}
              </span>
              <span className="font-black text-[#0a1628]">
                {comparison.compareDepthM.toFixed(2)} م
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
