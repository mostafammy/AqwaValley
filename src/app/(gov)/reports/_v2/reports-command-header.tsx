"use client";

import { motion } from "framer-motion";
import { Crown, FileCheck2, Loader2, Play, Sparkles } from "lucide-react";
import { APPLE_EASE, tapFeedback } from "~/lib/motion";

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
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="flex w-full flex-col justify-between gap-4 rounded-[18px] border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(10,22,40,0.05)] sm:p-6 lg:flex-row lg:items-center"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c8a96a]/40 bg-[#fbf5e8] px-3 py-1 text-[11px] font-bold text-[#7a5a1a]">
          <Crown className="h-3.5 w-3.5 text-[#b89550]" />
          <span>مركز التقارير السيادية · V2</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-[#0a1628] md:text-3xl">
          التقارير والنماذج التنفيذية
        </h1>
        <p className="text-sm font-medium text-slate-600">
          توليد فوري لوثائق الامتثال وحزم الحوكمة مع تتبع حي لمراحل المعالجة والتوقيع
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        {hasQueuedJobs && (
          <motion.button
            type="button"
            whileTap={tapFeedback}
            onClick={onProcessQueue}
            disabled={isProcessingQueue}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#0d9e7e]/30 bg-[#e6f7f2] px-4 py-2.5 text-xs font-bold text-[#065f46] transition-colors hover:bg-[#d1f2e8] disabled:cursor-wait disabled:opacity-80"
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
          className="inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#c8a96a]/45 bg-gradient-to-l from-[#0a1628] via-[#122240] to-[#1a3050] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#0a1628]/15 transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-90"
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
          <span className="inline-flex items-center gap-1 rounded-md border border-[#c8a96a]/30 bg-[#c8a96a]/20 px-2 py-0.5 text-[10px] font-bold text-[#f3e3b8]">
            <FileCheck2 className="h-3 w-3" />
            PDF + XLSX + CSV
          </span>
        </motion.button>
      </div>
    </motion.header>
  );
}
