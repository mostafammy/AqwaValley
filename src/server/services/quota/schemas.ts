import { z } from "zod";

export const periodTypeValues = ["daily", "monthly"] as const;
export const quotaScopeTypeValues = ["farm", "district"] as const;
export const quotaStateValues = [
  "ok",
  "warning",
  "critical",
  "exceeded",
  "needs_review",
] as const;
export const quotaOverrideStatusValues = ["active", "revoked", "expired"] as const;
export const quotaBreachStatusValues = ["open", "resolved"] as const;

export const farmStatusInput = z.object({
  farmId: z.string().uuid(),
  periodType: z.enum(periodTypeValues).default("monthly"),
  anchor: z.date().optional(),
  baselineWindow: z.number().int().min(1).max(24).optional(),
});

export const districtStatusInput = z.object({
  districtId: z.string().uuid(),
  periodType: z.enum(periodTypeValues).default("monthly"),
  anchor: z.date().optional(),
  baselineWindow: z.number().int().min(1).max(24).optional(),
});

export const farmTrendInput = z.object({
  farmId: z.string().uuid(),
  periodType: z.enum(periodTypeValues).default("monthly"),
  from: z.date(),
  to: z.date(),
});

export const districtTrendInput = z.object({
  districtId: z.string().uuid(),
  periodType: z.enum(periodTypeValues).default("monthly"),
  from: z.date(),
  to: z.date(),
});

const paginationFields = {
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
};

export const listBreachesInput = z.object({
  scopeType: z.enum(quotaScopeTypeValues).optional(),
  farmId: z.string().uuid().optional(),
  districtId: z.string().uuid().optional(),
  status: z.enum(quotaBreachStatusValues).optional(),
  ...paginationFields,
});

export const listQuotaAlertsInput = z.object({
  districtId: z.string().uuid().optional(),
  scopeType: z.enum(quotaScopeTypeValues).optional(),
  ...paginationFields,
});

export const listOverridesInput = z.object({
  scopeType: z.enum(quotaScopeTypeValues).optional(),
  farmId: z.string().uuid().optional(),
  districtId: z.string().uuid().optional(),
  status: z.enum(quotaOverrideStatusValues).optional(),
  ...paginationFields,
});

export const setFarmQuotaInput = z.object({
  farmId: z.string().uuid(),
  monthlyQuotaM3: z.number().positive().optional(),
  annualQuotaM3: z.number().positive().optional(),
  reason: z.string().min(3).max(500),
});

export const setDistrictQuotaInput = z.object({
  districtId: z.string().uuid(),
  safeYieldM3Yr: z.number().positive(),
  warningThresholdPct: z.number().min(1).max(100).optional(),
  criticalThresholdPct: z.number().min(1).max(120).optional(),
  reason: z.string().min(3).max(500),
});

export const createOverrideInput = z
  .object({
    scopeType: z.enum(quotaScopeTypeValues),
    farmId: z.string().uuid().optional(),
    districtId: z.string().uuid().optional(),
    stateOverride: z.enum(quotaStateValues),
    reason: z.string().min(3).max(500),
    startAt: z.date(),
    endAt: z.date(),
  })
  .refine((input) => input.endAt > input.startAt, {
    message: "endAt must be after startAt",
    path: ["endAt"],
  })
  .refine(
    (input) =>
      input.scopeType === "farm"
        ? Boolean(input.farmId)
        : Boolean(input.districtId),
    {
      message: "Scope id is required for the selected scopeType",
      path: ["scopeType"],
    },
  );

export const revokeOverrideInput = z.object({
  overrideId: z.string().uuid(),
  revokedReason: z.string().min(3).max(500),
});
