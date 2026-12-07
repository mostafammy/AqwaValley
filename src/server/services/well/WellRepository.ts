import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";

import type { DBConnection } from "~/server/db";
import {
  alerts,
  latestSensorState,
  sensors,
  well,
  wellStatusHistory,
} from "~/server/db/schema";
import { extractCount, toPagination } from "~/server/lib/pagination";

export class WellRepository {
  constructor(private readonly db: DBConnection) {}

  async list(params: {
    districtFilter?: SQL;
    status?: (typeof well.$inferInsert)["status"];
    page: number;
    pageSize: number;
  }) {
    const conditions = [
      params.districtFilter,
      params.status ? eq(well.status, params.status) : undefined,
    ].filter(Boolean);

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const { limit, offset } = toPagination(params.page, params.pageSize);

    const [items, countResult] = await Promise.all([
      this.db
        .select({
          id: well.id,
          name: well.name,
          districtId: well.districtId,
          latitude: well.latitude,
          longitude: well.longitude,
          depthM: well.depthM,
          status: well.status,
          hasSensor: well.hasSensor,
          valveState: well.valveState,
          currentLevelPct: well.currentLevelPct,
          createdAt: well.createdAt,
          updatedAt: well.updatedAt,
        })
        .from(well)
        .where(whereClause)
        .orderBy(asc(well.name))
        .limit(limit)
        .offset(offset),
      this.db.select({ count: sql<number>`count(*)` }).from(well).where(whereClause),
    ]);

    return {
      items,
      total: extractCount(countResult),
      page: params.page,
      pageSize: params.pageSize,
    };
  }

  async findByIdWithDetails(wellId: string) {
    const [wellRecord] = await this.db
      .select()
      .from(well)
      .where(eq(well.id, wellId))
      .limit(1);

    if (!wellRecord) return null;

    const [sensorList, latestStates, recentAlerts] = await Promise.all([
      this.db
        .select()
        .from(sensors)
        .where(and(eq(sensors.wellId, wellId), eq(sensors.isActive, true))),
      this.db
        .select()
        .from(latestSensorState)
        .where(eq(latestSensorState.wellId, wellId)),
      this.db
        .select()
        .from(alerts)
        .where(eq(alerts.wellId, wellId))
        .orderBy(desc(alerts.createdAt))
        .limit(10),
    ]);

    return {
      ...wellRecord,
      sensors: sensorList,
      latestStates,
      recentAlerts,
    };
  }

  async listStatusHistory(wellId: string, page: number, pageSize: number) {
    const { limit, offset } = toPagination(page, pageSize);

    const [items, countResult] = await Promise.all([
      this.db
        .select()
        .from(wellStatusHistory)
        .where(eq(wellStatusHistory.wellId, wellId))
        .orderBy(desc(wellStatusHistory.changedAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)` })
        .from(wellStatusHistory)
        .where(eq(wellStatusHistory.wellId, wellId)),
    ]);

    return {
      items,
      total: extractCount(countResult),
      page,
      pageSize,
    };
  }
}
