"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const DashboardCharts = dynamic(
  () => import("./charts").then((m) => m.DashboardCharts),
  {
    ssr: false,
    loading: () => <Skeleton className="h-64 w-full rounded-2xl" />,
  },
);
