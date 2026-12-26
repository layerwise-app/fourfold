import { useEffect, useMemo, useRef, useState } from 'react';
import { type Day, localDay, monthDay, weekdayName } from '~/game/calendar';
import { clothNumber, puzzleOf } from '~/game/puzzle';
import { type Fold, readFolds, writeFolds } from '~/game/rules';
import { solves } from '~/state/save';
import { current, updateDay, useSave } from '~/state/store';
import { Board, type BoardHandle } from './Board';
import { Controls } from './Controls';
import { Result } from './Result';
import { useHints } from './useHints';

/** The cloth of 1 day, from the first fold to the clothesline. */
export function Daily({ day, today }: { day: Day; today: Day }) {
  const save = useSave();
  const puzzle = useMemo(() => puzzleOf(day), [day]);
  const entry = save?.days[day];
  const folds = useMemo(() => readFolds(entry?.folds ?? '') ?? [], [entry?.folds]);
  const [phase, setPhase] = useState<'play' | 'done'>(() => {
    const now = readFolds(current().days[day]?.folds ?? '') ?? [];
    return now.length && solves(day, now) ? 'done' : 'play';
  });
  const [carried, setCarried] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const board = useRef<BoardHandle>(null);

  // The day a cloth is opened is the day it counts for.
  useEffect(() => {
    if (!current().days[day]) updateDay(day, { opened: localDay() });
  }, [day]);

  const hints = useHints(board, puzzle, folds, entry?.hints ?? 0, (used) => updateDay(day, { hints: used }));

  if (!save) return null;
  const onFolds = (list: Fold[]) => {
    hints.clear();
    const text = writeFolds(list);
    if (list.length && solves(day, list)) {
      // Saved at once, so closing the page during the unfolding loses nothing.
      const now = current().days[day];
      updateDay(day, {
        folds: text,
        first: now?.first ?? text,
        best: now?.best && now.best.length <= text.length ? now.best : text
      });
      window.scrollTo({ top: 0 });
    } else updateDay(day, { folds: text });
  };

  return (
    <main className={`daily daily-${phase}`}>
      {phase !== 'done' && (
        <Board
          key={day}
          handle={board}
          puzzle={puzzle}
          folds={folds}
          onFolds={onFolds}
          landing={() => {
            setCarried(true);
            return slot.current;
          }}
          onSolved={() => setPhase('done')}
          aside={
            <h1 className='date'>
              {weekdayName(day)} <span>{monthDay(day)}</span>
              <small>Cloth {clothNumber(day)}</small>
            </h1>
          }
          controls={
            <Controls
              count={folds.length}
              best={puzzle.best}
              hintsLeft={hints.left}
              note={hints.note}
              onUndo={() => board.current?.undo()}
              onReset={() => board.current?.reset()}
              onHint={hints.ask}
            />
          }
        />
      )}
      {(phase === 'done' || (entry?.best !== undefined && entry.folds !== '' && solves(day, folds))) && (
        <Result
          day={day}
          today={today}
          save={save}
          hung={phase === 'done'}
          near={carried}
          slot={slot}
          onAgain={() => {
            updateDay(day, { folds: '' });
            hints.clear();
            setCarried(false);
            setPhase('play');
          }}
        />
      )}
    </main>
  );
}
