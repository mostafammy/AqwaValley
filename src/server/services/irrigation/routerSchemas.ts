import { z } from "zod";

export const farmIdInput = z.object({
  farmId: z.string().uuid(),
});

const paginatedFarmInput = farmIdInput.extend({
  limit: z.number().int().min(1).max(50).default(10),
  offset: z.number().int().min(0).default(0),
});

const farmEventInput = farmIdInput.extend({
  irrigationEventId: z.string().uuid(),
});

export const requestPlanInput = farmIdInput;
export const getLatestPlanInput = farmIdInput;
export const getLiveInputsInput = farmIdInput;
export const getFarmWellFlowControlsInput = farmIdInput;

export const activatePlanInput = z.object({
  planId: z.string().uuid(),
});

export const listPlansInput = paginatedFarmInput;
export const listRecentIrrigationsInput = paginatedFarmInput;

export const activateRecommendationInput = farmIdInput.extend({
  recommendationId: z.string().uuid(),
  wellIds: z.array(z.string().uuid()).min(1),
  durationMinutes: z
    .number()
    .int()
    .min(1)
    .max(24 * 60),
  planSource: z.string().min(1).max(64).optional(),
  modelMode: z.enum(["production", "demo"]).optional(),
});

export const getIrrigationStatusInput = farmEventInput;
export const cancelIrrigationInput = farmEventInput;

export const replaySimulationRunInput = z.object({
  runId: z.string().uuid(),
});

export const diffSimulationRunsInput = z.object({
  baseRunId: z.string().uuid(),
  candidateRunId: z.string().uuid(),
});

export const saveSessionInput = farmIdInput.extend({
  planId: z.string().uuid().nullable(),
  frameCount: z.number().int().min(0),
  litersPumped: z.number().nonnegative(),
  done: z.boolean(),
  running: z.boolean(),
});

export const getSessionInput = farmIdInput.extend({
  planId: z.string().uuid().nullable(),
});

export const setWellFlowControlInput = farmIdInput.extend({
  wellId: z.string().uuid(),
  targetFlowM3Hr: z.number().min(0),
  note: z.string().trim().max(500).optional(),
});
