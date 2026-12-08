import type {
  BulletGaugeMetrics,
  DistrictFilterState,
  DistrictWithWellsV2,
  GovernorateSummary,
  WellWithTelemetryV2,
} from "./types";

const DEFAULT_WARNING_THRESHOLD_PCT = 40;
const DEFAULT_CRITICAL_THRESHOLD_PCT = 20;

export function getStatusCountsV2(wells: WellWithTelemetryV2[]) {
  let active = 0;
  let warning = 0;
  let offline = 0;
  let inactive = 0;
  let alerts = 0;

  for (const w of wells) {
    if (w.status === "active") active++;
    else if (w.status === "offline") offline++;
    else if (w.status === "inactive") inactive++;
    else warning++;

    if (w.alertCount > 0) alerts++;
  }

  return {
    total: wells.length,
    active,
    warning,
    offline,
    inactive,
    alerts,
  };
}

export function computeDistrictExtractionRate(
  wells: WellWithTelemetryV2[],
): number {
  let total = 0;
  for (const w of wells) {
    if (w.flowRate != null && Number.isFinite(w.flowRate) && w.flowRate > 0) {
      total += w.flowRate;
    }
  }
  return Math.round(total * 100) / 100;
}

export function computeSafeYieldUtilizationPct(
  annualExtractionM3: number,
  safeYieldM3Yr: number | null,
): number | null {
  if (
    safeYieldM3Yr == null ||
    !Number.isFinite(safeYieldM3Yr) ||
    safeYieldM3Yr <= 0 ||
    !Number.isFinite(annualExtractionM3)
  ) {
    return null;
  }
  return Math.max(0, Math.round((annualExtractionM3 / safeYieldM3Yr) * 100));
}

export function computeGovernorateSummary(
  districts: DistrictWithWellsV2[],
): GovernorateSummary {
  if (districts.length === 0) {
    return {
      districtCount: 0,
      totalWells: 0,
      activeWells: 0,
      warningWells: 0,
      offlineWells: 0,
      inactiveWells: 0,
      totalAlerts: 0,
      totalFlowRateM3Hr: 0,
      avgLevelPct: 0,
    };
  }

  let totalWells = 0;
  let activeWells = 0;
  let warningWells = 0;
  let offlineWells = 0;
  let inactiveWells = 0;
  let totalAlerts = 0;
  let totalFlowRateM3Hr = 0;
  let levelSum = 0;

  for (const d of districts) {
    const counts = getStatusCountsV2(d.wells);
    totalWells += counts.total;
    activeWells += counts.active;
    warningWells += counts.warning;
    offlineWells += counts.offline;
    inactiveWells += counts.inactive;
    totalAlerts += d.alertCount;
    totalFlowRateM3Hr += computeDistrictExtractionRate(d.wells);
    for (const w of d.wells) {
      levelSum += Number.isFinite(w.levelPct) ? w.levelPct : 0;
    }
  }

  return {
    districtCount: districts.length,
    totalWells,
    activeWells,
    warningWells,
    offlineWells,
    inactiveWells,
    totalAlerts,
    totalFlowRateM3Hr: Math.round(totalFlowRateM3Hr * 100) / 100,
    avgLevelPct: totalWells > 0 ? Math.round((levelSum / totalWells) * 10) / 10 : 0,
  };
}

export function computeBulletGaugeMetrics(
  levelPct: number,
  warningThresholdPct: number | null,
  criticalThresholdPct: number | null,
): BulletGaugeMetrics {
  const clampedLevelPct = Math.min(
    100,
    Math.max(0, Number.isFinite(levelPct) ? levelPct : 0),
  );

  let criticalPct = DEFAULT_CRITICAL_THRESHOLD_PCT;
  let warningPct = DEFAULT_WARNING_THRESHOLD_PCT;

  const hasValidWarning =
    warningThresholdPct != null && Number.isFinite(warningThresholdPct);
  const hasValidCritical =
    criticalThresholdPct != null && Number.isFinite(criticalThresholdPct);

  if (hasValidWarning && hasValidCritical) {
    const rawWarn = Math.min(100, Math.max(0, warningThresholdPct));
    const rawCrit = Math.min(100, Math.max(0, criticalThresholdPct));

    if (rawWarn < rawCrit) {
      // DB district thresholds store aquifer depletion/stress % (e.g. warning=75, critical=90).
      // Invert to remaining-water-level floors so higher levelPct remains healthy.
      criticalPct = Math.max(0, 100 - rawCrit);
      warningPct = Math.max(criticalPct, 100 - rawWarn);
    } else {
      criticalPct = rawCrit;
      warningPct = Math.max(criticalPct, rawWarn);
    }
  } else if (hasValidCritical) {
    criticalPct = Math.min(100, Math.max(0, criticalThresholdPct));
    warningPct = Math.max(criticalPct, DEFAULT_WARNING_THRESHOLD_PCT);
  } else if (hasValidWarning) {
    warningPct = Math.min(100, Math.max(0, warningThresholdPct));
    criticalPct = Math.min(warningPct, DEFAULT_CRITICAL_THRESHOLD_PCT);
  }

  const zone =
    clampedLevelPct <= criticalPct
      ? "critical"
      : clampedLevelPct <= warningPct
        ? "warning"
        : "healthy";

  return {
    clampedLevelPct,
    warningPct,
    criticalPct,
    zone,
  };
}

function getStatusSeverityRank(status: WellWithTelemetryV2["status"]): number {
  switch (status) {
    case "offline":
      return 0;
    case "restricted":
    case "maintenance":
      return 1;
    case "active":
      return 2;
    case "inactive":
      return 3;
  }
}

export function filterAndSortWells(
  wells: WellWithTelemetryV2[],
  filter: DistrictFilterState,
): WellWithTelemetryV2[] {
  const query = filter.search.trim().toLowerCase();

  const filtered = wells.filter((w) => {
    if (filter.status === "active" && w.status !== "active") return false;
    if (
      filter.status === "warning" &&
      w.status !== "maintenance" &&
      w.status !== "restricted"
    ) {
      return false;
    }
    if (filter.status === "offline" && w.status !== "offline") return false;
    if (filter.status === "alerts" && w.alertCount <= 0) return false;

    if (query.length > 0) {
      const haystack = `${w.name} ${w.districtName}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filter.sortBy) {
      case "critical": {
        const rankDiff =
          getStatusSeverityRank(a.status) - getStatusSeverityRank(b.status);
        if (rankDiff !== 0) return rankDiff;
        if (b.alertCount !== a.alertCount) return b.alertCount - a.alertCount;
        if (a.levelPct !== b.levelPct) return a.levelPct - b.levelPct;
        return a.name.localeCompare(b.name, "ar");
      }
      case "level_asc":
        return a.levelPct - b.levelPct;
      case "flow_desc":
        return (b.flowRate ?? -1) - (a.flowRate ?? -1);
      case "name":
        return a.name.localeCompare(b.name, "ar");
    }
  });
}

export function resolveInitialSelection(
  districts: DistrictWithWellsV2[],
  queryDistrict: string | null,
  queryWell: string | null,
  hash: string,
): { selectedDistrictKey: string; expandedWellId: string | null } {
  const fallbackKey = districts[0]?.dbId ?? "all";
  const trimmedQuery = queryDistrict?.trim();
  const trimmedHash = hash.replace(/^#/, "").trim();
  const candidate =
    trimmedQuery && trimmedQuery.length > 0 ? trimmedQuery : trimmedHash;

  let selectedDistrictKey = fallbackKey;
  if (candidate === "all") {
    selectedDistrictKey = "all";
  } else if (candidate.length > 0) {
    const matched = districts.find(
      (d) => d.id === candidate || d.dbId === candidate,
    );
    if (matched) {
      selectedDistrictKey = matched.dbId;
    }
  }

  let expandedWellId: string | null = null;
  if (queryWell) {
    for (const d of districts) {
      if (d.wells.some((w) => w.id === queryWell)) {
        expandedWellId = queryWell;
        break;
      }
    }
  }

  return { selectedDistrictKey, expandedWellId };
}

export function getAdjacentWellId(
  wells: WellWithTelemetryV2[],
  currentWellId: string,
  direction: "next" | "prev",
): string | null {
  if (wells.length === 0) return null;
  const idx = wells.findIndex((w) => w.id === currentWellId);
  if (idx === -1) return null;
  const targetIdx = direction === "next" ? idx + 1 : idx - 1;
  return wells[targetIdx]?.id ?? null;
}

export function shouldIgnoreKeyboardShortcut(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const el = target as { tagName?: string; isContentEditable?: boolean };
  if (el.isContentEditable) return true;
  const tag = el.tagName?.toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export const WELL_STATUS_META: Record<
  WellWithTelemetryV2["status"],
  {
    label: string;
    badgeClass: string;
    dotColor: string;
    barColor: string;
  }
> = {
  active: {
    label: "نشط",
    badgeClass:
      "bg-[var(--color-badge-ok-bg)] text-[var(--color-badge-ok-text)]",
    dotColor: "var(--color-ok)",
    barColor: "var(--color-ok)",
  },
  maintenance: {
    label: "صيانة",
    badgeClass:
      "bg-[var(--color-badge-warn-bg)] text-[var(--color-badge-warn-text)]",
    dotColor: "var(--color-warn)",
    barColor: "var(--color-warn)",
  },
  restricted: {
    label: "مقيد",
    badgeClass:
      "bg-[var(--color-badge-warn-bg)] text-[var(--color-badge-warn-text)]",
    dotColor: "var(--color-warn)",
    barColor: "var(--color-warn)",
  },
  offline: {
    label: "متوقف",
    badgeClass:
      "bg-[var(--color-badge-danger-bg)] text-[var(--color-badge-danger-text)]",
    dotColor: "var(--color-danger)",
    barColor: "var(--color-danger)",
  },
  inactive: {
    label: "غير نشط",
    badgeClass:
      "bg-[var(--color-badge-gray-bg)] text-[var(--color-badge-gray-text)]",
    dotColor: "var(--color-light-text)",
    barColor: "var(--color-light-text)",
  },
};

export const VALVE_STATE_META: Record<
  WellWithTelemetryV2["valveState"],
  { label: string; toneClass: string }
> = {
  open: {
    label: "مفتوح",
    toneClass: "bg-[var(--color-teal-light)] text-[var(--color-ok-text)]",
  },
  auto: {
    label: "تلقائي",
    toneClass: "bg-[var(--color-blue-light)] text-[var(--color-info-text)]",
  },
  partially_open: {
    label: "جزئي",
    toneClass: "bg-[var(--color-badge-warn-bg)] text-[var(--color-warn-text)]",
  },
  closed: {
    label: "مغلق",
    toneClass: "bg-[var(--color-badge-gray-bg)] text-[var(--color-text-muted)]",
  },
};

export function getWellCode(name: string): string {
  const match = /\d+/.exec(name);
  return match ? match[0].padStart(2, "0") : name.slice(0, 2);
}

const DISTRICT_SLUG_MAP: Record<string, string> = {
  "El Kharga": "kharga",
  "El Dakhla": "dakhla",
  "El Farafra": "farafra",
  Paris: "paris",
  Balat: "balat",
};

export function toDistrictSlug(name: string): string {
  return DISTRICT_SLUG_MAP[name] ?? name.toLowerCase().replace(/\s+/g, "-");
}

export function resolveMapDistrictId(
  districts: { id: string; name: string }[],
  param: string | null | undefined,
): string {
  const trimmed = param?.trim();
  if (!trimmed) return "all";
  const matched = districts.find(
    (d) => d.id === trimmed || toDistrictSlug(d.name) === trimmed.toLowerCase(),
  );
  return matched?.id ?? "all";
}
