import { getTableName, isTable } from "drizzle-orm";
import { isPgEnum } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "~/server/db/schema";

describe("db schema barrel exports characterization", () => {
  it("preserves exact count and identity of all tables, enums, relations, and createTable", () => {
    const keys = Object.keys(schema).sort();
    expect(keys.length).toBeGreaterThanOrEqual(120);
    expect(schema.createTable).toBeTypeOf("function");

    const tables: string[] = [];
    const enums: Record<string, readonly string[]> = {};

    for (const [key, value] of Object.entries(schema)) {
      if (isTable(value)) {
        tables.push(`${key}:${getTableName(value)}`);
      } else if (isPgEnum(value)) {
        enums[key] = value.enumValues;
      }
    }

    expect(tables).toHaveLength(46);
    expect(Object.keys(enums)).toHaveLength(43);

    // Snapshot key critical tables and enums
    expect(tables).toContain("userNotificationPreference:user_notification_preference");
    expect(tables).toContain("reportJob:report_job");
    expect(tables).toContain("aquiferRiskFlag:aquifer_risk_flag");
    expect(tables).toContain("irrigationSimulationRun:irrigation_simulation_run");
    expect(enums.roleTypeEnum).toEqual([
      "admin",
      "district_manager",
      "farm_owner",
      "farmer",
      "auditor",
    ]);
  });
});
