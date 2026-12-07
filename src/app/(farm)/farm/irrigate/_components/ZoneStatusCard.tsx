"use client";

import { motion } from "framer-motion";
import { CheckCircle, Leaf } from "lucide-react";
import { springs } from "~/lib/motion";
import { useCountUp } from "~/lib/use-count-up";
import { cn } from "~/lib/utils";
import type { IrrigationZone } from "~/server/services/irrigation/schemas";
import {
  computeZoneProgress,
  COUNT_UP_DURATION_MS,
  getZoneColor,
  LITERS_PER_CUBIC_METER,
} from "./irrigationSimulation";

export type IrrigateZoneItem = Pick<
  IrrigationZone,
  "cropType" | "recommendedLitres"
> & {
  zoneId?: string;
};

export function ZoneStatusCard({
  zone,
  idx,
  running,
  litersPumped,
  totalLiters,
}: {
  zone: IrrigateZoneItem;
  idx: number;
  running: boolean;
  litersPumped: number;
  totalLiters: number;
}) {
  const color = getZoneColor(idx);
  const { inactive, zonePumped, zonePct, isDone } = computeZoneProgress({
    recommendedLitres: zone.recommendedLitres,
    litersPumped,
    totalLiters,
  });

  const animatedPumped = useCountUp(zonePumped, COUNT_UP_DURATION_MS, 0);

  return (
    <motion.div
      layout
      animate={{
        scale: running && !isDone ? 1.02 : 1,
        boxShadow:
          running && !isDone
            ? "0 10px 25px -5px rgba(59, 130, 246, 0.15)"
            : "0 1px 3px rgba(0,0,0,0.05)",
      }}
      transition={springs.floaty}
      className={cn(
        "relative flex flex-col gap-3 rounded-2xl border p-4 sm:gap-4 sm:p-5",
        inactive
          ? "border-gray-100 bg-gray-50 opacity-50"
          : isDone
            ? "border-emerald-200 bg-emerald-50"
            : running
              ? "border-blue-200 bg-white"
              : "border-slate-100 bg-white",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl"
            style={{ backgroundColor: `${color}15` }}
          >
            <Leaf className="h-5 w-5" style={{ color }} />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
              منطقة {zone.zoneId ?? idx + 1}
            </div>
            <div className="text-navy truncate text-sm font-semibold sm:text-base">
              {zone.cropType}
            </div>
          </div>
        </div>

        {!inactive &&
          (isDone ? (
            <CheckCircle className="h-5 w-5 shrink-0 text-emerald-500" />
          ) : running ? (
            <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-blue-600 sm:text-xs">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />
              يعمل
            </span>
          ) : (
            <span className="shrink-0 text-[11px] text-slate-400 sm:text-xs">
              جاهز
            </span>
          ))}
      </div>

      {inactive ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-3 text-center text-xs text-slate-400 sm:text-sm">
          لا يحتاج ري
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-slate-500 sm:text-xs">
              <span>{animatedPumped.toLocaleString("ar-EG")} ل</span>
              <span>{zone.recommendedLitres.toLocaleString("ar-EG")} ل</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className={cn(
                  "h-full rounded-full",
                  running && !isDone && "progress-water",
                )}
                animate={{ width: `${zonePct}%` }}
                transition={springs.floaty}
                style={{
                  background: isDone ? "#10b981" : color,
                }}
              />
            </div>
          </div>

          <div className="flex items-baseline gap-1">
            <span
              className="text-xl font-bold tabular-nums sm:text-2xl"
              style={{ color }}
            >
              {(zone.recommendedLitres / LITERS_PER_CUBIC_METER).toFixed(1)}
            </span>
            <span className="text-[11px] text-slate-400 sm:text-sm">
              م³ مخطط
            </span>
          </div>
        </>
      )}
    </motion.div>
  );
}
