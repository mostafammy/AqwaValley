"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { springs } from "~/lib/motion";
import { cn } from "~/lib/utils";
import type { ToastMessage } from "./types";

const TONE_STYLES: Record<
  ToastMessage["tone"],
  { border: string; bg: string; text: string; Icon: typeof Info }
> = {
  ok: {
    border: "border-emerald-200",
    bg: "bg-emerald-50/95",
    text: "text-emerald-900",
    Icon: CheckCircle2,
  },
  danger: {
    border: "border-red-200",
    bg: "bg-red-50/95",
    text: "text-red-900",
    Icon: AlertCircle,
  },
  info: {
    border: "border-blue-200",
    bg: "bg-blue-50/95",
    text: "text-blue-900",
    Icon: Info,
  },
};

export function ReportsV2ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: readonly ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      dir="rtl"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const style = TONE_STYLES[toast.tone];
          const Icon = style.Icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={springs.snappy}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-lg backdrop-blur-md",
                style.border,
                style.bg,
                style.text,
              )}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-snug">{toast.title}</p>
                {toast.detail && (
                  <p className="mt-0.5 text-xs opacity-80">{toast.detail}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="إغلاق الإشعار"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
