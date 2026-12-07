import { describe, expect, it } from "vitest";

import {
  buildDistributionViewModel,
  getUtilizationTone,
  STATE_LABELS,
} from "~/app/(gov)/distribution/_components/distribution-helpers";

describe("distribution-helpers", () => {
  const districts = [
    {
      id: "d1",
      name: "الخارجة",
      totalQuota: 1000,
      totalConsumption: 600,
      utilizationPct: 60,
      effectiveState: "ok" as const,
      wellCount: 10,
    },
    {
      id: "d2",
      name: "الداخلة",
      totalQuota: 500,
      totalConsumption: 600,
      utilizationPct: 120,
      effectiveState: "critical" as const,
      wellCount: 5,
    },
  ];

  it("computes filtered summary, pieData, and barData for all and single district", () => {
    const allVm = buildDistributionViewModel(districts, "all");
    expect(allVm.summary).toEqual({
      totalQuota: 1500,
      totalConsumption: 1200,
      avgUtilization: 80,
      totalWells: 15,
      districtCount: 2,
    });
    expect(allVm.pieData[1]?.remaining).toBe(0);
    expect(allVm.barData[0]).toEqual({
      name: "الخارجة",
      "الاستهلاك (م³)": 600,
      "المتبقي (م³)": 400,
    });

    const singleVm = buildDistributionViewModel(districts, "d2");
    expect(singleVm.filteredDistricts).toHaveLength(1);
    expect(singleVm.summary.avgUtilization).toBe(120);
  });

  it("maps utilization thresholds and Arabic state labels", () => {
    expect(getUtilizationTone(100)).toEqual({
      textClass: "text-red-600",
      barClass: "bg-red-500",
    });
    expect(getUtilizationTone(80)).toEqual({
      textClass: "text-yellow-600",
      barClass: "bg-yellow-500",
    });
    expect(getUtilizationTone(79.9)).toEqual({
      textClass: "text-green-600",
      barClass: "bg-green-500",
    });
    expect(STATE_LABELS.warning).toBe("تحذير");
  });
});
