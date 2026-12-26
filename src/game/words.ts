import type { PrintFamily } from '~/prints/types';
import { printsOf } from './generator';
import { type Fold, type Match, type Picture, SYMMETRY } from './rules';

/** How a print is turned, in words, or nothing if it can't be seen. */
function turned(code: number, symmetry: number): string {
  const turn = code & 3;
  if (turn === 0) return '';
  if (symmetry === SYMMETRY.sides) return ' upside down';
  if (symmetry === SYMMETRY.ends || symmetry === SYMMETRY.turn) return ' mirrored';
  return ['', ' mirrored', ' upside down', ' turned around'][turn];
}

export function rowsOf(picture: Picture, family: PrintFamily): string[] {
  const prints = printsOf(family);
  const fronts = family.front.length;
  return Array.from({ length: picture.h }, (_, y) => {
    const cells = picture.cells.slice(y * picture.w, (y + 1) * picture.w);
    return cells
      .map((code) => {
        const id = code >> 2;
        // Backs are stored as seen from the front; turn them the right way.
        const seen = id >= fronts ? code ^ 1 : code;
        const print = prints[id];
        const same = print.symmetry === 'sides' || print.symmetry === 'all';
        const turn = same ? code : seen;
        return `${print.name}${turned(turn, SYMMETRY[print.symmetry])}`;
      })
      .join(', ');
  });
}

export const shapeOf = ({ w, h }: Picture) =>
  `${w} ${w === 1 ? 'cell' : 'cells'} wide and ${h} high`;

const sides = {
  L: 'left side to the right',
  R: 'right side to the left',
  T: 'top down',
  B: 'bottom up'
} as const;

const lineName = ({ side, line }: Fold) =>
  side === 'L' || side === 'R'
    ? `line ${line} from the left`
    : `line ${line} from the top`;

export const foldWords = (f: Fold) =>
  `the ${sides[f.side]} over ${lineName(f)}`;

export const lineWords = (f: Fold) => lineName(f);

export const matchWords = (match: Match, goal: Picture) =>
  `${match.count} of ${goal.cells.length} cells match`;
