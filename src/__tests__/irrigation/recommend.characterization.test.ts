import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dbHolder,
  callIrrigationAIMock,
  getWeatherForecastMock,
  fetchSoilReadingsMock,
  fetchQuotaContextMock,
} = vi.hoisted(() => ({
  dbHolder: { db: undefined as unknown },
  callIrrigationAIMock: vi.fn(),
  getWeatherForecastMock: vi.fn(),
  fetchSoilReadingsMock: vi.fn(),
  fetchQuotaContextMock: vi.fn(),
}));

vi.mock("~/server/db", () => ({
  get db() {
    return dbHolder.db;
  },
}));

vi.mock("~/server/ai/openrouter-client", () => ({
  callIrrigationAI: callIrrigationAIMock,
}));

vi.mock("~/server/services/irrigation/weather", () => ({
  getWeatherForecast: getWeatherForecastMock,
}));

vi.mock("~/server/services/irrigation/recommend_helpers", () => ({
  fetchSoilReadings: fetchSoilReadingsMock,
  fetchQuotaContext: fetchQuotaContextMock,
}));

import { requestIrrigationPlan } from "~/server/services/irrigation/recommend";

type Row = Record<string, unknown>;

function makeSelectChain(rows: Row[]) {
  return {
    from: () => ({
      innerJoin: () => ({
        where: () => ({
          limit: async () => rows,
        }),
      }),
      where: () => {
        const result = Promise.resolve(rows);
        return Object.assign(result, {
          limit: async () => rows,
        });
      },
    }),
  };
}

function setupRecommendDb(selectQueue: Row[][]) {
  const queue = [...selectQueue];
  const insertedValues: Row[] = [];

  dbHolder.db = {
    select: vi.fn(() => makeSelectChain(queue.shift() ?? [])),
    insert: vi.fn(() => ({
      values: (values: Row) => {
        insertedValues.push(values);
        return {
          returning: async () => [
            {
              id: "rec-1",
              status: "PENDING",
              createdAt: new Date("2026-01-01T00:00:00.000Z"),
            },
          ],
        };
      },
    })),
  };

  return { insertedValues };
}

const baseFarm = {
  id: "farm-1",
  name: "Oasis Farm",
  districtId: "dist-1",
  totalAreaAcres: "10",
  monthlyQuotaM3: "100",
};

const baseCrops = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    farmId: "farm-1",
    cropType: "wheat",
    growthStage: "vegetative",
    targetSoilMoisturePct: "50",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    farmId: "farm-1",
    cropType: "date_palm",
    growthStage: "fruiting",
    targetSoilMoisturePct: "45",
  },
];

function makeValidPlanJson(z1Litres: number, z2Litres: number) {
  return JSON.stringify({
    reasoning: "Cool morning schedule preserving aquifer quota",
    zones: [
      {
        zoneId: "11111111-1111-4111-8111-111111111111",
        cropType: "wheat",
        growthStage: "vegetative",
        recommendedLitres: z1Litres,
        scheduledAt: "05:30",
        confidence: "HIGH",
      },
      {
        zoneId: "22222222-2222-4222-8222-222222222222",
        cropType: "date_palm",
        growthStage: "fruiting",
        recommendedLitres: z2Litres,
        scheduledAt: "06:00",
        confidence: "MEDIUM",
      },
    ],
    totalLitres: z1Litres + z2Litres,
    quotaWarning: false,
  });
}

describe("recommend characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchSoilReadingsMock.mockResolvedValue({
      "well-1": { humidityPct: 42 },
    });
    fetchQuotaContextMock.mockResolvedValue({
      monthlyLimitLitres: 100000,
      usedLitres: 20000,
      remainingLitres: 1000,
      utilizationPct: 20,
    });
    getWeatherForecastMock.mockResolvedValue({
      daily: [{ maxTemp: 32, et0: 6.2, rain: 0 }],
    });
  });

  it("throws when farm is not found", async () => {
    setupRecommendDb([[], baseCrops]);
    await expect(requestIrrigationPlan("farm-1", "user-1")).rejects.toThrow(
      "Farm not found",
    );
  });

  it("throws when no crop zones are configured", async () => {
    setupRecommendDb([[baseFarm], [], [{ name: "Kharga" }], []]);
    await expect(requestIrrigationPlan("farm-1", "user-1")).rejects.toThrow(
      "No crop zones configured for this farm",
    );
  });

  it("scales AI plan down proportionally with two-pass overflow trim when exceeding remaining quota", async () => {
    const { insertedValues } = setupRecommendDb([
      [baseFarm],
      baseCrops,
      [{ name: "Kharga" }],
      [{ lat: "25.5", lon: "30.6" }],
    ]);

    callIrrigationAIMock.mockResolvedValue({
      text: `\`\`\`json\n${makeValidPlanJson(1200, 800)}\n\`\`\``,
      modelUsed: "test-model",
    });

    const result = await requestIrrigationPlan("farm-1", "user-1");

    expect(result.fallback).toBe(false);
    expect("modelUsed" in result.recommendation && result.recommendation.modelUsed).toBe("test-model");
    expect(result.recommendation.plan.quotaWarning).toBe(true);
    expect(result.recommendation.plan.totalLitres).toBeLessThanOrEqual(1000);
    expect(insertedValues).toHaveLength(1);
    expect(insertedValues[0]?.totalLitres).toBe(
      result.recommendation.plan.totalLitres,
    );
  });

  it("falls back to rule-based engine when ALL_MODELS_EXHAUSTED or AI output is unparseable", async () => {
    setupRecommendDb([
      [baseFarm],
      baseCrops,
      [{ name: "Kharga" }],
      [],
    ]);
    callIrrigationAIMock.mockRejectedValue(new Error("ALL_MODELS_EXHAUSTED"));

    const exhaustedRes = await requestIrrigationPlan("farm-1", "user-1");
    expect(exhaustedRes.fallback).toBe(true);
    expect("modelUsed" in exhaustedRes.recommendation && exhaustedRes.recommendation.modelUsed).toBe("rule-based-engine");

    const { insertedValues } = setupRecommendDb([
      [baseFarm],
      baseCrops,
      [{ name: "Kharga" }],
      [],
    ]);
    callIrrigationAIMock.mockResolvedValue({
      text: "not valid json",
      modelUsed: "broken-model",
    });

    const parseFailRes = await requestIrrigationPlan("farm-1", "user-1");
    expect(parseFailRes.fallback).toBe(true);
    expect("modelUsed" in parseFailRes.recommendation && parseFailRes.recommendation.modelUsed).toBe("rule-based-engine");
    expect(insertedValues[0]?.rawResponse).toBe("FALLBACK_PARSING_ERROR");
  });
});
