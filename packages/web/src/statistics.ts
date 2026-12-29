import type { TrainingPoint, TrainingRating } from './types';

const average = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 });
/** 7.25 → "7,3"; 8 → "8"; no data → "—". */
export const formatAverage = (value: number | null) => value === null ? '—' : average.format(value);

export function mean(values: number[]): number | null {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b); const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** The Polish plural form alone, for places that style the number separately. */
export function pluralWord(count: number, one: string, few: string, many: string) {
  const lastTwo = count % 100; const last = count % 10;
  return count === 1 ? one : last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? few : many;
}

/** Polish plural: plural(3, 'ocena', 'oceny', 'ocen') → "3 oceny". */
export const plural = (count: number, one: string, few: string, many: string) => `${count} ${pluralWord(count, one, few, many)}`;

export const entriesWord = (count: number) => pluralWord(count, 'wejście', 'wejścia', 'wejść');
export const elementsWord = (count: number) => pluralWord(count, 'element', 'elementy', 'elementów');
/** "1 wejście", "3 wejścia", "5 wejść". */
export const entriesText = (count: number) => `${count} ${entriesWord(count)}`;
/** "1 wykonanie elementów", "3 wykonania elementów", "5 wykonań elementów". */
export const performedText = (count: number, what = 'elementów') => `${plural(count, 'wykonanie', 'wykonania', 'wykonań')} ${what}`;

/** Totals with averages; only trainings that hold something count (an empty training does not lower the average). */
export function averages(points: Pick<TrainingPoint, 'entries' | 'elements'>[]) {
  const counted = points.filter((point) => point.entries > 0 && point.elements > 0);
  const entries = counted.reduce((sum, point) => sum + point.entries, 0); const elements = counted.reduce((sum, point) => sum + point.elements, 0);
  return { trainings: counted.length, entries, elements, perTraining: counted.length ? elements / counted.length : null, perEntry: entries ? elements / entries : null };
}

export type TrendUnit = 'week' | 'month';
export const trendLength = { week: 8, month: 12 } as const;

// Dates are plain days ("2026-12-28"), so everything is counted in UTC and never shifts with the time zone.
const parse = (date: string) => new Date(`${date}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

/** First day of the week (Monday) or month that holds `date`, moved by `offset` weeks or months. */
export function periodStart(date: string, unit: TrendUnit, offset = 0): string {
  const day = parse(date);
  if (unit === 'month') return iso(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + offset, 1)));
  day.setUTCDate(day.getUTCDate() - weekday(date) + offset * 7);
  return iso(day);
}

/** 0 = Monday … 6 = Sunday. */
export const weekday = (date: string) => (parse(date).getUTCDay() + 6) % 7;

/** Averages in the last weeks or months up to `today`, oldest first, starting from the first one with a training. */
export function trend(points: TrainingPoint[], unit: TrendUnit, today: string) {
  const buckets = Array.from({ length: trendLength[unit] }, (_, index) => {
    const start = periodStart(today, unit, index - trendLength[unit] + 1); const next = periodStart(start, unit, 1);
    const last = parse(next); last.setUTCDate(last.getUTCDate() - 1);
    return { start, end: iso(last), ...averages(points.filter((point) => point.date >= start && point.date < next)) };
  });
  const first = buckets.findIndex((bucket) => bucket.trainings > 0);
  return first < 0 ? [] : buckets.slice(first);
}

export const weekdayNames = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
export const weekdayShort = ['pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.', 'niedz.'];

/** Rating summary: overall, and for each day of the week (Monday first). */
export function ratingSummary(ratings: TrainingRating[]) {
  const values = ratings.map((item) => item.rating);
  return {
    count: values.length, average: mean(values), median: median(values),
    byWeekday: weekdayNames.map((name, index) => {
      const own = ratings.filter((item) => weekday(item.date) === index).map((item) => item.rating);
      return { name, short: weekdayShort[index], count: own.length, average: mean(own), median: median(own) };
    }),
  };
}
