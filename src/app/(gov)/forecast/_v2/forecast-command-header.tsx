"use client";

import { motion } from "framer-motion";
import { Cpu, RefreshCw, Waves } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { APPLE_EASE, tapFeedback } from "~/lib/motion";
import { getTrendMeta, HORIZON_OPTIONS } from "./forecast-v2-helpers";
import type {
  ForecastDistrictOption,
  ForecastSummaryPayload,
  HorizonMonths,
} from "./types";

interface ForecastCommandHeaderProps {
  districts: readonly ForecastDistrictOption[];
  selectedDistrictId: string;
  onSelectDistrict: (districtId: string) => void;
  horizonMonths: HorizonMonths;
  onChangeHorizon: (months: HorizonMonths) => void;
  summary: ForecastSummaryPayload;
  isFetching: boolean;
  isRecomputing: boolean;
  recomputeNotice: string | null;
  onTriggerRecompute: () => void;
  onOpenGovernance: () => void;
}

export function ForecastCommandHeader({
  districts,
  selectedDistrictId,
  onSelectDistrict,
  horizonMonths,
  onChangeHorizon,
  summary,
  isFetching,
  isRecomputing,
  recomputeNotice,
  onTriggerRecompute,
  onOpenGovernance,
}: ForecastCommandHeaderProps) {
  const trendMeta = getTrendMeta(summary.trend);
  const formattedUpdatedAt = new Date(summary.lastUpdated).toLocaleDateString(
    "ar-EG",
    { day: "numeric", month: "short", year: "numeric" },
  );

  return (
    <motion.header
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: APPLE_EASE }}
      className="flex w-full flex-col justify-between gap-4 rounded-[18px] border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(10,22,40,0.05)] sm:p-6 lg:flex-row lg:items-center"
    >
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1d6fa8]/25 bg-[#ebf4fb] px-3 py-1 text-[11px] font-bold text-[#135a8a]">
            <Waves className="h-3.5 w-3.5 text-[#1d6fa8]" aria-hidden="true" />
            <span>محرك التوقعات الهيدرولوجية · V2.5</span>
          </span>
          <Badge
            variant={trendMeta.variant}
            dot
            pulse={summary.trend === "critical"}
          >
            {trendMeta.label}
          </Badge>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-[#0a1628] md:text-3xl">
          التوقعات المائية ومحاكاة الخزان
        </h1>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 sm:text-sm">
          <span>
            تحليل استدامة الخزان الجوفي في مركز{" "}
            <strong className="font-bold text-[#0a1628]">
              {summary.districtName}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">آخر تحديث: {formattedUpdatedAt}</span>
          {recomputeNotice && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[#0d9e7e]">
                {recomputeNotice}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        <div className="min-w-[150px]">
          <label htmlFor="forecast-v2-district" className="sr-only">
            اختر المركز
          </label>
          <select
            id="forecast-v2-district"
            value={selectedDistrictId}
            onChange={(e) => onSelectDistrict(e.target.value)}
            className="min-h-[42px] w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0a1628] transition-colors hover:border-[#1d6fa8] focus:border-[#1d6fa8] focus:ring-2 focus:ring-[#1d6fa8]/20 focus:outline-none sm:text-sm"
          >
            {districts.map((district) => (
              <option key={district.id} value={district.id}>
                {district.name}
              </option>
            ))}
          </select>
        </div>

        <div
          role="group"
          aria-label="أفق التوقع"
          className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1"
        >
          {HORIZON_OPTIONS.map((months) => {
            const active = horizonMonths === months;
            return (
              <button
                key={months}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeHorizon(months)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums transition-all ${
                  active
                    ? "bg-white text-[#1d6fa8] shadow-xs"
                    : "text-slate-600 hover:text-[#0a1628]"
                }`}
              >
                {months} شهر
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenGovernance}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0a1628] shadow-2xs transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-[#1d6fa8] focus-visible:outline-none sm:text-sm"
        >
          <Cpu className="h-4 w-4 text-[#1d6fa8]" aria-hidden="true" />
          <span>شفافية النموذج</span>
        </button>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={tapFeedback}
          disabled={isRecomputing || isFetching}
          onClick={onTriggerRecompute}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#c8a96a]/45 bg-[#0a1628] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#122240] focus-visible:ring-2 focus-visible:ring-[#1d6fa8] focus-visible:outline-none disabled:cursor-wait disabled:opacity-75 sm:text-sm"
        >
          <RefreshCw
            className={`h-4 w-4 text-[#e8d4a0] ${isRecomputing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>
            {isRecomputing ? "جاري التحديث..." : "إعادة تشغيل النموذج"}
          </span>
        </motion.button>
      </div>
    </motion.header>
  );
}
