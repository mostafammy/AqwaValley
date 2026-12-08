"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Droplets,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge } from "~/app/_components/UI/Badge";
import { cn } from "~/lib/utils";
import { springs } from "~/lib/motion";
import { STATE_META } from "./distribution-v2-helpers";
import type { SimulatedDistrictV2 } from "./types";

interface DistrictInspectDrawerV2Props {
  district: SimulatedDistrictV2 | null;
  onClose: () => void;
  onTransferToDistrict: (districtId: string) => void;
}

export function DistrictInspectDrawerV2({
  district,
  onClose,
  onTransferToDistrict,
}: DistrictInspectDrawerV2Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!district) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [district, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {district && (
        <div
          className="fixed inset-0 z-[2500] flex justify-end"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label={`تفاصيل مركز ${district.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={springs.snappy}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-r border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[var(--color-text)]">
                    مركز {district.name}
                  </h2>
                  <Badge
                    variant={STATE_META[district.effectiveState].badgeVariant}
                    dot
                  >
                    {STATE_META[district.effectiveState].label}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--color-muted)]">
                  {district.activeWells} بئر نشط من أصل {district.wellCount} ·
                  متوسط المنسوب {district.avgLevelPct.toFixed(1)}%
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق النافذة"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Quota Breakdown */}
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="text-xs text-[var(--color-muted)]">
                    الحصة الشهرية
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[var(--color-text)]">
                    {district.totalQuota.toLocaleString("ar-EG")} م³
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="text-xs text-[var(--color-muted)]">
                    الاستهلاك المقدر
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[var(--color-blue)]">
                    {district.totalConsumption.toLocaleString("ar-EG")} م³
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="text-xs text-[var(--color-muted)]">
                    المتبقي المتاح
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-emerald-700">
                    {district.remainingQuota.toLocaleString("ar-EG")} م³
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="text-xs text-[var(--color-muted)]">
                    الأمان المائي المتوقع
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-[var(--color-text)]">
                    <ShieldCheck
                      size={16}
                      className="text-teal-600"
                      aria-hidden="true"
                    />
                    {district.projectedSafeDays} يوم
                  </div>
                </div>
              </div>

              {/* Wells Summary List */}
              <div>
                <h3 className="mb-2.5 text-xs font-bold text-[var(--color-text)]">
                  الآبار التابعة للمركز ({district.wells.length})
                </h3>
                {district.wells.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-[var(--color-muted)]">
                    لا توجد آبار مسجلة في هذا المركز
                  </p>
                ) : (
                  <div className="space-y-2">
                    {district.wells.slice(0, 8).map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Droplets
                            size={14}
                            className={
                              w.status === "active"
                                ? "text-teal-600"
                                : "text-slate-400"
                            }
                            aria-hidden="true"
                          />
                          <span className="truncate font-semibold text-[var(--color-text)]">
                            {w.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 tabular-nums">
                          <span className="text-[var(--color-muted)]">
                            {w.flowRateM3Hr.toFixed(0)} م³/س
                          </span>
                          <span
                            className={cn(
                              "font-bold",
                              w.levelPct < 30
                                ? "text-red-600"
                                : w.levelPct < 50
                                  ? "text-amber-700"
                                  : "text-emerald-700",
                            )}
                          >
                            {w.levelPct.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50 p-4">
              <button
                type="button"
                onClick={() => {
                  onTransferToDistrict(district.id);
                  onClose();
                }}
                className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-blue)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--color-btn-primary-hover)]"
              >
                <ArrowLeftRight size={15} aria-hidden="true" />
                <span>تحويل حصة لهذا المركز</span>
              </button>

              <Link
                href={`/districts#${district.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[var(--color-text)] transition-colors hover:bg-slate-100"
              >
                <span>لوحة الآبار</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
