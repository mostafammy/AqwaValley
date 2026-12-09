import { and, eq, gte, sql } from "drizzle-orm";

import type { db as DbInstance } from "~/server/db";
import { district, sensorData, sensors, well } from "~/server/db/schema";
import {
  DataQualityFilter,
  FeaturePipeline,
  TimeAxisNormalizer,
} from "~/server/services/forecast/core/FeaturePipeline";
import { ClosedFormIntervalEstimator } from "~/server/services/forecast/core/interval/ClosedFormIntervalEstimator";
import { LinearRegressionTrainer } from "~/server/services/forecast/core/LinearRegressionTrainer";
import type { TrainedModel } from "~/server/services/forecast/core/LinearRegressionTrainer";
import { SQ13RiskEvaluator } from "~/server/services/forecast/core/risk/SQ13RiskEvaluator";
import type { RiskLevel } from "~/server/services/forecast/core/risk/IRiskEvaluator";
import type {
  PreparedSeries,
  RawSeriesPoint,
} from "~/server/services/forecast/core/FeaturePipeline";
import type { WellReading } from "~/server/services/forecast/types";

type Db = typeof DbInstance;

const DAY_MS = 24 * 60 * 60 * 1000;
const FORECAST_MONTHS = 24;
const HORIZON_YEARS = [5, 10, 25] as const;
const HISTORY_MONTHS = 24;
const MIN_OBSERVED_POINTS = 21;

// ---------------------------------------------------------------------------
// Public shapes (kept in sync with the forecast UI)
// ---------------------------------------------------------------------------

export type ForecastPoint = {
  date: string;
  predictedLevel: number;
  historicalLevel?: number;
  lowerBound: number;
  upperBound: number;
};

export type ConsumptionScenario = {
  id: string;
  name: string;
  description: string;
  impactOnDepletionPct: number;
  predictedLevelAfter12m: number;
};

export type ForecastSummary = {
  districtId: string;
  districtName: string;
  currentLevelM: number;
  annualDepletionRateM: number;
  yearsUntilCritical: number;
  sustainabilityScore: number; // 0-100
  lastUpdated: string;
  trend: "stable" | "declining" | "critical";
};

export type ForecastHorizon = {
  horizonYears: 5 | 10 | 25;
  flagType: string;
  riskLevel: RiskLevel;
  projectedLevelM: number;
  projectedStressPct: number;
};

export type ForecastProvenance = "observed" | "configured";

export type ForecastModelQuality = {
  rSquared: number;
  rmse: number;
  sampleCount: number;
};

export type DistrictForecast = {
  summary: ForecastSummary;
  monthlyPredictions: ForecastPoint[];
  scenarios: ConsumptionScenario[];
  horizons: ForecastHorizon[];
  provenance: ForecastProvenance;
  modelQuality: ForecastModelQuality;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function round(value: number, digits = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function toNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toReadings(points: RawSeriesPoint[]): WellReading[] {
  return points.map((point) => ({
    wellId: "district-aggregate",
    sensorId: "water-level-daily-avg",
    timestamp: point.timestamp,
    value: point.value,
  }));
}

function stressPct(levelM: number, baselineM: number): number {
  // Mirror the engine convention: baseline = 0% stress, baseline + 120m = 100%.
  const pct = ((levelM - baselineM) / 120) * 100;
  if (!Number.isFinite(pct)) return 0;
  return Math.max(0, Math.min(100, pct));
}

function riskToScore(level: RiskLevel): number {
  switch (level) {
    case "low":
      return 88;
    case "moderate":
      return 64;
    case "high":
      return 41;
    case "critical":
      return 19;
  }
}

// ---------------------------------------------------------------------------
// Engine wiring (same components used by the persisted forecast runtime)
// ---------------------------------------------------------------------------

const featurePipeline = new FeaturePipeline(
  new TimeAxisNormalizer(),
  new DataQualityFilter({ zScoreOutlierThreshold: 3 }),
);
const trainer = new LinearRegressionTrainer();
const intervalEstimator = new ClosedFormIntervalEstimator();
const riskEvaluator = new SQ13RiskEvaluator();

async function loadObservedDailySeries(
  db: Db,
  districtId: string,
  since: Date,
): Promise<RawSeriesPoint[]> {
  const dayBucket = sql`date_trunc('day', ${sensorData.timestamp})`;

  const rows = await db
    .select({
      day: sql<string>`${dayBucket}`,
      value: sql<number>`avg(${sensorData.value})`,
    })
    .from(sensorData)
    .innerJoin(sensors, eq(sensorData.sensorId, sensors.id))
    .innerJoin(well, eq(sensors.wellId, well.id))
    .where(
      and(
        eq(well.districtId, districtId),
        eq(sensors.type, "water_level"),
        gte(sensorData.timestamp, since),
      ),
    )
    .groupBy(dayBucket)
    .orderBy(dayBucket);

  return rows
    .map((row) => ({
      timestamp: new Date(row.day),
      value: toNumber(row.value, Number.NaN),
    }))
    .filter(
      (point) =>
        Number.isFinite(point.value) &&
        Number.isFinite(point.timestamp.getTime()),
    );
}

/**
 * Builds a deterministic daily series from configured aquifer parameters so the
 * same regression/interval/risk engine can still produce a physically coherent
 * forecast when live telemetry is missing, stale, or on a different datum.
 */
function buildConfiguredSeries(args: {
  baselineM: number;
  depletionMPerYear: number;
  now: Date;
}): RawSeriesPoint[] {
  const { baselineM, depletionMPerYear, now } = args;
  const start = addMonths(now, -HISTORY_MONTHS);
  const totalDays = Math.max(
    1,
    Math.round((now.getTime() - start.getTime()) / DAY_MS),
  );

  const points: RawSeriesPoint[] = [];
  for (let day = 0; day <= totalDays; day++) {
    const timestamp = new Date(start.getTime() + day * DAY_MS);
    const yearOffset = (day - totalDays) / 365;
    // Deliberately trend-only. Adding synthetic seasonality here would feed the
    // regression a signal larger than the configured depletion rate and can
    // produce a negative (recharging) slope for districts with low depletion.
    const value = baselineM + depletionMPerYear * yearOffset;
    points.push({ timestamp, value: Math.max(0, value) });
  }
  return points;
}

function isObservedSeriesUsable(
  points: RawSeriesPoint[],
  baselineM: number,
): boolean {
  if (points.length < MIN_OBSERVED_POINTS) return false;

  const latest = points[points.length - 1]!;
  // Reject telemetry that lives on a different datum / scale than the district
  // baseline (e.g. near-surface level instead of aquifer depth).
  if (latest.value < baselineM * 0.6 || latest.value > baselineM * 1.5) {
    return false;
  }

  const values = points.map((point) => point.value);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Number.isFinite(variance);
}

function trainSeries(
  scopeId: string,
  points: RawSeriesPoint[],
): { prepared: PreparedSeries; model: TrainedModel } {
  const prepared = featurePipeline.prepare(scopeId, toReadings(points));
  const model = trainer.train(prepared);
  return { prepared, model };
}

// ---------------------------------------------------------------------------
// View assembly
// ---------------------------------------------------------------------------

export async function getDistrictAquiferForecastView(
  db: Db,
  districtId: string,
): Promise<DistrictForecast> {
  const rows = await db
    .select({
      id: district.id,
      name: district.name,
      baselineDepthM: district.baselineDepthM,
      annualDepletionRateM: district.annualDepletionRateM,
      warningThresholdPct: district.warningThresholdPct,
      criticalThresholdPct: district.criticalThresholdPct,
    })
    .from(district)
    .where(eq(district.id, districtId))
    .limit(1);

  const d = rows[0];
  if (!d) {
    throw new Error("District not found");
  }

  const baselineM = toNumber(d.baselineDepthM, 100);
  const configuredRate = Math.max(0, toNumber(d.annualDepletionRateM, 0.5));
  const warningThresholdPct = toNumber(d.warningThresholdPct, 70);
  const criticalThresholdPct = toNumber(d.criticalThresholdPct, 85);

  const now = new Date();
  const observedSince = addMonths(now, -HISTORY_MONTHS);
  const observed = await loadObservedDailySeries(db, districtId, observedSince);

  const useObserved = isObservedSeriesUsable(observed, baselineM);

  const trainingPoints = useObserved
    ? observed
    : buildConfiguredSeries({
        baselineM,
        depletionMPerYear: configuredRate,
        now,
      });
  const provenance: ForecastProvenance = useObserved
    ? "observed"
    : "configured";

  const { prepared, model } = trainSeries(districtId, trainingPoints);
  const quality = trainer.evaluateQuality(model, prepared);

  const firstTimestamp = prepared.points[0]?.timestamp ?? trainingPoints[0]!.timestamp;
  const anchorTimestamp = useObserved
    ? prepared.points[prepared.points.length - 1]!.timestamp
    : now;

  const xFor = (date: Date) =>
    (date.getTime() - firstTimestamp.getTime()) / DAY_MS;

  const xAnchor = xFor(anchorTimestamp);
  const currentLevelM = model.coefficients.slope * xAnchor + model.coefficients.intercept;

  const depletionMPerYear = Math.max(0, model.coefficients.slope * 365);

  // Monthly trajectory with 80% prediction intervals.
  const monthlyDates: Date[] = [];
  const monthlyX: number[] = [];
  for (let month = 0; month <= FORECAST_MONTHS; month++) {
    const date = addMonths(anchorTimestamp, month);
    monthlyDates.push(date);
    monthlyX.push(xFor(date));
  }

  const interval80 = intervalEstimator.estimate({
    model,
    xValues: monthlyX,
    level: 0.8,
  });

  const monthlyPredictions: ForecastPoint[] = monthlyDates.map((date, index) => {
    const point = interval80[index]!;
    return {
      date: date.toISOString(),
      predictedLevel: round(point.yHat),
      historicalLevel: index === 0 ? round(currentLevelM) : undefined,
      lowerBound: round(Math.max(0, point.lower)),
      upperBound: round(Math.max(0, point.upper)),
    };
  });

  // 5 / 10 / 25-year risk horizons from the same fitted model.
  const horizonX = HORIZON_YEARS.map((years) => xAnchor + years * 365);
  const interval95 = intervalEstimator.estimate({
    model,
    xValues: horizonX,
    level: 0.95,
  });

  const riskFlags = riskEvaluator.evaluate(
    HORIZON_YEARS.map((years, index) => {
      const point = interval95[index]!;
      return {
        horizonYears: years,
        projectedStressPct: stressPct(point.yHat, baselineM),
        projectedStressPctUpper95: stressPct(point.upper ?? point.yHat, baselineM),
      };
    }),
    { warningThresholdPct, criticalThresholdPct },
  );

  const horizons: ForecastHorizon[] = HORIZON_YEARS.map((years, index) => {
    const flag = riskFlags.horizons[index]!;
    const point = interval95[index]!;
    return {
      horizonYears: years,
      flagType: flag.flagType,
      riskLevel: flag.riskLevel,
      projectedLevelM: round(point.yHat),
      projectedStressPct: round(stressPct(point.yHat, baselineM), 1),
    };
  });

  // Critical depth follows the engine's physical-floor convention
  // (baseline → baseline + 120m), scaled by the district's critical threshold.
  const criticalLevelM = baselineM + (criticalThresholdPct / 100) * 120;
  const yearsUntilCritical =
    depletionMPerYear > 0
      ? Math.max(0, (criticalLevelM - currentLevelM) / depletionMPerYear)
      : Number.POSITIVE_INFINITY;

  const compositeRisk = riskFlags.composite.riskLevel;
  const trend: ForecastSummary["trend"] =
    compositeRisk === "critical"
      ? "critical"
      : depletionMPerYear > 0.001
        ? "declining"
        : "stable";

  const scenarios: ConsumptionScenario[] = [
    {
      id: "business_as_usual",
      name: "الاستهلاك الحالي",
      description: "استمرار أنماط الاستهلاك الحالية دون تغيير.",
      impactOnDepletionPct: 0,
      predictedLevelAfter12m: round(currentLevelM + depletionMPerYear),
    },
    {
      id: "moderate_conservation",
      name: "ترشيد متوسط",
      description: "تقليل استخدام المياه في الزراعة بنسبة ١٥٪.",
      impactOnDepletionPct: -15,
      predictedLevelAfter12m: round(currentLevelM + depletionMPerYear * 0.85),
    },
    {
      id: "aggressive_conservation",
      name: "ترشيد مكثف",
      description: "تقليل الاستهلاك بنسبة ٣٠٪ عبر تقنيات الري الذكي.",
      impactOnDepletionPct: -30,
      predictedLevelAfter12m: round(currentLevelM + depletionMPerYear * 0.7),
    },
  ];

  return {
    summary: {
      districtId: d.id,
      districtName: d.name,
      currentLevelM: round(currentLevelM),
      annualDepletionRateM: round(depletionMPerYear, 3),
      yearsUntilCritical: Number.isFinite(yearsUntilCritical)
        ? round(yearsUntilCritical, 1)
        : 999,
      sustainabilityScore: riskToScore(compositeRisk),
      lastUpdated: anchorTimestamp.toISOString(),
      trend,
    },
    monthlyPredictions,
    scenarios,
    horizons,
    provenance,
    modelQuality: {
      rSquared: quality.rSquared,
      rmse: quality.rmse,
      sampleCount: quality.sampleCount,
    },
  };
}
