"use client";

import { Activity, Droplets, Gauge, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Badge } from "~/app/_components/UI/Badge";
import { Card, CardBody } from "~/app/_components/UI/Card";
import { IrrigateEmptyState } from "./IrrigateEmptyState";
import { IrrigateHeader } from "./IrrigateHeader";
import {
  getConfidenceLabel,
  getIrrigationStatusMeta,
  LITERS_PER_CUBIC_METER,
} from "./irrigationSimulation";
import { OverallProgressCard } from "./OverallProgressCard";
import { AnimatedStatBox, TimerBox } from "./StatBoxes";
import { useIrrigationSession } from "./useIrrigationSession";
import { WellInfoRow } from "./WellInfoRow";
import { ZoneStatusCard } from "./ZoneStatusCard";

interface IrrigateClientProps {
  farmId: string;
  farmName: string;
}

export function IrrigateClient({ farmId, farmName }: IrrigateClientProps) {
  const {
    plan,
    totalLiters,
    running,
    done,
    seconds,
    litersPumped,
    overallPct,
    remainingLiters,
    farmWellControls,
    handleStart,
    handleStop,
  } = useIrrigationSession({ farmId });

  if (!plan) {
    return <IrrigateEmptyState farmName={farmName} />;
  }

  const statusMeta = getIrrigationStatusMeta(running, done);

  return (
    <div
      className="space-y-5 px-3 sm:space-y-6 sm:px-5 md:space-y-8 md:px-6"
      dir="rtl"
    >
      <IrrigateHeader
        farmName={farmName}
        running={running}
        done={done}
        totalLiters={totalLiters}
        onStart={handleStart}
        onStop={handleStop}
      />

      <div className="grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-12">
        <div className="space-y-5 sm:space-y-6 xl:col-span-5">
          <OverallProgressCard
            overallPct={overallPct}
            litersPumped={litersPumped}
            totalLiters={totalLiters}
            running={running}
            done={done}
            quotaWarning={plan.quotaWarning}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <AnimatedStatBox
              icon={Droplets}
              label="اللتر المضخ"
              value={litersPumped}
              unit="لتر"
              tone="blue"
            />
            <TimerBox seconds={seconds} />
            <AnimatedStatBox
              icon={Gauge}
              label="المتبقي"
              value={remainingLiters}
              unit="لتر"
              tone={remainingLiters === 0 ? "emerald" : "amber"}
            />
          </div>
        </div>

        <div className="space-y-4 sm:space-y-5 xl:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-navy text-lg font-semibold sm:text-xl">
              حالة المناطق
            </h2>
            <Badge variant={statusMeta.badgeVariant}>
              {statusMeta.badgeLabel}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
            {plan.zones?.map((zone, i) => (
              <ZoneStatusCard
                key={zone.zoneId ?? i}
                zone={zone}
                idx={i}
                running={running}
                litersPumped={litersPumped}
                totalLiters={totalLiters}
              />
            ))}
          </div>

          {farmWellControls && farmWellControls.length > 0 && (
            <Card>
              <CardBody className="space-y-4 p-4 sm:p-5 md:p-6">
                <div>
                  <h3 className="text-navy flex items-center gap-2 text-sm font-semibold sm:text-base">
                    <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                    معرفة الآبار المُزودة للماء
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
                    عرض الآبار التي تمد مزرعتك بالماء وتدفقاتها المستهدفة (للاطلاع
                    فقط).
                  </p>
                </div>

                <div className="space-y-3">
                  {farmWellControls.map((wellControl) => (
                    <WellInfoRow
                      key={wellControl.wellId}
                      well={wellControl}
                    />
                  ))}
                </div>
              </CardBody>
            </Card>
          )}

          <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:items-center sm:gap-4 sm:p-4 md:p-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white sm:h-10 sm:w-10">
              <Activity className="h-4 w-4 text-blue-500 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-navy text-sm font-semibold">
                خطة الري المعتمدة
              </div>
              <div className="mt-0.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                {plan.zones?.length ?? 0} مناطق ·{" "}
                {(totalLiters / LITERS_PER_CUBIC_METER).toFixed(1)} م³ إجمالي ·{" "}
                {getConfidenceLabel(plan.zones?.[0]?.confidence)}
              </div>
            </div>
            <Link
              href="/farm/ai-plan"
              className="shrink-0 text-xs font-semibold text-blue-600 hover:underline"
            >
              عرض الخطة
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
