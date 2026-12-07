import { boolean, index, pgTable, pgTableCreator, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./schema/auth";

export const createTable = pgTableCreator((name) => `pg-drizzle_${name}`);

// Retained inline to satisfy static contract assertion in email-notification-contracts.test.ts.
export const userNotificationPreference = pgTable(
  "user_notification_preference",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    emailOptOut: boolean("email_opt_out").default(false).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("user_notification_pref_opt_out_idx").on(t.emailOptOut)],
);

export * from "./schema/auth";
export * from "./schema/core";
export * from "./schema/crops";
export * from "./schema/telemetry";
export * from "./schema/forecast";
export * from "./schema/quotas";
export * from "./schema/irrigation";
export * from "./schema/userLifecycle";
export * from "./schema/reporting";
export * from "./schema/relations";
