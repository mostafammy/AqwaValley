"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ChevronDown, MapPin, Search, X } from "lucide-react";
import { cn } from "~/lib/utils";
import {
  computeBulletGaugeMetrics,
  filterAndSortWells,
  getStatusCountsV2,
} from "./districts-v2-helpers";
import type {
  DistrictFilterState,
  DistrictWithWellsV2,
  WellStatusFilter,
} from "./types";
import { WellTileV2 } from "./well-tile-v2";

interface MobileDistrictAccordionV2Props {
  districts: DistrictWithWellsV2[];
  selectedKey: string;
  onSelect: (key: string) => void;
  filter: DistrictFilterState;
  onFilterChange: (next: DistrictFilterState) => void;
  selectedWellId: string | null;
  onSelectWell: (id: string) => void;
}

const MOBILE_FILTER_PILLS: { key: WellStatusFilter; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "alerts", label: "تنبيهات" },
  { key: "offline", label: "متوقف" },
  { key: "warning", label: "صيانة/مقيد" },
  { key: "active", label: "نشط" },
];

export function MobileDistrictAccordionV2({
  districts,
  selectedKey,
  onSelect,
  filter,
  onFilterChange,
  selectedWellId,
  onSelectWell,
}: MobileDistrictAccordionV2Props) {
  const [openDistrictId, setOpenDistrictId] = useState<string | null>(() =>
    selectedKey === "all" ? (districts[0]?.dbId ?? null) : selectedKey || null,
  );

  useEffect(() => {
    if (selectedKey && selectedKey !== "all") {
      setOpenDistrictId(selectedKey);
    } else if (selectedKey === "all") {
      const firstWithMatches = districts.find(
        (d) => filterAndSortWells(d.wells, filter).length > 0,
      );
      setOpenDistrictId(firstWithMatches?.dbId ?? districts[0]?.dbId ?? null);
    }
  }, [selectedKey, districts, filter]);

  return (
    <div className="flex flex-col gap-3">
      {/* Compact Mobile Search & Quick Status Pills */}
      <div className="space-y-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)] p-3">
        <div className="relative">
          <Search
            size={14}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <input
            type="search"
            value={filter.search}
            onChange={(e) =>
              onFilterChange({ ...filter, search: e.target.value })
            }
            placeholder="ابحث باسم البئر..."
            aria-label="ابحث باسم البئر"
            className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/60 pr-9 pl-9 text-xs font-medium text-[var(--color-text)] placeholder:text-[var(--color-light-text)] focus:border-[var(--color-blue)] focus:outline-none"
          />
          {filter.search && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filter, search: "" })}
              aria-label="مسح البحث"
              className="absolute top-1/2 left-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--color-text-muted)]"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MOBILE_FILTER_PILLS.map((pill) => {
            const active = filter.status === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange({ ...filter, status: pill.key })}
                className={cn(
                  "min-h-[36px] rounded-full border px-3 text-xs font-bold transition-colors",
                  active
                    ? "border-[var(--color-blue)] bg-[var(--color-blue)] text-white"
                    : "border-[var(--color-border)] bg-[var(--color-bg)]/60 text-[var(--color-text-muted)]",
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion Items */}
      {districts.map((district) => {
        const isOpen = district.dbId === openDistrictId;
        const counts = getStatusCountsV2(district.wells);
        const filteredWells = filterAndSortWells(district.wells, filter);
        const gauge = computeBulletGaugeMetrics(
          district.avgLevelPct,
          district.warningThresholdPct,
          district.criticalThresholdPct,
        );

        const total = district.totalWells || 1;
        const activePct = (counts.active / total) * 100;
        const warningPct = (counts.warning / total) * 100;
        const offlinePct = (counts.offline / total) * 100;
        const inactivePct = (counts.inactive / total) * 100;

        return (
          <div
            key={district.dbId}
            id={`mobile-${district.id}`}
            className={cn(
              "overflow-hidden rounded-[var(--radius-card)] border bg-[var(--color-card)] transition-colors",
              isOpen
                ? "border-[var(--color-blue)] shadow-[var(--shadow-card-hover)]"
                : "border-[var(--color-border)]",
            )}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => {
                if (isOpen) {
                  setOpenDistrictId(null);
                } else {
                  setOpenDistrictId(district.dbId);
                  onSelect(district.dbId);
                }
              }}
              className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-2 p-3.5 text-right focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none focus-visible:ring-inset"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <div
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                    isOpen
                      ? "border-[var(--color-blue)]/25 bg-[var(--color-blue-light)] text-[var(--color-blue)]"
                      : "border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]",
                  )}
                >
                  <MapPin size={17} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "truncate text-sm font-bold",
                        isOpen
                          ? "text-[var(--color-blue)]"
                          : "text-[var(--color-text)]",
                      )}
                    >
                      {district.name}
                    </span>
                    {district.alertCount > 0 && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                          counts.offline > 0
                            ? "border-[var(--color-danger)]/30 bg-[var(--color-danger-bg)] text-[var(--color-danger-text)]"
                            : "border-[var(--color-warn)]/30 bg-[var(--color-warn-bg)] text-[var(--color-warn-text)]",
                        )}
                      >
                        <AlertTriangle size={10} aria-hidden="true" />
                        {district.alertCount}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-[var(--color-text-muted)] tabular-nums">
                    <span>{district.totalWells} بئر</span>
                    <span>·</span>
                    <span className="text-[var(--color-ok-text)]">
                      {counts.active} نشط
                    </span>
                    {counts.offline > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-[var(--color-danger-text)]">
                          {counts.offline} متوقف
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <ChevronDown
                size={18}
                aria-hidden="true"
                className={cn(
                  "shrink-0 text-[var(--color-text-muted)] transition-transform duration-200",
                  isOpen && "rotate-180",
                )}
              />
            </button>

            {/* Segmented Status Bar */}
            <div
              className="mx-3.5 mb-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-[var(--color-bg-2)]"
              aria-hidden="true"
            >
              {activePct > 0 && (
                <div
                  className="h-full bg-[var(--color-ok)]"
                  style={{ width: `${activePct}%` }}
                />
              )}
              {warningPct > 0 && (
                <div
                  className="h-full bg-[var(--color-warn)]"
                  style={{ width: `${warningPct}%` }}
                />
              )}
              {offlinePct > 0 && (
                <div
                  className="h-full bg-[var(--color-danger)]"
                  style={{ width: `${offlinePct}%` }}
                />
              )}
              {inactivePct > 0 && (
                <div
                  className="h-full bg-[var(--color-light-text)]"
                  style={{ width: `${inactivePct}%` }}
                />
              )}
            </div>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="overflow-hidden border-t border-[var(--color-border)]"
                >
                  <div className="space-y-3 p-3.5">
                    {/* Mini District Summary */}
                    <div className="grid grid-cols-3 gap-2 rounded-[var(--radius-md)] bg-[var(--color-bg)]/70 p-2.5 text-center tabular-nums">
                      <div>
                        <span className="block text-[10px] font-bold text-[var(--color-text-muted)]">
                          متوسط المنسوب
                        </span>
                        <span
                          className={cn(
                            "text-sm font-extrabold",
                            gauge.zone === "critical"
                              ? "text-[var(--color-danger-text)]"
                              : gauge.zone === "warning"
                                ? "text-[var(--color-warn-text)]"
                                : "text-[var(--color-text)]",
                          )}
                        >
                          {Math.round(district.avgLevelPct)}%
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-[var(--color-text-muted)]">
                          معدل الهبوط
                        </span>
                        <span className="text-sm font-extrabold text-[var(--color-text)]">
                          {district.depletionRate}{" "}
                          <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
                            م/سنة
                          </span>
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-[var(--color-text-muted)]">
                          التنبيهات
                        </span>
                        <span className="text-sm font-extrabold text-[var(--color-text)]">
                          {district.alertCount}
                        </span>
                      </div>
                    </div>

                    {filteredWells.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[var(--color-border-2)] py-6 text-center text-xs font-medium text-[var(--color-text-muted)]">
                        لا توجد آبار مطابقة في هذا المركز
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {filteredWells.map((well) => (
                          <WellTileV2
                            key={well.id}
                            well={well}
                            isSelected={well.id === selectedWellId}
                            onClick={() => onSelectWell(well.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
