import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import { district, farm, quotaOverride } from "~/server/db/schema";
import { requireDistrictAccess, requireFarmAccess } from "~/server/lib/abac";
import type { QuotaState } from "./types";

type AbacContext = Parameters<typeof requireFarmAccess>[0] & {
  db: DBConnection;
  session: { user: { id: string } };
};

export async function setFarmQuotaAdmin(
  db: DBConnection,
  input: {
    farmId: string;
    monthlyQuotaM3?: number;
    annualQuotaM3?: number;
    reason: string;
  },
) {
  if (
    input.monthlyQuotaM3 === undefined &&
    input.annualQuotaM3 === undefined
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "At least one quota field must be provided",
    });
  }

  const [updated] = await db
    .update(farm)
    .set({
      monthlyQuotaM3:
        input.monthlyQuotaM3 !== undefined
          ? String(input.monthlyQuotaM3)
          : undefined,
      annualQuotaM3:
        input.annualQuotaM3 !== undefined
          ? String(input.annualQuotaM3)
          : undefined,
      updatedAt: new Date(),
    })
    .where(eq(farm.id, input.farmId))
    .returning({
      id: farm.id,
      monthlyQuotaM3: farm.monthlyQuotaM3,
      annualQuotaM3: farm.annualQuotaM3,
      updatedAt: farm.updatedAt,
    });

  if (!updated) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Farm not found" });
  }

  return {
    ...updated,
    reason: input.reason,
  };
}

export async function setDistrictQuotaAdmin(
  db: DBConnection,
  input: {
    districtId: string;
    safeYieldM3Yr: number;
    warningThresholdPct?: number;
    criticalThresholdPct?: number;
    reason: string;
  },
) {
  if (
    input.warningThresholdPct != null &&
    input.criticalThresholdPct != null &&
    input.warningThresholdPct >= input.criticalThresholdPct
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "warningThresholdPct must be less than criticalThresholdPct",
    });
  }

  const [updated] = await db
    .update(district)
    .set({
      safeYieldM3Yr: String(input.safeYieldM3Yr),
      warningThresholdPct:
        input.warningThresholdPct != null
          ? String(input.warningThresholdPct)
          : undefined,
      criticalThresholdPct:
        input.criticalThresholdPct != null
          ? String(input.criticalThresholdPct)
          : undefined,
      updatedAt: new Date(),
    })
    .where(eq(district.id, input.districtId))
    .returning({
      id: district.id,
      safeYieldM3Yr: district.safeYieldM3Yr,
      warningThresholdPct: district.warningThresholdPct,
      criticalThresholdPct: district.criticalThresholdPct,
      updatedAt: district.updatedAt,
    });

  if (!updated) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "District not found",
    });
  }

  return {
    ...updated,
    reason: input.reason,
  };
}

export async function createOverrideAdmin(
  ctx: AbacContext,
  input: {
    scopeType: "farm" | "district";
    farmId?: string;
    districtId?: string;
    stateOverride: QuotaState;
    reason: string;
    startAt: Date;
    endAt: Date;
  },
) {
  let districtId = input.districtId;

  if (input.scopeType === "farm") {
    if (!input.farmId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "farmId required",
      });
    }
    await requireFarmAccess(ctx, input.farmId);

    const farmRecord = await ctx.db
      .select({ districtId: farm.districtId })
      .from(farm)
      .where(eq(farm.id, input.farmId))
      .limit(1);

    districtId = farmRecord[0]?.districtId;
  } else if (districtId) {
    await requireDistrictAccess(ctx, districtId);
  }

  if (!districtId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "districtId could not be resolved",
    });
  }

  const [created] = await ctx.db
    .insert(quotaOverride)
    .values({
      scopeType: input.scopeType,
      farmId: input.scopeType === "farm" ? (input.farmId ?? null) : null,
      districtId,
      stateOverride: input.stateOverride,
      reason: input.reason,
      startAt: input.startAt,
      endAt: input.endAt,
      status: "active",
      approvedByUserId: ctx.session.user.id,
    })
    .returning();

  return created;
}

export async function revokeOverrideAdmin(
  ctx: AbacContext,
  input: {
    overrideId: string;
    revokedReason: string;
  },
) {
  const targetOverride = await ctx.db
    .select({
      id: quotaOverride.id,
      scopeType: quotaOverride.scopeType,
      farmId: quotaOverride.farmId,
      districtId: quotaOverride.districtId,
    })
    .from(quotaOverride)
    .where(eq(quotaOverride.id, input.overrideId))
    .limit(1);

  const item = targetOverride[0];
  if (!item) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Override not found",
    });
  }

  if (item.scopeType === "farm" && item.farmId) {
    await requireFarmAccess(ctx, item.farmId);
  } else {
    await requireDistrictAccess(ctx, item.districtId);
  }

  const [updated] = await ctx.db
    .update(quotaOverride)
    .set({
      status: "revoked",
      revokedByUserId: ctx.session.user.id,
      revokedReason: input.revokedReason,
      updatedAt: new Date(),
    })
    .where(eq(quotaOverride.id, input.overrideId))
    .returning();

  return updated;
}
