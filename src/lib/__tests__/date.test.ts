import {
  now,
  monthKey,
  startOfMonth,
  endOfMonth,
  addMonths,
  addDays,
  clampDayOfMonth,
  monthKeyToStartMs,
  prevMonthKey,
  nextMonthKey,
  isSameMonth,
  isSameDay,
  formatDate,
} from '../date';

// Helpers build LOCAL-time dates so assertions are timezone-independent.
const ms = (y: number, m1to12: number, d: number, h = 0, min = 0) =>
  new Date(y, m1to12 - 1, d, h, min).getTime();

describe('date.now', () => {
  it('returns a number timestamp', () => {
    expect(typeof now()).toBe('number');
  });
});

describe('date.monthKey', () => {
  it('returns YYYY-MM in local time', () => {
    expect(monthKey(ms(2026, 6, 30))).toBe('2026-06');
    expect(monthKey(ms(2026, 1, 1))).toBe('2026-01');
    expect(monthKey(ms(2026, 12, 31, 23, 59))).toBe('2026-12');
  });
});

describe('date.startOfMonth / endOfMonth', () => {
  it('snaps to first instant of the month', () => {
    expect(startOfMonth(ms(2026, 6, 15, 10, 30))).toBe(ms(2026, 6, 1, 0, 0));
  });

  it('snaps to last day of the month', () => {
    const eom = new Date(endOfMonth(ms(2026, 6, 15)));
    expect(eom.getDate()).toBe(30); // June has 30 days
    expect(eom.getMonth()).toBe(5); // still June
  });
});

describe('date.addMonths (calendar-correct)', () => {
  it('clamps Jan 31 + 1 month to Feb 28 in a non-leap year', () => {
    const r = new Date(addMonths(ms(2026, 1, 31), 1));
    expect(r.getMonth()).toBe(1); // February
    expect(r.getDate()).toBe(28);
  });

  it('clamps Jan 31 + 1 month to Feb 29 in a leap year', () => {
    const r = new Date(addMonths(ms(2024, 1, 31), 1));
    expect(r.getDate()).toBe(29);
  });

  it('subtracts months too', () => {
    expect(monthKey(addMonths(ms(2026, 1, 15), -1))).toBe('2025-12');
  });
});

describe('date.addDays', () => {
  it('adds days across a month boundary', () => {
    const r = new Date(addDays(ms(2026, 1, 30), 5));
    expect(r.getMonth()).toBe(1); // February
    expect(r.getDate()).toBe(4);
  });
});

describe('date.clampDayOfMonth', () => {
  it('clamps day 31 to the real last day', () => {
    expect(clampDayOfMonth(2026, 2, 31)).toBe(28); // Feb 2026
    expect(clampDayOfMonth(2024, 2, 31)).toBe(29); // Feb 2024 (leap)
    expect(clampDayOfMonth(2026, 4, 31)).toBe(30); // April
  });

  it('passes valid days through and floors at 1', () => {
    expect(clampDayOfMonth(2026, 1, 15)).toBe(15);
    expect(clampDayOfMonth(2026, 1, 0)).toBe(1);
  });
});

describe('date month-key helpers', () => {
  it('monthKeyToStartMs returns first day of month', () => {
    expect(monthKeyToStartMs('2026-06')).toBe(ms(2026, 6, 1));
  });

  it('rejects invalid month keys', () => {
    expect(() => monthKeyToStartMs('2026-13')).toThrow();
    expect(() => monthKeyToStartMs('nope')).toThrow();
  });

  it('prev/next month keys roll the year over', () => {
    expect(prevMonthKey('2026-01')).toBe('2025-12');
    expect(nextMonthKey('2026-12')).toBe('2027-01');
  });
});

describe('date comparisons & formatting', () => {
  it('isSameMonth / isSameDay', () => {
    expect(isSameMonth(ms(2026, 6, 1), ms(2026, 6, 30))).toBe(true);
    expect(isSameMonth(ms(2026, 6, 30), ms(2026, 7, 1))).toBe(false);
    expect(isSameDay(ms(2026, 6, 15, 1), ms(2026, 6, 15, 23))).toBe(true);
  });

  it('formatDate produces readable strings', () => {
    expect(formatDate(ms(2026, 6, 30), 'short')).toContain('2026');
    expect(formatDate(ms(2026, 6, 30), 'long')).toContain('June');
  });
});
