import { type NextRequest, NextResponse } from "next/server";

import { env } from "~/env";
import { extractApiKey, validateApiKey } from "~/lib/apiKeyAuth";
import { logger } from "~/lib/logger";
import { FixedWindowRateLimiter } from "~/server/lib/in-memory-rate-limiter";
import { ingestReadings } from "~/server/services/ingestService";
import { parseIngestPayload } from "./ingestPayloadSchema";

const RATE_LIMIT_WINDOW_MS = 60_000;

export function createSensorIngestHandler(
  rateLimiter: FixedWindowRateLimiter = new FixedWindowRateLimiter(),
) {
  return async function POST(request: NextRequest) {
    const rawKey = extractApiKey(request.headers);
    if (!rawKey) {
      return NextResponse.json(
        {
          error:
            "Missing API key. Use X-API-Key header or Authorization: Bearer <key>",
        },
        { status: 401 },
      );
    }

    const apiKeyCtx = await validateApiKey(rawKey);
    if (!apiKeyCtx) {
      logger.warn({ path: "/api/sensors/ingest" }, "auth.invalid_api_key");
      return NextResponse.json(
        { error: "Invalid or expired API key" },
        { status: 401 },
      );
    }

    const allowed = rateLimiter.check(
      apiKeyCtx.id,
      env.INGEST_RATE_LIMIT_PER_MINUTE,
      RATE_LIMIT_WINDOW_MS,
    );
    if (!allowed) {
      logger.warn({ apiKeyId: apiKeyCtx.id }, "ratelimit.exceeded");
      return NextResponse.json(
        { error: "Rate limit exceeded. Try again later." },
        { status: 429 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = parseIngestPayload(body);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.details },
        { status: 422 },
      );
    }

    const result = await ingestReadings(apiKeyCtx, parsed.readings);
    const status = result.accepted > 0 ? 200 : 422;
    return NextResponse.json(result, { status });
  };
}
