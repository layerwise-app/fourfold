import { describe, expect, it } from 'vitest';
import { addDays } from '~/game/calendar';
import { puzzleOf } from '~/game/puzzle';
import { writeFolds, readFolds, legalFolds } from '~/game/rules';
import { creaseMark, shareText } from '~/game/share';
import { solve } from '~/game/solver';
import { numbersOf, standingOf, streaks } from '~/state/numbers';
import { DamagedFile, type Save, freshSave, mergeSaves, readSave, writeSave } from '~/state/save';

const answer = (day: string) => {
  const { cloth, goal } = puzzleOf(day);
  return writeFolds(solve(cloth, goal).answers[0]);
};
const finished = (day: string, opened = day) => ({
  opened, folds: answer(day), first: answer(day), best: answer(day), hints: 0
});
const span = (from: string, count: number) => Array.from({ length: count }, (_, i) => addDays(from, i));

describe('streaks', () => {
  it('count days in a row, and today is not missed yet', () => {
    const days = new Set(span('2027-01-04', 5));
    expect(streaks(days, '2027-01-08')).toEqual({ current: 5, longest: 5 });
    expect(streaks(days, '2027-01-09')).toEqual({ current: 5, longest: 5 });
  });

  it('forgive 1 missed day from Monday to Sunday, without counting it', () => {
    // Monday to Sunday, Wednesday missed.
    const days = new Set(span('2027-01-04', 7).filter((d) => d !== '2027-01-06'));
    expect(streaks(days, '2027-01-10')).toEqual({ current: 6, longest: 6 });
    days.delete('2027-01-08');
    expect(streaks(days, '2027-01-10')).toEqual({ current: 2, longest: 3 });
  });

  it('give a new free day every Monday', () => {
    // Sunday January 10 and Monday January 11 are in different weeks.
    const days = new Set(span('2027-01-04', 14).filter((d) => d !== '2027-01-10' && d !== '2027-01-11'));
    expect(streaks(days, '2027-01-17').current).toBe(12);
  });

  it('do not break when the clocks change', () => {
    const days = new Set(span('2027-03-08', 14));
    expect(streaks(days, '2027-03-21')).toEqual({ current: 14, longest: 14 });
    const fall = new Set(span('2027-10-25', 14));
    expect(streaks(fall, '2027-11-07').current).toBe(14);
  });

  it('count a cloth opened before midnight and finished after it', () => {
    const save: Save = { ...freshSave(), days: {
      '2027-01-04': finished('2027-01-04'),
      // Finished on January 6, but opened on its own day.
      '2027-01-05': finished('2027-01-05')
    } };
    expect(numbersOf(save, '2027-01-06').current).toBe(2);
  });

  it('do not grow from the archive', () => {
    const save: Save = { ...freshSave(), days: {
      '2027-01-05': finished('2027-01-05'),
      '2027-01-04': finished('2027-01-04', '2027-01-05')
    } };
    const numbers = numbersOf(save, '2027-01-05');
    expect(numbers).toMatchObject({ played: 2, perfect: 2, current: 1, over: 0 });
    expect(standingOf(save, '2027-01-04', '2027-01-05')).toBe('perfect');
    expect(standingOf(save, '2027-01-03', '2027-01-05')).toBe('open');
  });

  it('call a day missed only after the player has started', () => {
    const save: Save = { ...freshSave(), days: { '2027-01-05': finished('2027-01-05') } };
    expect(standingOf(save, '2027-01-06', '2027-01-07')).toBe('missed');
    expect(standingOf(save, '2027-01-07', '2027-01-07')).toBe('open');
    expect(standingOf(save, '2027-01-08', '2027-01-07')).toBe('future');
    expect(standingOf(freshSave(), '2027-01-06', '2027-01-07')).toBe('open');
  });
});

describe('saves', () => {
  const save: Save = { ...freshSave(), lesson: true, days: {
    '2027-01-04': finished('2027-01-04'),
    '2027-01-05': { opened: '2027-01-05', folds: 'L2', hints: 1 }
  } };

  it('come back the same', () => {
    expect(readSave(writeSave(save))).toEqual(save);
  });

  it('refuse a damaged file', () => {
    const text = writeSave(save);
    const change = (edit: (raw: any) => void) => {
      const raw = JSON.parse(text);
      edit(raw);
      return JSON.stringify(raw);
    };
    const damaged = [
      '',
      'hello',
      '[]',
      'null',
      text.slice(0, -20),
      change((r) => delete r.app),
      change((r) => (r.version = 9)),
      change((r) => (r.days = [])),
      change((r) => (r.sound = 'yes')),
      change((r) => (r.days['2027-01-04'].best = 'L1')),
      change((r) => (r.days['2027-01-04'].best = 5)),
      change((r) => delete r.days['2027-01-04'].first),
      change((r) => (r.days['2027-01-05'].folds = 'L9L9')),
      change((r) => (r.days['2027-01-05'].hints = -1)),
      change((r) => (r.days['2027-01-05'].opened = '2027-02-31')),
      change((r) => (r.days['2027-13-05'] = r.days['2027-01-05'])),
      change((r) => (r.days['__proto__x'] = {}))
    ];
    for (const file of damaged) expect(() => readSave(file), file.slice(0, 60)).toThrow(DamagedFile);
  });

  it('merge and keep the better result', () => {
    const here = freshSave();
    here.days['2027-01-05'] = finished('2027-01-05');
    const merged = mergeSaves(here, save);
    expect(merged.days['2027-01-05'].best).toBe(answer('2027-01-05'));
    expect(merged.days['2027-01-05'].hints).toBe(1);
    expect(merged.days['2027-01-04']).toEqual(save.days['2027-01-04']);
    expect(here.days['2027-01-04']).toBeUndefined();
  });
});

describe('sharing', () => {
  it('draws the same marks for many different answers', () => {
    const day = '2027-01-16';
    const best = readFolds(answer(day))!;
    const seen = JSON.stringify(creaseMark(best, day));
    // Other lines, other sides, and another order give the same drawing.
    const other = best.map((f) => ({ line: 6 - f.line, side: ({ L: 'R', R: 'L', T: 'B', B: 'T' } as const)[f.side] }));
    expect(JSON.stringify(creaseMark(other, day))).toBe(seen);
    expect(JSON.stringify(creaseMark([...best].reverse(), day))).toBe(seen);
  });

  it('never puts folds in the text', () => {
    const text = shareText('2027-01-16', 6, 5, 1, 'https://example.com/day/2027-01-16');
    expect(text).toBe('Fourfold\nSaturday, January 16, 2027\n6 folds, 1 over the best (1 hint)\nhttps://example.com/day/2027-01-16');
    for (const f of legalFolds({ w: 6, h: 6 })) expect(text).not.toContain(writeFolds([f]));
  });
});
