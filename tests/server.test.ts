import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { config } from '~/config';
import { puzzleOf } from '~/game/puzzle';
import { legalFolds, fold, foldAll, look, samePicture, writeFolds } from '~/game/rules';
import { solve } from '~/game/solver';
import { type Database, RATE, readResults, submitResult } from '~/server/results';

const now = Date.parse('2027-01-15T09:00:00Z');
const day = '2027-01-15';
const answerFor = (d: string) => {
  const { cloth, goal } = puzzleOf(d);
  return writeFolds(solve(cloth, goal).answers[0]);
};
const good = answerFor(day);

let client: DatabaseSync;
let db: Database;
let visitor = 0;
beforeEach(() => {
  client = new DatabaseSync(':memory:');
  for (const folder of readdirSync('drizzle').sort())
    client.exec(readFileSync(`drizzle/${folder}/migration.sql`, 'utf8'));
  db = drizzle({ client }) as unknown as Database;
});
const send = (body: unknown, address = `10.0.0.${visitor++}`, at = now) =>
  submitResult(db, { body, address, now: at });
const id = () => crypto.randomUUID();
const rows = () => client.prepare('select count(*) as n from results').get()!.n;

describe('the results server', () => {
  it('counts a right answer and says it is early', async () => {
    const reply = await send({ day, folds: good, id: id() });
    expect(reply).toEqual({ status: 201, body: { total: 1, folds: null } });
  });

  it('refuses a wrong answer', async () => {
    const { cloth, goal } = puzzleOf(day);
    const wrong = legalFolds(cloth)
      .map((f) => [f])
      .find((f) => !samePicture(look(cloth, foldAll(cloth, f)), goal))!;
    expect((await send({ day, folds: writeFolds(wrong), id: id() })).status).toBe(422);
    expect((await send({ day, folds: '', id: id() })).status).toBe(422);
    expect((await send({ day, folds: 'L9', id: id() })).status).toBe(422);
    expect(rows()).toBe(0);
  });

  it('refuses an answer that is too long', async () => {
    const reply = await send({ day, folds: good.repeat(20), id: id() });
    expect(reply).toMatchObject({ status: 400 });
    expect(JSON.stringify(reply.body)).toContain('more folds');
  });

  it('refuses a repeated answer from the same browser', async () => {
    const mine = id();
    expect((await send({ day, folds: good, id: mine })).status).toBe(201);
    expect((await send({ day, folds: good, id: mine })).status).toBe(409);
    expect(rows()).toBe(1);
  });

  it('refuses future days, days before the first, and nonsense', async () => {
    // It is already January 16 at UTC+14 only after 10:00 UTC.
    expect((await send({ day: '2027-01-16', folds: answerFor('2027-01-16'), id: id() })).status).toBe(400);
    const later = Date.parse('2027-01-15T10:30:00Z');
    expect((await send({ day: '2027-01-16', folds: answerFor('2027-01-16'), id: id() }, 'x', later)).status).toBe(201);
    expect((await send({ day: '2025-12-31', folds: good, id: id() })).status).toBe(400);
    expect((await send(null)).status).toBe(400);
    expect((await send({ day, folds: good, id: 'me' })).status).toBe(400);
    expect((await readResults(db, '2030-01-01', now)).status).toBe(400);
  });

  it('shows the chart from 20 players on', async () => {
    for (let i = 0; i < config.chartFrom - 1; i++) await send({ day, folds: good, id: id() });
    expect((await readResults(db, day, now)).body).toEqual({ total: 19, folds: null });
    await send({ day, folds: good, id: id() });
    expect((await readResults(db, day, now)).body).toEqual({ total: 20, folds: { [good.length / 2]: 20 } });
  });

  it('accepts a longer answer that works', async () => {
    const { cloth, goal } = puzzleOf(day);
    for (const first of legalFolds(cloth)) {
      const from = fold(foldAll(cloth, []), first);
      const { answers, best } = solve(cloth, goal, { from, limit: 5 });
      if (best === null || best + 1 <= foldsOf()) continue;
      const reply = await send({ day, folds: writeFolds([first, ...answers[0]]), id: id() });
      expect(reply.status).toBe(201);
      return;
    }
    function foldsOf() {
      return good.length / 2;
    }
  });

  it('limits the rate and never stores the address', async () => {
    const address = '203.0.113.77';
    for (let i = 0; i < RATE.requests; i++)
      expect((await send({ day, folds: good, id: id() }, address)).status).toBe(201);
    expect((await send({ day, folds: good, id: id() }, address)).status).toBe(429);
    expect((await send({ day, folds: good, id: id() }, '203.0.113.78')).status).toBe(201);
    const next = now + RATE.minutes * 60_000;
    expect((await send({ day, folds: good, id: id() }, address, next)).status).toBe(201);
    const stored = JSON.stringify(
      ['rate_limits', 'rate_salts', 'results'].map((t) => client.prepare(`select * from ${t}`).all())
    );
    expect(stored).not.toContain('203.0.113');
    expect(client.prepare('select count(*) as n from rate_limits').get()!.n).toBe(1);
  });
});
