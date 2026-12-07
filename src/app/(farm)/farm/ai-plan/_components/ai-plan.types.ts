import type {
  IrrigationPlan,
  IrrigationZone,
} from "~/server/services/irrigation/schemas";
import type { RouterOutputs } from "~/trpc/react";

export type WeatherInfo = RouterOutputs["weather"]["getCurrent"];
export type ForecastDay = RouterOutputs["weather"]["getForecast"][number];
export type LiveInputs = RouterOutputs["irrigation"]["getLiveInputs"];
export type LatestPlanRecord = RouterOutputs["irrigation"]["getLatestPlan"];

export type ConfidenceLevel = IrrigationZone["confidence"];
export type QuotaState = "warning" | "safe";

export type PlanZone = Partial<
  Omit<IrrigationZone, "zoneId" | "cropType" | "growthStage">
> & {
  zoneId?: string | number;
  cropType: string;
  growthStage: string;
  soilMoistureNow?: number;
  targetMoisture?: number;
};

export type PlanView = Partial<
  Omit<IrrigationPlan, "totalLitres" | "zones">
> & {
  confidence?: number;
  totalLitres: number;
  zones?: PlanZone[];
  nextIrrigationDate?: string;
  temperatureC?: number;
  et0?: number;
  rainfallForecastMm?: number;
  avgSoilMoisture?: number;
  remainingQuotaLitres?: number;
};

export function parsePlanView(raw: unknown): PlanView | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const record = raw as Record<string, unknown>;
  if (typeof record.totalLitres !== "number") {
    return undefined;
  }
  if (record.zones !== undefined && !Array.isArray(record.zones)) {
    return undefined;
  }
  return raw as PlanView;
}
