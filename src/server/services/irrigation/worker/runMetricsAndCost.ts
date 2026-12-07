import type { well } from "~/server/db/schema";
import { hashCanonical } from "../simulationHashing";
import type { simulateIrrigationRun } from "../simulateIrrigationRun";

export type SimulationOutput = Extract<
  ReturnType<typeof simulateIrrigationRun>,
  { ok: true }
>["value"];

export const PRICING_SNAPSHOT_VERSION = "pricing_v1_static_2026_03";
export const SHADOW_GENERATOR_VERSION = "irrigation_shadow_ingest_v1.0.0";
export const SHADOW_READING_CHUNK_SIZE = 500;

const ACRES_TO_M2 = 4046.85642;
const MIN_AREA_M2 = 1000;
const MAX_FLOW_FALLBACK_RATIO = 0.7;
const MIN_BASELINE_FLOW_M3_HR = 1;

const COST_COMPUTE_PER_STEP_USD = 0.0000025;
const COST_STORAGE_PER_READING_USD = 0.0000001;
const COST_QUEUE_FIXED_USD = 0.0001;
const COST_EXTERNAL_API_USD = 0;

export function toFinite(value: string | null): number {
  const parsed = value ? Number.parseFloat(value) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

export function computeAreaM2(totalAreaAcres: string | null | undefined): number {
  return Math.max(MIN_AREA_M2, toFinite(totalAreaAcres ?? null) * ACRES_TO_M2);
}

export function computeTotalBaselineFlowM3Hr(
  wellRecords: ReadonlyArray<
    Pick<typeof well.$inferSelect, "baselineFlowRateM3Hr" | "maxFlowRateM3Hr">
  >,
): number {
  return Math.max(
    MIN_BASELINE_FLOW_M3_HR,
    wellRecords.reduce((sum, item) => {
      const baseline = toFinite(item.baselineFlowRateM3Hr);
      const maxFlow = toFinite(item.maxFlowRateM3Hr);
      return (
        sum +
        Math.max(baseline, maxFlow > 0 ? maxFlow * MAX_FLOW_FALLBACK_RATIO : 0)
      );
    }, 0),
  );
}

export function buildInputEnvelope(params: {
  farmId: string;
  irrigationEventId: string;
  wellIds: readonly string[];
  durationMinutes: number;
  areaM2: number;
  startTimestamp: Date;
  totalBaselineFlowM3Hr: number;
}) {
  return {
    farmId: params.farmId,
    irrigationEventId: params.irrigationEventId,
    wellIds: [...params.wellIds].sort(),
    durationMinutes: params.durationMinutes,
    areaM2: params.areaM2,
    startTimestamp: params.startTimestamp.toISOString(),
    baseFlowRateM3s: params.totalBaselineFlowM3Hr / 3600,
  };
}

export function computeActualConsumptionM3(
  totalBaselineFlowM3Hr: number,
  durationMinutes: number,
): number {
  return (totalBaselineFlowM3Hr * Math.max(1, durationMinutes)) / 60;
}

export function buildSummaryHash(
  output: SimulationOutput,
  readingCount: number,
): string {
  return hashCanonical({
    status: output.status,
    integrationStepCount: output.integrationStepCount,
    retryCount: output.retryCount,
    errorNormMax: output.errorNormMax,
    errorNormP95: output.errorNormP95,
    numericalDivergenceCount: output.numericalDivergenceCount,
    massDebtPeakM3: Number(output.massDebtPeakM3),
    debtEventCount: output.debtEventCount,
    sampleCount: output.samples.length,
    readingCount,
  });
}

export function computeRunCostBreakdown(params: {
  integrationStepCount: number;
  readingCount: number;
}) {
  const costComputeUsd = Number(
    (params.integrationStepCount * COST_COMPUTE_PER_STEP_USD).toFixed(6),
  );
  const costStorageUsd = Number(
    (params.readingCount * COST_STORAGE_PER_READING_USD).toFixed(6),
  );
  const costQueueUsd = COST_QUEUE_FIXED_USD;
  const costExternalApiUsd = COST_EXTERNAL_API_USD;
  const runCostUsd = Number(
    (
      costComputeUsd +
      costStorageUsd +
      costQueueUsd +
      costExternalApiUsd
    ).toFixed(6),
  );

  return {
    runCostUsd,
    costBreakdown: {
      cost_compute_usd: costComputeUsd,
      cost_storage_usd: costStorageUsd,
      cost_queue_usd: costQueueUsd,
      cost_external_api_usd: costExternalApiUsd,
      pricing_snapshot_version: PRICING_SNAPSHOT_VERSION,
    },
  };
}
