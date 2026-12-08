import { createFlagsDiscoveryEndpoint } from "flags/next";
import { getProviderData } from "@flags-sdk/vercel";
import { districtsV2Flag } from "~/flags";

export const GET = createFlagsDiscoveryEndpoint(async () => {
  return getProviderData({ districtsV2Flag });
});
