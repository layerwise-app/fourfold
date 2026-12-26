import { type RefObject, useState } from 'react';
import { config } from '~/config';
import { nextFold } from '~/game/hint';
import type { Puzzle } from '~/game/generator';
import type { Fold } from '~/game/rules';
import { foldCount } from '~/game/share';
import { lineWords } from '~/game/words';
import { wake } from '~/state/sound';
import type { BoardHandle } from './Board';

/** The first hint marks the line, the second makes the fold. */
export function useHints(
  board: RefObject<BoardHandle | null>,
  puzzle: Puzzle | null,
  folds: Fold[],
  used: number,
  spend: (used: number) => void
) {
  const [note, setNote] = useState('');
  const left = config.hints - used;
  const clear = () => {
    setNote('');
    board.current?.showLine(null);
  };
  const ask = async () => {
    const b = board.current;
    if (!b || !puzzle || left <= 0) return;
    wake();
    const { keep, next } = nextFold(puzzle, folds);
    const back = folds.length - keep;
    spend(used + 1);
    if (back) await b.backTo(keep);
    const why = back ? `That way was closed, so ${foldCount(back)} came back. ` : '';
    if (left > 1) {
      b.showLine(next);
      const text = `${why}The next best fold uses the marked line.`;
      setNote(text);
      b.say(`${text} It is ${lineWords(next)}.`);
    } else {
      b.showLine(null);
      setNote(`${why}There it goes: 1 fold made for you.`);
      b.make(next);
    }
  };
  return { left, note, ask, clear };
}
