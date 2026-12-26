import { Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { config } from '~/config';
import { type Day, addDays, longDay, monthName, weekday } from '~/game/calendar';
import { type Standing, numbersOf, standingOf } from '~/state/numbers';
import { DamagedFile, type Save, mergeSaves, readSave, writeSave } from '~/state/save';
import { current, update } from '~/state/store';
import { FlatCloth, Line, type OnLine } from './Line';

const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const words: Record<Standing, string> = {
  perfect: 'perfect',
  solved: 'solved',
  missed: 'missed',
  open: 'not played',
  future: 'not open yet'
};

export function Archive({ save, today }: { save: Save; today: Day }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const numbers = numbersOf(save, today);
  const first = `${month}-01`;
  const days: Day[] = [];
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) days.push(d);
  const move = (by: number) => setMonth(addDays(by < 0 ? first : days[days.length - 1], by).slice(0, 7));
  const hasBefore = month > config.firstDay.slice(0, 7);
  const hasAfter = month < today.slice(0, 7);

  const cloths: Record<Day, OnLine> = {};
  for (const day of days) {
    const standing = standingOf(save, day, today);
    if (standing === 'perfect') cloths[day] = { as: 'open', folds: save.days[day].best };
    else if (standing === 'solved') cloths[day] = { as: 'over', folds: save.days[day].best };
    else if (standing === 'missed') cloths[day] = { as: 'pegs' };
  }
  const nothing = Object.values(save.days).every((e) => !e.best);

  return (
    <>
      <div className='month-head'>
        <h1 className='date'>{monthName(first)}</h1>
        <div className='buttons'>
          <button type='button' className='button' disabled={!hasBefore} onClick={() => move(-1)}>
            Earlier
          </button>
          <button type='button' className='button' disabled={!hasAfter} onClick={() => move(1)}>
            Later
          </button>
        </div>
      </div>
      {nothing && (
        <p className='empty'>
          Nothing is on the line yet. <Link to='/'>Fold today's cloth</Link> and it will hang here, or pick any day below.
        </p>
      )}

      <Line cloths={cloths} className='month'>
        {names.map((n) => (
          <span key={n} className='weekday' aria-hidden>
            {n}
          </span>
        ))}
        {days.map((day, i) => {
          const standing = standingOf(save, day, today);
          const style = i === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined;
          const number = Number(day.slice(8));
          const inside = (
            <>
              <span data-hang={day} className='hang'>
                {(standing === 'perfect' || standing === 'solved') && <FlatCloth day={day} />}
              </span>
              <span className='number'>{number}</span>
            </>
          );
          return standing === 'future' && day > today ? (
            <span key={day} style={style} className='day day-future' aria-label={`${longDay(day)}, ${words[standing]}`} role='img'>
              {inside}
            </span>
          ) : (
            <Link
              key={day}
              style={style}
              to='/day/$date'
              params={{ date: day }}
              className={`day day-${standing}${day === today ? ' day-today' : ''}`}
              aria-label={`${longDay(day)}${day === today ? ', today' : ''}, ${words[standing]}`}
            >
              {inside}
            </Link>
          );
        })}
      </Line>
      <p className='key'>
        <span>
          <b>Hung open</b> is a perfect day
        </span>
        <span>
          <b>Over the line</b> is solved in more folds
        </span>
        <span>
          <b>2 bare pegs</b> are a missed day
        </span>
      </p>

      <section className='numbers' aria-label='Your numbers'>
        <Tally n={numbers.played} label={numbers.played === 1 ? 'day played' : 'days played'} />
        <Tally n={numbers.perfect} label={numbers.perfect === 1 ? 'perfect day' : 'perfect days'} />
        <Tally n={numbers.current} label='current streak' />
        <Tally n={numbers.longest} label='longest streak' />
        <Tally n={numbers.over} label={`${numbers.over === 1 ? 'fold' : 'folds'} over the best`} />
      </section>
      <p className='rule'>
        A day counts for your streak when you open its cloth on that day, even if you finish it after midnight. You can miss{' '}
        {config.freeDaysPerWeek} {config.freeDaysPerWeek === 1 ? 'day' : 'days'} from Monday to Sunday and keep your streak.
        Older cloths hang here too, but they don't add to it.
      </p>
      <YourData />
    </>
  );
}

function Tally({ n, label }: { n: number; label: string }) {
  return (
    <p>
      <b>{n.toLocaleString('en-US')}</b>
      <span>{label}</span>
    </p>
  );
}

function YourData() {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);

  const save = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([writeSave(current())], { type: 'application/json' }));
    link.download = 'fourfold.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    setNote({ text: 'Saved as fourfold.json.' });
  };
  const open = async (file: File | undefined) => {
    if (!file) return;
    try {
      const theirs = readSave(await file.text());
      update((here) => mergeSaves(here, theirs));
      const count = Object.keys(theirs.days).length;
      setNote({ text: `Added ${count} ${count === 1 ? 'day' : 'days'} from the file. The better result of each day was kept.` });
    } catch (error) {
      const why = error instanceof DamagedFile ? error.message : 'It could not be read.';
      setNote({ text: `Nothing was changed. ${why}`, bad: true });
    }
    if (input.current) input.current.value = '';
  };
  return (
    <section className='data'>
      <h2>Your data</h2>
      <p>
        Everything is kept in this browser and nowhere else. To move it, save it as 1 file and open that file on the other
        device.
      </p>
      <div className='buttons'>
        <button type='button' className='button' onClick={save}>
          Save to a file
        </button>
        <button type='button' className='button' onClick={() => input.current?.click()}>
          Open a file
        </button>
        <input
          ref={input}
          type='file'
          accept='application/json,.json'
          hidden
          aria-label='Fourfold file'
          onChange={(event) => void open(event.target.files?.[0])}
        />
      </div>
      <p className={`note${note?.bad ? ' note-bad' : ''}`} role='status'>
        {note?.text}
      </p>
    </section>
  );
}

