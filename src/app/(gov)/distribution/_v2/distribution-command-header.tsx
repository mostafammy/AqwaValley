"use client";

import { motion } from "framer-motion";
import { Download, SlidersHorizontal, Sparkles } from "lucide-react";
import { cn } from "~/lib/utils";
import { springs } from "~/lib/motion";
import { STATE_META } from "./distribution-v2-helpers";
import type { SimulatedDistrictV2 } from "./types";

interface DistributionCommandHeaderProps {
  districts: readonly SimulatedDistrictV2[];
  selectedDistrictId: string;
  onSelectDistrict: (id: string) => void;
  simulatorOpen: boolean;
  onToggleSimulator: () => void;
  activeTransferCount: number;
  onExportCsv: () => void;
}

export function DistributionCommandHeader({
  districts,
  selectedDistrictId,
  onSelectDistrict,
  simulatorOpen,
  onToggleSimulator,
  activeTransferCount,
  onExportCsv,
}: DistributionCommandHeaderProps) {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-2xl md:text-3xl">
              توزيع المياه
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
              <span
                className="h-2 w-2 rounded-full bg-teal-500 motion-safe:animate-pulse"
                aria-hidden="true"
              />
              تحديث مباشر · دورة التوزيع الحالية
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--color-muted)] sm:text-sm">
            مركز قيادة الحصص المائية ومحاكاة إعادة التوزيع بين الواحات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-border-card)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-text)] shadow-xs transition-all hover:bg-slate-50 active:scale-[0.98] sm:text-sm"
          >
            <Download size={16} aria-hidden="true" />
            <span>تصدير CSV</span>
          </button>

          <button
            type="button"
            onClick={onToggleSimulator}
            aria-expanded={simulatorOpen}
            className={cn(
              "inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm transition-all active:scale-[0.98] sm:text-sm",
              simulatorOpen
                ? "bg-[var(--color-navy)] text-white hover:bg-[var(--color-navy-2)]"
                : "bg-[var(--color-blue)] text-white hover:bg-[var(--color-btn-primary-hover)]",
            )}
          >
            {activeTransferCount > 0 ? (
              <Sparkles size={16} aria-hidden="true" />
            ) : (
              <SlidersHorizontal size={16} aria-hidden="true" />
            )}
            <span>محاكاة التوزيع</span>
            {activeTransferCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950 tabular-nums">
                {activeTransferCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Apple-style Segmented District Pill Bar */}
      <nav
        aria-label="تصفية حسب المركز"
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[var(--color-border-card)] bg-white/90 p-1.5 shadow-[var(--shadow-card-resting)] backdrop-blur-sm"
      >
        <DistrictPill
          id="all"
          label="جميع المراكز"
          active={selectedDistrictId === "all"}
          onClick={() => onSelectDistrict("all")}
        />
        {districts.map((d) => (
          <DistrictPill
            key={d.id}
            id={d.id}
            label={d.name}
            active={selectedDistrictId === d.id}
            dotClass={STATE_META[d.effectiveState].dotClass}
            hasDelta={d.quotaDeltaM3 !== 0}
            onClick={() => onSelectDistrict(d.id)}
          />
        ))}
      </nav>
    </header>
  );
}

interface DistrictPillProps {
  id: string;
  label: string;
  active: boolean;
  dotClass?: string;
  hasDelta?: boolean;
  onClick: () => void;
}

function DistrictPill({
  label,
  active,
  dotClass,
  hasDelta,
  onClick,
}: DistrictPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
        active
          ? "text-white"
          : "text-[var(--color-muted)] hover:bg-slate-100/80 hover:text-[var(--color-text)]",
      )}
    >
      {active && (
        <motion.span
          layoutId="distribution-district-pill"
          transition={springs.snappy}
          className="absolute inset-0 rounded-xl bg-[var(--color-navy)] shadow-sm"
          aria-hidden="true"
        />
      )}
      <span className="relative z-10 flex items-center gap-2">
        {dotClass && (
          <span
            className={cn(
              "h-2 w-2 rounded-full ring-2",
              dotClass,
              active ? "ring-white/30" : "ring-transparent",
            )}
            aria-hidden="true"
          />
        )}
        <span>{label}</span>
        {hasDelta && (
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              active ? "bg-amber-300" : "bg-amber-500",
            )}
            title="معدل بالمحاكاة"
            aria-label="معدل بالمحاكاة"
          />
        )}
      </span>
    </button>
  );
}
