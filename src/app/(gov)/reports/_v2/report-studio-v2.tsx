"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, FileText, Loader2, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { springs, tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";
import {
  buildGenerationPayload,
  getReportTypeMeta,
  REPORT_FORMATS,
  REPORT_TYPE_VALUES,
  type ReportFormat,
  type ReportType,
  type RequestGenerationInput,
} from "../_components/report-metadata";
import { ReportDocumentPreview } from "./report-document-preview";
import type { ReportDistrictOption } from "./types";

export function ReportStudioV2({
  districts,
  supportedTypes,
  isSubmitting,
  onGenerate,
}: {
  districts: readonly ReportDistrictOption[];
  supportedTypes?: readonly ReportType[];
  isSubmitting: boolean;
  onGenerate: (
    payload: RequestGenerationInput,
    onDone: () => void,
  ) => void;
}) {
  const [reportType, setReportType] = useState<ReportType | "">("compliance");
  const [formats, setFormats] = useState<ReportFormat[]>(["pdf"]);
  const [scopeType, setScopeType] = useState<"global" | "district">("global");
  const [districtId, setDistrictId] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const availableTypes =
    supportedTypes && supportedTypes.length > 0
      ? supportedTypes
      : REPORT_TYPE_VALUES;

  const selectedDistrict = districts.find((d) => d.id === districtId);

  const toggleFormat = (format: ReportFormat) => {
    setFormats((prev) => {
      if (prev.includes(format)) {
        return prev.length > 1 ? prev.filter((f) => f !== format) : prev;
      }
      return [...prev, format];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!reportType) {
      setValidationError("يرجى اختيار نوع التقرير أولاً.");
      return;
    }
    if (scopeType === "district" && !districtId) {
      setValidationError("يرجى اختيار المركز المطلوب من القائمة.");
      return;
    }

    onGenerate(
      buildGenerationPayload({
        reportType,
        formats,
        scopeType,
        districtId,
      }),
      () => {
        setValidationError(null);
      },
    );
  };

  return (
    <section
      aria-label="استوديو إعداد وإصدار التقارير"
      className="w-full rounded-[18px] border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(10,22,40,0.05)] sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-[#ebf4fb] p-2 text-[#1d6fa8]">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#0a1628]">
              استوديو إعداد التقرير
            </h2>
            <p className="text-xs font-medium text-slate-600">
              اختر القالب والصيغ والنطاق الجغرافي مع معاينة حية لبنية الوثيقة
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-5 lg:col-span-7">
          <div className="space-y-2.5">
            <label className="text-xs font-extrabold text-[#0a1628]">
              1. نوع التقرير المطلوب
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {availableTypes.map((type) => {
                const isSelected = reportType === type;
                const meta = getReportTypeMeta(type);
                const Icon = meta?.icon ?? FileText;
                return (
                  <motion.button
                    key={type}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={tapFeedback}
                    onClick={() => {
                      setReportType(type);
                      setValidationError(null);
                    }}
                    className={cn(
                      "flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-right transition-colors",
                      isSelected
                        ? "border-[#1d6fa8] bg-[#ebf4fb]/60 ring-2 ring-[#1d6fa8]/15"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70",
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 rounded-lg p-2",
                        isSelected
                          ? "bg-[#1d6fa8] text-white"
                          : "bg-slate-100 text-slate-600",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-[#0a1628]">
                          {meta?.label ?? type}
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1d6fa8]" />
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                        {meta?.description ?? ""}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-extrabold text-[#0a1628]">
                2. صيغ التصدير
              </label>
              <div className="flex flex-wrap gap-2">
                {REPORT_FORMATS.map((format) => {
                  const isSelected = formats.includes(format);
                  return (
                    <motion.button
                      key={format}
                      type="button"
                      whileTap={tapFeedback}
                      onClick={() => toggleFormat(format)}
                      className={cn(
                        "inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold uppercase transition-colors",
                        isSelected
                          ? "border-[#1d6fa8] bg-[#ebf4fb] text-[#135a8a]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                      )}
                    >
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          isSelected ? "bg-[#1d6fa8]" : "bg-slate-300",
                        )}
                      />
                      <span>{format}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-extrabold text-[#0a1628]">
                3. النطاق الجغرافي
              </label>
              <div className="relative flex min-h-[44px] rounded-xl bg-slate-100 p-1">
                {(["global", "district"] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => {
                      setScopeType(scope);
                      setValidationError(null);
                    }}
                    className={cn(
                      "relative z-10 flex-1 cursor-pointer rounded-lg py-2 text-center text-xs font-bold transition-colors",
                      scopeType === scope ? "text-[#0a1628]" : "text-slate-600",
                    )}
                  >
                    {scope === "global" ? "الوطني الشامل" : "مركز محدد"}
                    {scopeType === scope && (
                      <motion.div
                        layoutId="reportsV2ScopePill"
                        className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm"
                        transition={springs.silk}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {scopeType === "district" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-1.5 overflow-hidden"
              >
                <label
                  htmlFor="reports-v2-district-select"
                  className="text-xs font-bold text-[#0a1628]"
                >
                  اختر المركز الإداري
                </label>
                <select
                  id="reports-v2-district-select"
                  value={districtId}
                  onChange={(e) => {
                    setDistrictId(e.target.value);
                    setValidationError(null);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0a1628] focus:border-[#1d6fa8] focus:outline-none focus:ring-2 focus:ring-[#1d6fa8]/20"
                >
                  <option value="">— اختر المركز —</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </motion.div>
            )}
          </AnimatePresence>

          {scopeType === "global" && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-[#fef3e0]/60 px-3.5 py-2.5 text-xs font-semibold text-[#92500a]">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#b45309]" />
              <span>
                التقارير على النطاق الوطني تتطلب صلاحية مراجع أو مدير نظام (Admin / Auditor).
              </span>
            </div>
          )}

          {validationError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <motion.button
            type="submit"
            whileTap={tapFeedback}
            disabled={isSubmitting || !reportType}
            className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1d6fa8] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#165a8a] disabled:cursor-wait disabled:opacity-80"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جاري جدولة التقرير...</span>
              </>
            ) : (
              <span>إصدار التقرير وبدء المعالجة</span>
            )}
          </motion.button>
        </form>

        <div className="lg:col-span-5">
          <ReportDocumentPreview
            selection={{
              reportType,
              formats,
              scopeType,
              districtName: selectedDistrict?.name,
            }}
          />
        </div>
      </div>
    </section>
  );
}
