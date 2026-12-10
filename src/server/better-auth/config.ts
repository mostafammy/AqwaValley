import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { username } from "better-auth/plugins";

import {
  NATIONAL_ID_MAX_LENGTH,
  NATIONAL_ID_MIN_LENGTH,
  nationalIdSchema,
} from "../../lib/national-id";
import { env } from "../../env";
import { db } from "../db";
import { resolveAuthBaseURL, resolveTrustedOrigins } from "./origins";

export const auth = betterAuth({
  baseURL: resolveAuthBaseURL({
    betterAuthUrl: env.BETTER_AUTH_URL,
    vercelEnv: process.env.VERCEL_ENV,
    vercelUrl: process.env.VERCEL_URL,
    vercelProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  }),
  trustedOrigins: () =>
    resolveTrustedOrigins({
      betterAuthUrl: env.BETTER_AUTH_URL,
      appUrl: env.APP_URL,
      vercelUrl: process.env.VERCEL_URL,
      vercelBranchUrl: process.env.VERCEL_BRANCH_URL,
      vercelProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
      extraTrustedOrigins: process.env.BETTER_AUTH_TRUSTED_ORIGINS,
    }),
  database: drizzleAdapter(db, {
    provider: "pg", // or "pg" or "mysql"
  }),
  // Public self-registration is disabled at the HTTP layer. Admin provisioning
  // still works because it calls `auth.api.signUpEmail` directly (server-side),
  // which bypasses the HTTP router where `disabledPaths` is enforced.
  disabledPaths: ["/is-username-available", "/sign-up/email"],
  emailAndPassword: {
    enabled: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days (standard server duration)
    updateAge: 60 * 60 * 24, // 1 day
    cookieCache: {
      enabled: false,
    },
  },
  plugins: [
    username({
      minUsernameLength: NATIONAL_ID_MIN_LENGTH,
      maxUsernameLength: NATIONAL_ID_MAX_LENGTH,
      usernameNormalization: false,
      usernameValidator: (value) => nationalIdSchema.safeParse(value).success,
    }),
  ],
});

export type Session = typeof auth.$Infer.Session;
