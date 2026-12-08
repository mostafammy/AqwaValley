"use client";

import { AlertTriangle, Radio } from "lucide-react";
import { cn } from "~/lib/utils";
import {
  computeBulletGaugeMetrics,
  getWellCode,
  VALVE_STATE_META,
  WELL_STATUS_META,
} from "./districts-v2-helpers";
import type { WellWithTelemetryV2 } from "./types";

interface WellsTableV2Props {
  wells: WellWithTelemetryV2[];
  selectedWellId: string | null;
  onSelectWell: (id: string) => void;
  showDistrictColumn?: boolean;
}

export function WellsTableV2({
  wells,
  selectedWellId,
  onSelectWell,
  showDistrictColumn = true,
}: WellsTableV2Props) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)]">
      <table className="w-full border-collapse text-right text-xs">
        <thead>
          <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]/70 text-[11px] font-bold text-[var(--color-text-muted)]">
            <th className="px-3.5 py-3">البئر</th>
            {showDistrictColumn && <th className="px-3 py-3">المركز</th>}
            <th className="px-3 py-3">الحالة</th>
            <th className="px-3 py-3">المنسوب</th>
            <th className="px-3 py-3">التدفق / المستهدف</th>
            <th className="px-3 py-3">الصمام</th>
            <th className="px-3 py-3">العمق</th>
            <th className="px-3 py-3">المستشعر</th>
            <th className="px-3 py-3">التنبيهات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {wells.map((well) => {
            const code = getWellCode(well.name);
            const statusMeta = WELL_STATUS_META[well.status];
            const valveMeta = VALVE_STATE_META[well.valveState];
            const gauge = computeBulletGaugeMetrics(
              well.levelPct,
              well.warningThresholdPct,
              well.criticalThresholdPct,
            );
            const isSelected = well.id === selectedWellId;
            const gaugeColor =
              gauge.zone === "critical"
                ? "var(--color-danger)"
                : gauge.zone === "warning"
                  ? "var(--color-warn)"
                  : "var(--color-blue)";

            return (
              <tr
                key={well.id}
                onClick={() => onSelectWell(well.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectWell(well.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-pressed={isSelected}
                className={cn(
                  "cursor-pointer transition-colors duration-150 outline-none focus-visible:bg-[var(--color-blue-light)]/50 focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-inset",
                  isSelected
                    ? "bg-[var(--color-blue-light)]/50"
                    : "hover:bg-[var(--color-bg)]/60",
                )}
              >
                <td className="px-3.5 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[11px] font-extrabold text-[var(--color-text)] tabular-nums">
                      {code}
                    </span>
                    <span className="font-bold text-[var(--color-text)]">
                      {well.name}
                    </span>
                  </div>
                </td>
                {showDistrictColumn && (
                  <td className="px-3 py-3 font-medium text-[var(--color-text-muted)]">
                    {well.districtName}
                  </td>
                )}
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                      statusMeta.badgeClass,
                    )}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: statusMeta.dotColor }}
                    />
                    {statusMeta.label}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex min-w-[96px] items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-bg-2)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${gauge.clampedLevelPct}%`,
                          backgroundColor: gaugeColor,
                        }}
                      />
                    </div>
                    <span className="font-bold text-[var(--color-text)] tabular-nums">
                      {Math.round(gauge.clampedLevelPct)}%
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3 font-semibold text-[var(--color-text)] tabular-nums">
                  {well.flowRate ?? "—"}
                  {well.targetFlowRateM3Hr != null && (
                    <span className="text-[var(--color-text-muted)]">
                      {" "}
                      / {well.targetFlowRateM3Hr}
                    </span>
                  )}{" "}
                  <span className="text-[10px] font-normal text-[var(--color-text-muted)]">
                    م³/س
                  </span>
                </td>
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                      valveMeta.toneClass,
                    )}
                  >
                    {valveMeta.label}
                  </span>
                </td>
                <td className="px-3 py-3 font-medium text-[var(--color-text-muted)] tabular-nums">
                  {well.depthM != null ? `${well.depthM} م` : "—"}
                </td>
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium",
                      well.hasSensor
                        ? "bg-[var(--color-ok-bg)]/70 text-[var(--color-ok-text)]"
                        : "bg-[var(--color-bg)] text-[var(--color-text-muted)]",
                    )}
                  >
                    <Radio size={11} aria-hidden="true" />
                    {well.hasSensor ? "حي" : "يدوي"}
                  </span>
                </td>
                <td className="px-3 py-3">
                  {well.alertCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-danger-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-danger-text)] tabular-nums">
                      <AlertTriangle size={11} aria-hidden="true" />
                      {well.alertCount}
                    </span>
                  ) : (
                    <span className="text-[var(--color-text-muted)]">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
