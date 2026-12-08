import { Skeleton } from "~/app/_components/UI/Skeleton";

export default function DistributionLoading() {
  return (
    <div
      className="space-y-4 px-3 py-4 sm:space-y-5 sm:px-5 sm:py-5 md:space-y-6 md:p-6"
      dir="rtl"
    >
      {/* Command Header & Segmented District Pill Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-8 w-44 rounded-lg" />
            <Skeleton className="h-4 w-64 rounded-md" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-36 rounded-xl" />
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
        </div>
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-24 shrink-0 rounded-full" />
          ))}
        </div>
      </div>

      {/* 4 KPI Telemetry Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-[var(--radius-card)]" />
        ))}
      </div>

      {/* Asymmetric 8/4 Hero Visualization Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:gap-5">
        <Skeleton className="h-[340px] rounded-[var(--radius-card)] xl:col-span-8" />
        <Skeleton className="h-[340px] rounded-[var(--radius-card)] xl:col-span-4" />
      </div>

      {/* Ranked Horizontal Allocation Comparison */}
      <Skeleton className="h-[260px] w-full rounded-[var(--radius-card)]" />

      {/* Interactive District Ledger */}
      <Skeleton className="h-[320px] w-full rounded-[var(--radius-card)]" />
    </div>
  );
}
