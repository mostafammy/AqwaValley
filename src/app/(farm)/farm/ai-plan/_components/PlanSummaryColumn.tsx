"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Play,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardBody, CardHeader, CardTitle } from "~/app/_components/UI/Card";
import { springs, tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";
import type { PlanView, QuotaState } from "./ai-plan.types";
import {
  formatCubicMeters,
  formatDate,
  getSafeConfidence,
} from "./ai-plan.utils";
import { ConfidenceRing } from "./ConfidenceRing";

function SummaryAmbient({
  quotaState,
  children,
}: {
  quotaState: QuotaState;
  children: ReactNode;
}) {
  return (
    <div className="group relative overflow-hidden rounded-panal">
      <motion.div
        className="pointer-events-none absolute -top-16 -left-16 z-0 h-44 w-44 rounded-full opacity-50 blur-3xl"
        animate={{
          x: quotaState === "warning" ? -8 : 0,
          y: quotaState === "warning" ? -8 : 0,
          backgroundColor:
            quotaState === "warning"
              ? "rgba(251,191,36,0.5)"
              : "rgba(13,158,126,0.45)",
        }}
        transition={springs.silk}
      />
      <motion.div
        className="pointer-events-none absolute -right-20 -bottom-20 z-0 h-52 w-52 rounded-full opacity-70 blur-3xl"
        animate={{
          x: quotaState === "warning" ? 8 : 0,
          y: quotaState === "warning" ? 8 : 0,
          backgroundColor:
            quotaState === "warning"
              ? "rgba(254,215,170,0.35)"
              : "rgba(165,243,252,0.35)",
        }}
        transition={springs.silk}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function PlanSummaryColumn({
  planId,
  createdAt,
  plan,
  quotaState,
  isActivated,
  isActivating,
  onActivate,
}: {
  planId: string;
  createdAt: Date | string;
  plan: PlanView;
  quotaState: QuotaState;
  isActivated: boolean;
  isActivating: boolean;
  onActivate: (planId: string) => void;
}) {
  const totalLitres = plan.totalLitres ?? 0;

  return (
    <div className="space-y-4 sm:space-y-5 md:space-y-8 xl:col-span-5">
      <SummaryAmbient quotaState={quotaState}>
        <Card>
          <CardBody className="p-4 sm:p-6 md:p-8">
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center sm:gap-4 md:mb-8">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold tracking-widest text-slate-500 uppercase sm:text-xs">
                  ملخص الخطة
                </div>
                <div className="text-navy mt-1 text-lg font-semibold sm:text-2xl">
                  إجمالي الري اليوم
                </div>
              </div>
              <ConfidenceRing value={getSafeConfidence(plan.confidence)} />
            </div>

            <div className="flex items-baseline gap-2 sm:gap-3">
              <span className="text-navy text-3xl font-semibold tabular-nums sm:text-4xl md:text-6xl">
                {formatCubicMeters(totalLitres)}
              </span>
              <span className="text-xl text-slate-300 sm:text-2xl md:text-3xl">
                م³
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500 sm:text-sm">
              {totalLitres.toLocaleString("ar-EG")} لتر
            </div>

            {plan.quotaWarning && (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs font-medium text-amber-700 sm:mt-8 sm:gap-3 sm:rounded-3xl sm:px-5 sm:py-4 sm:text-sm">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0 sm:h-5 sm:w-5" />
                <span className="leading-relaxed">
                  تم تقليص الكمية لتناسب الحصة المتبقية
                </span>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3 border-t pt-4 text-xs sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pt-6 sm:text-sm">
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400 sm:text-xs">
                  تاريخ التوليد
                </div>
                <div className="text-navy leading-snug font-medium">
                  {formatDate(createdAt)}
                </div>
              </div>

              <div
                className={cn(
                  "flex items-center gap-2 self-start rounded-3xl px-4 py-2 text-xs font-medium sm:self-auto sm:px-5 sm:text-sm",
                  isActivated
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700",
                )}
              >
                {isActivated ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <div className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                )}
                {isActivated ? "مُفعّلة" : "قيد المراجعة"}
              </div>
            </div>
          </CardBody>
        </Card>
      </SummaryAmbient>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-teal-50">
              <Sparkles className="text-teal h-4 w-4" />
            </div>
            <CardTitle>تحليل المهندس الزراعي</CardTitle>
          </div>
        </CardHeader>
        <CardBody className="pt-2">
          <p className="leading-relaxed text-slate-600">
            “{plan.reasoning ?? "—"}”
          </p>
          {plan.nextIrrigationDate && (
            <div className="text-teal mt-6 flex items-center gap-2 text-sm font-medium">
              <Calendar className="h-4 w-4" />
              الري القادم المقترح: {plan.nextIrrigationDate}
            </div>
          )}
        </CardBody>
      </Card>

      {!isActivated && (
        <motion.button
          onClick={() => onActivate(planId)}
          disabled={isActivating}
          whileTap={tapFeedback}
          whileHover={{ scale: 1.01 }}
          transition={springs.snappy}
          className="btn btn-primary w-full py-5 text-base font-semibold"
        >
          <Play className="h-5 w-5" />
          {isActivating ? "جاري الاعتماد..." : "اعتماد وتفعيل الخطة"}
        </motion.button>
      )}
    </div>
  );
}
