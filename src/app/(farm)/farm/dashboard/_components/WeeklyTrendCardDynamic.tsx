"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const WeeklyTrendCard = dynamic(
  () => import("./WeeklyTrendCard").then((m) => m.WeeklyTrendCard),
  {
    ssr: false,
    loading: () => <Skeleton className="h-64 w-full rounded-2xl" />,
  },
);
