import { Link, createFileRoute, notFound } from '@tanstack/react-router';
import { Daily } from '~/components/Daily';
import { Shell } from '~/components/Shell';
import { TableWaiting } from '~/components/TableWaiting';
import { config } from '~/config';
import { type Day, isDay, latestDayOnEarth, longDay, monthDay, plainDay, weekdayName } from '~/game/calendar';
import { foldsOf } from '~/game/puzzle';
import { foldCount } from '~/game/share';
import { useSave, useToday } from '~/state/store';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/day/$date')({
  loader: ({ params }) => {
    if (!isDay(params.date) || params.date < config.firstDay) throw notFound();
    // A day is closed for the server only when it has begun nowhere on Earth.
    return { closed: params.date > latestDayOnEarth(Date.now()) };
  },
  head: ({ params, loaderData }) => {
    if (!isDay(params.date)) return seo({ title: `Not found | ${config.name}`, noindex: true });
    const name = longDay(params.date);
    if (!loaderData || loaderData.closed) return seo({ title: `${name} | ${config.name}`, noindex: true });
    return seo({
      title: `${name} | ${config.name}`,
      description: `The printed cloth of ${plainDay(params.date)}. It takes ${foldCount(foldsOf(params.date))} to match its picture. Can you find them?`,
      path: `/day/${params.date}`,
      image: `/share/${params.date}.png`,
      imageAlt: `The open cloth of ${plainDay(params.date)}, before any folds`
    });
  },
  component: DayPage
});

function DayPage() {
  const { date } = Route.useParams();
  const { closed } = Route.useLoaderData();
  const save = useSave();
  const today = useToday();
  if (closed || (today && date > today))
    return (
      <Shell>
        <Closed day={date} />
      </Shell>
    );
  return (
    <Shell>
      {save && today ? (
        <Daily key={date} day={date} today={today} />
      ) : (
        <TableWaiting>
          <h1 className='date'>
            {weekdayName(date)} <span>{monthDay(date)}</span>
          </h1>
        </TableWaiting>
      )}
    </Shell>
  );
}

function Closed({ day }: { day: Day }) {
  return (
    <main className='page plain-page'>
      <h1 className='date'>
        {weekdayName(day)} <span>{monthDay(day)}</span>
      </h1>
      <p>
        This cloth is still folded away. It opens on {plainDay(day)} at midnight, wherever you are, and it will take{' '}
        {foldCount(foldsOf(day))}.
      </p>
      <div className='buttons'>
        <Link to='/' className='button'>
          Today's cloth
        </Link>
        <Link to='/clothesline' className='button'>
          The clothesline
        </Link>
      </div>
    </main>
  );
}
