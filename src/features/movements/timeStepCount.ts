export const TIMES_PER_CYCLE = 8;
export const TIME_STEP_SERIES = ['1er 8', '2eme 8', '3eme 8'] as const;
export const MAX_TIME_STEPS = TIMES_PER_CYCLE * TIME_STEP_SERIES.length;

export function getTimeStepSeriesIndex(position: number): number {
  return Math.floor((position - 1) / TIMES_PER_CYCLE);
}

export function getTimeStepLabel(position: number): string {
  return `Temps ${((position - 1) % TIMES_PER_CYCLE) + 1}`;
}
