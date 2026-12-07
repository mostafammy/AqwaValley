import { TRPCError } from "@trpc/server";

import {
  adminProcedure,
  createTRPCRouter,
  operatorProcedure,
  viewerProcedure,
} from "~/server/api/trpc";
import {
  buildWellDistrictFilter,
  requireDistrictAccess,
  requireWellAccess,
} from "~/server/lib/abac";
import {
  createWellInput,
  deleteWellInput,
  listWellsInput,
  updateValveStateInput,
  updateWellInput,
  wellIdInput,
  wellStatusHistoryInput,
} from "~/server/services/well/schemas";
import { WellRepository } from "~/server/services/well/WellRepository";
import { WellService } from "~/server/services/well/WellService";

export const wellsRouter = createTRPCRouter({
  create: operatorProcedure
    .input(createWellInput)
    .mutation(async ({ ctx, input }) => {
      await requireDistrictAccess(ctx, input.districtId);
      return new WellService(ctx.db).create(ctx.session.user.id, input);
    }),

  list: viewerProcedure
    .input(listWellsInput)
    .query(async ({ ctx, input }) => {
      const districtFilter = await buildWellDistrictFilter(
        ctx,
        input.districtId ? [input.districtId] : undefined,
      );

      return new WellRepository(ctx.db).list({
        districtFilter,
        status: input.status,
        page: input.page,
        pageSize: input.pageSize,
      });
    }),

  getById: viewerProcedure
    .input(wellIdInput)
    .query(async ({ ctx, input }) => {
      await requireWellAccess(ctx, input.wellId);

      const record = await new WellRepository(ctx.db).findByIdWithDetails(
        input.wellId,
      );
      if (!record) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Well not found" });
      }

      return record;
    }),

  update: operatorProcedure
    .input(updateWellInput)
    .mutation(async ({ ctx, input }) => {
      await requireWellAccess(ctx, input.wellId);
      return new WellService(ctx.db).update(ctx.session.user.id, input);
    }),

  updateValveState: operatorProcedure
    .input(updateValveStateInput)
    .mutation(async ({ ctx, input }) => {
      await requireWellAccess(ctx, input.wellId);
      return new WellService(ctx.db).updateValveState(
        ctx.session.user.id,
        input,
      );
    }),

  delete: adminProcedure
    .input(deleteWellInput)
    .mutation(async ({ ctx, input }) => {
      await requireWellAccess(ctx, input.wellId);
      return new WellService(ctx.db).softDelete(ctx.session.user.id, input);
    }),

  statusHistory: viewerProcedure
    .input(wellStatusHistoryInput)
    .query(async ({ ctx, input }) => {
      await requireWellAccess(ctx, input.wellId);
      return new WellRepository(ctx.db).listStatusHistory(
        input.wellId,
        input.page,
        input.pageSize,
      );
    }),
});
