"use client";

import { cn } from "~/lib/utils";
import { STATE_META } from "./distribution-v2-helpers";
import type { SimulatedDistrictV2 } from "./types";

interface RankedAllocationChartProps {
  districts: readonly SimulatedDistrictV2[];
  selectedDistrictId: string;
  onSelectDistrict: (id: string) => void;
}

export function RankedAllocationChart({
  districts,
  selectedDistrictId,
  onSelectDistrict,
}: RankedAllocationChartProps) {
  // Always rank highest utilization pressure first
  const sorted = [...districts].sort(
    (a, b) => b.utilizationPct - a.utilizationPct,
  );
  const maxQuota = Math.max(...sorted.map((d) => d.totalQuota), 1);

  return (
    <section
      aria-label="مقارنة الاستهلاك والحصة المتبقية حسب المركز"
      className="rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
            ترتيب المراكز حسب ضغط الاستغلال
          </h2>
          <p className="text-xs text-[var(--color-muted)]">
            اضغط على أي مركز لتصفية لوحة القيادة بالكامل على بياناته
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-[var(--color-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1D6FA8]" />
            الاستهلاك الفعلي
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0D9E7E]/30 ring-1 ring-[#0D9E7E]/50" />
            الفائض المتبقي
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {sorted.map((d) => {
          const isSelected = selectedDistrictId === d.id;
          const isDimmed =
            selectedDistrictId !== "all" && selectedDistrictId !== d.id;
          const quotaWidthPct = Math.max(8, (d.totalQuota / maxQuota) * 100);
          const consumedWithinBarPct =
            d.totalQuota > 0
              ? Math.min(100, (d.totalConsumption / d.totalQuota) * 100)
              : 0;
          const meta = STATE_META[d.effectiveState];

          return (
            <button
              key={d.id}
              type="button"
              onClick={() =>
                onSelectDistrict(isSelected ? "all" : d.id)
              }
              aria-pressed={isSelected}
              className={cn(
                "group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border p-2.5 text-right transition-all sm:p-3",
                isSelected
                  ? "border-[var(--color-blue)] bg-[var(--color-blue-light)]/50 shadow-xs"
                  : "border-transparent bg-slate-50/70 hover:border-slate-200 hover:bg-slate-50",
                isDimmed && "opacity-50 hover:opacity-90",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn("h-2.5 w-2.5 rounded-full", meta.dotClass)}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-[var(--color-text)] sm:text-sm">
                    {d.name}
                  </span>
                  {d.quotaDeltaM3 !== 0 && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums",
                        d.quotaDeltaM3 > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800",
                      )}
                    >
                      {d.quotaDeltaM3 > 0 ? "+" : ""}
                      {d.quotaDeltaM3.toLocaleString("ar-EG")} م³
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="text-[var(--color-muted)]">
                    {d.totalConsumption.toLocaleString("ar-EG")} /{" "}
                    {d.totalQuota.toLocaleString("ar-EG")} م³
                  </span>
                  <span className={cn("font-extrabold", meta.textClass)}>
                    {d.utilizationPct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Proportional horizontal bar scaled to max district quota */}
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/70">
                <div
                  className="relative h-full overflow-hidden rounded-full bg-emerald-500/25 transition-all duration-300"
                  style={{ width: `${quotaWidthPct}%` }}
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      d.effectiveState === "critical"
                        ? "bg-red-500"
                        : d.effectiveState === "warning"
                          ? "bg-amber-500"
                          : "bg-[#1D6FA8]",
                    )}
                    style={{ width: `${consumedWithinBarPct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
