"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, RotateCcw, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
} from "~/app/_components/UI/Card";
import { springs, tapFeedback } from "~/lib/motion";
import type { FontSize } from "~/lib/settings-preferences";
import { cn } from "~/lib/utils";

const RESET_CONFIRM_TIMEOUT_MS = 4000;

const DYNAMIC_TYPE_PREVIEW_PX: Record<FontSize, number> = {
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
};

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

function handleRtlRadioKeyDown<T extends string>(
  e: KeyboardEvent<HTMLElement>,
  options: ReadonlyArray<RadioOption<T>>,
  currentValue: T,
  onChange: (value: T) => void,
  focusOption: (index: number) => void,
): void {
  const currentIndex = options.findIndex((o) => o.value === currentValue);
  if (currentIndex === -1) return;

  let nextIndex: number | null = null;
  if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
    nextIndex = (currentIndex + 1) % options.length;
  } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
    nextIndex = (currentIndex - 1 + options.length) % options.length;
  } else if (e.key === "Home") {
    nextIndex = 0;
  } else if (e.key === "End") {
    nextIndex = options.length - 1;
  }

  if (nextIndex === null) return;
  e.preventDefault();
  const nextOption = options[nextIndex];
  if (!nextOption) return;
  onChange(nextOption.value);
  focusOption(nextIndex);
}

/**
 * Accessible 44x44px-target switch using RTL-safe flex layout animation.
 */
export function V2Toggle({
  id,
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={cn(
          "flex h-7 w-12 items-center rounded-full p-1 transition-colors duration-200",
          checked
            ? "justify-end bg-[var(--color-blue)]"
            : "justify-start bg-slate-300",
        )}
      >
        <motion.span
          layout
          transition={springs.snappy}
          className="h-5 w-5 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
}

/**
 * Apple Dynamic Type stepped font-size selector with scaled Arabic glyph stops.
 */
export function DynamicTypeSelector({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: FontSize;
  onChange: (value: FontSize) => void;
  options: ReadonlyArray<RadioOption<FontSize>>;
  ariaLabel: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid grid-cols-4 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5"
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) =>
              handleRtlRadioKeyDown(e, options, value, onChange, (i) =>
                refs.current[i]?.focus(),
              )
            }
            className={cn(
              "relative z-10 flex min-h-[56px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)]",
              active
                ? "text-[var(--color-blue)]"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {active && (
              <motion.span
                layoutId="v2DynamicTypePill"
                transition={springs.snappy}
                className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80"
              />
            )}
            <span
              className="font-extrabold leading-none"
              style={{ fontSize: `${DYNAMIC_TYPE_PREVIEW_PX[opt.value]}px` }}
              aria-hidden="true"
            >
              أ
            </span>
            <span className="text-xs font-bold">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Accessible segmented radiogroup with RTL arrow-key navigation.
 */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  layoutId,
}: {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<RadioOption<T>>;
  ariaLabel: string;
  layoutId: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1.5"
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) =>
              handleRtlRadioKeyDown(e, options, value, onChange, (i) =>
                refs.current[i]?.focus(),
              )
            }
            className={cn(
              "relative z-10 flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)]",
              active
                ? "text-[var(--color-blue)]"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={springs.snappy}
                className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80"
              />
            )}
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Flat, two-box-max section card aligned with AquaValley tokens.
 */
export function V2SectionCard({
  icon: Icon,
  title,
  subtitle,
  action,
  children,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card
      data-high-contrast-surface="true"
      className="overflow-hidden border border-[var(--color-border-card)] bg-[var(--color-card)] shadow-sm"
    >
      <CardHeader className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/60 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-blue-light)] text-[var(--color-blue)]">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>{title}</CardTitle>
            {subtitle && (
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action}
      </CardHeader>
      <CardBody className="divide-y divide-slate-200/70 p-5 sm:p-6">
        {children}
      </CardBody>
    </Card>
  );
}

export function V2SettingRow({
  icon,
  title,
  description,
  inlineControl,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  inlineControl?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="py-5 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-blue-light)] text-[var(--color-blue)]">
            {icon}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">{title}</div>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600">
              {description}
            </p>
          </div>
        </div>
        {inlineControl}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function AutoSavePill({ savedFlash }: { savedFlash: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors",
        savedFlash
          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
          : "border-slate-200 bg-white text-slate-600",
      )}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          savedFlash ? "bg-emerald-500" : "bg-teal-500",
        )}
      />
      <AnimatePresence mode="wait">
        {savedFlash ? (
          <motion.span
            key="flashed"
            initial={{ opacity: 0, y: 2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            className="inline-flex items-center gap-1"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            تم الحفظ تلقائياً
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            حفظ فوري مفعّل
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Two-step inline confirmation for resetting settings to defaults.
 */
export function V2ResetControl({
  disabled,
  onConfirmReset,
}: {
  disabled: boolean;
  onConfirmReset: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), RESET_CONFIRM_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [confirming]);

  if (!confirming) {
    return (
      <motion.button
        type="button"
        whileTap={tapFeedback}
        disabled={disabled}
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        إعادة الضبط الافتراضي
      </motion.button>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <motion.button
        type="button"
        whileTap={tapFeedback}
        onClick={() => {
          setConfirming(false);
          onConfirmReset();
        }}
        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-700"
      >
        تأكيد إعادة الضبط؟
      </motion.button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
      >
        إلغاء
      </button>
    </div>
  );
}
