"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { variants } from "~/lib/motion";
import { type RouterOutputs } from "~/trpc/react";
import { ReportDetailModal } from "./ReportDetailModal";
import { ReportGenerator } from "./ReportGenerator";
import { ReportsTable } from "./ReportsTable";

export function ReportsClient({
  initialJobs,
}: {
  initialJobs?: RouterOutputs["reports"]["listJobs"];
}) {
  const [viewingReportId, setViewingReportId] = useState<string | null>(null);

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={variants.staggerContainer}
      className="space-y-6 p-4 md:p-6"
      dir="rtl"
    >
      <motion.div
        variants={variants.fadeSlideUp}
        className="flex flex-col gap-1.5"
      >
        <h1 className="text-2xl font-black tracking-tight text-slate-800 md:text-3xl">
          التقارير والنماذج
        </h1>
        <p className="text-sm font-semibold text-slate-400">
          جدولة وتوليد وإدارة تقارير ووثائق امتثال المياه والحوكمة
        </p>
      </motion.div>

      <div className="space-y-6">
        <motion.div variants={variants.fadeSlideUp}>
          <ReportGenerator />
        </motion.div>

        <motion.div variants={variants.fadeSlideUp}>
          <ReportsTable
            onViewReport={setViewingReportId}
            initialData={initialJobs}
          />
        </motion.div>
      </div>

      <AnimatePresence>
        {viewingReportId && (
          <ReportDetailModal
            jobId={viewingReportId}
            onClose={() => setViewingReportId(null)}
            onDeleted={() => setViewingReportId(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
