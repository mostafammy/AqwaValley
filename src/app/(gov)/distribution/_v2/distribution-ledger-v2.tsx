"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp, ChevronLeft } from "lucide-react";
import { Badge } from "~/app/_components/UI/Badge";
import { cn } from "~/lib/utils";
import {
  sortAndFilterDistricts,
  STATE_META,
} from "./distribution-v2-helpers";
import type {
  SimulatedDistrictV2,
  SortDir,
  SortKey,
  StatusFilter,
} from "./types";

interface DistributionLedgerV2Props {
  districts: readonly SimulatedDistrictV2[];
  onInspectDistrict: (districtId: string) => void;
}

const STATUS_CHIPS: Array<{ key: StatusFilter; label: string }> = [
  { key: "all", label: "الكل" },
  { key: "critical", label: "حرج" },
  { key: "warning", label: "تحذير" },
  { key: "ok", label: "طبيعي" },
];

export function DistributionLedgerV2({
  districts,
  onInspectDistrict,
}: DistributionLedgerV2Props) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("utilization");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const rows = useMemo(
    () => sortAndFilterDistricts(districts, statusFilter, sortKey, sortDir),
    [districts, statusFilter, sortKey, sortDir],
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  return (
    <section
      aria-label="سجل تفاصيل المراكز"
      className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] shadow-[var(--shadow-card-resting)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5">
        <div>
          <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
            تفاصيل المراكز والآبار
          </h2>
          <p className="text-xs text-[var(--color-muted)]">
            اضغط على أي مركز لاستعراض آباره أو تحويل حصة مائية له
          </p>
        </div>

        <div
          role="group"
          aria-label="تصفية حسب الحالة"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_CHIPS.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setStatusFilter(chip.key)}
              aria-pressed={statusFilter === chip.key}
              className={cn(
                "min-h-[36px] cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                statusFilter === chip.key
                  ? "bg-[var(--color-navy)] text-white"
                  : "bg-slate-100 text-[var(--color-muted)] hover:bg-slate-200/70 hover:text-[var(--color-text)]",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-slate-100 md:hidden">
        {rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--color-muted)]">
            لا توجد مراكز مطابقة للتصفية الحالية
          </div>
        ) : (
          rows.map((d) => {
            const meta = STATE_META[d.effectiveState];
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onInspectDistrict(d.id)}
                className="flex w-full cursor-pointer flex-col gap-2.5 p-4 text-right transition-colors hover:bg-slate-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--color-text)]">
                      {d.name}
                    </span>
                    <Badge variant={meta.badgeVariant} dot>
                      {meta.label}
                    </Badge>
                  </div>
                  <ChevronLeft
                    size={16}
                    className="text-[var(--color-muted)]"
                    aria-hidden="true"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                  <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                    <div className="text-[10px] text-[var(--color-muted)]">
                      الحصة
                    </div>
                    <div className="text-xs font-bold text-[var(--color-text)]">
                      {d.totalQuota.toLocaleString("ar-EG")}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                    <div className="text-[10px] text-[var(--color-muted)]">
                      الاستهلاك
                    </div>
                    <div className="text-xs font-bold text-[var(--color-blue)]">
                      {d.totalConsumption.toLocaleString("ar-EG")}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                    <div className="text-[10px] text-[var(--color-muted)]">
                      المتبقي
                    </div>
                    <div
                      className={cn(
                        "text-xs font-bold",
                        d.remainingQuota > 0
                          ? "text-emerald-700"
                          : "text-red-600",
                      )}
                    >
                      {d.remainingQuota.toLocaleString("ar-EG")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-[var(--color-muted)] tabular-nums">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={cn("h-full rounded-full", meta.barClass)}
                      style={{ width: `${Math.min(d.utilizationPct, 100)}%` }}
                    />
                  </div>
                  <span className={cn("font-bold", meta.textClass)}>
                    {d.utilizationPct.toFixed(1)}%
                  </span>
                  <span>
                    · {d.activeWells}/{d.wellCount} بئر
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Desktop Table (no uppercase/tracking-wider on Arabic headers) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-right">
          <thead className="bg-slate-50/90 text-xs font-semibold text-[var(--color-muted)]">
            <tr>
              <th className="px-4 py-3">
                <SortableHeader
                  label="المركز"
                  active={sortKey === "name"}
                  onClick={() => toggleSort("name")}
                />
              </th>
              <th className="px-4 py-3">
                <SortableHeader
                  label="الحصة (م³/شهر)"
                  active={sortKey === "quota"}
                  onClick={() => toggleSort("quota")}
                />
              </th>
              <th className="px-4 py-3">الاستهلاك</th>
              <th className="px-4 py-3">
                <SortableHeader
                  label="المتبقي"
                  active={sortKey === "remaining"}
                  onClick={() => toggleSort("remaining")}
                />
              </th>
              <th className="px-4 py-3">
                <SortableHeader
                  label="نسبة الاستغلال"
                  active={sortKey === "utilization"}
                  onClick={() => toggleSort("utilization")}
                />
              </th>
              <th className="px-4 py-3">الحالة</th>
              <th className="px-4 py-3">
                <SortableHeader
                  label="الآبار النشطة"
                  active={sortKey === "wells"}
                  onClick={() => toggleSort("wells")}
                />
              </th>
              <th className="px-4 py-3 text-left">الأمان المائي</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rows.map((d) => {
              const meta = STATE_META[d.effectiveState];
              return (
                <tr
                  key={d.id}
                  onClick={() => onInspectDistrict(d.id)}
                  className="cursor-pointer transition-colors hover:bg-slate-50/90"
                >
                  <td className="px-4 py-3 font-bold text-[var(--color-text)]">
                    <div className="flex items-center gap-2">
                      <span>{d.name}</span>
                      {d.quotaDeltaM3 !== 0 && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                            d.quotaDeltaM3 > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800",
                          )}
                        >
                          {d.quotaDeltaM3 > 0 ? "+" : ""}
                          {d.quotaDeltaM3.toLocaleString("ar-EG")}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text)] tabular-nums">
                    {d.totalQuota.toLocaleString("ar-EG")}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--color-blue)] tabular-nums">
                    {d.totalConsumption.toLocaleString("ar-EG")}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 font-semibold tabular-nums",
                      d.remainingQuota > 0 ? "text-emerald-700" : "text-red-600",
                    )}
                  >
                    {d.remainingQuota.toLocaleString("ar-EG")}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={cn("h-full rounded-full", meta.barClass)}
                          style={{
                            width: `${Math.min(d.utilizationPct, 100)}%`,
                          }}
                        />
                      </div>
                      <span className={cn("text-xs font-bold", meta.textClass)}>
                        {d.utilizationPct.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={meta.badgeVariant} dot>
                      {meta.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-muted)] tabular-nums">
                    {d.activeWells} / {d.wellCount}
                  </td>
                  <td className="px-4 py-3 text-left font-semibold text-[var(--color-text)] tabular-nums">
                    {d.projectedSafeDays} يوم
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-8 text-center text-sm text-[var(--color-muted)]"
                >
                  لا توجد مراكز مطابقة للتصفية الحالية
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SortableHeader({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-[var(--color-text)]",
        active && "font-bold text-[var(--color-navy)]",
      )}
    >
      <span>{label}</span>
      <ArrowDownUp size={12} aria-hidden="true" />
    </button>
  );
}
