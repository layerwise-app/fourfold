/**
 * Days are plain "2027-01-15" text. All arithmetic runs on UTC midnights, so
 * a clock change or a time zone can never add or lose a day. Only `localDay`
 * looks at the player's clock.
 */
export type Day = string;

const MS = 86_400_000;
const pad = (n: number, size = 2) => String(n).padStart(size, '0');

export function localDay(now: Date = new Date()): Day {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const dayNumber = (day: Day) =>
  Math.round(Date.parse(`${day}T00:00:00Z`) / MS);

export const dayFromNumber = (n: number): Day =>
  new Date(n * MS).toISOString().slice(0, 10);

export const addDays = (day: Day, n: number) =>
  dayFromNumber(dayNumber(day) + n);

export const daysBetween = (from: Day, to: Day) =>
  dayNumber(to) - dayNumber(from);

/** 0 is Monday, 6 is Sunday. January 1, 1970 was a Thursday. */
export const weekday = (day: Day) => (((dayNumber(day) + 3) % 7) + 7) % 7;

/** The same number for all days from a Monday to the next Sunday. */
export const weekOf = (day: Day) => Math.floor((dayNumber(day) + 3) / 7);

export function isDay(text: unknown): text is Day {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(text);
}

/** The latest day it can be anywhere on Earth right now (UTC+14). */
export const latestDayOnEarth = (now: number) =>
  new Date(now + 14 * 3_600_000).toISOString().slice(0, 10);

const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options });
  return (day: Day) => f.format(new Date(`${day}T00:00:00Z`));
};

/** Friday, January 15, 2027 */
export const longDay = format({
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});
/** January 15, 2027 */
export const plainDay = format({
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});
/** Friday */
export const weekdayName = format({ weekday: 'long' });
/** January 15 */
export const monthDay = format({ month: 'long', day: 'numeric' });
/** January 2027 */
export const monthName = format({ month: 'long', year: 'numeric' });
