"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "~/trpc/react";
import {
  AUTO_SAVE_FRAME_INTERVAL,
  computeElapsedSeconds,
  computeOverallProgress,
  LATEST_PLAN_STALE_TIME_MS,
  parseIrrigationPlan,
  SIMULATION_FRAME_MS,
  SIMULATION_TOTAL_DURATION_MS,
  WELL_CONTROLS_STALE_TIME_MS,
} from "./irrigationSimulation";

export function useIrrigationSession({ farmId }: { farmId: string }) {
  const searchParams = useSearchParams();

  const { data: latestPlanRecord } = api.irrigation.getLatestPlan.useQuery(
    { farmId },
    {
      refetchOnWindowFocus: false,
      staleTime: LATEST_PLAN_STALE_TIME_MS,
    },
  );

  const plan = parseIrrigationPlan(latestPlanRecord?.plan);
  const totalLiters = plan?.totalLitres ?? 0;

  const [running, setRunning] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [litersPumped, setLitersPumped] = useState(0);
  const [done, setDone] = useState(false);

  const saveSession = api.irrigation.saveSession.useMutation();

  const sessionQueryInput = useMemo(
    () => ({ farmId, planId: latestPlanRecord?.id ?? null }),
    [farmId, latestPlanRecord?.id],
  );

  const { data: savedSession } = api.irrigation.getSession.useQuery(
    sessionQueryInput,
    {
      enabled: !!latestPlanRecord,
      refetchOnWindowFocus: false,
      staleTime: LATEST_PLAN_STALE_TIME_MS,
    },
  );

  const { data: farmWellControls } =
    api.irrigation.getFarmWellFlowControls.useQuery(
      { farmId },
      {
        refetchOnWindowFocus: false,
        staleTime: WELL_CONTROLS_STALE_TIME_MS,
      },
    );

  // Restore saved state on mount (only once via ref)
  const restoredRef = useRef(false);
  useEffect(() => {
    if (savedSession && !restoredRef.current && !running && !done) {
      if (frameCount === 0 && litersPumped === 0) {
        setFrameCount(savedSession.frameCount);
        setLitersPumped(savedSession.litersPumped);
        setDone(savedSession.done);
        restoredRef.current = true;
      }
    }
  }, [savedSession, running, done, frameCount, litersPumped]);

  // Auto-save state to DB every AUTO_SAVE_FRAME_INTERVAL frames
  const lastSaveFrameRef = useRef(0);
  useEffect(() => {
    if (
      frameCount % AUTO_SAVE_FRAME_INTERVAL === 0 &&
      frameCount > lastSaveFrameRef.current &&
      frameCount > 0
    ) {
      lastSaveFrameRef.current = frameCount;
      saveSession.mutate({
        farmId,
        planId: latestPlanRecord?.id ?? null,
        frameCount,
        litersPumped,
        done,
        running,
      });
    }
  }, [
    frameCount,
    litersPumped,
    done,
    running,
    farmId,
    latestPlanRecord?.id,
    saveSession,
  ]);

  // Pump simulation — 10-minute total duration
  useEffect(() => {
    if (!running) return;

    const totalFrames = SIMULATION_TOTAL_DURATION_MS / SIMULATION_FRAME_MS;
    const literPerFrame = totalLiters / totalFrames;

    const tick = setInterval(() => {
      setFrameCount((f) => f + 1);
      setLitersPumped((prev) => {
        const next = prev + literPerFrame;
        return next >= totalLiters ? totalLiters : next;
      });
    }, SIMULATION_FRAME_MS);

    return () => clearInterval(tick);
  }, [running, totalLiters]);

  // Stop simulation when total duration is reached
  useEffect(() => {
    const frameTimeMs = frameCount * SIMULATION_FRAME_MS;
    if (running && frameTimeMs >= SIMULATION_TOTAL_DURATION_MS) {
      setRunning(false);
      setDone(true);
    }
  }, [frameCount, running]);

  // Auto-start when ?auto=1 is present (preventing stale session overwrite)
  useEffect(() => {
    if (
      searchParams.get("auto") === "1" &&
      plan &&
      totalLiters > 0 &&
      !running &&
      !done
    ) {
      restoredRef.current = true;
      setRunning(true);
    }
  }, [plan, searchParams, running, done, totalLiters]);

  const handleStart = useCallback(() => {
    if (totalLiters <= 0 || running) return;
    if (savedSession && !restoredRef.current) {
      setFrameCount(savedSession.frameCount);
      setLitersPumped(savedSession.litersPumped);
      setDone(savedSession.done);
      restoredRef.current = true;
    } else if (!savedSession) {
      setFrameCount(0);
      setLitersPumped(0);
      setDone(false);
    }
    setRunning(true);
  }, [totalLiters, running, savedSession]);

  const handleStop = useCallback(() => {
    setRunning(false);
  }, []);

  const seconds = computeElapsedSeconds(frameCount);
  const overallPct = computeOverallProgress(litersPumped, totalLiters);
  const remainingLiters = Math.max(0, totalLiters - litersPumped);

  return {
    plan,
    totalLiters,
    running,
    done,
    seconds,
    litersPumped,
    overallPct,
    remainingLiters,
    farmWellControls,
    handleStart,
    handleStop,
  };
}
