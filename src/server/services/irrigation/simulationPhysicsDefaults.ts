export const INITIAL_WATER_LEVEL_M = 1;
export const INITIAL_WATER_DEBT_M3 = 0;
export const NOMINAL_PRESSURE_PA = 200_000;
export const PRESSURE_MODULATION_AMPLITUDE_PA = 10_000;
export const PRESSURE_MODULATION_PERIOD_RAD_S = 300;
export const MAX_PRESSURE_MULTIPLIER = 1.2;

export function syntheticPressurePa(elapsedSeconds: number): number {
  return (
    NOMINAL_PRESSURE_PA +
    Math.sin(elapsedSeconds / PRESSURE_MODULATION_PERIOD_RAD_S) *
      PRESSURE_MODULATION_AMPLITUDE_PA
  );
}
