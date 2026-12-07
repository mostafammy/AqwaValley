import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import { env } from "~/env";
import type { DrizzleDB } from "~/server/db";
import { user } from "~/server/db/schema";
import { FixedWindowRateLimiter } from "~/server/lib/in-memory-rate-limiter";
import { InvitationIssuer } from "./InvitationIssuer";
import { OutboxEnqueuer } from "./OutboxEnqueuer";

const RESET_IP_MAX_REQUESTS = 5;
const RESET_IP_WINDOW_MS = 15 * 60 * 1000;
const RESET_USER_MAX_REQUESTS = 3;
const RESET_USER_WINDOW_MS = 60 * 60 * 1000;

const RESET_CONSTANT_RESPONSE = {
  success: true,
  message:
    "إذا كان الحساب موجوداً، سيتم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني.",
} as const;

export const defaultPasswordResetRateLimiter = new FixedWindowRateLimiter();

export class PasswordResetService {
  private readonly issuer: InvitationIssuer;
  private readonly enqueuer: OutboxEnqueuer;

  constructor(
    private readonly db: DrizzleDB,
    private readonly rateLimiter: FixedWindowRateLimiter = defaultPasswordResetRateLimiter,
  ) {
    this.issuer = new InvitationIssuer(db);
    this.enqueuer = new OutboxEnqueuer(db);
  }

  async selfRequestPasswordReset(params: {
    nationalId: string;
    email: string;
    ip: string;
  }) {
    if (
      !this.rateLimiter.check(
        `reset_ip:${params.ip}`,
        RESET_IP_MAX_REQUESTS,
        RESET_IP_WINDOW_MS,
      )
    ) {
      return { ...RESET_CONSTANT_RESPONSE };
    }

    const userRecord = await this.db.query.user.findFirst({
      where: eq(user.username, params.nationalId),
      columns: { id: true, email: true, name: true },
    });

    if (userRecord?.email !== params.email) {
      return { ...RESET_CONSTANT_RESPONSE };
    }

    if (
      !this.rateLimiter.check(
        `reset_user:${userRecord.id}`,
        RESET_USER_MAX_REQUESTS,
        RESET_USER_WINDOW_MS,
      )
    ) {
      return { ...RESET_CONSTANT_RESPONSE };
    }

    const { token } = await this.issuer.issue({
      userId: userRecord.id,
      tokenType: "password_reset",
      ttlHours: env.RESET_TOKEN_TTL_HOURS,
      ipAddress: params.ip,
    });

    await this.enqueuer.enqueueTyped({
      eventType: "password.reset",
      recipientUserId: userRecord.id,
      recipientEmail: userRecord.email,
      recipientName: userRecord.name,
      resetUrl: token.toResetUrl(env.APP_URL),
      expiresInHours: env.RESET_TOKEN_TTL_HOURS,
      ipRequestedFrom: params.ip,
    });

    return { ...RESET_CONSTANT_RESPONSE };
  }

  async triggerPasswordReset(params: { userId: string; actorId: string }) {
    const userRecord = await this.db.query.user.findFirst({
      where: eq(user.id, params.userId),
      columns: { email: true, name: true },
    });

    if (!userRecord) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }

    const { token } = await this.issuer.issue({
      userId: params.userId,
      tokenType: "password_reset",
      ttlHours: env.RESET_TOKEN_TTL_HOURS,
      invitedBy: params.actorId,
    });

    await this.enqueuer.enqueueTyped({
      eventType: "password.reset",
      recipientUserId: params.userId,
      recipientEmail: userRecord.email,
      recipientName: userRecord.name,
      resetUrl: token.toResetUrl(env.APP_URL),
      expiresInHours: env.RESET_TOKEN_TTL_HOURS,
    });

    return { success: true };
  }
}
