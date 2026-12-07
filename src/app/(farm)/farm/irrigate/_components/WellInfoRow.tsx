"use client";

import { Badge } from "~/app/_components/UI/Badge";
import {
  type FarmWellControl,
  VALVE_STATE_BADGE_MAP,
} from "./irrigationSimulation";

export function WellInfoRow({ well }: { well: FarmWellControl }) {
  const valveMeta = VALVE_STATE_BADGE_MAP[well.valveState];

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-navy truncate text-sm font-semibold">
            {well.wellName}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            الحالة: {well.status} · الصمام: {well.valveState}
          </div>
          {well.targetFlowRateM3Hr != null ? (
            <div className="mt-1 text-[11px] text-blue-600 sm:text-xs">
              التدفق المستهدف: {well.targetFlowRateM3Hr.toFixed(2)} م³/ساعة
            </div>
          ) : null}
          {well.maxFlowRateM3Hr != null ? (
            <div className="mt-0.5 text-[11px] text-slate-400 sm:text-xs">
              الحد الأقصى: {well.maxFlowRateM3Hr.toFixed(2)} م³/ساعة
            </div>
          ) : null}
        </div>
        <Badge variant={valveMeta.variant}>{valveMeta.label}</Badge>
      </div>
    </div>
  );
}
