import { describe, expect, it } from "vitest";
import type { UserListItem } from "~/app/(gov)/users/_components/provisioning/provision-schema";
import {
  computeUserKpis,
  filterUsers,
  formatPaginationRange,
  generateSampleCsv,
  getInitials,
} from "~/app/(gov)/users/_components/v2/users-v2-constants";

function makeUser(overrides: Partial<UserListItem> = {}): UserListItem {
  return {
    userId: "u-1",
    fullName: "أحمد محمود",
    nationalId: "29501011234567",
    email: "ahmed@aqwavalley.example",
    phoneNumber: "01012345678",
    isActive: true,
    roleType: "farmer",
    roleDisplayName: "مزارع",
    farmId: "f-1",
    farmName: "مزرعة الوادي",
    farmArea: "12",
    farmQuota: "5000",
    ...overrides,
  } as UserListItem;
}

describe("users-v2 helpers", () => {
  it("computes initials from single and multi-word names", () => {
    expect(getInitials("أحمد محمود حسن")).toBe("أح");
    expect(getInitials("سارة")).toBe("سا");
    expect(getInitials("   ")).toBe("م");
  });

  it("filters users by query, role, and active status", () => {
    const users = [
      makeUser({ userId: "1", fullName: "أحمد علي", roleType: "farmer", isActive: true }),
      makeUser({
        userId: "2",
        fullName: "سارة حسن",
        nationalId: "29205151234568",
        roleType: "auditor",
        isActive: false,
      }),
    ];

    expect(filterUsers(users, "", "all", "all")).toHaveLength(2);
    expect(filterUsers(users, "2920515", "all", "all")).toHaveLength(1);
    expect(filterUsers(users, "", "auditor", "all")).toHaveLength(1);
    expect(filterUsers(users, "", "all", "active")).toHaveLength(1);
    expect(filterUsers(users, "", "all", "inactive")).toHaveLength(1);
  });

  it("formats pagination range accurately across pages", () => {
    expect(formatPaginationRange(1, 10, 0)).toEqual({ start: 0, end: 0 });
    expect(formatPaginationRange(1, 10, 25)).toEqual({ start: 1, end: 10 });
    expect(formatPaginationRange(2, 10, 25)).toEqual({ start: 11, end: 20 });
    expect(formatPaginationRange(3, 10, 25)).toEqual({ start: 21, end: 25 });
  });

  it("computes KPI summary metrics accurately", () => {
    const users = [
      makeUser({ isActive: true, farmId: "f-1" }),
      makeUser({ isActive: false, farmId: null }),
    ];
    const kpis = computeUserKpis(users, 12, 3);
    expect(kpis).toEqual({
      totalUsers: 12,
      activeInPage: 1,
      inactiveInPage: 1,
      linkedFarmsInPage: 1,
      activeRatio: 50,
      pendingInvitesCount: 3,
    });
  });

  it("generates a valid CSV sample with required headers", () => {
    const csv = generateSampleCsv();
    const lines = csv.split("\n");
    expect(lines[0]).toBe("fullName,nationalId,email,roleType,phone");
    expect(lines.length).toBeGreaterThanOrEqual(3);
  });
});
