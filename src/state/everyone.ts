import { useEffect, useState } from 'react';
import { config } from '~/config';
import type { Day } from '~/game/calendar';
import type { Everyone } from '~/server/results';
import { current, updateDay } from './store';

export type EveryoneState = Everyone | 'waiting' | 'away';

async function ask(day: Day): Promise<Everyone> {
  const entry = current().days[day];
  if (entry?.first && !entry.sent) {
    // A new random ID for each day, kept so that it can't count twice.
    const id = entry.id ?? crypto.randomUUID();
    if (!entry.id) updateDay(day, { id });
    const reply = await fetch('/api/results', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ day, folds: entry.first, id })
    });
    if (reply.ok || reply.status === 409) updateDay(day, { sent: true });
    if (reply.ok) return reply.json();
    if (reply.status !== 409) throw new Error(`Results: ${reply.status}`);
  }
  const reply = await fetch(`/api/results?day=${day}`);
  if (!reply.ok) throw new Error(`Results: ${reply.status}`);
  return reply.json();
}

/** Sends results that were finished offline, 1 after another. */
export async function sendWaiting() {
  if (!config.parts.everyone) return;
  for (const [day, entry] of Object.entries(current().days)) {
    if (!entry.first || entry.sent) continue;
    try {
      await ask(day);
    } catch {
      return;
    }
  }
}

/** How everyone did. The game never waits for it. */
export function useEveryone(day: Day, ready: boolean): EveryoneState {
  const [state, setState] = useState<EveryoneState>('waiting');
  useEffect(() => {
    if (!ready || !config.parts.everyone) return;
    let live = true;
    setState('waiting');
    ask(day).then(
      (all) => live && setState(all),
      () => live && setState('away')
    );
    return () => {
      live = false;
    };
  }, [day, ready]);
  return state;
}
