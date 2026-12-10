"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGroup, MotionConfig } from "framer-motion";
import { CenterListV2 } from "./center-list-v2";
import {
  computeGovernorateSummary,
  filterAndSortWells,
  resolveInitialSelection,
  shouldIgnoreKeyboardShortcut,
} from "./districts-v2-helpers";
import { GovernorateCommandStrip } from "./governorate-command-strip";
import { MobileDistrictAccordionV2 } from "./mobile-district-accordion-v2";
import type {
  DistrictFilterState,
  DistrictWithWellsV2,
  WellViewMode,
} from "./types";
import { WellInspectorDrawerV2 } from "./well-inspector-drawer-v2";
import { WellsCanvasV2 } from "./wells-canvas-v2";

interface DistrictsV2ClientProps {
  districts: DistrictWithWellsV2[];
}

export function DistrictsV2Client({ districts }: DistrictsV2ClientProps) {
  const [selectedKey, setSelectedKey] = useState<string>(
    districts[0]?.dbId ?? "all",
  );
  const [expandedWellId, setExpandedWellId] = useState<string | null>(null);
  const [filter, setFilter] = useState<DistrictFilterState>({
    search: "",
    status: "all",
    sortBy: "critical",
  });
  const [viewMode, setViewMode] = useState<WellViewMode>("grid");

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const hasHydratedUrlRef = useRef(false);

  // Resolve initial URL query (?district=&well=) or #hash on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resolved = resolveInitialSelection(
      districts,
      params.get("district"),
      params.get("well"),
      window.location.hash,
    );
    setSelectedKey(resolved.selectedDistrictKey);
    setExpandedWellId(resolved.expandedWellId);
    hasHydratedUrlRef.current = true;
  }, [districts]);

  // Sync district & well selection to URL without triggering scroll jump
  useEffect(() => {
    if (!hasHydratedUrlRef.current) return;

    const params = new URLSearchParams(window.location.search);
    if (selectedKey === "all") {
      params.set("district", "all");
    } else if (selectedKey) {
      const matched = districts.find((d) => d.dbId === selectedKey);
      if (matched) {
        params.set("district", matched.id);
      }
    }

    if (expandedWellId) {
      params.set("well", expandedWellId);
    } else {
      params.delete("well");
    }

    const query = params.toString();
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [selectedKey, expandedWellId, districts]);

  // Global "/" shortcut to focus search bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (shouldIgnoreKeyboardShortcut(e.target)) return;
      if (expandedWellId) return;

      e.preventDefault();
      searchInputRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedWellId]);

  const summary = useMemo(
    () => computeGovernorateSummary(districts),
    [districts],
  );

  const selectedDistrict = useMemo(
    () =>
      selectedKey === "all"
        ? null
        : (districts.find((d) => d.dbId === selectedKey) ?? null),
    [districts, selectedKey],
  );

  const scopeWells = useMemo(() => {
    if (selectedDistrict) return selectedDistrict.wells;
    return districts.flatMap((d) => d.wells);
  }, [districts, selectedDistrict]);

  const filteredWells = useMemo(
    () => filterAndSortWells(scopeWells, filter),
    [scopeWells, filter],
  );

  const expandedWell = useMemo(() => {
    if (!expandedWellId) return null;
    for (const d of districts) {
      const found = d.wells.find((w) => w.id === expandedWellId);
      if (found) return found;
    }
    return null;
  }, [districts, expandedWellId]);

  const alertsFilterActive = filter.status === "alerts";

  const handleToggleAlertsFilter = () => {
    if (alertsFilterActive) {
      setFilter((prev) => ({ ...prev, status: "all" }));
    } else {
      setSelectedKey("all");
      setFilter((prev) => ({ ...prev, status: "alerts", sortBy: "critical" }));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="flex w-full flex-col gap-5" data-testid="districts-v2-root" dir="rtl">
        {/* Subheader Meta & V2 Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-[var(--color-text-muted)] sm:text-sm tabular-nums">
            {summary.districtCount} مراكز · {summary.totalWells} بئر إجمالي ·
            مركز قيادة المراقبة اللحظية
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-blue)]/25 bg-[var(--color-blue-light)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-blue)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-blue)]" />
            V2 · لوحة القيادة
          </span>
        </div>

        {/* 4-KPI Governorate Command Strip */}
        <GovernorateCommandStrip
          summary={summary}
          alertsFilterActive={alertsFilterActive}
          onToggleAlertsFilter={handleToggleAlertsFilter}
        />

        {/* Mobile View: Accordion */}
        <div className="block md:hidden">
          <MobileDistrictAccordionV2
            districts={districts}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
            filter={filter}
            onFilterChange={setFilter}
            selectedWellId={expandedWellId}
            onSelectWell={setExpandedWellId}
          />
        </div>

        {/* Desktop View: 30% Master Rail + 70% Operational Canvas */}
        <div className="hidden items-start gap-5 md:flex">
          <div className="w-[30%] max-w-[360px] min-w-[260px] shrink-0">
            <CenterListV2
              districts={districts}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
            />
          </div>

          <WellsCanvasV2
            title={
              selectedDistrict
                ? selectedDistrict.name
                : "جميع آبار المحافظة"
            }
            district={selectedDistrict}
            wells={scopeWells}
            filter={filter}
            onFilterChange={setFilter}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            selectedWellId={expandedWellId}
            onSelectWell={setExpandedWellId}
            searchInputRef={searchInputRef}
          />
        </div>

        {/* Centered Card-Morph Inspection Modal */}
        <WellInspectorDrawerV2
          well={expandedWell}
          filteredWells={filteredWells}
          onSelectWell={setExpandedWellId}
          onClose={() => setExpandedWellId(null)}
        />
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
