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
