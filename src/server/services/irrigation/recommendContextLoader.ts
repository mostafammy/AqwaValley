import { eq } from "drizzle-orm";

import { db, type DBConnection } from "~/server/db";
import { cropProfile, district, farm, farmWell, well } from "~/server/db/schema";
import type {
  PromptContext,
  PromptSoilReading,
  PromptZoneContext,
} from "./prompt-builder";
import { fetchQuotaContext, fetchSoilReadings } from "./recommend_helpers";
import { getWeatherForecast } from "./weather";

const ACRES_TO_HECTARES = 0.404686;
const DEFAULT_KHARGA_LAT = 25.4474;
const DEFAULT_KHARGA_LON = 30.546;

export interface CropProfileRow {
  id: string;
  farmId: string;
  cropType: string;
  growthStage: string;
  targetSoilMoisturePct: string | null;
}

export function buildZoneContexts(
  cropProfiles: readonly CropProfileRow[],
  farmAreaAcres: string | null,
): PromptZoneContext[] {
  const totalAreaHa = farmAreaAcres
    ? parseFloat(farmAreaAcres) * ACRES_TO_HECTARES
    : 1;

  const areaPerZone =
    cropProfiles.length > 0 ? totalAreaHa / cropProfiles.length : totalAreaHa;

  return cropProfiles.map((cp) => ({
    id: cp.id,
    name: `Zone-${cp.cropType}`,
    cropType: cp.cropType,
    growthStage: cp.growthStage,
    areaHectares: parseFloat(areaPerZone.toFixed(2)),
    irrigationSystem: "drip" as const,
  }));
}

export async function loadRecommendationPromptContext(
  farmId: string,
  executor: DBConnection = db,
): Promise<PromptContext> {
  const [farmRecord, cropProfiles] = await Promise.all([
    executor
      .select({
        id: farm.id,
        name: farm.name,
        districtId: farm.districtId,
        totalAreaAcres: farm.totalAreaAcres,
        monthlyQuotaM3: farm.monthlyQuotaM3,
      })
      .from(farm)
      .where(eq(farm.id, farmId))
      .limit(1)
      .then((rows) => rows[0]),
    executor
      .select({
        id: cropProfile.id,
        farmId: cropProfile.farmId,
        cropType: cropProfile.cropType,
        growthStage: cropProfile.growthStage,
        targetSoilMoisturePct: cropProfile.targetSoilMoisturePct,
      })
      .from(cropProfile)
      .where(eq(cropProfile.farmId, farmId)),
  ]);

  if (!farmRecord) {
    throw new Error("Farm not found");
  }

  const [districtRecord] = await executor
    .select({ name: district.name })
    .from(district)
    .where(eq(district.id, farmRecord.districtId))
    .limit(1);

  const districtName = districtRecord?.name ?? "Unknown District";

  const [soilReading, quota, assignedWells] = await Promise.all([
    fetchSoilReadings(farmId),
    fetchQuotaContext(farmId, farmRecord.monthlyQuotaM3),
    executor
      .select({
        lat: well.latitude,
        lon: well.longitude,
      })
      .from(farmWell)
      .innerJoin(well, eq(farmWell.wellId, well.id))
      .where(eq(farmWell.farmId, farmId))
      .limit(1),
  ]);

  const wellLat = Number(assignedWells[0]?.lat);
  const wellLon = Number(assignedWells[0]?.lon);
  const lat = Number.isFinite(wellLat) ? wellLat : DEFAULT_KHARGA_LAT;
  const lon = Number.isFinite(wellLon) ? wellLon : DEFAULT_KHARGA_LON;

  const weather = await getWeatherForecast(lat, lon);
  const zones = buildZoneContexts(cropProfiles, farmRecord.totalAreaAcres);

  if (zones.length === 0) {
    throw new Error("No crop zones configured for this farm");
  }

  const totalAreaHa = farmRecord.totalAreaAcres
    ? parseFloat(farmRecord.totalAreaAcres) * ACRES_TO_HECTARES
    : 1;

  return {
    farm: {
      name: farmRecord.name,
      districtName,
      areaHectares: parseFloat(totalAreaHa.toFixed(2)),
    },
    zones,
    quota,
    soilReading: soilReading as Record<string, PromptSoilReading | null>,
    weather,
  };
}
