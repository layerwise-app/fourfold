import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Daily } from '~/components/Daily';
import { Lesson } from '~/components/Lesson';
import { Shell } from '~/components/Shell';
import { TableWaiting } from '~/components/TableWaiting';
import { config } from '~/config';
import { type Day, weekdayName } from '~/game/calendar';
import { site, siteUrl } from '~/lib/site';
import { update, useSave, useToday } from '~/state/store';
import { seo } from '~/utils/seo';

type Search = { lesson?: boolean; open?: string };

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(search.lesson === true && { lesson: true }),
    ...(typeof search.open === 'string' && { open: search.open })
  }),
  head: () =>
    seo({
      title: `${site.name}: a daily puzzle about folding cloth`,
      description: site.description,
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: site.name,
        description: site.description,
        url: siteUrl('/')
      }
    }),
  component: Home
});

function Home() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const save = useSave();
  const today = useToday();
  const [day, setDay] = useState<Day | null>(null);

  // The cloth stays on the table after midnight; the new one waits its turn.
  useEffect(() => {
    if (today && !day) setDay(today);
  }, [today, day]);

  // Offline, the service worker sends every other address here.
  const wanted = search.open?.match(/^\/day\/(\d{4}-\d{2}-\d{2})$/)?.[1];
  useEffect(() => {
    if (wanted) void navigate({ to: '/day/$date', params: { date: wanted }, replace: true });
  }, [wanted, navigate]);

  if (!save || !today || !day || wanted)
    return (
      <Shell>
        <TableWaiting>
          <h1 className='date'>Today's cloth</h1>
        </TableWaiting>
      </Shell>
    );
  if (config.parts.lesson && (search.lesson || !save.lesson))
    return (
      <Shell footer={false}>
        <Lesson
          onDone={() => {
            update((s) => ({ ...s, lesson: true }));
            void navigate({ to: '/', search: {}, replace: true });
          }}
        />
      </Shell>
    );
  return (
    <Shell>
      {today > day && (
        <p className='midnight' role='status'>
          It is past midnight, and {weekdayName(today)}'s cloth is ready. This one still counts for {weekdayName(day)}.{' '}
          <button type='button' className='button' onClick={() => setDay(today)}>
            Open {weekdayName(today)}'s cloth
          </button>
        </p>
      )}
      <Daily key={day} day={day} today={today} />
    </Shell>
  );
}
