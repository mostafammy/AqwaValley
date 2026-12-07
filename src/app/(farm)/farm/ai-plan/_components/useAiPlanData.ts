"use client";

import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { parsePlanView } from "./ai-plan.types";
import {
  buildInputMetrics,
  LATEST_PLAN_STALE_TIME_MS,
  resolveQuotaState,
} from "./ai-plan.utils";

export function useAiPlanData(farmId: string) {
  const utils = api.useUtils();
  const router = useRouter();

  const { data: latestPlanRecord, isLoading } =
    api.irrigation.getLatestPlan.useQuery(
      { farmId },
      {
        refetchOnWindowFocus: false,
        staleTime: LATEST_PLAN_STALE_TIME_MS,
      },
    );

  const { data: liveWeather, isLoading: weatherLoading } =
    api.weather.getCurrent.useQuery({ farmId });
  const { data: liveForecast, isLoading: forecastLoading } =
    api.weather.getForecast.useQuery({ farmId });
  const { data: liveInputs, isLoading: inputsLoading } =
    api.irrigation.getLiveInputs.useQuery({ farmId });

  const generatePlan = api.irrigation.requestPlan.useMutation({
    onSuccess: () => {
      void utils.irrigation.getLatestPlan.invalidate({ farmId });
      void utils.irrigation.getLiveInputs.invalidate({ farmId });
      void utils.irrigation.listPlans.invalidate({ farmId });
    },
  });

  const activatePlan = api.irrigation.activatePlan.useMutation({
    onSuccess: () => {
      void utils.irrigation.getLatestPlan.invalidate({ farmId });
      void utils.irrigation.listPlans.invalidate({ farmId });
      // Redirect to irrigate page (preserved exact query string)
      router.push("/farm/irrigate?auto=0");
    },
  });

  const plan = parsePlanView(latestPlanRecord?.plan);
  const isActivated = latestPlanRecord?.status === "ACTIVATED";
  const isDataLoading = weatherLoading || forecastLoading || inputsLoading;
  const quotaState = resolveQuotaState(plan);
  const hasLiveData = Boolean(liveWeather ?? liveForecast ?? liveInputs);
  const inputMetrics = buildInputMetrics({
    plan,
    liveWeather,
    liveForecast,
    liveInputs,
  });

  return {
    latestPlanRecord,
    plan,
    isLoading,
    isDataLoading,
    isActivated,
    quotaState,
    inputMetrics,
    hasLiveData,
    generatePlan,
    activatePlan,
  };
}
