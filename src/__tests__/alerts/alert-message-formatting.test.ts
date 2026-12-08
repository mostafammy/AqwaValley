import { describe, expect, it } from "vitest";

import { formatAlertMessage } from "~/lib/utils";
import { evaluateRules } from "~/server/services/alertEvalService";

describe("formatAlertMessage", () => {
  it("returns fallback label for empty or missing messages", () => {
    expect(formatAlertMessage(null)).toBe("لا توجد رسالة");
    expect(formatAlertMessage(undefined)).toBe("لا توجد رسالة");
    expect(formatAlertMessage("   ")).toBe("لا توجد رسالة");
  });

  it("formats legacy pressure gt rule messages into human-readable Arabic", () => {
    expect(
      formatAlertMessage(
        "pressure value 5 gt 3.5 (rule: c29b7ec5-a577-407a-9f86-d9c060365d0f)",
      ),
    ).toBe("ارتفاع الضغط إلى 5 بار (الحد الأقصى: 3.5 بار)");
  });

  it("formats legacy flow_rate gt rule messages into human-readable Arabic", () => {
    expect(
      formatAlertMessage(
        "flow_rate value 12 gt 8 (rule: ea1c1d07-ac6f-49ea-bf90-2b9c8ecd8472)",
      ),
    ).toBe("ارتفاع معدل التدفق إلى 12 م³/ساعة (الحد الأقصى: 8 م³/ساعة)");
  });

  it("formats legacy water_level lt rule messages into human-readable Arabic", () => {
    expect(
      formatAlertMessage(
        "water_level value 3 lt 5 (rule: b0d6f195-148b-4180-afd4-1234567890ab)",
      ),
    ).toBe("انخفاض منسوب المياه إلى 3 متر (الحد الأدنى: 5 متر)");
  });

  it("formats temperature and humidity with gte, lte, and eq operators", () => {
    expect(formatAlertMessage("temperature value 42.5 gte 40")).toBe(
      "بلوغ درجة الحرارة 42.5°م (الحد الأقصى: 40°م)",
    );
    expect(formatAlertMessage("humidity value 18 lte 20")).toBe(
      "بلوغ الرطوبة 18% (الحد الأدنى: 20%)",
    );
    expect(formatAlertMessage("pressure value 4 eq 4")).toBe(
      "وصول الضغط إلى 4 بار (القيمة المحددة: 4 بار)",
    );
  });

  it("preserves already human-readable Arabic messages while stripping rule ids", () => {
    expect(formatAlertMessage("انخفاض حاد في منسوب المياه")).toBe(
      "انخفاض حاد في منسوب المياه",
    );
    expect(
      formatAlertMessage("تجاوز الحد الآمن للتدفق (rule: 1234-5678)"),
    ).toBe("تجاوز الحد الآمن للتدفق");
  });
});

describe("evaluateRules message generation", () => {
  it("produces human-readable Arabic alert messages when a rule matches", () => {
    const triggered = evaluateRules(
      [
        {
          id: "c29b7ec5-a577-407a-9f86-d9c060365d0f",
          wellId: "well-1",
          sensorType: "pressure",
          operator: "gt",
          threshold: 3.5,
          severity: "warning",
          suppressionWindowMinutes: 15,
          isActive: true,
          createdByUserId: "user-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      {
        sensorId: "sensor-1",
        wellId: "well-1",
        value: 5,
        type: "pressure",
      },
    );

    expect(triggered).toHaveLength(1);
    expect(triggered[0]?.message).toBe(
      "ارتفاع الضغط إلى 5 بار (الحد الأقصى: 3.5 بار)",
    );
  });
});
