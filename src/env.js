import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    BETTER_AUTH_SECRET:
      process.env.NODE_ENV === "production"
        ? z.string()
        : z.string().optional(),
    BETTER_AUTH_URL: z.string().url(),
    DATABASE_URL: z.string().url(),
    OPENWEATHER_API_KEY: z.string().min(1),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    LOG_LEVEL: z
      .enum(["trace", "debug", "info", "warn", "error", "fatal"])
      .default("info"),
    QSTASH_CURRENT_SIGNING_KEY:
      process.env.NODE_ENV === "production"
        ? z.string().min(1)
        : z.string().optional(),
    QSTASH_NEXT_SIGNING_KEY:
      process.env.NODE_ENV === "production"
        ? z.string().min(1)
        : z.string().optional(),
    TIMESCALE_RETENTION_DAYS: z.coerce.number().int().positive().default(90),
    INGEST_RATE_LIMIT_PER_MINUTE: z.coerce
      .number()
      .int()
      .positive()
      .default(300),
    SIM_CRON_MAX_WELLS: z.coerce.number().int().positive().default(100),
    SIM_CRON_MAX_SENSORS: z.coerce.number().int().positive().default(1000),
    SIM_CRON_WELL_CONCURRENCY: z.coerce.number().int().positive().default(8),
    SIM_CRON_READING_CHUNK_SIZE: z.coerce.number().int().positive().default(50),
    SIM_DEFAULT_ANOMALY_RATE: z.coerce.number().min(0).max(1).default(0.05),
    SIM_RUN_STALE_TIMEOUT_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(900),
    SIM_RUN_HISTORY_RETENTION_DAYS: z.coerce
      .number()
      .int()
      .positive()
      .default(30),
    QUOTA_BASELINE_MONTH_WINDOW: z.coerce
      .number()
      .int()
      .min(1)
      .max(24)
      .default(3),
    QUOTA_WARNING_THRESHOLD_PCT: z.coerce.number().min(1).max(100).default(80),
    QUOTA_CRITICAL_THRESHOLD_PCT: z.coerce.number().min(1).max(120).default(95),
    OPENROUTER_API_KEY: z.string().optional(),
    GROQ_API_KEY: z.string().optional(),

    // ── User Management v2 ───────────────────────────────────────────────────
    // SMTP / Email transport
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_SECURE: z.coerce.boolean().default(false),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    EMAIL_FROM: z.string().email().default("noreply@aqwavalley.gov.eg"),
    EMAIL_PROVIDER_WEBHOOK_SECRET: z.string().min(16).optional(),
    EMAIL_PROVIDER_WEBHOOK_PUBLIC_KEY: z.string().optional(),

    // Token TTLs
    INVITATION_TOKEN_TTL_HOURS: z.coerce.number().int().positive().default(48),
    RESET_TOKEN_TTL_HOURS: z.coerce.number().int().positive().default(1),

    // Application base URL (for building token links)
    APP_URL: z.string().url().default("http://localhost:3000"),
    REPORT_ARTIFACT_DIR: z.string().default("./.reports"),
    REPORT_STORAGE_BACKEND: z.enum(["fs", "r2"]).default("fs"),
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET_NAME: z.string().optional(),
    REPORT_QUEUE_BATCH_SIZE: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(10),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    // Expose AssistLoop agent id to the client when configured. Prefix with
    // NEXT_PUBLIC_ to allow bundlers to inline the value at build/runtime.
    NEXT_PUBLIC_ASSISTLOOP_AGENT_ID: z.string().optional(),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL:
      process.env.BETTER_AUTH_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : undefined),
    DATABASE_URL: process.env.DATABASE_URL,
    OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
    LOG_LEVEL: process.env.LOG_LEVEL,
    QSTASH_CURRENT_SIGNING_KEY: process.env.QSTASH_CURRENT_SIGNING_KEY,
    QSTASH_NEXT_SIGNING_KEY: process.env.QSTASH_NEXT_SIGNING_KEY,
    TIMESCALE_RETENTION_DAYS: process.env.TIMESCALE_RETENTION_DAYS,
    INGEST_RATE_LIMIT_PER_MINUTE: process.env.INGEST_RATE_LIMIT_PER_MINUTE,
    SIM_CRON_MAX_WELLS: process.env.SIM_CRON_MAX_WELLS,
    SIM_CRON_MAX_SENSORS: process.env.SIM_CRON_MAX_SENSORS,
    SIM_CRON_WELL_CONCURRENCY: process.env.SIM_CRON_WELL_CONCURRENCY,
    SIM_CRON_READING_CHUNK_SIZE: process.env.SIM_CRON_READING_CHUNK_SIZE,
    SIM_DEFAULT_ANOMALY_RATE: process.env.SIM_DEFAULT_ANOMALY_RATE,
    SIM_RUN_STALE_TIMEOUT_SECONDS: process.env.SIM_RUN_STALE_TIMEOUT_SECONDS,
    SIM_RUN_HISTORY_RETENTION_DAYS: process.env.SIM_RUN_HISTORY_RETENTION_DAYS,
    QUOTA_BASELINE_MONTH_WINDOW: process.env.QUOTA_BASELINE_MONTH_WINDOW,
    QUOTA_WARNING_THRESHOLD_PCT: process.env.QUOTA_WARNING_THRESHOLD_PCT,
    QUOTA_CRITICAL_THRESHOLD_PCT: process.env.QUOTA_CRITICAL_THRESHOLD_PCT,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    // User Management v2
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_PROVIDER_WEBHOOK_SECRET: process.env.EMAIL_PROVIDER_WEBHOOK_SECRET,
    EMAIL_PROVIDER_WEBHOOK_PUBLIC_KEY:
      process.env.EMAIL_PROVIDER_WEBHOOK_PUBLIC_KEY,
    INVITATION_TOKEN_TTL_HOURS: process.env.INVITATION_TOKEN_TTL_HOURS,
    RESET_TOKEN_TTL_HOURS: process.env.RESET_TOKEN_TTL_HOURS,
    APP_URL: process.env.APP_URL,
    REPORT_ARTIFACT_DIR: process.env.REPORT_ARTIFACT_DIR,
    REPORT_STORAGE_BACKEND: process.env.REPORT_STORAGE_BACKEND,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    REPORT_QUEUE_BATCH_SIZE: process.env.REPORT_QUEUE_BATCH_SIZE,
    NEXT_PUBLIC_ASSISTLOOP_AGENT_ID:
      process.env.NEXT_PUBLIC_ASSISTLOOP_AGENT_ID,
  },
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION || !!process.env.CI,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
