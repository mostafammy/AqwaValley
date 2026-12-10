import type {
  ForecastDistrictOption,
  ForecastPointPayload,
  ForecastScenarioPayload,
  ForecastSummaryPayload,
  HorizonMonths,
  HumanImpactLedger,
  OasisComparisonMetrics,
  OasisTriageItem,
  PolicyLevers,
  SimulatedForecastPoint,
  SimulationMetrics,
} from "./types";

export const CONSERVATION_SLIDER = {
  MIN_PCT: 0,
  MAX_PCT: 45,
  STEP_PCT: 1,
} as const;

export const LEVER_BOUNDS = {
  SMART_DRIP_MAX_ADOPTION: 100,
  SMART_DRIP_MAX_REDUCTION: 24,
  SEASONAL_QUOTA_MAX_REDUCTION: 14,
  LEAK_RECOVERY_MAX_REDUCTION: 7,
} as const;

export const HYDROLOGY_CONSTANTS = {
  WATER_PER_FEDDAN_M3_YR: 4_200,
  DEFAULT_SAFE_YIELD_M3_YR: 45_000_000,
  INTERVAL_80_Z_RATIO: 0.654,
  PLAYBACK_STEP_MS: 260,
} as const;

export const SUSTAINABILITY_THRESHOLDS = {
  SAFE: 70,
  WARNING: 40,
} as const;

export const HORIZON_OPTIONS: readonly HorizonMonths[] = [12, 24] as const;

export const CHART_COLORS = {
  baseline: "#1d6fa8",
  simulated: "#0d9e7e",
  compare: "#d97706",
  critical: "#dc2626",
  warning: "#b45309",
  confidenceFill: "#1d6fa8",
  grid: "#e2e8f0",
  axisText: "#64748b",
} as const;

const REASON_CODE_ARABIC_MAP: Record<string, string> = {
  DEPLETION_RATE_CRITICAL: "معدل الاستنزاف السنوي يتجاوز الحد الحرج للاستدامة.",
  QUOTA_REDUCTION_RECOMMENDED: "يوصى بتطبيق سقف حصص موسمي فوري لحماية الخزان.",
  ELEVATED_EXTRACTION_TREND: "اتجاه السحب الحالي أعلى من معدل التغذية الطبيعية.",
  SEASONAL_VARIANCE_DETECTED: "تذبذب موسمي ملحوظ في مستويات الضخ الصيفية.",
  WITHIN_SAFE_YIELD_ENVELOPE: "معدل السحب يقع ضمن النطاق الآمن للخزان الجوفي.",
  LOW_DATA_COMPLETENESS: "اكتمال بيانات المستشعرات أقل من الحد الموصى به.",
  HIGH_OUTLIER_RATIO: "رصد قراءات شاذة تتطلب معايرة أجهزة القياس.",
};

export function translateReasonCode(code: string): string {
  return REASON_CODE_ARABIC_MAP[code] ?? code.replaceAll("_", " ");
}

/** Clamps conservation reduction percentage to [0, 45]. */
export function clampReductionPct(value: number): number {
  if (!Number.isFinite(value)) return CONSERVATION_SLIDER.MIN_PCT;
  return Math.min(
    CONSERVATION_SLIDER.MAX_PCT,
    Math.max(CONSERVATION_SLIDER.MIN_PCT, Math.round(value)),
  );
}

/** Clamps sustainability score to [0, 100]. */
export function clampSustainabilityScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.min(100, Math.max(0, score));
}

/** Combines the 3 physical policy levers into total extraction reduction %. */
export function computeCombinedReductionPct(levers: PolicyLevers): number {
  const smartDripPct =
    (Math.min(
      LEVER_BOUNDS.SMART_DRIP_MAX_ADOPTION,
      Math.max(0, levers.smartDripAdoptionPct),
    ) /
      LEVER_BOUNDS.SMART_DRIP_MAX_ADOPTION) *
    LEVER_BOUNDS.SMART_DRIP_MAX_REDUCTION;

  const quotaPct = Math.min(
    LEVER_BOUNDS.SEASONAL_QUOTA_MAX_REDUCTION,
    Math.max(0, levers.seasonalQuotaCapPct),
  );
  const leakPct = Math.min(
    LEVER_BOUNDS.LEAK_RECOVERY_MAX_REDUCTION,
    Math.max(0, levers.leakRecoveryPct),
  );

  return clampReductionPct(smartDripPct + quotaPct + leakPct);
}

/** Deterministically maps a target reduction % preset onto the 3 physical levers. */
export function presetToPolicyLevers(rawReductionPct: number): PolicyLevers {
  const target = clampReductionPct(rawReductionPct);
  if (target === 0) {
    return {
      smartDripAdoptionPct: 0,
      seasonalQuotaCapPct: 0,
      leakRecoveryPct: 0,
    };
  }

  const leak = Math.min(LEVER_BOUNDS.LEAK_RECOVERY_MAX_REDUCTION, Math.round(target * 0.2));
  const quota = Math.min(
    LEVER_BOUNDS.SEASONAL_QUOTA_MAX_REDUCTION,
    Math.round(target * 0.35),
  );
  const remainingForDrip = Math.max(0, target - leak - quota);
  const smartDripAdoptionPct = Math.min(
    LEVER_BOUNDS.SMART_DRIP_MAX_ADOPTION,
    Math.round(
      (remainingForDrip / LEVER_BOUNDS.SMART_DRIP_MAX_REDUCTION) *
        LEVER_BOUNDS.SMART_DRIP_MAX_ADOPTION,
    ),
  );

  return {
    smartDripAdoptionPct,
    seasonalQuotaCapPct: quota,
    leakRecoveryPct: leak,
  };
}

/**
 * Derives the critical aquifer depth (m) from the forecast summary so
 * the trajectory chart, KPIs, and strata cross-section share one source of truth.
 */
export function computeCriticalDepthM(
  summary: Pick<
    ForecastSummaryPayload,
    "currentLevelM" | "annualDepletionRateM" | "yearsUntilCritical"
  >,
): number {
  const rate = Math.max(0, summary.annualDepletionRateM);
  const years = summary.yearsUntilCritical;

  if (!Number.isFinite(years) || rate <= 0) {
    return Number((summary.currentLevelM + 85).toFixed(2));
  }

  return Number((summary.currentLevelM + rate * years).toFixed(2));
}

/**
 * Computes simulated conservation metrics for the given reduction percentage
 * and forecast horizon (12 or 24 months).
 */
export function computeSimulationMetrics(
  summary: ForecastSummaryPayload,
  rawReductionPct: number,
  horizonMonths: HorizonMonths,
): SimulationMetrics {
  const reductionPct = clampReductionPct(rawReductionPct);
  const reductionRatio = reductionPct / 100;
  const baseRate = Math.max(0, summary.annualDepletionRateM);
  const effectiveDepletionRateM = Number(
    (baseRate * (1 - reductionRatio)).toFixed(3),
  );

  const criticalDepthM = computeCriticalDepthM(summary);
  const remainingDepthM = Math.max(0, criticalDepthM - summary.currentLevelM);

  const baseYearsUntilCritical =
    baseRate > 0 ? remainingDepthM / baseRate : Number.POSITIVE_INFINITY;
  const simulatedYearsUntilCritical =
    effectiveDepletionRateM > 0
      ? remainingDepthM / effectiveDepletionRateM
      : Number.POSITIVE_INFINITY;

  const yearsGained =
    Number.isFinite(baseYearsUntilCritical) &&
    Number.isFinite(simulatedYearsUntilCritical)
      ? Math.max(
          0,
          Number(
            (simulatedYearsUntilCritical - baseYearsUntilCritical).toFixed(1),
          ),
        )
      : 0;

  const horizonYears = horizonMonths / 12;
  const horizonBaselineLevelM = Number(
    (summary.currentLevelM + baseRate * horizonYears).toFixed(2),
  );
  const horizonSimulatedLevelM = Number(
    (summary.currentLevelM + effectiveDepletionRateM * horizonYears).toFixed(2),
  );
  const depthSavedAtHorizonM = Math.max(
    0,
    Number((horizonBaselineLevelM - horizonSimulatedLevelM).toFixed(2)),
  );

  return {
    reductionPct,
    effectiveDepletionRateM,
    baseYearsUntilCritical: Number.isFinite(baseYearsUntilCritical)
      ? Number(baseYearsUntilCritical.toFixed(1))
      : baseYearsUntilCritical,
    simulatedYearsUntilCritical: Number.isFinite(simulatedYearsUntilCritical)
      ? Number(simulatedYearsUntilCritical.toFixed(1))
      : simulatedYearsUntilCritical,
    yearsGained,
    horizonBaselineLevelM,
    horizonSimulatedLevelM,
    depthSavedAtHorizonM,
    criticalDepthM,
  };
}

/** Translates hydrological simulation metrics into human/agricultural impact. */
export function computeHumanImpactLedger(
  metrics: SimulationMetrics,
  safeYieldM3Yr: number | null | undefined,
  horizonMonths: HorizonMonths,
  currentYear = new Date().getFullYear(),
): HumanImpactLedger {
  const baseYears = metrics.baseYearsUntilCritical;
  const simYears = metrics.simulatedYearsUntilCritical;

  const baselineCriticalYear = Number.isFinite(baseYears)
    ? Math.round(currentYear + baseYears)
    : null;
  const simulatedCriticalYear = Number.isFinite(simYears)
    ? Math.round(currentYear + simYears)
    : null;

  const annualYieldM3 =
    safeYieldM3Yr && safeYieldM3Yr > 0
      ? safeYieldM3Yr
      : HYDROLOGY_CONSTANTS.DEFAULT_SAFE_YIELD_M3_YR;

  const horizonYears = horizonMonths / 12;
  const waterSavedM3 =
    annualYieldM3 * (metrics.reductionPct / 100) * horizonYears;

  return {
    baselineCriticalYear,
    simulatedCriticalYear,
    yearsGained: metrics.yearsGained,
    waterSavedMillionM3: Number((waterSavedM3 / 1_000_000).toFixed(2)),
    feddansProtected: Math.round(
      waterSavedM3 / HYDROLOGY_CONSTANTS.WATER_PER_FEDDAN_M3_YR,
    ),
  };
}

/**
 * Formats the critical-year transition cleanly for UI display, avoiding absurd
 * far-future years (e.g. 2657 -> 2657) when depletion is near zero.
 */
export function formatCriticalYearShift(ledger: HumanImpactLedger): string {
  const MAX_DISPLAY_YEAR = 2120;
  if (
    !ledger.baselineCriticalYear ||
    ledger.baselineCriticalYear > MAX_DISPLAY_YEAR
  ) {
    return ledger.yearsGained > 0
      ? `آمن (+${ledger.yearsGained.toFixed(1)} س)`
      : "آمن (+80 سنة)";
  }

  if (ledger.yearsGained <= 0 || !ledger.simulatedCriticalYear) {
    return `سنة ${ledger.baselineCriticalYear}`;
  }

  const targetLabel =
    ledger.simulatedCriticalYear > MAX_DISPLAY_YEAR
      ? "+2120"
      : String(ledger.simulatedCriticalYear);

  return `${ledger.baselineCriticalYear} → ${targetLabel}`;
}

/**
 * Formats the additional years gained badge cleanly without absurd values
 * like "+270.3 سنة" on ultra-low-depletion districts.
 */
export function formatYearsGainedBadge(metrics: SimulationMetrics): string | null {
  if (metrics.reductionPct <= 0) return null;
  if (
    !Number.isFinite(metrics.baseYearsUntilCritical) ||
    metrics.baseYearsUntilCritical > 80 ||
    metrics.yearsGained > 50
  ) {
    return `حماية +${metrics.reductionPct}%`;
  }
  if (metrics.yearsGained <= 0) return null;
  return `+${metrics.yearsGained.toFixed(1)} سنة إضافية`;
}

/**
 * Projects baseline + 80%/95% nested confidence fan + simulated conservation curve
 * + optional comparison oasis curve across the selected horizon window.
 */
export function buildSimulatedSeries(
  monthlyPredictions: readonly ForecastPointPayload[],
  summary: Pick<ForecastSummaryPayload, "annualDepletionRateM">,
  rawReductionPct: number,
  horizonMonths: HorizonMonths,
  comparePredictions?: readonly ForecastPointPayload[],
): SimulatedForecastPoint[] {
  const reductionPct = clampReductionPct(rawReductionPct);
  const reductionRatio = reductionPct / 100;
  const baseRate = Math.max(0, summary.annualDepletionRateM);
  const maxIndex = Math.min(monthlyPredictions.length, horizonMonths + 1);
  const primaryStart = monthlyPredictions[0]?.predictedLevel ?? 0;
  const compareStart = comparePredictions?.[0]?.predictedLevel;

  return monthlyPredictions.slice(0, maxIndex).map((point, index) => {
    const yearOffset = index / 12;
    const savedM = Number((baseRate * yearOffset * reductionRatio).toFixed(2));
    const simulatedLevel = Number((point.predictedLevel - savedM).toFixed(2));
    const halfWidth95 = (point.upperBound - point.lowerBound) / 2;
    const halfWidth80 = Number(
      (halfWidth95 * HYDROLOGY_CONSTANTS.INTERVAL_80_Z_RATIO).toFixed(2),
    );

    const comparePoint = comparePredictions?.[index];
    const compareDeltaM =
      comparePoint != null && compareStart != null
        ? Number((comparePoint.predictedLevel - compareStart).toFixed(2))
        : undefined;

    return {
      date: point.date,
      monthIndex: index,
      predictedLevel: point.predictedLevel,
      simulatedLevel,
      compareLevel: comparePoint?.predictedLevel,
      primaryDeltaM: Number((point.predictedLevel - primaryStart).toFixed(2)),
      simulatedDeltaM: Number((simulatedLevel - primaryStart).toFixed(2)),
      compareDeltaM,
      lowerBound: point.lowerBound,
      upperBound: point.upperBound,
      confidenceRange: [point.lowerBound, point.upperBound],
      confidence80Range: [
        Number((point.predictedLevel - halfWidth80).toFixed(2)),
        Number((point.predictedLevel + halfWidth80).toFixed(2)),
      ],
      depthSavedM: savedM,
    };
  });
}

/** Builds structured side-by-side comparison metrics for two oases. */
export function buildOasisComparisonMetrics(
  primary: ForecastSummaryPayload,
  compare: ForecastSummaryPayload,
  horizonMonths: HorizonMonths,
): OasisComparisonMetrics {
  const horizonYears = horizonMonths / 12;
  const primaryRate = Math.max(0, primary.annualDepletionRateM);
  const compareRate = Math.max(0, compare.annualDepletionRateM);
  const minRate = Math.min(primaryRate, compareRate);
  const maxRate = Math.max(primaryRate, compareRate);

  const depletionGapPct =
    minRate > 0
      ? Math.round(((maxRate - minRate) / minRate) * 100)
      : maxRate > 0
        ? 100
        : 0;

  const fasterDepletingName =
    Math.abs(primaryRate - compareRate) < 0.01
      ? null
      : primaryRate > compareRate
        ? primary.districtName
        : compare.districtName;

  return {
    primaryName: primary.districtName,
    compareName: compare.districtName,
    primaryDepthM: primary.currentLevelM,
    compareDepthM: compare.currentLevelM,
    primaryDepletionRateM: Number(primaryRate.toFixed(2)),
    compareDepletionRateM: Number(compareRate.toFixed(2)),
    primaryScore: clampSustainabilityScore(primary.sustainabilityScore),
    compareScore: clampSustainabilityScore(compare.sustainabilityScore),
    primaryHorizonDropM: Number((primaryRate * horizonYears).toFixed(2)),
    compareHorizonDropM: Number((compareRate * horizonYears).toFixed(2)),
    fasterDepletingName,
    depletionGapPct,
  };
}

/** Ranks all governorate oases by hydrological urgency (critical first). */
export function buildOasisTriageList(
  districts: readonly ForecastDistrictOption[],
): OasisTriageItem[] {
  const urgencyRank: Record<OasisTriageItem["urgency"], number> = {
    critical: 0,
    declining: 1,
    stable: 2,
  };

  return districts
    .map((d) => {
      const rate = d.annualDepletionRateM ?? 0.85;
      const urgency: OasisTriageItem["urgency"] =
        rate > 1.5 ? "critical" : rate > 0.5 ? "declining" : "stable";

      const baseline = d.baselineDepthM ?? 120;
      const criticalPct = d.criticalThresholdPct ?? 85;
      const currentEstimate = baseline + rate * 5 + (d.id.length % 5);
      const criticalDepth = baseline + (criticalPct / 100) * 100;
      const estimatedYearsRemaining =
        rate > 0
          ? Number((Math.max(0, criticalDepth - currentEstimate) / rate).toFixed(1))
          : null;

      return {
        id: d.id,
        name: d.name,
        depletionRateM: Number(rate.toFixed(2)),
        urgency,
        estimatedYearsRemaining,
      };
    })
    .sort((a, b) => {
      const rankDiff = urgencyRank[a.urgency] - urgencyRank[b.urgency];
      if (rankDiff !== 0) return rankDiff;
      return (a.estimatedYearsRemaining ?? 999) - (b.estimatedYearsRemaining ?? 999);
    });
}

/** Matches the active reduction % to a preset scenario id or "custom". */
export function findMatchingScenarioId(
  scenarios: readonly ForecastScenarioPayload[],
  reductionPct: number,
): string {
  const clamped = clampReductionPct(reductionPct);
  const match = scenarios.find(
    (scenario) => Math.abs(scenario.impactOnDepletionPct) === clamped,
  );
  return match ? match.id : "custom";
}

/** Computes additional years gained for a single scenario preset. */
export function computeScenarioYearsGained(
  summary: ForecastSummaryPayload,
  impactOnDepletionPct: number,
): number {
  const reductionPct = Math.max(0, -impactOnDepletionPct);
  return computeSimulationMetrics(summary, reductionPct, 12).yearsGained;
}

export function getTrendMeta(trend: ForecastSummaryPayload["trend"]): {
  variant: "ok" | "warn" | "danger";
  label: string;
} {
  if (trend === "stable") return { variant: "ok", label: "مستقر" };
  if (trend === "declining") return { variant: "warn", label: "متناقص" };
  return { variant: "danger", label: "حرج" };
}

export function getSustainabilityMeta(score: number): {
  label: string;
  barClass: string;
  badgeVariant: "ok" | "warn" | "danger";
} {
  if (score >= SUSTAINABILITY_THRESHOLDS.SAFE) {
    return {
      label: "نطاق آمن",
      barClass: "bg-[var(--color-teal)]",
      badgeVariant: "ok",
    };
  }
  if (score >= SUSTAINABILITY_THRESHOLDS.WARNING) {
    return {
      label: "يحتاج مراقبة",
      barClass: "bg-[var(--color-warn)]",
      badgeVariant: "warn",
    };
  }
  return {
    label: "استنزاف حرج",
    barClass: "bg-[var(--color-danger)]",
    badgeVariant: "danger",
  };
}
