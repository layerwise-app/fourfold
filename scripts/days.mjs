import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

// Writes src/game/days.json: 730 days around January 1, 2027. Each entry is a
// 3-letter fingerprint of the puzzle and the number of the try that passed.
//   pnpm days           writes the file; stops if a day up to today would change
//   pnpm days --check   only compares
//   pnpm days --force   writes even if past days change
const root = fileURLToPath(new URL('..', import.meta.url));
const file = `${root}src/game/days.json`;
const [from, count] = ['2026-01-01', 730];

const vite = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  resolve: { alias: { '~': `${root}src` } }
});
try {
  const { searchDay, fingerprint } = await vite.ssrLoadModule(
    '/src/game/puzzle.ts'
  );
  const { addDays, localDay } = await vite.ssrLoadModule(
    '/src/game/calendar.ts'
  );
  const days = Array.from({ length: count }, (_, i) => {
    const { puzzle, n } = searchDay(addDays(from, i));
    return fingerprint(puzzle) + n.toString(36);
  });
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const today = localDay();
  const changed = days
    .map((entry, i) => [addDays(from, i), entry, old?.days[i]])
    .filter(([, entry, before]) => before !== undefined && before !== entry)
    .map(([day]) => day);
  const played = changed.filter((day) => day <= today);
  console.log(
    `${count} days, ${changed.length} changed, ${played.length} of them already played`
  );
  if (process.argv.includes('--check')) {
    process.exitCode = changed.length || old?.days.length !== count ? 1 : 0;
  } else if (played.length && !process.argv.includes('--force')) {
    console.error(
      `Nothing written: ${played[0]} would change. Give the new family a later "from" day.`
    );
    process.exitCode = 1;
  } else {
    writeFileSync(file, `${JSON.stringify({ from, days })}\n`);
  }
} finally {
  await vite.close();
}
