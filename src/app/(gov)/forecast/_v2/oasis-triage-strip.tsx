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
      className="flex w-full flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-[0_1px_2px_rgba(10,22,40,0.04)] backdrop-blur-sm sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-600">
          أولويات المحافظة (مرتبة حسب شدة الاستنزاف):
        </span>

        {compareCandidates.length > 0 && (
          <div className="flex items-center gap-2">
            <GitCompareArrows
              className="h-4 w-4 text-[#b45309]"
              aria-hidden="true"
            />
            <label
              htmlFor="compare-district-select"
              className="text-xs font-semibold text-slate-600"
            >
              مقارنة مع:
            </label>
            <select
              id="compare-district-select"
              value={compareDistrictId ?? ""}
              onChange={(e) =>
                onChangeCompareDistrict(e.target.value ? e.target.value : null)
              }
              className="min-h-[34px] cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-[#0a1628] focus:border-[#1d6fa8] focus:outline-none"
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
      </div>

      {/* Non-scrollable responsive grid that adapts cleanly to available width */}
      <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {oases.map((oasis) => {
          const isSelected = oasis.id === selectedDistrictId;
          const badge = URGENCY_BADGE[oasis.urgency];

          return (
            <button
              key={oasis.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectDistrict(oasis.id)}
              className={`flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs transition-all ${
                isSelected
                  ? "border-[#1d6fa8]/45 bg-[#ebf4fb] font-bold text-[#135a8a] shadow-2xs ring-1 ring-[#1d6fa8]/20"
                  : "border-slate-200 bg-slate-50/75 font-semibold text-[#0a1628] hover:border-[#1d6fa8]/35 hover:bg-white"
              }`}
            >
              <div className="min-w-0 truncate">
                <span className="block truncate text-xs font-bold">
                  {oasis.name}
                </span>
                <span className="block text-[10px] font-medium text-slate-500 tabular-nums">
                  {oasis.depletionRateM.toFixed(2)} م/سنة
                </span>
              </div>
              <Badge
                variant={badge.variant}
                dot
                pulse={oasis.urgency === "critical"}
              >
                {badge.label}
              </Badge>
            </button>
          );
        })}
      </div>
    </section>
  );
}
