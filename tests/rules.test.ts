import { describe, expect, it } from 'vitest';
import { random } from '~/game/random';
import {
  type Cloth,
  type Fold,
  compare,
  creases,
  fold,
  foldAll,
  legalFolds,
  look,
  readFolds,
  replay,
  samePicture,
  spread,
  writeFolds
} from '~/game/rules';
import { slowFold, slowLook, start } from './slow';

/** Every cell has its own print on each face, so nothing can hide. */
const plain = (w: number, h: number): Cloth => ({
  w,
  h,
  front: Array.from({ length: w * h }, (_, i) => i * 4),
  back: Array.from({ length: w * h }, (_, i) => (w * h + i) * 4),
  symmetry: Array.from({ length: 2 * w * h }, () => 0)
});
const F = (text: string) => readFolds(text)!;

describe('folding', () => {
  it('mirrors the moving side and shows its back', () => {
    // 0 1 2 / 3 4 5, right column folded left over line 2.
    const top = replay(plain(3, 2), F('R2'))!;
    expect([top.w, top.h]).toEqual([2, 2]);
    expect(top.cells).toEqual([0, (6 + 2) * 4 + 1, 3 * 4, (6 + 5) * 4 + 1]);
  });

  it('shows the front again, turned, after 2 mirrors', () => {
    const top = replay(plain(2, 2), F('L1T1'))!;
    // The bottom layer of the moving part was cell 1, front up: its back shows.
    expect(top.cells).toEqual([(4 + 1) * 4 + 2]);
    // Here the bottom layer was cell 0 with its back up after 1 mirror.
    const twice = replay(plain(3, 2), F('R2T1'))!;
    expect(twice.cells).toEqual([(6 + 0) * 4 + 2, (6 + 1) * 4 + 2]);
    const front = replay(plain(4, 2), F('R1T1'))!;
    expect(front.cells[1]).toBe(2 * 4 + 3);
  });

  it('reaches past the edge of the part it covers', () => {
    const top = replay(plain(4, 1), F('R1'))!;
    expect(top.w).toBe(3);
    expect(top.cells).toEqual([3, 2, 1].map((c) => (4 + c) * 4 + 1));
  });

  it('moves 5 or more layers together and reverses their order', () => {
    const cloth = plain(6, 1);
    expect(foldAll(cloth, F('L3L1L1')).stacks[0]).toHaveLength(6);
    const wide = plain(6, 2);
    const deep = foldAll(wide, F('L3L1L1'));
    expect(deep.stacks.map((s) => s.length)).toEqual([6, 6]);
    const over = fold(deep, F('T1')[0]);
    expect(over.stacks[0]).toEqual([
      ...deep.stacks[1],
      ...[...deep.stacks[0]].reverse().map((layer) => layer ^ 2)
    ]);
  });

  it('agrees with a separate slow version on random folds of both faces', () => {
    const r = random('rules');
    let deepest = 0;
    for (let i = 0; i < 400; i++) {
      const cloth: Cloth = {
        ...plain(2 + r.int(5), 2 + r.int(5)),
        symmetry: Array.from({ length: 80 }, () => r.int(5))
      };
      let state = spread(cloth);
      let pieces = start(cloth);
      while (legalFolds(state).length) {
        const move = r.pick(legalFolds(state));
        state = fold(state, move);
        pieces = slowFold(pieces, move);
        expect(look(cloth, state)).toEqual(slowLook(cloth, pieces));
        deepest = Math.max(deepest, ...state.stacks.map((s) => s.length));
      }
    }
    expect(deepest).toBeGreaterThanOrEqual(30);
  });

  it('refuses lines outside the cloth', () => {
    expect(replay(plain(3, 3), F('L3'))).toBeNull();
    expect(replay(plain(3, 3), F('L2L1L1'))).toBeNull();
    expect(readFolds('L0')).toBeNull();
    expect(readFolds('X2')).toBeNull();
    expect(writeFolds(F('L2B4'))).toBe('L2B4');
  });

  it('does not accept a turned picture', () => {
    const cloth = plain(2, 2);
    const open = look(cloth, spread(cloth));
    const turned = { ...open, cells: [2, 0, 3, 1].map((c) => c * 4) };
    expect(samePicture(open, turned)).toBe(false);
  });
});

describe('undo', () => {
  it('returns the exact cloth, layer by layer', () => {
    const r = random('undo');
    for (let i = 0; i < 200; i++) {
      const cloth = plain(6, 6);
      const states = [spread(cloth)];
      const folds: Fold[] = [];
      for (let k = 0; k < 6; k++) {
        const open = legalFolds(states[k]);
        if (!open.length) break;
        folds.push(r.pick(open));
        states.push(fold(states[k], folds[k]));
      }
      while (folds.length) {
        folds.pop();
        states.pop();
        expect(foldAll(cloth, folds)).toEqual(states[states.length - 1]);
      }
    }
  });
});

describe('comparing with the picture', () => {
  it('finds the picture anywhere on a larger cloth', () => {
    const cloth = plain(4, 4);
    const open = look(cloth, spread(cloth));
    const goal = { w: 2, h: 2, cells: [5, 6, 9, 10].map((c) => c * 4) };
    const match = compare(open, goal);
    expect(match.count).toBe(4);
    expect(match.cells.map((m, i) => (m ? i : -1)).filter((i) => i >= 0)).toEqual([5, 6, 9, 10]);
  });
});

describe('creases', () => {
  it('run through every layer and across the whole cloth', () => {
    const found = creases({ w: 4, h: 2 }, F('L2L1'));
    const lines = found.map((c) => `${c.fold}:${(c.cell % 4) + 1}`);
    expect(new Set(lines)).toEqual(new Set(['0:2', '1:1', '1:3']));
    expect(found).toHaveLength(6);
  });
});
