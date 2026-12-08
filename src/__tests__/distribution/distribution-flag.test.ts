import { afterEach, describe, expect, it, vi } from "vitest";

describe("isDistributionV2Enabled", () => {
  afterEach(() => {
    vi.doUnmock("flags/next");
    vi.doUnmock("@flags-sdk/vercel");
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.DISTRIBUTION_V2_DEFAULT;
  });

  it("returns true when distributionV2Flag resolves to true", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => true,
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => true,
      }),
    }));

    const { isDistributionV2Enabled } = await import("~/flags");
    await expect(isDistributionV2Enabled()).resolves.toBe(true);
  });

  it("falls back safely to false when flag evaluation throws", async () => {
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { distributionV2Flag, isDistributionV2Enabled } = await import(
      "~/flags"
    );
    await expect(
      distributionV2Flag(new Request("http://localhost/distribution")),
    ).resolves.toBe(false);
    await expect(isDistributionV2Enabled()).resolves.toBe(false);
  });

  it("honors DISTRIBUTION_V2_DEFAULT=true when adapter fails", async () => {
    process.env.DISTRIBUTION_V2_DEFAULT = "true";
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { distributionV2Flag, isDistributionV2Enabled } = await import(
      "~/flags"
    );
    await expect(
      distributionV2Flag(new Request("http://localhost/distribution")),
    ).resolves.toBe(true);
    await expect(isDistributionV2Enabled()).resolves.toBe(true);
  });
});
