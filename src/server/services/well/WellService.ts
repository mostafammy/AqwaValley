import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import { well, wellStatusHistory } from "~/server/db/schema";

type WellStatus = NonNullable<(typeof well.$inferInsert)["status"]>;
type ValveState = NonNullable<(typeof well.$inferInsert)["valveState"]>;

export class WellService {
  constructor(private readonly db: DBConnection) {}

  async create(
    userId: string,
    input: {
      name: string;
      districtId: string;
      latitude: number;
      longitude: number;
      depthM?: number;
      status: WellStatus;
    },
  ) {
    const [created] = await this.db
      .insert(well)
      .values({
        name: input.name,
        districtId: input.districtId,
        latitude: String(input.latitude),
        longitude: String(input.longitude),
        depthM: input.depthM != null ? String(input.depthM) : null,
        status: input.status,
      })
      .returning();

    if (!created) throw new Error("Well creation failed unexpectedly");

    await this.db.insert(wellStatusHistory).values({
      wellId: created.id,
      changedBy: userId,
      toStatus: input.status,
      reason: "Well created",
    });

    return created;
  }

  async update(
    userId: string,
    input: {
      wellId: string;
      name?: string;
      depthM?: number | null;
      status?: WellStatus;
      baselineFlowRateM3Hr?: number | null;
      maxFlowRateM3Hr?: number | null;
    },
  ) {
    const { wellId, status, ...rest } = input;

    const [current] = await this.db
      .select({ status: well.status })
      .from(well)
      .where(eq(well.id, wellId))
      .limit(1);

    if (!current) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Well not found" });
    }

    const updateValues: Partial<typeof well.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (rest.name !== undefined) updateValues.name = rest.name;
    if (rest.depthM !== undefined) {
      updateValues.depthM = rest.depthM !== null ? String(rest.depthM) : null;
    }
    if (rest.baselineFlowRateM3Hr !== undefined) {
      updateValues.baselineFlowRateM3Hr =
        rest.baselineFlowRateM3Hr !== null
          ? String(rest.baselineFlowRateM3Hr)
          : null;
    }
    if (rest.maxFlowRateM3Hr !== undefined) {
      updateValues.maxFlowRateM3Hr =
        rest.maxFlowRateM3Hr !== null ? String(rest.maxFlowRateM3Hr) : null;
    }
    if (status !== undefined) updateValues.status = status;

    const [updated] = await this.db
      .update(well)
      .set(updateValues)
      .where(eq(well.id, wellId))
      .returning();

    if (status && status !== current.status) {
      await this.db.insert(wellStatusHistory).values({
        wellId,
        changedBy: userId,
        fromStatus: current.status,
        toStatus: status,
        reason: `Status changed to ${status}`,
      });
    }

    return updated;
  }

  async updateValveState(
    userId: string,
    input: {
      wellId: string;
      valveState: ValveState;
      reason?: string;
    },
  ) {
    const [updated] = await this.db
      .update(well)
      .set({ valveState: input.valveState, updatedAt: new Date() })
      .where(eq(well.id, input.wellId))
      .returning();

    if (!updated) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Well not found" });
    }

    await this.db.insert(wellStatusHistory).values({
      wellId: input.wellId,
      changedBy: userId,
      toStatus: updated.status,
      reason: `Valve set to ${input.valveState}${input.reason ? `: ${input.reason}` : ""}`,
    });

    return updated;
  }

  async softDelete(
    userId: string,
    input: { wellId: string; reason?: string },
  ) {
    const [current] = await this.db
      .select({ status: well.status })
      .from(well)
      .where(eq(well.id, input.wellId))
      .limit(1);

    await this.db
      .update(well)
      .set({ status: "inactive", updatedAt: new Date() })
      .where(eq(well.id, input.wellId));

    await this.db.insert(wellStatusHistory).values({
      wellId: input.wellId,
      changedBy: userId,
      fromStatus: current?.status,
      toStatus: "inactive",
      reason: input.reason ?? "Well deactivated",
    });

    return { success: true };
  }
}
