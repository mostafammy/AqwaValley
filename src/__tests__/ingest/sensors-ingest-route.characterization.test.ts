import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { extractApiKeyMock, validateApiKeyMock, ingestReadingsMock } =
  vi.hoisted(() => ({
    extractApiKeyMock: vi.fn(),
    validateApiKeyMock: vi.fn(),
    ingestReadingsMock: vi.fn(),
  }));

vi.mock("~/env", () => ({
  env: {
    INGEST_RATE_LIMIT_PER_MINUTE: 2,
    NODE_ENV: "test",
  },
}));

vi.mock("~/lib/apiKeyAuth", () => ({
  extractApiKey: extractApiKeyMock,
  validateApiKey: validateApiKeyMock,
}));

vi.mock("~/server/services/ingestService", () => ({
  ingestReadings: ingestReadingsMock,
}));

import { POST } from "~/app/api/sensors/ingest/route";

const SENSOR_ID = "11111111-1111-4111-8111-111111111111";

function makeRequest(body: string, headers?: Record<string, string>) {
  return new NextRequest("http://localhost/api/sensors/ingest", {
    method: "POST",
    body,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("POST /api/sensors/ingest characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when API key is missing or invalid", async () => {
    extractApiKeyMock.mockReturnValue(null);
    const missingRes = await POST(makeRequest("{}"));
    expect(missingRes.status).toBe(401);

    extractApiKeyMock.mockReturnValue("bad-key");
    validateApiKeyMock.mockResolvedValue(null);
    const invalidRes = await POST(makeRequest("{}"));
    expect(invalidRes.status).toBe(401);
  });

  it("returns 400 on invalid JSON and 422 on invalid reading payload", async () => {
    extractApiKeyMock.mockReturnValue("valid-key");
    validateApiKeyMock.mockResolvedValue({ id: "key-schema-test" });

    const badJsonRes = await POST(makeRequest("not json"));
    expect(badJsonRes.status).toBe(400);

    const badPayloadRes = await POST(makeRequest(JSON.stringify({ value: 10 })));
    expect(badPayloadRes.status).toBe(422);
  });

  it("ingests single and batch readings and returns 200 when accepted > 0 or 422 when accepted === 0", async () => {
    extractApiKeyMock.mockReturnValue("valid-key");
    validateApiKeyMock.mockResolvedValue({ id: "key-ingest-test" });
    ingestReadingsMock.mockResolvedValue({ accepted: 1, rejected: 0 });

    const singleRes = await POST(
      makeRequest(
        JSON.stringify({
          sensorId: SENSOR_ID,
          value: 42.5,
          timestamp: "2026-01-01T00:00:00.000Z",
        }),
      ),
    );
    expect(singleRes.status).toBe(200);

    ingestReadingsMock.mockResolvedValue({ accepted: 0, rejected: 1 });
    const batchRes = await POST(
      makeRequest(
        JSON.stringify({
          readings: [
            {
              sensorId: SENSOR_ID,
              value: 43,
              timestamp: "2026-01-01T00:01:00.000Z",
            },
          ],
        }),
      ),
    );
    expect(batchRes.status).toBe(422);
  });

  it("returns 429 when rate limit is exceeded for an API key", async () => {
    extractApiKeyMock.mockReturnValue("valid-key");
    validateApiKeyMock.mockResolvedValue({ id: "key-rate-limit" });
    ingestReadingsMock.mockResolvedValue({ accepted: 1, rejected: 0 });

    const payload = JSON.stringify({
      sensorId: SENSOR_ID,
      value: 10,
      timestamp: "2026-01-01T00:00:00.000Z",
    });

    expect((await POST(makeRequest(payload))).status).toBe(200);
    expect((await POST(makeRequest(payload))).status).toBe(200);
    expect((await POST(makeRequest(payload))).status).toBe(429);
  });
});
