"use client";

import { useCallback, useMemo, useState } from "react";

import {
  computeCombinedReductionPct,
  presetToPolicyLevers,
} from "../forecast-v2-helpers";
import type { PolicyLevers } from "../types";

const INITIAL_LEVERS: PolicyLevers = {
  smartDripAdoptionPct: 0,
  seasonalQuotaCapPct: 0,
  leakRecoveryPct: 0,
};

/**
 * Manages the 3 physical conservation policy levers and keeps them synchronized
 * with the quick-preset scenario cards.
 */
export function usePolicyLevers() {
  const [levers, setLevers] = useState<PolicyLevers>(INITIAL_LEVERS);

  const totalReductionPct = useMemo(
    () => computeCombinedReductionPct(levers),
    [levers],
  );

  const updateLever = useCallback(
    <K extends keyof PolicyLevers>(key: K, value: number) => {
      setLevers((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    [],
  );

  const applyPreset = useCallback((targetReductionPct: number) => {
    setLevers(presetToPolicyLevers(targetReductionPct));
  }, []);

  return {
    levers,
    totalReductionPct,
    updateLever,
    applyPreset,
  };
}
