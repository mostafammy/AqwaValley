"use client";

import { Activity, CheckCircle2, Cpu, ShieldAlert, X } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import { translateReasonCode } from "./forecast-v2-helpers";
import type { ModelGovernanceSnapshot } from "./types";

interface ModelGovernanceDrawerProps {
  open: boolean;
  onClose: () => void;
  districtName: string;
  governance?: ModelGovernanceSnapshot;
  isLoading: boolean;
}

const RISK_VARIANT: Record<
  ModelGovernanceSnapshot["risk"]["compositeLevel"],
  { variant: "ok" | "info" | "warn" | "danger"; label: string }
> = {
  low: { variant: "ok", label: "مخاطر منخفضة" },
  moderate: { variant: "info", label: "مخاطر متوسطة" },
  high: { variant: "warn", label: "مخاطر مرتفعة" },
  critical: { variant: "danger", label: "مخاطر حرجة" },
};

export function ModelGovernanceDrawer({
  open,
  onClose,
  districtName,
  governance,
  isLoading,
}: ModelGovernanceDrawerProps) {
  if (!open) return null;

  const riskMeta = governance
    ? RISK_VARIANT[governance.risk.compositeLevel]
    : RISK_VARIANT.moderate;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="شفافية النموذج وحوكمة البيانات"
      className="fixed inset-0 z-[2100] flex justify-end bg-[var(--color-navy)]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-[var(--color-card)] p-5 shadow-[var(--shadow-modal)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Cpu
                  className="h-5 w-5 text-[var(--color-blue)]"
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-[var(--color-text)]">
                  شفافية النموذج التنبؤي
                </h2>
              </div>
              <p className="text-xs text-[var(--color-muted)]">
                تدقيق جودة البيانات ومعاملات الانحدار لمركز {districtName}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق لوحة الشفافية"
              className="cursor-pointer rounded-full p-1.5 text-[var(--color-muted)] transition-colors hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {isLoading || !governance ? (
            <div className="space-y-3 py-8 text-center text-xs text-[var(--color-muted)]">
              جاري تحميل مؤشرات حوكمة النموذج...
            </div>
          ) : (
            <>
              {/* Source & Risk Gate */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--color-bg)] p-3">
                <span className="text-xs font-semibold text-[var(--color-text)]">
                  {governance.source === "persisted_ml_run"
                    ? "نموذج انحدار فعلي مسجّل"
                    : "خط أساس هيدرولوجي معاير"}
                </span>
                <Badge variant={riskMeta.variant} dot>
                  {riskMeta.label}
                </Badge>
              </div>

              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                  <span className="block text-[var(--color-muted)]">
                    معامل التحديد (R²)
                  </span>
                  <span className="mt-1 block text-lg font-bold text-[var(--color-text)]">
                    {governance.model.rSquared != null
                      ? governance.model.rSquared.toFixed(3)
                      : "معايرة أولية"}
                  </span>
                </div>

                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                  <span className="block text-[var(--color-muted)]">
                    اكتمال البيانات
                  </span>
                  <span className="mt-1 block text-lg font-bold text-[var(--color-teal)]">
                    {governance.model.dataCompletenessPct != null
                      ? `${governance.model.dataCompletenessPct.toFixed(1)}%`
                      : "—"}
                  </span>
                </div>

                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                  <span className="block text-[var(--color-muted)]">
                    حجم العينة (قراءات)
                  </span>
                  <span className="mt-1 block text-lg font-bold text-[var(--color-text)]">
                    {governance.model.sampleCount ?? "—"}
                  </span>
                </div>

                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                  <span className="block text-[var(--color-muted)]">
                    زمن آخر تشغيل
                  </span>
                  <span className="mt-1 block text-lg font-bold text-[var(--color-text)]">
                    {governance.latestRun.durationMs != null
                      ? `${governance.latestRun.durationMs} ms`
                      : "—"}
                  </span>
                </div>
              </div>

              {/* Explainability Reason Codes */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text)]">
                  <ShieldAlert
                    className="h-4 w-4 text-[var(--color-warn)]"
                    aria-hidden="true"
                  />
                  <span>أسباب تصنيف المخاطر (Explainability)</span>
                </div>
                <ul className="space-y-2">
                  {governance.risk.reasonCodes.map((code) => (
                    <li
                      key={code}
                      className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)]/60 p-2.5 text-xs text-[var(--color-text)]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-blue)]"
                        aria-hidden="true"
                      />
                      <span>{translateReasonCode(code)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Policy Version */}
              <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-[11px] text-[var(--color-muted)]">
                <span className="flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  إصدار سياسة التحقق الفيزيائي:
                </span>
                <code className="font-semibold text-[var(--color-text)]">
                  {governance.risk.plausibilityPolicyVersion}
                </code>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn btn-secondary btn-md mt-6 w-full rounded-[var(--radius-md)] py-2.5 text-xs"
        >
          إغلاق
        </button>
      </aside>
    </div>
  );
}
