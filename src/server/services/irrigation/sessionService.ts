import { and, desc, eq } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import { irrigationSession } from "~/server/db/schema";

function buildSessionWhere(farmId: string, planId: string | null) {
  return planId
    ? and(
        eq(irrigationSession.farmId, farmId),
        eq(irrigationSession.planId, planId),
      )
    : eq(irrigationSession.farmId, farmId);
}

export async function saveIrrigationSession(
  db: DBConnection,
  input: {
    farmId: string;
    planId: string | null;
    frameCount: number;
    litersPumped: number;
    done: boolean;
    running: boolean;
  },
) {
  const [existing] = await db
    .select()
    .from(irrigationSession)
    .where(buildSessionWhere(input.farmId, input.planId))
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(irrigationSession)
      .set({
        planId: input.planId,
        frameCount: input.frameCount,
        litersPumped: input.litersPumped.toString(),
        done: input.done,
        running: input.running,
        updatedAt: new Date(),
      })
      .where(eq(irrigationSession.id, existing.id))
      .returning();

    return updated;
  }

  const [newSession] = await db
    .insert(irrigationSession)
    .values({
      farmId: input.farmId,
      planId: input.planId,
      frameCount: input.frameCount,
      litersPumped: input.litersPumped.toString(),
      done: input.done,
      running: input.running,
    })
    .returning();

  return newSession;
}

export async function getIrrigationSession(
  db: DBConnection,
  farmId: string,
  planId: string | null,
) {
  const [session] = await db
    .select()
    .from(irrigationSession)
    .where(buildSessionWhere(farmId, planId))
    .orderBy(desc(irrigationSession.updatedAt))
    .limit(1);

  if (!session) {
    return null;
  }

  return {
    id: session.id,
    farmId: session.farmId,
    planId: session.planId,
    frameCount: session.frameCount,
    litersPumped: parseFloat(String(session.litersPumped)),
    done: session.done,
    running: session.running,
    updatedAt: session.updatedAt,
  };
}
