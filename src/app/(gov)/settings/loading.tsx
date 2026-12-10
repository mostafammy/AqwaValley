import { Skeleton } from "~/app/_components/UI/Skeleton";

export default function SettingsLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 p-4 md:p-6"
      dir="rtl"
      role="status"
      aria-busy="true"
    >
      <Skeleton className="h-14 w-72 rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}
