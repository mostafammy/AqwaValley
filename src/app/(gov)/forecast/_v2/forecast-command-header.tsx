"use client";

import { motion } from "framer-motion";
import { Cpu, RefreshCw, Waves } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { tapFeedback } from "~/lib/motion";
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
    <header className="rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Title + Live Hydrological Status */}
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-blue-light)] text-[var(--color-blue)]">
              <Waves className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-[var(--color-text)] sm:text-2xl">
              التوقعات المائية ومحاكاة الخزان
            </h1>
            <Badge
              variant={trendMeta.variant}
              dot
              pulse={summary.trend === "critical"}
            >
              {trendMeta.label}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
            <span>النماذج التنبؤية لاستدامة الخزان الجوفي</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">آخر تحديث: {formattedUpdatedAt}</span>
            {recomputeNotice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[var(--color-teal)]">
                  {recomputeNotice}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Command Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex min-w-[160px] flex-1 items-center gap-2 sm:flex-initial">
            <label htmlFor="forecast-v2-district" className="sr-only">
              اختر المركز
            </label>
            <select
              id="forecast-v2-district"
              value={selectedDistrictId}
              onChange={(e) => onSelectDistrict(e.target.value)}
              className="w-full cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border-2)] bg-[var(--color-bg)] px-3 py-2 text-sm font-semibold text-[var(--color-text)] transition-colors hover:border-[var(--color-blue)] focus:border-[var(--color-blue)] focus:ring-2 focus:ring-[var(--color-blue)]/20 focus:outline-none sm:w-44"
            >
              {districts.map((district) => (
                <option key={district.id} value={district.id}>
                  {district.name}
                </option>
              ))}
            </select>
          </div>

          {/* Horizon Segmented Control */}
          <div
            role="group"
            aria-label="أفق التوقع"
            className="inline-flex rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-1"
          >
            {HORIZON_OPTIONS.map((months) => {
              const active = horizonMonths === months;
              return (
                <button
                  key={months}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeHorizon(months)}
                  className={`cursor-pointer rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold tabular-nums transition-all ${
                    active
                      ? "bg-[var(--color-card)] text-[var(--color-blue)] shadow-xs"
                      : "text-[var(--color-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  {months} شهر
                </button>
              );
            })}
          </div>

          {/* Model Governance Trigger */}
          <button
            type="button"
            onClick={onOpenGovernance}
            className="btn btn-secondary btn-md min-h-[38px] rounded-[var(--radius-md)] px-3 text-xs sm:text-sm"
          >
            <Cpu className="h-4 w-4 text-[var(--color-blue)]" aria-hidden="true" />
            <span>شفافية النموذج</span>
          </button>

          {/* Recompute CTA */}
          <motion.button
            type="button"
            whileTap={tapFeedback}
            disabled={isRecomputing || isFetching}
            onClick={onTriggerRecompute}
            className="btn btn-primary btn-md min-h-[38px] rounded-[var(--radius-md)] px-4 text-xs sm:text-sm"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRecomputing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>
              {isRecomputing ? "جاري التحديث..." : "إعادة تشغيل النموذج"}
            </span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
