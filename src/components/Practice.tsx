import { useEffect, useRef, useState } from 'react';
import { config } from '~/config';
import { type Puzzle, generate } from '~/game/generator';
import type { Fold } from '~/game/rules';
import { foldCount, resultLine } from '~/game/share';
import { Board, type BoardHandle } from './Board';
import { Controls } from './Controls';
import { useHints } from './useHints';

const levels = Array.from(
  { length: config.practice.to - config.practice.from + 1 },
  (_, i) => config.practice.from + i
);

function another(level: number, last?: Puzzle): Puzzle {
  const open = config.families.filter((f) => f !== last?.family);
  const family = open[Math.floor(Math.random() * open.length)];
  return generate(family, level, `practice ${Math.random()}`).puzzle;
}

export function Practice() {
  const [level, setLevel] = useState(3);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [folds, setFolds] = useState<Fold[]>([]);
  const [used, setUsed] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const board = useRef<BoardHandle>(null);
  const hints = useHints(board, puzzle, folds, used, setUsed);

  const deal = (next: number) => {
    setLevel(next);
    setFolds([]);
    setUsed(0);
    setDone(null);
    hints.clear();
    setPuzzle((old) => another(next, old ?? undefined));
  };
  useEffect(() => deal(3), []);

  const words = (
    <>
      <h1 className='date'>
        Practice
        <span className='date-line'>Endless cloths. They never touch your streak.</span>
      </h1>
      <fieldset className='levels'>
        <legend>Folds</legend>
        {levels.map((n) => (
          <label key={n}>
            <input type='radio' name='level' checked={level === n} onChange={() => deal(n)} />
            <span>{n}</span>
          </label>
        ))}
      </fieldset>
    </>
  );
  if (!puzzle)
    return (
      <main className='daily'>
        <div className='board'>
          <div className='board-words'>{words}</div>
          <div className='cloth-spot' />
        </div>
      </main>
    );
  return (
    <main className='daily'>
      <Board
        handle={board}
        puzzle={puzzle}
        folds={folds}
        onFolds={(list) => {
          hints.clear();
          setFolds(list);
        }}
        onSolved={(list) => setDone(list.length)}
        aside={words}
        controls={
          done === null ? (
            <Controls
              count={folds.length}
              best={puzzle.best}
              hintsLeft={hints.left}
              note={hints.note}
              onUndo={() => board.current?.undo()}
              onReset={() => board.current?.reset()}
              onHint={hints.ask}
            />
          ) : (
            <div className='controls controls-done'>
              <p className='count'>
                <b>{foldCount(done)}</b>
                <span>{done <= puzzle.best ? 'The fewest there are' : resultLine(done, puzzle.best).split(', ')[1]}</span>
              </p>
              <div className='buttons'>
                <button type='button' className='button' onClick={() => deal(level)}>
                  Another cloth
                </button>
              </div>
            </div>
          )
        }
      />
    </main>
  );
}
