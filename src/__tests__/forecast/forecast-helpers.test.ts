import { describe, expect, it } from "vitest";

import {
  clampSustainabilityScore,
  getScenarioBadgeVariant,
  getScenarioBarColor,
  getSustainabilityBarColor,
  getTrendBadge,
} from "~/app/(gov)/forecast/_components/forecast-helpers";

describe("forecast-helpers", () => {
  it("clamps sustainability score to [0, 100] and picks bar color", () => {
    expect(clampSustainabilityScore(-12)).toBe(0);
    expect(clampSustainabilityScore(140)).toBe(100);
    expect(clampSustainabilityScore(64.6)).toBe(64.6);

    expect(getSustainabilityBarColor(71)).toBe("bg-green-500");
    expect(getSustainabilityBarColor(41)).toBe("bg-yellow-500");
    expect(getSustainabilityBarColor(40)).toBe("bg-red-500");
  });

  it("maps trend and scenario impact colors and variants", () => {
    expect(getTrendBadge("stable")).toEqual({ variant: "ok", label: "مستقر" });
    expect(getTrendBadge("declining")).toEqual({
      variant: "warn",
      label: "متناقص",
    });
    expect(getTrendBadge("critical")).toEqual({
      variant: "danger",
      label: "حرج",
    });

    expect(getScenarioBarColor(-5)).toBe("#10b981");
    expect(getScenarioBarColor(0)).toBe("#3b82f6");
    expect(getScenarioBarColor(10)).toBe("#ef4444");

    expect(getScenarioBadgeVariant(-5)).toBe("ok");
    expect(getScenarioBadgeVariant(0)).toBe("gray");
    expect(getScenarioBadgeVariant(10)).toBe("danger");
  });
});
