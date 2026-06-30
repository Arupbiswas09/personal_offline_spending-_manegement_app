/**
 * date.ts — timezone-safe date helpers (architecture.md §6.2).
 *
 * All timestamps in the app are stored as unix-MILLISECONDS integers (`Ms`).
 * Display and month-bucketing go through these helpers so month boundaries are
 * consistent between SQL (`strftime`) and JS, and the app is timezone-safe
 * (operations use the device's local zone, which matches how a user thinks
 * about "this month").
 */
import {
  startOfDay as dfStartOfDay,
  startOfMonth as dfStartOfMonth,
  endOfMonth as dfEndOfMonth,
  addMonths as dfAddMonths,
  addDays as dfAddDays,
  addYears as dfAddYears,
  getDaysInMonth as dfGetDaysInMonth,
  isSameMonth as dfIsSameMonth,
  isSameDay as dfIsSameDay,
  format as dfFormat,
} from 'date-fns';

export type Ms = number; // unix-ms integer

export function now(): Ms {
  return Date.now();
}

/** 'YYYY-MM' month key in device-local time (stable, used as a budget key). */
export function monthKey(ms: Ms): string {
  return dfFormat(new Date(ms), 'yyyy-MM');
}

export function startOfDay(ms: Ms): Ms {
  return dfStartOfDay(new Date(ms)).getTime();
}

export function startOfMonth(ms: Ms): Ms {
  return dfStartOfMonth(new Date(ms)).getTime();
}

export function endOfMonth(ms: Ms): Ms {
  return dfEndOfMonth(new Date(ms)).getTime();
}

/** Calendar-correct month add: Jan 31 + 1 month → Feb 28/29. */
export function addMonths(ms: Ms, n: number): Ms {
  return dfAddMonths(new Date(ms), n).getTime();
}

export function addDays(ms: Ms, n: number): Ms {
  return dfAddDays(new Date(ms), n).getTime();
}

export function addYears(ms: Ms, n: number): Ms {
  return dfAddYears(new Date(ms), n).getTime();
}

export function isSameMonth(a: Ms, b: Ms): boolean {
  return dfIsSameMonth(new Date(a), new Date(b));
}

export function isSameDay(a: Ms, b: Ms): boolean {
  return dfIsSameDay(new Date(a), new Date(b));
}

/**
 * Clamp a day-of-month to a valid day for the given month.
 * e.g. a "31st" recurring rule clamps to Feb 28 (or 29 in a leap year), Apr 30.
 * `month1to12` is 1-based (1 = January).
 */
export function clampDayOfMonth(year: number, month1to12: number, day: number): number {
  const daysInMonth = dfGetDaysInMonth(new Date(year, month1to12 - 1, 1));
  return Math.min(Math.max(day, 1), daysInMonth);
}

/** Locale-light display formatting. */
export function formatDate(ms: Ms, fmt: 'short' | 'long' | 'time' = 'short'): string {
  const d = new Date(ms);
  switch (fmt) {
    case 'long':
      return dfFormat(d, 'EEEE, d MMMM yyyy');
    case 'time':
      return dfFormat(d, 'd MMM yyyy, h:mm a');
    case 'short':
    default:
      return dfFormat(d, 'd MMM yyyy');
  }
}

/** First-day-of-month ms for a 'YYYY-MM' key (local). */
export function monthKeyToStartMs(key: string): Ms {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) throw new Error(`Invalid month key: "${key}"`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) throw new Error(`Invalid month key: "${key}"`);
  return new Date(year, month - 1, 1).getTime();
}

/** The 'YYYY-MM' key for the month preceding the given key. */
export function prevMonthKey(key: string): string {
  return monthKey(addMonths(monthKeyToStartMs(key), -1));
}

/** The 'YYYY-MM' key for the month following the given key. */
export function nextMonthKey(key: string): string {
  return monthKey(addMonths(monthKeyToStartMs(key), 1));
}
