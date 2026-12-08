import { flag } from "flags/next";
import { vercelAdapter } from "@flags-sdk/vercel";

function getDistrictsV2Default(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.DISTRICTS_V2_DEFAULT === "true"
  );
}

function getDistributionV2Default(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.DISTRIBUTION_V2_DEFAULT === "true"
  );
}

function getSettingsV2Default(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.SETTINGS_V2_DEFAULT === "true"
  );
}

function getReportsV2Default(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.REPORTS_V2_DEFAULT === "true"
  );
}

function getForecastV2Default(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.FORECAST_V2_DEFAULT === "true"
  );
}

function getUsersV2Default(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.USERS_V2_DEFAULT === "true"
  );
}

/**
 * Feature flag controlling rollout of the /districts V2 operational command surface.
 * Managed via Vercel Flags dashboard/CLI (`districts-v2`) for zero-redeploy rollback to V1.
 */
export const districtsV2Flag = flag<boolean>({
  key: "districts-v2",
  description: "Enable /districts V2 operational command surface",
  defaultValue: getDistrictsV2Default(),
  options: [
    { value: false, label: "V1 (Legacy)" },
    { value: true, label: "V2 (Command Surface)" },
  ],
  adapter: vercelAdapter,
});

/**
 * Safely evaluates `districtsV2Flag()` on the server.
 * Falls back to `false` (or `DISTRICTS_V2_DEFAULT=true` outside production)
 * if Vercel OIDC credentials are absent locally or in offline CI.
 */
export async function isDistrictsV2Enabled(): Promise<boolean> {
  try {
    return await districtsV2Flag();
  } catch {
    return getDistrictsV2Default();
  }
}

/**
 * Feature flag controlling rollout of the /distribution V2 water allocation command surface.
 * Managed via Vercel Flags dashboard/CLI (`distribution-v2`) for zero-redeploy rollback to V1.
 */
export const distributionV2Flag = flag<boolean>({
  key: "distribution-v2",
  description: "Enable /distribution V2 water allocation command surface",
  defaultValue: getDistributionV2Default(),
  options: [
    { value: false, label: "V1 (Legacy)" },
    { value: true, label: "V2 (Command Surface)" },
  ],
  adapter: vercelAdapter,
});

/**
 * Safely evaluates `distributionV2Flag()` on the server.
 * Falls back to `false` (or `DISTRIBUTION_V2_DEFAULT=true` outside production)
 * if Vercel OIDC credentials are absent locally or in offline CI.
 */
export async function isDistributionV2Enabled(): Promise<boolean> {
  try {
    return await distributionV2Flag();
  } catch {
    return getDistributionV2Default();
  }
}

/**
 * Feature flag controlling rollout of the /settings V2 Apple-grade control center.
 * Managed via Vercel Flags dashboard/CLI (`settings-v2`) for zero-redeploy rollback to V1.
 */
export const settingsV2Flag = flag<boolean>({
  key: "settings-v2",
  description: "Enable /settings V2 Apple-grade control center",
  defaultValue: getSettingsV2Default(),
  options: [
    { value: false, label: "V1 (Legacy)" },
    { value: true, label: "V2 (Control Center)" },
  ],
  adapter: vercelAdapter,
});

/**
 * Safely evaluates `settingsV2Flag()` on the server.
 * Falls back to `false` (or `SETTINGS_V2_DEFAULT=true` outside production)
 * if Vercel OIDC credentials are absent locally or in offline CI.
 */
export async function isSettingsV2Enabled(): Promise<boolean> {
  try {
    return await settingsV2Flag();
  } catch {
    return getSettingsV2Default();
  }
}

/**
 * Feature flag controlling rollout of the /reports V2 Sovereign Intelligence Studio.
 * Managed via Vercel Flags dashboard/CLI (`reports-v2`) for zero-redeploy rollback to V1.
 */
export const reportsV2Flag = flag<boolean>({
  key: "reports-v2",
  description: "Enable /reports V2 Sovereign Intelligence Studio",
  defaultValue: getReportsV2Default(),
  options: [
    { value: false, label: "V1 (Legacy)" },
    { value: true, label: "V2 (Intelligence Studio)" },
  ],
  adapter: vercelAdapter,
});

/**
 * Safely evaluates `reportsV2Flag()` on the server.
 * Falls back to `false` (or `REPORTS_V2_DEFAULT=true` outside production)
 * if Vercel OIDC credentials are absent locally or in offline CI.
 */
export async function isReportsV2Enabled(): Promise<boolean> {
  try {
    return await reportsV2Flag();
  } catch {
    return getReportsV2Default();
  }
}

/**
 * Feature flag controlling rollout of the /forecast V2 interactive aquifer simulator.
 * Managed via Vercel Flags dashboard/CLI (`forecast-v2`) for zero-redeploy rollback to V1.
 */
export const forecastV2Flag = flag<boolean>({
  key: "forecast-v2",
  description: "Enable /forecast V2 interactive aquifer simulator",
  defaultValue: getForecastV2Default(),
  options: [
    { value: false, label: "V1 (Legacy)" },
    { value: true, label: "V2 (Aquifer Simulator)" },
  ],
  adapter: vercelAdapter,
});

/**
 * Safely evaluates `forecastV2Flag()` on the server.
 * Falls back to `false` (or `FORECAST_V2_DEFAULT=true` outside production)
 * if Vercel OIDC credentials are absent locally or in offline CI.
 */
export async function isForecastV2Enabled(): Promise<boolean> {
  try {
    return await forecastV2Flag();
  } catch {
    return getForecastV2Default();
  }
}

/**
 * Feature flag controlling rollout of the /users V2 identity & access command surface.
 * Managed via Vercel Flags dashboard/CLI (`users-v2`) for zero-redeploy rollback to V1.
 */
export const usersV2Flag = flag<boolean>({
  key: "users-v2",
  description: "Enable /users V2 identity & access command surface",
  defaultValue: getUsersV2Default(),
  options: [
    { value: false, label: "V1 (Legacy)" },
    { value: true, label: "V2 (Identity Console)" },
  ],
  adapter: vercelAdapter,
});

/**
 * Safely evaluates `usersV2Flag()` on the server.
 * Falls back to `false` (or `USERS_V2_DEFAULT=true` outside production)
 * if Vercel OIDC credentials are absent locally or in offline CI.
 */
export async function isUsersV2Enabled(): Promise<boolean> {
  try {
    return await usersV2Flag();
  } catch {
    return getUsersV2Default();
  }
}
