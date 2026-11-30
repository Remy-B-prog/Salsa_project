import { describe, expect, it } from 'vitest';
import { getPreviousRevisionWeekId, getRevisionWeekId, isRevisionWeekId } from './revisionWeek';

describe('revision weeks in Europe/Paris', () => {
  it.each([
    {
      name: 'winter Friday',
      before: '2026-01-09T16:59:00.000Z',
      at: '2026-01-09T17:00:00.000Z',
      previous: '2026-01-02',
      current: '2026-01-09',
    },
    {
      name: 'summer Friday',
      before: '2026-06-05T15:59:00.000Z',
      at: '2026-06-05T16:00:00.000Z',
      previous: '2026-05-29',
      current: '2026-06-05',
    },
    {
      name: 'Friday before the spring clock change',
      before: '2026-03-27T16:59:00.000Z',
      at: '2026-03-27T17:00:00.000Z',
      previous: '2026-03-20',
      current: '2026-03-27',
    },
    {
      name: 'Friday after the spring clock change',
      before: '2026-04-03T15:59:00.000Z',
      at: '2026-04-03T16:00:00.000Z',
      previous: '2026-03-27',
      current: '2026-04-03',
    },
    {
      name: 'Friday after the autumn clock change',
      before: '2026-10-30T16:59:00.000Z',
      at: '2026-10-30T17:00:00.000Z',
      previous: '2026-10-23',
      current: '2026-10-30',
    },
  ])('switches weeks at 18:00 local time on $name', ({ before, at, previous, current }) => {
    expect(getRevisionWeekId(new Date(before))).toBe(previous);
    expect(getRevisionWeekId(new Date(at))).toBe(current);
  });

  it('keeps the same week across a daylight-saving change on Sunday', () => {
    expect(getRevisionWeekId(new Date('2026-03-29T12:00:00.000Z'))).toBe('2026-03-27');
    expect(getRevisionWeekId(new Date('2026-10-25T12:00:00.000Z'))).toBe('2026-10-23');
  });

  it('recognizes only real Friday dates as stored week identifiers', () => {
    expect(isRevisionWeekId('2026-10-23')).toBe(true);
    expect(isRevisionWeekId('2026-10-22')).toBe(false);
    expect(isRevisionWeekId('2026-02-30')).toBe(false);
    expect(isRevisionWeekId('not-a-date')).toBe(false);
  });

  it('identifies only the immediately preceding week across daylight-saving changes', () => {
    expect(getPreviousRevisionWeekId('2026-04-03')).toBe('2026-03-27');
    expect(getPreviousRevisionWeekId('2026-10-30')).toBe('2026-10-23');
  });
});
