"use client";

import { motion } from "framer-motion";
import { useId } from "react";
import { springs } from "~/lib/motion";
import type { ConfidenceLevel } from "./ai-plan.types";
import { DEFAULT_CONFIDENCE_PCT, getSafeConfidence } from "./ai-plan.utils";

const CONFIDENCE_BADGE_CONFIG: Record<
  ConfidenceLevel,
  { label: string; bg: string; dot: string }
> = {
  HIGH: { label: "عالية", bg: "badge-ok", dot: "bg-teal" },
  MEDIUM: { label: "متوسطة", bg: "badge-warn", dot: "bg-sand" },
  LOW: { label: "منخفضة", bg: "badge-danger", dot: "bg-danger" },
};

const RING_RADIUS = 46;

export function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  const cfg = CONFIDENCE_BADGE_CONFIG[level];
  return (
    <span
      className={`badge ${cfg.bg} px-2.5 py-1 text-[10px] font-semibold sm:px-4 sm:text-sm`}
    >
      <span className={`badge-dot ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function ConfidenceRing({
  value = DEFAULT_CONFIDENCE_PCT,
}: {
  value?: number;
}) {
  const gradientId = useId();
  const circ = 2 * Math.PI * RING_RADIUS;
  const boundedValue = getSafeConfidence(value);
  const offset = circ - (boundedValue / 100) * circ;

  return (
    <motion.div
      className="relative h-24 w-24 shrink-0 md:h-32 md:w-32"
      animate={{ scale: [1, 1.05, 0.98, 1.02, 1] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
    >
      <motion.div
        className="border-teal/40 absolute inset-0 rounded-full border-2"
        animate={{ scale: [1, 1.6], opacity: [0.4, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
      />
      <svg
        className="relative z-10 h-full w-full -rotate-90"
        viewBox="0 0 100 100"
      >
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="9"
        />
        <motion.circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDashoffset={offset}
          strokeDasharray={circ}
          animate={{ strokeDashoffset: offset }}
          transition={springs.floaty}
        />
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center">
        <span className="text-navy text-3xl leading-none font-semibold md:text-4xl">
          {boundedValue}%
        </span>
        <span className="mt-1 text-xs font-medium tracking-widest text-slate-500">
          مستوى الثقة
        </span>
      </div>
    </motion.div>
  );
}
