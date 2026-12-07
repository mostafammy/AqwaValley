import { boolean, decimal, index, jsonb, numeric, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const wellStatusEnum = pgEnum("well_status", [
  "active",
  "inactive",
  "maintenance",
  "offline",
  "restricted",
]);

export const valveStateEnum = pgEnum("valve_state", [
  "open",
  "closed",
  "partially_open",
  "auto",
]);

export const farmStatusEnum = pgEnum("farm_status", [
  "active",
  "inactive",
  "suspended",
  "archived",
]);

/**
 * districts: Geographic regions with water management metadata.
 * Stores aquifer and allocation data at the district level.
 */
export const district = pgTable(
  "district",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    boundaryGeojson: jsonb("boundary_geojson"),
    baselineDepthM: numeric("baseline_depth_m", { precision: 10, scale: 2 }),
    annualDepletionRateM: numeric("annual_depletion_rate_m", {
      precision: 10,
      scale: 4,
    }),
    safeYieldM3Yr: numeric("safe_yield_m3_yr", { precision: 15, scale: 2 }),
    warningThresholdPct: numeric("warning_threshold_pct", {
      precision: 5,
      scale: 2,
    }),
    criticalThresholdPct: numeric("critical_threshold_pct", {
      precision: 5,
      scale: 2,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("district_name_idx").on(t.name)],
);

/**
 * wells: Individual water extraction points within districts.
 * Stores well identity, location, capacity, and real-time state.
 */
export const well = pgTable(
  "well",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    districtId: uuid("district_id")
      .notNull()
      .references(() => district.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    depthM: numeric("depth_m", { precision: 10, scale: 2 }),
    status: wellStatusEnum("status").default("active").notNull(),
    hasSensor: boolean("has_sensor").default(false).notNull(),
    latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
    longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
    baselineFlowRateM3Hr: numeric("baseline_flow_rate_m3_hr", {
      precision: 12,
      scale: 2,
    }),
    targetFlowRateM3Hr: numeric("target_flow_rate_m3_hr", {
      precision: 12,
      scale: 2,
    }),
    maxFlowRateM3Hr: numeric("max_flow_rate_m3_hr", {
      precision: 12,
      scale: 2,
    }),
    currentLevelPct: numeric("current_level_pct", { precision: 5, scale: 2 }),
    valveState: valveStateEnum("valve_state").default("closed").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("well_district_id_idx").on(t.districtId),
    index("well_status_idx").on(t.status),
    index("well_location_idx").on(t.latitude, t.longitude),
  ],
);

/**
 * well_status_history: Immutable audit trail of well state transitions.
 * Records who changed what, when, and why.
 */
export const wellStatusHistory = pgTable(
  "well_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    wellId: uuid("well_id")
      .notNull()
      .references(() => well.id, { onDelete: "restrict" }),
    changedBy: text("changed_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    fromStatus: wellStatusEnum("from_status"),
    toStatus: wellStatusEnum("to_status").notNull(),
    reason: text("reason"),
    changedAt: timestamp("changed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("well_status_history_well_idx").on(t.wellId),
    index("well_status_history_changed_at_idx").on(t.changedAt),
  ],
);

/**
 * farms: Agricultural entities in districts, assigned to wells.
 * Tracks ownership, water allocation, and operational status.
 */
export const farm = pgTable(
  "farm",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    farmerUserId: text("farmer_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    districtId: uuid("district_id")
      .notNull()
      .references(() => district.id, { onDelete: "restrict" }),
    status: farmStatusEnum("status").default("active").notNull(),
    totalAreaAcres: numeric("total_area_acres", { precision: 10, scale: 2 }),
    monthlyQuotaM3: numeric("monthly_quota_m3", { precision: 12, scale: 2 }),
    annualQuotaM3: numeric("annual_quota_m3", { precision: 12, scale: 2 }),
    lastProfileUpdated: timestamp("last_profile_updated", {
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
    index("farm_owner_idx").on(t.ownerId),
    index("farm_farmer_idx").on(t.farmerUserId),
    index("farm_district_idx").on(t.districtId),
    index("farm_status_idx").on(t.status),
  ],
);

/**
 * farm_wells: Many-to-many relationship between farms and wells.
 * Allows a farm to be supplied by multiple wells with allocation percentages.
 */
export const farmWell = pgTable(
  "farm_well",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    farmId: uuid("farm_id")
      .notNull()
      .references(() => farm.id, { onDelete: "cascade" }),
    wellId: uuid("well_id")
      .notNull()
      .references(() => well.id, { onDelete: "restrict" }),
    allocationPct: numeric("allocation_pct", {
      precision: 5,
      scale: 2,
    }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("farm_well_farm_idx").on(t.farmId),
    index("farm_well_well_idx").on(t.wellId),
    unique("farm_well_unique").on(t.farmId, t.wellId),
  ],
);
