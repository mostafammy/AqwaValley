import { afterEach, describe, expect, it, vi } from "vitest";

describe("isReportsV2Enabled", () => {
  afterEach(() => {
    vi.doUnmock("flags/next");
    vi.doUnmock("@flags-sdk/vercel");
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.REPORTS_V2_DEFAULT;
  });

  it("returns true when reportsV2Flag resolves to true", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => true,
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => true,
      }),
    }));

    const { isReportsV2Enabled } = await import("~/flags");
    await expect(isReportsV2Enabled()).resolves.toBe(true);
  });

  it("falls back safely to false when flag evaluation throws (missing OIDC/offline)", async () => {
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { reportsV2Flag, isReportsV2Enabled } = await import("~/flags");
    await expect(
      reportsV2Flag(new Request("http://localhost/reports")),
    ).resolves.toBe(false);
    await expect(isReportsV2Enabled()).resolves.toBe(false);
  });

  it("honors REPORTS_V2_DEFAULT=true via defaultValue inside request scope when adapter fails", async () => {
    process.env.REPORTS_V2_DEFAULT = "true";
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { reportsV2Flag, isReportsV2Enabled } = await import("~/flags");
    await expect(
      reportsV2Flag(new Request("http://localhost/reports")),
    ).resolves.toBe(true);
    await expect(isReportsV2Enabled()).resolves.toBe(true);
  });
});
