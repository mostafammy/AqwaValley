import { afterEach, describe, expect, it, vi } from "vitest";

describe("isForecastV2Enabled", () => {
  afterEach(() => {
    vi.doUnmock("flags/next");
    vi.doUnmock("@flags-sdk/vercel");
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.FORECAST_V2_DEFAULT;
  });

  it("returns true when forecastV2Flag resolves to true", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => true,
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => true,
      }),
    }));

    const { isForecastV2Enabled } = await import("~/flags");
    await expect(isForecastV2Enabled()).resolves.toBe(true);
  });

  it("falls back safely to false when flag evaluation throws (missing OIDC/offline)", async () => {
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { forecastV2Flag, isForecastV2Enabled } = await import("~/flags");
    await expect(
      forecastV2Flag(new Request("http://localhost/forecast")),
    ).resolves.toBe(false);
    await expect(isForecastV2Enabled()).resolves.toBe(false);
  });

  it("honors FORECAST_V2_DEFAULT=true via defaultValue inside request scope when adapter fails", async () => {
    process.env.FORECAST_V2_DEFAULT = "true";
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { forecastV2Flag, isForecastV2Enabled } = await import("~/flags");
    await expect(
      forecastV2Flag(new Request("http://localhost/forecast")),
    ).resolves.toBe(true);
    await expect(isForecastV2Enabled()).resolves.toBe(true);
  });
});
