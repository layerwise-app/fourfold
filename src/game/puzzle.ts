import { config, foldsByWeekday } from '~/config';
import type { PrintFamily } from '~/prints/types';
import {
  type Day,
  addDays,
  dayNumber,
  daysBetween,
  weekday
} from './calendar';
import table from './days.json';
import { type Puzzle, attempt, generate } from './generator';
import { hash, random } from './random';

/** Days before the same family may come back. */
export const FAMILY_REST = 9;

const families = [...config.families].sort((a, b) => (a.id < b.id ? -1 : 1));
const schedule: PrintFamily[] = [];

/**
 * Walks from the first day, so a day's family depends only on its date and on
 * the families that had started by then. New families never change old days.
 */
export function familyOf(day: Day): PrintFamily {
  const index = daysBetween(config.firstDay, day);
  if (index < 0) throw new RangeError('Before the first day');
  while (schedule.length <= index) {
    const today = addDays(config.firstDay, schedule.length);
    const resting = schedule.slice(-FAMILY_REST);
    const open = families.filter(
      (f) => f.from <= today && !resting.includes(f)
    );
    schedule.push(random(`family ${today}`).pick(open));
  }
  return schedule[index];
}

export const foldsOf = (day: Day) => foldsByWeekday[weekday(day)];

const seedOf = (day: Day) => `fourfold ${day}`;

/** A short number that changes when any cell of the puzzle changes. */
export const fingerprint = ({ cloth, goal, family }: Puzzle) =>
  (
    hash(
      [family.id, cloth.front, cloth.back, goal.w, goal.h, goal.cells].join('|')
    ) % 46656
  )
    .toString(36)
    .padStart(3, '0');

const known = new Map<Day, Puzzle>();

/**
 * The puzzle of a day, from its date alone. `days.json` only remembers which
 * try was the good one; days outside it follow the same rule and search.
 */
export function puzzleOf(day: Day): Puzzle {
  const cached = known.get(day);
  if (cached) return cached;
  const family = familyOf(day);
  const folds = foldsOf(day);
  const entry = table.days[daysBetween(table.from, day)] as string | undefined;
  const puzzle = entry
    ? attempt(family, folds, `${seedOf(day)}#${parseInt(entry.slice(3), 36)}`, {
        prove: false
      })!
    : searchDay(day).puzzle;
  known.set(day, puzzle);
  return puzzle;
}

export const searchDay = (day: Day) =>
  generate(familyOf(day), foldsOf(day), seedOf(day));

/** Cloth number 1 hung on the first day. */
export const clothNumber = (day: Day) =>
  dayNumber(day) - dayNumber(config.firstDay) + 1;

export const isPlayable = (day: Day, today: Day) =>
  day >= config.firstDay && day <= today;

