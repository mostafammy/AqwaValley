"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Droplets, Play, Square } from "lucide-react";
import { Button } from "~/app/_components/UI/Button";
import { springs, tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { getIrrigationStatusMeta } from "./irrigationSimulation";
import { useRipple } from "./useRipple";

export function IrrigateHeader({
  farmName,
  running,
  done,
  totalLiters,
  onStart,
  onStop,
}: {
  farmName: string;
  running: boolean;
  done: boolean;
  totalLiters: number;
  onStart: () => void;
  onStop: () => void;
}) {
  const { ripples, triggerRipple, clearRipple } = useRipple();
  const statusMeta = getIrrigationStatusMeta(running, done);

  return (
    <div className="flex flex-col justify-between gap-3 sm:gap-4 md:flex-row md:items-center">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-3xl bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            <motion.div
              animate={{ scale: running ? [1, 1.25, 1] : 1 }}
              transition={{
                duration: 1.5,
                repeat: running ? Infinity : 0,
                ease: "easeInOut",
              }}
            >
              <Droplets
                className={cn("h-3.5 w-3.5", running && "text-blue-500")}
              />
            </motion.div>
            تشغيل الري
          </span>
          <span className="text-xs text-slate-500 sm:text-sm">
            • {farmName}
          </span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h1
            key={statusMeta.titleText}
            className="text-navy text-2xl font-bold sm:text-3xl md:text-4xl"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={springs.snappy}
          >
            {statusMeta.titleText}
          </motion.h1>
        </AnimatePresence>
        <p className="mt-2 flex items-center gap-2 text-xs text-slate-500 sm:text-sm">
          <span className={cn("h-2 w-2 rounded-full", statusMeta.dotClass)} />
          {statusMeta.subtitleText}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 sm:gap-3">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={tapFeedback}
          transition={springs.snappy}
          className="flex-1 sm:flex-none"
        >
          <Button
            onClick={(e) => {
              if (totalLiters <= 0 || running) return;
              triggerRipple(e);
              onStart();
            }}
            disabled={running || done || totalLiters <= 0}
            className="btn btn-primary relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl px-4 py-3 text-sm sm:w-auto sm:px-6 sm:text-base"
          >
            {ripples.map((ripple) => (
              <motion.span
                key={ripple.id}
                className="pointer-events-none absolute rounded-full bg-white/40"
                initial={{ scale: 0, opacity: 0.8 }}
                animate={{ scale: 2, opacity: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                onAnimationComplete={() => clearRipple(ripple.id)}
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  width: ripple.size,
                  height: ripple.size,
                }}
              />
            ))}
            {ripples.map((ripple) => (
              <motion.span
                key={`delay-${ripple.id}`}
                className="pointer-events-none absolute rounded-full bg-white/20"
                initial={{ scale: 0, opacity: 0.6 }}
                animate={{ scale: 2.5, opacity: 0 }}
                transition={{ duration: 1.2, delay: 0.15, ease: "easeOut" }}
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  width: ripple.size,
                  height: ripple.size,
                }}
              />
            ))}
            <Play className="h-4 w-4" />
            بدء الري
          </Button>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={tapFeedback}
          transition={springs.snappy}
          className="flex-1 sm:flex-none"
        >
          <Button
            variant="secondary"
            onClick={onStop}
            disabled={!running}
            className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm sm:w-auto sm:px-6 sm:text-base"
          >
            <Square className="h-4 w-4" />
            إيقاف
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
