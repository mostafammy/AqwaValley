import { describe, expect, it } from "vitest";
import { parseProvisionCsvRows } from "~/app/(gov)/users/_components/provisioning/csv-user-parser";
import {
  PROVISION_STATUS_FEEDBACK,
  provisionInputSchema,
  sanitizeProvisionPayload,
} from "~/app/(gov)/users/_components/provisioning/provision-schema";

describe("users-client-helpers characterization", () => {
  it("provisionInputSchema validates 8-20 digit nationalId with Arabic error", () => {
    expect(
      provisionInputSchema.safeParse({
        fullName: "أحمد علي",
        nationalId: "12345678",
        email: "a@b.com",
        roleType: "farmer",
      }).success,
    ).toBe(true);

    const bad = provisionInputSchema.safeParse({
      fullName: "أحمد علي",
      nationalId: "12345",
      email: "a@b.com",
      roleType: "farmer",
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.error.issues[0]?.message).toBe("مطلوب رقم قومي صحيح");
    }
  });

  it("sanitizeProvisionPayload turns empty optional strings into undefined", () => {
    expect(
      sanitizeProvisionPayload({
        fullName: "Test User",
        nationalId: "1234567890",
        email: "u@test.eg",
        roleType: "farmer",
        phone: "",
        districtId: "",
        farmId: "",
      }),
    ).toEqual({
      fullName: "Test User",
      nationalId: "1234567890",
      email: "u@test.eg",
      roleType: "farmer",
      phone: undefined,
      districtId: undefined,
      farmId: undefined,
    });
  });

  it("parseProvisionCsvRows trims, defaults roleType to farmer, formats row numbers, and enforces 50-row cap", () => {
    const res = parseProvisionCsvRows([
      {
        fullName: "  User One  ",
        nationalId: " 12345678 ",
        email: " u1@test.eg ",
        roleType: "",
      },
      {
        fullName: "Bad",
        nationalId: "abc",
        email: "u2@test.eg",
      },
    ]);
    expect(res.validRows).toHaveLength(1);
    expect(res.validRows[0]?.roleType).toBe("farmer");
    expect(res.errors[0]).toBe("الصف 3: مطلوب رقم قومي صحيح");

    const overCap = parseProvisionCsvRows(
      Array.from({ length: 51 }, (_, i) => ({
        fullName: `User ${i}`,
        nationalId: String(10000000 + i),
        email: `u${i}@test.eg`,
      })),
    );
    expect(overCap.validRows).toEqual([]);
    expect(overCap.errors).toContain("يسمح بحد أقصى 50 مستخدما لكل رفع جماعي.");
  });

  it("PROVISION_STATUS_FEEDBACK maps all 4 statuses with exact Arabic copy", () => {
    expect(PROVISION_STATUS_FEEDBACK.INVITED.getMessage("x@y.com")).toBe(
      "تم إرسال الدعوة بأمان إلى x@y.com",
    );
    expect(PROVISION_STATUS_FEEDBACK.INVITED.resetForm).toBe(true);
    expect(PROVISION_STATUS_FEEDBACK.PENDING_INVITATION.type).toBe("success");
    expect(PROVISION_STATUS_FEEDBACK.USER_ALREADY_EXISTS.type).toBe("error");
    expect(PROVISION_STATUS_FEEDBACK.USER_EXISTS_NO_INVITE.type).toBe("error");
  });
});
