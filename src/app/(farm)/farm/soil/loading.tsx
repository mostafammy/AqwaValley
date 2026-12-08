import { Skeleton } from "~/app/_components/UI/Skeleton";

export default function SoilLoading() {
  return (
    <div className="space-y-6 p-4 md:p-6" dir="rtl" role="status" aria-busy="true">
      <Skeleton className="h-8 w-44 rounded-lg" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
      </div>
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}
