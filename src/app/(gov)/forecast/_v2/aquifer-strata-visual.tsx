"use client";

import { useState } from "react";
import { Layers, Sparkles } from "lucide-react";

import type { HorizonMonths, SimulationMetrics } from "./types";

interface AquiferStrataVisualProps {
  districtName: string;
  currentLevelM: number;
  horizonMonths: HorizonMonths;
  metrics: SimulationMetrics;
  onQuickConserve: (targetPct: number) => void;
}

type LayerFocus = "current" | "baseline" | "simulated" | "critical";

function clampPct(val: number, min = 18, max = 88): number {
  return Math.min(max, Math.max(min, val));
}

export function AquiferStrataVisual({
  districtName,
  currentLevelM,
  horizonMonths,
  metrics,
  onQuickConserve,
}: AquiferStrataVisualProps) {
  const [focusedLayer, setFocusedLayer] = useState<LayerFocus>("simulated");

  const baselineAtHorizon = metrics.horizonBaselineLevelM;
  const simulatedAtHorizon = metrics.horizonSimulatedLevelM;
  const depthSaved = metrics.depthSavedAtHorizonM;
  const horizonLabel = `${horizonMonths} شهر`;
  const isConserving = metrics.reductionPct > 0;

  // Smart hydrological zoom around the active water table so even 0.5m changes are visible
  const windowMin =
    Math.min(currentLevelM, simulatedAtHorizon, baselineAtHorizon) - 4;
  const windowMax =
    Math.max(currentLevelM, simulatedAtHorizon, baselineAtHorizon) + 6;
  const criticalIsNear = metrics.criticalDepthM <= windowMax + 15;
  const effectiveMax = criticalIsNear
    ? Math.max(windowMax, metrics.criticalDepthM + 4)
    : windowMax;
  const span = Math.max(8, effectiveMax - windowMin);

  const toY = (depthM: number) =>
    clampPct(20 + ((depthM - windowMin) / span) * 62, 18, 84);

  const currentY = toY(currentLevelM);
  const baselineY = toY(baselineAtHorizon);
  const simulatedY = toY(simulatedAtHorizon);
  const criticalY = criticalIsNear ? toY(metrics.criticalDepthM) : 91;

  const waterTopY = isConserving ? Math.min(simulatedY, baselineY) : baselineY;
  const preservedBandHeight = isConserving
    ? Math.max(0, baselineY - simulatedY)
    : 0;

  return (
    <div className="flex h-full w-full min-w-0 flex-col justify-between rounded-[18px] border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(10,22,40,0.05)] sm:p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ebf4fb] text-[#1d6fa8]">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-bold text-[#0a1628] sm:text-base">
              مقطع الخزان الجوفي
            </h2>
          </div>
          <span className="rounded-full bg-[#ebf4fb] px-2.5 py-1 text-[11px] font-bold text-[#135a8a] tabular-nums">
            {districtName} · {horizonLabel}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          مقارنة عمق الخزان الحالي بالمتوقع بعد {horizonLabel}
        </p>
      </div>

      {/* Responsive SVG Cross-Section + Interactive Depth Cards */}
      <div className="my-4 flex flex-col items-stretch gap-4 min-[460px]:flex-row">
        <div className="mx-auto w-full max-w-[140px] shrink-0 min-[460px]:mx-0 min-[460px]:w-28">
          <svg
            viewBox="0 0 112 240"
            className="h-[220px] w-full overflow-hidden rounded-2xl border border-slate-200 shadow-inner min-[460px]:h-[250px]"
            role="img"
            aria-label={`مقطع عمق الخزان بعد ${horizonLabel}: الحالي ${currentLevelM.toFixed(1)} متر، بدون ترشيد ${baselineAtHorizon.toFixed(1)} متر، بعد الترشيد ${simulatedAtHorizon.toFixed(1)} متر`}
          >
            <defs>
              <linearGradient id="strataSoilGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f5ebd6" />
                <stop offset="45%" stopColor="#e7d6b5" />
                <stop offset="100%" stopColor="#d1c2a5" />
              </linearGradient>
              <linearGradient id="aquiferWaterGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2590d0" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#122240" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#0a1628" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="preservedBandGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#0d9e7e" stopOpacity="0.35" />
              </linearGradient>
            </defs>

            <rect
              x="0"
              y="0"
              width="112"
              height="240"
              fill="url(#strataSoilGrad)"
            />

            <rect
              x="0"
              y="0"
              width="112"
              height="14"
              fill="#c8a96a"
              fillOpacity="0.65"
            />
            <text
              x="56"
              y="10"
              textAnchor="middle"
              fill="#422f0b"
              fontSize="8"
              fontWeight="700"
            >
              سطح الأرض (0 م)
            </text>

            <line
              x1="0"
              y1="36"
              x2="112"
              y2="36"
              stroke="#b69d74"
              strokeOpacity="0.35"
              strokeDasharray="3 3"
            />
            <line
              x1="0"
              y1="68"
              x2="112"
              y2="68"
              stroke="#b69d74"
              strokeOpacity="0.35"
              strokeDasharray="3 3"
            />

            <rect
              x="0"
              y={`${waterTopY}%`}
              width="112"
              height={`${100 - waterTopY}%`}
              fill="url(#aquiferWaterGrad)"
            />

            {isConserving && preservedBandHeight > 0.2 && (
              <rect
                x="0"
                y={`${simulatedY}%`}
                width="112"
                height={`${Math.max(2, preservedBandHeight)}%`}
                fill="url(#preservedBandGrad)"
              />
            )}

            <line
              x1="0"
              y1={`${currentY}%`}
              x2="112"
              y2={`${currentY}%`}
              stroke="#ffffff"
              strokeWidth={focusedLayer === "current" ? 2.5 : 1.5}
              strokeOpacity="0.9"
            />

            <line
              x1="0"
              y1={`${baselineY}%`}
              x2="112"
              y2={`${baselineY}%`}
              stroke="#60a5fa"
              strokeWidth={focusedLayer === "baseline" ? 3 : 2}
              strokeDasharray="4 2"
            />

            {isConserving && (
              <line
                x1="0"
                y1={`${simulatedY}%`}
                x2="112"
                y2={`${simulatedY}%`}
                stroke="#2dd4bf"
                strokeWidth={focusedLayer === "simulated" ? 3 : 2.5}
              />
            )}

            <rect
              x="0"
              y={`${criticalY}%`}
              width="112"
              height={`${100 - criticalY}%`}
              fill="#dc2626"
              fillOpacity="0.18"
            />
            <line
              x1="0"
              y1={`${criticalY}%`}
              x2="112"
              y2={`${criticalY}%`}
              stroke="#ef4444"
              strokeWidth={focusedLayer === "critical" ? 3 : 2}
              strokeDasharray="5 3"
            />
          </svg>
        </div>

        {/* Interactive Depth Readout Buttons */}
        <div className="flex flex-1 flex-col justify-between gap-2 text-xs tabular-nums">
          <button
            type="button"
            onClick={() => setFocusedLayer("current")}
            className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-right transition-all ${
              focusedLayer === "current"
                ? "border-slate-400 bg-slate-100 ring-2 ring-slate-300/60"
                : "border-slate-200 bg-slate-50 hover:bg-slate-100"
            }`}
          >
            <span className="block text-[11px] font-medium text-slate-500">
              المنسوب الحالي (الأساس)
            </span>
            <span className="font-bold text-[#0a1628]">
              {currentLevelM.toFixed(2)} م
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFocusedLayer("baseline")}
            className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-right transition-all ${
              focusedLayer === "baseline"
                ? "border-[#1d6fa8] bg-[#ebf4fb] ring-2 ring-[#1d6fa8]/25"
                : "border-slate-200 bg-white hover:border-[#1d6fa8]/40"
            }`}
          >
            <span className="block text-[11px] font-medium text-slate-500">
              بدون ترشيد ({horizonLabel})
            </span>
            <span className="font-bold text-[#1d6fa8]">
              {baselineAtHorizon.toFixed(2)} م
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFocusedLayer("simulated");
              if (!isConserving) onQuickConserve(30);
            }}
            className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-right transition-all ${
              isConserving
                ? "border-[#0d9e7e] bg-[#e6f7f2] ring-2 ring-[#0d9e7e]/20"
                : "border-dashed border-[#0d9e7e]/50 bg-[#e6f7f2]/35 hover:bg-[#e6f7f2]/70"
            }`}
          >
            <span className="block text-[11px] font-medium text-slate-600">
              بعد الترشيد ({horizonLabel})
            </span>
            <span
              className={`font-bold ${
                isConserving ? "text-[#065f46]" : "text-[#0d9e7e]"
              }`}
            >
              {isConserving
                ? `${simulatedAtHorizon.toFixed(2)} م`
                : "اضغط لتجربة -30%"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFocusedLayer("critical")}
            className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-right transition-all ${
              focusedLayer === "critical"
                ? "border-red-400 bg-red-100/80 ring-2 ring-red-300/50"
                : "border-red-200 bg-red-50/70 hover:bg-red-100/60"
            }`}
          >
            <span className="block text-[11px] font-medium text-red-700">
              الحد الحرج
            </span>
            <span className="font-bold text-red-800">
              {metrics.criticalDepthM.toFixed(1)} م
            </span>
          </button>
        </div>
      </div>

      {isConserving ? (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#e6f7f2] px-3 py-2.5 text-xs font-semibold text-[#065f46] tabular-nums">
          <span>
            عمق مائي مُنقَذ خلال {horizonLabel}: {depthSaved.toFixed(2)} متر
          </span>
          <button
            type="button"
            onClick={() => onQuickConserve(0)}
            className="cursor-pointer rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            إعادة ضبط
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onQuickConserve(30)}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0d9e7e]/30 bg-[#e6f7f2]/60 px-3 py-2.5 text-xs font-bold text-[#065f46] transition-colors hover:bg-[#e6f7f2]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>تطبيق ترشيد مكثف (-30%) ومقارنة المنسوب</span>
        </button>
      )}
    </div>
  );
}
