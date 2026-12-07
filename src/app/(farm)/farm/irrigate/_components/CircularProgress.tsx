"use client";

import { AnimatePresence, motion, useSpring } from "framer-motion";
import { CheckCircle } from "lucide-react";
import { useEffect } from "react";
import { springs } from "~/lib/motion";
import { useCountUp } from "~/lib/use-count-up";
import { COUNT_UP_DURATION_MS } from "./irrigationSimulation";

const RING_RADIUS = 46;

export function CircularProgress({
  pct,
  color = "#0ea5e9",
  size = 120,
}: {
  pct: number;
  color?: string;
  size?: number;
}) {
  const circ = 2 * Math.PI * RING_RADIUS;
  const progressSpring = useSpring(Math.min(pct, 100), springs.floaty);
  const display = useCountUp(Math.round(pct), COUNT_UP_DURATION_MS, 0);

  useEffect(() => {
    progressSpring.set(Math.min(pct, 100));
  }, [pct, progressSpring]);

  const offset = circ - (progressSpring.get() / 100) * circ;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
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
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          animate={{ strokeDashoffset: offset }}
          transition={springs.floaty}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          {pct >= 100 ? (
            <motion.div
              key="done-icon"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={springs.bouncy}
            >
              <CheckCircle className="h-8 w-8 text-emerald-500" />
            </motion.div>
          ) : (
            <motion.div
              key="pct-text"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              className="flex flex-col items-center"
            >
              <span className="text-navy text-2xl font-bold tabular-nums">
                {display}%
              </span>
              <span className="text-[10px] font-medium text-slate-400">
                مكتمل
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
