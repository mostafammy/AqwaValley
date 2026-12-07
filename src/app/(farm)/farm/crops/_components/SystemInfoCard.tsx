"use client";

import type { ReactNode } from "react";
import { Lock, TrendingUp } from "lucide-react";

import { Skeleton } from "~/app/_components/UI/Skeleton";
import type { SystemCardTone } from "./crop-profile-view-model";

const TONE_RING: Record<SystemCardTone, string> = {
  red: "ring-red-100",
  amber: "ring-amber-100",
  teal: "ring-teal-100",
  slate: "ring-slate-100",
};

const TONE_TEXT: Record<SystemCardTone, string> = {
  red: "text-red-700",
  amber: "text-amber-700",
  teal: "text-teal-700",
  slate: "text-slate-500",
};

export interface SystemInfoCardProps {
  icon: ReactNode;
  iconBg: string;
  label: string;
  hint: string;
  loading: boolean;
  tone?: SystemCardTone;
  statusBadge?: string;
  children: ReactNode;
}

export function SystemInfoCard({
  icon,
  iconBg,
  label,
  hint,
  loading,
  tone,
  statusBadge,
  children,
}: SystemInfoCardProps) {
  return (
    <div
      className={`relative rounded-3xl border border-slate-200 bg-white p-5 shadow-sm ring-1 md:p-6 ${
        tone ? TONE_RING[tone] : "ring-transparent"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
          >
            {icon}
          </div>
          <span className="text-xs font-semibold break-words text-slate-500">
            {label}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {statusBadge && tone && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TONE_TEXT[tone]} bg-slate-50`}
            >
              {statusBadge}
            </span>
          )}
          <span
            className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500"
            title="هذه القيمة محسوبة تلقائياً ولا يمكن تعديلها"
          >
            <Lock className="h-2.5 w-2.5" />
            تلقائي
          </span>
        </div>
      </div>

      {loading ? <Skeleton className="h-8 w-32 rounded-lg" /> : children}

      {hint && (
        <div className="mt-3 flex items-start gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-400">
          <TrendingUp className="h-3 w-3 shrink-0 translate-y-px" />
          <span>{hint}</span>
        </div>
      )}
    </div>
  );
}
