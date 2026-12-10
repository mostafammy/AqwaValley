"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { RotateCcw, Search, X } from "lucide-react";
import { ROLE_OPTIONS } from "../provisioning/provision-schema";
import { springs } from "~/lib/motion";
import type { DirectoryTab, StatusFilter } from "./users-v2-constants";

interface UsersV2DirectoryToolbarProps {
  activeTab: DirectoryTab;
  onTabChange: (tab: DirectoryTab) => void;
  totalUsers: number;
  pendingInvitesCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  roleFilter: string;
  onRoleFilterChange: (role: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (status: StatusFilter) => void;
  onResetFilters: () => void;
}

export function UsersV2DirectoryToolbar({
  activeTab,
  onTabChange,
  totalUsers,
  pendingInvitesCount,
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  onResetFilters,
}: UsersV2DirectoryToolbarProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const hasActiveFilters =
    searchQuery.trim() !== "" || roleFilter !== "all" || statusFilter !== "all";

  useEffect(() => {
    const handleSlashShortcut = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleSlashShortcut);
    return () => window.removeEventListener("keydown", handleSlashShortcut);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Apple-style Segmented Control */}
        <div
          className="inline-flex rounded-xl border border-border-card bg-bg p-1"
          role="tablist"
          aria-label="عرض الدليل"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "users"}
            onClick={() => onTabChange("users")}
            className={`relative cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === "users"
                ? "text-text"
                : "text-muted hover:text-text"
            }`}
          >
            {activeTab === "users" && (
              <motion.span
                layoutId="users-v2-tab-pill"
                transition={springs.snappy}
                className="absolute inset-0 rounded-lg bg-white shadow-xs ring-1 ring-black/5"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              دليل المستخدمين
              <span className="rounded-full bg-bg-2 px-2 py-0.5 text-[11px] font-bold text-muted tabular-nums">
                {totalUsers}
              </span>
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "invitations"}
            onClick={() => onTabChange("invitations")}
            className={`relative cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === "invitations"
                ? "text-text"
                : "text-muted hover:text-text"
            }`}
          >
            {activeTab === "invitations" && (
              <motion.span
                layoutId="users-v2-tab-pill"
                transition={springs.snappy}
                className="absolute inset-0 rounded-lg bg-white shadow-xs ring-1 ring-black/5"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              الدعوات المعلقة
              {pendingInvitesCount > 0 && (
                <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[11px] font-bold text-warn-text tabular-nums">
                  {pendingInvitesCount}
                </span>
              )}
            </span>
          </button>
        </div>

        {activeTab === "users" && (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-light-text" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث بالاسم، الرقم القومي، أو البريد..."
              aria-label="بحث في دليل المستخدمين"
              className="w-full rounded-xl border border-border-card bg-white py-2.5 pr-9 pl-12 text-xs text-text placeholder:text-light-text focus:border-blue focus:ring-2 focus:ring-blue/15 focus:outline-none sm:text-sm"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="مسح البحث"
                className="absolute top-1/2 left-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-light-text hover:bg-bg hover:text-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 left-2.5 hidden -translate-y-1/2 rounded border border-border-card bg-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-light-text sm:inline-block">
                /
              </kbd>
            )}
          </div>
        )}
      </div>

      {activeTab === "users" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Role Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRoleFilterChange("all")}
              className={`min-h-9 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                roleFilter === "all"
                  ? "bg-navy text-white"
                  : "border border-border-card bg-white text-muted hover:bg-bg hover:text-text"
              }`}
            >
              كل الصلاحيات
            </button>
            {ROLE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onRoleFilterChange(opt.value)}
                className={`min-h-9 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  roleFilter === opt.value
                    ? "bg-blue text-white"
                    : "border border-border-card bg-white text-muted hover:bg-bg hover:text-text"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Status Filter & Reset */}
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border-card bg-white p-0.5">
              {(
                [
                  { id: "all", label: "الكل" },
                  { id: "active", label: "نشط" },
                  { id: "inactive", label: "معطل" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onStatusFilterChange(item.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    statusFilter === item.id
                      ? "bg-bg-2 text-text"
                      : "text-muted hover:text-text"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue hover:bg-blue-light"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                إعادة تعيين
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
