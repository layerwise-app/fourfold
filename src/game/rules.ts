/**
 * The rules of Fourfold. No drawing, no dates, no storage: the game, the
 * solver, the server, and the tests all import this file.
 *
 * A cloth is a grid of cells, printed on both faces. A fold picks a grid line
 * and a side; every layer on that side is mirrored over the line and lands on
 * top with its other face showing. It may reach past the edge of the part it
 * covers. What counts is the visible top, wherever it lies on the table, the
 * right way up: turning it by 90 or 180 degrees does NOT count as a match.
 */

/** Which side moves: Left, Right, Top, or Bottom. */
export type Side = 'L' | 'R' | 'T' | 'B';

/** `line` counts grid lines from the left or top edge of the folded cloth. */
export type Fold = { side: Side; line: number };

/** Mirror bits of a print: 1 = mirrored left to right, 2 = top to bottom. */
export type Turn = 0 | 1 | 2 | 3;

/** Which mirrored versions of a print look the same as the original. */
export const SYMMETRY = {
  none: 0,
  /** Same when mirrored left to right. */
  sides: 1,
  /** Same when mirrored top to bottom. */
  ends: 2,
  /** Same in every mirror. */
  all: 3,
  /** Same only when turned by 180 degrees. */
  turn: 4
} as const;
export type SymmetryName = keyof typeof SYMMETRY;

/**
 * A printed cell is `print * 4 + turn`. Backs are stored as seen through the
 * cloth from the front, so one mirror rule covers both faces.
 */
export type Cloth = {
  w: number;
  h: number;
  front: readonly number[];
  back: readonly number[];
  /** Symmetry of each print, by print number. */
  symmetry: readonly number[];
};

/** The visible top: what a picture shows and what the player must reach. */
export type Picture = { w: number; h: number; cells: readonly number[] };

/**
 * The folded cloth. Each position holds its layers from bottom to top, and a
 * layer is `cell * 4 + turn`, where turn says how that cell is mirrored now.
 * One mirror shows the back; 2 show the front again.
 */
export type Folded = {
  w: number;
  h: number;
  stacks: readonly (readonly number[])[];
};

export function spread(cloth: { w: number; h: number }): Folded {
  return {
    w: cloth.w,
    h: cloth.h,
    stacks: Array.from({ length: cloth.w * cloth.h }, (_, cell) => [cell * 4])
  };
}

export const isAcross = (side: Side) => side === 'L' || side === 'R';

export function canFold(state: Folded, fold: Fold): boolean {
  const size = isAcross(fold.side) ? state.w : state.h;
  return Number.isInteger(fold.line) && fold.line > 0 && fold.line < size;
}

/** How far the new left/top edge moves, in cells (never positive). */
export function edgeShift(state: Folded, { side, line }: Fold): number {
  if (side === 'L' || side === 'T') return line;
  const size = side === 'R' ? state.w : state.h;
  return Math.min(0, 2 * line - size);
}

export function fold(state: Folded, move: Fold): Folded {
  if (!canFold(state, move)) throw new RangeError('No such grid line');
  const { side, line } = move;
  const across = isAcross(side);
  const low = side === 'L' || side === 'T';
  const size = across ? state.w : state.h;
  const shift = edgeShift(state, move);
  const next = Math.max(line, size - line);
  const w = across ? next : state.w;
  const h = across ? state.h : next;
  const stacks: number[][] = Array.from({ length: w * h }, () => []);
  const mirror = across ? 1 : 2;

  for (const moving of [false, true]) {
    for (let y = 0; y < state.h; y++) {
      for (let x = 0; x < state.w; x++) {
        const at = across ? x : y;
        const moves = low ? at < line : at >= line;
        if (moves !== moving) continue;
        const to = (moving ? 2 * line - 1 - at : at) - shift;
        const target = across ? stacks[y * w + to] : stacks[to * w + x];
        const layers = state.stacks[y * state.w + x];
        if (moving) {
          for (let i = layers.length - 1; i >= 0; i--)
            target.push(layers[i] ^ mirror);
        } else target.push(...layers);
      }
    }
  }
  return { w, h, stacks };
}

/** A mirrored print that looks the same gets the same number. */
export function settle(code: number, symmetry: readonly number[]): number {
  const print = code >> 2;
  const turn = code & 3;
  switch (symmetry[print]) {
    case SYMMETRY.sides:
      return (print << 2) | (turn & 2);
    case SYMMETRY.ends:
      return (print << 2) | (turn & 1);
    case SYMMETRY.all:
      return print << 2;
    case SYMMETRY.turn:
      return (print << 2) | (turn === 0 || turn === 3 ? 0 : 1);
    default:
      return code;
  }
}

/** Is this layer showing its back? */
export const showsBack = (layer: number) =>
  ((layer & 1) ^ ((layer >> 1) & 1)) === 1;

/** The print a layer shows on the side facing up. */
export function printOf(cloth: Cloth, layer: number): number {
  const face = showsBack(layer) ? cloth.back : cloth.front;
  return settle(face[layer >> 2] ^ (layer & 3), cloth.symmetry);
}

export function look(cloth: Cloth, state: Folded): Picture {
  return {
    w: state.w,
    h: state.h,
    cells: state.stacks.map((s) => printOf(cloth, s[s.length - 1]))
  };
}

export function samePicture(a: Picture, b: Picture): boolean {
  return (
    a.w === b.w && a.h === b.h && a.cells.every((c, i) => c === b.cells[i])
  );
}

export type Match = { count: number; cells: boolean[] };

/**
 * Lays the picture over the cloth where most cells agree and says which ones
 * do. `solved` needs the same shape as well, so use `samePicture` for that.
 */
export function compare(now: Picture, goal: Picture): Match {
  let best: Match = { count: -1, cells: [] };
  let bestGap = Infinity;
  for (let dy = Math.min(0, now.h - goal.h); dy <= Math.max(0, now.h - goal.h); dy++) {
    for (let dx = Math.min(0, now.w - goal.w); dx <= Math.max(0, now.w - goal.w); dx++) {
      const cells = now.cells.map((code, i) => {
        const x = (i % now.w) - dx;
        const y = Math.floor(i / now.w) - dy;
        return (
          x >= 0 &&
          y >= 0 &&
          x < goal.w &&
          y < goal.h &&
          goal.cells[y * goal.w + x] === code
        );
      });
      const count = cells.filter(Boolean).length;
      const gap = Math.abs(dx) + Math.abs(dy);
      if (count > best.count || (count === best.count && gap < bestGap)) {
        best = { count, cells };
        bestGap = gap;
      }
    }
  }
  return best;
}

export function legalFolds(state: { w: number; h: number }): Fold[] {
  const folds: Fold[] = [];
  for (let line = 1; line < state.w; line++)
    folds.push({ side: 'L', line }, { side: 'R', line });
  for (let line = 1; line < state.h; line++)
    folds.push({ side: 'T', line }, { side: 'B', line });
  return folds;
}

export function foldAll(cloth: Cloth, folds: readonly Fold[]): Folded {
  return folds.reduce(fold, spread(cloth));
}

/** Folds as text, such as "L2B4". Used in saves and sent to the server. */
export const writeFolds = (folds: readonly Fold[]) =>
  folds.map((f) => f.side + f.line).join('');

export function readFolds(text: string): Fold[] | null {
  if (!/^(?:[LRTB][1-9])*$/.test(text)) return null;
  return (text.match(/../g) ?? []).map((pair) => ({
    side: pair[0] as Side,
    line: Number(pair[1])
  }));
}

/** Every fold makes one side at least 1 cell shorter, so there is a limit. */
export const mostFolds = (cloth: { w: number; h: number }) =>
  cloth.w + cloth.h - 2;

/** Replays an answer. Null when a fold isn't possible on this cloth. */
export function replay(cloth: Cloth, folds: readonly Fold[]): Picture | null {
  let state = spread(cloth);
  for (const move of folds) {
    if (!canFold(state, move)) return null;
    state = fold(state, move);
  }
  return look(cloth, state);
}

/** A crease between 2 neighboring cells of the open cloth, made by 1 fold. */
export type Crease = { cell: number; across: boolean; fold: number };

/**
 * The lines the folds leave on the open cloth. `across: true` is the line on
 * the right of the cell, otherwise the line below it.
 */
export function creases(
  cloth: { w: number; h: number },
  folds: readonly Fold[]
): Crease[] {
  const found: Crease[] = [];
  let state = spread(cloth);
  folds.forEach((move, index) => {
    const where = new Map<number, number>();
    state.stacks.forEach((stack, i) => {
      for (const layer of stack) where.set(layer >> 2, i);
    });
    const across = isAcross(move.side);
    const side = (cell: number) => {
      const i = where.get(cell)!;
      return (across ? i % state.w : Math.floor(i / state.w)) < move.line;
    };
    for (let cell = 0; cell < cloth.w * cloth.h; cell++) {
      const step = across ? 1 : cloth.w;
      const hasNext = across
        ? (cell + 1) % cloth.w !== 0
        : cell + cloth.w < cloth.w * cloth.h;
      if (hasNext && side(cell) !== side(cell + step))
        found.push({ cell, across, fold: index });
    }
    state = fold(state, move);
  });
  return found;
}
