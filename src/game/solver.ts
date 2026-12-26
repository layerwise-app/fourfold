import {
  type Cloth,
  type Fold,
  type Folded,
  type Picture,
  isAcross,
  settle,
  showsBack,
  spread
} from './rules';

/** Fewest folds that shrink a side from `from` cells to `to` cells. */
function fewest(from: number, to: number): number {
  let n = 0;
  while (from > to) {
    from = Math.ceil(from / 2);
    n++;
  }
  return n;
}

export type Answer = {
  /** Folds in the shortest answers; null when `limit` wasn't enough. */
  best: number | null;
  /** Shortest answers, at most `keep` of them. */
  answers: Fold[][];
};

/**
 * Finds the fewest folds from `from` to the picture by trying 1 fold, then 2,
 * and so on, so a shorter trick can't be missed. The only branches it skips
 * are ones whose outline can't become the picture's outline in time.
 */
export function solve(
  cloth: Cloth,
  goal: Picture,
  {
    limit = 6,
    keep = 4,
    from = spread(cloth)
  }: { limit?: number; keep?: number; from?: Folded } = {}
): Answer {
  const total = from.stacks.reduce((n, s) => n + s.length, 0);
  const side = Math.max(from.w, from.h);
  const area = side * side;

  // What each layer (cell * 4 + turn) shows when it faces up.
  const shows = new Int32Array(cloth.w * cloth.h * 4);
  for (let layer = 0; layer < shows.length; layer++) {
    const face = showsBack(layer) ? cloth.back : cloth.front;
    shows[layer] = settle(face[layer >> 2] ^ (layer & 3), cloth.symmetry);
  }

  // One flat buffer per depth: `starts` marks where each position begins.
  const layers = Array.from({ length: limit + 1 }, () => new Int16Array(total));
  const starts = Array.from(
    { length: limit + 1 },
    () => new Int16Array(area + 1)
  );
  let at = 0;
  from.stacks.forEach((stack, i) => {
    starts[0][i] = at;
    for (const layer of stack) layers[0][at++] = layer;
  });
  starts[0][from.w * from.h] = at;

  const path: Fold[] = [];
  const answers: Fold[][] = [];

  const canReach = (w: number, h: number, left: number) =>
    w >= goal.w &&
    h >= goal.h &&
    fewest(w, goal.w) + fewest(h, goal.h) <= left &&
    w - goal.w + (h - goal.h) >= left;

  function matchesNow(): boolean {
    if (from.w !== goal.w || from.h !== goal.h) return false;
    return from.stacks.every(
      (stack, i) => shows[stack[stack.length - 1]] === goal.cells[i]
    );
  }

  /** Checks the last fold without building it: only tops and bottoms count. */
  function lastFits(depth: number, w: number, h: number, move: Fold): boolean {
    const src = layers[depth];
    const start = starts[depth];
    const across = isAcross(move.side);
    const low = move.side === 'L' || move.side === 'T';
    const size = across ? w : h;
    const { line } = move;
    const shift = low ? line : Math.min(0, 2 * line - size);
    const mirror = across ? 1 : 2;
    for (let y = 0; y < goal.h; y++) {
      for (let x = 0; x < goal.w; x++) {
        const to = (across ? x : y) + shift;
        const back = 2 * line - 1 - to;
        const covered = low ? back >= 0 : back < size;
        const pos = covered ? back : to;
        const i = across ? y * w + pos : pos * w + x;
        const layer = covered ? src[start[i]] ^ mirror : src[start[i + 1] - 1];
        if (shows[layer] !== goal.cells[y * goal.w + x]) return false;
      }
    }
    return true;
  }

  function build(depth: number, w: number, h: number, move: Fold, nw: number, nh: number) {
    const src = layers[depth];
    const start = starts[depth];
    const dst = layers[depth + 1];
    const out = starts[depth + 1];
    const across = isAcross(move.side);
    const low = move.side === 'L' || move.side === 'T';
    const size = across ? w : h;
    const { line } = move;
    const shift = low ? line : Math.min(0, 2 * line - size);
    const mirror = across ? 1 : 2;
    let n = 0;
    for (let y = 0; y < nh; y++) {
      for (let x = 0; x < nw; x++) {
        out[y * nw + x] = n;
        const to = (across ? x : y) + shift;
        const stays = low ? to >= line && to < size : to >= 0 && to < line;
        if (stays) {
          const i = across ? y * w + to : to * w + x;
          for (let k = start[i]; k < start[i + 1]; k++) dst[n++] = src[k];
        }
        const back = 2 * line - 1 - to;
        const covered = low
          ? back >= 0 && back < line
          : back >= line && back < size;
        if (covered) {
          const i = across ? y * w + back : back * w + x;
          for (let k = start[i + 1] - 1; k >= start[i]; k--)
            dst[n++] = src[k] ^ mirror;
        }
      }
    }
    out[nw * nh] = n;
  }

  function search(depth: number, w: number, h: number, left: number) {
    for (let axis = 0; axis < 2; axis++) {
      const size = axis === 0 ? w : h;
      for (let line = 1; line < size; line++) {
        const next = Math.max(line, size - line);
        const nw = axis === 0 ? next : w;
        const nh = axis === 0 ? h : next;
        if (!canReach(nw, nh, left - 1)) continue;
        for (let s = 0; s < 2; s++) {
          const move: Fold = {
            side: axis === 0 ? (s ? 'R' : 'L') : s ? 'B' : 'T',
            line
          };
          path[depth] = move;
          if (left === 1) {
            if (lastFits(depth, w, h, move)) answers.push(path.slice(0, depth + 1));
          } else {
            build(depth, w, h, move, nw, nh);
            search(depth + 1, nw, nh, left - 1);
          }
          if (answers.length >= keep) return;
        }
      }
    }
  }

  if (matchesNow()) return { best: 0, answers: [[]] };
  for (let folds = 1; folds <= limit; folds++) {
    if (!canReach(from.w, from.h, folds)) continue;
    search(0, from.w, from.h, folds);
    if (answers.length) return { best: folds, answers };
  }
  return { best: null, answers: [] };
}

/** How many of the first folds could still lead to this outline in time. */
export function openings(
  cloth: { w: number; h: number },
  goal: { w: number; h: number },
  folds: number
): number {
  let count = 0;
  const fits = (w: number, h: number) =>
    w >= goal.w &&
    h >= goal.h &&
    fewest(w, goal.w) + fewest(h, goal.h) <= folds - 1 &&
    w - goal.w + (h - goal.h) >= folds - 1;
  for (let line = 1; line < cloth.w; line++)
    if (fits(Math.max(line, cloth.w - line), cloth.h)) count += 2;
  for (let line = 1; line < cloth.h; line++)
    if (fits(cloth.w, Math.max(line, cloth.h - line))) count += 2;
  return count;
}
