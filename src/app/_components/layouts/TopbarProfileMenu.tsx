"use client";

import { memo, useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LogOut, Settings } from "lucide-react";

import { useClickOutside } from "~/lib/hooks";
import type { UserRole } from "~/lib/types";
import { getRoleLabel, shouldShowSettingsAction } from "./topbar-helpers";

interface TopbarProfileMenuProps {
  userName: string;
  userRole: UserRole;
  userInitials: string;
  onSettingsClick: () => void;
  onSignOut: () => void;
}

export const TopbarProfileMenu = memo(function TopbarProfileMenu({
  userName,
  userRole,
  userInitials,
  onSettingsClick,
  onSignOut,
}: TopbarProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setIsOpen(false), []);
  const toggleMenu = useCallback(() => setIsOpen((v) => !v), []);

  useClickOutside(dropdownRef, isOpen, closeMenu);

  const roleLabel = getRoleLabel(userRole);
  const showSettings = shouldShowSettingsAction(userRole);

  return (
    <div className="relative" ref={dropdownRef}>
      <motion.button
        whileTap={{ scale: 0.98 }}
        className="group flex cursor-pointer items-center gap-3 rounded-full bg-transparent p-1 pr-1 pl-2 transition-colors outline-none hover:bg-slate-100"
        onClick={toggleMenu}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <div className="hidden flex-col items-end text-right sm:flex">
          <span className="text-sm font-bold text-slate-800">{userName}</span>
          <span className="text-[11px] font-semibold text-slate-500">
            {roleLabel}
          </span>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-tr from-sky-100 to-sky-50 text-sm font-bold text-sky-700 shadow-sm ring-1 ring-sky-200/50 transition-shadow group-hover:shadow-md">
          {userInitials}
        </div>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
        />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="absolute top-full left-0 mt-2 w-56 origin-top-left overflow-hidden rounded-2xl bg-white/90 p-1.5 shadow-2xl ring-1 ring-black/5 backdrop-blur-xl"
          >
            <div className="mb-1 border-b border-slate-100 px-3 py-3 sm:hidden">
              <p className="text-sm font-bold text-slate-800">{userName}</p>
              <p className="text-xs font-medium text-slate-500">{roleLabel}</p>
            </div>
            <div className="flex flex-col gap-0.5">
              {showSettings && (
                <button
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition-colors outline-none hover:bg-slate-100"
                  onClick={() => {
                    closeMenu();
                    onSettingsClick();
                  }}
                >
                  <Settings className="h-4.5 w-4.5 text-slate-400" />
                  <span>إعدادات الحساب</span>
                </button>
              )}
              <button
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition-colors outline-none hover:bg-red-50"
                onClick={onSignOut}
              >
                <LogOut className="h-4.5 w-4.5 text-red-400 group-hover:text-red-500" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
