const DAY_IN_MS = 86_400_000;
export const MAX_ANALYTICS_PERIOD_DAYS = 400;

type AnalyticsPeriod = { from: string; to: string };

function utcMidnight(day: string) {
  return new Date(`${day}T00:00:00.000Z`);
}

export function shiftAnalyticsDay(day: string, days: number) {
  return new Date(utcMidnight(day).getTime() + days * DAY_IN_MS)
    .toISOString()
    .slice(0, 10);
}

export function getDefaultAnalyticsPeriod(): AnalyticsPeriod {
  const today = new Date().toISOString().slice(0, 10);
  return { from: shiftAnalyticsDay(today, -29), to: today };
}

export function resolveAnalyticsDay(value: string | null, fallback: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const date = utcMidnight(value);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? fallback
    : value;
}

export function toAnalyticsApiPeriod({ from, to }: AnalyticsPeriod) {
  // The picker includes the final day. The API ends at the next UTC midnight.
  return {
    from: utcMidnight(from).toISOString(),
    to: new Date(utcMidnight(to).getTime() + DAY_IN_MS).toISOString(),
  };
}
