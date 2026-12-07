"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Cpu, Droplets } from "lucide-react";
import { Button } from "~/app/_components/UI/Button";
import { springs, tapFeedback, variants } from "~/lib/motion";
import { DEFAULT_MODEL_LABEL } from "./ai-plan.utils";
import { AiNeuralPulse } from "./AiNeuralPulse";
import { InputsStrip } from "./InputsStrip";
import { PlanEmptyState, PlanLoadingState } from "./PlanEmptyState";
import { PlanHistorySection } from "./PlanHistorySection";
import { PlanSummaryColumn } from "./PlanSummaryColumn";
import { useAiPlanData } from "./useAiPlanData";
import { ZoneCard } from "./ZoneCard";

interface AiPlanClientProps {
  farmId: string;
  farmName: string;
}

export function AiPlanClient({ farmId, farmName }: AiPlanClientProps) {
  const {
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
  } = useAiPlanData(farmId);

  if (isLoading) {
    return <PlanLoadingState />;
  }

  return (
    <div
      className="w-full space-y-5 px-3 py-4 sm:px-5 sm:py-5 md:space-y-10 md:px-8 md:py-6"
      dir="rtl"
    >
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center md:gap-10">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center rounded-3xl bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600 sm:text-xs">
              ✦ الذكاء الاصطناعي
            </span>
            <span className="text-xs font-medium text-slate-500 sm:text-sm">
              • {farmName}
            </span>
          </div>
          <h1 className="text-navy text-xl font-semibold tracking-tight sm:text-2xl md:text-4xl lg:text-5xl">
            خطة الري <span className="text-teal">الذكية</span>
          </h1>
          <p className="mt-2 flex items-center gap-2 text-xs text-slate-500 sm:mt-3 sm:text-sm md:mt-6 md:text-base">
            <span className="bg-teal h-2 w-2 animate-pulse rounded-full" />
            تعتمد على معادلات FAO-56 • خزان الحجر الرملي النوبي
          </p>
        </div>

        <motion.div
          className="flex items-center"
          whileHover={{ scale: 1.02 }}
          whileTap={tapFeedback}
          transition={springs.snappy}
        >
          <Button
            onClick={() => generatePlan.mutate({ farmId })}
            disabled={generatePlan.isPending}
            className="btn btn-primary flex w-full items-center justify-center gap-2 text-sm sm:w-auto sm:gap-3 sm:text-base"
          >
            <motion.span
              animate={generatePlan.isPending ? { rotate: 360 } : { rotate: 0 }}
              transition={
                generatePlan.isPending
                  ? {
                      duration: 1,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "linear",
                    }
                  : springs.floaty
              }
              className="inline-flex"
            >
              <Cpu className="h-4 w-4" />
            </motion.span>
            {generatePlan.isPending ? "جاري التوليد..." : "خطة جديدة"}
          </Button>
        </motion.div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {generatePlan.isPending ? (
          <motion.div
            key="pulse"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={springs.floaty}
          >
            <AiNeuralPulse />
          </motion.div>
        ) : !latestPlanRecord || !plan ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={springs.floaty}
          >
            <PlanEmptyState
              onGenerate={() => generatePlan.mutate({ farmId })}
              loading={generatePlan.isPending}
            />
          </motion.div>
        ) : (
          <motion.div
            key="plan"
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ ...springs.bouncy, delay: 0.05 }}
          >
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:gap-8 xl:grid-cols-12">
              <PlanSummaryColumn
                planId={latestPlanRecord.id}
                createdAt={latestPlanRecord.createdAt}
                plan={plan}
                quotaState={quotaState}
                isActivated={isActivated}
                isActivating={activatePlan.isPending}
                onActivate={(planId) => activatePlan.mutate({ planId })}
              />

              <div className="space-y-4 sm:space-y-5 md:space-y-8 xl:col-span-7">
                <InputsStrip
                  items={inputMetrics}
                  hasLiveData={hasLiveData}
                  loading={isDataLoading}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-navy text-base font-semibold sm:text-xl md:text-2xl">
                    توزيع الري حسب المناطق
                  </h2>
                  <div className="flex items-center gap-2 text-[10px] font-medium text-slate-400 uppercase sm:text-xs">
                    <Cpu className="h-3.5 w-3.5" />
                    {latestPlanRecord.modelUsed ?? DEFAULT_MODEL_LABEL}
                  </div>
                </div>

                <motion.div
                  className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2"
                  variants={variants.staggerFast}
                  initial="hidden"
                  animate="show"
                >
                  {plan.zones?.map((zone, i) => (
                    <ZoneCard key={zone.zoneId ?? i} zone={zone} idx={i} />
                  ))}
                </motion.div>

                <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:items-center sm:gap-4 sm:p-4 md:gap-6 md:rounded-3xl md:p-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white sm:h-12 sm:w-12">
                    <Droplets className="text-teal h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold sm:text-base">
                      توفير مياه بنسبة ~15%
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      مقارنة بالري التقليدي • بناءً على معادلات FAO-56 المخصصة
                      لمناخ الصحراء الغربية
                    </div>
                  </div>
                  <ArrowLeft className="h-5 w-5 shrink-0 text-slate-400" />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full overflow-hidden border-t pt-6 sm:pt-8">
        <PlanHistorySection
          farmId={farmId}
          onActivate={(planId) => activatePlan.mutate({ planId })}
        />
      </div>
    </div>
  );
}
