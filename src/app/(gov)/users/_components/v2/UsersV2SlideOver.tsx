"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { APPLE_EASE } from "~/lib/motion";

interface UsersV2SlideOverProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerBadge?: ReactNode;
  widthClass?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function UsersV2SlideOver({
  isOpen,
  onClose,
  title,
  subtitle,
  headerBadge,
  widthClass = "sm:max-w-xl",
  children,
  footer,
}: UsersV2SlideOverProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-110 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          <motion.div
            className={`relative z-10 flex h-full w-full flex-col bg-white shadow-2xl ring-1 ring-black/5 ${widthClass}`}
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.32, ease: APPLE_EASE }}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border-card px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-extrabold text-text sm:text-lg">
                    {title}
                  </h2>
                  {headerBadge}
                </div>
                {subtitle && (
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق اللوحة"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-bg text-muted transition-colors hover:bg-bg-2 hover:text-text focus-visible:outline-2 focus-visible:outline-blue"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>

            {footer && (
              <div className="border-t border-border-card bg-bg/60 px-5 py-3.5 sm:px-6">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
