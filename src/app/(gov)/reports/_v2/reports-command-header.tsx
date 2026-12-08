"use client";

import { motion } from "framer-motion";
import { Crown, FileCheck2, Loader2, Play, Sparkles } from "lucide-react";
import { APPLE_EASE, tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";

export function ReportsCommandHeader({
  hasQueuedJobs,
  isRunningMonthlyPack,
  isProcessingQueue,
  onRunMonthlyPack,
  onProcessQueue,
}: {
  hasQueuedJobs: boolean;
  isRunningMonthlyPack: boolean;
  isProcessingQueue: boolean;
  onRunMonthlyPack: () => void;
  onProcessQueue: () => void;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: APPLE_EASE }}
      className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-white p-5 sm:p-6 lg:flex-row lg:items-center"
    >
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c8a96a]/30 bg-[#fbf5e8] px-3 py-1 text-[11px] font-bold text-[#7a5a1a]">
          <Crown className="h-3.5 w-3.5 text-[#c8a96a]" />
          <span>مركز التقارير السيادية · V2</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-[var(--color-navy)] md:text-3xl">
          التقارير والنماذج التنفيذية
        </h1>
        <p className="text-sm font-medium text-[var(--color-muted)]">
          توليد فوري لوثائق الامتثال وحزم الحوكمة مع تتبع حي لمراحل المعالجة والتوقيع
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {hasQueuedJobs && (
          <motion.button
            type="button"
            whileTap={tapFeedback}
            onClick={onProcessQueue}
            disabled={isProcessingQueue}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--color-teal)]/30 bg-[var(--color-teal-light)] px-4 py-2.5 text-xs font-bold text-[#065f46] transition-colors hover:bg-[#d1f2e8] disabled:opacity-60",
            )}
          >
            {isProcessingQueue ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            <span>
              {isProcessingQueue ? "جاري تشغيل المعالج..." : "معالجة الطابور الآن"}
            </span>
          </motion.button>
        )}

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={tapFeedback}
          onClick={onRunMonthlyPack}
          disabled={isRunningMonthlyPack}
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl bg-[var(--color-navy)] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[var(--color-navy-2)] disabled:opacity-60"
        >
          {isRunningMonthlyPack ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#e8d4a0]" />
          ) : (
            <Sparkles className="h-4 w-4 text-[#e8d4a0]" />
          )}
          <span>
            {isRunningMonthlyPack
              ? "جاري إصدار الحزمة..."
              : "إصدار حزمة الحوكمة الشهرية"}
          </span>
          <span className="hidden items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#e8d4a0] sm:inline-flex">
            <FileCheck2 className="h-3 w-3" />
            PDF + XLSX + CSV
          </span>
        </motion.button>
      </div>
    </motion.header>
  );
}
