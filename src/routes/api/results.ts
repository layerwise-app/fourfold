import { createFileRoute } from '@tanstack/react-router';
import { db } from '~/db';
import { type Reply, readResults, submitResult } from '~/server/results';

const send = ({ status, body }: Reply) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

async function read(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 400) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export const Route = createFileRoute('/api/results')({
  server: {
    handlers: {
      GET: async ({ request }) =>
        send(await readResults(db, new URL(request.url).searchParams.get('day'), Date.now())),
      POST: async ({ request }) =>
        send(
          await submitResult(db, {
            body: await read(request),
            address: request.headers.get('cf-connecting-ip') ?? 'local',
            now: Date.now()
          })
        )
    }
  }
});
