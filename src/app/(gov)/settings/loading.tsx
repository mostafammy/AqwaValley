import { Skeleton } from "~/app/_components/UI/Skeleton";

export default function SettingsLoading() {
  return (
    <div className="space-y-6 p-4 md:p-6" dir="rtl" role="status" aria-busy="true">
      <Skeleton className="h-8 w-40 rounded-lg" />
      <Skeleton className="h-12 w-full max-w-md rounded-xl" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
