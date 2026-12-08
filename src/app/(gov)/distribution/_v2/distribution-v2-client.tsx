"use client";

import { useCallback, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import { ConsumerSectorCard } from "./consumer-sector-card";
import { ConsumptionTrajectoryChart } from "./consumption-trajectory-chart";
import { DistributionCommandHeader } from "./distribution-command-header";
import { DistributionKpiStrip } from "./distribution-kpi-strip";
import { DistributionLedgerV2 } from "./distribution-ledger-v2";
import {
  applyQuotaTransfers,
  buildDeterministicTrend,
  buildDistributionCsv,
  buildKpiSummaryV2,
  computeAutoBalanceTransfers,
  computeSimulationImpact,
  getConsumerMixForDistrict,
} from "./distribution-v2-helpers";
import { DistrictInspectDrawerV2 } from "./district-inspect-drawer-v2";
import { QuotaReallocationSimulator } from "./quota-reallocation-simulator";
import { RankedAllocationChart } from "./ranked-allocation-chart";
import type {
  DistrictDistributionV2,
  ReallocationTransfer,
  TimeframeKey,
} from "./types";

interface DistributionV2ClientProps {
  districts: DistrictDistributionV2[];
}

export function DistributionV2Client({ districts }: DistributionV2ClientProps) {
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>("all");
  const [timeframe, setTimeframe] = useState<TimeframeKey>("6m");
  const [simulatorOpen, setSimulatorOpen] = useState<boolean>(false);
  const [transfers, setTransfers] = useState<ReallocationTransfer[]>([]);
  const [preselectedRecipientId, setPreselectedRecipientId] = useState<
    string | null
  >(null);
  const [inspectedDistrictId, setInspectedDistrictId] = useState<string | null>(
    null,
  );

  const simulatedDistricts = useMemo(
    () => applyQuotaTransfers(districts, transfers),
    [districts, transfers],
  );

  const kpiSummary = useMemo(
    () => buildKpiSummaryV2(simulatedDistricts, selectedDistrictId),
    [simulatedDistricts, selectedDistrictId],
  );

  const trendData = useMemo(
    () => buildDeterministicTrend(simulatedDistricts, selectedDistrictId, timeframe),
    [simulatedDistricts, selectedDistrictId, timeframe],
  );

  const consumerMix = useMemo(
    () => getConsumerMixForDistrict(simulatedDistricts, selectedDistrictId),
    [simulatedDistricts, selectedDistrictId],
  );

  const simulationImpact = useMemo(
    () => computeSimulationImpact(simulatedDistricts, transfers),
    [simulatedDistricts, transfers],
  );

  const inspectedDistrict = useMemo(
    () => simulatedDistricts.find((d) => d.id === inspectedDistrictId) ?? null,
    [simulatedDistricts, inspectedDistrictId],
  );

  const handleApplyTransfer = useCallback((transfer: ReallocationTransfer) => {
    setTransfers((prev) => [...prev, transfer]);
  }, []);

  const handleRemoveTransfer = useCallback((id: string) => {
    setTransfers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAutoBalance = useCallback(() => {
    const autoTransfers = computeAutoBalanceTransfers(districts);
    setTransfers(autoTransfers);
  }, [districts]);

  const handleResetSimulation = useCallback(() => {
    setTransfers([]);
  }, []);

  const handleExportCsv = useCallback(() => {
    const csv = buildDistributionCsv(simulatedDistricts);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aquavalley-distribution-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [simulatedDistricts]);

  const handleTransferToDistrict = useCallback((districtId: string) => {
    setPreselectedRecipientId(districtId);
    setSimulatorOpen(true);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex w-full flex-col gap-5">
        <DistributionCommandHeader
          districts={simulatedDistricts}
          selectedDistrictId={selectedDistrictId}
          onSelectDistrict={setSelectedDistrictId}
          simulatorOpen={simulatorOpen}
          onToggleSimulator={() => setSimulatorOpen((o) => !o)}
          activeTransferCount={transfers.length}
          onExportCsv={handleExportCsv}
        />

        <QuotaReallocationSimulator
          open={simulatorOpen}
          onClose={() => setSimulatorOpen(false)}
          baseDistricts={districts}
          simulatedDistricts={simulatedDistricts}
          transfers={transfers}
          impact={simulationImpact}
          preselectedRecipientId={preselectedRecipientId}
          onApplyTransfer={handleApplyTransfer}
          onRemoveTransfer={handleRemoveTransfer}
          onAutoBalance={handleAutoBalance}
          onReset={handleResetSimulation}
        />

        <DistributionKpiStrip
          summary={kpiSummary}
          hasSimulation={transfers.length > 0}
        />

        {/* Asymmetric 8/4 Hero Visualization Row */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:gap-5">
          <div className="xl:col-span-8">
            <ConsumptionTrajectoryChart
              data={trendData}
              timeframe={timeframe}
              onChangeTimeframe={setTimeframe}
              hasSimulation={transfers.length > 0}
            />
          </div>
          <div className="xl:col-span-4">
            <ConsumerSectorCard slices={consumerMix} />
          </div>
        </div>

        {/* Ranked Horizontal Allocation Comparison (Cross-Filters Entire Page) */}
        <RankedAllocationChart
          districts={simulatedDistricts}
          selectedDistrictId={selectedDistrictId}
          onSelectDistrict={setSelectedDistrictId}
        />

        {/* Interactive District Ledger */}
        <DistributionLedgerV2
          districts={simulatedDistricts}
          onInspectDistrict={setInspectedDistrictId}
        />

        <DistrictInspectDrawerV2
          district={inspectedDistrict}
          onClose={() => setInspectedDistrictId(null)}
          onTransferToDistrict={handleTransferToDistrict}
        />
      </div>
    </MotionConfig>
  );
}
