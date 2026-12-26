import { describe, expect, it } from 'vitest';
import { random } from '~/game/random';
import { type Cloth, fold, legalFolds, look, spread, writeFolds } from '~/game/rules';
import { solve } from '~/game/solver';
import { fullSearch } from './slow';

describe('the solver', () => {
  // 4 groups of 50 cloths. Few prints on purpose: shorter tricks and several
  // best answers must happen, so that finding all of them is really tested.
  it.each([0, 1, 2, 3])('agrees with a slow full search, group %i', { timeout: 60_000 }, (group) => {
    const r = random(`cloths ${group}`);
    let tricks = 0;
    for (let i = 0; i < 50; i++) {
      const [w, h] = [3 + r.int(3), 3 + r.int(3)];
      const prints = 2 + r.int(4);
      const side = () => Array.from({ length: w * h }, () => r.int(prints * 4));
      const cloth: Cloth = {
        w,
        h,
        front: side(),
        back: side(),
        symmetry: Array.from({ length: prints }, () => r.int(5))
      };
      const folds = 1 + r.int(4);
      let state = spread(cloth);
      for (let k = 0; k < folds; k++) {
        const open = legalFolds(state);
        if (open.length) state = fold(state, r.pick(open));
      }
      const goal = look(cloth, state);
      const fast = solve(cloth, goal, { limit: folds, keep: Infinity });
      const slow = fullSearch(cloth, goal, folds);
      expect(fast.best).toBe(slow.best);
      expect(fast.answers.map(writeFolds).sort()).toEqual(slow.answers.map(writeFolds).sort());
      if (slow.best! < folds || slow.answers.length > 1) tricks++;
    }
    expect(tricks).toBeGreaterThan(5);
  });
});
