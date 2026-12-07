import { eq, sql } from "drizzle-orm";

import { db, type DBConnection } from "~/server/db";
import { irrigationSimulationRun } from "~/server/db/schema";

export interface ReplayRunRecord {
  id: string;
  inputEnvelopeJson: unknown;
  providerSnapshotJson: unknown;
  trajectoryHash: string | null;
}

export async function loadReplayRunRecord(
  runId: string,
  executor: DBConnection = db,
): Promise<ReplayRunRecord | null> {
  const [row] = await executor
    .select({
      id: irrigationSimulationRun.id,
      inputEnvelopeJson: irrigationSimulationRun.inputEnvelopeJson,
      providerSnapshotJson: irrigationSimulationRun.providerSnapshotJson,
      trajectoryHash: irrigationSimulationRun.trajectoryHash,
    })
    .from(irrigationSimulationRun)
    .where(eq(irrigationSimulationRun.id, runId))
    .limit(1);

  return row ?? null;
}

export async function persistReplayResult(
  params: {
    runId: string;
    status: "MATCH" | "NONDETERMINISTIC" | "ERROR";
    outputHash: string | null;
    errorMessage: string | null;
  },
  executor: DBConnection = db,
): Promise<void> {
  await executor
    .update(irrigationSimulationRun)
    .set({
      replayLastStatus: params.status,
      replayLastOutputHash: params.outputHash,
      replayLastError: params.errorMessage,
      replayLastCheckedAt: sql`now()`,
    })
    .where(eq(irrigationSimulationRun.id, params.runId));
}
