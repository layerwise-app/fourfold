import type { Cloth, Fold, Picture } from '~/game/rules';

/**
 * A second, deliberately plain version of the game used to check the real one.
 * It follows every cell as a point on the table and never shares code with
 * `rules.ts` or `solver.ts`.
 */
type Piece = { cell: number; x: number; y: number; z: number; mx: boolean; my: boolean };

export const start = (cloth: Cloth): Piece[] =>
  cloth.front.map((_, cell) => ({
    cell,
    x: cell % cloth.w,
    y: Math.floor(cell / cloth.w),
    z: 0,
    mx: false,
    my: false
  }));

const box = (pieces: Piece[]) => {
  const xs = pieces.map((p) => p.x);
  const ys = pieces.map((p) => p.y);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs) + 1,
    h: Math.max(...ys) - Math.min(...ys) + 1
  };
};

export function slowFold(pieces: Piece[], { side, line }: Fold): Piece[] {
  const b = box(pieces);
  const high = Math.max(...pieces.map((p) => p.z));
  return pieces.map((p) => {
    const across = side === 'L' || side === 'R';
    const edge = across ? b.x + line : b.y + line;
    const at = across ? p.x : p.y;
    const moves = side === 'L' || side === 'T' ? at < edge : at >= edge;
    if (!moves) return p;
    const to = 2 * edge - 1 - at;
    return across
      ? { ...p, x: to, z: 2 * high + 1 - p.z, mx: !p.mx }
      : { ...p, y: to, z: 2 * high + 1 - p.z, my: !p.my };
  });
}

function twins(code: number, symmetry: number): number[] {
  const turns = { 0: [0], 1: [0, 1], 2: [0, 2], 3: [0, 1, 2, 3], 4: [0, 3] }[symmetry]!;
  return turns.map((t) => code ^ t);
}

export function slowLook(cloth: Cloth, pieces: Piece[]): Picture {
  const b = box(pieces);
  const cells: number[] = [];
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const here = pieces.filter((p) => p.x === b.x + x && p.y === b.y + y);
      const top = here.reduce((a, p) => (p.z > a.z ? p : a));
      const face = top.mx !== top.my ? cloth.back : cloth.front;
      const code = face[top.cell] ^ ((top.mx ? 1 : 0) | (top.my ? 2 : 0));
      cells.push(Math.min(...twins(code, cloth.symmetry[code >> 2])));
    }
  return { w: b.w, h: b.h, cells };
}

export function fullSearch(cloth: Cloth, goal: Picture, limit: number) {
  const same = (p: Picture) =>
    p.w === goal.w && p.h === goal.h && p.cells.join() === goal.cells.join();
  let level: { pieces: Piece[]; path: Fold[] }[] = [{ pieces: start(cloth), path: [] }];
  for (let depth = 0; depth <= limit; depth++) {
    const found = level.filter((l) => same(slowLook(cloth, l.pieces)));
    if (found.length) return { best: depth, answers: found.map((f) => f.path) };
    if (depth === limit) break;
    level = level.flatMap(({ pieces, path }) => {
      const b = box(pieces);
      const moves: Fold[] = [];
      for (let line = 1; line < b.w; line++) moves.push({ side: 'L', line }, { side: 'R', line });
      for (let line = 1; line < b.h; line++) moves.push({ side: 'T', line }, { side: 'B', line });
      return moves.map((m) => ({ pieces: slowFold(pieces, m), path: [...path, m] }));
    });
  }
  return { best: null, answers: [] as Fold[][] };
}

