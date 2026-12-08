import { afterEach, describe, expect, it, vi } from "vitest";

describe("isDistrictsV2Enabled", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.DISTRICTS_V2_DEFAULT;
  });

  it("returns true when districtsV2Flag resolves to true", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => true,
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: {},
    }));

    const { isDistrictsV2Enabled } = await import("~/flags");
    await expect(isDistrictsV2Enabled()).resolves.toBe(true);
  });

  it("falls back safely to false when flag evaluation throws (missing OIDC/offline)", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => {
        throw new Error("Missing VERCEL_OIDC_TOKEN");
      },
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: {},
    }));

    const { isDistrictsV2Enabled } = await import("~/flags");
    await expect(isDistrictsV2Enabled()).resolves.toBe(false);
  });

  it("honors DISTRICTS_V2_DEFAULT=true when evaluation fails in non-production", async () => {
    process.env.DISTRICTS_V2_DEFAULT = "true";
    vi.doMock("flags/next", () => ({
      flag: () => async () => {
        throw new Error("Offline");
      },
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: {},
    }));

    const { isDistrictsV2Enabled } = await import("~/flags");
    await expect(isDistrictsV2Enabled()).resolves.toBe(true);
  });
});
