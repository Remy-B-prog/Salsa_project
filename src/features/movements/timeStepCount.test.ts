import { describe, expect, it } from 'vitest';
import {
  getTimeStepLabel,
  getTimeStepSeriesIndex,
  MAX_TIME_STEPS,
  TIME_STEP_SERIES,
} from './timeStepCount';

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

  it('associates each block of eight positions with its visible series indicator', () => {
    expect(TIME_STEP_SERIES).toEqual(['1er 8', '2eme 8', '3eme 8']);
    expect([1, 8, 9, 16, 17, 24].map(getTimeStepSeriesIndex)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
