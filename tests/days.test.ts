import { afterEach, describe, expect, it, vi } from 'vitest';
import { config } from '~/config';
import { addDays, dayNumber, isDay, latestDayOnEarth, localDay, longDay, weekday } from '~/game/calendar';
import table from '~/game/days.json';
import { LIMITS, isInteresting } from '~/game/generator';
import { FAMILY_REST, familyOf, fingerprint, foldsOf, puzzleOf, searchDay } from '~/game/puzzle';
import { replay, samePicture } from '~/game/rules';
import { openings, solve } from '~/game/solver';

const zone = process.env.TZ;
afterEach(() => {
  process.env.TZ = zone;
  if (zone === undefined) delete process.env.TZ;
  vi.resetModules();
});

const all = table.days.map((entry, i) => ({ day: addDays(table.from, i), entry }));

describe('the 730 days', () => {
  it('cover 365 days on each side of January 1, 2027', () => {
    expect(all).toHaveLength(730);
    expect(dayNumber('2027-01-01') - dayNumber(all[0].day)).toBe(365);
    expect(all[729].day).toBe('2027-12-31');
  });

  it('can all be solved in exactly their number of folds and never in fewer', { timeout: 60_000 }, () => {
    for (const { day, entry } of all) {
      const puzzle = puzzleOf(day);
      expect(fingerprint(puzzle), day).toBe(entry.slice(0, 3));
      const { best, answers } = solve(puzzle.cloth, puzzle.goal, { limit: 6, keep: 4 });
      expect(best, day).toBe(foldsOf(day));
      expect(answers.length, day).toBeLessThanOrEqual(LIMITS.bestAnswers);
      for (const answer of answers)
        expect(samePicture(replay(puzzle.cloth, answer)!, puzzle.goal)).toBe(true);
      expect(isInteresting(puzzle.goal, puzzle.family.front.length), day).toBe(true);
      expect(openings(puzzle.cloth, puzzle.goal, puzzle.best)).toBeGreaterThanOrEqual(LIMITS.openings);
    }
  });

  it('get harder through the week', () => {
    expect(weekday('2027-01-04')).toBe(0);
    const week = Array.from({ length: 7 }, (_, i) => foldsOf(addDays('2027-01-04', i)));
    expect(week).toEqual([2, 3, 3, 4, 4, 5, 5]);
  });

  it('never repeat a print family within 9 days', () => {
    all.forEach(({ day }, i) => {
      const before = all.slice(Math.max(0, i - FAMILY_REST), i).map((d) => familyOf(d.day).id);
      expect(before).not.toContain(familyOf(day).id);
    });
  });

  it('go on by the same rule after the file ends', () => {
    const day = '2028-03-04';
    expect(fingerprint(puzzleOf(day))).toBe(fingerprint(searchDay(day).puzzle));
    expect(puzzleOf(day).best).toBe(5);
  });

  it('keep old days when a new family starts later', async () => {
    const before = all.slice(0, 200).map(({ day }) => familyOf(day).id);
    vi.resetModules();
    const { config: next } = await import('~/config');
    next.families.push({ ...config.families[0], id: 'aaa', from: '2026-07-01' });
    const puzzle = await import('~/game/puzzle');
    const after = all.slice(0, 200).map(({ day }) => puzzle.familyOf(day).id);
    const start = dayNumber('2026-07-01') - dayNumber(table.from);
    expect(after.slice(0, start)).toEqual(before.slice(0, start));
    expect(after.slice(start)).toContain('aaa');
  });
});

describe('dates', () => {
  const zones = ['Pacific/Kiritimati', 'Asia/Tokyo', 'Asia/Kathmandu', 'UTC', 'America/New_York', 'Pacific/Pago_Pago'];

  it('give the same puzzle in every time zone', async () => {
    const days = all.filter((_, i) => i % 41 === 0).map((d) => d.day);
    const seen = new Set<string>();
    for (const tz of zones) {
      process.env.TZ = tz;
      vi.resetModules();
      const puzzle = await import('~/game/puzzle');
      seen.add(days.map((d) => puzzle.fingerprint(puzzle.puzzleOf(d))).join() + longDay('2027-01-15'));
    }
    expect(seen.size).toBe(1);
    expect(longDay('2027-01-15')).toBe('Friday, January 15, 2027');
  });

  it('change at midnight where the player is', () => {
    const now = new Date('2027-01-15T11:00:00Z');
    const seen = zones.map((tz) => {
      process.env.TZ = tz;
      return localDay(now);
    });
    expect(seen).toEqual(['2027-01-16', '2027-01-15', '2027-01-15', '2027-01-15', '2027-01-15', '2027-01-15']);
    expect(latestDayOnEarth(now.getTime())).toBe('2027-01-16');
  });

  it('move by exactly 1 day across a clock change', () => {
    for (const [tz, noon] of [
      ['America/New_York', '2027-03-13T17:00:00Z'],
      ['Europe/Berlin', '2027-10-30T10:00:00Z']
    ]) {
      process.env.TZ = tz;
      const seen: string[] = [];
      for (let h = 0; h < 72; h++) {
        const day = localDay(new Date(Date.parse(noon) + h * 3_600_000));
        if (seen.at(-1) !== day) seen.push(day);
      }
      expect(seen).toEqual(seen.map((_, i) => addDays(seen[0], i)));
      expect(seen).toHaveLength(4);
    }
  });

  it('reject dates that do not exist', () => {
    expect(isDay('2027-02-29')).toBe(false);
    expect(isDay('2027-1-5')).toBe(false);
    expect(isDay('2028-02-29')).toBe(true);
  });
});
