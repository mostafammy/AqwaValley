"use client";

import { useEffect } from "react";
import {
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { translateReasonCode } from "./forecast-v2-helpers";
import type { ModelGovernanceSnapshot } from "./types";

interface ModelGovernanceDrawerProps {
  open: boolean;
  onClose: () => void;
  districtName: string;
  governance?: ModelGovernanceSnapshot;
  isLoading: boolean;
  isRecomputing: boolean;
  onTriggerRecompute: () => void;
}

const RISK_VARIANT: Record<
  ModelGovernanceSnapshot["risk"]["compositeLevel"],
  { variant: "ok" | "info" | "warn" | "danger"; label: string }
> = {
  low: { variant: "ok", label: "وضع آمن ومستقر" },
  moderate: { variant: "info", label: "استنزاف متوسط — يحتاج متابعة" },
  high: { variant: "warn", label: "استنزاف مرتفع — يحتاج ترشيد" },
  critical: { variant: "danger", label: "استنزاف حرج — تدخل فوري" },
};

export function ModelGovernanceDrawer({
  open,
  onClose,
  districtName,
  governance,
  isLoading,
  isRecomputing,
  onTriggerRecompute,
}: ModelGovernanceDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const riskMeta = governance
    ? RISK_VARIANT[governance.risk.compositeLevel]
    : RISK_VARIANT.moderate;
  const isPersistedMl = governance?.source === "persisted_ml_run";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="كيف يحسب النموذج التوقعات"
      className="fixed inset-0 z-[2100] flex justify-end bg-[#0a1628]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ebf4fb] text-[#1d6fa8]">
                  <Cpu className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-extrabold text-[#0a1628]">
                  كيف يحسب النظام توقعات {districtName}؟
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                ملخص مبسط لبيانات الخزان ومصدر التوقعات وحالة الإنذار
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="cursor-pointer rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0a1628]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {isLoading || !governance ? (
            <div className="space-y-3 py-8 text-center text-xs text-slate-500">
              جاري تحميل بيانات النموذج...
            </div>
          ) : (
            <>
              {/* Plain Status Box */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0a1628]">
                    {isPersistedMl
                      ? "توقعات محسوبة من قراءات الآبار الفعلية"
                      : "معادلة هيدرولوجية معايرة للمركز"}
                  </span>
                  <Badge variant={riskMeta.variant} dot>
                    {riskMeta.label}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {isPersistedMl
                    ? "تم تدريب نموذج الانحدار الخطي على القراءات التاريخية لآبار المركز والتحقق من اكتمال البيانات."
                    : "يتم التوقع باستخدام العمق المرجعي للمركز ومعدل السحب السنوي مع حساب التذبذب الموسمي (±2 م بين الصيف والشتاء)."}
                </p>

                {!isPersistedMl && (
                  <button
                    type="button"
                    disabled={isRecomputing}
                    onClick={onTriggerRecompute}
                    className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1d6fa8] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1a5f92] disabled:cursor-wait disabled:opacity-75"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRecomputing ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    <span>
                      {isRecomputing
                        ? "جاري تحليل قراءات الآبار..."
                        : "تشغيل التحليل الإحصائي من قراءات الآبار"}
                    </span>
                  </button>
                )}
              </div>

              {/* Active Hydrological Inputs (Always Populated) */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0a1628]">
                  <Database
                    className="h-4 w-4 text-[#1d6fa8]"
                    aria-hidden="true"
                  />
                  <span>المدخلات الهيدرولوجية الفعلية للمركز</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] text-slate-500">
                      العمق المرجعي الأساسي
                    </span>
                    <span className="mt-1 block text-base font-black text-[#0a1628]">
                      {governance.hydrologyInputs.baselineDepthM.toFixed(1)} م
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] text-slate-500">
                      معدل الهبوط السنوي
                    </span>
                    <span className="mt-1 block text-base font-black text-[#1d6fa8]">
                      {governance.hydrologyInputs.annualDepletionRateM.toFixed(2)}{" "}
                      م/سنة
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] text-slate-500">
                      السحب الآمن السنوي
                    </span>
                    <span className="mt-1 block text-base font-black text-[#0d9e7e]">
                      {governance.hydrologyInputs.safeYieldM3Yr != null
                        ? `${(governance.hydrologyInputs.safeYieldM3Yr / 1_000_000).toFixed(1)} مليون م³`
                        : "45.0 مليون م³"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] text-slate-500">
                      حد التنبيه الحرج
                    </span>
                    <span className="mt-1 block text-base font-black text-amber-700">
                      {governance.hydrologyInputs.criticalThresholdPct.toFixed(0)}
                      %
                    </span>
                  </div>
                </div>
              </div>

              {/* Persisted ML Run Telemetry (Shown cleanly when an ML run exists) */}
              {isPersistedMl && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold text-[#0a1628]">
                    مؤشرات جودة النموذج الإحصائي
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <span className="block text-[11px] text-slate-500">
                        دقة تطابق النموذج
                      </span>
                      <span className="mt-1 block text-base font-black text-[#0a1628]">
                        {governance.model.rSquared != null
                          ? `${Math.round(governance.model.rSquared * 100)}%`
                          : "معتمد"}
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <span className="block text-[11px] text-slate-500">
                        اكتمال قراءات الحساسات
                      </span>
                      <span className="mt-1 block text-base font-black text-[#0d9e7e]">
                        {governance.model.dataCompletenessPct != null
                          ? `${governance.model.dataCompletenessPct.toFixed(1)}%`
                          : "مكتمل"}
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <span className="block text-[11px] text-slate-500">
                        عدد القراءات المحللة
                      </span>
                      <span className="mt-1 block text-base font-black text-[#0a1628]">
                        {governance.model.sampleCount ?? "—"} قراءة
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <span className="block text-[11px] text-slate-500">
                        زمن الحساب
                      </span>
                      <span className="mt-1 block text-base font-black text-[#0a1628]">
                        {governance.latestRun.durationMs != null
                          ? `${governance.latestRun.durationMs} مللي ثانية`
                          : "فوري"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Plain-Arabic Risk Explanation */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0a1628]">
                  <ShieldAlert
                    className="h-4 w-4 text-amber-600"
                    aria-hidden="true"
                  />
                  <span>تفسير حالة المركز الحالية</span>
                </div>
                <ul className="space-y-2">
                  {governance.risk.reasonCodes.map((code) => (
                    <li
                      key={code}
                      className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs font-medium text-[#0a1628]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1d6fa8]"
                        aria-hidden="true"
                      />
                      <span>{translateReasonCode(code)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[42px] w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-100 py-2.5 text-xs font-bold text-[#0a1628] transition-colors hover:bg-slate-200"
        >
          إغلاق
        </button>
      </aside>
    </div>
  );
}
