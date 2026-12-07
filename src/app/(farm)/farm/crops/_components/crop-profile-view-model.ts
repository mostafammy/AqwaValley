import {
  CROP_TARGET_MOISTURE,
  computeExpectedHarvest,
  type CropType,
  type GrowthStage,
} from "~/lib/crop-profile";

export interface GrowthStageDuration {
  stage: string;
  estDurationDays: number | null;
}

export type SystemCardTone = "red" | "amber" | "teal" | "slate";

export interface MoistureStatus {
  label: string;
  tone: "muted" | "danger" | "warn" | "ok";
  cardTone: SystemCardTone;
}

export function buildStageDurationsMap(
  growthStages: readonly GrowthStageDuration[],
): Partial<Record<GrowthStage, number>> {
  const stageDurations: Partial<Record<GrowthStage, number>> = {};
  for (const s of growthStages) {
    if (s.estDurationDays != null) {
      stageDurations[s.stage as GrowthStage] = s.estDurationDays;
    }
  }
  return stageDurations;
}

export function computeDaysUntilHarvest(
  expectedHarvestDate: Date | null,
  plantedDate: string,
): number | null {
  if (!expectedHarvestDate || !plantedDate) return null;
  return Math.max(
    0,
    Math.round(
      (expectedHarvestDate.getTime() - new Date(plantedDate).getTime()) /
        (1000 * 60 * 60 * 24),
    ),
  );
}

export function deriveMoistureStatus(
  moistureDelta: number | null,
): MoistureStatus {
  if (moistureDelta === null) {
    return { label: "غير متوفر", tone: "muted", cardTone: "slate" };
  }
  if (moistureDelta < -10) {
    return { label: "تحتاج ري", tone: "danger", cardTone: "red" };
  }
  if (moistureDelta > 10) {
    return { label: "رطوبة مرتفعة", tone: "warn", cardTone: "amber" };
  }
  return { label: "ضمن المعدل", tone: "ok", cardTone: "teal" };
}

export function buildCropProfileViewModel(params: {
  cropType: CropType;
  growthStage: GrowthStage;
  plantedDate: string;
  growthStages: readonly GrowthStageDuration[];
  currentMoisturePct: number | null;
}) {
  const targetMoisture =
    CROP_TARGET_MOISTURE[params.cropType] ?? CROP_TARGET_MOISTURE.other;
  const stageDurations = buildStageDurationsMap(params.growthStages);
  const expectedHarvestDate = computeExpectedHarvest(
    params.plantedDate,
    params.growthStage,
    stageDurations,
  );
  const daysUntilHarvest = computeDaysUntilHarvest(
    expectedHarvestDate,
    params.plantedDate,
  );
  const moistureDelta =
    params.currentMoisturePct === null
      ? null
      : params.currentMoisturePct - targetMoisture.target;
  const moistureStatus = deriveMoistureStatus(moistureDelta);

  return {
    targetMoisture,
    expectedHarvestDate,
    daysUntilHarvest,
    moistureStatus,
  };
}
