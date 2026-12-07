"use client";

import { memo, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";

import { springs } from "~/lib/motion";

interface TopbarNotificationBellProps {
  bellRef: RefObject<HTMLButtonElement | null>;
  isOpen: boolean;
  notifCount: number;
  onToggle: () => void;
}

export const TopbarNotificationBell = memo(function TopbarNotificationBell({
  bellRef,
  isOpen,
  notifCount,
  onToggle,
}: TopbarNotificationBellProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      ref={bellRef}
      className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-200"
      aria-label="عرض الإشعارات"
      aria-expanded={isOpen}
      onClick={onToggle}
    >
      <AnimatePresence initial={false} mode="wait">
        <motion.span
          key={isOpen ? "open" : "closed"}
          initial={{ opacity: 0, scale: 0.6, rotate: isOpen ? -20 : 0 }}
          animate={{
            opacity: 1,
            scale: 1,
            rotate: 0,
            transition: springs.snappy,
          }}
          exit={{
            opacity: 0,
            scale: 0.6,
            transition: { duration: 0.12 },
          }}
          className="flex items-center justify-center"
        >
          <motion.span
            animate={
              notifCount > 0
                ? {
                    rotate: [0, -14, 12, -10, 8, -4, 0],
                    transition: {
                      duration: 1.2,
                      ease: "easeInOut",
                      repeat: Infinity,
                      repeatDelay: 4,
                    },
                  }
                : { rotate: 0 }
            }
            className="flex items-center justify-center"
          >
            <Bell
              className={`h-4.5 w-4.5 transition-colors ${
                isOpen ? "text-blue-600" : "text-slate-600"
              }`}
              strokeWidth={2.5}
            />
          </motion.span>
        </motion.span>
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={springs.snappy}
            className="absolute inset-0 rounded-full bg-blue-400/20 ring-1 ring-blue-400/40"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notifCount > 0 && (
          <motion.span
            key="badge"
            initial={{ opacity: 0, scale: 0.4, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.4, y: -4 }}
            transition={springs.bouncy}
            className="absolute top-1.5 right-1.5"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="absolute inset-0 h-2.5 w-2.5 rounded-full bg-[#FF3B30] shadow-[0_0_0_2px_white] ring-1 ring-[#FF3B30]/50" />
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
});
