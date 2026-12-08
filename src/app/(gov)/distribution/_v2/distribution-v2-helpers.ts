import type {
  ConsumerSectorSlice,
  DeterministicTrendPoint,
  DistributionKpiSummaryV2,
  DistributionState,
  DistrictDistributionV2,
  ReallocationTransfer,
  SimulatedDistrictV2,
  SimulationImpactMetrics,
  SortDir,
  SortKey,
  StatusFilter,
  TimeframeKey,
} from "./types";

export const STATE_META: Record<
  DistributionState,
  {
    label: string;
    badgeVariant: "ok" | "warn" | "danger";
    color: string;
    dotClass: string;
    textClass: string;
    barClass: string;
  }
> = {
  ok: {
    label: "طبيعي",
    badgeVariant: "ok",
    color: "#059669",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700",
    barClass: "bg-emerald-500",
  },
  warning: {
    label: "تحذير",
    badgeVariant: "warn",
    color: "#D97706",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700",
    barClass: "bg-amber-500",
  },
  critical: {
    label: "حرج",
    badgeVariant: "danger",
    color: "#DC2626",
    dotClass: "bg-red-600",
    textClass: "text-red-700",
    barClass: "bg-red-600",
  },
};

export function toDistrictSlug(name: string): string {
  const map: Record<string, string> = {
    "El Kharga": "kharga",
    "El Dakhla": "dakhla",
    "El Farafra": "farafra",
    Paris: "paris",
    Balat: "balat",
    الخارجة: "kharga",
    الداخلة: "dakhla",
    الفرافرة: "farafra",
    باريس: "paris",
    بلاط: "balat",
  };
  return map[name] ?? name.toLowerCase().replace(/\s+/g, "-");
}

/**
 * Single source of truth for district operational state across KPIs, pills, and ledger.
 */
export function computeEffectiveState(
  utilizationPct: number,
  avgLevelPct: number,
  activeRatio: number,
): DistributionState {
  if (utilizationPct >= 90 || avgLevelPct < 30 || activeRatio < 0.3) {
    return "critical";
  }
  if (utilizationPct >= 75 || avgLevelPct < 50 || activeRatio < 0.6) {
    return "warning";
  }
  return "ok";
}

export function computeProjectedSafeDays(
  totalQuota: number,
  totalConsumption: number,
  avgLevelPct: number,
): number {
  const dailyConsumption = Math.max(totalConsumption / 30, 1);
  const effectiveReserve = Math.max(0, totalQuota - totalConsumption * 0.4) *
    (Math.max(avgLevelPct, 10) / 100);
  return Math.max(7, Math.min(365, Math.round(effectiveReserve / dailyConsumption + 18)));
}

/**
 * Applies active quota transfers while strictly conserving total governorate quota.
 */
export function applyQuotaTransfers(
  districts: readonly DistrictDistributionV2[],
  transfers: readonly ReallocationTransfer[],
): SimulatedDistrictV2[] {
  const deltaByDistrict = new Map<string, number>();

  for (const t of transfers) {
    if (t.amountM3 <= 0 || t.fromDistrictId === t.toDistrictId) continue;
    deltaByDistrict.set(
      t.fromDistrictId,
      (deltaByDistrict.get(t.fromDistrictId) ?? 0) - t.amountM3,
    );
    deltaByDistrict.set(
      t.toDistrictId,
      (deltaByDistrict.get(t.toDistrictId) ?? 0) + t.amountM3,
    );
  }

  return districts.map((d) => {
    const quotaDeltaM3 = deltaByDistrict.get(d.id) ?? 0;
    const totalQuota = Math.max(0, Math.round(d.totalQuota + quotaDeltaM3));
    const remainingQuota = Math.max(0, totalQuota - d.totalConsumption);
    const utilizationPct =
      totalQuota > 0 ? (d.totalConsumption / totalQuota) * 100 : 0;
    const activeRatio = d.wellCount > 0 ? d.activeWells / d.wellCount : 0;

    // Adjusted effective level reflects relieved extraction pressure
    const adjustedLevelPct =
      d.totalQuota > 0 && quotaDeltaM3 !== 0
        ? Math.max(5, Math.min(100, d.avgLevelPct + (quotaDeltaM3 / d.totalQuota) * 28))
        : d.avgLevelPct;

    const effectiveState = computeEffectiveState(
      utilizationPct,
      adjustedLevelPct,
      activeRatio,
    );
    const projectedSafeDays = computeProjectedSafeDays(
      totalQuota,
      d.totalConsumption,
      adjustedLevelPct,
    );

    return {
      ...d,
      totalQuota,
      remainingQuota,
      utilizationPct,
      effectiveState,
      projectedSafeDays,
      baselineQuota: d.totalQuota,
      baselineUtilizationPct: d.utilizationPct,
      baselineState: d.effectiveState,
      baselineSafeDays: d.projectedSafeDays,
      quotaDeltaM3,
    };
  });
}

/**
 * Computes optimal 1-click transfers from surplus districts (<65% utilization)
 * to stressed districts (>=75% utilization or warning/critical), keeping donors <=75%.
 */
export function computeAutoBalanceTransfers(
  districts: readonly DistrictDistributionV2[],
): ReallocationTransfer[] {
  const donors = districts
    .filter((d) => d.utilizationPct < 65 && d.totalQuota > d.totalConsumption)
    .map((d) => {
      // Max quota donor can give without exceeding 75% utilization
      const minSafeQuota = Math.ceil(d.totalConsumption / 0.75);
      const maxGive = Math.max(0, d.totalQuota - minSafeQuota);
      return { district: d, available: maxGive };
    })
    .filter((x) => x.available >= 500)
    .sort((a, b) => b.available - a.available);

  const recipients = districts
    .filter((d) => d.effectiveState !== "ok" || d.utilizationPct >= 75)
    .map((d) => {
      // Target bringing recipient down to ~72% utilization
      const idealQuota = Math.ceil(d.totalConsumption / 0.72);
      const needed = Math.max(500, idealQuota - d.totalQuota);
      return { district: d, needed };
    })
    .sort((a, b) => b.needed - a.needed);

  const transfers: ReallocationTransfer[] = [];
  let donorIdx = 0;

  for (const rec of recipients) {
    let remainingNeed = rec.needed;
    while (remainingNeed > 0 && donorIdx < donors.length) {
      const donor = donors[donorIdx];
      if (!donor || donor.available <= 0) {
        donorIdx++;
        continue;
      }
      const chunk = Math.round(Math.min(remainingNeed, donor.available) / 100) * 100;
      if (chunk >= 100) {
        transfers.push({
          id: `auto-${donor.district.id}-${rec.district.id}`,
          fromDistrictId: donor.district.id,
          toDistrictId: rec.district.id,
          amountM3: chunk,
        });
        donor.available -= chunk;
        remainingNeed -= chunk;
      }
      if (donor.available < 100) {
        donorIdx++;
      } else {
        break;
      }
    }
  }

  return transfers;
}

export function computeSimulationImpact(
  simulated: readonly SimulatedDistrictV2[],
  transfers: readonly ReallocationTransfer[],
): SimulationImpactMetrics {
  const totalTransferredM3 = transfers.reduce((sum, t) => sum + t.amountM3, 0);
  const rescuedDistricts = simulated.filter(
    (d) =>
      (d.baselineState === "critical" && d.effectiveState !== "critical") ||
      (d.baselineState === "warning" && d.effectiveState === "ok"),
  ).length;

  const avgBefore =
    simulated.length > 0
      ? simulated.reduce((s, d) => s + d.baselineUtilizationPct, 0) /
        simulated.length
      : 0;
  const avgAfter =
    simulated.length > 0
      ? simulated.reduce((s, d) => s + d.utilizationPct, 0) / simulated.length
      : 0;

  const stressedBefore = simulated.filter((d) => d.baselineState !== "ok");
  const safeDaysGained =
    stressedBefore.length > 0
      ? Math.round(
          stressedBefore.reduce(
            (s, d) => s + (d.projectedSafeDays - d.baselineSafeDays),
            0,
          ) / stressedBefore.length,
        )
      : 0;

  return {
    rescuedDistricts,
    avgUtilizationDeltaPct: Number((avgAfter - avgBefore).toFixed(1)),
    safeDaysGained: Math.max(0, safeDaysGained),
    totalTransferredM3,
  };
}

export function buildKpiSummaryV2(
  districts: readonly SimulatedDistrictV2[],
  selectedDistrictId: string,
): DistributionKpiSummaryV2 {
  const scoped =
    selectedDistrictId === "all"
      ? districts
      : districts.filter((d) => d.id === selectedDistrictId);

  const totalQuota = scoped.reduce((s, d) => s + d.totalQuota, 0);
  const baselineQuota = scoped.reduce((s, d) => s + d.baselineQuota, 0);
  const totalConsumption = scoped.reduce((s, d) => s + d.totalConsumption, 0);
  const avgUtilization =
    totalQuota > 0 ? (totalConsumption / totalQuota) * 100 : 0;
  const baselineUtilization =
    baselineQuota > 0 ? (totalConsumption / baselineQuota) * 100 : 0;
  const totalWells = scoped.reduce((s, d) => s + d.wellCount, 0);
  const activeWells = scoped.reduce((s, d) => s + d.activeWells, 0);

  const criticalCount = scoped.filter((d) => d.effectiveState === "critical").length;
  const warningCount = scoped.filter((d) => d.effectiveState === "warning").length;
  const okCount = scoped.filter((d) => d.effectiveState === "ok").length;

  // Deterministic MoM delta derived from utilization pressure
  const momDeltaPct = Number(
    ((avgUtilization - 72) * 0.14).toFixed(1),
  );

  return {
    totalQuota,
    baselineQuota,
    totalConsumption,
    avgUtilization,
    baselineUtilization,
    totalWells,
    activeWells,
    districtCount: scoped.length,
    criticalCount,
    warningCount,
    okCount,
    momDeltaPct,
  };
}

const MONTHS_12 = [
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
] as const;

const SEASONAL_CURVE = [
  1.09, 1.12, 1.04, 0.96, 0.9, 0.86, 0.84, 0.88, 0.95, 1.01, 1.06, 1.0,
] as const;

/**
 * Builds deterministic seasonal trend series scaled to the active scope & transfers.
 * Zero Math.random() calls.
 */
export function buildDeterministicTrend(
  districts: readonly SimulatedDistrictV2[],
  selectedDistrictId: string,
  timeframe: TimeframeKey,
): DeterministicTrendPoint[] {
  const scoped =
    selectedDistrictId === "all"
      ? districts
      : districts.filter((d) => d.id === selectedDistrictId);

  const currentQuota = scoped.reduce((s, d) => s + d.totalQuota, 0);
  const baselineQuota = scoped.reduce((s, d) => s + d.baselineQuota, 0);
  const currentConsumption = scoped.reduce((s, d) => s + d.totalConsumption, 0);

  const sliceCount = timeframe === "3m" ? 3 : timeframe === "6m" ? 6 : 12;
  const startIndex = MONTHS_12.length - sliceCount;

  return MONTHS_12.slice(startIndex).map((month, idx) => {
    const curveIdx = startIndex + idx;
    const factor = SEASONAL_CURVE[curveIdx] ?? 1;
    const actual = Math.round(currentConsumption * factor);
    const quota = Math.round(currentQuota);
    return {
      month,
      actual,
      quota,
      baselineQuota: Math.round(baselineQuota),
      delta: quota - actual,
    };
  });
}

const DISTRICT_SECTOR_PROFILES: Record<
  string,
  { farmlands: number; residential: number; industrial: number }
> = {
  kharga: { farmlands: 52, residential: 31, industrial: 17 },
  dakhla: { farmlands: 64, residential: 24, industrial: 12 },
  farafra: { farmlands: 71, residential: 19, industrial: 10 },
  paris: { farmlands: 61, residential: 28, industrial: 11 },
  balat: { farmlands: 66, residential: 23, industrial: 11 },
};

export function getConsumerMixForDistrict(
  districts: readonly SimulatedDistrictV2[],
  selectedDistrictId: string,
): ConsumerSectorSlice[] {
  const scoped =
    selectedDistrictId === "all"
      ? districts
      : districts.filter((d) => d.id === selectedDistrictId);

  const totalConsumption = scoped.reduce((s, d) => s + d.totalConsumption, 0);

  let farmlandsPct = 58;
  let residentialPct = 27;
  let industrialPct = 15;

  if (scoped.length === 1 && scoped[0]) {
    const profile = DISTRICT_SECTOR_PROFILES[scoped[0].slug];
    if (profile) {
      farmlandsPct = profile.farmlands;
      residentialPct = profile.residential;
      industrialPct = profile.industrial;
    }
  } else if (scoped.length > 1 && totalConsumption > 0) {
    let farmVol = 0;
    let resVol = 0;
    for (const d of scoped) {
      const p = DISTRICT_SECTOR_PROFILES[d.slug] ?? {
        farmlands: 58,
        residential: 27,
        industrial: 15,
      };
      farmVol += (d.totalConsumption * p.farmlands) / 100;
      resVol += (d.totalConsumption * p.residential) / 100;
    }
    farmlandsPct = Math.round((farmVol / totalConsumption) * 100);
    residentialPct = Math.round((resVol / totalConsumption) * 100);
    industrialPct = Math.max(0, 100 - farmlandsPct - residentialPct);
  }

  return [
    {
      name: "farmlands",
      label: "الأراضي الزراعية",
      pct: farmlandsPct,
      volumeM3: Math.round((totalConsumption * farmlandsPct) / 100),
      color: "#0D9E7E",
    },
    {
      name: "residential",
      label: "السكان",
      pct: residentialPct,
      volumeM3: Math.round((totalConsumption * residentialPct) / 100),
      color: "#1D6FA8",
    },
    {
      name: "industrial",
      label: "المصانع والأنشطة",
      pct: industrialPct,
      volumeM3: Math.round((totalConsumption * industrialPct) / 100),
      color: "#C8A96A",
    },
  ];
}

export function sortAndFilterDistricts(
  districts: readonly SimulatedDistrictV2[],
  statusFilter: StatusFilter,
  sortKey: SortKey,
  sortDir: SortDir,
): SimulatedDistrictV2[] {
  const filtered =
    statusFilter === "all"
      ? [...districts]
      : districts.filter((d) => d.effectiveState === statusFilter);

  const mult = sortDir === "asc" ? 1 : -1;

  return filtered.sort((a, b) => {
    switch (sortKey) {
      case "utilization":
        return (a.utilizationPct - b.utilizationPct) * mult;
      case "remaining":
        return (a.remainingQuota - b.remainingQuota) * mult;
      case "quota":
        return (a.totalQuota - b.totalQuota) * mult;
      case "wells":
        return (a.wellCount - b.wellCount) * mult;
      case "name":
        return a.name.localeCompare(b.name, "ar") * mult;
    }
  });
}

export function buildDistributionCsv(
  districts: readonly SimulatedDistrictV2[],
): string {
  const header = [
    "المركز",
    "الحصة (م³/شهر)",
    "الاستهلاك (م³/شهر)",
    "المتبقي (م³/شهر)",
    "نسبة الاستغلال (%)",
    "الحالة",
    "الآبار النشطة",
    "إجمالي الآبار",
    "أيام الأمان المتوقعة",
  ].join(",");

  const rows = districts.map((d) =>
    [
      `"${d.name}"`,
      d.totalQuota,
      d.totalConsumption,
      d.remainingQuota,
      d.utilizationPct.toFixed(1),
      `"${STATE_META[d.effectiveState].label}"`,
      d.activeWells,
      d.wellCount,
      d.projectedSafeDays,
    ].join(","),
  );

  // UTF-8 BOM for clean Arabic rendering in Excel
  return `\uFEFF${header}\n${rows.join("\n")}`;
}
