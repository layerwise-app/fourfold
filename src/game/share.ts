import { config } from '~/config';
import { type Day, longDay } from './calendar';
import { hash, random } from './random';
import { type Fold, isAcross } from './rules';

/** Lines at 0 to 1 across the drawing; `depth` picks the ink. */
export type Mark = {
  across: { at: number; depth: number }[];
  down: { at: number; depth: number }[];
};

export const foldCount = (n: number) => `${n} ${n === 1 ? 'fold' : 'folds'}`;

/**
 * A drawing of the crease lines that can't be read back. It keeps only how
 * many folds went each way, moves every line to a place picked from the date,
 * and may give the whole drawing a quarter turn. So it never shows which
 * lines were used, which side moved, or in what order.
 */
export function creaseMark(folds: readonly Fold[], day: Day): Mark {
  const across = folds.filter((f) => isAcross(f.side)).length;
  const counts = [across, folds.length - across].sort((a, b) => b - a);
  if (hash(`turn ${day}`) % 2) counts.reverse();
  const [a, b] = counts.map((count, axis) => {
    const r = random(`mark ${day} ${axis}`);
    // Pieces of the strip: where each starts in the open cloth, and which way.
    let pieces = [{ from: 0, to: 1, at: 0, back: false }];
    let width = 1;
    const lines: { at: number; depth: number }[] = [];
    for (let depth = 0; depth < Math.min(count, 4); depth++) {
      const line = width * (0.36 + 0.24 * r.next());
      const next: typeof pieces = [];
      for (const p of pieces) {
        const length = p.to - p.from;
        const cut = line - p.at;
        if (cut > 1e-6 && cut < length - 1e-6) {
          const middle = p.back ? p.to - cut : p.from + cut;
          lines.push({ at: middle, depth });
          // Both halves now start at the line and run away from it.
          next.push(
            { from: p.from, to: middle, at: 0, back: true },
            { from: middle, to: p.to, at: 0, back: false }
          );
        } else if (cut <= 1e-6) next.push({ ...p, at: p.at - line });
        else
          next.push({ ...p, at: line - p.at - length, back: !p.back });
      }
      pieces = next;
      width = Math.max(line, width - line);
    }
    return lines.sort((p, q) => p.at - q.at);
  });
  return { across: a, down: b };
}

export function resultLine(count: number, best: number): string {
  if (count <= best) return `${foldCount(count)}, the fewest there are`;
  return `${foldCount(count)}, ${count - best} over the best`;
}

export const hintLine = (hints: number) =>
  hints ? `${hints} ${hints === 1 ? 'hint' : 'hints'}` : 'No hints';

export function shareText(
  day: Day,
  count: number,
  best: number,
  hints: number,
  address: string
): string {
  return [
    config.name,
    longDay(day),
    `${resultLine(count, best)}${hints ? ` (${hintLine(hints)})` : ''}`,
    address
  ].join('\n');
}
