import { and, asc, eq, gte, inArray, lte, or, type SQL } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import { auditLog, farm, user, userProfile } from "~/server/db/schema";
import {
  COMPLIANCE_AUDIT_ENTITY_TYPES,
  DETERMINISTIC_FALLBACK_EPOCH,
} from "./constants";
import type { ReportData, ReportScopeType, ReportType } from "./types";

export interface ReportBuildInput {
  reportType: ReportType;
  scopeType: ReportScopeType;
  scopeDistrictId: string | null;
  scopeFarmId: string | null;
  scopeUserId: string | null;
  timeRangeFrom: Date | null;
  timeRangeTo: Date | null;
}

interface ReportBuildContext {
  input: ReportBuildInput;
  generatedAtIso: string;
  scope: ReportData["scope"];
}

type ReportQueryHandler = (ctx: ReportBuildContext) => Promise<ReportData>;

type AuditScopeConditionResult =
  | { empty: true }
  | { empty: false; conditions: SQL[] };

function pushIfDefined(conditions: SQL[], predicate: SQL | undefined): void {
  if (predicate) {
    conditions.push(predicate);
  }
}

export class ReportDataBuilder {
  private readonly handlers: Record<ReportType, ReportQueryHandler>;

  constructor(private readonly db: DBConnection) {
    this.handlers = {
      user_activity: (ctx) => this.buildUserActivity(ctx),
      district_governance: (ctx) => this.buildDistrictGovernance(ctx),
      compliance: (ctx) => this.buildCompliance(ctx),
      audit_trail: (ctx) => this.buildAuditTrail(ctx),
      monthly_governance_pack: (ctx) => this.buildMonthlyGovernancePack(ctx),
    };
  }

  async build(input: ReportBuildInput): Promise<ReportData> {
    const generatedAtIso =
      input.timeRangeTo?.toISOString() ??
      input.timeRangeFrom?.toISOString() ??
      DETERMINISTIC_FALLBACK_EPOCH;

    const scope: ReportData["scope"] = {
      scopeType: input.scopeType,
      districtId: input.scopeDistrictId ?? undefined,
      farmId: input.scopeFarmId ?? undefined,
      userId: input.scopeUserId ?? undefined,
    };

    const handler =
      this.handlers[input.reportType] ?? this.handlers.monthly_governance_pack;
    return handler({ input, generatedAtIso, scope });
  }

  private async buildAuditLogQueryConditions(
    input: ReportBuildInput,
    initialConditions: SQL[] = [],
  ): Promise<AuditScopeConditionResult> {
    const conditions: SQL[] = [...initialConditions];

    if (input.timeRangeFrom) {
      conditions.push(gte(auditLog.createdAt, input.timeRangeFrom));
    }
    if (input.timeRangeTo) {
      conditions.push(lte(auditLog.createdAt, input.timeRangeTo));
    }

    if (input.scopeType === "user" && input.scopeUserId) {
      pushIfDefined(
        conditions,
        or(
          eq(auditLog.entityId, input.scopeUserId),
          eq(auditLog.actorId, input.scopeUserId),
        ),
      );
    }

    if (input.scopeType === "district" && input.scopeDistrictId) {
      const districtUserIds = await this.resolveDistrictUserIds(
        input.scopeDistrictId,
      );
      if (!districtUserIds.length) {
        return { empty: true };
      }
      pushIfDefined(
        conditions,
        or(
          inArray(auditLog.entityId, districtUserIds),
          inArray(auditLog.actorId, districtUserIds),
        ),
      );
    }

    if (input.scopeType === "farm" && input.scopeFarmId) {
      const farmUserIds = await this.resolveFarmScopedUserIds(
        input.scopeFarmId,
      );
      if (!farmUserIds.length) {
        return { empty: true };
      }
      pushIfDefined(
        conditions,
        or(
          inArray(auditLog.entityId, farmUserIds),
          inArray(auditLog.actorId, farmUserIds),
        ),
      );
    }

    return { empty: false, conditions };
  }

  private async buildUserActivity(
    ctx: ReportBuildContext,
  ): Promise<ReportData> {
    const scopeResult = await this.buildAuditLogQueryConditions(ctx.input);
    if (scopeResult.empty) {
      return {
        reportType: "user_activity",
        generatedAtIso: ctx.generatedAtIso,
        scope: ctx.scope,
        rows: [],
      };
    }

    const rows = await this.db
      .select({
        createdAt: auditLog.createdAt,
        entityType: auditLog.entityType,
        entityId: auditLog.entityId,
        actorId: auditLog.actorId,
      })
      .from(auditLog)
      .where(
        scopeResult.conditions.length
          ? and(...scopeResult.conditions)
          : undefined,
      )
      .orderBy(asc(auditLog.createdAt));

    return {
      reportType: "user_activity",
      generatedAtIso: ctx.generatedAtIso,
      scope: ctx.scope,
      rows,
    };
  }

  private async buildDistrictGovernance(
    ctx: ReportBuildContext,
  ): Promise<ReportData> {
    const { input } = ctx;
    const conditions: SQL[] = [];

    if (input.timeRangeFrom) {
      conditions.push(gte(userProfile.createdAt, input.timeRangeFrom));
    }
    if (input.timeRangeTo) {
      conditions.push(lte(userProfile.createdAt, input.timeRangeTo));
    }
    if (input.scopeType === "district" && input.scopeDistrictId) {
      conditions.push(eq(userProfile.districtId, input.scopeDistrictId));
    }
    if (input.scopeType === "user" && input.scopeUserId) {
      conditions.push(eq(userProfile.userId, input.scopeUserId));
    }
    if (input.scopeType === "farm" && input.scopeFarmId) {
      const farmUserIds = await this.resolveFarmScopedUserIds(
        input.scopeFarmId,
      );
      if (!farmUserIds.length) {
        return {
          reportType: "district_governance",
          generatedAtIso: ctx.generatedAtIso,
          scope: ctx.scope,
          rows: [],
        };
      }
      conditions.push(inArray(userProfile.userId, farmUserIds));
    }

    const rows = await this.db
      .select({
        districtId: userProfile.districtId,
        activeUsers: userProfile.isActive,
      })
      .from(userProfile)
      .where(conditions.length ? and(...conditions) : undefined);

    return {
      reportType: "district_governance",
      generatedAtIso: ctx.generatedAtIso,
      scope: ctx.scope,
      rows,
    };
  }

  private async buildCompliance(ctx: ReportBuildContext): Promise<ReportData> {
    const scopeResult = await this.buildAuditLogQueryConditions(ctx.input, [
      inArray(auditLog.entityType, [...COMPLIANCE_AUDIT_ENTITY_TYPES]),
    ]);
    if (scopeResult.empty) {
      return {
        reportType: "compliance",
        generatedAtIso: ctx.generatedAtIso,
        scope: ctx.scope,
        rows: [],
      };
    }

    const rows = await this.db
      .select({
        createdAt: auditLog.createdAt,
        action: auditLog.entityType,
        actorId: auditLog.actorId,
        entityId: auditLog.entityId,
      })
      .from(auditLog)
      .where(and(...scopeResult.conditions))
      .orderBy(asc(auditLog.createdAt));

    return {
      reportType: "compliance",
      generatedAtIso: ctx.generatedAtIso,
      scope: ctx.scope,
      rows,
    };
  }

  private async buildAuditTrail(ctx: ReportBuildContext): Promise<ReportData> {
    const scopeResult = await this.buildAuditLogQueryConditions(ctx.input);
    if (scopeResult.empty) {
      return {
        reportType: "audit_trail",
        generatedAtIso: ctx.generatedAtIso,
        scope: ctx.scope,
        rows: [],
      };
    }

    const rows = await this.db
      .select({
        id: auditLog.id,
        createdAt: auditLog.createdAt,
        actorId: auditLog.actorId,
        entityType: auditLog.entityType,
        entityId: auditLog.entityId,
        before: auditLog.before,
        after: auditLog.after,
      })
      .from(auditLog)
      .where(
        scopeResult.conditions.length
          ? and(...scopeResult.conditions)
          : undefined,
      )
      .orderBy(asc(auditLog.createdAt));

    return {
      reportType: "audit_trail",
      generatedAtIso: ctx.generatedAtIso,
      scope: ctx.scope,
      rows,
    };
  }

  private async buildMonthlyGovernancePack(
    ctx: ReportBuildContext,
  ): Promise<ReportData> {
    const { input } = ctx;
    const userConditions: SQL[] = [];

    if (input.timeRangeFrom) {
      userConditions.push(gte(user.createdAt, input.timeRangeFrom));
    }
    if (input.timeRangeTo) {
      userConditions.push(lte(user.createdAt, input.timeRangeTo));
    }
    if (input.scopeType === "user" && input.scopeUserId) {
      userConditions.push(eq(user.id, input.scopeUserId));
    }
    if (input.scopeType === "district" && input.scopeDistrictId) {
      userConditions.push(eq(userProfile.districtId, input.scopeDistrictId));
    }
    if (input.scopeType === "farm" && input.scopeFarmId) {
      const farmUserIds = await this.resolveFarmScopedUserIds(
        input.scopeFarmId,
      );
      if (!farmUserIds.length) {
        return {
          reportType: "monthly_governance_pack",
          generatedAtIso: ctx.generatedAtIso,
          scope: ctx.scope,
          rows: [],
        };
      }
      userConditions.push(inArray(user.id, farmUserIds));
    }

    const rows = await this.db
      .select({
        userId: user.id,
        email: user.email,
        displayUsername: user.displayUsername,
      })
      .from(user)
      .leftJoin(userProfile, eq(userProfile.userId, user.id))
      .where(userConditions.length ? and(...userConditions) : undefined);

    return {
      reportType: "monthly_governance_pack",
      generatedAtIso: ctx.generatedAtIso,
      scope: ctx.scope,
      rows,
    };
  }

  private async resolveDistrictUserIds(districtId: string): Promise<string[]> {
    const rows = await this.db
      .select({ userId: userProfile.userId })
      .from(userProfile)
      .where(eq(userProfile.districtId, districtId));

    return rows.map((row) => row.userId);
  }

  private async resolveFarmScopedUserIds(farmId: string): Promise<string[]> {
    const farmRows = await this.db
      .select({
        ownerId: farm.ownerId,
        farmerUserId: farm.farmerUserId,
      })
      .from(farm)
      .where(eq(farm.id, farmId))
      .limit(1);

    const farmRow = farmRows[0];
    if (!farmRow) {
      return [];
    }

    return [
      ...new Set(
        [farmRow.ownerId, farmRow.farmerUserId].filter(
          (value): value is string =>
            typeof value === "string" && value.length > 0,
        ),
      ),
    ];
  }
}
