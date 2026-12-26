import { Link } from '@tanstack/react-router';
import { type CSSProperties, type RefObject, useMemo, useState } from 'react';
import { config } from '~/config';
import { type Day, addDays, longDay, monthDay, weekdayName } from '~/game/calendar';
import { foldsOf, puzzleOf } from '~/game/puzzle';
import { readFolds } from '~/game/rules';
import { creaseMark, foldCount, hintLine, resultLine, shareText } from '~/game/share';
import { darkest, strong } from '~/prints/ink';
import { useEveryone } from '~/state/everyone';
import { standingOf } from '~/state/numbers';
import type { Save } from '~/state/save';
import { siteUrl } from '~/lib/site';
import { CreaseDrawing } from './CreaseDrawing';
import { FlatCloth, Line, type OnLine } from './Line';
import { sharePicture } from './sharePicture';

/** After solving: the cloth on the line, the result, and everyone else. */
export function Result({
  day,
  today,
  save,
  hung,
  near,
  slot,
  onAgain
}: {
  day: Day;
  today: Day;
  save: Save;
  /** False while today's cloth is still on its way to the line. */
  hung: boolean;
  /** True once it is being carried there. */
  near: boolean;
  slot: RefObject<HTMLDivElement | null>;
  onAgain(): void;
}) {
  const { family, best } = puzzleOf(day);
  const entry = save.days[day];
  const folds = readFolds(entry?.best ?? '') ?? [];
  const count = folds.length;
  const hints = entry?.hints ?? 0;
  const colors = save.contrast ? strong(family) : family.colors;
  const everyone = useEveryone(day, hung);
  const [note, setNote] = useState('');
  const mark = useMemo(() => creaseMark(folds, day), [entry?.best, day]);

  const others = Object.keys(save.days)
    .filter((d) => d !== day && save.days[d].best)
    .sort()
    .slice(-6);
  const cloths: Record<Day, OnLine> = Object.fromEntries(
    [...others, ...(hung ? [day] : [])].map((d) => [
      d,
      { as: standingOf(save, d, today) === 'perfect' ? 'open' : 'over', folds: save.days[d]?.best }
    ])
  );
  const address = siteUrl(`/day/${day}`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText(day, count, best, hints, address));
      setNote('Copied. Your folds are not in it.');
    } catch {
      setNote('This browser did not allow copying.');
    }
  };
  const picture = async () => {
    setNote('');
    try {
      const how = await sharePicture({ day, count, best, hints, mark, colors, address });
      setNote(how === 'saved' ? 'Saved as a picture.' : '');
    } catch {
      setNote('The picture could not be made.');
    }
  };

  const tomorrow = addDays(today, 1);
  return (
    <section className={`result${hung ? '' : ' result-arriving'}${near ? ' result-near' : ''}`} aria-label='Result' style={{ '--day': save.contrast ? '#000000' : darkest(family) } as CSSProperties}>
      <Line cloths={cloths} className='strip'>
        {others.map((d) => (
          <Link key={d} to='/day/$date' params={{ date: d }} className='strip-day' aria-label={`${longDay(d)}, solved`}>
            <span data-hang={d} className='hang'>
              <FlatCloth day={d} />
            </span>
            <span className='strip-name'>{monthDay(d)}</span>
          </Link>
        ))}
        <div className='strip-day'>
          <div ref={slot} data-hang={day} className='hang'>
            <FlatCloth day={day} />
          </div>
          <span className='strip-name'>{day === today ? 'Today' : monthDay(day)}</span>
        </div>
      </Line>

      <div className='result-parts'>
        <div className='result-words'>
          <h1>{count <= best ? `${foldCount(count)}. Perfect.` : `${foldCount(count)}. Finished.`}</h1>
          <p>
            {count <= best
              ? `This cloth can't be matched in fewer.`
              : `This cloth can be matched in ${best}, so there ${count - best === 1 ? 'is 1 fold' : `are ${count - best} folds`} to find.`}
            {hints > 0 && ` You used ${hintLine(hints)}.`}
          </p>
          <div className='buttons'>
            <button type='button' className='button' onClick={onAgain}>
              {count <= best ? 'Fold it again' : 'Try for the perfect one'}
            </button>
            <Link to='/clothesline' className='button'>
              See the clothesline
            </Link>
          </div>
          <p className='next'>
            {day === today
              ? `The next cloth comes at midnight. ${weekdayName(tomorrow)} takes ${foldCount(foldsOf(tomorrow))}.`
              : entry?.opened === day
                ? 'You opened this one on its own day, so it counts for your streak.'
                : 'This one came from the clothesline, so it leaves your streak as it is.'}
          </p>
        </div>

        <div className='result-mark'>
          <CreaseDrawing mark={mark} colors={colors} label={`Your crease lines as a drawing. ${resultLine(count, best)}.`} />
          <p>Your creases, rearranged so they give nothing away</p>
          <div className='buttons'>
            <button type='button' className='button' onClick={picture}>
              Share the picture
            </button>
            <button type='button' className='button' onClick={copy}>
              Copy as text
            </button>
          </div>
          <p className='note' role='status'>
            {note}
          </p>
        </div>

        {config.parts.everyone && (
          <div className='result-all'>
            <h2>Everyone</h2>
            <EveryoneChart all={everyone} mine={readFolds(entry?.first ?? '')?.length ?? count} />
          </div>
        )}
      </div>
    </section>
  );
}

function EveryoneChart({ all, mine }: { all: ReturnType<typeof useEveryone>; mine: number }) {
  if (all === 'waiting') return <p className='quiet'>Counting the folds.</p>;
  if (all === 'away')
    return <p className='quiet'>The count can't be reached right now. Your result is safe in this browser and will be added later.</p>;
  if (!all.folds)
    return (
      <p className='quiet'>
        It is early: {all.total === 1 ? '1 person has' : `${all.total} people have`} finished. The chart opens at {config.chartFrom}.
      </p>
    );
  const counts = Object.entries(all.folds).map(([n, players]) => [Number(n), players] as const);
  const most = Math.max(...counts.map(([, players]) => players));
  return (
    <>
      <ol className='chart'>
        {counts.map(([n, players]) => (
          <li key={n} className={n === mine ? 'mine' : undefined}>
            <span>{foldCount(n)}</span>
            <span className='bar' style={{ '--part': players / most } as CSSProperties} aria-hidden />
            <span>
              {Math.round((players / all.total) * 100)}%{n === mine && <b> you</b>}
            </span>
          </li>
        ))}
      </ol>
      <p className='quiet'>{all.total.toLocaleString('en-US')} people have finished.</p>
    </>
  );
}
