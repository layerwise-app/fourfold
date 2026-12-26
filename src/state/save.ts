import { config } from '~/config';
import { type Day, isDay } from '~/game/calendar';
import { puzzleOf } from '~/game/puzzle';
import { type Fold, readFolds, replay, samePicture } from '~/game/rules';

/** 1 day in the browser. Folds are text such as "L2B4". */
export type Entry = {
  /** The player's date when this cloth was first opened. */
  opened: Day;
  /** Folds on the table right now. */
  folds: string;
  /** The first finish; this is what the server counts. */
  first?: string;
  /** The finish with the fewest folds. */
  best?: string;
  hints: number;
  /** A random ID for this day only, so days can't be linked to each other. */
  id?: string;
  sent?: boolean;
};

export type Save = {
  app: 'fourfold';
  version: 1;
  lesson: boolean;
  sound: boolean;
  contrast: boolean;
  days: Record<Day, Entry>;
};

export const freshSave = (): Save => ({
  app: 'fourfold',
  version: 1,
  lesson: false,
  sound: true,
  contrast: false,
  days: {}
});

export function solves(day: Day, folds: readonly Fold[]): boolean {
  const { cloth, goal } = puzzleOf(day);
  const top = replay(cloth, folds);
  return top !== null && samePicture(top, goal);
}

export class DamagedFile extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Reads a save and checks everything in it; throws on the first problem. */
export function readSave(text: string): Save {
  const fail = (why: string): never => {
    throw new DamagedFile(why);
  };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail('It is not a Fourfold file.');
  }
  if (!isObject(raw) || raw.app !== 'fourfold' || !isObject(raw.days))
    return fail('It is not a Fourfold file.');
  if (raw.version !== 1) return fail('It comes from a different version.');
  const save = freshSave();
  for (const key of ['lesson', 'sound', 'contrast'] as const) {
    const value = raw[key];
    if (typeof value !== 'boolean') return fail('A setting is damaged.');
    save[key] = value;
  }
  for (const [day, entry] of Object.entries(raw.days)) {
    const bad = () => fail(`The entry for ${day} is damaged.`);
    if (!isDay(day) || day < config.firstDay || !isObject(entry)) return bad();
    const { opened, folds, first, best, hints, id, sent } = entry;
    if (!isDay(opened) || opened < day || typeof folds !== 'string') return bad();
    if (!Number.isInteger(hints) || (hints as number) < 0 || (hints as number) > config.hints)
      return bad();
    if ((first === undefined) !== (best === undefined)) return bad();
    const now = readFolds(folds);
    if (!now || !replay(puzzleOf(day).cloth, now)) return bad();
    for (const answer of [first, best]) {
      if (answer === undefined) continue;
      const moves = typeof answer === 'string' ? readFolds(answer) : null;
      if (!moves || !solves(day, moves)) return bad();
    }
    if (id !== undefined && (typeof id !== 'string' || id.length > 64)) return bad();
    save.days[day] = {
      opened,
      folds,
      hints: hints as number,
      ...(first !== undefined && { first: first as string, best: best as string }),
      ...(id !== undefined && { id: id as string }),
      ...(sent === true && { sent })
    };
  }
  return save;
}

export const writeSave = (save: Save) => JSON.stringify(save);

/** Joins an imported file with what is here and keeps the better result. */
export function mergeSaves(here: Save, file: Save): Save {
  const days = { ...here.days };
  for (const [day, theirs] of Object.entries(file.days)) {
    const ours = days[day];
    if (!ours) {
      days[day] = theirs;
      continue;
    }
    const best = [ours.best, theirs.best]
      .filter((b) => b !== undefined)
      .sort((a, b) => a.length - b.length)[0];
    days[day] = {
      ...ours,
      opened: ours.opened < theirs.opened ? ours.opened : theirs.opened,
      hints: Math.max(ours.hints, theirs.hints),
      first: ours.first ?? theirs.first,
      best,
      sent: ours.sent || theirs.sent,
      id: ours.id ?? theirs.id
    };
  }
  return { ...here, lesson: here.lesson || file.lesson, days };
}
