"use client";

import { motion } from "framer-motion";
import { Cpu, Droplets, Zap } from "lucide-react";
import { springs, tapFeedback, variants } from "~/lib/motion";

export function PlanLoadingState() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          duration: 1.1,
          repeat: Number.POSITIVE_INFINITY,
          ease: "linear",
        }}
      >
        <Cpu className="h-10 w-10 text-slate-400" />
      </motion.div>
      <p className="font-medium text-slate-500">جاري تحميل خطة الري...</p>
    </div>
  );
}

export function PlanEmptyState({
  onGenerate,
  loading,
}: {
  onGenerate: () => void;
  loading: boolean;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      exit="exit"
      variants={variants.scaleIn}
      className="flex min-h-80 flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white p-5 text-center sm:p-8 md:min-h-105 md:p-16"
    >
      <motion.div
        className="mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 sm:mb-8"
        animate={{ y: [0, -4, 0] }}
        transition={{
          duration: 2.2,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
        }}
      >
        <Droplets className="h-9 w-9 text-slate-400" />
      </motion.div>
      <h3 className="text-navy mb-3 text-lg font-semibold sm:text-xl md:text-2xl">
        لا توجد خطة ري حالياً
      </h3>
      <p className="mb-8 max-w-md text-sm text-slate-600 sm:mb-10 sm:text-base">
        اضغط على الزر أدناه ليحلل النظام بيانات المزرعة ويولد خطة الري الأمثل
        لليوم بناءً على معادلات FAO-56
      </p>
      <motion.button
        onClick={onGenerate}
        disabled={loading}
        whileTap={tapFeedback}
        whileHover={{ scale: 1.02 }}
        transition={springs.snappy}
        className="btn btn-primary flex items-center gap-3 rounded-3xl px-6 py-4 text-sm font-semibold sm:px-10 sm:text-base"
      >
        <Zap className="h-5 w-5" />
        {loading ? "جاري التوليد..." : "توليد خطة الري الذكية"}
      </motion.button>
    </motion.div>
  );
}
