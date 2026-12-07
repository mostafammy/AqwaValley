import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import { farm, irrigationEvent, irrigationSimulationRun } from "~/server/db/schema";

export interface FarmAccessContext {
  db: DBConnection;
  session: { user: { id: string } };
  userRoles: string[];
}

export async function ensureUserCanAccessFarm(
  ctx: FarmAccessContext,
  farmId: string,
): Promise<void> {
  const [farmRecord] = await ctx.db
    .select({
      id: farm.id,
      ownerId: farm.ownerId,
      farmerUserId: farm.farmerUserId,
    })
    .from(farm)
    .where(eq(farm.id, farmId))
    .limit(1);

  if (!farmRecord) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Farm not found",
    });
  }

  const userId = ctx.session.user.id;
  const isAdmin = ctx.userRoles.includes("admin");
  const isOwner = farmRecord.ownerId === userId;
  const isFarmer = farmRecord.farmerUserId === userId;

  if (!isOwner && !isFarmer && !isAdmin) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You do not have access to this farm",
    });
  }
}

export async function ensureUserCanAccessSimulationRun(
  ctx: FarmAccessContext,
  runId: string,
): Promise<string> {
  const [runRecord] = await ctx.db
    .select({ farmId: irrigationEvent.farmId })
    .from(irrigationSimulationRun)
    .innerJoin(
      irrigationEvent,
      eq(irrigationSimulationRun.irrigationEventId, irrigationEvent.id),
    )
    .where(eq(irrigationSimulationRun.id, runId))
    .limit(1);

  if (!runRecord) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Simulation run not found",
    });
  }

  await ensureUserCanAccessFarm(ctx, runRecord.farmId);
  return runRecord.farmId;
}
