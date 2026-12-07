import { z } from "zod";

export const wellStatusValues = [
  "active",
  "inactive",
  "maintenance",
  "offline",
  "restricted",
] as const;

export const valveStateValues = [
  "open",
  "closed",
  "partially_open",
  "auto",
] as const;

export const createWellInput = z.object({
  name: z.string().min(1).max(255),
  districtId: z.string().uuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  depthM: z.number().positive().optional(),
  status: z.enum(wellStatusValues).default("active"),
});

export const listWellsInput = z.object({
  districtId: z.string().uuid().optional(),
  status: z.enum(wellStatusValues).optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export const wellIdInput = z.object({
  wellId: z.string().uuid(),
});

export const updateWellInput = z.object({
  wellId: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  depthM: z.number().positive().nullable().optional(),
  status: z.enum(wellStatusValues).optional(),
  baselineFlowRateM3Hr: z.number().positive().nullable().optional(),
  maxFlowRateM3Hr: z.number().positive().nullable().optional(),
});

export const updateValveStateInput = z.object({
  wellId: z.string().uuid(),
  valveState: z.enum(valveStateValues),
  reason: z.string().max(500).optional(),
});

export const deleteWellInput = z.object({
  wellId: z.string().uuid(),
  reason: z.string().optional(),
});

export const wellStatusHistoryInput = z.object({
  wellId: z.string().uuid(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(20),
});
