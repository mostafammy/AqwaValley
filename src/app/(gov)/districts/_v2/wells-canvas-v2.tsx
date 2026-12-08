"use client";

import Link from "next/link";
import type { RefObject } from "react";
import {
  LayoutGrid,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "~/lib/utils";
import {
  computeDistrictExtractionRate,
  computeSafeYieldUtilizationPct,
  filterAndSortWells,
  getStatusCountsV2,
} from "./districts-v2-helpers";
import type {
  DistrictFilterState,
  DistrictWithWellsV2,
  WellSortKey,
  WellStatusFilter,
  WellViewMode,
  WellWithTelemetryV2,
} from "./types";
import { WellTileV2 } from "./well-tile-v2";
import { WellsTableV2 } from "./wells-table-v2";

interface WellsCanvasV2Props {
  title: string;
  district: DistrictWithWellsV2 | null;
  wells: WellWithTelemetryV2[];
  filter: DistrictFilterState;
  onFilterChange: (next: DistrictFilterState) => void;
  viewMode: WellViewMode;
  onViewModeChange: (mode: WellViewMode) => void;
  selectedWellId: string | null;
  onSelectWell: (id: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
}

const HOURS_PER_YEAR = 24 * 365;

export function WellsCanvasV2({
  title,
  district,
  wells,
  filter,
  onFilterChange,
  viewMode,
  onViewModeChange,
  selectedWellId,
  onSelectWell,
  searchInputRef,
}: WellsCanvasV2Props) {
  const counts = getStatusCountsV2(wells);
  const filteredWells = filterAndSortWells(wells, filter);
  const liveExtractionM3Hr = computeDistrictExtractionRate(wells);
  const annualizedExtractionM3Yr = liveExtractionM3Hr * HOURS_PER_YEAR;
  const safeYieldUtilPct = district
    ? computeSafeYieldUtilizationPct(
        annualizedExtractionM3Yr,
        district.safeYieldM3Yr,
      )
    : null;

  const avgLevelPct =
    district != null
      ? Math.round(district.avgLevelPct)
      : wells.length > 0
        ? Math.round(
            wells.reduce((sum, w) => sum + w.levelPct, 0) / wells.length,
          )
        : 0;

  const hasActiveFilters =
    filter.search.trim().length > 0 || filter.status !== "all";

  const statusPills: { key: WellStatusFilter; label: string; count: number }[] =
    [
      { key: "all", label: "الكل", count: counts.total },
      { key: "active", label: "نشط", count: counts.active },
      { key: "warning", label: "صيانة/مقيد", count: counts.warning },
      { key: "offline", label: "متوقف", count: counts.offline },
      { key: "alerts", label: "تنبيهات", count: counts.alerts },
    ];

  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-1 flex-col gap-5 rounded-[var(--radius-panel)] border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] sm:p-6"
    >
      {/* District Safe-Yield & Context Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--color-border)] pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-[var(--color-text)] sm:text-xl">
                {title}
              </h2>
              <span className="rounded-full bg-[var(--color-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                {counts.total} بئر
              </span>
              {counts.alerts > 0 && (
                <span className="rounded-full bg-[var(--color-danger-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-danger-text)] tabular-nums">
                  {counts.alerts} بئر بتنبيهات
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-medium text-[var(--color-text-muted)] tabular-nums">
              متوسط المنسوب: {avgLevelPct}% · السحب اللحظي:{" "}
              {liveExtractionM3Hr.toLocaleString("en-US", {
                maximumFractionDigits: 1,
              })}{" "}
              م³/س
              {district && (
                <>
                  {" "}
                  · الهبوط السنوي: {district.depletionRate} م/سنة
                  {district.baselineDepthM != null &&
                    ` · العمق المرجعي: ${district.baselineDepthM} م`}
                </>
              )}
            </p>
          </div>

          <Link
            href={district ? `/map?district=${district.dbId}` : "/map"}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-blue)] transition-colors duration-150 hover:border-[var(--color-blue)]/40 hover:bg-[var(--color-blue-light)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <MapIcon size={14} aria-hidden="true" />
            عرض على الخريطة
          </Link>
        </div>

        {/* Safe-Yield Utilization Bar (when district has safeYieldM3Yr) */}
        {district && safeYieldUtilPct !== null && district.safeYieldM3Yr && (
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)]/55 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--color-text)]">
                <ShieldCheck
                  size={14}
                  className={
                    safeYieldUtilPct > 100
                      ? "text-[var(--color-danger)]"
                      : safeYieldUtilPct >= 80
                        ? "text-[var(--color-warn)]"
                        : "text-[var(--color-teal)]"
                  }
                  aria-hidden="true"
                />
                استهلاك العطاء الآمن السنوي (تقديري)
              </span>
              <span className="font-bold text-[var(--color-text)] tabular-nums">
                {safeYieldUtilPct}%{" "}
                <span className="font-medium text-[var(--color-text-muted)]">
                  (الحد الآمن{" "}
                  {Math.round(district.safeYieldM3Yr).toLocaleString("en-US")}{" "}
                  م³/سنة)
                </span>
              </span>
            </div>
            <div
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-2)]"
              role="img"
              aria-label={`نسبة استهلاك العطاء الآمن ${safeYieldUtilPct} بالمائة`}
            >
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out"
                style={{
                  width: `${Math.min(100, safeYieldUtilPct)}%`,
                  backgroundColor:
                    safeYieldUtilPct > 100
                      ? "var(--color-danger)"
                      : safeYieldUtilPct >= 80
                        ? "var(--color-warn)"
                        : "var(--color-teal)",
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Sticky Search / Filter / Sort / View Command Bar */}
      <div className="sticky top-[calc(var(--topbar-height)+0.5rem)] z-20 flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-card)]/95 p-3 backdrop-blur-md">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 lg:max-w-xs">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[var(--color-text-muted)]"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={filter.search}
              onChange={(e) =>
                onFilterChange({ ...filter, search: e.target.value })
              }
              placeholder="ابحث باسم البئر أو رقمه..."
              aria-label="ابحث باسم البئر أو رقمه"
              className="min-h-[40px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/60 pr-9 pl-14 text-xs font-medium text-[var(--color-text)] placeholder:text-[var(--color-light-text)] focus:border-[var(--color-blue)] focus:bg-[var(--color-card)] focus:ring-2 focus:ring-[var(--color-blue)]/20 focus:outline-none"
            />
            {filter.search ? (
              <button
                type="button"
                onClick={() => onFilterChange({ ...filter, search: "" })}
                aria-label="مسح البحث"
                className="absolute top-1/2 left-2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-bg-2)] hover:text-[var(--color-text)]"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-text-muted)]"
              >
                /
              </kbd>
            )}
          </div>

          {/* Sort + View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="wells-sort-select">
              ترتيب الآبار
            </label>
            <select
              id="wells-sort-select"
              value={filter.sortBy}
              onChange={(e) =>
                onFilterChange({
                  ...filter,
                  sortBy: e.target.value as WellSortKey,
                })
              }
              className="min-h-[40px] cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/60 px-3 text-xs font-semibold text-[var(--color-text)] focus:border-[var(--color-blue)] focus:ring-2 focus:ring-[var(--color-blue)]/20 focus:outline-none"
            >
              <option value="critical">الأكثر حرجاً أولاً</option>
              <option value="level_asc">الأقل منسوباً</option>
              <option value="flow_desc">الأعلى تدفقاً</option>
              <option value="name">ترتيب أبجدي</option>
            </select>

            <div
              role="group"
              aria-label="طريقة العرض"
              className="inline-flex rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                onClick={() => onViewModeChange("grid")}
                className={cn(
                  "inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] px-2.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none",
                  viewMode === "grid"
                    ? "bg-[var(--color-card)] text-[var(--color-blue)] shadow-xs"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]",
                )}
              >
                <LayoutGrid size={13} aria-hidden="true" />
                شبكة
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "table"}
                onClick={() => onViewModeChange("table")}
                className={cn(
                  "inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] px-2.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none",
                  viewMode === "table"
                    ? "bg-[var(--color-card)] text-[var(--color-blue)] shadow-xs"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]",
                )}
              >
                <List size={13} aria-hidden="true" />
                جدول
              </button>
            </div>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div
          role="group"
          aria-label="تصفية حسب الحالة"
          className="flex flex-wrap items-center gap-1.5"
        >
          {statusPills.map((pill) => {
            const active = filter.status === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange({ ...filter, status: pill.key })}
                className={cn(
                  "inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-1 focus-visible:outline-none",
                  active
                    ? "border-[var(--color-blue)] bg-[var(--color-blue)] text-white"
                    : "border-[var(--color-border)] bg-[var(--color-bg)]/60 text-[var(--color-text-muted)] hover:border-[var(--color-border-2)] hover:text-[var(--color-text)]",
                )}
              >
                <span>{pill.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[var(--color-card)] text-[var(--color-text)]",
                  )}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wells Content */}
      {filteredWells.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-[var(--color-border-2)] bg-[var(--color-bg)]/40 py-14 text-center">
          <p className="text-sm font-bold text-[var(--color-text)]">
            {hasActiveFilters
              ? "لا توجد آبار مطابقة لمعايير البحث أو التصفية"
              : "لا توجد آبار مسجلة في هذا النطاق"}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() =>
                onFilterChange({
                  ...filter,
                  search: "",
                  status: "all",
                })
              }
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2 text-xs font-bold text-[var(--color-blue)] shadow-xs hover:bg-[var(--color-blue-light)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none"
            >
              <RotateCcw size={13} aria-hidden="true" />
              إعادة ضبط الفلاتر
            </button>
          )}
        </div>
      ) : viewMode === "table" ? (
        <WellsTableV2
          wells={filteredWells}
          selectedWellId={selectedWellId}
          onSelectWell={onSelectWell}
          showDistrictColumn={district === null}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
    </section>
  );
}
