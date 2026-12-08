"use client";

import { SlidersHorizontal } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { Card } from "~/app/_components/UI/Card";
import {
  computeScenarioYearsGained,
  CONSERVATION_SLIDER,
  findMatchingScenarioId,
} from "./forecast-v2-helpers";
import type {
  ForecastScenarioPayload,
  ForecastSummaryPayload,
  SimulationMetrics,
} from "./types";

interface PolicyScenarioSimulatorProps {
  summary: ForecastSummaryPayload;
  scenarios: readonly ForecastScenarioPayload[];
  reductionPct: number;
  onChangeReductionPct: (pct: number) => void;
  metrics: SimulationMetrics;
}

export function PolicyScenarioSimulator({
  summary,
  scenarios,
  reductionPct,
  onChangeReductionPct,
  metrics,
}: PolicyScenarioSimulatorProps) {
  const activeScenarioId = findMatchingScenarioId(scenarios, reductionPct);

  return (
    <section aria-label="محاكي سياسات الترشيد" className="space-y-4">
      {/* Interactive What-If Slider Bar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-[var(--color-teal)]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
                محاكي سياسات الترشيد والري الذكي
              </h2>
              {activeScenarioId === "custom" && (
                <Badge variant="info">محاكاة مخصصة</Badge>
              )}
            </div>
            <p className="text-xs text-[var(--color-muted)]">
              اختر سيناريو جاهزاً أو حرّك المؤشر لقياس الأثر الفوري على عمر
              الخزان الجوفي.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 lg:w-[420px]">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <label
                htmlFor="conservation-slider"
                className="font-semibold text-[var(--color-text)]"
              >
                نسبة خفض الاستهلاك:
              </label>
              <span className="rounded-full bg-[var(--color-teal-light)] px-2.5 py-0.5 font-bold text-[var(--color-teal)]">
                -{reductionPct}%{" "}
                {metrics.yearsGained > 0
                  ? `(+${metrics.yearsGained.toFixed(1)} سنة)`
                  : ""}
              </span>
            </div>
            <input
              id="conservation-slider"
              type="range"
              min={CONSERVATION_SLIDER.MIN_PCT}
              max={CONSERVATION_SLIDER.MAX_PCT}
              step={CONSERVATION_SLIDER.STEP_PCT}
              value={reductionPct}
              onChange={(e) => onChangeReductionPct(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[var(--color-teal)]"
            />
            <div className="flex justify-between text-[11px] text-[var(--color-light-text)] tabular-nums">
              <span>0% (الحالي)</span>
              <span>-15%</span>
              <span>-30%</span>
              <span>-45% (أقصى ترشيد)</span>
            </div>
          </div>
        </div>
      </Card>

      {/* 3 Selectable Policy Decision Cards */}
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
              onClick={() => onChangeReductionPct(targetReductionPct)}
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
