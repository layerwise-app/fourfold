import { createFileRoute } from '@tanstack/react-router';
import { config } from '~/config';
import { isDay, latestDayOnEarth } from '~/game/calendar';
import { shareImage } from '~/server/share';

/** `/share/2027-01-15.png`: the picture that link previews show for a day. */
export const Route = createFileRoute('/share/$file')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const day = params.file.replace(/\.png$/, '');
        if (!isDay(day) || day < config.firstDay || day > latestDayOnEarth(Date.now()))
          return new Response('Not found', { status: 404 });
        return new Response(await shareImage(day) as BodyInit, {
          headers: {
            'content-type': 'image/png',
            // A day never changes once it has begun.
            'cache-control': 'public, max-age=31536000, immutable'
          }
        });
      }
    }
  }
});
