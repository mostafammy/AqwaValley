import { describe, expect, it } from "vitest";

import {
  buildOasisComparisonMetrics,
  buildOasisTriageList,
  buildSimulatedSeries,
  clampReductionPct,
  computeCombinedReductionPct,
  computeCriticalDepthM,
  computeHumanImpactLedger,
  computeScenarioYearsGained,
  computeSimulationMetrics,
  findMatchingScenarioId,
  formatCriticalYearShift,
  formatYearsGainedBadge,
  getSustainabilityMeta,
  getTrendMeta,
  presetToPolicyLevers,
  translateReasonCode,
} from "~/app/(gov)/forecast/_v2/forecast-v2-helpers";
import type {
  ForecastPointPayload,
  ForecastScenarioPayload,
  ForecastSummaryPayload,
} from "~/app/(gov)/forecast/_v2/types";

const BASE_SUMMARY: ForecastSummaryPayload = {
  districtId: "d1",
  districtName: "الخارجة",
  currentLevelM: 125,
  annualDepletionRateM: 1.0,
  yearsUntilCritical: 20,
  sustainabilityScore: 50,
  lastUpdated: "2026-12-08T10:00:00.000Z",
  trend: "declining",
};

const BASE_POINTS: ForecastPointPayload[] = Array.from(
  { length: 25 },
  (_, index) => ({
    date: new Date(2026, 0 + index, 1).toISOString(),
    predictedLevel: Number((125 + index / 12).toFixed(2)),
    lowerBound: Number((123 + index / 12).toFixed(2)),
    upperBound: Number((127 + index / 12).toFixed(2)),
  }),
);

const SCENARIOS: ForecastScenarioPayload[] = [
  {
    id: "business_as_usual",
    name: "الاستهلاك الحالي",
    description: "استمرار النمط الحالي.",
    impactOnDepletionPct: 0,
    predictedLevelAfter12m: 126,
  },
  {
    id: "moderate_conservation",
    name: "ترشيد متوسط",
    description: "تقليل ١٥٪.",
    impactOnDepletionPct: -15,
    predictedLevelAfter12m: 125.85,
  },
  {
    id: "aggressive_conservation",
    name: "ترشيد مكثف",
    description: "تقليل ٣٠٪.",
    impactOnDepletionPct: -30,
    predictedLevelAfter12m: 125.7,
  },
];

describe("forecast-v2-helpers", () => {
  it("clamps conservation reduction percentage to [0, 45]", () => {
    expect(clampReductionPct(-10)).toBe(0);
    expect(clampReductionPct(18.6)).toBe(19);
    expect(clampReductionPct(90)).toBe(45);
    expect(clampReductionPct(Number.NaN)).toBe(0);
  });

  it("derives critical depth consistently and handles zero depletion", () => {
    expect(computeCriticalDepthM(BASE_SUMMARY)).toBe(145);
    expect(
      computeCriticalDepthM({
        currentLevelM: 125,
        annualDepletionRateM: 0,
        yearsUntilCritical: Number.POSITIVE_INFINITY,
      }),
    ).toBe(210);
  });

  it("computes zero gain at 0% reduction and exact gain at 30% reduction", () => {
    const baseline = computeSimulationMetrics(BASE_SUMMARY, 0, 24);
    expect(baseline.yearsGained).toBe(0);
    expect(baseline.depthSavedAtHorizonM).toBe(0);
    expect(baseline.effectiveDepletionRateM).toBe(1);

    const conserved = computeSimulationMetrics(BASE_SUMMARY, 30, 24);
    expect(conserved.effectiveDepletionRateM).toBe(0.7);
    expect(conserved.simulatedYearsUntilCritical).toBe(28.6);
    expect(conserved.yearsGained).toBe(8.6);
    expect(conserved.depthSavedAtHorizonM).toBe(0.6);
  });

  it("combines 3 policy levers and round-trips presets accurately", () => {
    expect(
      computeCombinedReductionPct({
        smartDripAdoptionPct: 100,
        seasonalQuotaCapPct: 14,
        leakRecoveryPct: 7,
      }),
    ).toBe(45);

    const preset30 = presetToPolicyLevers(30);
    expect(computeCombinedReductionPct(preset30)).toBe(30);
    expect(computeCombinedReductionPct(presetToPolicyLevers(0))).toBe(0);
  });

  it("computes human impact ledger (critical year shift, m3 saved, feddans)", () => {
    const metrics = computeSimulationMetrics(BASE_SUMMARY, 30, 24);
    const ledger = computeHumanImpactLedger(metrics, 42_000_000, 24, 2026);

    expect(ledger.baselineCriticalYear).toBe(2046);
    expect(ledger.simulatedCriticalYear).toBe(2055);
    expect(ledger.waterSavedMillionM3).toBe(25.2);
    expect(ledger.feddansProtected).toBe(6000);
    expect(formatCriticalYearShift(ledger)).toBe("2046 → 2055");
    expect(
      formatCriticalYearShift({
        baselineCriticalYear: 2657,
        simulatedCriticalYear: 2657,
        yearsGained: 0,
        waterSavedMillionM3: 0,
        feddansProtected: 0,
      }),
    ).toBe("آمن (+80 سنة)");
    expect(
      formatYearsGainedBadge({
        ...metrics,
        baseYearsUntilCritical: 630,
        yearsGained: 270.3,
        reductionPct: 30,
      }),
    ).toBe("حماية +30%");
    expect(formatYearsGainedBadge(metrics)).toBe("+8.6 سنة إضافية");
  });

  it("slices simulated series by horizon with nested 80% & 95% bands", () => {
    const series12 = buildSimulatedSeries(BASE_POINTS, BASE_SUMMARY, 30, 12);
    expect(series12).toHaveLength(13);
    expect(series12[0]?.confidenceRange).toEqual([123, 127]);
    expect(series12[0]?.confidence80Range).toEqual([123.69, 126.31]);
    expect(series12[12]?.depthSavedM).toBe(0.3);
    expect(series12[12]?.simulatedLevel).toBe(125.7);

    const series24 = buildSimulatedSeries(BASE_POINTS, BASE_SUMMARY, 0, 24);
    expect(series24).toHaveLength(25);
    expect(series24[24]?.simulatedLevel).toBe(series24[24]?.predictedLevel);
  });

  it("ranks governorate oases by urgency (critical -> declining -> stable)", () => {
    const triaged = buildOasisTriageList([
      { id: "s1", name: "الفرافرة", annualDepletionRateM: 0.35 },
      { id: "c1", name: "الخارجة", annualDepletionRateM: 1.85 },
      { id: "d1", name: "الداخلة", annualDepletionRateM: 0.95 },
    ]);

    expect(triaged.map((o) => o.name)).toEqual(["الخارجة", "الداخلة", "الفرافرة"]);
    expect(triaged[0]?.urgency).toBe("critical");
    expect(triaged[1]?.urgency).toBe("declining");
    expect(triaged[2]?.urgency).toBe("stable");
  });

  it("computes normalized comparison deltas and side-by-side comparison metrics", () => {
    const comparePoints: ForecastPointPayload[] = BASE_POINTS.map((p, idx) => ({
      ...p,
      predictedLevel: Number((145 + (idx / 12) * 1.5).toFixed(2)),
    }));
    const comparedSeries = buildSimulatedSeries(
      BASE_POINTS,
      BASE_SUMMARY,
      30,
      24,
      comparePoints,
    );
    expect(comparedSeries[0]?.primaryDeltaM).toBe(0);
    expect(comparedSeries[0]?.compareDeltaM).toBe(0);
    expect(comparedSeries[24]?.compareDeltaM).toBe(3);

    const compareSummary: ForecastSummaryPayload = {
      ...BASE_SUMMARY,
      districtId: "d2",
      districtName: "الداخلة",
      currentLevelM: 145,
      annualDepletionRateM: 1.5,
      sustainabilityScore: 25,
    };
    const comparison = buildOasisComparisonMetrics(
      BASE_SUMMARY,
      compareSummary,
      24,
    );
    expect(comparison.fasterDepletingName).toBe("الداخلة");
    expect(comparison.depletionGapPct).toBe(50);
    expect(comparison.primaryHorizonDropM).toBe(2);
    expect(comparison.compareHorizonDropM).toBe(3);
  });

  it("matches scenario ids, translates reason codes, and maps thresholds", () => {
    expect(findMatchingScenarioId(SCENARIOS, 0)).toBe("business_as_usual");
    expect(findMatchingScenarioId(SCENARIOS, 15)).toBe("moderate_conservation");
    expect(findMatchingScenarioId(SCENARIOS, 22)).toBe("custom");
    expect(computeScenarioYearsGained(BASE_SUMMARY, -30)).toBe(8.6);
    expect(translateReasonCode("DEPLETION_RATE_CRITICAL")).toContain("الحرج");

    expect(getTrendMeta("stable").label).toBe("مستقر");
    expect(getTrendMeta("declining").label).toBe("متناقص");
    expect(getTrendMeta("critical").label).toBe("حرج");

    expect(getSustainabilityMeta(75).badgeVariant).toBe("ok");
    expect(getSustainabilityMeta(50).badgeVariant).toBe("warn");
    expect(getSustainabilityMeta(30).badgeVariant).toBe("danger");
  });
});
