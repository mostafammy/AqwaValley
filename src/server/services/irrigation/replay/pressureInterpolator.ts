import { syntheticPressurePa } from "../simulationPhysicsDefaults";

export interface PressurePoint {
  elapsedSeconds: number;
  pressurePa: number;
}

/**
 * Resolves instantaneous pressure (Pa) at `elapsedSeconds` via piecewise-linear
 * interpolation over a sorted pressure time-series, falling back to the
 * deterministic synthetic pressure curve when no series is recorded.
 */
export function resolvePressurePa(params: {
  elapsedSeconds: number;
  pressureSeries?: readonly PressurePoint[];
}): number {
  const series = params.pressureSeries;
  const first = series?.[0];
  if (!series || !first) {
    return syntheticPressurePa(params.elapsedSeconds);
  }

  if (series.length === 1) {
    return first.pressurePa;
  }

  const target = params.elapsedSeconds;
  if (target <= first.elapsedSeconds) {
    return first.pressurePa;
  }

  const last = series[series.length - 1];
  if (!last || target >= last.elapsedSeconds) {
    return last ? last.pressurePa : syntheticPressurePa(target);
  }

  for (let i = 1; i < series.length; i += 1) {
    const right = series[i];
    const left = series[i - 1];
    if (!right || !left) continue;

    if (target <= right.elapsedSeconds) {
      const span = right.elapsedSeconds - left.elapsedSeconds;
      if (span <= 0) return right.pressurePa;
      const t = (target - left.elapsedSeconds) / span;
      return left.pressurePa + t * (right.pressurePa - left.pressurePa);
    }
  }

  return syntheticPressurePa(target);
}
