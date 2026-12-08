"use client";

import { useCallback, useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

import { HYDROLOGY_CONSTANTS } from "../forecast-v2-helpers";

/**
 * Synchronizes a month-by-month playback scrubber across the trajectory chart
 * and the aquifer cross-section, respecting prefers-reduced-motion.
 */
export function usePlaybackScrubber(maxIndex: number) {
  const prefersReducedMotion = useReducedMotion();
  const [rawIndex, setRawIndex] = useState(maxIndex);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeIndex = Math.min(maxIndex, Math.max(0, rawIndex));

  useEffect(() => {
    if (!isPlaying || prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setRawIndex((prev) => {
        if (prev >= maxIndex) {
          setIsPlaying(false);
          return maxIndex;
        }
        return prev + 1;
      });
    }, HYDROLOGY_CONSTANTS.PLAYBACK_STEP_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying, maxIndex, prefersReducedMotion]);

  const togglePlay = useCallback(() => {
    if (prefersReducedMotion) return;
    setIsPlaying((prev) => {
      const next = !prev;
      if (next && activeIndex >= maxIndex) {
        setRawIndex(0);
      }
      return next;
    });
  }, [activeIndex, maxIndex, prefersReducedMotion]);

  const scrubTo = useCallback(
    (index: number) => {
      setIsPlaying(false);
      setRawIndex(Math.min(maxIndex, Math.max(0, index)));
    },
    [maxIndex],
  );

  const resetToHorizon = useCallback(() => {
    setIsPlaying(false);
    setRawIndex(maxIndex);
  }, [maxIndex]);

  return {
    activeIndex,
    isPlaying,
    prefersReducedMotion: Boolean(prefersReducedMotion),
    togglePlay,
    scrubTo,
    resetToHorizon,
  };
}
