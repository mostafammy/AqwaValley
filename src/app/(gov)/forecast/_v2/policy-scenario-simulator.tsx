"use client";

import { FileCheck2, SlidersHorizontal, Sprout } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { Card } from "~/app/_components/UI/Card";
import {
  computeScenarioYearsGained,
  findMatchingScenarioId,
  LEVER_BOUNDS,
} from "./forecast-v2-helpers";
import type {
  ForecastScenarioPayload,
  ForecastSummaryPayload,
  HumanImpactLedger,
  PolicyLevers,
  SimulationMetrics,
} from "./types";

interface PolicyScenarioSimulatorProps {
  summary: ForecastSummaryPayload;
  scenarios: readonly ForecastScenarioPayload[];
  levers: PolicyLevers;
  reductionPct: number;
  metrics: SimulationMetrics;
  ledger: HumanImpactLedger;
  onUpdateLever: <K extends keyof PolicyLevers>(key: K, value: number) => void;
  onApplyPreset: (targetReductionPct: number) => void;
  onOpenDirective: () => void;
}

export function PolicyScenarioSimulator({
  summary,
  scenarios,
  levers,
  reductionPct,
  ledger,
  onUpdateLever,
  onApplyPreset,
  onOpenDirective,
}: PolicyScenarioSimulatorProps) {
  const activeScenarioId = findMatchingScenarioId(scenarios, reductionPct);

  return (
    <section aria-label="محاكي سياسات الترشيد" className="space-y-4">
      {/* Multi-Lever Policy Engine + Human Impact Ledger */}
      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 3 Physical Policy Levers */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  className="h-4 w-4 text-[var(--color-teal)]"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
                  محرك السياسات التنفيذية
                </h2>
                {activeScenarioId === "custom" && (
                  <Badge variant="info">توليفة مخصصة</Badge>
                )}
              </div>
              <Badge variant="ok" className="tabular-nums">
                إجمالي الخفض: -{reductionPct}%
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {/* Lever 1: Smart Drip */}
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs tabular-nums">
                  <label
                    htmlFor="lever-smart-drip"
                    className="font-semibold text-[var(--color-text)]"
                  >
                    التحول للري الذكي
                  </label>
                  <span className="font-bold text-[var(--color-teal)]">
                    {levers.smartDripAdoptionPct}%
                  </span>
                </div>
                <input
                  id="lever-smart-drip"
                  type="range"
                  min={0}
                  max={LEVER_BOUNDS.SMART_DRIP_MAX_ADOPTION}
                  step={5}
                  value={levers.smartDripAdoptionPct}
                  onChange={(e) =>
                    onUpdateLever("smartDripAdoptionPct", Number(e.target.value))
                  }
                  className="h-1.5 w-full cursor-pointer accent-[var(--color-teal)]"
                />
                <span className="mt-1 block text-[10px] text-[var(--color-light-text)]">
                  نسبة المزارع المطبقة للري الحديث
                </span>
              </div>

              {/* Lever 2: Seasonal Quota Cap */}
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs tabular-nums">
                  <label
                    htmlFor="lever-seasonal-quota"
                    className="font-semibold text-[var(--color-text)]"
                  >
                    سقف الحصص الموسمية
                  </label>
                  <span className="font-bold text-[var(--color-blue)]">
                    -{levers.seasonalQuotaCapPct}%
                  </span>
                </div>
                <input
                  id="lever-seasonal-quota"
                  type="range"
                  min={0}
                  max={LEVER_BOUNDS.SEASONAL_QUOTA_MAX_REDUCTION}
                  step={1}
                  value={levers.seasonalQuotaCapPct}
                  onChange={(e) =>
                    onUpdateLever("seasonalQuotaCapPct", Number(e.target.value))
                  }
                  className="h-1.5 w-full cursor-pointer accent-[var(--color-blue)]"
                />
                <span className="mt-1 block text-[10px] text-[var(--color-light-text)]">
                  ضبط الضخ في أشهر الذروة الصيفية
                </span>
              </div>

              {/* Lever 3: Leak Recovery */}
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs tabular-nums">
                  <label
                    htmlFor="lever-leak-recovery"
                    className="font-semibold text-[var(--color-text)]"
                  >
                    تقليل فاقد الشبكة
                  </label>
                  <span className="font-bold text-[var(--color-warn)]">
                    -{levers.leakRecoveryPct}%
                  </span>
                </div>
                <input
                  id="lever-leak-recovery"
                  type="range"
                  min={0}
                  max={LEVER_BOUNDS.LEAK_RECOVERY_MAX_REDUCTION}
                  step={1}
                  value={levers.leakRecoveryPct}
                  onChange={(e) =>
                    onUpdateLever("leakRecoveryPct", Number(e.target.value))
                  }
                  className="h-1.5 w-full cursor-pointer accent-[var(--color-warn)]"
                />
                <span className="mt-1 block text-[10px] text-[var(--color-light-text)]">
                  صيانة خطوط النقل والصمامات
                </span>
              </div>
            </div>
          </div>

          {/* Human & Economic Impact Ledger + Closed-Loop CTA */}
          <div className="flex flex-col justify-between rounded-[var(--radius-md)] border border-[var(--color-teal)]/25 bg-[var(--color-teal-light)]/35 p-4 lg:col-span-5">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[var(--color-text)]">
                <Sprout
                  className="h-4 w-4 text-[var(--color-teal)]"
                  aria-hidden="true"
                />
                <span>الأثر الاقتصادي والمائي المباشر</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="rounded-[var(--radius-sm)] bg-[var(--color-card)] p-2 shadow-2xs">
                  <span className="block text-[10px] text-[var(--color-muted)]">
                    تأجيل الحد الحرج
                  </span>
                  <span className="mt-0.5 block text-xs font-bold text-[var(--color-text)] sm:text-sm">
                    {ledger.baselineCriticalYear && ledger.simulatedCriticalYear
                      ? `${ledger.baselineCriticalYear} → ${ledger.simulatedCriticalYear}`
                      : `+${ledger.yearsGained} س`}
                  </span>
                </div>

                <div className="rounded-[var(--radius-sm)] bg-[var(--color-card)] p-2 shadow-2xs">
                  <span className="block text-[10px] text-[var(--color-muted)]">
                    المياه المُنقَذة
                  </span>
                  <span className="mt-0.5 block text-xs font-bold text-[var(--color-teal)] sm:text-sm">
                    {ledger.waterSavedMillionM3} م م³
                  </span>
                </div>

                <div className="rounded-[var(--radius-sm)] bg-[var(--color-card)] p-2 shadow-2xs">
                  <span className="block text-[10px] text-[var(--color-muted)]">
                    أراضي محمية
                  </span>
                  <span className="mt-0.5 block text-xs font-bold text-[var(--color-blue)] sm:text-sm">
                    {ledger.feddansProtected.toLocaleString("ar-EG")} فدان
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenDirective}
              className="btn btn-success btn-md mt-4 w-full rounded-[var(--radius-md)] py-2.5 text-xs sm:text-sm"
            >
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              <span>إصدار موجز قرار وتطبيق السياسة</span>
            </button>
          </div>
        </div>
      </Card>

      {/* 3 Quick-Preset Policy Decision Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        {scenarios.map((scenario) => {
          const targetReductionPct = Math.max(
            0,
            -scenario.impactOnDepletionPct,
          );
          const isSelected = activeScenarioId === scenario.id;
          const gainedYears = computeScenarioYearsGained(
            summary,
            scenario.impactOnDepletionPct,
          );

          return (
            <button
              key={scenario.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onApplyPreset(targetReductionPct)}
              className={`group flex w-full cursor-pointer flex-col justify-between rounded-[var(--radius-card)] border p-4 text-right transition-all ${
                isSelected
                  ? "border-[var(--color-teal)] bg-[var(--color-teal-light)]/35 shadow-[var(--shadow-card-hover)] ring-2 ring-[var(--color-teal)]/20"
                  : "border-[var(--color-border-card)] bg-[var(--color-card)] shadow-[var(--shadow-card-resting)] hover:-translate-y-0.5 hover:border-[var(--color-blue)]/40 hover:shadow-[var(--shadow-card-hover)]"
              }`}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--color-text)]">
                    {scenario.name}
                  </h3>
                  <Badge
                    variant={
                      scenario.impactOnDepletionPct < 0
                        ? "ok"
                        : scenario.impactOnDepletionPct === 0
                          ? "gray"
                          : "danger"
                    }
                    className="tabular-nums"
                  >
                    {scenario.impactOnDepletionPct > 0 ? "+" : ""}
                    {scenario.impactOnDepletionPct}%
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-[var(--color-muted)]">
                  {scenario.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-xs tabular-nums">
                <span className="text-[var(--color-muted)]">
                  بعد سنة:{" "}
                  <strong className="text-[var(--color-text)]">
                    {scenario.predictedLevelAfter12m.toFixed(2)} م
                  </strong>
                </span>
                <span
                  className={`font-bold ${
                    gainedYears > 0
                      ? "text-[var(--color-teal)]"
                      : "text-[var(--color-light-text)]"
                  }`}
                >
                  {gainedYears > 0
                    ? `+${gainedYears.toFixed(1)} سنة`
                    : "خط الأساس"}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
