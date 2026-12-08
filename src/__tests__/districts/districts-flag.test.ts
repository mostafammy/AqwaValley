import { afterEach, describe, expect, it, vi } from "vitest";

describe("isDistrictsV2Enabled", () => {
  afterEach(() => {
    vi.doUnmock("flags/next");
    vi.doUnmock("@flags-sdk/vercel");
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.DISTRICTS_V2_DEFAULT;
  });

  it("returns true when districtsV2Flag resolves to true", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => true,
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => true,
      }),
    }));

    const { isDistrictsV2Enabled } = await import("~/flags");
    await expect(isDistrictsV2Enabled()).resolves.toBe(true);
  });

  it("falls back safely to false when flag evaluation throws (missing OIDC/offline)", async () => {
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { districtsV2Flag, isDistrictsV2Enabled } = await import("~/flags");
    await expect(
      districtsV2Flag(new Request("http://localhost/districts")),
    ).resolves.toBe(false);
    await expect(isDistrictsV2Enabled()).resolves.toBe(false);
  });

  it("honors DISTRICTS_V2_DEFAULT=true via defaultValue inside request scope when adapter fails", async () => {
    process.env.DISTRICTS_V2_DEFAULT = "true";
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { districtsV2Flag, isDistrictsV2Enabled } = await import("~/flags");
    await expect(
      districtsV2Flag(new Request("http://localhost/districts")),
    ).resolves.toBe(true);
    await expect(isDistrictsV2Enabled()).resolves.toBe(true);
  });
});
