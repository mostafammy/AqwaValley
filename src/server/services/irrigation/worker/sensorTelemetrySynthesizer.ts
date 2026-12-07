import type { sensors } from "~/server/db/schema";

export type SensorType = (typeof sensors.$inferSelect)["type"];

export interface SensorValueParams {
  sensorType: SensorType;
  elapsedSeconds: number;
  waterLevelM: number;
  flowM3Hr: number;
}

const PRESSURE_BASE_BAR = 2;
const PRESSURE_AMPLITUDE_BAR = 0.1;
const PRESSURE_PERIOD_S = 180;

const TEMPERATURE_BASE_C = 28;
const TEMPERATURE_AMPLITUDE_C = 1.5;
const TEMPERATURE_PERIOD_S = 3600;

const HUMIDITY_BASE_PCT = 52;
const HUMIDITY_AMPLITUDE_PCT = 4;
const HUMIDITY_PERIOD_S = 4200;
const HUMIDITY_MIN_PCT = 0;
const HUMIDITY_MAX_PCT = 100;

type SensorStrategy = (params: SensorValueParams) => number;

const SENSOR_VALUE_STRATEGIES: Partial<Record<SensorType, SensorStrategy>> = {
  water_level: (p) => p.waterLevelM,
  flow_rate: (p) => p.flowM3Hr,
  pressure: (p) => {
    const modulation =
      Math.sin(p.elapsedSeconds / PRESSURE_PERIOD_S) * PRESSURE_AMPLITUDE_BAR;
    return Math.max(0, PRESSURE_BASE_BAR + modulation);
  },
  temperature: (p) => {
    const modulation =
      Math.sin(p.elapsedSeconds / TEMPERATURE_PERIOD_S) *
      TEMPERATURE_AMPLITUDE_C;
    return TEMPERATURE_BASE_C + modulation;
  },
  humidity: (p) => {
    const modulation =
      Math.cos(p.elapsedSeconds / HUMIDITY_PERIOD_S) * HUMIDITY_AMPLITUDE_PCT;
    return Math.max(
      HUMIDITY_MIN_PCT,
      Math.min(HUMIDITY_MAX_PCT, HUMIDITY_BASE_PCT + modulation),
    );
  },
};

export function getSensorValue(params: SensorValueParams): number {
  const strategy = SENSOR_VALUE_STRATEGIES[params.sensorType];
  return strategy ? strategy(params) : 0;
}

export function synthesizeShadowReadings(
  samples: ReadonlyArray<{
    elapsedSeconds: number | string;
    waterLevelM: number | string;
    timestamp: Date;
  }>,
  sensorRecords: ReadonlyArray<{ id: string; type: SensorType }>,
  totalBaselineFlowM3Hr: number,
) {
  return samples.flatMap((sample) =>
    sensorRecords.map((sensor) => ({
      sensorId: sensor.id,
      value: getSensorValue({
        sensorType: sensor.type,
        elapsedSeconds: Number(sample.elapsedSeconds),
        waterLevelM: Number(sample.waterLevelM),
        flowM3Hr: totalBaselineFlowM3Hr,
      }),
      timestamp: sample.timestamp,
    })),
  );
}
