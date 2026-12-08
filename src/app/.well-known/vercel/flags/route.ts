import { createFlagsDiscoveryEndpoint } from "flags/next";
import { getProviderData } from "@flags-sdk/vercel";
import {
  districtsV2Flag,
  distributionV2Flag,
  forecastV2Flag,
  reportsV2Flag,
  settingsV2Flag,
  usersV2Flag,
} from "~/flags";

export const GET = createFlagsDiscoveryEndpoint(async () => {
  return getProviderData({
    districtsV2Flag,
    distributionV2Flag,
    forecastV2Flag,
    reportsV2Flag,
    settingsV2Flag,
    usersV2Flag,
  });
});
