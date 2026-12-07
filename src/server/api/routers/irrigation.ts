/**
 * Irrigation tRPC Router — API endpoints for AI irrigation planning.
 *
 * Thin facade delegating authorization, query orchestration, well flow control,
 * simulation lifecycle, and animation session persistence to domain services.
 *
 * @module server/api/routers/irrigation
 */

import { TRPCError } from "@trpc/server";

import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import {
  ensureUserCanAccessFarm,
  ensureUserCanAccessSimulationRun,
} from "~/server/services/irrigation/farmAccessGuard";
import {
  activatePlan,
  getFarmLiveInputs,
  getLatestPlan,
  listPlans,
} from "~/server/services/irrigation/planQueryService";
import { requestIrrigationPlan } from "~/server/services/irrigation/recommend";
import {
  activatePlanInput,
  activateRecommendationInput,
  cancelIrrigationInput,
  diffSimulationRunsInput,
  getFarmWellFlowControlsInput,
  getIrrigationStatusInput,
  getLatestPlanInput,
  getLiveInputsInput,
  getSessionInput,
  listPlansInput,
  listRecentIrrigationsInput,
  replaySimulationRunInput,
  requestPlanInput,
  saveSessionInput,
  setWellFlowControlInput,
} from "~/server/services/irrigation/routerSchemas";
import { evaluateAndPersistRunDiff } from "~/server/services/irrigation/runDiffService";
import { replaySimulationRun } from "~/server/services/irrigation/runReplayService";
import {
  getIrrigationSession,
  saveIrrigationSession,
} from "~/server/services/irrigation/sessionService";
import type { Result } from "~/server/services/irrigation/simulation";
import {
  cancelIrrigationActivation,
  getIrrigationEventStatus,
  listRecentIrrigationEvents,
  startIrrigationActivation,
} from "~/server/services/irrigation/triggerService";
import {
  getFarmWellFlowControls,
  setWellFlowControl,
} from "~/server/services/irrigation/wellFlowControlService";

function unwrapDomainResult<T>(result: Result<T>): T {
  if (!result.ok) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: result.error.message,
    });
  }
  return result.value;
}

export const irrigationRouter = createTRPCRouter({
  requestPlan: protectedProcedure
    .input(requestPlanInput)
    .mutation(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return requestIrrigationPlan(input.farmId, ctx.session.user.id);
    }),

  getLatestPlan: protectedProcedure
    .input(getLatestPlanInput)
    .query(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return getLatestPlan(ctx.db, input.farmId);
    }),

  activatePlan: protectedProcedure
    .input(activatePlanInput)
    .mutation(async ({ ctx, input }) => activatePlan(ctx, input.planId)),

  listPlans: protectedProcedure
    .input(listPlansInput)
    .query(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return listPlans(ctx.db, input.farmId, input.limit, input.offset);
    }),

  getLiveInputs: protectedProcedure
    .input(getLiveInputsInput)
    .query(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return getFarmLiveInputs(ctx.db, input.farmId);
    }),

  getFarmWellFlowControls: protectedProcedure
    .input(getFarmWellFlowControlsInput)
    .query(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return getFarmWellFlowControls(ctx.db, input.farmId);
    }),

  setWellFlowControl: protectedProcedure
    .input(setWellFlowControlInput)
    .mutation(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return setWellFlowControl(ctx.db, {
        ...input,
        changedBy: ctx.session.user.id,
      });
    }),

  activateRecommendation: protectedProcedure
    .input(activateRecommendationInput)
    .mutation(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);

      return startIrrigationActivation({
        farmId: input.farmId,
        recommendationId: input.recommendationId,
        requestedByUserId: ctx.session.user.id,
        wellIds: input.wellIds,
        durationMinutes: input.durationMinutes,
        planSource: input.planSource,
        modelMode: input.modelMode,
      });
    }),

  getIrrigationStatus: protectedProcedure
    .input(getIrrigationStatusInput)
    .query(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);

      const status = await getIrrigationEventStatus(
        input.farmId,
        input.irrigationEventId,
      );

      if (!status) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Irrigation event not found.",
        });
      }

      return status;
    }),

  cancelIrrigation: protectedProcedure
    .input(cancelIrrigationInput)
    .mutation(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);

      return cancelIrrigationActivation({
        farmId: input.farmId,
        irrigationEventId: input.irrigationEventId,
        cancelledByUserId: ctx.session.user.id,
      });
    }),

  listRecentIrrigations: protectedProcedure
    .input(listRecentIrrigationsInput)
    .query(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);

      return listRecentIrrigationEvents({
        farmId: input.farmId,
        limit: input.limit,
        offset: input.offset,
      });
    }),

  replaySimulationRun: protectedProcedure
    .input(replaySimulationRunInput)
    .mutation(async ({ ctx, input }) => {
      await ensureUserCanAccessSimulationRun(ctx, input.runId);
      return unwrapDomainResult(await replaySimulationRun(input.runId));
    }),

  diffSimulationRuns: protectedProcedure
    .input(diffSimulationRunsInput)
    .mutation(async ({ ctx, input }) => {
      const baseFarmId = await ensureUserCanAccessSimulationRun(
        ctx,
        input.baseRunId,
      );
      const candidateFarmId = await ensureUserCanAccessSimulationRun(
        ctx,
        input.candidateRunId,
      );

      if (baseFarmId !== candidateFarmId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Simulation runs must belong to the same farm.",
        });
      }

      return unwrapDomainResult(
        await evaluateAndPersistRunDiff({
          baseRunId: input.baseRunId,
          candidateRunId: input.candidateRunId,
        }),
      );
    }),

  saveSession: protectedProcedure
    .input(saveSessionInput)
    .mutation(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return saveIrrigationSession(ctx.db, input);
    }),

  getSession: protectedProcedure
    .input(getSessionInput)
    .query(async ({ ctx, input }) => {
      await ensureUserCanAccessFarm(ctx, input.farmId);
      return getIrrigationSession(ctx.db, input.farmId, input.planId);
    }),
});
