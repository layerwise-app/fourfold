import { config } from '~/config';
import { type Day, addDays, weekOf } from '~/game/calendar';
import { foldsOf } from '~/game/puzzle';
import type { Save } from './save';

export type Numbers = {
  played: number;
  perfect: number;
  current: number;
  longest: number;
  over: number;
};

export type Standing = 'perfect' | 'solved' | 'missed' | 'open' | 'future';

/** The first day this player opened; days before it can't be missed. */
export const startOf = (save: Save): Day | null =>
  Object.values(save.days)
    .map((e) => e.opened)
    .sort()[0] ?? null;

export function standingOf(save: Save, day: Day, today: Day): Standing {
  const best = save.days[day]?.best;
  if (best !== undefined)
    return best.length / 2 <= foldsOf(day) ? 'perfect' : 'solved';
  if (day > today) return 'future';
  const start = startOf(save);
  return start !== null && day >= start && day < today ? 'missed' : 'open';
}

/**
 * A day counts when its cloth was opened on that day, however late it was
 * finished. Each week from Monday to Sunday has free days: missing one keeps
 * the streak but doesn't add to it. Today can't be missed yet.
 */
export function streaks(
  counted: ReadonlySet<Day>,
  today: Day,
  free = config.freeDaysPerWeek
): { current: number; longest: number } {
  const first = [...counted].sort()[0];
  let run = 0;
  let longest = 0;
  let week = NaN;
  let missed = 0;
  for (let day = first; day !== undefined && day <= today; day = addDays(day, 1)) {
    if (weekOf(day) !== week) {
      week = weekOf(day);
      missed = 0;
    }
    if (counted.has(day)) {
      run++;
      longest = Math.max(longest, run);
    } else if (day < today && ++missed > free) run = 0;
  }
  return { current: run, longest };
}

export function numbersOf(save: Save, today: Day): Numbers {
  const counted = new Set<Day>();
  let played = 0;
  let perfect = 0;
  let over = 0;
  for (const [day, entry] of Object.entries(save.days)) {
    if (entry.best === undefined) {
      if (entry.folds) played++;
      continue;
    }
    played++;
    const extra = entry.best.length / 2 - foldsOf(day);
    over += extra;
    if (extra <= 0) perfect++;
    if (entry.opened === day) counted.add(day);
  }
  return { played, perfect, over, ...streaks(counted, today) };
}
