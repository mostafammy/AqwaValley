"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Layers, MapPin } from "lucide-react";
import { cn } from "~/lib/utils";
import {
  computeBulletGaugeMetrics,
  computeGovernorateSummary,
  getStatusCountsV2,
} from "./districts-v2-helpers";
import type { DistrictWithWellsV2 } from "./types";

interface CenterListV2Props {
  districts: DistrictWithWellsV2[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

export function CenterListV2({
  districts,
  selectedKey,
  onSelect,
}: CenterListV2Props) {
  const summary = computeGovernorateSummary(districts);
  const isAllSelected = selectedKey === "all";

  return (
    <div
      role="tablist"
      aria-label="المراكز الإدارية"
      className="flex w-full flex-col gap-2.5"
    >
      {/* Pinned All-Governorate Tab */}
      <button
        id="all"
        type="button"
        role="tab"
        aria-selected={isAllSelected}
        onClick={() => onSelect("all")}
        className={cn(
          "relative flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-card)] border p-4 text-right transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2",
          isAllSelected
            ? "border-[var(--color-blue)] bg-[var(--color-blue-light)]/60 shadow-[var(--shadow-card-hover)]"
            : "border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-border-2)] hover:bg-[var(--color-bg)]/60",
        )}
      >
        {isAllSelected && (
          <motion.span
            layoutId="v2-active-district-bar"
            aria-hidden="true"
            className="absolute top-3 right-0 bottom-3 w-1 rounded-l-full bg-[var(--color-blue)]"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}

        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
              isAllSelected
                ? "border-[var(--color-blue)]/25 bg-[var(--color-card)] text-[var(--color-blue)]"
                : "border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]",
            )}
          >
            <Layers size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span
              className={cn(
                "block truncate text-sm font-bold",
                isAllSelected
                  ? "text-[var(--color-blue)]"
                  : "text-[var(--color-text)]",
              )}
            >
              كل المراكز (نظرة المحافظة)
            </span>
            <span className="mt-0.5 block text-[11px] font-medium text-[var(--color-text-muted)] tabular-nums">
              {summary.totalWells} بئر · متوسط {Math.round(summary.avgLevelPct)}%
            </span>
          </div>
        </div>

        {summary.totalAlerts > 0 && (
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-[var(--color-danger)]/25 bg-[var(--color-danger-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-danger-text)] tabular-nums">
            <AlertTriangle size={11} aria-hidden="true" />
            {summary.totalAlerts}
          </span>
        )}
      </button>

      {/* Per-District Tabs */}
      {districts.map((d) => {
        const isActive = d.dbId === selectedKey;
        const counts = getStatusCountsV2(d.wells);
        const total = d.totalWells || 1;
        const activePct = (counts.active / total) * 100;
        const warningPct = (counts.warning / total) * 100;
        const offlinePct = (counts.offline / total) * 100;
        const inactivePct = (counts.inactive / total) * 100;
        const gauge = computeBulletGaugeMetrics(
          d.avgLevelPct,
          d.warningThresholdPct,
          d.criticalThresholdPct,
        );

        return (
          <button
            key={d.dbId}
            id={d.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(d.dbId)}
            className={cn(
              "relative flex min-h-[44px] w-full cursor-pointer flex-col gap-3 rounded-[var(--radius-card)] border p-4 text-right transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2",
              isActive
                ? "border-[var(--color-blue)] bg-[var(--color-blue-light)]/50 shadow-[var(--shadow-card-hover)]"
                : "border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-border-2)] hover:bg-[var(--color-bg)]/60",
            )}
          >
            {isActive && (
              <motion.span
                layoutId="v2-active-district-bar"
                aria-hidden="true"
                className="absolute top-3 right-0 bottom-3 w-1 rounded-l-full bg-[var(--color-blue)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}

            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                    isActive
                      ? "border-[var(--color-blue)]/25 bg-[var(--color-card)] text-[var(--color-blue)]"
                      : "border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]",
                  )}
                >
                  <MapPin size={17} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span
                    className={cn(
                      "block truncate text-[15px] font-bold tracking-tight",
                      isActive
                        ? "text-[var(--color-blue)]"
                        : "text-[var(--color-text)]",
                    )}
                  >
                    {d.name}
                  </span>
                  <span className="block text-[11px] font-medium text-[var(--color-text-muted)] tabular-nums">
                    منسوب{" "}
                    <strong
                      className={cn(
                        "font-bold",
                        gauge.zone === "critical"
                          ? "text-[var(--color-danger-text)]"
                          : gauge.zone === "warning"
                            ? "text-[var(--color-warn-text)]"
                            : "text-[var(--color-text)]",
                      )}
                    >
                      {Math.round(d.avgLevelPct)}%
                    </strong>{" "}
                    · هبوط {d.depletionRate} م/سنة
                  </span>
                </div>
              </div>

              {d.alertCount > 0 && (
                <span
                  className={cn(
                    "flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums",
                    counts.offline > 0
                      ? "border-[var(--color-danger)]/30 bg-[var(--color-danger-bg)] text-[var(--color-danger-text)]"
                      : "border-[var(--color-warn)]/30 bg-[var(--color-warn-bg)] text-[var(--color-warn-text)]",
                  )}
                >
                  <AlertTriangle size={11} aria-hidden="true" />
                  {d.alertCount}
                </span>
              )}
            </div>

            {/* Segmented Operational Bar */}
            <div
              className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--color-bg-2)]"
              aria-hidden="true"
            >
              {activePct > 0 && (
                <div
                  className="h-full rounded-sm bg-[var(--color-ok)]"
                  style={{ width: `${activePct}%` }}
                />
              )}
              {warningPct > 0 && (
                <div
                  className="h-full rounded-sm bg-[var(--color-warn)]"
                  style={{ width: `${warningPct}%` }}
                />
              )}
              {offlinePct > 0 && (
                <div
                  className="h-full rounded-sm bg-[var(--color-danger)]"
                  style={{ width: `${offlinePct}%` }}
                />
              )}
              {inactivePct > 0 && (
                <div
                  className="h-full rounded-sm bg-[var(--color-light-text)]"
                  style={{ width: `${inactivePct}%` }}
                />
              )}
            </div>

            {/* Operational Breakdown */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
              <span className="flex items-center gap-1 text-[var(--color-ok-text)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-ok)]" />
                {counts.active} نشط
              </span>
              {counts.warning > 0 && (
                <span className="flex items-center gap-1 text-[var(--color-warn-text)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-warn)]" />
                  {counts.warning} صيانة/مقيد
                </span>
              )}
              {counts.offline > 0 && (
                <span className="flex items-center gap-1 text-[var(--color-danger-text)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-danger)]" />
                  {counts.offline} متوقف
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
