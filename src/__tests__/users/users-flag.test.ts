import { afterEach, describe, expect, it, vi } from "vitest";

describe("isUsersV2Enabled", () => {
  afterEach(() => {
    vi.doUnmock("flags/next");
    vi.doUnmock("@flags-sdk/vercel");
    vi.restoreAllMocks();
    vi.resetModules();
    delete process.env.USERS_V2_DEFAULT;
  });

  it("returns true when usersV2Flag resolves to true", async () => {
    vi.doMock("flags/next", () => ({
      flag: () => async () => true,
    }));
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => true,
      }),
    }));

    const { isUsersV2Enabled } = await import("~/flags");
    await expect(isUsersV2Enabled()).resolves.toBe(true);
  });

  it("falls back safely to false when flag evaluation throws (missing OIDC/offline)", async () => {
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { usersV2Flag, isUsersV2Enabled } = await import("~/flags");
    await expect(
      usersV2Flag(new Request("http://localhost/users")),
    ).resolves.toBe(false);
    await expect(isUsersV2Enabled()).resolves.toBe(false);
  });

  it("honors USERS_V2_DEFAULT=true via defaultValue inside request scope when adapter fails", async () => {
    process.env.USERS_V2_DEFAULT = "true";
    vi.doMock("@flags-sdk/vercel", () => ({
      vercelAdapter: () => ({
        decide: async () => {
          throw new Error("Missing VERCEL_OIDC_TOKEN");
        },
      }),
    }));

    const { usersV2Flag, isUsersV2Enabled } = await import("~/flags");
    await expect(
      usersV2Flag(new Request("http://localhost/users")),
    ).resolves.toBe(true);
    await expect(isUsersV2Enabled()).resolves.toBe(true);
  });
});
