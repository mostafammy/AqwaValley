import { eq } from "drizzle-orm";

import type { DrizzleDB } from "~/server/db";
import { aquiferForecastRun } from "~/server/db/schema";
import type {
  ForecastArtifactRepository,
  ForecastRunClaimResult,
  PersistedForecastRun,
} from "~/server/services/forecast/repositories/ForecastArtifactRepository";
import type { ForecastRunDraft } from "~/server/services/forecast/types";
import { FORECAST_RUN_COLUMNS } from "./mappers";

export class DrizzleForecastArtifactRepository
  implements ForecastArtifactRepository
{
  public constructor(private readonly db: DrizzleDB) {}

  private async tryInsertRun(
    draft: ForecastRunDraft,
  ): Promise<PersistedForecastRun | undefined> {
    const inserted = await this.db
      .insert(aquiferForecastRun)
      .values({
        runKey: draft.runKey,
        triggerType: draft.triggerType,
        scopeType: draft.scopeType,
        scopeIds: draft.scopeIds,
        status: "running",
        startedAt: draft.triggeredAt,
      })
      .onConflictDoNothing({ target: aquiferForecastRun.runKey })
      .returning(FORECAST_RUN_COLUMNS);

    return inserted[0];
  }

  public async createOrClaimRun(
    draft: ForecastRunDraft,
  ): Promise<ForecastRunClaimResult> {
    const insertedRow = await this.tryInsertRun(draft);
    if (insertedRow) {
      return { state: "claimed", run: insertedRow };
    }

    const existing = await this.findRun(draft.runKey);
    if (!existing) {
      throw new Error("Failed to claim or fetch forecast run");
    }

    if (existing.status === "completed") {
      return { state: "completed", run: existing };
    }

    return { state: "already_claimed", run: existing };
  }

  public async createRun(
    draft: ForecastRunDraft,
  ): Promise<PersistedForecastRun> {
    const row =
      (await this.tryInsertRun(draft)) ?? (await this.findRun(draft.runKey));
    if (!row) {
      throw new Error("Failed to create or fetch forecast run");
    }

    return row;
  }

  public async markRunCompleted(args: {
    runKey: string;
    durationMs: number;
  }): Promise<void> {
    await this.db
      .update(aquiferForecastRun)
      .set({
        status: "completed",
        durationMs: args.durationMs,
        completedAt: new Date(),
      })
      .where(eq(aquiferForecastRun.runKey, args.runKey));
  }

  public async markRunFailed(args: {
    runKey: string;
    errorSummary: string;
  }): Promise<void> {
    await this.db
      .update(aquiferForecastRun)
      .set({
        status: "failed",
        completedAt: new Date(),
        errorSummary: args.errorSummary,
      })
      .where(eq(aquiferForecastRun.runKey, args.runKey));
  }

  public async findRun(runKey: string): Promise<PersistedForecastRun | null> {
    const rows = await this.db
      .select(FORECAST_RUN_COLUMNS)
      .from(aquiferForecastRun)
      .where(eq(aquiferForecastRun.runKey, runKey))
      .limit(1);

    return rows[0] ?? null;
  }
}
