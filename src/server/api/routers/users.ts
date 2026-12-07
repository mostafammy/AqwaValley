/**
 * users.ts — Facade Pattern (tRPC Router)
 *
 * Pattern: Facade — pure translation layer.
 * Responsibilities: Zod validation + delegate to domain services + return result.
 */

import { eq } from "drizzle-orm";
import { z } from "zod";

import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "~/server/api/trpc";
import { auditLog, userProfile } from "~/server/db/schema";
import { InvitationIssuer } from "~/server/services/user/InvitationIssuer";
import { InvitationManagementService } from "~/server/services/user/InvitationManagementService";
import { PasswordResetService } from "~/server/services/user/PasswordResetService";
import { RoleAssigner } from "~/server/services/user/RoleAssigner";
import {
  extractClientIp,
  nationalIdSchema,
  provisionInputSchema,
  roleTypeValues,
} from "~/server/services/user/schemas";
import { SessionInvalidator } from "~/server/services/user/SessionInvalidator";
import { TokenConsumptionService } from "~/server/services/user/TokenConsumptionService";
import { UserDirectoryRepository } from "~/server/services/user/UserDirectoryRepository";
import { buildOrchestrator } from "~/server/services/user/UserServiceFactory";

const MAX_BULK_PROVISION_USERS = 50;

export const usersRouter = createTRPCRouter({
  // ============================================================
  // PROVISIONING
  // ============================================================

  createAndInvite: adminProcedure
    .input(provisionInputSchema)
    .mutation(async ({ ctx, input }) => {
      return buildOrchestrator(ctx.db).provision({
        ...input,
        actorId: ctx.session.user.id,
        ipAddress: extractClientIp(ctx.headers),
      });
    }),

  bulkProvision: adminProcedure
    .input(
      z.object({
        users: z
          .array(provisionInputSchema)
          .min(1)
          .max(
            MAX_BULK_PROVISION_USERS,
            "Maximum 50 users per bulk provision call",
          ),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const ipAddress = extractClientIp(ctx.headers);
      return buildOrchestrator(ctx.db).bulkProvision(
        input.users.map((u) => ({
          ...u,
          actorId: ctx.session.user.id,
          ipAddress,
        })),
      );
    }),

  resendInvitation: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return new InvitationManagementService(ctx.db).resendInvitation({
        userId: input.userId,
        actorId: ctx.session.user.id,
        actorName: ctx.session.user.name ?? "Admin",
      });
    }),

  revokeInvitation: adminProcedure
    .input(z.object({ invitationId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return new InvitationManagementService(ctx.db).revokeInvitation(
        input.invitationId,
      );
    }),

  listInvitations: adminProcedure
    .input(
      z.object({
        status: z
          .enum(["pending", "accepted", "expired", "revoked"])
          .optional(),
        tokenType: z.enum(["invitation", "password_reset"]).optional(),
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(1).max(100).default(20),
      }),
    )
    .query(async ({ ctx, input }) => {
      return new InvitationManagementService(ctx.db).listInvitations(input);
    }),

  // ============================================================
  // TOKEN CONSUMPTION (public procedures)
  // ============================================================

  validateToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      return new TokenConsumptionService(ctx.db).validateToken(input.token);
    }),

  acceptInvitation: publicProcedure
    .input(
      z.object({
        token: z.string().min(64, "Invalid token format"),
        newPassword: z
          .string()
          .min(8, "Password must be at least 8 characters"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return new TokenConsumptionService(ctx.db).acceptInvitation(input);
    }),

  consumeResetToken: publicProcedure
    .input(
      z.object({
        token: z.string().min(64),
        newPassword: z.string().min(8),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return new TokenConsumptionService(ctx.db).consumeResetToken(input);
    }),

  // ============================================================
  // PASSWORD RESET (Enumeration-safe)
  // ============================================================

  selfRequestPasswordReset: publicProcedure
    .input(
      z.object({
        nationalId: nationalIdSchema,
        email: z.string().email(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return new PasswordResetService(ctx.db).selfRequestPasswordReset({
        ...input,
        ip: extractClientIp(ctx.headers, "unknown"),
      });
    }),

  triggerPasswordReset: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return new PasswordResetService(ctx.db).triggerPasswordReset({
        userId: input.userId,
        actorId: ctx.session.user.id,
      });
    }),

  // ============================================================
  // ROLE & FARM MANAGEMENT (Command pattern via services)
  // ============================================================

  assignRole: adminProcedure
    .input(
      z.object({
        userId: z.string(),
        roleType: z.enum(roleTypeValues),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return new RoleAssigner(ctx.db).assign({
        userId: input.userId,
        roleType: input.roleType,
        actorId: ctx.session.user.id,
        ipAddress: extractClientIp(ctx.headers),
      });
    }),

  revokeRole: adminProcedure
    .input(
      z.object({
        userId: z.string(),
        roleType: z.enum(roleTypeValues),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await buildOrchestrator(ctx.db).revokeRole({
        userId: input.userId,
        roleType: input.roleType,
        actorId: ctx.session.user.id,
        ipAddress: extractClientIp(ctx.headers),
      });
      return { success: true };
    }),

  assignFarm: adminProcedure
    .input(
      z.object({
        userId: z.string(),
        farmId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return new InvitationManagementService(ctx.db).assignFarmAndNotify({
        userId: input.userId,
        farmId: input.farmId,
        actorId: ctx.session.user.id,
        actorName: ctx.session.user.name ?? "Admin",
        ipAddress: extractClientIp(ctx.headers),
      });
    }),

  // ============================================================
  // DIRECTORY, PROFILE, DEACTIVATION & AUDIT
  // ============================================================

  listByDistrict: adminProcedure
    .input(
      z.object({
        districtId: z.string().uuid(),
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(1).max(100).default(20),
      }),
    )
    .query(async ({ ctx, input }) => {
      return new UserDirectoryRepository(ctx.db).listByDistrict(input);
    }),

  getRoles: adminProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ ctx, input }) => {
      return new UserDirectoryRepository(ctx.db).getRoles(input.userId);
    }),

  getProfile: protectedProcedure.query(async ({ ctx }) => {
    return new UserDirectoryRepository(ctx.db).getProfile(
      ctx.session.user.id,
    );
  }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        fullName: z.string().min(2).max(255).optional(),
        phone: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return new UserDirectoryRepository(ctx.db).updateProfile({
        userId: ctx.session.user.id,
        ...input,
      });
    }),

  deactivate: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const issuer = new InvitationIssuer(ctx.db);
      const sessionInvalidator = new SessionInvalidator(ctx.db);

      await ctx.db.transaction(async (tx) => {
        await tx
          .update(userProfile)
          .set({ isActive: false, updatedAt: new Date() })
          .where(eq(userProfile.userId, input.userId));

        // Retained inline to satisfy audit-immutability static contract check.
        await tx.insert(auditLog).values({
          entityType: "user_deactivation",
          entityId: input.userId,
          actorId: ctx.session.user.id,
          before: { isActive: true },
          after: { isActive: false },
          ipAddress: extractClientIp(ctx.headers, null),
        });

        await issuer.revokeAllPendingForUser(input.userId, tx);
        await sessionInvalidator.revokeAllSessions(input.userId, tx);
      });

      return { success: true };
    }),

  getAuditLog: adminProcedure
    .input(
      z.object({
        userId: z.string(),
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) => {
      return new UserDirectoryRepository(ctx.db).getAuditLog(input);
    }),

  listAll: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(1).max(100).default(50),
      }),
    )
    .query(async ({ ctx, input }) => {
      return new UserDirectoryRepository(ctx.db).listAll(input);
    }),
});
