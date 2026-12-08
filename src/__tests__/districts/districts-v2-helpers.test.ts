import { describe, expect, it } from "vitest";
import {
  computeBulletGaugeMetrics,
  computeDistrictExtractionRate,
  computeGovernorateSummary,
  computeSafeYieldUtilizationPct,
  filterAndSortWells,
  getAdjacentWellId,
  getStatusCountsV2,
  resolveInitialSelection,
  resolveMapDistrictId,
  shouldIgnoreKeyboardShortcut,
} from "~/app/(gov)/districts/_v2/districts-v2-helpers";
import type {
  DistrictWithWellsV2,
  WellWithTelemetryV2,
} from "~/app/(gov)/districts/_v2/types";

function makeWell(overrides: Partial<WellWithTelemetryV2> = {}): WellWithTelemetryV2 {
  return {
    id: "w-1",
    name: "بئر الخارجة 01",
    status: "active",
    levelPct: 72,
    flowRate: 45,
    alertCount: 0,
    districtId: "d-1",
    districtName: "الخارجة",
    districtSlug: "kharga",
    depthM: 420,
    targetFlowRateM3Hr: 60,
    maxFlowRateM3Hr: 80,
    valveState: "open",
    hasSensor: true,
    warningThresholdPct: 40,
    criticalThresholdPct: 20,
    ...overrides,
  };
}

function makeDistrict(
  overrides: Partial<DistrictWithWellsV2> = {},
): DistrictWithWellsV2 {
  const wells = overrides.wells ?? [makeWell()];
  return {
    id: "kharga",
    dbId: "d-1",
    name: "الخارجة",
    totalWells: wells.length,
    activeWells: wells.filter((w) => w.status === "active").length,
    avgLevelPct:
      wells.length > 0
        ? wells.reduce((sum, w) => sum + w.levelPct, 0) / wells.length
        : 0,
    alertCount: wells.reduce((sum, w) => sum + w.alertCount, 0),
    depletionRate: 1.2,
    safeYieldM3Yr: 1_000_000,
    baselineDepthM: 400,
    warningThresholdPct: 40,
    criticalThresholdPct: 20,
    ...overrides,
    wells,
  };
}

describe("districts-v2-helpers", () => {
  describe("computeGovernorateSummary", () => {
    it("returns zeroed summary with no NaN when districts array is empty", () => {
      expect(computeGovernorateSummary([])).toEqual({
        districtCount: 0,
        totalWells: 0,
        activeWells: 0,
        warningWells: 0,
        offlineWells: 0,
        inactiveWells: 0,
        totalAlerts: 0,
        totalFlowRateM3Hr: 0,
        avgLevelPct: 0,
      });
    });

    it("aggregates well counts, live extraction, alerts, and weighted avg level", () => {
      const d1 = makeDistrict({
        id: "kharga",
        dbId: "d-1",
        wells: [
          makeWell({ id: "w-1", status: "active", levelPct: 80, flowRate: 50, alertCount: 0 }),
          makeWell({ id: "w-2", status: "offline", levelPct: 20, flowRate: null, alertCount: 2 }),
        ],
      });
      const d2 = makeDistrict({
        id: "dakhla",
        dbId: "d-2",
        wells: [
          makeWell({ id: "w-3", status: "maintenance", levelPct: 50, flowRate: 30, alertCount: 1 }),
          makeWell({ id: "w-4", status: "inactive", levelPct: 50, flowRate: 0, alertCount: 0 }),
        ],
      });

      const summary = computeGovernorateSummary([d1, d2]);
      expect(summary).toEqual({
        districtCount: 2,
        totalWells: 4,
        activeWells: 1,
        warningWells: 1,
        offlineWells: 1,
        inactiveWells: 1,
        totalAlerts: 3,
        totalFlowRateM3Hr: 80,
        avgLevelPct: 50,
      });
    });
  });

  describe("computeDistrictExtractionRate & computeSafeYieldUtilizationPct", () => {
    it("sums positive flow rates and ignores nulls", () => {
      const rate = computeDistrictExtractionRate([
        makeWell({ flowRate: 35.5 }),
        makeWell({ flowRate: null }),
        makeWell({ flowRate: 14.5 }),
      ]);
      expect(rate).toBe(50);
    });

    it("returns null when safeYieldM3Yr is null or zero", () => {
      expect(computeSafeYieldUtilizationPct(500_000, null)).toBeNull();
      expect(computeSafeYieldUtilizationPct(500_000, 0)).toBeNull();
      expect(computeSafeYieldUtilizationPct(500_000, -10)).toBeNull();
    });

    it("computes rounded safe-yield utilization percentage", () => {
      expect(computeSafeYieldUtilizationPct(450_000, 1_000_000)).toBe(45);
      expect(computeSafeYieldUtilizationPct(1_250_000, 1_000_000)).toBe(125);
    });
  });

  describe("computeBulletGaugeMetrics", () => {
    it("clamps out-of-range levelPct and falls back to 40/20 thresholds", () => {
      expect(computeBulletGaugeMetrics(135, null, null)).toEqual({
        clampedLevelPct: 100,
        warningPct: 40,
        criticalPct: 20,
        zone: "healthy",
      });
      expect(computeBulletGaugeMetrics(-12, null, null)).toEqual({
        clampedLevelPct: 0,
        warningPct: 40,
        criticalPct: 20,
        zone: "critical",
      });
    });

    it("classifies critical, warning, and healthy zones using remaining-level thresholds", () => {
      expect(computeBulletGaugeMetrics(25, 50, 25).zone).toBe("critical");
      expect(computeBulletGaugeMetrics(45, 50, 25).zone).toBe("warning");
      expect(computeBulletGaugeMetrics(65, 50, 25).zone).toBe("healthy");
    });

    it("inverts aquifer depletion/stress thresholds (warning=75 < critical=90) to remaining-level floors (25 / 10)", () => {
      expect(computeBulletGaugeMetrics(72, 75, 90)).toEqual({
        clampedLevelPct: 72,
        warningPct: 25,
        criticalPct: 10,
        zone: "healthy",
      });
      expect(computeBulletGaugeMetrics(20, 75, 90).zone).toBe("warning");
      expect(computeBulletGaugeMetrics(8, 75, 90).zone).toBe("critical");
    });
  });

  describe("filterAndSortWells & getStatusCountsV2", () => {
    const wells = [
      makeWell({ id: "w-a", name: "بئر الداخلة 04", status: "active", levelPct: 82, flowRate: 60, alertCount: 0 }),
      makeWell({ id: "w-b", name: "بئر الداخلة 02", status: "restricted", levelPct: 38, flowRate: 20, alertCount: 1 }),
      makeWell({ id: "w-c", name: "بئر الداخلة 01", status: "offline", levelPct: 15, flowRate: 0, alertCount: 3 }),
      makeWell({ id: "w-d", name: "بئر الداخلة 03", status: "maintenance", levelPct: 50, flowRate: null, alertCount: 0 }),
    ];

    it("counts active, warning (maintenance+restricted), offline, inactive, and alerts", () => {
      expect(getStatusCountsV2(wells)).toEqual({
        total: 4,
        active: 1,
        warning: 2,
        offline: 1,
        inactive: 0,
        alerts: 2,
      });
    });

    it("filters by search term (Arabic name or numeric code) and status pill", () => {
      expect(
        filterAndSortWells(wells, { search: "04", status: "all", sortBy: "critical" }).map((w) => w.id),
      ).toEqual(["w-a"]);

      expect(
        filterAndSortWells(wells, { search: "", status: "warning", sortBy: "level_asc" }).map((w) => w.id),
      ).toEqual(["w-b", "w-d"]);

      expect(
        filterAndSortWells(wells, { search: "", status: "alerts", sortBy: "critical" }).map((w) => w.id),
      ).toEqual(["w-c", "w-b"]);
    });

    it("sorts critical-first (offline -> alerts -> restricted/maintenance -> active)", () => {
      expect(
        filterAndSortWells(wells, { search: "", status: "all", sortBy: "critical" }).map((w) => w.id),
      ).toEqual(["w-c", "w-b", "w-d", "w-a"]);
    });
  });

  describe("resolveInitialSelection", () => {
    const districts = [
      makeDistrict({ id: "kharga", dbId: "d-1", wells: [makeWell({ id: "w-1" })] }),
      makeDistrict({ id: "dakhla", dbId: "d-2", wells: [makeWell({ id: "w-2" })] }),
    ];

    it("resolves ?district=slug and ?well=id", () => {
      expect(resolveInitialSelection(districts, "dakhla", "w-2", "")).toEqual({
        selectedDistrictKey: "d-2",
        expandedWellId: "w-2",
      });
    });

    it("resolves #hash when query params are absent and supports ?district=all", () => {
      expect(resolveInitialSelection(districts, null, null, "#dakhla")).toEqual({
        selectedDistrictKey: "d-2",
        expandedWellId: null,
      });
      expect(resolveInitialSelection(districts, "all", "w-2", "")).toEqual({
        selectedDistrictKey: "all",
        expandedWellId: "w-2",
      });
    });

    it("falls back cleanly on unknown district slug or non-existent well id", () => {
      expect(resolveInitialSelection(districts, "unknown", "missing-well", "")).toEqual({
        selectedDistrictKey: "d-1",
        expandedWellId: null,
      });
    });
  });

  describe("getAdjacentWellId", () => {
    const wells = [makeWell({ id: "w-1" }), makeWell({ id: "w-2" }), makeWell({ id: "w-3" })];

    it("steps next/prev and returns null at boundaries or empty list", () => {
      expect(getAdjacentWellId(wells, "w-1", "next")).toBe("w-2");
      expect(getAdjacentWellId(wells, "w-1", "prev")).toBeNull();
      expect(getAdjacentWellId(wells, "w-3", "next")).toBeNull();
      expect(getAdjacentWellId(wells, "w-2", "prev")).toBe("w-1");
      expect(getAdjacentWellId([], "w-1", "next")).toBeNull();
    });
  });

  describe("shouldIgnoreKeyboardShortcut", () => {
    it("ignores shortcuts inside form inputs and contentEditable elements", () => {
      expect(shouldIgnoreKeyboardShortcut({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
      expect(shouldIgnoreKeyboardShortcut({ tagName: "TEXTAREA" } as unknown as EventTarget)).toBe(true);
      expect(shouldIgnoreKeyboardShortcut({ tagName: "SELECT" } as unknown as EventTarget)).toBe(true);
      expect(
        shouldIgnoreKeyboardShortcut({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget),
      ).toBe(true);
      expect(shouldIgnoreKeyboardShortcut({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
      expect(shouldIgnoreKeyboardShortcut(null)).toBe(false);
    });
  });

  describe("resolveMapDistrictId", () => {
    const mapDistricts = [
      { id: "uuid-kharga", name: "El Kharga" },
      { id: "uuid-dakhla", name: "El Dakhla" },
      { id: "uuid-paris", name: "Paris" },
    ];

    it("resolves both UUID and slug params and falls back to 'all'", () => {
      expect(resolveMapDistrictId(mapDistricts, "uuid-dakhla")).toBe("uuid-dakhla");
      expect(resolveMapDistrictId(mapDistricts, "kharga")).toBe("uuid-kharga");
      expect(resolveMapDistrictId(mapDistricts, "paris")).toBe("uuid-paris");
      expect(resolveMapDistrictId(mapDistricts, "unknown")).toBe("all");
      expect(resolveMapDistrictId(mapDistricts, null)).toBe("all");
    });
  });
});
