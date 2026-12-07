"use client";

import { motion } from "framer-motion";
import { Timer, type LucideIcon } from "lucide-react";
import { useCountUp } from "~/lib/use-count-up";
import { cn } from "~/lib/utils";
import {
  COUNT_UP_DURATION_MS,
  formatElapsedClock,
} from "./irrigationSimulation";

export type StatTone = "navy" | "blue" | "emerald" | "amber";

const STAT_TONE_STYLES: Record<
  StatTone,
  { textClass: string; iconClass: string; boxShadow: string }
> = {
  navy: {
    textClass: "text-navy",
    iconClass: "text-slate-400",
    boxShadow: "0 4px 14px -5px rgba(0,0,0,0.05)",
  },
  blue: {
    textClass: "text-blue-600",
    iconClass: "text-slate-400",
    boxShadow: "0 4px 14px -5px rgba(37,99,235,0.2)",
  },
  emerald: {
    textClass: "text-emerald-600",
    iconClass: "text-emerald-400",
    boxShadow: "0 4px 14px -5px rgba(16,185,129,0)",
  },
  amber: {
    textClass: "text-amber-600",
    iconClass: "text-slate-400",
    boxShadow: "0 4px 14px -5px rgba(0,0,0,0.05)",
  },
};

export function AnimatedStatBox({
  icon: Icon,
  label,
  value,
  unit,
  tone = "navy",
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  unit: string;
  tone?: StatTone;
}) {
  const display = useCountUp(value, COUNT_UP_DURATION_MS, 0);
  const style = STAT_TONE_STYLES[tone];

  return (
    <motion.div
      animate={{ boxShadow: style.boxShadow }}
      className="flex min-w-0 flex-col gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition-all sm:p-4 md:p-5"
    >
      <Icon className={cn("h-4 w-4 sm:h-5 sm:w-5", style.iconClass)} />
      <div>
        <div
          className={cn(
            "text-xl font-bold tabular-nums sm:text-2xl",
            style.textClass,
          )}
        >
          {display.toLocaleString("ar-EG")}
        </div>
        <div className="text-[11px] text-slate-400 sm:text-xs">{unit}</div>
      </div>
      <div className="text-[11px] font-medium tracking-wider text-slate-500 uppercase sm:text-xs">
        {label}
      </div>
    </motion.div>
  );
}

export function TimerBox({ seconds }: { seconds: number }) {
  const { minutes, secs } = formatElapsedClock(seconds);

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:p-4 md:p-5">
      <div>
        <Timer className="h-4 w-4 text-slate-400 sm:h-5 sm:w-5" />
      </div>
      <div>
        <div className="text-navy font-mono text-xl font-bold tabular-nums sm:text-2xl">
          {minutes}:{secs}
        </div>
        <div className="text-[11px] text-slate-400 sm:text-xs">دقيقة:ثانية</div>
      </div>
      <div className="text-[11px] font-medium tracking-wider text-slate-500 uppercase sm:text-xs">
        الوقت المنقضي
      </div>
    </div>
  );
}
