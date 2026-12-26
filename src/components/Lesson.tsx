import { useEffect, useMemo, useRef, useState } from 'react';
import { lesson } from '~/game/lesson';
import { type Fold, foldAll } from '~/game/rules';
import { solve } from '~/game/solver';
import { Board, type BoardHandle } from './Board';

/** Teaches by letting go: a fold that leads nowhere simply opens again. */
export function Lesson({ onDone }: { onDone(): void }) {
  const [step, setStep] = useState(0);
  const [folds, setFolds] = useState<Fold[]>([]);
  const board = useRef<BoardHandle>(null);
  const { puzzle, first, words } = lesson[step];

  const stuck = useMemo(() => {
    if (!folds.length) return false;
    const from = foldAll(puzzle.cloth, folds);
    return solve(puzzle.cloth, puzzle.goal, { from, limit: puzzle.best - folds.length, keep: 1 }).best === null;
  }, [folds, puzzle]);
  useEffect(() => {
    if (!stuck) return;
    const timer = setTimeout(() => board.current?.undo(), 1100);
    return () => clearTimeout(timer);
  }, [stuck, folds]);

  return (
    <main className='daily lesson'>
      <Board
        small
        handle={board}
        puzzle={puzzle}
        folds={folds}
        onFolds={setFolds}
        nudge={first}
        onSolved={() => {
          setFolds([]);
          if (step + 1 < lesson.length) setStep(step + 1);
          else onDone();
        }}
        aside={<h1 className='date'>{words}</h1>}
        controls={
          <div className='buttons'>
            <button type='button' className='button' onClick={onDone}>
              Skip
            </button>
          </div>
        }
      />
    </main>
  );
}
