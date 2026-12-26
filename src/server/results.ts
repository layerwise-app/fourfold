import { count, eq, lt, sql } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import { config } from '~/config';
import { type Day, isDay, latestDayOnEarth } from '~/game/calendar';
import { puzzleOf } from '~/game/puzzle';
import { mostFolds, readFolds, replay, samePicture } from '~/game/rules';
import { rateLimits, rateSalts, results } from '~/db/schema';

export type Database = Pick<
  DrizzleD1Database,
  'select' | 'insert' | 'delete'
>;

/** Requests allowed from 1 address in 1 period. */
export const RATE = { requests: 30, minutes: 10 };

/** Folds used by everyone, or only the total while it is early. */
export type Everyone = { total: number; folds: Record<number, number> | null };

export type Reply = { status: number; body: Everyone | { error: string } };

const refuse = (status: number, error: string): Reply => ({
  status,
  body: { error }
});

const isOpenDay = (day: unknown, now: number): day is Day =>
  isDay(day) && day >= config.firstDay && day <= latestDayOnEarth(now);

export async function everyone(db: Database, day: Day): Promise<Everyone> {
  const rows = await db
    .select({ folds: results.folds, players: count() })
    .from(results)
    .where(eq(results.day, day))
    .groupBy(results.folds);
  const total = rows.reduce((n, r) => n + r.players, 0);
  return {
    total,
    folds:
      total < config.chartFrom
        ? null
        : Object.fromEntries(rows.map((r) => [r.folds, r.players]))
  };
}

export async function readResults(
  db: Database,
  day: unknown,
  now: number
): Promise<Reply> {
  if (!isOpenDay(day, now)) return refuse(400, 'That day is not open.');
  return { status: 200, body: await everyone(db, day) };
}

/** Checks an answer with the same rules as the game and counts it once. */
export async function submitResult(
  db: Database,
  input: { body: unknown; address: string; now: number }
): Promise<Reply> {
  const { now } = input;
  if (!(await allow(db, input.address, now)))
    return refuse(429, 'Too many answers. Try again in 10 minutes.');
  const { day, folds, id } = (input.body ?? {}) as Record<string, unknown>;
  if (!isOpenDay(day, now)) return refuse(400, 'That day is not open.');
  if (
    typeof id !== 'string' ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)
  )
    return refuse(400, 'The ID is missing.');
  if (typeof folds !== 'string') return refuse(400, 'The folds are missing.');
  const { cloth, goal } = puzzleOf(day);
  if (folds.length > mostFolds(cloth) * 2)
    return refuse(400, 'That is more folds than the cloth allows.');
  const moves = readFolds(folds);
  const top = moves && replay(cloth, moves);
  if (!moves || !top || !samePicture(top, goal))
    return refuse(422, "Those folds don't make the picture.");
  const added = await db
    .insert(results)
    .values({ day, id, folds: moves.length })
    .onConflictDoNothing()
    .returning({ id: results.id });
  if (!added.length) return refuse(409, 'This day is already counted.');
  return { status: 201, body: await everyone(db, day) };
}

async function allow(db: Database, address: string, now: number) {
  const today = new Date(now).toISOString().slice(0, 10);
  const period = Math.floor(now / (RATE.minutes * 60_000));
  await db
    .insert(rateSalts)
    .values({ day: today, salt: crypto.randomUUID() })
    .onConflictDoNothing();
  const [{ salt }] = await db
    .select({ salt: rateSalts.salt })
    .from(rateSalts)
    .where(eq(rateSalts.day, today));
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${salt} ${period} ${address}`)
  );
  const key = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  const [row] = await db
    .insert(rateLimits)
    .values({ key, period, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: { count: sql`${rateLimits.count} + 1` }
    })
    .returning({ count: rateLimits.count });
  if (row.count === 1) {
    await db.delete(rateLimits).where(lt(rateLimits.period, period));
    await db.delete(rateSalts).where(lt(rateSalts.day, today));
  }
  return row.count <= RATE.requests;
}
