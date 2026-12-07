import { boolean, doublePrecision, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { well } from "./core";

export const sensorTypeEnum = pgEnum("sensor_type", [
  "water_level",
  "pressure",
  "flow_rate",
  "temperature",
  "humidity",
]);

export const sensorUnitEnum = pgEnum("sensor_unit", [
  "meters",
  "bar",
  "celsius",
  "m3_per_hour",
  "percent",
]);

export const alertTypeEnum = pgEnum("alert_type", [
  "threshold_breach",
  "anomaly",
  "sensor_offline",
]);

export const alertSeverityEnum = pgEnum("alert_severity", [
  "critical",
  "warning",
  "info",
]);

export const alertRuleOperatorEnum = pgEnum("alert_rule_operator", [
  "gt",
  "lt",
  "gte",
  "lte",
  "eq",
]);

export const sensors = pgTable(
  "sensors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    wellId: uuid("well_id")
      .notNull()
      .references(() => well.id, { onDelete: "restrict" }),
    type: sensorTypeEnum("type").notNull(),
    unit: sensorUnitEnum("unit").notNull(),
    name: text("name"),
    description: text("description"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("sensors_well_id_idx").on(t.wellId),
    index("sensors_type_idx").on(t.type),
    index("sensors_is_active_idx").on(t.isActive),
  ],
);

/**
 * sensor_data: Time-series ingestion table for sensor readings.
 * Converted to a TimescaleDB hypertable through SQL migration.
 */
export const sensorData = pgTable(
  "sensor_data",
  {
    sensorId: uuid("sensor_id")
      .notNull()
      .references(() => sensors.id, { onDelete: "cascade" }),
    value: doublePrecision("value").notNull(),
    timestamp: timestamp("timestamp", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("sensor_data_sensor_id_idx").on(t.sensorId),
    index("sensor_data_timestamp_idx").on(t.timestamp),
    unique("sensor_data_sensor_timestamp_key").on(t.sensorId, t.timestamp),
  ],
);

/**
 * alert_rules: DB-driven threshold rules for sensor-based alert triggering.
 * Evaluated on every ingest — no hardcoded thresholds in application code.
 */
export const alertRule = pgTable(
  "alert_rule",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    wellId: uuid("well_id")
      .notNull()
      .references(() => well.id, { onDelete: "cascade" }),
    sensorType: sensorTypeEnum("sensor_type").notNull(),
    operator: alertRuleOperatorEnum("operator").notNull(),
    threshold: doublePrecision("threshold").notNull(),
    severity: alertSeverityEnum("severity").notNull(),
    suppressionWindowMinutes: integer("suppression_window_minutes")
      .default(15)
      .notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("alert_rule_well_id_idx").on(t.wellId),
    index("alert_rule_sensor_type_idx").on(t.sensorType),
    index("alert_rule_is_active_idx").on(t.isActive),
  ],
);

/**
 * latest_sensor_state: Denormalized current-state table for O(1) dashboard reads.
 * Updated via UPSERT on every sensor ingest — eliminates full hypertable scans.
 */
export const latestSensorState = pgTable(
  "latest_sensor_state",
  {
    sensorId: uuid("sensor_id")
      .primaryKey()
      .references(() => sensors.id, { onDelete: "cascade" }),
    wellId: uuid("well_id")
      .notNull()
      .references(() => well.id, { onDelete: "cascade" }),
    value: doublePrecision("value").notNull(),
    unit: sensorUnitEnum("unit").notNull(),
    type: sensorTypeEnum("type").notNull(),
    lastUpdatedAt: timestamp("last_updated_at", {
      withTimezone: true,
    }).notNull(),
  },
  (t) => [
    index("latest_sensor_state_well_id_idx").on(t.wellId),
    index("latest_sensor_state_type_idx").on(t.type),
  ],
);

/**
 * cron_simulation_run: Durable idempotency and observability registry for
 * scheduled simulation runs.
 */
export const cronSimulationRun = pgTable(
  "cron_simulation_run",
  {
    runKey: text("run_key").primaryKey(),
    status: text("status").notNull(),
    attemptToken: text("attempt_token"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    response: jsonb("response"),
    error: text("error"),
  },
  (t) => [
    index("cron_simulation_run_status_started_idx").on(t.status, t.startedAt),
    index("cron_simulation_run_started_idx").on(t.startedAt),
  ],
);

export const apiKey = pgTable(
  "api_key",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    hashedKey: text("hashed_key").notNull().unique(),
    name: text("name").notNull(),
    wellId: uuid("well_id").references(() => well.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("api_key_hashed_key_idx").on(t.hashedKey),
    index("api_key_well_id_idx").on(t.wellId),
    index("api_key_is_active_idx").on(t.isActive),
  ],
);

/**
 * alerts: Sensor-originated operational alerts.
 * Enriched with well reference, severity, and acknowledgement tracking.
 */
export const alerts = pgTable(
  "alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sensorId: uuid("sensor_id")
      .notNull()
      .references(() => sensors.id, { onDelete: "cascade" }),
    wellId: uuid("well_id")
      .notNull()
      .references(() => well.id, { onDelete: "cascade" }),
    alertRuleId: uuid("alert_rule_id").references(() => alertRule.id, {
      onDelete: "set null",
    }),
    type: alertTypeEnum("type").notNull(),
    severity: alertSeverityEnum("severity").default("warning").notNull(),
    message: text("message").notNull(),
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
    acknowledgedByUserId: text("acknowledged_by_user_id").references(
      () => user.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("alerts_sensor_id_idx").on(t.sensorId),
    index("alerts_well_id_idx").on(t.wellId),
    index("alerts_type_idx").on(t.type),
    index("alerts_severity_idx").on(t.severity),
    index("alerts_created_at_idx").on(t.createdAt),
    index("alerts_acknowledged_at_idx").on(t.acknowledgedAt),
  ],
);
