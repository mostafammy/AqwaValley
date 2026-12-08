"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { springs } from "~/lib/motion";
import { STATE_META } from "./distribution-v2-helpers";
import type {
  DistrictDistributionV2,
  ReallocationTransfer,
  SimulatedDistrictV2,
  SimulationImpactMetrics,
} from "./types";

interface QuotaReallocationSimulatorProps {
  open: boolean;
  onClose: () => void;
  baseDistricts: readonly DistrictDistributionV2[];
  simulatedDistricts: readonly SimulatedDistrictV2[];
  transfers: readonly ReallocationTransfer[];
  impact: SimulationImpactMetrics;
  preselectedRecipientId: string | null;
  onApplyTransfer: (transfer: ReallocationTransfer) => void;
  onRemoveTransfer: (id: string) => void;
  onAutoBalance: () => void;
  onReset: () => void;
}

export function QuotaReallocationSimulator({
  open,
  onClose,
  baseDistricts,
  simulatedDistricts,
  transfers,
  impact,
  preselectedRecipientId,
  onApplyTransfer,
  onRemoveTransfer,
  onAutoBalance,
  onReset,
}: QuotaReallocationSimulatorProps) {
  const defaultDonor = useMemo(
    () =>
      [...simulatedDistricts].sort(
        (a, b) => a.utilizationPct - b.utilizationPct,
      )[0]?.id ?? "",
    [simulatedDistricts],
  );
  const defaultRecipient = useMemo(
    () =>
      preselectedRecipientId ??
      [...simulatedDistricts].sort(
        (a, b) => b.utilizationPct - a.utilizationPct,
      )[0]?.id ??
      "",
    [preselectedRecipientId, simulatedDistricts],
  );

  const [fromId, setFromId] = useState<string>(defaultDonor);
  const [toId, setToId] = useState<string>(defaultRecipient);
  const [amountM3, setAmountM3] = useState<number>(5000);
  const [planSaved, setPlanSaved] = useState(false);

  useEffect(() => {
    if (preselectedRecipientId) {
      setToId(preselectedRecipientId);
      if (fromId === preselectedRecipientId) {
        const alt = baseDistricts.find((d) => d.id !== preselectedRecipientId);
        if (alt) setFromId(alt.id);
      }
    }
  }, [preselectedRecipientId, fromId, baseDistricts]);

  const donorDistrict = simulatedDistricts.find((d) => d.id === fromId);
  const maxTransferable = useMemo(() => {
    if (!donorDistrict) return 0;
    const safeFloor = Math.ceil(donorDistrict.totalConsumption * 1.05);
    return Math.max(0, Math.floor((donorDistrict.totalQuota - safeFloor) / 500) * 500);
  }, [donorDistrict]);

  const clampedAmount = Math.min(amountM3, Math.max(0, maxTransferable));

  const handleAddTransfer = () => {
    if (!fromId || !toId || fromId === toId || clampedAmount <= 0) return;
    setPlanSaved(false);
    onApplyTransfer({
      id: `manual-${fromId}-${toId}-${Date.now()}`,
      fromDistrictId: fromId,
      toDistrictId: toId,
      amountM3: clampedAmount,
    });
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.section
          key="quota-simulator"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={springs.snappy}
          aria-label="محاكي إعادة توزيع الحصص المائية"
          className="overflow-hidden rounded-[var(--radius-panel)] border border-blue-200 bg-gradient-to-l from-slate-900 via-[#0f2444] to-[#0a1628] p-4 text-white shadow-lg sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3.5">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-500/20 text-teal-300">
                  <Sparkles size={15} aria-hidden="true" />
                </span>
                <h2 className="text-sm font-bold sm:text-base">
                  محاكي إعادة التوزيع الذكي
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                انقل فائض الحصص من المراكز المستقرة إلى المراكز الحرجة وشاهد الأثر فوراً على كامل اللوحة
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPlanSaved(false);
                  onAutoBalance();
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition-all hover:bg-teal-400 active:scale-[0.98]"
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>توازن تلقائي ذكي</span>
              </button>

              {transfers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPlanSaved(false);
                    onReset();
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>إعادة ضبط</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق المحاكي"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Manual transfer builder */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 lg:col-span-7">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sim-donor"
                    className="mb-1 block text-[11px] font-semibold text-slate-300"
                  >
                    من مركز (فائض متاح)
                  </label>
                  <select
                    id="sim-donor"
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-white focus:border-teal-400 focus:outline-none sm:text-sm"
                  >
                    {simulatedDistricts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.utilizationPct.toFixed(0)}% استغلال)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sim-recipient"
                    className="mb-1 block text-[11px] font-semibold text-slate-300"
                  >
                    إلى مركز (يحتاج دعم)
                  </label>
                  <select
                    id="sim-recipient"
                    value={toId}
                    onChange={(e) => setToId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-white focus:border-teal-400 focus:outline-none sm:text-sm"
                  >
                    {simulatedDistricts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({STATE_META[d.effectiveState].label} ·{" "}
                        {d.utilizationPct.toFixed(0)}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-300">كمية التحويل المقترحة</span>
                  <span className="font-bold text-teal-300">
                    {clampedAmount.toLocaleString("ar-EG")} م³ / شهر
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(maxTransferable, 1000)}
                  step={500}
                  value={clampedAmount}
                  onChange={(e) => setAmountM3(Number(e.target.value))}
                  disabled={maxTransferable < 500}
                  aria-label="كمية التحويل بالمتر المكعب"
                  className="h-2 w-full cursor-pointer accent-teal-400"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>0 م³</span>
                  <span>
                    الحد الآمن المتاح:{" "}
                    {maxTransferable.toLocaleString("ar-EG")} م³
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAddTransfer}
                  disabled={!fromId || !toId || fromId === toId || clampedAmount <= 0}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-blue-500 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ArrowLeftRight size={14} aria-hidden="true" />
                  <span>تطبيق التحويل على المحاكاة</span>
                </button>

                {transfers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPlanSaved(true)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25"
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>اعتماد كمسودة خطة</span>
                  </button>
                )}
              </div>

              {planSaved && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200"
                >
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>
                    تم تثبيت مسودة خطة التوزيع ({transfers.length} تحويلات بإجمالي{" "}
                    {impact.totalTransferredM3.toLocaleString("ar-EG")} م³) وجاهزة للتصدير.
                  </span>
                </div>
              )}
            </div>

            {/* Live Projected Impact Panel */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 lg:col-span-5">
              <div>
                <h3 className="text-xs font-bold text-slate-200 sm:text-sm">
                  الأثر المتوقع للمحاكاة
                </h3>
                <div className="mt-3 grid grid-cols-3 gap-2 tabular-nums">
                  <div className="rounded-xl bg-white/5 p-2.5 text-center">
                    <div className="text-lg font-extrabold text-teal-300 sm:text-xl">
                      {impact.rescuedDistricts}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      مراكز تم تأمينها
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2.5 text-center">
                    <div className="text-lg font-extrabold text-blue-300 sm:text-xl">
                      +{impact.safeDaysGained}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      يوم أمان إضافي
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2.5 text-center">
                    <div className="text-lg font-extrabold text-amber-300 sm:text-xl">
                      {impact.avgUtilizationDeltaPct > 0 ? "+" : ""}
                      {impact.avgUtilizationDeltaPct}%
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      تغير الاستغلال
                    </div>
                  </div>
                </div>
              </div>

              {transfers.length > 0 ? (
                <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
                  <p className="text-[11px] font-semibold text-slate-300">
                    التحويلات النشطة ({transfers.length}):
                  </p>
                  <div className="max-h-24 space-y-1 overflow-y-auto">
                    {transfers.map((t) => {
                      const fromName =
                        baseDistricts.find((d) => d.id === t.fromDistrictId)
                          ?.name ?? "";
                      const toName =
                        baseDistricts.find((d) => d.id === t.toDistrictId)
                          ?.name ?? "";
                      return (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1 text-[11px]"
                        >
                          <span className="truncate text-slate-200">
                            {fromName} ← {toName} (
                            <strong className="text-teal-300 tabular-nums">
                              {t.amountM3.toLocaleString("ar-EG")} م³
                            </strong>
                            )
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveTransfer(t.id)}
                            aria-label={`إزالة تحويل ${fromName} إلى ${toName}`}
                            className="cursor-pointer p-1 text-slate-400 hover:text-red-300"
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  اختر &quot;توازن تلقائي ذكي&quot; لتوليد خطة توزيع متوازنة بضغطة واحدة.
                </p>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
