"use client";

import { useMemo, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle } from "lucide-react";

import { tapFeedback } from "~/lib/motion";
import { api } from "~/trpc/react";
import ForecastLoading from "../loading";
import { AquiferStrataVisual } from "./aquifer-strata-visual";
import { AquiferTrajectoryChart } from "./aquifer-trajectory-chart";
import { ForecastCommandHeader } from "./forecast-command-header";
import { ForecastKpiStrip } from "./forecast-kpi-strip";
import {
  buildSimulatedSeries,
  computeSimulationMetrics,
} from "./forecast-v2-helpers";
import { PolicyScenarioSimulator } from "./policy-scenario-simulator";
import type {
  DistrictForecastPayload,
  ForecastDistrictOption,
  HorizonMonths,
} from "./types";

interface ForecastV2ClientProps {
  districts: readonly ForecastDistrictOption[];
  initialForecast?: DistrictForecastPayload;
}

export function ForecastV2Client({
  districts,
  initialForecast,
}: ForecastV2ClientProps) {
  const prefersReducedMotion = useReducedMotion();
  const initialDistrictId = districts[0]?.id ?? "";

  const [selectedDistrictId, setSelectedDistrictId] =
    useState<string>(initialDistrictId);
  const [horizonMonths, setHorizonMonths] = useState<HorizonMonths>(24);
  const [reductionPct, setReductionPct] = useState<number>(0);
  const [recomputeNotice, setRecomputeNotice] = useState<string | null>(null);

  const utils = api.useUtils();

  const {
    data: forecast,
    isLoading,
    isFetching,
  } = api.forecast.getDistrictForecast.useQuery(
    { districtId: selectedDistrictId },
    {
      enabled: !!selectedDistrictId,
      placeholderData: keepPreviousData,
      initialData:
        selectedDistrictId === initialDistrictId ? initialForecast : undefined,
    },
  );

  const recomputeMutation = api.forecast.triggerRecompute.useMutation({
    onSuccess: async () => {
      setRecomputeNotice("تم تحديث النموذج التنبؤي بنجاح");
      await utils.forecast.getDistrictForecast.invalidate({
        districtId: selectedDistrictId,
      });
    },
    onError: () => {
      setRecomputeNotice("تعذر إعادة تشغيل النموذج، حاول مجدداً");
    },
  });

  const { summary, monthlyPredictions, scenarios } = forecast ?? {};

  const metrics = useMemo(() => {
    if (!summary) return null;
    return computeSimulationMetrics(summary, reductionPct, horizonMonths);
  }, [summary, reductionPct, horizonMonths]);

  const series = useMemo(() => {
    if (!summary || !monthlyPredictions) return [];
    return buildSimulatedSeries(
      monthlyPredictions,
      summary,
      reductionPct,
      horizonMonths,
    );
  }, [monthlyPredictions, summary, reductionPct, horizonMonths]);

  if (isLoading && !forecast) {
    return <ForecastLoading />;
  }

  if (!forecast || !summary || !monthlyPredictions || !scenarios || !metrics) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] px-4 py-16 text-center shadow-[var(--shadow-card-resting)]">
        <AlertCircle
          className="mb-4 h-12 w-12 text-[var(--color-light-text)]"
          aria-hidden="true"
        />
        <h2 className="mb-2 text-base font-bold text-[var(--color-text)] sm:text-lg">
          لا توجد بيانات توقعات
        </h2>
        <p className="mx-auto mb-6 max-w-xs text-sm leading-relaxed text-[var(--color-muted)]">
          لم يتم العثور على بيانات توقعات لهذا المركز حالياً. يرجى المحاولة مرة
          أخرى أو اختيار مركز آخر.
        </p>
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : tapFeedback}
          onClick={() => window.location.reload()}
          className="btn btn-primary btn-md rounded-[var(--radius-md)] px-5 py-2.5 text-sm"
        >
          إعادة المحاولة
        </motion.button>
      </div>
    );
  }

  return (
    <div
      className="relative min-w-0 w-full space-y-4 overflow-x-hidden md:space-y-5"
      dir="rtl"
    >
      {/* Zero-jolt background fetch indicator */}
      {isFetching && (
        <div
          aria-hidden="true"
          className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-blue-light)]"
        >
          <div className="h-full w-1/3 animate-pulse rounded-full bg-[var(--color-blue)]" />
        </div>
      )}

      <ForecastCommandHeader
        districts={districts}
        selectedDistrictId={selectedDistrictId}
        onSelectDistrict={(id) => {
          setRecomputeNotice(null);
          setSelectedDistrictId(id);
        }}
        horizonMonths={horizonMonths}
        onChangeHorizon={setHorizonMonths}
        summary={summary}
        isFetching={isFetching}
        isRecomputing={recomputeMutation.isPending}
        recomputeNotice={recomputeNotice}
        onTriggerRecompute={() => {
          setRecomputeNotice(null);
          recomputeMutation.mutate({ districtId: selectedDistrictId });
        }}
      />

      <div
        className={`space-y-4 transition-opacity duration-200 md:space-y-5 ${
          isFetching ? "opacity-75" : "opacity-100"
        }`}
      >
        <ForecastKpiStrip summary={summary} metrics={metrics} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          <div className="min-w-0 lg:col-span-8">
            <AquiferTrajectoryChart
              series={series}
              currentLevelM={summary.currentLevelM}
              criticalDepthM={metrics.criticalDepthM}
              horizonMonths={horizonMonths}
              reductionPct={reductionPct}
              isVisible
            />
          </div>

          <div className="min-w-0 lg:col-span-4">
            <AquiferStrataVisual
              districtName={summary.districtName}
              currentLevelM={summary.currentLevelM}
              horizonMonths={horizonMonths}
              metrics={metrics}
            />
          </div>
        </div>

        <PolicyScenarioSimulator
          summary={summary}
          scenarios={scenarios}
          reductionPct={reductionPct}
          onChangeReductionPct={setReductionPct}
          metrics={metrics}
        />
      </div>
    </div>
  );
}
