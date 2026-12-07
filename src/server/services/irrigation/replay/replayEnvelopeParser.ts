import type { PressurePoint } from "./pressureInterpolator";

export interface StoredEnvelope {
  farmId: string;
  irrigationEventId: string;
  wellIds: string[];
  durationMinutes: number;
  areaM2: number;
  startTimestamp: string;
  baseFlowRateM3s: number;
  initialWaterLevelM?: number;
  initialWaterDebtM3?: number;
  pressureTimeSeriesJson?: PressurePoint[];
}

export interface StoredProviderSnapshot {
  weather: {
    et0_value_si: number;
    source: string;
    freshness: string;
    age_minutes: number;
    provider_timestamp: string;
    provider_version: string;
  };
  crop: {
    crop_type: string;
    growth_stage: string;
    kc_value: number;
    stress_coefficient?: number;
    provider_version: string;
  };
  soil: {
    soil_type: string;
    ks_value_si: number;
    field_capacity_depth_m: number;
    provider_version: string;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function asOptionalFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function asStringOrDefault(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

export function parsePressureSeries(
  input: unknown,
): PressurePoint[] | undefined {
  if (!Array.isArray(input)) return undefined;

  const parsed: PressurePoint[] = [];
  for (const item of input) {
    if (!isRecord(item)) continue;
    const elapsedSeconds = asOptionalFiniteNumber(item.elapsedSeconds);
    const pressurePa = asOptionalFiniteNumber(item.pressurePa);
    if (elapsedSeconds === undefined || pressurePa === undefined) continue;
    parsed.push({ elapsedSeconds, pressurePa });
  }

  parsed.sort((a, b) => a.elapsedSeconds - b.elapsedSeconds);
  return parsed.length > 0 ? parsed : undefined;
}

export function parseEnvelope(input: unknown): StoredEnvelope | null {
  if (!isRecord(input)) return null;
  if (
    typeof input.startTimestamp !== "string" ||
    typeof input.durationMinutes !== "number" ||
    typeof input.areaM2 !== "number" ||
    typeof input.baseFlowRateM3s !== "number"
  ) {
    return null;
  }

  return {
    farmId: asStringOrDefault(input.farmId, ""),
    irrigationEventId: asStringOrDefault(input.irrigationEventId, ""),
    wellIds: Array.isArray(input.wellIds)
      ? input.wellIds.filter((item): item is string => typeof item === "string")
      : [],
    durationMinutes: input.durationMinutes,
    areaM2: input.areaM2,
    startTimestamp: input.startTimestamp,
    baseFlowRateM3s: input.baseFlowRateM3s,
    initialWaterLevelM: asOptionalFiniteNumber(input.initialWaterLevelM),
    initialWaterDebtM3: asOptionalFiniteNumber(input.initialWaterDebtM3),
    pressureTimeSeriesJson: parsePressureSeries(input.pressureTimeSeriesJson),
  };
}

export function parseProviderSnapshot(
  input: unknown,
): StoredProviderSnapshot | null {
  if (!isRecord(input)) return null;
  const weather = isRecord(input.weather) ? input.weather : undefined;
  const crop = isRecord(input.crop) ? input.crop : undefined;
  const soil = isRecord(input.soil) ? input.soil : undefined;

  if (!weather || !crop || !soil) return null;
  if (
    typeof weather.et0_value_si !== "number" ||
    typeof crop.kc_value !== "number" ||
    typeof soil.ks_value_si !== "number" ||
    typeof soil.field_capacity_depth_m !== "number"
  ) {
    return null;
  }

  return {
    weather: {
      et0_value_si: weather.et0_value_si,
      source: asStringOrDefault(weather.source, "unknown"),
      freshness: asStringOrDefault(weather.freshness, "unknown"),
      age_minutes:
        typeof weather.age_minutes === "number" ? weather.age_minutes : 0,
      provider_timestamp: asStringOrDefault(
        weather.provider_timestamp,
        new Date(0).toISOString(),
      ),
      provider_version: asStringOrDefault(weather.provider_version, "unknown"),
    },
    crop: {
      crop_type: asStringOrDefault(crop.crop_type, "unknown"),
      growth_stage: asStringOrDefault(crop.growth_stage, "unknown"),
      kc_value: crop.kc_value,
      stress_coefficient:
        typeof crop.stress_coefficient === "number"
          ? crop.stress_coefficient
          : undefined,
      provider_version: asStringOrDefault(crop.provider_version, "unknown"),
    },
    soil: {
      soil_type: asStringOrDefault(soil.soil_type, "unknown"),
      ks_value_si: soil.ks_value_si,
      field_capacity_depth_m: soil.field_capacity_depth_m,
      provider_version: asStringOrDefault(soil.provider_version, "unknown"),
    },
  };
}
