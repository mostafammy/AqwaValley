import { TRPCError } from "@trpc/server";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";

import type { DrizzleDB } from "~/server/db";
import { account, user } from "~/server/db/schema";
import { InvitationValidator } from "~/server/services/token/InvitationValidator";
import { RawToken } from "~/server/services/token/RawToken";
import { InvitationIssuer } from "./InvitationIssuer";
import { OutboxEnqueuer } from "./OutboxEnqueuer";

const SUPPORT_EMAIL = "support@aqwavalley.gov.eg";

export class TokenConsumptionService {
  private readonly issuer: InvitationIssuer;
  private readonly validator = new InvitationValidator();
  private readonly enqueuer: OutboxEnqueuer;

  constructor(private readonly db: DrizzleDB) {
    this.issuer = new InvitationIssuer(db);
    this.enqueuer = new OutboxEnqueuer(db);
  }

  async validateToken(rawToken: string) {
    const tokenHash = RawToken.hashFromString(rawToken);
    const invitation = await this.issuer.findByTokenHash(tokenHash);
    if (!invitation) {
      return { valid: false as const, reason: "INVALID_TOKEN" as const };
    }

    const result = this.validator.validate(invitation);
    if (!result.valid) return result;

    return {
      valid: true as const,
      tokenType: invitation.tokenType,
    };
  }

  async acceptInvitation(params: { token: string; newPassword: string }) {
    const { email } = await this.consumeToken({
      ...params,
      conflictMessage: "Invitation already consumed or not pending",
      notifyPasswordChanged: false,
    });

    return {
      success: true,
      message: "Account activated. Please sign in.",
      email,
    };
  }

  async consumeResetToken(params: { token: string; newPassword: string }) {
    const { email } = await this.consumeToken({
      ...params,
      conflictMessage: "Token already consumed or not pending",
      notifyPasswordChanged: true,
    });

    return {
      success: true,
      message: "Password updated. Please sign in.",
      email,
    };
  }

  private async consumeToken(params: {
    token: string;
    newPassword: string;
    conflictMessage: string;
    notifyPasswordChanged: boolean;
  }): Promise<{ email: string | undefined }> {
    const tokenHash = RawToken.hashFromString(params.token);
    const invitation = await this.issuer.findByTokenHash(tokenHash);

    if (!invitation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "TOKEN_INVALID" });
    }

    const validation = this.validator.validate(invitation);
    if (!validation.valid) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: validation.reason,
      });
    }

    // Hash password before touching DB so token is not burned if hashing fails.
    // Must use Better Auth's scrypt hasher — its sign-in verifier cannot read
    // bcrypt hashes, which silently locked invited/reset users out.
    const passwordHash = await hashPassword(params.newPassword);

    await this.db.transaction(async (tx) => {
      const accepted = await this.issuer.accept(invitation.id, tx);
      if (!accepted) {
        throw new TRPCError({
          code: "CONFLICT",
          message: params.conflictMessage,
        });
      }

      const updated = await tx
        .update(account)
        .set({ password: passwordHash })
        .where(eq(account.userId, invitation.userId))
        .returning({ id: account.id });

      if (!Array.isArray(updated) || updated.length === 0) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update account password",
        });
      }
    });

    const userRecord = await this.db.query.user.findFirst({
      where: eq(user.id, invitation.userId),
      columns: { email: true, name: true },
    });

    if (params.notifyPasswordChanged && userRecord) {
      await this.enqueuer.enqueueTyped({
        eventType: "password.changed",
        recipientUserId: invitation.userId,
        recipientEmail: userRecord.email,
        recipientName: userRecord.name,
        changedAt: new Date().toISOString(),
        supportEmail: SUPPORT_EMAIL,
      });
    }

    return { email: userRecord?.email };
  }
}
