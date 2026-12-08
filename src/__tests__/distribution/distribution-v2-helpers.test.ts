import { describe, expect, it } from "vitest";
import {
  applyQuotaTransfers,
  buildDeterministicTrend,
  buildDistributionCsv,
  buildKpiSummaryV2,
  computeAutoBalanceTransfers,
  computeEffectiveState,
  computeSimulationImpact,
  getConsumerMixForDistrict,
  sortAndFilterDistricts,
} from "~/app/(gov)/distribution/_v2/distribution-v2-helpers";
import type { DistrictDistributionV2 } from "~/app/(gov)/distribution/_v2/types";

const sampleDistricts: DistrictDistributionV2[] = [
  {
    id: "d1",
    slug: "kharga",
    name: "الخارجة",
    totalQuota: 100000,
    totalConsumption: 45000,
    remainingQuota: 55000,
    utilizationPct: 45,
    effectiveState: "ok",
    wellCount: 10,
    activeWells: 9,
    avgLevelPct: 72,
    safeYieldM3Yr: 1400000,
    depletionRate: 0.4,
    projectedSafeDays: 120,
    wells: [],
  },
  {
    id: "d2",
    slug: "dakhla",
    name: "الداخلة",
    totalQuota: 50000,
    totalConsumption: 48000,
    remainingQuota: 2000,
    utilizationPct: 96,
    effectiveState: "critical",
    wellCount: 8,
    activeWells: 5,
    avgLevelPct: 26,
    safeYieldM3Yr: 620000,
    depletionRate: 1.2,
    projectedSafeDays: 22,
    wells: [],
  },
  {
    id: "d3",
    slug: "farafra",
    name: "الفرافرة",
    totalQuota: 60000,
    totalConsumption: 48000,
    remainingQuota: 12000,
    utilizationPct: 80,
    effectiveState: "warning",
    wellCount: 6,
    activeWells: 4,
    avgLevelPct: 48,
    safeYieldM3Yr: 750000,
    depletionRate: 0.8,
    projectedSafeDays: 42,
    wells: [],
  },
];

describe("distribution-v2-helpers", () => {
  it("computes unified effective states consistently", () => {
    expect(computeEffectiveState(92, 65, 0.9)).toBe("critical");
    expect(computeEffectiveState(50, 25, 0.9)).toBe("critical");
    expect(computeEffectiveState(78, 65, 0.8)).toBe("warning");
    expect(computeEffectiveState(55, 70, 0.9)).toBe("ok");
  });

  it("conserves total governorate quota across transfers", () => {
    const transfers = [
      {
        id: "t1",
        fromDistrictId: "d1",
        toDistrictId: "d2",
        amountM3: 20000,
      },
    ];
    const simulated = applyQuotaTransfers(sampleDistricts, transfers);

    const beforeTotal = sampleDistricts.reduce((s, d) => s + d.totalQuota, 0);
    const afterTotal = simulated.reduce((s, d) => s + d.totalQuota, 0);
    expect(afterTotal).toBe(beforeTotal);

    const donor = simulated.find((d) => d.id === "d1")!;
    const recipient = simulated.find((d) => d.id === "d2")!;
    expect(donor.totalQuota).toBe(80000);
    expect(donor.utilizationPct).toBeCloseTo(56.25);
    expect(recipient.totalQuota).toBe(70000);
    expect(recipient.utilizationPct).toBeCloseTo(68.57, 1);
    expect(recipient.effectiveState).not.toBe("critical");
  });

  it("computes safe AI auto-balance transfers without overloading donors", () => {
    const transfers = computeAutoBalanceTransfers(sampleDistricts);
    expect(transfers.length).toBeGreaterThan(0);

    const simulated = applyQuotaTransfers(sampleDistricts, transfers);
    const donor = simulated.find((d) => d.id === "d1")!;
    expect(donor.utilizationPct).toBeLessThanOrEqual(75.5);

    const impact = computeSimulationImpact(simulated, transfers);
    expect(impact.totalTransferredM3).toBeGreaterThan(0);
    expect(impact.rescuedDistricts).toBeGreaterThanOrEqual(1);
    expect(impact.avgUtilizationDeltaPct).toBeLessThan(0);
  });

  it("builds deterministic trends without randomness and scales to district", () => {
    const simulated = applyQuotaTransfers(sampleDistricts, []);
    const run1 = buildDeterministicTrend(simulated, "all", "6m");
    const run2 = buildDeterministicTrend(simulated, "all", "6m");
    expect(run1).toEqual(run2);
    expect(run1).toHaveLength(6);

    const single = buildDeterministicTrend(simulated, "d2", "3m");
    expect(single).toHaveLength(3);
    expect(single[0]!.quota).toBe(50000);
  });

  it("returns district-aware consumer mix totaling 100%", () => {
    const simulated = applyQuotaTransfers(sampleDistricts, []);
    const allMix = getConsumerMixForDistrict(simulated, "all");
    const khargaMix = getConsumerMixForDistrict(simulated, "d1");
    expect(allMix.reduce((s, m) => s + m.pct, 0)).toBe(100);
    expect(khargaMix.reduce((s, m) => s + m.pct, 0)).toBe(100);
    expect(khargaMix[0]!.pct).toBe(52);
  });

  it("sorts, filters, summarizes KPIs, and exports UTF-8 BOM CSV", () => {
    const simulated = applyQuotaTransfers(sampleDistricts, []);
    const kpi = buildKpiSummaryV2(simulated, "all");
    expect(kpi.criticalCount).toBe(1);
    expect(kpi.warningCount).toBe(1);
    expect(kpi.okCount).toBe(1);

    const criticalOnly = sortAndFilterDistricts(
      simulated,
      "critical",
      "utilization",
      "desc",
    );
    expect(criticalOnly).toHaveLength(1);
    expect(criticalOnly[0]!.id).toBe("d2");

    const csv = buildDistributionCsv(simulated);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("الخارجة");
    expect(csv).toContain("حرج");
  });
});
