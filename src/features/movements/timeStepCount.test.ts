import { describe, expect, it } from 'vitest';
import { getTimeStepLabel, MAX_TIME_STEPS } from './timeStepCount';

describe('visible count labels for movement descriptions', () => {
  it('supports three successions of eight counts', () => {
    expect(MAX_TIME_STEPS).toBe(24);
    expect(
      Array.from({ length: MAX_TIME_STEPS }, (_, index) => getTimeStepLabel(index + 1)),
    ).toEqual(
      Array.from({ length: 3 }, () =>
        Array.from({ length: 8 }, (_, index) => `Temps ${index + 1}`),
      ).flat(),
    );
  });
});
