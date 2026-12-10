"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpLeft, Check, Copy, FileCheck2, Printer, X } from "lucide-react";

import type {
  HorizonMonths,
  HumanImpactLedger,
  PolicyLevers,
  SimulationMetrics,
} from "./types";

interface ExecutiveDirectiveModalProps {
  open: boolean;
  onClose: () => void;
  districtName: string;
  horizonMonths: HorizonMonths;
  levers: PolicyLevers;
  metrics: SimulationMetrics;
  ledger: HumanImpactLedger;
}

export function ExecutiveDirectiveModal({
  open,
  onClose,
  districtName,
  horizonMonths,
  levers,
  metrics,
  ledger,
}: ExecutiveDirectiveModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const summaryText = [
    `موجز قرار تنفيذي — محافظة الوادي الجديد (${districtName})`,
    `• خفض الاستهلاك المستهدف: -${metrics.reductionPct}%`,
    `• حزمة السياسات: ري ذكي (${levers.smartDripAdoptionPct}%)، حصص موسمية (-${levers.seasonalQuotaCapPct}%)، تقليل فاقد (-${levers.leakRecoveryPct}%)`,
    `• العمر الإضافي للخزان: +${ledger.yearsGained.toFixed(1)} سنة`,
    `• المياه المُنقَذة (${horizonMonths} شهر): ${ledger.waterSavedMillionM3} مليون م³ (${ledger.feddansProtected.toLocaleString("ar-EG")} فدان محمي)`,
  ].join("\n");

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summaryText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="موجز القرار التنفيذي وتطبيق السياسة"
      className="fixed inset-0 z-[2100] flex items-center justify-center bg-[var(--color-navy)]/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-lg rounded-[var(--radius-panel)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-5 shadow-[var(--shadow-modal)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-teal-light)] text-[var(--color-teal)]">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)]">
                موجز القرار التنفيذي — {districtName}
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                جاهز للتعميم على وحدة توزيع الحصص المائية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="cursor-pointer rounded-full p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-bg)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Policy Summary */}
        <div className="space-y-3 text-xs tabular-nums">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] p-3 text-center">
              <span className="block text-[11px] text-[var(--color-muted)]">
                الري الذكي
              </span>
              <span className="mt-1 block text-base font-bold text-[var(--color-text)]">
                {levers.smartDripAdoptionPct}%
              </span>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] p-3 text-center">
              <span className="block text-[11px] text-[var(--color-muted)]">
                سقف الحصص
              </span>
              <span className="mt-1 block text-base font-bold text-[var(--color-text)]">
                -{levers.seasonalQuotaCapPct}%
              </span>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] p-3 text-center">
              <span className="block text-[11px] text-[var(--color-muted)]">
                تقليل الفاقد
              </span>
              <span className="mt-1 block text-base font-bold text-[var(--color-text)]">
                -{levers.leakRecoveryPct}%
              </span>
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--color-teal)]/30 bg-[var(--color-teal-light)]/50 p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--color-text)]">
                الأثر المتوقع على عمر الخزان
              </span>
              <span className="text-sm font-bold text-[var(--color-teal)]">
                +{ledger.yearsGained.toFixed(1)} سنة إضافية
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--color-muted)]">
              حفظ {ledger.waterSavedMillionM3} مليون م³ خلال {horizonMonths} شهراً
              (يكفي لحماية {ledger.feddansProtected.toLocaleString("ar-EG")} فدان
              زراعي).
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="btn btn-secondary btn-md rounded-[var(--radius-md)] px-3 py-2 text-xs"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--color-teal)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? "تم النسخ" : "نسخ الموجز"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-secondary btn-md rounded-[var(--radius-md)] px-3 py-2 text-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>طباعة</span>
            </button>
          </div>

          <Link
            href="/distribution"
            className="btn btn-success btn-md rounded-[var(--radius-md)] px-4 py-2 text-xs"
          >
            <span>تطبيق على توزيع الحصص</span>
            <ArrowUpLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
