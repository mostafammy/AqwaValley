/**
 * Helpers for resolving Better Auth's baseURL and trustedOrigins across local
 * development, production domains, and dynamic Vercel deployment/preview URLs.
 */

export interface AuthOriginOptions {
  betterAuthUrl: string;
  appUrl?: string;
  vercelEnv?: string;
  vercelUrl?: string;
  vercelBranchUrl?: string;
  vercelProductionUrl?: string;
  extraTrustedOrigins?: string;
}

/**
 * Normalize a URL or bare hostname into a canonical origin (`scheme://host`).
 * Preserves wildcard patterns (containing `*` or `?`) used by Better Auth.
 */
export function normalizeOrigin(
  value: string | undefined,
  defaultProtocol: "http" | "https" = "https",
): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  if (trimmed.includes("*") || trimmed.includes("?")) {
    return trimmed.replace(/\/+$/, "");
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `${defaultProtocol}://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    return parsed.origin === "null" ? null : parsed.origin;
  } catch {
    return null;
  }
}

function isLocalhostUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return (
      hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1"
    );
  } catch {
    return false;
  }
}

/**
 * Resolve Better Auth's `baseURL`.
 *
 * Uses `VERCEL_URL` on Vercel preview deployments and avoids keeping a
 * localhost `BETTER_AUTH_URL` on Vercel deployments (which would disable
 * `__Secure-` cookie prefixes).
 */
export function resolveAuthBaseURL(
  options: Pick<
    AuthOriginOptions,
    "betterAuthUrl" | "vercelEnv" | "vercelUrl" | "vercelProductionUrl"
  >,
): string {
  const vercelOrigin = normalizeOrigin(options.vercelUrl);
  const vercelProdOrigin = normalizeOrigin(options.vercelProductionUrl);

  if (options.vercelEnv === "preview" && vercelOrigin) {
    return vercelOrigin;
  }

  if (isLocalhostUrl(options.betterAuthUrl)) {
    const deployedOrigin = vercelProdOrigin ?? vercelOrigin;
    if (deployedOrigin) return deployedOrigin;
  }

  return options.betterAuthUrl;
}

/**
 * Resolve all trusted origins for Better Auth's CSRF / Origin checks,
 * including `BETTER_AUTH_URL`, `APP_URL`, Vercel system deployment URLs, and
 * `BETTER_AUTH_TRUSTED_ORIGINS`.
 */
export function resolveTrustedOrigins(options: AuthOriginOptions): string[] {
  const origins = new Set<string>();

  const candidates = [
    normalizeOrigin(options.betterAuthUrl),
    normalizeOrigin(options.appUrl),
    normalizeOrigin(options.vercelUrl),
    normalizeOrigin(options.vercelBranchUrl),
    normalizeOrigin(options.vercelProductionUrl),
  ];

  for (const origin of candidates) {
    if (origin) origins.add(origin);
  }

  if (options.extraTrustedOrigins) {
    for (const entry of options.extraTrustedOrigins.split(",")) {
      const origin = normalizeOrigin(entry);
      if (origin) origins.add(origin);
    }
  }

  return [...origins];
}
