import { createFileRoute } from '@tanstack/react-router';
import { Archive } from '~/components/Archive';
import { Shell } from '~/components/Shell';
import { config } from '~/config';
import { useSave, useToday } from '~/state/store';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/clothesline')({
  head: () =>
    seo({
      title: `Clothesline | ${config.name}`,
      description: 'Every cloth since the first day, hung up month by month, with your streak and your perfect days.',
      path: '/clothesline'
    }),
  component: () => {
    const save = useSave();
    const today = useToday();
    return (
      <Shell>
        <main className='page archive'>
          {save && today ? (
            <Archive save={save} today={today} />
          ) : (
            <>
              <h1 className='date'>Clothesline</h1>
              <div className='month-waiting' />
            </>
          )}
        </main>
      </Shell>
    );
  }
});
