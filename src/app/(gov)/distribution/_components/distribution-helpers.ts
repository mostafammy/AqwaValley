export interface DistrictStats {
  id: string;
  name: string;
  totalQuota: number;
  totalConsumption: number;
  utilizationPct: number;
  effectiveState: "ok" | "warning" | "critical";
  wellCount: number;
}

export interface TrendPoint {
  month: string;
  actual: number;
  quota: number;
}

export interface DistributionSummary {
  totalQuota: number;
  totalConsumption: number;
  avgUtilization: number;
  totalWells: number;
  districtCount: number;
}

export const STATE_COLORS: Record<DistrictStats["effectiveState"], string> = {
  ok: "#22c55e",
  warning: "#f59e0b",
  critical: "#ef4444",
};

export const STATE_LABELS: Record<DistrictStats["effectiveState"], string> = {
  ok: "طبيعي",
  warning: "تحذير",
  critical: "حرج",
};

export const STATE_BADGE_VARIANTS: Record<
  DistrictStats["effectiveState"],
  "ok" | "warn" | "danger"
> = {
  ok: "ok",
  warning: "warn",
  critical: "danger",
};

export const PIE_COLORS = [
  "#1D6FA8",
  "#0D9E7E",
  "#0A1628",
  "#f59e0b",
  "#22c55e",
];

export function getUtilizationTone(avgUtilization: number): {
  textClass: string;
  barClass: string;
} {
  if (avgUtilization >= 100) {
    return { textClass: "text-red-600", barClass: "bg-red-500" };
  }
  if (avgUtilization >= 80) {
    return { textClass: "text-yellow-600", barClass: "bg-yellow-500" };
  }
  return { textClass: "text-green-600", barClass: "bg-green-500" };
}

export function buildDistributionViewModel(
  districts: readonly DistrictStats[],
  selectedDistrict: string,
) {
  const filteredDistricts =
    selectedDistrict === "all"
      ? [...districts]
      : districts.filter((d) => d.id === selectedDistrict);

  const pieData = filteredDistricts.map((d) => ({
    name: d.name,
    value: d.totalQuota,
    consumed: d.totalConsumption,
    remaining: Math.max(0, d.totalQuota - d.totalConsumption),
    utilization: d.utilizationPct,
  }));

  const totalQuota = filteredDistricts.reduce(
    (sum, d) => sum + d.totalQuota,
    0,
  );
  const totalConsumption = filteredDistricts.reduce(
    (sum, d) => sum + d.totalConsumption,
    0,
  );
  const avgUtilization =
    totalQuota > 0 ? (totalConsumption / totalQuota) * 100 : 0;
  const totalWells = filteredDistricts.reduce((sum, d) => sum + d.wellCount, 0);

  const summary: DistributionSummary = {
    totalQuota,
    totalConsumption,
    avgUtilization,
    totalWells,
    districtCount: filteredDistricts.length,
  };

  const barData = filteredDistricts.map((d) => ({
    name: d.name,
    "الاستهلاك (م³)": d.totalConsumption,
    "المتبقي (م³)": Math.max(0, d.totalQuota - d.totalConsumption),
  }));

  return {
    filteredDistricts,
    pieData,
    summary,
    barData,
  };
}
