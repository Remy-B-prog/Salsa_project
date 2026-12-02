export const TIMES_PER_CYCLE = 8;
export const MAX_TIME_STEPS = 24;

export function getTimeStepLabel(position: number): string {
  return `Temps ${((position - 1) % TIMES_PER_CYCLE) + 1}`;
}
