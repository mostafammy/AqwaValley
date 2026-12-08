"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Layers,
  MapPin,
  Radio,
  TrendingDown,
  X,
} from "lucide-react";
import { cn } from "~/lib/utils";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import {
  getAdjacentWellId,
  getWellCode,
  shouldIgnoreKeyboardShortcut,
  VALVE_STATE_META,
  WELL_STATUS_META,
} from "./districts-v2-helpers";
import type { WellWithTelemetryV2 } from "./types";

const ReadingsChart = dynamic(
  () =>
    import("~/app/(gov)/wells/[wellId]/_components/readings-chart").then(
      (m) => m.ReadingsChart,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-64 w-full rounded-xl" />,
  },
);

interface WellInspectorDrawerV2Props {
  well: WellWithTelemetryV2 | null;
  filteredWells: WellWithTelemetryV2[];
  onSelectWell: (id: string) => void;
  onClose: () => void;
}

export function WellInspectorDrawerV2({
  well,
  filteredWells,
  onSelectWell,
  onClose,
}: WellInspectorDrawerV2Props) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  const isOpen = Boolean(well);
  const prevWellId = well
    ? getAdjacentWellId(filteredWells, well.id, "prev")
    : null;
  const nextWellId = well
    ? getAdjacentWellId(filteredWells, well.id, "next")
    : null;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Lock body scroll & manage focus lifecycle across open/close only (not Prev/Next well steps)
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  // Keyboard triage + modal Tab focus trap
  useEffect(() => {
    if (!well) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
            return;
          }
          if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
            return;
          }
        }
      }

      if (shouldIgnoreKeyboardShortcut(e.target)) return;

      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight" && prevWellId) {
        e.preventDefault();
        onSelectWell(prevWellId);
      } else if (e.key === "ArrowLeft" && nextWellId) {
        e.preventDefault();
        onSelectWell(nextWellId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [well, prevWellId, nextWellId, onClose, onSelectWell]);

  const statusMeta = well ? WELL_STATUS_META[well.status] : null;
  const valveMeta = well ? VALVE_STATE_META[well.valveState] : null;
  const code = well ? getWellCode(well.name) : "";
  const dailyConsumptionM3 =
    well?.flowRate != null ? Math.round(well.flowRate * 24) : null;

  if (!isMounted) return null;

  return createPortal(
    <AnimatePresence>
      {well && statusMeta && valveMeta && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-0 sm:p-4 md:p-8">
          {/* Backdrop Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-[rgba(10,22,40,0.42)] backdrop-blur-md will-change-[opacity]"
          />

          {/* Centered Card-Morph Inspection Modal */}
          <motion.div
            ref={dialogRef}
            layoutId={`v2-well-card-${well.id}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="well-inspector-title"
            exit={{
              opacity: 0,
              scale: 0.985,
              transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
            }}
            transition={{
              layout: {
                type: "spring",
                stiffness: 260,
                damping: 30,
                mass: 0.85,
              },
            }}
            className="relative z-10 flex h-full w-full max-w-4xl flex-col overflow-hidden bg-[var(--color-card)] shadow-[var(--shadow-modal)] will-change-transform sm:h-[88vh] sm:rounded-[24px] sm:border sm:border-[var(--color-border)]"
          >
            {/* Header */}
            <header className="flex shrink-0 flex-col gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)]/50 p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] text-lg font-black text-[var(--color-text)] tabular-nums shadow-xs">
                    {code}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        id="well-inspector-title"
                        className="truncate text-lg font-extrabold text-[var(--color-text)] sm:text-xl"
                      >
                        {well.name}
                      </h2>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
                          statusMeta.badgeClass,
                        )}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: statusMeta.dotColor }}
                        />
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <MapPin size={12} aria-hidden="true" />
                        {well.districtName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                          valveMeta.toneClass,
                        )}
                      >
                        الصمام: {valveMeta.label}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium",
                          well.hasSensor
                            ? "bg-[var(--color-ok-bg)]/70 text-[var(--color-ok-text)]"
                            : "bg-[var(--color-bg-2)] text-[var(--color-text-muted)]",
                        )}
                      >
                        <Radio size={11} aria-hidden="true" />
                        {well.hasSensor ? "مستشعر حي" : "قراءة يدوية"}
                      </span>
                      {well.alertCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-danger-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-danger-text)] tabular-nums">
                          <AlertTriangle size={11} aria-hidden="true" />
                          {well.alertCount} تنبيهات
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Prev / Next Triage Controls + Close */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!prevWellId}
                    onClick={() => prevWellId && onSelectWell(prevWellId)}
                    title="البئر السابق (→)"
                    aria-label="البئر السابق"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text)] transition-colors hover:bg-[var(--color-bg)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={!nextWellId}
                    onClick={() => nextWellId && onSelectWell(nextWellId)}
                    title="البئر التالي (←)"
                    aria-label="البئر التالي"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text)] transition-colors hover:bg-[var(--color-bg)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={onClose}
                    title="إغلاق (Esc)"
                    aria-label="إغلاق لوحة تفاصيل البئر"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </header>

            {/* Scrollable Body (fades in after card morph to prevent reflow jank) */}
            <motion.div
              key={well.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{
                delay: 0.08,
                duration: 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
            >
              {/* 4 Telemetry Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                    <Droplets
                      size={14}
                      className="text-[var(--color-blue)]"
                      aria-hidden="true"
                    />
                    مستوى المياه
                  </div>
                  <div className="mt-2 text-2xl font-black text-[var(--color-text)] tabular-nums">
                    {Math.round(well.levelPct)}%
                  </div>
                </div>

                <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                    <Activity
                      size={14}
                      className="text-[var(--color-ok)]"
                      aria-hidden="true"
                    />
                    التدفق / المستهدف
                  </div>
                  <div className="mt-2 text-xl font-black text-[var(--color-text)] tabular-nums">
                    {well.flowRate ?? "—"}
                    {well.targetFlowRateM3Hr != null && (
                      <span className="text-sm font-bold text-[var(--color-text-muted)]">
                        /{well.targetFlowRateM3Hr}
                      </span>
                    )}{" "}
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">
                      م³/س
                    </span>
                  </div>
                </div>

                <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                    <Layers
                      size={14}
                      className="text-[var(--color-teal)]"
                      aria-hidden="true"
                    />
                    عمق البئر
                  </div>
                  <div className="mt-2 text-2xl font-black text-[var(--color-text)] tabular-nums">
                    {well.depthM ?? "—"}{" "}
                    {well.depthM != null && (
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        م
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                    <TrendingDown
                      size={14}
                      className="text-[var(--color-warn)]"
                      aria-hidden="true"
                    />
                    الاستهلاك اليومي
                  </div>
                  <div className="mt-2 text-2xl font-black text-[var(--color-text)] tabular-nums">
                    {dailyConsumptionM3 != null
                      ? dailyConsumptionM3.toLocaleString("en-US")
                      : "—"}{" "}
                    {dailyConsumptionM3 != null && (
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        م³
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Real TimescaleDB ReadingsChart with real depthM */}
              <ReadingsChart
                wellId={well.id}
                depthM={well.depthM}
                currentValue={well.levelPct}
              />
            </motion.div>

            {/* Sticky Operational Footer */}
            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-bg)]/50 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/wells/${well.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-btn-primary-bg)] px-3.5 py-2 text-xs font-bold text-[var(--color-btn-primary-text)] transition-colors hover:bg-[var(--color-btn-primary-hover)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  ملف البئر الكامل
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
                <Link
                  href={`/map?wellId=${well.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs font-bold text-[var(--color-text)] transition-colors hover:bg-[var(--color-bg)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none"
                >
                  <MapPin size={13} aria-hidden="true" />
                  الموقع على الخريطة
                </Link>
                <Link
                  href={`/alerts?wellId=${well.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs font-bold text-[var(--color-text)] transition-colors hover:bg-[var(--color-bg)] focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:outline-none"
                >
                  <AlertTriangle size={13} aria-hidden="true" />
                  سجل التنبيهات
                </Link>
              </div>

              <span className="hidden text-[11px] font-medium text-[var(--color-text-muted)] sm:inline">
                تنقل سريع: ← → · إغلاق: Esc
              </span>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
