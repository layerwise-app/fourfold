import type { PrintFamily } from '~/prints/types';
import { random, type Random } from './random';
import {
  type Cloth,
  type Fold,
  type Picture,
  SYMMETRY,
  fold,
  legalFolds,
  look,
  spread
} from './rules';
import { openings, solve } from './solver';

/**
 * What a puzzle must pass. Changing a number changes every day that is not in
 * `days.json`, and the days in it after the next `pnpm days`.
 */
export const LIMITS = {
  /** Cells on each side of the cloth. */
  size: 6,
  /** At most this many different best answers. */
  bestAnswers: 3,
  /** Different prints in the picture, counting mirrored ones as the same. */
  prints: 3,
  /** The picture has at least this many cells, */
  cells: 6,
  /** and no side shorter than this. */
  shortSide: 2,
  /** 1 print covers at most this share of the picture. */
  samePrint: 0.6,
  /** No block of 2 by 2 cells (or larger) is all the same print. */
  emptyBlock: 2,
  /** Cells from the front and from the back that must both be seen. */
  eachFace: 1,
  /** Of the 20 possible first folds, this many still fit the outline. */
  openings: 8
} as const;

export type Puzzle = {
  family: PrintFamily;
  cloth: Cloth;
  goal: Picture;
  best: number;
};

export const printsOf = (family: PrintFamily) => [
  ...family.front,
  ...family.back
];

type Pattern = (r: Random, prints: number[]) => (x: number, y: number) => number;

/** Ways to arrange prints on a cloth, as a textile designer would repeat them. */
const patterns: Pattern[] = [
  // Drop repeat: each column starts 1 or more prints lower.
  (r, p) => {
    const drop = 1 + r.int(p.length - 1);
    return (x, y) => p[(y + x * drop) % p.length];
  },
  // Rows that each alternate 2 prints.
  (r, p) => {
    const rows = Array.from({ length: 6 }, (_, i) => {
      const a = i % p.length;
      return [p[a], p[(a + 1 + r.int(p.length - 1)) % p.length]];
    });
    return (x, y) => rows[y % 6][x % 2];
  },
  // Checkerboard: 1 leading print, the others take turns.
  (r, p) => {
    const lead = r.int(2);
    const step = 1 + r.int(2);
    const rest = p.slice(1);
    return (x, y) =>
      (x + y) % 2 === lead
        ? p[0]
        : rest[(Math.floor(x / 2) + y * step) % rest.length];
  },
  // Headscarf: a border around a center.
  (r, p) => {
    const ring = [0, 1, 2].map((i) => [
      p[i % p.length],
      p[(i + 1 + r.int(2)) % p.length]
    ]);
    return (x, y) => {
      const depth = Math.min(x, y, 5 - x, 5 - y);
      return ring[Math.max(0, Math.min(2, depth))][(x + y) % 2];
    };
  },
  // Tossed: no print touches itself.
  (r, p) => {
    const cells: number[] = [];
    for (let i = 0; i < 36; i++) {
      const open = p.filter(
        (k) => (i % 6 === 0 || cells[i - 1] !== k) && (i < 6 || cells[i - 6] !== k)
      );
      cells.push(r.pick(open.length ? open : p));
    }
    return (x, y) => cells[(y % 6) * 6 + (x % 6)];
  }
];

/** How prints face: all the same way, or turned in a regular rhythm. */
const turns: ((x: number, y: number) => number)[] = [
  () => 0,
  (_, y) => y % 2,
  (x) => x % 2,
  (x, y) => (x + y) % 2,
  (x) => (x > 2 ? 1 : 0)
];
/** Backs may also stand on their heads; fronts keep boats the right way up. */
const backTurns = [...turns, (_: number, y: number) => (y % 2) * 2];

export function weave(
  family: PrintFamily,
  r: Random,
  w: number,
  h: number
): Cloth {
  const symmetry = printsOf(family).map((p) => SYMMETRY[p.symmetry]);
  const face = (from: number, count: number, back: boolean) => {
    const numbers = r.shuffle(
      Array.from({ length: count }, (_, i) => from + i)
    );
    const pattern = r.pick(patterns)(r, numbers);
    const turn = r.pick(back ? backTurns : turns);
    const cells: number[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        // Backs are stored as seen through the cloth, so an upright print is
        // mirrored here and looks right once the cloth is turned over.
        const facing = turn(x, y) ^ (back ? 1 : 0);
        cells.push(pattern(x, y) * 4 + facing);
      }
    return cells;
  };
  return {
    w,
    h,
    front: face(0, family.front.length, false),
    back: face(family.front.length, family.back.length, true),
    symmetry
  };
}

/** Is there something to look at, on both faces, with no large empty part? */
export function isInteresting(goal: Picture, fronts: number): boolean {
  const { w, h, cells } = goal;
  if (cells.length < LIMITS.cells || Math.min(w, h) < LIMITS.shortSide)
    return false;
  const counts = new Map<number, number>();
  let back = 0;
  for (const code of cells) {
    const print = code >> 2;
    counts.set(print, (counts.get(print) ?? 0) + 1);
    if (print >= fronts) back++;
  }
  if (counts.size < LIMITS.prints) return false;
  if (back < LIMITS.eachFace || cells.length - back < LIMITS.eachFace)
    return false;
  if (Math.max(...counts.values()) > cells.length * LIMITS.samePrint)
    return false;
  const n = LIMITS.emptyBlock;
  for (let y = 0; y + n <= h; y++)
    for (let x = 0; x + n <= w; x++) {
      let same = true;
      for (let j = 0; j < n && same; j++)
        for (let i = 0; i < n && same; i++)
          same = cells[(y + j) * w + x + i] >> 2 === cells[y * w + x] >> 2;
      if (same) return false;
    }
  return true;
}

/** 1 try: weaves a cloth, folds it at random, and keeps it only if it's good. */
export function attempt(
  family: PrintFamily,
  folds: number,
  seed: string,
  { w = LIMITS.size, h = LIMITS.size, prove = true } = {}
): Puzzle | null {
  const r = random(seed);
  const cloth = weave(family, r, w, h);
  let state = spread(cloth);
  for (let i = 0; i < folds; i++) {
    const open: Fold[] = legalFolds(state).filter((f) => {
      const next = fold(state, f);
      return Math.min(next.w, next.h) >= LIMITS.shortSide;
    });
    if (!open.length) return null;
    state = fold(state, r.pick(open));
  }
  const goal = look(cloth, state);
  const puzzle = { family, cloth, goal, best: folds };
  if (!prove) return puzzle;
  if (!isInteresting(goal, family.front.length)) return null;
  if (openings(cloth, goal, folds) < LIMITS.openings) return null;
  const { best, answers } = solve(cloth, goal, {
    limit: folds,
    keep: LIMITS.bestAnswers + 1
  });
  if (best !== folds || answers.length > LIMITS.bestAnswers) return null;
  return puzzle;
}

/** The first good try, and its number, so it can be rebuilt without proof. */
export function generate(family: PrintFamily, folds: number, seed: string) {
  for (let n = 0; ; n++) {
    const puzzle = attempt(family, folds, `${seed}#${n}`);
    if (puzzle) return { puzzle, n };
  }
}

