import { desc, eq, or, sql } from "drizzle-orm";

import type { DrizzleDB } from "~/server/db";
import {
  auditLog,
  farm,
  role,
  user,
  userProfile,
  userRoleAssignment,
} from "~/server/db/schema";
import { extractCount, toPagination } from "./schemas";

export class UserDirectoryRepository {
  constructor(private readonly db: DrizzleDB) {}

  async listByDistrict(params: {
    districtId: string;
    page: number;
    pageSize: number;
  }) {
    const { limit, offset } = toPagination(params.page, params.pageSize);

    const [items, countResult] = await Promise.all([
      this.db
        .select({
          userId: userProfile.userId,
          nationalId: userProfile.nationalId,
          fullName: userProfile.fullName,
          phoneNumber: userProfile.phoneNumber,
          isActive: userProfile.isActive,
          createdAt: userProfile.createdAt,
        })
        .from(userProfile)
        .where(eq(userProfile.districtId, params.districtId))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<string>`count(*)` })
        .from(userProfile)
        .where(eq(userProfile.districtId, params.districtId)),
    ]);

    return {
      items,
      total: extractCount(countResult),
      page: params.page,
      pageSize: params.pageSize,
    };
  }

  async getRoles(userId: string) {
    return this.db
      .select({
        assignmentId: userRoleAssignment.id,
        roleType: role.type,
        roleDisplayName: role.displayName,
        assignedAt: userRoleAssignment.assignedAt,
      })
      .from(userRoleAssignment)
      .innerJoin(role, eq(userRoleAssignment.roleId, role.id))
      .where(eq(userRoleAssignment.userId, userId));
  }

  async getProfile(userId: string) {
    return this.db.query.userProfile.findFirst({
      where: eq(userProfile.userId, userId),
    });
  }

  async updateProfile(params: {
    userId: string;
    fullName?: string;
    phone?: string;
  }) {
    await this.db
      .update(userProfile)
      .set({
        fullName: params.fullName,
        phoneNumber: params.phone,
        updatedAt: new Date(),
      })
      .where(eq(userProfile.userId, params.userId));

    return { success: true };
  }

  async getAuditLog(params: {
    userId: string;
    page: number;
    pageSize: number;
  }) {
    const { limit, offset } = toPagination(params.page, params.pageSize);

    const [items, countResult] = await Promise.all([
      this.db.query.auditLog.findMany({
        where: eq(auditLog.entityId, params.userId),
        limit,
        offset,
        orderBy: [desc(auditLog.createdAt)],
      }),
      this.db
        .select({ count: sql<string>`count(*)` })
        .from(auditLog)
        .where(eq(auditLog.entityId, params.userId)),
    ]);

    return {
      items,
      total: extractCount(countResult),
      page: params.page,
      pageSize: params.pageSize,
    };
  }

  async listAll(params: { page: number; pageSize: number }) {
    const { limit, offset } = toPagination(params.page, params.pageSize);

    const [items, countResult] = await Promise.all([
      this.db
        .select({
          userId: userProfile.userId,
          nationalId: userProfile.nationalId,
          fullName: userProfile.fullName,
          phoneNumber: userProfile.phoneNumber,
          isActive: userProfile.isActive,
          createdAt: userProfile.createdAt,
          email: user.email,
          roleType: role.type,
          roleDisplayName: role.displayName,
          farmId: farm.id,
          farmName: farm.name,
          farmArea: farm.totalAreaAcres,
          farmQuota: farm.annualQuotaM3,
        })
        .from(userProfile)
        .leftJoin(user, eq(userProfile.userId, user.id))
        .leftJoin(
          userRoleAssignment,
          eq(userProfile.userId, userRoleAssignment.userId),
        )
        .leftJoin(role, eq(userRoleAssignment.roleId, role.id))
        .leftJoin(
          farm,
          or(
            eq(userProfile.userId, farm.farmerUserId),
            eq(userProfile.userId, farm.ownerId),
          ),
        )
        .limit(limit)
        .offset(offset)
        .orderBy(desc(userProfile.createdAt)),
      this.db.select({ count: sql<string>`count(*)` }).from(userProfile),
    ]);

    return {
      items,
      total: extractCount(countResult),
      page: params.page,
      pageSize: params.pageSize,
    };
  }
}
