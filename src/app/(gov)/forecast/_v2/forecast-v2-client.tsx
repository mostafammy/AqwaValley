"use client";

import { useMemo, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { AlertCircle } from "lucide-react";

import { tapFeedback } from "~/lib/motion";
import { api } from "~/trpc/react";
import ForecastLoading from "../loading";
import { AquiferStrataVisual } from "./aquifer-strata-visual";
import { AquiferTrajectoryChart } from "./aquifer-trajectory-chart";
import { ExecutiveDirectiveModal } from "./executive-directive-modal";
import { ForecastCommandHeader } from "./forecast-command-header";
import { ForecastKpiStrip } from "./forecast-kpi-strip";
import {
  buildOasisComparisonMetrics,
  buildOasisTriageList,
  buildSimulatedSeries,
  computeHumanImpactLedger,
  computeSimulationMetrics,
} from "./forecast-v2-helpers";
import { usePolicyLevers } from "./hooks/use-policy-levers";
import { ModelGovernanceDrawer } from "./model-governance-drawer";
import { OasisComparisonPanel } from "./oasis-comparison-panel";
import { OasisTriageStrip } from "./oasis-triage-strip";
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
  const triagedOases = useMemo(
    () => buildOasisTriageList(districts),
    [districts],
  );
  const initialDistrictId = triagedOases[0]?.id ?? districts[0]?.id ?? "";

  const [selectedDistrictId, setSelectedDistrictId] =
    useState<string>(initialDistrictId);
  const [compareDistrictId, setCompareDistrictId] = useState<string | null>(
    null,
  );
  const [horizonMonths, setHorizonMonths] = useState<HorizonMonths>(24);
  const [recomputeNotice, setRecomputeNotice] = useState<string | null>(null);
  const [governanceOpen, setGovernanceOpen] = useState(false);
  const [directiveOpen, setDirectiveOpen] = useState(false);

  const { levers, totalReductionPct, updateLever, applyPreset } =
    usePolicyLevers();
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
        selectedDistrictId === districts[0]?.id ? initialForecast : undefined,
    },
  );

  const { data: compareForecast } = api.forecast.getDistrictForecast.useQuery(
    { districtId: compareDistrictId ?? "" },
    { enabled: !!compareDistrictId },
  );

  const { data: governance, isLoading: isGovernanceLoading } =
    api.forecast.getDistrictGovernance.useQuery(
      { districtId: selectedDistrictId },
      { enabled: !!selectedDistrictId && governanceOpen },
    );

  const recomputeMutation = api.forecast.triggerRecompute.useMutation({
    onSuccess: async () => {
      setRecomputeNotice("تم تحديث النموذج التنبؤي بنجاح");
      await Promise.all([
        utils.forecast.getDistrictForecast.invalidate({
          districtId: selectedDistrictId,
        }),
        utils.forecast.getDistrictGovernance.invalidate({
          districtId: selectedDistrictId,
        }),
      ]);
    },
    onError: () => {
      setRecomputeNotice("تعذر إعادة تشغيل النموذج، حاول مجدداً");
    },
  });

  const { summary, monthlyPredictions, scenarios } = forecast ?? {};
  const selectedDistrictMeta = districts.find(
    (d) => d.id === selectedDistrictId,
  );
  const compareDistrictName = compareDistrictId
    ? (districts.find((d) => d.id === compareDistrictId)?.name ?? null)
    : null;

  const metrics = useMemo(() => {
    if (!summary) return null;
    return computeSimulationMetrics(summary, totalReductionPct, horizonMonths);
  }, [summary, totalReductionPct, horizonMonths]);

  const ledger = useMemo(() => {
    if (!metrics) return null;
    return computeHumanImpactLedger(
      metrics,
      selectedDistrictMeta?.safeYieldM3Yr,
      horizonMonths,
    );
  }, [metrics, selectedDistrictMeta?.safeYieldM3Yr, horizonMonths]);

  const series = useMemo(() => {
    if (!summary || !monthlyPredictions) return [];
    return buildSimulatedSeries(
      monthlyPredictions,
      summary,
      totalReductionPct,
      horizonMonths,
      compareForecast?.monthlyPredictions,
    );
  }, [
    monthlyPredictions,
    summary,
    totalReductionPct,
    horizonMonths,
    compareForecast?.monthlyPredictions,
  ]);

  const comparison = useMemo(() => {
    if (!summary || !compareForecast?.summary || !compareDistrictId) {
      return null;
    }
    return buildOasisComparisonMetrics(
      summary,
      compareForecast.summary,
      horizonMonths,
    );
  }, [summary, compareForecast?.summary, compareDistrictId, horizonMonths]);

  if (isLoading && !forecast) {
    return <ForecastLoading />;
  }

  if (
    !forecast ||
    !summary ||
    !monthlyPredictions ||
    !scenarios ||
    !metrics ||
    !ledger
  ) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[18px] border border-slate-200/80 bg-white px-4 py-16 text-center shadow-xs">
        <AlertCircle
          className="mb-4 h-12 w-12 text-slate-400"
          aria-hidden="true"
        />
        <h2 className="mb-2 text-base font-bold text-[#0a1628] sm:text-lg">
          لا توجد بيانات توقعات
        </h2>
        <p className="mx-auto mb-6 max-w-xs text-sm leading-relaxed text-slate-500">
          لم يتم العثور على بيانات توقعات لهذا المركز حالياً. يرجى المحاولة مرة
          أخرى أو اختيار مركز آخر.
        </p>
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : tapFeedback}
          onClick={() => window.location.reload()}
          className="btn btn-primary btn-md rounded-xl px-5 py-2.5 text-sm"
        >
          إعادة المحاولة
        </motion.button>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex w-full min-w-0 flex-col gap-5" dir="rtl">
        {isFetching && (
          <div
            aria-hidden="true"
            className="h-1 w-full overflow-hidden rounded-full bg-[#ebf4fb]"
          >
            <div className="h-full w-1/3 animate-pulse rounded-full bg-[#1d6fa8]" />
          </div>
        )}

        <ForecastCommandHeader
          districts={districts}
          selectedDistrictId={selectedDistrictId}
          onSelectDistrict={(id) => {
            setRecomputeNotice(null);
            if (compareDistrictId === id) setCompareDistrictId(null);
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
          onOpenGovernance={() => setGovernanceOpen(true)}
        />

        <OasisTriageStrip
          oases={triagedOases}
          selectedDistrictId={selectedDistrictId}
          compareDistrictId={compareDistrictId}
          onSelectDistrict={(id) => {
            setRecomputeNotice(null);
            if (compareDistrictId === id) setCompareDistrictId(null);
            setSelectedDistrictId(id);
          }}
          onChangeCompareDistrict={setCompareDistrictId}
        />

        <div
          className={`space-y-5 transition-opacity duration-200 ${
            isFetching ? "opacity-75" : "opacity-100"
          }`}
        >
          <ForecastKpiStrip summary={summary} metrics={metrics} />

          {comparison && (
            <OasisComparisonPanel
              comparison={comparison}
              horizonMonths={horizonMonths}
              onClearComparison={() => setCompareDistrictId(null)}
            />
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <AquiferTrajectoryChart
                series={series}
                primaryDistrictName={summary.districtName}
                currentLevelM={summary.currentLevelM}
                criticalDepthM={metrics.criticalDepthM}
                horizonMonths={horizonMonths}
                reductionPct={totalReductionPct}
                compareDistrictName={compareDistrictName}
                isVisible
              />
            </div>

            <div className="min-w-0 lg:col-span-4">
              <AquiferStrataVisual
                districtName={summary.districtName}
                currentLevelM={summary.currentLevelM}
                horizonMonths={horizonMonths}
                metrics={metrics}
                onQuickConserve={applyPreset}
              />
            </div>
          </div>

          <PolicyScenarioSimulator
            levers={levers}
            reductionPct={totalReductionPct}
            metrics={metrics}
            ledger={ledger}
            onUpdateLever={updateLever}
            onApplyPreset={applyPreset}
            onOpenDirective={() => setDirectiveOpen(true)}
          />
        </div>

        <ModelGovernanceDrawer
          open={governanceOpen}
          onClose={() => setGovernanceOpen(false)}
          districtName={summary.districtName}
          governance={governance}
          isLoading={isGovernanceLoading}
          isRecomputing={recomputeMutation.isPending}
          onTriggerRecompute={() => {
            setRecomputeNotice(null);
            recomputeMutation.mutate({ districtId: selectedDistrictId });
          }}
        />

        <ExecutiveDirectiveModal
          open={directiveOpen}
          onClose={() => setDirectiveOpen(false)}
          districtName={summary.districtName}
          horizonMonths={horizonMonths}
          levers={levers}
          metrics={metrics}
          ledger={ledger}
        />
      </div>
    </MotionConfig>
  );
}
