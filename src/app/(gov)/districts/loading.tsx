import { Skeleton } from "~/app/_components/UI/Skeleton";

export default function DistrictsLoading() {
  return (
    <div
      className="space-y-5 px-3 py-4 sm:space-y-6 sm:px-5 sm:py-5 md:p-6"
      dir="rtl"
    >
      {/* Page Title Skeleton */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-44 rounded-xl" />
        <Skeleton className="h-4 w-64 rounded-md" />
      </div>

      {/* 4-KPI Governorate Command Strip Skeleton */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-[18px]" />
        ))}
      </div>

      {/* 30/70 Master-Detail Skeleton */}
      <div className="flex flex-col gap-5 md:flex-row">
        {/* 30% District Rail */}
        <div className="w-full space-y-2.5 md:w-[30%] md:max-w-[360px]">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-[18px]" />
          ))}
        </div>

        {/* 70% Wells Canvas */}
        <div className="flex-1 space-y-4 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-card)] p-4 sm:p-6">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
            <div className="space-y-2">
              <Skeleton className="h-6 w-40 rounded-lg" />
              <Skeleton className="h-3.5 w-64 rounded-md" />
            </div>
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
          <Skeleton className="h-20 w-full rounded-[14px]" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, j) => (
              <Skeleton key={j} className="h-44 rounded-[18px]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
