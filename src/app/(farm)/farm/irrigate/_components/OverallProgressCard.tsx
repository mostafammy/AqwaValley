"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle } from "lucide-react";
import { Card, CardBody } from "~/app/_components/UI/Card";
import { springs } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { CircularProgress } from "./CircularProgress";
import { LITERS_PER_CUBIC_METER } from "./irrigationSimulation";

export function OverallProgressCard({
  overallPct,
  litersPumped,
  totalLiters,
  running,
  done,
  quotaWarning,
}: {
  overallPct: number;
  litersPumped: number;
  totalLiters: number;
  running: boolean;
  done: boolean;
  quotaWarning?: boolean;
}) {
  return (
    <Card>
      <CardBody className="p-4 sm:p-6 md:p-8">
        <div className="mb-4 text-[11px] font-semibold tracking-widest text-slate-400 uppercase sm:mb-6 sm:text-xs">
          التقدم الكلي
        </div>

        <div className="mb-6 flex flex-col items-center gap-4 sm:mb-8 sm:flex-row sm:items-center sm:gap-6">
          <CircularProgress
            pct={overallPct}
            color={done ? "#10b981" : "#0ea5e9"}
            size={120}
          />
          <div className="min-w-0 text-center sm:text-right">
            <div className="text-navy text-3xl font-bold tabular-nums sm:text-4xl">
              {(litersPumped / LITERS_PER_CUBIC_METER).toFixed(2)}
            </div>
            <div className="text-xs text-slate-400 sm:text-sm">م³ مضخوخ</div>
            <div className="mt-1 text-[11px] text-slate-400 sm:text-xs">
              من أصل {(totalLiters / LITERS_PER_CUBIC_METER).toFixed(1)} م³
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-[11px] text-slate-500 sm:text-xs">
            <span>{litersPumped.toLocaleString("ar-EG")} لتر</span>
            <span>{totalLiters.toLocaleString("ar-EG")} لتر</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <motion.div
              className={cn(
                "h-full rounded-full",
                running && !done && "progress-water",
              )}
              animate={{ width: `${overallPct}%` }}
              transition={springs.floaty}
              style={{
                background: done
                  ? "#10b981"
                  : "linear-gradient(90deg, #0ea5e9, #14b8a6)",
              }}
            />
          </div>
        </div>

        <AnimatePresence>
          {done && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: 6 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={springs.floaty}
              className="mt-5 flex items-start gap-3 overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 sm:mt-6 sm:gap-3 sm:px-5 sm:py-4 sm:text-sm"
            >
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" />
              <span className="leading-relaxed">
                تم ضخ {totalLiters.toLocaleString("ar-EG")} لتر بنجاح
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {quotaWarning && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: 6 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={springs.floaty}
              className="mt-3 flex items-start gap-3 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-700 sm:mt-4 sm:gap-3 sm:px-5 sm:py-4 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" />
              <span className="leading-relaxed">
                تم تقليص الكمية لتناسب الحصة المتبقية
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </CardBody>
    </Card>
  );
}
