"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Trash2 } from "lucide-react";

export function ReportJobActions({
  variant,
  isConfirmingDelete,
  isDeleting,
  isOpening,
  disableView,
  onView,
  onStartDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  variant: "mobile" | "desktop";
  isConfirmingDelete: boolean;
  isDeleting: boolean;
  isOpening: boolean;
  disableView: boolean;
  onView: () => void;
  onStartDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const slideOffset = variant === "mobile" ? 20 : -10;
  const confirmPrompt =
    variant === "mobile" ? "تأكيد حذف التقرير؟" : "تأكيد حذف السجل؟";
  const viewLabel = variant === "mobile" ? "عرض الملف" : "عرض";

  return (
    <AnimatePresence mode="wait">
      {isConfirmingDelete ? (
        <motion.div
          key="confirm"
          initial={{ opacity: 0, x: slideOffset }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: slideOffset }}
          className="flex items-center gap-2"
        >
          <span className="text-xs font-bold text-red-500">{confirmPrompt}</span>
          <button
            onClick={onConfirmDelete}
            disabled={isDeleting}
            className={
              variant === "mobile"
                ? "rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                : "rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 hover:underline"
            }
          >
            {isDeleting ? "حذف..." : "حذف"}
          </button>
          <button
            onClick={onCancelDelete}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
          >
            إلغاء
          </button>
        </motion.div>
      ) : (
        <motion.div
          key="actions"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="flex items-center gap-2"
        >
          <button
            onClick={onView}
            disabled={disableView}
            className={
              variant === "mobile"
                ? "flex items-center gap-1.5 rounded-lg border border-blue-100 px-3 py-1.5 text-xs font-bold text-blue-600 transition-colors hover:bg-blue-50 disabled:opacity-60"
                : "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-blue-600 transition-colors hover:bg-blue-50 hover:underline disabled:opacity-60"
            }
          >
            {isOpening && <Loader2 className="h-3 w-3 animate-spin" />}
            {viewLabel}
          </button>
          <button
            onClick={onStartDelete}
            className={
              variant === "mobile"
                ? "rounded-lg border border-red-50 p-1.5 text-red-500 transition-colors hover:bg-red-50"
                : "rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-50 hover:text-red-700"
            }
            title="حذف من السجل"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
