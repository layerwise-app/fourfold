import type { Puzzle } from './generator';
import { type Fold, foldAll } from './rules';
import { solve } from './solver';

/**
 * The next best fold from here. If the cloth can't become the picture any
 * more, `keep` says how many folds to go back to first.
 */
export function nextFold({ cloth, goal }: Puzzle, folds: readonly Fold[]): { keep: number; next: Fold } {
  for (let keep = folds.length; keep >= 0; keep--) {
    const from = foldAll(cloth, folds.slice(0, keep));
    const { best, answers } = solve(cloth, goal, { from, limit: 6, keep: 1 });
    if (best) return { keep, next: answers[0][0] };
  }
  throw new Error('This puzzle has no answer');
}
