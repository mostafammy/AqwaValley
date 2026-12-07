import { and, desc, eq, gt, isNull, lte, or } from "drizzle-orm";

import type { DrizzleDB } from "~/server/db";
import {
  aquiferExternalReferenceObservation,
  aquiferLinearRegressionModel,
  aquiferModelReferenceObservationLink,
} from "~/server/db/schema";
import type { ForecastRepositoryDb } from "~/server/services/forecast/repositories/ForecastArtifactRepository";
import type {
  ModelVersionRepository,
  PersistedModelVersion,
} from "~/server/services/forecast/repositories/ModelVersionRepository";
import type { ExternalReferenceObservation } from "~/server/services/forecast/types";
import { fromNullableNumeric, toNullableDecimal } from "./mappers";

export class DrizzleModelVersionRepository implements ModelVersionRepository {
  public constructor(private readonly db: DrizzleDB) {}

  public async findEligibleModel(args: {
    scopeType: PersistedModelVersion["scopeType"];
    scopeId: string;
    targetType: PersistedModelVersion["targetType"];
    at: Date;
  }): Promise<PersistedModelVersion | null> {
    const rows = await this.db
      .select({
        id: aquiferLinearRegressionModel.id,
        scopeType: aquiferLinearRegressionModel.scopeType,
        scopeId: aquiferLinearRegressionModel.scopeId,
        targetType: aquiferLinearRegressionModel.targetType,
        slope: aquiferLinearRegressionModel.slope,
        intercept: aquiferLinearRegressionModel.intercept,
        sampleCount: aquiferLinearRegressionModel.sampleCount,
        trainingWindowStart: aquiferLinearRegressionModel.trainingWindowStart,
        approvalState: aquiferLinearRegressionModel.approvalState,
        approvalExpiresAt: aquiferLinearRegressionModel.approvalExpiresAt,
        rSquared: aquiferLinearRegressionModel.rSquared,
        dataCompletenessPct: aquiferLinearRegressionModel.dataCompletenessPct,
        outlierRatioPct: aquiferLinearRegressionModel.outlierRatioPct,
        trainingWindowEnd: aquiferLinearRegressionModel.trainingWindowEnd,
      })
      .from(aquiferLinearRegressionModel)
      .where(
        and(
          eq(aquiferLinearRegressionModel.scopeType, args.scopeType),
          eq(aquiferLinearRegressionModel.scopeId, args.scopeId),
          eq(aquiferLinearRegressionModel.targetType, args.targetType),
          eq(aquiferLinearRegressionModel.approvalState, "approved"),
          lte(aquiferLinearRegressionModel.createdAt, args.at),
          lte(aquiferLinearRegressionModel.trainingWindowEnd, args.at),
          or(
            isNull(aquiferLinearRegressionModel.approvalExpiresAt),
            gt(aquiferLinearRegressionModel.approvalExpiresAt, args.at),
          ),
        ),
      )
      .orderBy(desc(aquiferLinearRegressionModel.trainingWindowEnd))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    return {
      id: row.id,
      scopeType: row.scopeType,
      scopeId: row.scopeId,
      targetType: row.targetType,
      slope: Number(row.slope),
      intercept: Number(row.intercept),
      sampleCount: row.sampleCount,
      trainingWindowStart: row.trainingWindowStart,
      approvalState: row.approvalState,
      approvalExpiresAt: row.approvalExpiresAt,
      rSquared: fromNullableNumeric(row.rSquared),
      dataCompletenessPct: fromNullableNumeric(row.dataCompletenessPct),
      outlierRatioPct: fromNullableNumeric(row.outlierRatioPct),
      trainingWindowEnd: row.trainingWindowEnd,
    };
  }

  public async saveVersion(
    version: PersistedModelVersion,
    executor?: ForecastRepositoryDb,
  ): Promise<void> {
    const conn = executor ?? this.db;

    await conn.insert(aquiferLinearRegressionModel).values({
      id: version.id,
      scopeType: version.scopeType,
      scopeId: version.scopeId,
      targetType: version.targetType,
      slope: version.slope.toString(),
      intercept: version.intercept.toString(),
      rSquared: toNullableDecimal(version.rSquared),
      sampleCount: version.sampleCount,
      trainingWindowStart: version.trainingWindowStart,
      trainingWindowEnd: version.trainingWindowEnd,
      dataCompletenessPct: toNullableDecimal(version.dataCompletenessPct),
      outlierRatioPct: toNullableDecimal(version.outlierRatioPct),
      approvalState: version.approvalState,
      approvalExpiresAt: version.approvalExpiresAt,
    });
  }

  public async saveLineage(
    args: {
      modelVersionId: string;
      usageType: "train" | "validate" | "calibrate";
      observations: ExternalReferenceObservation[];
    },
    executor?: ForecastRepositoryDb,
  ): Promise<void> {
    if (args.observations.length === 0) return;

    const persistLineage = async (conn: ForecastRepositoryDb): Promise<void> => {
      const inserted = await conn
        .insert(aquiferExternalReferenceObservation)
        .values(
          args.observations.map((observation) => ({
            sourceSystem: observation.sourceSystem,
            stationId: observation.stationId,
            districtId: observation.districtId,
            wellId: observation.wellId,
            observedAt: observation.observedAt,
            metricType: observation.metricType,
            value: observation.value.toString(),
            unit: observation.unit,
            mappingConfidence: toNullableDecimal(observation.mappingConfidence),
            sourceSnapshotId: observation.sourceSnapshotId,
          })),
        )
        .returning({ id: aquiferExternalReferenceObservation.id });

      if (inserted.length === 0) return;

      await conn.insert(aquiferModelReferenceObservationLink).values(
        inserted.map((row) => ({
          modelVersionId: args.modelVersionId,
          observationId: row.id,
          usageType: args.usageType,
        })),
      );
    };

    if (executor) {
      await persistLineage(executor);
      return;
    }

    await this.db.transaction(async (tx) => {
      await persistLineage(tx);
    });
  }
}
