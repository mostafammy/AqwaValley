import { describe, expect, it } from "vitest";

import {
  getRoleLabel,
  shouldShowSettingsAction,
} from "~/app/_components/layouts/topbar-helpers";

describe("topbar-helpers", () => {
  it("maps known user roles to Arabic labels and falls back to raw role", () => {
    expect(getRoleLabel("GOV_ADMIN")).toBe("مسؤول حكومي");
    expect(getRoleLabel("SUPER_ADMIN")).toBe("مدير النظام");
    expect(getRoleLabel("FARMER")).toBe("مزارع");
    expect(getRoleLabel("AUDITOR" as never)).toBe("AUDITOR");
  });

  it("hides settings action only for FARMER", () => {
    expect(shouldShowSettingsAction("FARMER")).toBe(false);
    expect(shouldShowSettingsAction("GOV_ADMIN")).toBe(true);
    expect(shouldShowSettingsAction("SUPER_ADMIN")).toBe(true);
  });
});
