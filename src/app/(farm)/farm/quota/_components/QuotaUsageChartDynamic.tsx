"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const QuotaUsageChart = dynamic(
  () => import("./quota-usage-chart").then((m) => m.QuotaUsageChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-64 w-full rounded-2xl" />,
  },
);
