import { describe, expect, it, vi } from 'vitest';
import type { Movement } from '../movements/model';
import { drawWeeklyMovementIds } from './drawWeeklyMovements';

function movement(id: string, revisionScore?: Movement['revisionScore']): Movement {
  return {
    id,
    name: id,
    level: 1,
    notes: 'Keep the rhythm.',
    schemaImagePaths: [],
    createdAt: '2026-10-23T12:00:00.000Z',
    ...(revisionScore === undefined ? {} : { revisionScore }),
  };
}

describe('weekly movement draw', () => {
  it.each([
    { roll: 0.1, expected: 'needs-practice' },
    { roll: 0.6, expected: 'improving' },
    { roll: 0.95, expected: 'mastered' },
  ])(
    'selects $expected first at random value $roll using weights 5, 3 and 1',
    ({ roll, expected }) => {
      const candidates = [
        movement('needs-practice', 1),
        movement('improving', 3),
        movement('mastered', 5),
      ];
      const random = vi.fn().mockReturnValueOnce(roll).mockReturnValue(0);

      const selected = drawWeeklyMovementIds(candidates, [], random);

      expect(selected[0]).toBe(expected);
      expect(selected).toHaveLength(3);
      expect(new Set(selected).size).toBe(3);
      expect(random).toHaveBeenCalledTimes(3);
    },
  );

  it('treats a movement without a stored score as score 1 and ignores level or mastery', () => {
    const neverRated = {
      ...movement('never-rated'),
      level: 4 as const,
      mastery: 'maitrisé' as const,
    };
    const rated = { ...movement('rated', 5), level: 1 as const, mastery: 'A apprendre' as const };

    expect(drawWeeklyMovementIds([rated, neverRated], [], () => 0.5)[0]).toBe('never-rated');
    expect(drawWeeklyMovementIds([neverRated, rated], [], () => 0.5)[0]).toBe('never-rated');
  });

  it('excludes the previous week before drawing and returns all remaining movements if fewer than ten', () => {
    const candidates = Array.from({ length: 15 }, (_, index) => movement(`move-${index + 1}`, 1));
    const previousWeek = candidates.slice(0, 10).map(({ id }) => id);

    const selected = drawWeeklyMovementIds(candidates, previousWeek, () => 0);

    expect(selected).toEqual(['move-11', 'move-12', 'move-13', 'move-14', 'move-15']);
    expect(candidates).toHaveLength(15);
    expect(previousWeek).toHaveLength(10);
    expect(drawWeeklyMovementIds(candidates.slice(0, 10), previousWeek, () => 0)).toEqual([]);
    expect(drawWeeklyMovementIds(candidates.slice(0, 10), [], () => 0)).toHaveLength(10);
  });

  it('draws at most ten distinct ids without changing the source movements', () => {
    const candidates = Array.from({ length: 12 }, (_, index) => movement(`move-${index + 1}`));
    candidates.push({ ...candidates[0] });

    const selected = drawWeeklyMovementIds(candidates, [], () => 0);

    expect(selected).toEqual(candidates.slice(0, 10).map(({ id }) => id));
    expect(new Set(selected).size).toBe(10);
    expect(candidates).toHaveLength(13);
  });

  it('uses updated weights after each selected movement is removed', () => {
    const candidates = [movement('low', 1), movement('medium', 3), movement('high', 5)];
    const random = vi.fn().mockReturnValueOnce(0.6).mockReturnValueOnce(0.2).mockReturnValue(0);

    expect(drawWeeklyMovementIds(candidates, [], random)).toEqual(['medium', 'low', 'high']);
  });

  it.each([-0.1, 1, Number.NaN])('rejects an invalid injected random value %s', (value) => {
    expect(() => drawWeeklyMovementIds([movement('first')], [], () => value)).toThrow(RangeError);
  });
});
