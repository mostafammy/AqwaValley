"use client";

import {
  Droplets,
  FileCheck2,
  Gauge,
  SlidersHorizontal,
  Sprout,
  Wrench,
} from "lucide-react";

import {
  formatCriticalYearShift,
  LEVER_BOUNDS,
} from "./forecast-v2-helpers";
import type {
  HumanImpactLedger,
  PolicyLevers,
  SimulationMetrics,
} from "./types";

interface PolicyScenarioSimulatorProps {
  levers: PolicyLevers;
  reductionPct: number;
  metrics: SimulationMetrics;
  ledger: HumanImpactLedger;
  onUpdateLever: <K extends keyof PolicyLevers>(key: K, value: number) => void;
  onApplyPreset: (targetReductionPct: number) => void;
  onOpenDirective: () => void;
}

const QUICK_PRESETS = [
  { pct: 0, label: "الوضع الحالي (0%)" },
  { pct: 15, label: "ترشيد متوسط (-15%)" },
  { pct: 30, label: "ترشيد مكثف (-30%)" },
  { pct: 45, label: "حماية قصوى (-45%)" },
] as const;

export function PolicyScenarioSimulator({
  levers,
  reductionPct,
  ledger,
  onUpdateLever,
  onApplyPreset,
  onOpenDirective,
}: PolicyScenarioSimulatorProps) {
  const criticalShiftLabel = formatCriticalYearShift(ledger);

  return (
    <section aria-label="محاكي سياسات الترشيد" className="w-full">
      <div className="w-full rounded-[18px] border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(10,22,40,0.05)] sm:p-6">
        {/* Panel Header + Inline Quick Presets */}
        <div className="mb-5 flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f2] text-[#0d9e7e]">
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#0a1628]">
                  محرك السياسات التنفيذية
                </h2>
                <span className="rounded-full border border-[#0d9e7e]/30 bg-[#e6f7f2] px-3 py-0.5 text-xs font-extrabold text-[#065f46] tabular-nums">
                  إجمالي الخفض: -{reductionPct}%
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                اختر حزمة جاهزة أو حرّك المؤشرات لمحاكاة أثر الري الحديث والحصص
                الموسمية
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="حزم الترشيد السريعة"
            className="flex flex-wrap items-center gap-2"
          >
            {QUICK_PRESETS.map((preset) => {
              const isSelected = reductionPct === preset.pct;
              return (
                <button
                  key={preset.pct}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onApplyPreset(preset.pct)}
                  className={`min-h-[36px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition-all ${
                    isSelected
                      ? "border-[#0d9e7e] bg-[#0d9e7e] text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-[#0a1628] hover:border-[#0d9e7e]/45 hover:bg-[#e6f7f2]/50"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 1: 3 Spacious Equal-Width Policy Lever Cards */}
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          {/* Lever 1: Smart Drip */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e6f7f2] text-[#0d9e7e]">
                  <Droplets className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <label
                    htmlFor="lever-smart-drip"
                    className="block text-sm font-bold text-[#0a1628]"
                  >
                    التحول للري الذكي
                  </label>
                  <span className="text-[11px] text-slate-500">
                    تغطية المزارع بالري الحديث
                  </span>
                </div>
              </div>
              <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-black text-[#0d9e7e] tabular-nums shadow-2xs">
                {levers.smartDripAdoptionPct}%
              </span>
            </div>

            <input
              id="lever-smart-drip"
              type="range"
              aria-valuetext={`${levers.smartDripAdoptionPct} في المئة`}
              min={0}
              max={LEVER_BOUNDS.SMART_DRIP_MAX_ADOPTION}
              step={5}
              value={levers.smartDripAdoptionPct}
              onChange={(e) =>
                onUpdateLever("smartDripAdoptionPct", Number(e.target.value))
              }
              className="h-2 w-full cursor-pointer accent-[#0d9e7e]"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-400 tabular-nums">
              <span>0%</span>
              <span>50%</span>
              <span>100% (-24% استنزاف)</span>
            </div>
          </div>

          {/* Lever 2: Seasonal Quota Cap */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ebf4fb] text-[#1d6fa8]">
                  <Gauge className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <label
                    htmlFor="lever-seasonal-quota"
                    className="block text-sm font-bold text-[#0a1628]"
                  >
                    سقف الحصص الموسمية
                  </label>
                  <span className="text-[11px] text-slate-500">
                    ضبط الضخ في ذروة الصيف
                  </span>
                </div>
              </div>
              <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-black text-[#1d6fa8] tabular-nums shadow-2xs">
                -{levers.seasonalQuotaCapPct}%
              </span>
            </div>

            <input
              id="lever-seasonal-quota"
              type="range"
              aria-valuetext={`خفض ${levers.seasonalQuotaCapPct} في المئة`}
              min={0}
              max={LEVER_BOUNDS.SEASONAL_QUOTA_MAX_REDUCTION}
              step={1}
              value={levers.seasonalQuotaCapPct}
              onChange={(e) =>
                onUpdateLever("seasonalQuotaCapPct", Number(e.target.value))
              }
              className="h-2 w-full cursor-pointer accent-[#1d6fa8]"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-400 tabular-nums">
              <span>0%</span>
              <span>-7%</span>
              <span>-14%</span>
            </div>
          </div>

          {/* Lever 3: Leak Recovery */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fef3e0] text-[#b45309]">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <label
                    htmlFor="lever-leak-recovery"
                    className="block text-sm font-bold text-[#0a1628]"
                  >
                    تقليل فاقد الشبكة
                  </label>
                  <span className="text-[11px] text-slate-500">
                    صيانة خطوط النقل والصمامات
                  </span>
                </div>
              </div>
              <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-black text-[#b45309] tabular-nums shadow-2xs">
                -{levers.leakRecoveryPct}%
              </span>
            </div>

            <input
              id="lever-leak-recovery"
              type="range"
              aria-valuetext={`تقليل ${levers.leakRecoveryPct} في المئة`}
              min={0}
              max={LEVER_BOUNDS.LEAK_RECOVERY_MAX_REDUCTION}
              step={1}
              value={levers.leakRecoveryPct}
              onChange={(e) =>
                onUpdateLever("leakRecoveryPct", Number(e.target.value))
              }
              className="h-2 w-full cursor-pointer accent-[#b45309]"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-400 tabular-nums">
              <span>0%</span>
              <span>-3%</span>
              <span>-7%</span>
            </div>
          </div>
        </div>

        {/* Row 2: Full-Width Impact Ledger Banner + Closed-Loop CTA */}
        <div className="mt-5 grid w-full grid-cols-1 items-center gap-4 rounded-2xl border border-[#0d9e7e]/25 bg-[#f3fbf9] p-4 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-8">
            <div className="rounded-xl border border-slate-200/70 bg-white px-4 py-3 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Sprout className="h-3.5 w-3.5 text-[#0d9e7e]" aria-hidden="true" />
                <span>تأجيل الحد الحرج</span>
              </div>
              <p className="mt-1 text-base font-black text-[#0a1628] tabular-nums sm:text-lg">
                {criticalShiftLabel}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-white px-4 py-3 shadow-2xs">
              <span className="block text-xs font-semibold text-slate-500">
                المياه المُنقَذة
              </span>
              <p className="mt-1 text-base font-black text-[#0d9e7e] tabular-nums sm:text-lg">
                {ledger.waterSavedMillionM3} مليون م³
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-white px-4 py-3 shadow-2xs">
              <span className="block text-xs font-semibold text-slate-500">
                أراضي زراعية محمية
              </span>
              <p className="mt-1 text-base font-black text-[#1d6fa8] tabular-nums sm:text-lg">
                {ledger.feddansProtected.toLocaleString("ar-EG")} فدان
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-4">
            <button
              type="button"
              onClick={onOpenDirective}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0d9e7e] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#0a8268] active:scale-[0.99]"
            >
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              <span>إصدار موجز قرار وتطبيق السياسة</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
