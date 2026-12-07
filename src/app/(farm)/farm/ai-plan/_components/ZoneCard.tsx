"use client";

import { motion } from "framer-motion";
import { Calendar, Droplets, Leaf } from "lucide-react";
import { Card, CardBody } from "~/app/_components/UI/Card";
import { variants } from "~/lib/motion";
import { cn } from "~/lib/utils";
import type { PlanZone } from "./ai-plan.types";
import {
  DEFAULT_TARGET_MOISTURE_PCT,
  formatCubicMeters,
  getZoneColor,
  getZoneConfidence,
} from "./ai-plan.utils";
import { ConfidenceBadge } from "./ConfidenceRing";

function MoistureBar({
  label,
  current,
  target,
  color,
}: {
  label: string;
  current: number;
  target: number;
  color: string;
}) {
  const pct = Math.min(100, current);
  const tPct = Math.min(100, target);
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm font-medium">
        <span className="text-slate-600">{label}</span>
        <span style={{ color }} className="tabular-nums">
          {current}% <span className="text-slate-400">/ هدف {target}%</span>
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-slate-100">
        <div
          className="absolute top-0 bottom-0 w-px bg-slate-300"
          style={{ left: `${tPct}%` }}
        />
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

export function ZoneCard({ zone, idx }: { zone: PlanZone; idx: number }) {
  const color = getZoneColor(idx);
  const recommendedLitres = zone.recommendedLitres ?? 0;
  const inactive = recommendedLitres === 0;
  const litresCubic = formatCubicMeters(recommendedLitres);

  return (
    <motion.div
      custom={idx}
      variants={variants.zoneCard}
      initial="hidden"
      animate="show"
      exit="exit"
    >
      <Card
        className={cn(
          "overflow-hidden transition-all hover:shadow-md",
          inactive && "opacity-60",
        )}
      >
        <CardBody className="p-4 sm:p-5 md:p-6">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: `${color}15` }}
              >
                <Leaf className="h-5 w-5" style={{ color }} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold tracking-widest text-slate-500 sm:text-xs">
                  منطقة {zone.zoneId ?? idx + 1}
                </div>
                <div className="text-navy truncate text-base leading-tight font-semibold sm:text-lg">
                  {zone.cropType}
                </div>
                <div className="truncate text-xs text-slate-500 sm:text-sm">
                  {zone.growthStage}
                </div>
              </div>
            </div>
            {!inactive && (
              <div className="shrink-0">
                <ConfidenceBadge level={getZoneConfidence(zone.confidence)} />
              </div>
            )}
          </div>

          {!inactive ? (
            <>
              <div className="my-4 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-y border-slate-100 py-3 sm:my-5 sm:flex-nowrap sm:gap-2 sm:py-4">
                <span
                  className="text-3xl font-semibold tabular-nums sm:text-4xl"
                  style={{ color }}
                >
                  {litresCubic}
                </span>
                <span className="text-base font-medium text-slate-400 sm:text-xl">
                  م³
                </span>
                <span className="text-xs text-slate-400 sm:ml-auto sm:text-sm">
                  ({recommendedLitres.toLocaleString("ar-EG")} ل)
                </span>
                <Droplets
                  className="h-7 w-7 shrink-0 sm:h-8 sm:w-8"
                  style={{ color }}
                />
              </div>

              {zone.soilMoistureNow !== undefined && (
                <MoistureBar
                  label="رطوبة التربة الحالية"
                  current={zone.soilMoistureNow}
                  target={zone.targetMoisture ?? DEFAULT_TARGET_MOISTURE_PCT}
                  color={color}
                />
              )}
            </>
          ) : (
            <div className="my-6 rounded-2xl border border-dashed border-slate-200 py-5 text-center text-sm font-medium text-slate-400 sm:my-8 sm:py-6">
              لا يحتاج ري اليوم
            </div>
          )}

          {!inactive && (
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 text-xs sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-4 sm:text-sm">
              <div className="flex min-w-0 items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4 shrink-0" />
                <span className="truncate">{zone.scheduledAt ?? "—"}</span>
              </div>
              {zone.notes && (
                <div
                  className="max-w-full truncate text-right text-xs text-slate-500 sm:max-w-[55%] sm:text-sm"
                  title={zone.notes}
                >
                  {zone.notes}
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>
    </motion.div>
  );
}
