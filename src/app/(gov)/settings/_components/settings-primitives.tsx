"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, RotateCcw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardBody, CardHeader, CardTitle } from "~/app/_components/UI/Card";
import { springs, tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";

export interface PillOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export function Toggle({
  checked,
  onChange,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  id: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
        checked ? "bg-blue-500" : "bg-slate-200",
      )}
    >
      <span className="sr-only">{checked ? "مفعّل" : "معطّل"}</span>
      <motion.span
        layout
        transition={springs.snappy}
        className={cn(
          "pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md ring-0",
          checked ? "-translate-x-6" : "-translate-x-1",
        )}
      />
    </button>
  );
}

export function PillGroup<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: ReadonlyArray<PillOption<T>>;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <motion.button
            key={opt.value}
            type="button"
            whileHover={{ y: -1 }}
            whileTap={tapFeedback}
            onClick={() => onChange(opt.value)}
            aria-selected={active}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all",
              active
                ? "border-blue-500 bg-blue-50/50 text-blue-600 ring-1 ring-blue-500/20"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50",
            )}
          >
            {opt.icon}
            {opt.label}
            {active && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-extrabold text-white">
                ✓
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

export function SettingRow({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-slate-100">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icon}
        </div>
        <div>
          <div className="text-sm font-bold text-slate-800">{title}</div>
          <div className="mt-0.5 text-xs text-slate-400">{description}</div>
        </div>
      </div>
      {children}
    </div>
  );
}

export function SettingsSectionCard({
  icon: Icon,
  title,
  cardClassName,
  children,
}: {
  icon: LucideIcon;
  title: string;
  cardClassName?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("border border-slate-100 shadow-md overflow-hidden", cardClassName)}>
      <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-1.5">
            <Icon className="h-5 w-5 text-blue-600" />
          </div>
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      <CardBody className="p-6">{children}</CardBody>
    </Card>
  );
}

export function SettingsActionsFooter({
  onReset,
  onSave,
  savedFlash,
}: {
  onReset: () => void;
  onSave: () => void;
  savedFlash: boolean;
}) {
  return (
    <div className="mt-5 flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
      <motion.button
        type="button"
        whileTap={tapFeedback}
        onClick={onReset}
        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-500 transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-600"
      >
        <RotateCcw size={14} />
        إعادة الضبط الافتراضي
      </motion.button>

      <motion.button
        type="button"
        whileTap={tapFeedback}
        onClick={onSave}
        className={cn(
          "flex items-center justify-center gap-2 rounded-xl px-7 py-2.5 text-sm font-bold text-white shadow-md transition-all duration-200",
          savedFlash
            ? "bg-emerald-500 shadow-emerald-100"
            : "bg-blue-600 shadow-blue-100 hover:bg-blue-700",
        )}
      >
        <AnimatePresence mode="wait">
          {savedFlash ? (
            <motion.span
              key="saved"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-2"
            >
              <CheckCircle2 size={16} />
              تم الحفظ!
            </motion.span>
          ) : (
            <motion.span
              key="save"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              حفظ الإعدادات
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
