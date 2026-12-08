"use client";

import { GitCompareArrows } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import type { OasisTriageItem } from "./types";

interface OasisTriageStripProps {
  oases: readonly OasisTriageItem[];
  selectedDistrictId: string;
  compareDistrictId: string | null;
  onSelectDistrict: (districtId: string) => void;
  onChangeCompareDistrict: (districtId: string | null) => void;
}

const URGENCY_BADGE: Record<
  OasisTriageItem["urgency"],
  { variant: "danger" | "warn" | "ok"; label: string }
> = {
  critical: { variant: "danger", label: "حرج" },
  declining: { variant: "warn", label: "متناقص" },
  stable: { variant: "ok", label: "مستقر" },
};

export function OasisTriageStrip({
  oases,
  selectedDistrictId,
  compareDistrictId,
  onSelectDistrict,
  onChangeCompareDistrict,
}: OasisTriageStripProps) {
  const compareCandidates = oases.filter((o) => o.id !== selectedDistrictId);

  return (
    <section
      aria-label="فرز أولويات المراكز"
      className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-3 shadow-[var(--shadow-card-resting)] sm:p-4 lg:flex-row lg:items-center lg:justify-between"
    >
      {/* Ranked Oasis Pills */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
        <span className="shrink-0 text-xs font-semibold text-[var(--color-muted)]">
          أولويات المحافظة:
        </span>

        {oases.map((oasis) => {
          const isSelected = oasis.id === selectedDistrictId;
          const badge = URGENCY_BADGE[oasis.urgency];

          return (
            <button
              key={oasis.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectDistrict(oasis.id)}
              className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all ${
                isSelected
                  ? "border-[var(--color-blue)] bg-[var(--color-blue-light)] font-bold text-[var(--color-blue)] shadow-xs"
                  : "border-[var(--color-border)] bg-[var(--color-bg)] font-medium text-[var(--color-text)] hover:border-[var(--color-blue)]/40"
              }`}
            >
              <span>{oasis.name}</span>
              <Badge
                variant={badge.variant}
                dot
                pulse={oasis.urgency === "critical"}
              >
                {badge.label}
              </Badge>
              {oasis.estimatedYearsRemaining != null && (
                <span className="text-[11px] text-[var(--color-muted)] tabular-nums">
                  {oasis.estimatedYearsRemaining} س
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Compare Mode Selector */}
      {compareCandidates.length > 0 && (
        <div className="flex shrink-0 items-center gap-2 border-t border-[var(--color-border)] pt-2 lg:border-t-0 lg:border-r lg:pt-0 lg:pr-3">
          <GitCompareArrows
            className="h-4 w-4 text-[var(--color-warn)]"
            aria-hidden="true"
          />
          <label
            htmlFor="compare-district-select"
            className="text-xs font-medium text-[var(--color-muted)]"
          >
            مقارنة مع:
          </label>
          <select
            id="compare-district-select"
            value={compareDistrictId ?? ""}
            onChange={(e) =>
              onChangeCompareDistrict(e.target.value ? e.target.value : null)
            }
            className="cursor-pointer rounded-[var(--radius-sm)] border border-[var(--color-border-2)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] focus:border-[var(--color-blue)] focus:outline-none"
          >
            <option value="">بدون مقارنة</option>
            {compareCandidates.map((oasis) => (
              <option key={oasis.id} value={oasis.id}>
                {oasis.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </section>
  );
}
