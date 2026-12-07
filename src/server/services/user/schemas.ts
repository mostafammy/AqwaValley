import { z } from "zod";
import { roleTypeEnum } from "~/server/db/schema";

export const roleTypeValues = roleTypeEnum.enumValues;

export const nationalIdSchema = z
  .string()
  .min(10, "National ID must be at least 10 digits")
  .max(20, "National ID must be at most 20 digits")
  .regex(/^\d+$/, "National ID must contain only digits");

export const provisionInputSchema = z.object({
  nationalId: nationalIdSchema,
  email: z.string().email(),
  fullName: z.string().min(2).max(255),
  phone: z.string().optional(),
  roleType: z.enum(roleTypeValues),
  farmId: z.string().uuid().optional(),
  districtId: z.string().uuid().optional(),
});

export function extractClientIp(headers: Headers): string | undefined;
export function extractClientIp(headers: Headers, fallback: null): string | null;
export function extractClientIp(
  headers: Headers,
  fallback: string,
): string;
export function extractClientIp(
  headers: Headers,
  fallback?: string | null,
): string | null | undefined {
  return headers.get("x-forwarded-for") ?? fallback;
}

export { extractCount, toPagination } from "~/server/lib/pagination";
