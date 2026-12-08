"use client";

import { motion } from "framer-motion";
import { Activity, Droplets, Eye, ShieldCheck, Waves } from "lucide-react";
import type { FontSize, Settings } from "~/lib/settings-preferences";
import { cn } from "~/lib/utils";

const FONT_SCALE_LABEL: Record<FontSize, string> = {
  sm: "13px",
  md: "15px",
  lg: "17px",
  xl: "19px",
};

/**
 * Live AquaValley well telemetry preview card showing real-time impact of
 * fontSize, contrast, and reduceMotion settings.
 */
export function LivePreviewCard({ settings }: { settings: Settings }) {
  const isHighContrast = settings.contrast === "high";

  return (
    <aside
      aria-label="معاينة فورية للإعدادات"
      data-high-contrast-surface="true"
      className={cn(
        "rounded-2xl border p-5 transition-colors",
        isHighContrast
          ? "border-2 border-slate-900 bg-white text-black"
          : "border-[var(--color-border-card)] bg-[var(--color-card)] shadow-sm",
      )}
    >
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200/80">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-blue-light)] text-[var(--color-blue)]">
            <Droplets className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              معاينة حية للنظام
            </h2>
            <p className="text-[11px] font-medium text-slate-600">
              بطاقة مراقبة بئر فعلية
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
            isHighContrast
              ? "border border-slate-900 bg-slate-900 text-white"
              : "bg-emerald-50 text-emerald-800",
          )}
        >
          <ShieldCheck className="h-3 w-3" />
          {isHighContrast ? "WCAG AAA · 15.2:1" : "WCAG AA · 7.4:1"}
        </span>
      </div>

      <div
        className={cn(
          "mt-4 rounded-xl border p-4",
          isHighContrast
            ? "border-2 border-slate-900 bg-white"
            : "border-slate-200/80 bg-slate-50/70",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-base font-extrabold text-slate-900">
              بئر الخارجة #14
            </div>
            <div className="text-xs font-medium text-slate-600">
              مركز الخارجة · حوض النوبة الجوفي
            </div>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
              isHighContrast
                ? "border border-slate-900 bg-emerald-800 text-white"
                : "bg-emerald-100 text-emerald-800",
            )}
          >
            <motion.span
              aria-hidden="true"
              animate={
                settings.reduceMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: [1, 0.35, 1], scale: [1, 1.15, 1] }
              }
              transition={{ duration: 2, repeat: Infinity }}
              className="h-2 w-2 rounded-full bg-current"
            />
            متصل
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div
            className={cn(
              "rounded-lg border p-2.5",
              isHighContrast
                ? "border-slate-900 bg-white"
                : "border-slate-200/70 bg-white",
            )}
          >
            <div className="text-[11px] font-semibold text-slate-600">
              منسوب المياه
            </div>
            <div className="mt-0.5 text-lg font-black text-slate-900">
              42.8 م
            </div>
          </div>
          <div
            className={cn(
              "rounded-lg border p-2.5",
              isHighContrast
                ? "border-slate-900 bg-white"
                : "border-slate-200/70 bg-white",
            )}
          >
            <div className="text-[11px] font-semibold text-slate-600">
              السحب اليومي
            </div>
            <div className="mt-0.5 text-lg font-black text-[var(--color-blue)]">
              1,240 م³
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>استهلاك الحصة اليومية</span>
            <span>74%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                isHighContrast ? "bg-slate-900" : "bg-[var(--color-blue)]",
              )}
              style={{ width: "74%" }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Waves className="h-3.5 w-3.5 text-[var(--color-blue)]" />
          الخط الأساسي: {FONT_SCALE_LABEL[settings.fontSize]}
        </span>
        <span className="inline-flex items-center gap-1.5">
          {settings.reduceMotion ? (
            <Eye className="h-3.5 w-3.5 text-slate-700" />
          ) : (
            <Activity className="h-3.5 w-3.5 text-[var(--color-teal)]" />
          )}
          {settings.reduceMotion ? "حركة مُقلَّلة (0ms)" : "الحركة نشطة"}
        </span>
      </div>
    </aside>
  );
}
