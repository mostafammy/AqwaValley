import { describe, expect, it } from "vitest";
import { parsePlanView } from "~/app/(farm)/farm/ai-plan/_components/ai-plan.types";
import {
  buildInputMetrics,
  formatDate,
  getSafeConfidence,
  getZoneConfidence,
  resolveQuotaState,
} from "~/app/(farm)/farm/ai-plan/_components/ai-plan.utils";

describe("ai-plan view-model characterization", () => {
  it("getSafeConfidence defaults to 94, rounds, and clamps [0, 100]", () => {
    expect(getSafeConfidence(undefined)).toBe(94);
    expect(getSafeConfidence(Number.NaN)).toBe(94);
    expect(getSafeConfidence(87.6)).toBe(88);
    expect(getSafeConfidence(-5)).toBe(0);
    expect(getSafeConfidence(140)).toBe(100);
  });

  it("getZoneConfidence and resolveQuotaState lock defaults", () => {
    expect(getZoneConfidence(undefined)).toBe("HIGH");
    expect(getZoneConfidence("LOW")).toBe("LOW");
    expect(resolveQuotaState(undefined)).toBe("safe");
    expect(resolveQuotaState({ totalLitres: 100, quotaWarning: true })).toBe(
      "warning",
    );
  });

  it("formatDate formats in ar-EG", () => {
    const d = new Date("2026-04-01T10:30:00Z");
    expect(formatDate(d)).toBe(
      new Intl.DateTimeFormat("ar-EG", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(d),
    );
  });

  it("buildInputMetrics preserves live precedence, thresholds, rain captions, and quota===0 quirk", () => {
    const items = buildInputMetrics({
      plan: {
        totalLitres: 5000,
        temperatureC: 32,
        et0: 8,
        rainfallForecastMm: 0,
        avgSoilMoisture: 50,
        remainingQuotaLitres: 10000,
      },
    });
    expect(items.find((i) => i.id === "temp")?.warn).toBe(false);
    expect(items.find((i) => i.id === "et0")?.warn).toBe(false);
    expect(items.find((i) => i.id === "soil_moisture")?.warn).toBe(false);
    expect(items.find((i) => i.id === "rain")?.caption).toBe("سماء صافية");
    expect(items.find((i) => i.id === "quota")).toMatchObject({
      value: "10.0",
      warn: false,
    });

    const warnItems = buildInputMetrics({
      plan: {
        totalLitres: 5000,
        temperatureC: 33,
        et0: 8.1,
        rainfallForecastMm: 0.2,
        avgSoilMoisture: 49,
        remainingQuotaLitres: 0,
      },
    });
    expect(warnItems.find((i) => i.id === "temp")?.warn).toBe(true);
    expect(warnItems.find((i) => i.id === "et0")?.warn).toBe(true);
    expect(warnItems.find((i) => i.id === "soil_moisture")?.warn).toBe(true);
    expect(warnItems.find((i) => i.id === "rain")).toMatchObject({
      isGood: true,
      caption: "أمطار متوقعة اليوم",
    });
    // quota === 0 renders "—" while flagging warn: true
    expect(warnItems.find((i) => i.id === "quota")).toMatchObject({
      value: "—",
      warn: true,
    });
  });

  it("parsePlanView accepts valid/legacy objects and rejects null or malformed JSONB", () => {
    expect(parsePlanView(null)).toBeUndefined();
    expect(parsePlanView({})).toBeUndefined();
    expect(parsePlanView({ totalLitres: 1200, zones: "bad" })).toBeUndefined();
    expect(parsePlanView({ totalLitres: 1200 })).toEqual({ totalLitres: 1200 });
  });
});
