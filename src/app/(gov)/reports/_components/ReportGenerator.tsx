"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, FileText, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "~/app/_components/UI/Button";
import { Card, CardBody, CardHeader, CardTitle } from "~/app/_components/UI/Card";
import { springs, tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { api } from "~/trpc/react";
import {
  buildGenerationPayload,
  getReportTypeMeta,
  REPORT_FORMATS,
  REPORT_TYPE_VALUES,
  type ReportFormat,
  type ReportType,
} from "./report-metadata";

export function ReportGenerator() {
  const utils = api.useUtils();
  const { data: supportedReportTypes } =
    api.reports.getSupportedReportTypes.useQuery();
  const [reportType, setReportType] = useState<ReportType | "">("");
  const [formats, setFormats] = useState<ReportFormat[]>(["pdf"]);
  const [scopeType, setScopeType] = useState<"global" | "district">("global");
  const [districtId, setDistrictId] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const availableReportTypes: readonly ReportType[] =
    supportedReportTypes && supportedReportTypes.length > 0
      ? supportedReportTypes
      : REPORT_TYPE_VALUES;

  const createMutation = api.reports.requestGeneration.useMutation({
    onSuccess: () => {
      setFeedback({
        type: "success",
        msg: "تم تقديم طلب التقرير بنجاح وقيد المعالجة الآن.",
      });
      setReportType("");
      setFormats(["pdf"]);
      setDistrictId("");
      void utils.reports.listJobs.invalidate();
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        msg: err.message || "فشل في طلب إنشاء التقرير",
      });
    },
  });

  const toggleFormat = (format: ReportFormat) => {
    if (formats.includes(format)) {
      if (formats.length > 1) {
        setFormats(formats.filter((f) => f !== format));
      }
      return;
    }
    setFormats([...formats, format]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!reportType) return;

    if (scopeType === "district" && !districtId.trim()) {
      setFeedback({
        type: "error",
        msg: "يرجى إدخال معرف المركز عند اختيار نطاق مركز معين",
      });
      return;
    }

    createMutation.mutate(
      buildGenerationPayload({
        reportType,
        formats,
        scopeType,
        districtId,
      }),
    );
  };

  return (
    <Card className="overflow-hidden border border-slate-100 shadow-md">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-1.5">
            <FileText className="h-5 w-5 text-blue-600" />
          </div>
          <CardTitle>إنشاء تقرير جديد</CardTitle>
        </div>
      </CardHeader>
      <CardBody className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-bold text-slate-800">
              نوع التقرير المطلوب
            </label>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {availableReportTypes.map((type) => {
                const isSelected = reportType === type;
                const meta = getReportTypeMeta(type);
                const Icon = meta?.icon ?? FileText;
                return (
                  <motion.button
                    key={type}
                    type="button"
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={tapFeedback}
                    onClick={() => setReportType(type)}
                    className={cn(
                      "flex flex-col items-start gap-2.5 rounded-xl border p-4 text-right transition-all",
                      isSelected
                        ? "border-blue-500 bg-blue-50/30 ring-2 ring-blue-500/20"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/30",
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <div
                        className={cn(
                          "rounded-xl p-2",
                          isSelected
                            ? "bg-blue-500 text-white"
                            : "bg-slate-100 text-slate-500",
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      {isSelected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">
                          ✓
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">
                        {meta?.label ?? type}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {meta?.description ?? ""}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <label className="text-sm font-bold text-slate-800">
                صيغة الملف (يمكن اختيار أكثر من صيغة)
              </label>
              <div className="flex flex-wrap gap-2.5">
                {REPORT_FORMATS.map((format) => {
                  const isSelected = formats.includes(format);
                  return (
                    <motion.button
                      key={format}
                      type="button"
                      whileTap={tapFeedback}
                      onClick={() => toggleFormat(format)}
                      className={cn(
                        "relative flex items-center gap-2 rounded-xl border px-5 py-3 text-xs font-bold uppercase transition-all",
                        isSelected
                          ? "border-blue-500 bg-blue-50/50 text-blue-600 ring-1 ring-blue-500/30"
                          : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50",
                      )}
                    >
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          isSelected ? "bg-blue-500" : "bg-slate-300",
                        )}
                      />
                      <span>{format}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-bold text-slate-800">
                نطاق التقرير الجغرافي
              </label>
              <div className="relative flex rounded-xl bg-slate-100 p-1">
                {(["global", "district"] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => setScopeType(scope)}
                    className={cn(
                      "relative z-10 flex-1 py-2 text-center text-xs font-bold transition-all",
                      scopeType === scope ? "text-slate-900" : "text-slate-500",
                    )}
                  >
                    {scope === "global" ? "عام (المستوى الوطني)" : "مركز مخصص"}
                    {scopeType === scope && (
                      <motion.div
                        layoutId="activeScopeBg"
                        className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm"
                        transition={springs.silk}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <AnimatePresence>
            {scopeType === "district" && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -10 }}
                transition={springs.floaty}
                className="space-y-2 overflow-hidden"
              >
                <label className="text-xs font-semibold text-slate-600">
                  معرّف المركز (UUID)
                </label>
                <input
                  type="text"
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  placeholder="أدخل معرّف المركز هنا (مثال: d6c873a7-...)"
                  className="w-full rounded-chip border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 transition-all focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {scopeType === "global" && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-xs text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                ملاحظة: يتطلب إنشاء تقارير على النطاق العام صلاحيات إدارية عليا
                (Admin / Auditor).
              </span>
            </div>
          )}

          <AnimatePresence>
            {feedback && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border p-4 text-sm font-semibold",
                  feedback.type === "error"
                    ? "border-red-200 bg-red-50/50 text-red-800"
                    : "border-emerald-200 bg-emerald-50/50 text-emerald-800",
                )}
              >
                {feedback.type === "error" ? (
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
                ) : (
                  <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                <span>{feedback.msg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <Button
            type="submit"
            disabled={
              createMutation.isPending ||
              !reportType ||
              (scopeType === "district" && !districtId.trim())
            }
            className="w-full rounded-xl py-3 text-sm font-bold tracking-wide shadow-sm"
          >
            {createMutation.isPending
              ? "جاري جدولة الطلب..."
              : "إنشاء التقرير وبدء المعالجة"}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
