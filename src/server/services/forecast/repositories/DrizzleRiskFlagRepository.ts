import { eq } from "drizzle-orm";

import type { DrizzleDB } from "~/server/db";
import { aquiferRiskFlag } from "~/server/db/schema";
import type { ForecastRepositoryDb } from "~/server/services/forecast/repositories/ForecastArtifactRepository";
import type {
  PersistedRiskFlag,
  RiskFlagRepository,
} from "~/server/services/forecast/repositories/RiskFlagRepository";
import {
  fromNullableNumeric,
  parseConfidenceInterval,
  parseReasonCodes,
  parseRiskFlagType,
  serializeConfidenceInterval,
  toNullableDecimal,
} from "./mappers";

export class DrizzleRiskFlagRepository implements RiskFlagRepository {
  public constructor(private readonly db: DrizzleDB) {}

  public async publish(
    flags: PersistedRiskFlag[],
    executor?: ForecastRepositoryDb,
  ): Promise<void> {
    if (flags.length === 0) return;
    const conn = executor ?? this.db;

    await conn.insert(aquiferRiskFlag).values(
      flags.map((flag) => ({
        scopeType: flag.scopeType,
        scopeId: flag.scopeId,
        targetType: flag.targetType,
        flagType: flag.flagType,
        riskLevel: flag.riskLevel,
        pointForecast: toNullableDecimal(flag.pointForecast),
        interval80: serializeConfidenceInterval(flag.interval80),
        interval95: serializeConfidenceInterval(flag.interval95),
        reasonCodes: flag.reasonCodes,
        computedAt: flag.computedAt,
        modelVersionId: flag.modelVersionId,
        runId: flag.runId,
        plausibilityPolicyVersion: flag.plausibilityPolicyVersion,
      })),
    );
  }

  public async listByRun(runId: string): Promise<PersistedRiskFlag[]> {
    const rows = await this.db
      .select({
        scopeType: aquiferRiskFlag.scopeType,
        scopeId: aquiferRiskFlag.scopeId,
        targetType: aquiferRiskFlag.targetType,
        flagType: aquiferRiskFlag.flagType,
        riskLevel: aquiferRiskFlag.riskLevel,
        pointForecast: aquiferRiskFlag.pointForecast,
        interval80: aquiferRiskFlag.interval80,
        interval95: aquiferRiskFlag.interval95,
        reasonCodes: aquiferRiskFlag.reasonCodes,
        computedAt: aquiferRiskFlag.computedAt,
        modelVersionId: aquiferRiskFlag.modelVersionId,
        runId: aquiferRiskFlag.runId,
        plausibilityPolicyVersion: aquiferRiskFlag.plausibilityPolicyVersion,
      })
      .from(aquiferRiskFlag)
      .where(eq(aquiferRiskFlag.runId, runId));

    return rows.map((row) => ({
      scopeType: row.scopeType,
      scopeId: row.scopeId,
      targetType: row.targetType,
      flagType: parseRiskFlagType(row.flagType),
      riskLevel: row.riskLevel,
      pointForecast: fromNullableNumeric(row.pointForecast),
      interval80: parseConfidenceInterval(row.interval80),
      interval95: parseConfidenceInterval(row.interval95),
      reasonCodes: parseReasonCodes(row.reasonCodes),
      computedAt: row.computedAt,
      modelVersionId: row.modelVersionId,
      runId: row.runId,
      plausibilityPolicyVersion: row.plausibilityPolicyVersion,
    }));
  }
}
