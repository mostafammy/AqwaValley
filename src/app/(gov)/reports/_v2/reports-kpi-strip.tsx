"use client";

import { motion } from "framer-motion";
import { Activity, CheckCircle2, Clock, FileStack } from "lucide-react";
import { APPLE_EASE } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { formatDurationArabic } from "./reports-v2-helpers";
import type { ReportKpiSummary } from "./types";

export function ReportsKpiStrip({ summary }: { summary: ReportKpiSummary }) {
  const cards = [
    {
      label: "إجمالي التقارير",
      value: summary.totalJobs.toLocaleString("ar-EG"),
      hint: "السجل التاريخي المعتمد",
      icon: FileStack,
      accent: "text-[var(--color-blue)] bg-[var(--color-blue-light)]",
      livePulse: false,
    },
    {
      label: "نسبة الجاهزية للتحميل",
      value: `${summary.readyRatioPct}%`,
      hint: `${summary.completedCount} تقرير مكتمل`,
      icon: CheckCircle2,
      accent: "text-[var(--color-teal)] bg-[var(--color-teal-light)]",
      livePulse: false,
    },
    {
      label: "قيد المعالجة الآن",
      value: summary.activeCount.toLocaleString("ar-EG"),
      hint:
        summary.activeCount > 0
          ? "تحديث تلقائي كل 2.5 ثانية"
          : "لا توجد مهام نشطة حالياً",
      icon: Activity,
      accent:
        summary.activeCount > 0
          ? "text-[var(--color-warn)] bg-[var(--color-warn-bg)]"
          : "text-[var(--color-muted)] bg-[var(--color-bg-2)]",
      livePulse: summary.activeCount > 0,
    },
    {
      label: "متوسط زمن التوليد",
      value: formatDurationArabic(summary.avgGenerationSec),
      hint: "من لحظة الطلب حتى الخزنة",
      icon: Clock,
      accent: "text-[#7a5a1a] bg-[#fbf5e8]",
      livePulse: false,
    },
  ] as const;

  return (
    <section
      aria-label="مؤشرات أداء التقارير"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4"
    >
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, duration: 0.35, ease: APPLE_EASE }}
            className="flex items-start justify-between rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-white p-4 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div className="space-y-1">
              <p className="text-xs font-bold text-[var(--color-muted)]">
                {card.label}
              </p>
              <p className="text-2xl font-black tracking-tight text-[var(--color-navy)] tabular-nums">
                {card.value}
              </p>
              <p className="text-[11px] font-medium text-[var(--color-light-text)]">
                {card.hint}
              </p>
            </div>
            <div className={cn("relative rounded-xl p-2.5", card.accent)}>
              <Icon className="h-5 w-5" />
              {card.livePulse && (
                <span className="absolute -top-1 -left-1 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-500" />
                </span>
              )}
            </div>
          </motion.div>
        );
      })}
    </section>
  );
}
