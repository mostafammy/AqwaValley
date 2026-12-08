"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "~/app/_components/UI/Skeleton";

export const SoilMoistureChart = dynamic(
  () => import("./soil-moisture-chart").then((m) => m.SoilMoistureChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-72 w-full rounded-2xl" />,
  },
);
