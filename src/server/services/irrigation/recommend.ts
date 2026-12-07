/**
 * Irrigation Recommendation Orchestrator — Entry point for AI irrigation planning.
 *
 * Orchestration pipeline:
 * 1. Gather farm, zones, quota, soil readings, weather (in parallel)
 * 2. Build the desert-specific prompt
 * 3. Call AI with model cascade
 * 4. Parse + Zod-validate AI output (never trust raw AI)
 * 5. Hard quota enforcement (AI cannot override the database)
 * 6. Persist full traceability record
 *
 * @module server/services/irrigation/recommend
 */

import { logger } from "~/lib/logger";
import { callIrrigationAI } from "~/server/ai/openrouter-client";
import { db } from "~/server/db";
import { irrigationRecommendation } from "~/server/db/schema";
import { generateRuleBasedPlan, type FallbackResult } from "./fallback";
import { buildIrrigationPrompt, type PromptContext } from "./prompt-builder";
import { enforceQuotaOnPlan } from "./quotaEnforcer";
import { loadRecommendationPromptContext } from "./recommendContextLoader";
import { irrigationPlanSchema, type IrrigationPlan } from "./schemas";

export interface RecommendationResult {
  readonly success: true;
  readonly fallback: boolean;
  readonly recommendation: {
    readonly id: string;
    readonly plan: IrrigationPlan;
    readonly modelUsed: string | null;
    readonly fallback: boolean;
    readonly status: string;
    readonly createdAt: Date;
  };
}

function buildRuleBasedFallback(ctx: PromptContext): IrrigationPlan {
  const fallbackResult = generateRuleBasedPlan({
    farm: ctx.farm,
    zones: ctx.zones,
    quota: ctx.quota,
    soilReading: Object.fromEntries(
      Object.entries(ctx.soilReading).map(([wellId, reading]) => [
        wellId,
        reading ? { humidityPct: reading.humidityPct ?? 50 } : null,
      ]),
    ),
    weather: ctx.weather,
  });

  return fallbackResult.recommendation.plan;
}

/**
 * Request an AI-powered irrigation plan for a farm.
 */
export async function requestIrrigationPlan(
  farmId: string,
  userId: string,
): Promise<RecommendationResult | FallbackResult> {
  const ctx = await loadRecommendationPromptContext(farmId);
  const { systemPrompt, userMessage } = buildIrrigationPrompt(ctx);

  let isFallback = false;
  let rawResponse = "";
  let modelUsed = "";
  let plan = {} as IrrigationPlan;

  try {
    const result = await callIrrigationAI(systemPrompt, userMessage);
    rawResponse = result.text;
    modelUsed = result.modelUsed;
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "ALL_MODELS_EXHAUSTED") {
      logger.warn("ai.irrigation.all_models_exhausted — using fallback");
      plan = buildRuleBasedFallback(ctx);
      isFallback = true;
      rawResponse = "FALLBACK_GENERATED";
      modelUsed = "rule-based-engine";
    } else {
      throw err;
    }
  }

  if (!isFallback) {
    try {
      const cleaned = rawResponse.replace(/```json|```/g, "").trim();
      plan = irrigationPlanSchema.parse(JSON.parse(cleaned));
    } catch (parseErr) {
      logger.error(
        { error: parseErr },
        "ai.irrigation.parse_failed — using fallback",
      );
      plan = buildRuleBasedFallback(ctx);
      isFallback = true;
      rawResponse = "FALLBACK_PARSING_ERROR";
      modelUsed = "rule-based-engine";
    }
  }

  if (!isFallback) {
    plan = enforceQuotaOnPlan(plan, ctx.quota.remainingLitres);
  }

  const [recommendation] = await db
    .insert(irrigationRecommendation)
    .values({
      farmId,
      requestedBy: userId,
      systemPrompt,
      userMessage,
      rawResponse,
      plan: plan as unknown as Record<string, unknown>,
      totalLitres: plan.totalLitres,
      modelUsed,
      fallback: isFallback,
      status: "PENDING",
    })
    .returning();

  if (!recommendation) {
    throw new Error("Failed to persist irrigation recommendation");
  }

  logger.info(
    {
      recommendationId: recommendation.id,
      modelUsed,
      totalLitres: plan.totalLitres,
      quotaWarning: plan.quotaWarning,
    },
    "ai.irrigation.plan_generated",
  );

  return {
    success: true,
    fallback: isFallback,
    recommendation: {
      id: recommendation.id,
      plan,
      modelUsed,
      fallback: isFallback,
      status: recommendation.status,
      createdAt: recommendation.createdAt,
    },
  };
}
