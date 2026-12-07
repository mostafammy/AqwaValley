import { TRPCError } from "@trpc/server";
import { and, desc, eq, sql, type SQL } from "drizzle-orm";

import { env } from "~/env";
import type { DrizzleDB } from "~/server/db";
import { user, userInvitation } from "~/server/db/schema";
import { FarmScopeAssigner } from "./FarmScopeAssigner";
import { InvitationIssuer } from "./InvitationIssuer";
import { OutboxEnqueuer } from "./OutboxEnqueuer";
import { extractCount, toPagination } from "./schemas";

export class InvitationManagementService {
  private readonly issuer: InvitationIssuer;
  private readonly enqueuer: OutboxEnqueuer;

  constructor(private readonly db: DrizzleDB) {
    this.issuer = new InvitationIssuer(db);
    this.enqueuer = new OutboxEnqueuer(db);
  }

  async resendInvitation(params: {
    userId: string;
    actorId: string;
    actorName: string;
  }) {
    await this.issuer.revokeAllPendingForUser(params.userId);

    const userRecord = await this.db.query.user.findFirst({
      where: eq(user.id, params.userId),
      columns: { email: true, name: true },
    });

    if (!userRecord) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }

    const { invitationId, token } = await this.issuer.issue({
      userId: params.userId,
      tokenType: "invitation",
      ttlHours: env.INVITATION_TOKEN_TTL_HOURS,
      invitedBy: params.actorId,
    });

    await this.enqueuer.enqueueTyped({
      eventType: "user.invited",
      recipientUserId: params.userId,
      recipientEmail: userRecord.email,
      recipientName: userRecord.name,
      invitedByName: params.actorName,
      inviteUrl: token.toEmailUrl(env.APP_URL),
      expiresInHours: env.INVITATION_TOKEN_TTL_HOURS,
    });

    return { invitationId, message: "Invitation resent" };
  }

  async revokeInvitation(invitationId: string) {
    const revoked = await this.issuer.revoke(invitationId);
    if (!revoked) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Invitation not pending or not found",
      });
    }
    return { success: true };
  }

  async listInvitations(params: {
    status?: "pending" | "accepted" | "expired" | "revoked";
    tokenType?: "invitation" | "password_reset";
    page: number;
    pageSize: number;
  }) {
    const { limit, offset } = toPagination(params.page, params.pageSize);
    const conditions: SQL[] = [];

    if (params.status) {
      conditions.push(eq(userInvitation.status, params.status));
    }
    if (params.tokenType) {
      conditions.push(eq(userInvitation.tokenType, params.tokenType));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [items, countResult] = await Promise.all([
      this.db.query.userInvitation.findMany({
        where,
        limit,
        offset,
        orderBy: [desc(userInvitation.createdAt)],
        columns: {
          id: true,
          tokenType: true,
          userId: true,
          status: true,
          expiresAt: true,
          usedAt: true,
          createdAt: true,
        },
      }),
      this.db
        .select({ count: sql<string>`count(*)` })
        .from(userInvitation)
        .where(where),
    ]);

    return {
      items,
      total: extractCount(countResult),
      page: params.page,
      pageSize: params.pageSize,
    };
  }

  async assignFarmAndNotify(params: {
    userId: string;
    farmId: string;
    actorId: string;
    actorName: string;
    ipAddress?: string;
  }) {
    const farmAssigner = new FarmScopeAssigner(this.db);

    await farmAssigner.assign({
      userId: params.userId,
      farmId: params.farmId,
      actorId: params.actorId,
      ipAddress: params.ipAddress,
    });

    const farmName = await farmAssigner.getFarmName(params.farmId);
    const userRecord = await this.db.query.user.findFirst({
      where: eq(user.id, params.userId),
      columns: { email: true, name: true },
    });

    if (userRecord) {
      await this.enqueuer.enqueueTyped({
        eventType: "farm.scope_granted",
        recipientUserId: params.userId,
        recipientEmail: userRecord.email,
        recipientName: userRecord.name,
        farmName,
        grantedByName: params.actorName,
        loginUrl: env.APP_URL,
      });
    }

    return { success: true };
  }
}
