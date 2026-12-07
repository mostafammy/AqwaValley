"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { variants } from "~/lib/motion";
import { cn } from "~/lib/utils";

export function CustomSelect<T extends string>({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: T | "";
  onChange: (val: T | "") => void;
  options: ReadonlyArray<{ label: string; value: T }>;
  placeholder: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "flex w-full items-center justify-between rounded-chip border px-4 py-2.5 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20",
          isOpen
            ? "border-blue-400 bg-white text-blue-900 shadow-sm"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/50",
          !value ? "text-slate-400" : "font-semibold",
        )}
      >
        <span>
          {value
            ? (options.find((o) => o.value === value)?.label ?? value)
            : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-slate-400 transition-transform duration-300",
            isOpen && "rotate-180 text-blue-500",
          )}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial="hidden"
              animate="show"
              exit="exit"
              variants={variants.dropdown}
              className="absolute top-full z-40 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-100 bg-white/95 p-1 shadow-xl backdrop-blur-xl"
            >
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full rounded-lg px-3 py-2 text-right text-sm transition-colors",
                  value === ""
                    ? "bg-blue-50 font-bold text-blue-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700",
                )}
              >
                {placeholder}
              </button>
              {options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full rounded-lg px-3 py-2 text-right text-sm transition-colors",
                    value === opt.value
                      ? "bg-blue-50 font-bold text-blue-700"
                      : "font-semibold text-slate-700 hover:bg-slate-50",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
