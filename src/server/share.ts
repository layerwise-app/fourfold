import { config } from '~/config';
import { type Day, monthDay, weekdayName } from '~/game/calendar';
import { puzzleOf } from '~/game/puzzle';
import { darkest } from '~/prints/ink';
import letters from './letters.json';
import { type Matrix, Raster, paintCells } from './raster';

/** Outlines of Bona Nova Bold (SIL Open Font License), 1000 units to the em. */
const glyphs = letters as unknown as Record<string, [number, string]>;

const box = (raster: Raster, x: number, y: number, w: number, h: number, color: string, opacity: number) =>
  raster.fill(`M0 0L1 0L1 1L0 1Z`, color, [w, 0, 0, h, x, y], undefined, opacity);

/** Letters have holes, so their rings are added up before painting. */
function write(raster: Raster, text: string, x: number, y: number, size: number, color: string) {
  const s = size / 1000;
  for (const char of text) {
    const [wide, d] = glyphs[char] ?? glyphs[' '];
    const at: Matrix = [s, 0, 0, s, x, y];
    raster.fill(d, color, at, undefined, 1, true);
    x += wide * s;
  }
}

/** The picture for link previews: the open cloth of a day, not its answer. */
export async function shareImage(day: Day): Promise<Uint8Array> {
  const { family, cloth } = puzzleOf(day);
  const raster = new Raster(1200, 630, config.colors.table);
  // Window light in 2 slanted panes.
  for (const [left, wide] of [
    [-60, 520],
    [520, 420]
  ])
    for (let i = 0; i < 12; i++)
      raster.fill(
        `M${left + i * 12} 0L${left + wide - i * 12} 0L${left + wide - 250 - i * 12} 630L${left - 250 + i * 12} 630Z`,
        config.colors.light,
        [1, 0, 0, 1, 0, 0],
        undefined,
        0.075
      );
  const cell = 80;
  const [x, y] = [96, 75];
  for (let i = 0; i < 22; i++)
    box(raster, x + 16 - i, y + 20 - i, 464 + i * 2, 464 + i * 2, '#1c2018', 0.02);
  paintCells(raster, family, { w: cloth.w, h: cloth.h, cells: cloth.front }, x, y, cell);
  const { ink } = config.colors;
  write(raster, config.name, 660, 268, 104, ink);
  write(raster, `${weekdayName(day)},`, 664, 352, 54, darkest(family));
  write(raster, monthDay(day), 664, 416, 54, darkest(family));
  return raster.png();
}
