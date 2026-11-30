const parisDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

export function getRevisionWeekId(now: Date): string {
  const parts = Object.fromEntries(
    parisDateFormatter.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  const localDate = new Date(
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
  );
  let daysSinceFriday = (localDate.getUTCDay() + 2) % 7;

  if (daysSinceFriday === 0 && Number(parts.hour) < 18) {
    daysSinceFriday = 7;
  }

  localDate.setUTCDate(localDate.getUTCDate() - daysSinceFriday);
  return localDate.toISOString().slice(0, 10);
}

export function isRevisionWeekId(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    date.getUTCDay() === 5
  );
}

export function getPreviousRevisionWeekId(weekId: string): string {
  const previous = new Date(`${weekId}T00:00:00.000Z`);
  previous.setUTCDate(previous.getUTCDate() - 7);
  return previous.toISOString().slice(0, 10);
}
