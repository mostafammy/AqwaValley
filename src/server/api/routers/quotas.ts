import { env } from "~/env";
import {
  createTRPCRouter,
  operatorProcedure,
  viewerProcedure,
} from "~/server/api/trpc";
import {
  getAccessibleDistrictIds,
  requireDistrictAccess,
  requireFarmAccess,
} from "~/server/lib/abac";
import {
  createOverrideAdmin,
  revokeOverrideAdmin,
  setDistrictQuotaAdmin,
  setFarmQuotaAdmin,
} from "~/server/services/quota/quotaAdminService";
import {
  queryBreaches,
  queryDistrictTrend,
  queryFarmTrend,
  queryOverrides,
  queryQuotaAlerts,
} from "~/server/services/quota/quotaQueryRepository";
import {
  createOverrideInput,
  districtStatusInput,
  districtTrendInput,
  farmStatusInput,
  farmTrendInput,
  listBreachesInput,
  listOverridesInput,
  listQuotaAlertsInput,
  revokeOverrideInput,
  setDistrictQuotaInput,
  setFarmQuotaInput,
} from "~/server/services/quota/schemas";
import {
  computeDistrictQuotaDecision,
  computeFarmQuotaDecision,
} from "~/server/services/quotaDecisionService";

const defaultBaselineWindow = Number(env.QUOTA_BASELINE_MONTH_WINDOW ?? 3);

export const quotasRouter = createTRPCRouter({
  farmStatus: viewerProcedure
    .input(farmStatusInput)
    .query(async ({ ctx, input }) => {
      await requireFarmAccess(ctx, input.farmId);

      return computeFarmQuotaDecision({
        db: ctx.db,
        farmId: input.farmId,
        periodType: input.periodType,
        anchor: input.anchor,
        baselineWindow: input.baselineWindow ?? defaultBaselineWindow,
      });
    }),

  districtStatus: viewerProcedure
    .input(districtStatusInput)
    .query(async ({ ctx, input }) => {
      await requireDistrictAccess(ctx, input.districtId);

      return computeDistrictQuotaDecision({
        db: ctx.db,
        districtId: input.districtId,
        periodType: input.periodType,
        anchor: input.anchor,
        baselineWindow: input.baselineWindow ?? defaultBaselineWindow,
      });
    }),

  farmTrend: viewerProcedure
    .input(farmTrendInput)
    .query(async ({ ctx, input }) => {
      await requireFarmAccess(ctx, input.farmId);
      return queryFarmTrend(ctx.db, input);
    }),

  districtTrend: viewerProcedure
    .input(districtTrendInput)
    .query(async ({ ctx, input }) => {
      await requireDistrictAccess(ctx, input.districtId);
      return queryDistrictTrend(ctx.db, input);
    }),

  listBreaches: viewerProcedure
    .input(listBreachesInput)
    .query(async ({ ctx, input }) => {
      if (input.farmId) await requireFarmAccess(ctx, input.farmId);
      if (input.districtId) await requireDistrictAccess(ctx, input.districtId);

      const accessibleDistricts = await getAccessibleDistrictIds(ctx);
      return queryBreaches(ctx.db, accessibleDistricts, input);
    }),

  listQuotaAlerts: viewerProcedure
    .input(listQuotaAlertsInput)
    .query(async ({ ctx, input }) => {
      if (input.districtId) {
        await requireDistrictAccess(ctx, input.districtId);
      }

      const accessibleDistricts = await getAccessibleDistrictIds(ctx);
      return queryQuotaAlerts(ctx.db, accessibleDistricts, input);
    }),

  listOverrides: viewerProcedure
    .input(listOverridesInput)
    .query(async ({ ctx, input }) => {
      if (input.farmId) await requireFarmAccess(ctx, input.farmId);
      if (input.districtId) await requireDistrictAccess(ctx, input.districtId);

      const accessibleDistricts = await getAccessibleDistrictIds(ctx);
      return queryOverrides(ctx.db, accessibleDistricts, input);
    }),

  setFarmQuota: operatorProcedure
    .input(setFarmQuotaInput)
    .mutation(async ({ ctx, input }) => {
      await requireFarmAccess(ctx, input.farmId);
      return setFarmQuotaAdmin(ctx.db, input);
    }),

  setDistrictQuota: operatorProcedure
    .input(setDistrictQuotaInput)
    .mutation(async ({ ctx, input }) => {
      await requireDistrictAccess(ctx, input.districtId);
      return setDistrictQuotaAdmin(ctx.db, input);
    }),

  createOverride: operatorProcedure
    .input(createOverrideInput)
    .mutation(async ({ ctx, input }) => createOverrideAdmin(ctx, input)),

  revokeOverride: operatorProcedure
    .input(revokeOverrideInput)
    .mutation(async ({ ctx, input }) => revokeOverrideAdmin(ctx, input)),
});
