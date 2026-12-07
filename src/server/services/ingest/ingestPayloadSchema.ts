import { z } from "zod";

export const singleReadingSchema = z.object({
  sensorId: z.string().uuid(),
  value: z.number().finite(),
  timestamp: z
    .string()
    .datetime({ offset: true })
    .transform((s) => new Date(s))
    .or(z.date()),
});

export const batchBodySchema = z.object({
  readings: z.array(singleReadingSchema).min(1).max(500),
});

export type IngestReading = z.infer<typeof singleReadingSchema>;

export function parseIngestPayload(body: unknown):
  | { ok: true; readings: IngestReading[] }
  | { ok: false; details: ReturnType<z.ZodError["flatten"]> } {
  const isBatch =
    typeof body === "object" && body !== null && "readings" in body;

  if (isBatch) {
    const parsed = batchBodySchema.safeParse(body);
    return parsed.success
      ? { ok: true, readings: parsed.data.readings }
      : { ok: false, details: parsed.error.flatten() };
  }

  const parsed = singleReadingSchema.safeParse(body);
  return parsed.success
    ? { ok: true, readings: [parsed.data] }
    : { ok: false, details: parsed.error.flatten() };
}
