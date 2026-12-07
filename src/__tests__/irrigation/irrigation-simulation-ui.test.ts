import { describe, expect, it } from "vitest";
import {
  computeElapsedSeconds,
  computeOverallProgress,
  computeZoneProgress,
  formatElapsedClock,
  getConfidenceLabel,
  getIrrigationStatusMeta,
  parseIrrigationPlan,
  VALVE_STATE_BADGE_MAP,
} from "~/app/(farm)/farm/irrigate/_components/irrigationSimulation";

describe("irrigationSimulation characterization", () => {
  it("computes elapsed seconds and MM:SS clock format", () => {
    expect(computeElapsedSeconds(20)).toBe(1);
    expect(formatElapsedClock(0)).toEqual({ minutes: "00", secs: "00" });
    expect(formatElapsedClock(65)).toEqual({ minutes: "01", secs: "05" });
    expect(formatElapsedClock(600)).toEqual({ minutes: "10", secs: "00" });
  });

  it("computes overall and per-zone progress with guards", () => {
    expect(computeOverallProgress(500, 0)).toBe(0);
    expect(computeOverallProgress(250, 1000)).toBe(25);

    expect(
      computeZoneProgress({
        recommendedLitres: 0,
        litersPumped: 500,
        totalLiters: 1000,
      }),
    ).toMatchObject({ inactive: true, isDone: false });

    expect(
      computeZoneProgress({
        recommendedLitres: 400,
        litersPumped: 500,
        totalLiters: 1000,
      }),
    ).toEqual({
      inactive: false,
      zonePumped: 200,
      zonePct: 50,
      isDone: false,
    });

    expect(
      computeZoneProgress({
        recommendedLitres: 400,
        litersPumped: 1200,
        totalLiters: 1000,
      }),
    ).toMatchObject({ zonePumped: 400, zonePct: 100, isDone: true });
  });

  it("locks Arabic valve, confidence, status labels and permissive plan guard", () => {
    expect(VALVE_STATE_BADGE_MAP.closed).toEqual({
      label: "مغلق",
      variant: "warn",
    });
    expect(VALVE_STATE_BADGE_MAP.partially_open.label).toBe("تدفق جزئي");
    expect(VALVE_STATE_BADGE_MAP.open.label).toBe("مفتوح");
    expect(VALVE_STATE_BADGE_MAP.auto.label).toBe("تلقائي");

    expect(getConfidenceLabel("HIGH")).toBe("ثقة عالية");
    expect(getConfidenceLabel("MEDIUM")).toBe("ثقة متوسطة");
    expect(getConfidenceLabel(undefined)).toBe("ثقة منخفضة");

    expect(getIrrigationStatusMeta(true, false).titleText).toBe("الري جاري");
    expect(getIrrigationStatusMeta(false, true).titleText).toBe("اكتمل الري");
    expect(getIrrigationStatusMeta(false, false).titleText).toBe("تشغيل الري");

    expect(parseIrrigationPlan(null)).toBeUndefined();
    expect(parseIrrigationPlan({ totalLitres: 500 })).toEqual({
      totalLitres: 500,
    });
  });
});
