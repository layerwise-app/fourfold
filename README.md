<a href="https://layerwise.app"><img src="https://layerwise.app/powered-by.png" alt="Powered by Layerwise" width="174" height="28" /></a>

# Fourfold

A daily puzzle about folding a printed cloth. Every day there is 1 cloth of 6 by 6 cells, printed on both faces, and 1
picture. Fold the cloth along its grid lines until what you see on top matches the picture. Everyone gets the same cloth.

```bash
pnpm dev            # start the app
pnpm test           # rules, solver, all 730 days, server, streaks, files, prints
pnpm check-types
pnpm lint
pnpm build
pnpm days           # rewrite src/game/days.json (add --check to only compare)
pnpm db:generate --name <change>   # after editing src/db/schema.ts
pnpm db:migrate     # apply migrations to the local database
```

## Change it

Name, colors, fonts, print families, folds for each weekday, hints, free days, and which parts are on are all in
`src/config.ts`. The CSS reads colors and fonts from there; `src/styles/design-system.css` explains the design tokens.

### Add a print family

1. Create `src/prints/families/olives.ts`. Copy `src/prints/families/pears.ts` and change it:
   - `export const olives`, `id: 'olives'`, and a `name`.
   - `from`: a day later than today, such as `'2027-06-01'`. Days before it never change.
   - `colors`: the cloth and 3 inks. The darkest needs 4.5:1 contrast on the table.
   - `front`: 3 or 4 prints. `back`: 2 or 3 prints.
2. Add 1 line to `src/prints/index.ts`: `export { olives } from './families/olives';`
3. Run `pnpm days`, then `pnpm test`.

The family shows up in Practice at once and in the daily cloth from its first day.

A print is `print(name, ground, symmetry, ...shapes)` in a cell of 100 by 100. `ground` and `ink(n, ...)` use 0 for the
bare cloth and 1 to 3 for the inks. The shape helpers (`leaf`, `circle`, `line`, `wedge`, `smooth`, and more) are in
`src/prints/draw.ts`. `symmetry` says which mirrored versions look the same:

| Symmetry | The print looks the same                                    |
| -------- | ---------------------------------------------------------- |
| `none`   | never                                                      |
| `sides`  | mirrored left to right                                     |
| `ends`   | mirrored top to bottom                                     |
| `all`    | in every mirror                                            |
| `turn`   | only after half a turn                                     |

The tests draw every print and fail if the symmetry is wrong, if 2 prints differ only in color, or if a color can't be
read, so follow what they say.

## The rules

They live in `src/game/rules.ts`, which has no drawing code and is shared by the game, the solver, the server, and the
tests.

- A fold picks a grid line and a side. Every layer on that side is mirrored over the line and lands on top.
- A side may reach past the edge of the part it covers.
- The shape and every cell must match, wherever the cloth lies on the table.
- **Turning doesn't count.** The picture is always the right way up, so a cloth that would match only after a turn of 90
  or 180 degrees is not solved. The solver and the server use the same check.
- A mirrored print is a different print, unless it looks the same.

## How a day is made

A day comes from its date alone. `src/game/puzzle.ts` picks a family (none comes back within 9 days), weaves a cloth,
folds it at random, and keeps the first try that passes every limit in `src/game/generator.ts`:

| Limit                                         | Number      |
| --------------------------------------------- | ----------- |
| Folds, Monday to Sunday                       | 2 3 3 4 4 5 5 |
| Different best answers                        | at most 3   |
| Shorter answers                               | none        |
| Different prints in the picture               | at least 3  |
| Cells in the picture, and its shorter side    | at least 6 and 2 |
| Share of the picture covered by 1 print       | at most 60% |
| Largest square of 1 repeated print            | less than 2 by 2 |
| Cells from the front and from the back        | at least 1 each |
| First folds, of 20, that still fit the outline | at least 8 |

The solver (`src/game/solver.ts`) tries 1 fold, then 2, and so on, and skips only outlines that can't fit any more. The
tests compare it with a separate, slow search of everything on 200 cloths.

`src/game/days.json` covers 730 days, January 1, 2026 to December 31, 2027, so 365 on each side of January 1, 2027. Each
entry holds a 3-letter fingerprint of the puzzle and the number of the try that passed. Later days follow the same rule
and are worked out in the browser. `pnpm days` stops if a day up to today would change.

## Streaks

A day counts when its cloth was opened on that day, even if it was finished after midnight. Each week from Monday to
Sunday has 1 free day: missing it keeps the streak but doesn't add to it. Cloths from the archive never change the streak.

## Data

Everything a player does stays in their browser, and they can save it to 1 file and open it elsewhere. After solving, the
browser sends the day, the folds, and a random ID that is new for every day. The server (`src/server/results.ts`) replays
the folds and stores only the day, the ID, and the number of folds. To limit the rate (30 answers in 10 minutes), it
counts a hash of the address with a salt that is deleted the next day; the address itself is never stored. The chart
appears once 20 people have finished.

The shared drawing of the creases keeps only how many folds went each way. Lines move to places picked from the date, so
it can't be read back into an answer.

The starter's sign-in tables are still in `src/db/schema.ts`, because the first migrations created them. Fourfold has no
accounts and doesn't use them.

## Where things are

| Path                      | What                                                       |
| ------------------------- | ---------------------------------------------------------- |
| `src/config.ts`           | Everything you are likely to change                        |
| `src/game/`               | Rules, solver, generator, dates, sharing: no drawing       |
| `src/prints/`             | Print families and shape helpers                           |
| `src/cloth/bend.ts`       | How the cloth bends under the finger                       |
| `src/cloth/stage.ts`      | The cloth on the table, in WebGL                           |
| `src/cloth/hang.ts`       | The clothesline and its wind, in WebGL                     |
| `src/state/`              | Saves, streaks, sound, and the browser's storage           |
| `src/server/`             | Results, and share pictures painted without a browser      |
| `public/sw.js`            | Offline play after the first visit (in published builds)   |

Without WebGL 2 the cloth becomes a flat drawing that can still be folded by swipe or key.

## Fonts and sound

- [Bona Nova](https://fonts.google.com/specimen/Bona+Nova) for the name and the day, SIL Open Font License 1.1. Self-hosted
  through `@fontsource/bona-nova`; `src/server/letters.json` holds outlines of its bold letters for share pictures.
- [Hanken Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk) for everything else, SIL Open Font License 1.1.
  Self-hosted through `@fontsource-variable/hanken-grotesk`.
- All sounds are made in the browser with Web Audio (`src/state/sound.ts`). There are no audio files.
- All prints, the logo, and the pictures were drawn for this project. There are no photos.
