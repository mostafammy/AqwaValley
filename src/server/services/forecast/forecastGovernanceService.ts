import { and, desc, eq } from "drizzle-orm";

import type { db as DbInstance } from "~/server/db";
import {
  aquiferForecastRun,
  aquiferLinearRegressionModel,
  aquiferRiskFlag,
  district,
} from "~/server/db/schema";

type Db = typeof DbInstance;

export interface DistrictGovernanceSnapshot {
  source: "persisted_ml_run" | "calibrated_baseline";
  districtId: string;
  hydrologyInputs: {
    baselineDepthM: number;
    annualDepletionRateM: number;
    safeYieldM3Yr: number | null;
    criticalThresholdPct: number;
  };
  model: {
    id: string | null;
    approvalState: string;
    rSquared: number | null;
    sampleCount: number | null;
    dataCompletenessPct: number | null;
    outlierRatioPct: number | null;
    slope: number | null;
    trainedAt: string | null;
  };
  latestRun: {
    runKey: string | null;
    triggerType: string | null;
    status: string | null;
    durationMs: number | null;
    completedAt: string | null;
  };
  risk: {
    compositeLevel: "low" | "moderate" | "high" | "critical";
    reasonCodes: string[];
    plausibilityPolicyVersion: string;
  };
}

function toNumberOrNull(
  value: string | number | null | undefined,
): number | null {
  if (value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function deriveBaselineRiskLevel(
  annualDepletionRateM: number,
): "low" | "moderate" | "high" | "critical" {
  if (annualDepletionRateM > 1.5) return "critical";
  if (annualDepletionRateM > 1.0) return "high";
  if (annualDepletionRateM > 0.5) return "moderate";
  return "low";
}

function deriveBaselineReasonCodes(annualDepletionRateM: number): string[] {
  if (annualDepletionRateM > 1.5) {
    return ["DEPLETION_RATE_CRITICAL", "QUOTA_REDUCTION_RECOMMENDED"];
  }
  if (annualDepletionRateM > 0.5) {
    return ["ELEVATED_EXTRACTION_TREND", "SEASONAL_VARIANCE_DETECTED"];
  }
  return ["WITHIN_SAFE_YIELD_ENVELOPE"];
}

/**
 * Reads the latest persisted ML regression model, risk flags, and run telemetry
 * for a district, degrading gracefully to a calibrated hydrological baseline
 * when no forecast run has been persisted yet.
 */
export async function getDistrictGovernanceSnapshot(
  db: Db,
  districtId: string,
): Promise<DistrictGovernanceSnapshot> {
  const [districtRow, latestModels, latestRiskFlags] = await Promise.all([
    db
      .select({
        id: district.id,
        baselineDepthM: district.baselineDepthM,
        annualDepletionRateM: district.annualDepletionRateM,
        safeYieldM3Yr: district.safeYieldM3Yr,
        criticalThresholdPct: district.criticalThresholdPct,
      })
      .from(district)
      .where(eq(district.id, districtId))
      .limit(1),
    db
      .select()
      .from(aquiferLinearRegressionModel)
      .where(
        and(
          eq(aquiferLinearRegressionModel.scopeType, "district"),
          eq(aquiferLinearRegressionModel.scopeId, districtId),
        ),
      )
      .orderBy(desc(aquiferLinearRegressionModel.createdAt))
      .limit(1),
    db
      .select()
      .from(aquiferRiskFlag)
      .where(
        and(
          eq(aquiferRiskFlag.scopeType, "district"),
          eq(aquiferRiskFlag.scopeId, districtId),
        ),
      )
      .orderBy(desc(aquiferRiskFlag.computedAt))
      .limit(4),
  ]);

  const d = districtRow[0];
  if (!d) {
    throw new Error("District not found");
  }

  const baselineDepthM = Number(d.baselineDepthM ?? 120);
  const annualDepletionRateM = Number(d.annualDepletionRateM ?? 0.85);
  const safeYieldM3Yr = toNumberOrNull(d.safeYieldM3Yr);
  const criticalThresholdPct = Number(d.criticalThresholdPct ?? 85);

  const hydrologyInputs = {
    baselineDepthM,
    annualDepletionRateM,
    safeYieldM3Yr,
    criticalThresholdPct,
  };

  const latestModel = latestModels[0];
  const compositeFlag =
    latestRiskFlags.find((flag) => flag.flagType === "composite") ??
    latestRiskFlags[0];

  if (!latestModel || !compositeFlag) {
    return {
      source: "calibrated_baseline",
      districtId,
      hydrologyInputs,
      model: {
        id: null,
        approvalState: "calibrated_baseline",
        rSquared: null,
        sampleCount: null,
        dataCompletenessPct: null,
        outlierRatioPct: null,
        slope: annualDepletionRateM,
        trainedAt: null,
      },
      latestRun: {
        runKey: null,
        triggerType: null,
        status: null,
        durationMs: null,
        completedAt: null,
      },
      risk: {
        compositeLevel: deriveBaselineRiskLevel(annualDepletionRateM),
        reasonCodes: deriveBaselineReasonCodes(annualDepletionRateM),
        plausibilityPolicyVersion: "المرجع الهيدرولوجي المعتمد",
      },
    };
  }

  const runRows = await db
    .select()
    .from(aquiferForecastRun)
    .where(eq(aquiferForecastRun.id, compositeFlag.runId))
    .limit(1);

  const run = runRows[0];

  return {
    source: "persisted_ml_run",
    districtId,
    hydrologyInputs,
    model: {
      id: latestModel.id,
      approvalState: latestModel.approvalState,
      rSquared: toNumberOrNull(latestModel.rSquared),
      sampleCount: latestModel.sampleCount,
      dataCompletenessPct: toNumberOrNull(latestModel.dataCompletenessPct),
      outlierRatioPct: toNumberOrNull(latestModel.outlierRatioPct),
      slope: toNumberOrNull(latestModel.slope),
      trainedAt: latestModel.createdAt.toISOString(),
    },
    latestRun: {
      runKey: run?.runKey ?? null,
      triggerType: run?.triggerType ?? null,
      status: run?.status ?? null,
      durationMs: run?.durationMs ?? null,
      completedAt: run?.completedAt ? run.completedAt.toISOString() : null,
    },
    risk: {
      compositeLevel: compositeFlag.riskLevel,
      reasonCodes: compositeFlag.reasonCodes ?? [],
      plausibilityPolicyVersion: compositeFlag.plausibilityPolicyVersion,
    },
  };
}
