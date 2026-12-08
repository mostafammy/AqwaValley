"use client";

import { motion } from "framer-motion";
import { CheckCircle2, FileText, Globe2, Lock, MapPin } from "lucide-react";
import { springs } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { REPORT_PREVIEW_STRATEGIES } from "./reports-v2-helpers";
import type { StudioSelectionState } from "./types";

export function ReportDocumentPreview({
  selection,
}: {
  selection: StudioSelectionState;
}) {
  const blueprint = selection.reportType
    ? REPORT_PREVIEW_STRATEGIES[selection.reportType]
    : null;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-border-card)] bg-[#f8fafc] p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-extrabold text-[var(--color-navy)]">
          معاينة الوثيقة قبل الإصدار
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-[var(--color-muted)] ring-1 ring-slate-200">
          <Lock className="h-3 w-3 text-[var(--color-teal)]" />
          {blueprint ? blueprint.code : "A4 · SOVEREIGN"}
        </span>
      </div>

      {/* Miniature A4 Dossier Sheet */}
      <motion.div
        key={selection.reportType || "empty"}
        initial={{ opacity: 0.5, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springs.snappy}
        className="flex flex-1 flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm"
      >
        {!blueprint ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-blue-light)] text-[var(--color-blue)]">
              <FileText className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[var(--color-navy)]">
                اختر نوع التقرير للمعاينة الفورية
              </p>
              <p className="max-w-xs text-xs text-[var(--color-muted)]">
                ستظهر هنا بنية الوثيقة، الأقسام التحليلية، وصيغ التصدير المحددة فور اختيارك.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Sovereign Letterhead */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: blueprint.accentHex }}
                  />
                  <span className="text-[10px] font-extrabold tracking-wider text-[var(--color-muted)] uppercase">
                    AqwaValley · الوادي الجديد
                  </span>
                </div>
                <h4 className="text-base font-black text-[var(--color-navy)]">
                  {blueprint.title}
                </h4>
                <p className="text-xs leading-relaxed text-[var(--color-muted)]">
                  {blueprint.subtitle}
                </p>
              </div>
            </div>

            {/* Scope & Classification Strip */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[var(--color-navy)]">
                {selection.scopeType === "global" ? (
                  <>
                    <Globe2 className="h-3.5 w-3.5 text-[var(--color-blue)]" />
                    <span>النطاق الوطني الكامل</span>
                  </>
                ) : (
                  <>
                    <MapPin className="h-3.5 w-3.5 text-[var(--color-teal)]" />
                    <span>
                      {selection.districtName
                        ? `مركز ${selection.districtName}`
                        : "مركز مخصص (يرجى التحديد)"}
                    </span>
                  </>
                )}
              </span>
              <span className="rounded-lg bg-[#fbf5e8] px-2.5 py-1 text-[#7a5a1a]">
                {blueprint.classification}
              </span>
            </div>

            {/* Dynamic Document Sections */}
            <div className="space-y-2 pt-1">
              <p className="text-[10px] font-extrabold tracking-wider text-[var(--color-light-text)] uppercase">
                الأقسام المضمنة في التقرير
              </p>
              {blueprint.sections.map((section, idx) => (
                <div
                  key={section.title}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-[var(--color-light-text)]">
                      0{idx + 1}
                    </span>
                    <span className="text-xs font-bold text-[var(--color-text)]">
                      {section.title}
                    </span>
                  </div>
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-muted)] ring-1 ring-slate-200/70">
                    {section.metricHint}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Format & SLA Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5">
            {selection.formats.map((fmt) => (
              <span
                key={fmt}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                  "bg-[var(--color-blue-light)] text-[var(--color-blue)]",
                )}
              >
                <CheckCircle2 className="h-2.5 w-2.5" />
                {fmt}
              </span>
            ))}
          </div>
          <span className="text-[11px] font-semibold text-[var(--color-muted)]">
            {blueprint ? `الحجم التقديري: ${blueprint.estimatedPages}` : "جاهز للإصدار"}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
