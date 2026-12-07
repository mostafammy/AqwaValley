import { index, integer, numeric, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { farm } from "./core";

export const cropTypeEnum = pgEnum("crop_type", [
  "wheat",
  "rice",
  "corn",
  "cotton",
  "sugarcane",
  "vegetables",
  "fruits",
  "other",
]);

export const growthStageEnum = pgEnum("growth_stage", [
  "germination",
  "vegetative",
  "flowering",
  "fruiting",
  "maturity",
  "harvest",
]);

export const cropTypeLookup = pgTable(
  "crop_type_lookup",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: cropTypeEnum("type").notNull().unique(),
    displayName: text("display_name").notNull(),
    commonName: text("common_name"),
    description: text("description"),
  },
  (t) => [index("crop_type_lookup_type_idx").on(t.type)],
);

/**
 * growth_stages: Catalog of crop growth stages.
 * Acts as a lookup table for consistent stage classification.
 */
export const growthStageLookup = pgTable(
  "growth_stage_lookup",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    stage: growthStageEnum("stage").notNull().unique(),
    displayName: text("display_name").notNull(),
    description: text("description"),
    estDurationDays: integer("est_duration_days"),
  },
  (t) => [index("growth_stage_lookup_stage_idx").on(t.stage)],
);

/**
 * crop_profiles: Current crop profile for a farm.
 * Represents the active crop, growth stage, and soil moisture target.
 * One profile per farm; updated when crops change or grow.
 */
export const cropProfile = pgTable(
  "crop_profile",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    farmId: uuid("farm_id")
      .notNull()
      .unique()
      .references(() => farm.id, { onDelete: "cascade" }),
    cropType: cropTypeEnum("crop_type").notNull(),
    growthStage: growthStageEnum("growth_stage").notNull(),
    targetSoilMoisturePct: numeric("target_soil_moisture_pct", {
      precision: 5,
      scale: 2,
    }),
    plantedDate: timestamp("planted_date", { withTimezone: true }),
    expectedHarvestDate: timestamp("expected_harvest_date", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("crop_profile_farm_idx").on(t.farmId),
    index("crop_profile_crop_type_idx").on(t.cropType),
  ],
);

/**
 * crop_history: Historical record of crop profiles.
 * Immutable log of crop changes for auditability and trend analysis.
 */
export const cropHistory = pgTable(
  "crop_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    farmId: uuid("farm_id")
      .notNull()
      .references(() => farm.id, { onDelete: "restrict" }),
    cropType: cropTypeEnum("crop_type").notNull(),
    growthStage: growthStageEnum("growth_stage").notNull(),
    targetSoilMoisturePct: numeric("target_soil_moisture_pct", {
      precision: 5,
      scale: 2,
    }),
    plantedDate: timestamp("planted_date", { withTimezone: true }),
    expectedHarvestDate: timestamp("expected_harvest_date", {
      withTimezone: true,
    }),
    harvestedDate: timestamp("harvested_date", { withTimezone: true }),
    yield: numeric("yield", { precision: 10, scale: 2 }),
    yieldUnit: text("yield_unit").default("kg_per_acre"),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("crop_history_farm_idx").on(t.farmId),
    index("crop_history_recorded_at_idx").on(t.recordedAt),
  ],
);

