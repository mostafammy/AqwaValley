"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Radio, Activity } from "lucide-react";
import { cn } from "~/lib/utils";
import {
  computeBulletGaugeMetrics,
  getWellCode,
  VALVE_STATE_META,
  WELL_STATUS_META,
} from "./districts-v2-helpers";
import type { WellWithTelemetryV2 } from "./types";

interface WellTileV2Props {
  well: WellWithTelemetryV2;
  isSelected?: boolean;
  onClick: () => void;
}

export function WellTileV2({
  well,
  isSelected = false,
  onClick,
}: WellTileV2Props) {
  const code = getWellCode(well.name);
  const statusMeta = WELL_STATUS_META[well.status];
  const valveMeta = VALVE_STATE_META[well.valveState];
  const gauge = computeBulletGaugeMetrics(
    well.levelPct,
    well.warningThresholdPct,
    well.criticalThresholdPct,
  );

  const gaugeFillColor =
    gauge.zone === "critical"
      ? "var(--color-danger)"
      : gauge.zone === "warning"
        ? "var(--color-warn)"
        : "var(--color-blue)";

  const isOffline = well.status === "offline";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      className="group block h-full w-full cursor-pointer text-right outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2 rounded-[var(--radius-card)]"
    >
      <motion.div
        layoutId={`v2-well-card-${well.id}`}
        transition={{
          layout: {
            type: "spring",
            stiffness: 260,
            damping: 30,
            mass: 0.85,
          },
        }}
        className={cn(
          "relative flex h-full min-h-[172px] w-full flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border p-4 shadow-[var(--shadow-card-resting)] will-change-transform transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:shadow-[var(--shadow-card-hover)]",
          isSelected
            ? "border-[var(--color-blue)] bg-[var(--color-blue-light)]/40 ring-1 ring-[var(--color-blue)]"
            : isOffline
              ? "border-[var(--color-danger)]/35 bg-[var(--color-danger-bg)]/20"
              : "border-[var(--color-border)] bg-[var(--color-card)] group-hover:border-[var(--color-border-2)]",
        )}
      >
      {/* Header: Code + Name + Status Pill */}
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-sm font-extrabold tracking-tight text-[var(--color-text)] tabular-nums"
            aria-hidden="true"
          >
            {code}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-[var(--color-text)]">
              {well.name}
            </h3>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                  statusMeta.badgeClass,
                )}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: statusMeta.dotColor }}
                />
                {statusMeta.label}
              </span>
            </div>
          </div>
        </div>

        {well.alertCount > 0 && (
          <span
            aria-label={`${well.alertCount} تنبيهات نشطة`}
            className="flex shrink-0 items-center gap-1 rounded-full border border-[var(--color-danger)]/30 bg-[var(--color-danger-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-danger-text)] tabular-nums"
          >
            <AlertTriangle size={11} aria-hidden="true" />
            {well.alertCount}
          </span>
        )}
      </div>

      {/* Honest Aquifer Bullet Gauge */}
      <div className="mt-4 w-full space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="text-[var(--color-text-muted)]">منسوب المياه</span>
          <span
            className={cn(
              "font-bold tabular-nums",
              gauge.zone === "critical"
                ? "text-[var(--color-danger-text)]"
                : gauge.zone === "warning"
                  ? "text-[var(--color-warn-text)]"
                  : "text-[var(--color-text)]",
            )}
          >
            {Math.round(gauge.clampedLevelPct)}%
          </span>
        </div>

        <div
          className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-2)]"
          role="img"
          aria-label={`منسوب البئر ${Math.round(gauge.clampedLevelPct)} بالمائة`}
        >
          {/* Qualitative threshold zones */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 bg-[var(--color-danger)]/15"
            style={{ width: `${gauge.criticalPct}%` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 bg-[var(--color-warn)]/15"
            style={{
              right: `${gauge.criticalPct}%`,
              width: `${Math.max(0, gauge.warningPct - gauge.criticalPct)}%`,
            }}
          />

          {/* Current level fill */}
          <div
            className="relative z-10 h-full rounded-full transition-[width] duration-300 ease-out"
            style={{
              width: `${gauge.clampedLevelPct}%`,
              backgroundColor: gaugeFillColor,
            }}
          />

          {/* Threshold markers */}
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 z-20 w-[1.5px] bg-[var(--color-danger)]/70"
            style={{ right: `${gauge.criticalPct}%` }}
          />
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 z-20 w-[1.5px] bg-[var(--color-warn)]/70"
            style={{ right: `${gauge.warningPct}%` }}
          />
        </div>
      </div>

      {/* Footer: Flow / Target + Valve + Sensor */}
      <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-[11px]">
        <div className="flex items-center gap-1 font-semibold text-[var(--color-text)] tabular-nums">
          <Activity
            size={12}
            className="text-[var(--color-blue)]"
            aria-hidden="true"
          />
          <span>
            {well.flowRate ?? "—"}
            {well.targetFlowRateM3Hr != null && (
              <span className="text-[var(--color-text-muted)]">
                /{well.targetFlowRateM3Hr}
              </span>
            )}{" "}
            <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
              م³/س
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
              valveMeta.toneClass,
            )}
          >
            {valveMeta.label}
          </span>
          <span
            title={well.hasSensor ? "مستشعر IoT متصل" : "قراءة يدوية"}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
              well.hasSensor
                ? "bg-[var(--color-ok-bg)]/70 text-[var(--color-ok-text)]"
                : "bg-[var(--color-bg)] text-[var(--color-text-muted)]",
            )}
          >
            <Radio size={10} aria-hidden="true" />
            {well.hasSensor ? "حي" : "يدوي"}
          </span>
        </div>
      </div>
      </motion.div>
    </button>
  );
}
