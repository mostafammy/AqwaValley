"use client";

import { Activity, AlertTriangle, Droplets, Gauge } from "lucide-react";
import { cn } from "~/lib/utils";
import type { GovernorateSummary } from "./types";

interface GovernorateCommandStripProps {
  summary: GovernorateSummary;
  alertsFilterActive: boolean;
  onToggleAlertsFilter: () => void;
}

export function GovernorateCommandStrip({
  summary,
  alertsFilterActive,
  onToggleAlertsFilter,
}: GovernorateCommandStripProps) {
  const total = summary.totalWells || 1;
  const activePct = (summary.activeWells / total) * 100;
  const warningPct = (summary.warningWells / total) * 100;
  const offlinePct = (summary.offlineWells / total) * 100;
  const inactivePct = (summary.inactiveWells / total) * 100;

  return (
    <section
      aria-label="ملخص مؤشرات المحافظة"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
    >
      {/* 1. Network Health */}
      <div className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            صحة الشبكة
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-ok-bg)] text-[var(--color-ok-text)]">
            <Activity size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            {summary.activeWells}
          </span>
          <span className="text-sm font-semibold text-[var(--color-text-muted)]">
            / {summary.totalWells} بئر نشط
          </span>
        </div>
        <div
          className="mt-3 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--color-bg-2)]"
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
      </div>

      {/* 2. Live Extraction */}
      <div className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            إجمالي السحب اللحظي
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-blue-light)] text-[var(--color-blue)]">
            <Gauge size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            {summary.totalFlowRateM3Hr.toLocaleString("en-US", {
              maximumFractionDigits: 1,
            })}
          </span>
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            م³/س
          </span>
        </div>
        <p className="mt-3 text-[11px] font-medium text-[var(--color-text-muted)]">
          عبر {summary.districtCount} مراكز إدارية
        </p>
      </div>

      {/* 3. Aquifer Average Level */}
      <div className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            متوسط منسوب الخزان
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-teal-light)] text-[var(--color-teal)]">
            <Droplets size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            {Math.round(summary.avgLevelPct)}%
          </span>
          <span className="text-xs font-medium text-[var(--color-text-muted)]">
            من السعة المرجعية
          </span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-2)]">
          <div
            className="h-full rounded-full bg-[var(--color-blue)] transition-all duration-300"
            style={{
              width: `${Math.min(100, Math.max(0, summary.avgLevelPct))}%`,
            }}
          />
        </div>
      </div>

      {/* 4. Interactive Alerts Triage */}
      <button
        type="button"
        aria-pressed={alertsFilterActive}
        onClick={onToggleAlertsFilter}
        className={cn(
          "flex min-h-[108px] cursor-pointer flex-col justify-between rounded-[var(--radius-card)] border p-4 text-right shadow-[var(--shadow-card-resting)] transition-all duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2",
          alertsFilterActive
            ? "border-[var(--color-danger)] bg-[var(--color-danger-bg)]/40 shadow-[var(--shadow-card-hover)]"
            : "border-[var(--color-border)] bg-[var(--color-card)] hover:-translate-y-0.5 hover:border-[var(--color-border-2)] hover:shadow-[var(--shadow-card-hover)]",
        )}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            التنبيهات النشطة
          </span>
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg",
              summary.totalAlerts > 0
                ? "bg-[var(--color-danger-bg)] text-[var(--color-danger-text)]"
                : "bg-[var(--color-bg-2)] text-[var(--color-text-muted)]",
            )}
          >
            <AlertTriangle size={16} aria-hidden="true" />
          </span>
        </div>

        <div className="mt-2 flex w-full items-baseline justify-between gap-2 tabular-nums">
          <span
            className={cn(
              "text-2xl font-extrabold tracking-tight",
              summary.totalAlerts > 0
                ? "text-[var(--color-danger-text)]"
                : "text-[var(--color-text)]",
            )}
          >
            {summary.totalAlerts}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-bold",
              alertsFilterActive
                ? "bg-[var(--color-danger)] text-white"
                : "bg-[var(--color-bg)] text-[var(--color-text-muted)]",
            )}
          >
            {alertsFilterActive ? "تصفية مفعّلة" : "فرز الحرج"}
          </span>
        </div>

        <p className="mt-3 text-[11px] font-medium text-[var(--color-text-muted)]">
          {summary.offlineWells > 0
            ? `${summary.offlineWells} بئر متوقف يتطلب مراجعة`
            : "اضغط لتصفية الآبار ذات التنبيهات"}
        </p>
      </button>
    </section>
  );
}
