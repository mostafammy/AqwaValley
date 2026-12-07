"use client";

import { cn } from "~/lib/utils";
import type { InputMetricItem } from "./ai-plan.utils";

export function InputsStrip({
  items,
  hasLiveData,
  loading,
}: {
  items: InputMetricItem[];
  hasLiveData: boolean;
  loading?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2 sm:gap-3 md:gap-4 lg:grid-cols-5",
        loading && "animate-pulse",
      )}
    >
      {items.map(
        ({
          id,
          icon: Icon,
          caption,
          value,
          unit,
          warn,
          isGood,
          captionEmphasis,
        }) => (
          <div
            key={id}
            style={{
              boxShadow: warn ? "0 0 0 1px rgba(217,119,6,0.3)" : undefined,
            }}
            className={cn(
              "glass-sm flex min-w-0 flex-col gap-1.5 rounded-2xl px-3 py-3 text-sm transition-all sm:gap-2 sm:px-4 md:rounded-3xl md:px-5 md:py-4",
              warn
                ? "text-amber-700"
                : isGood
                  ? "text-blue-700"
                  : "text-navy",
            )}
          >
            <div className="flex items-center justify-between">
              <Icon
                className={cn(
                  "h-5 w-5",
                  warn
                    ? "text-amber-500"
                    : isGood
                      ? "text-blue-500"
                      : "text-slate-400",
                )}
              />
              {hasLiveData && (
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full shadow-sm",
                    isGood ? "bg-blue-400" : "bg-teal",
                  )}
                />
              )}
            </div>
            <div>
              <div className="text-navy text-lg font-bold tabular-nums sm:text-xl">
                {value}{" "}
                <span className="text-[10px] font-semibold text-slate-400 sm:text-xs">
                  {unit}
                </span>
              </div>
              <div className="mt-1 text-[10px] font-medium tracking-wider text-slate-500 uppercase">
                {captionEmphasis ? (
                  <span className="font-bold text-blue-600">{caption}</span>
                ) : (
                  <span>{caption}</span>
                )}
              </div>
            </div>
          </div>
        ),
      )}
    </div>
  );
}
