import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("better-auth origin and baseURL resolution on Vercel", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  function mockAuthDeps(mockEnv: Record<string, string | undefined>) {
    vi.doMock("~/env", () => ({
      env: {
        BETTER_AUTH_SECRET: "test-secret-with-at-least-32-characters-long",
        BETTER_AUTH_URL: "http://localhost:3000",
        APP_URL: "http://localhost:3000",
        DATABASE_URL: "postgres://localhost:5432/test",
        OPENWEATHER_API_KEY: "test-key",
        NODE_ENV: "production",
        ...mockEnv,
      },
    }));

    vi.doMock("~/server/db", () => ({
      db: {
        select: vi.fn(),
        insert: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        query: {},
        _: { schema: {} },
      },
    }));
  }

  it("allows POST auth requests from a Vercel deployment URL (VERCEL_URL) even when BETTER_AUTH_URL differs", async () => {
    const deploymentHost =
      "aqwa-valley-nmkzs6fo0-mostafa-yasers-projects-bfb3f3a5.vercel.app";
    const deploymentOrigin = `https://${deploymentHost}`;

    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = deploymentHost;

    mockAuthDeps({
      BETTER_AUTH_URL: "https://aqwa-valley.vercel.app",
      APP_URL: "https://aqwa-valley.vercel.app",
    });

    const { auth } = await import("~/server/better-auth/config");
    // Better Auth defaults skipOriginCheck=true when NODE_ENV==="test";
    // force production origin enforcement here to test real behavior.
    (await auth.$context).skipOriginCheck = false;

    const response = await auth.handler(
      new Request(`${deploymentOrigin}/api/auth/sign-in/username`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: "better-auth.session_token=dummy",
          origin: deploymentOrigin,
          "sec-fetch-site": "same-origin",
        },
        // Invalid national ID triggers 400/401/422 validation rather than DB query
        // once origin validation succeeds.
        body: JSON.stringify({
          username: "invalid",
          password: "password123",
        }),
      }),
    );

    const body = (await response.json().catch(() => null)) as {
      code?: string;
      message?: string;
    } | null;

    expect(response.status).not.toBe(403);
    expect(body?.code).not.toBe("INVALID_ORIGIN");
  });

  it("allows POST auth requests from VERCEL_BRANCH_URL and VERCEL_PROJECT_PRODUCTION_URL", async () => {
    const branchHost =
      "aqwa-valley-git-main-mostafa-yasers-projects-bfb3f3a5.vercel.app";
    const prodHost = "aqwa-valley.vercel.app";

    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL =
      "aqwa-valley-nmkzs6fo0-mostafa-yasers-projects-bfb3f3a5.vercel.app";
    process.env.VERCEL_BRANCH_URL = branchHost;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = prodHost;

    mockAuthDeps({
      BETTER_AUTH_URL: "http://localhost:3000",
      APP_URL: "http://localhost:3000",
    });

    const { auth } = await import("~/server/better-auth/config");
    (await auth.$context).skipOriginCheck = false;

    for (const host of [branchHost, prodHost]) {
      const origin = `https://${host}`;
      const response = await auth.handler(
        new Request(`${origin}/api/auth/sign-in/username`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: "better-auth.session_token=dummy",
            origin,
            "sec-fetch-site": "same-origin",
          },
          body: JSON.stringify({
            username: "invalid",
            password: "password123",
          }),
        }),
      );

      const body = (await response.json().catch(() => null)) as {
        code?: string;
      } | null;

      expect(response.status).not.toBe(403);
      expect(body?.code).not.toBe("INVALID_ORIGIN");
    }
  });

  it("still rejects untrusted origins with INVALID_ORIGIN", async () => {
    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL =
      "aqwa-valley-nmkzs6fo0-mostafa-yasers-projects-bfb3f3a5.vercel.app";

    mockAuthDeps({
      BETTER_AUTH_URL: "https://aqwa-valley.vercel.app",
      APP_URL: "https://aqwa-valley.vercel.app",
    });

    const { auth } = await import("~/server/better-auth/config");
    (await auth.$context).skipOriginCheck = false;

    const response = await auth.handler(
      new Request(
        "https://aqwa-valley-nmkzs6fo0-mostafa-yasers-projects-bfb3f3a5.vercel.app/api/auth/sign-in/username",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: "better-auth.session_token=dummy",
            origin: "https://evil.vercel.app",
            "sec-fetch-site": "cross-site",
          },
          body: JSON.stringify({
            username: "invalid",
            password: "password123",
          }),
        },
      ),
    );

    const body = (await response.json()) as { code?: string; message?: string };

    expect(response.status).toBe(403);
    expect(body).toEqual({
      message: "Invalid origin",
      code: "INVALID_ORIGIN",
    });
  });

  it("allows custom origins via BETTER_AUTH_TRUSTED_ORIGINS and preserves localhost locally", async () => {
    const { normalizeOrigin, resolveAuthBaseURL, resolveTrustedOrigins } =
      await import("~/server/better-auth/origins");

    expect(
      resolveAuthBaseURL({
        betterAuthUrl: "http://localhost:3000",
      }),
    ).toBe("http://localhost:3000");

    expect(
      resolveAuthBaseURL({
        betterAuthUrl: "http://localhost:3000",
        vercelEnv: "production",
        vercelUrl: "aqwa-valley-abc123.vercel.app",
        vercelProductionUrl: "aqwa-valley.vercel.app",
      }),
    ).toBe("https://aqwa-valley.vercel.app");

    expect(
      resolveAuthBaseURL({
        betterAuthUrl: "https://custom.aqwavalley.eg",
        vercelEnv: "preview",
        vercelUrl: "aqwa-valley-preview.vercel.app",
        vercelProductionUrl: "aqwa-valley.vercel.app",
      }),
    ).toBe("https://aqwa-valley-preview.vercel.app");

    expect(
      resolveAuthBaseURL({
        betterAuthUrl: "https://custom.aqwavalley.eg",
        vercelEnv: "production",
        vercelUrl: "aqwa-valley-abc123.vercel.app",
        vercelProductionUrl: "aqwa-valley.vercel.app",
      }),
    ).toBe("https://custom.aqwavalley.eg");

    expect(
      resolveTrustedOrigins({
        betterAuthUrl: "https://custom.aqwavalley.eg/api/auth",
        appUrl: "https://app.aqwavalley.eg/",
        vercelUrl: "aqwa-valley-abc123.vercel.app",
        extraTrustedOrigins:
          " https://staging.aqwavalley.eg/ , https://*.preview.aqwavalley.eg/ , ",
      }),
    ).toEqual([
      "https://custom.aqwavalley.eg",
      "https://app.aqwavalley.eg",
      "https://aqwa-valley-abc123.vercel.app",
      "https://staging.aqwavalley.eg",
      "https://*.preview.aqwavalley.eg",
    ]);

    expect(normalizeOrigin("")).toBeNull();
    expect(normalizeOrigin("not a valid url :::")).toBeNull();
  });
});
