import { describe, expect, it } from "vitest";

import {
  buildCropProfileViewModel,
  buildStageDurationsMap,
  computeDaysUntilHarvest,
} from "~/app/(farm)/farm/crops/_components/crop-profile-view-model";

describe("crop-profile-view-model", () => {
  it("builds stage duration lookup ignoring null durations", () => {
    const map = buildStageDurationsMap([
      { stage: "germination", estDurationDays: 14 },
      { stage: "vegetative", estDurationDays: null },
    ]);
    expect(map).toEqual({ germination: 14 });
  });

  it("derives moistureDelta, moistureStatus, and daysUntilHarvest", () => {
    const vmLow = buildCropProfileViewModel({
      cropType: "wheat",
      growthStage: "vegetative",
      plantedDate: "2026-01-01",
      growthStages: [{ stage: "vegetative", estDurationDays: 40 }],
      currentMoisturePct: 30,
    });
    expect(vmLow.moistureStatus).toEqual({
      label: "تحتاج ري",
      tone: "danger",
      cardTone: "red",
    });
    expect(vmLow.daysUntilHarvest).toBeGreaterThan(0);

    const vmEmpty = buildCropProfileViewModel({
      cropType: "wheat",
      growthStage: "vegetative",
      plantedDate: "",
      growthStages: [],
      currentMoisturePct: null,
    });
    expect(vmEmpty.moistureStatus).toEqual({
      label: "غير متوفر",
      tone: "muted",
      cardTone: "slate",
    });
    expect(vmEmpty.daysUntilHarvest).toBeNull();
    expect(computeDaysUntilHarvest(null, "")).toBeNull();
  });
});
