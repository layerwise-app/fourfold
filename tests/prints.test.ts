import { describe, expect, it } from 'vitest';
import { config } from '~/config';
import { printsOf } from '~/game/generator';
import { SYMMETRY } from '~/game/rules';
import { contrast, darkest, strong } from '~/prints/ink';
import type { Ink, Print, PrintFamily } from '~/prints/types';
import { Raster } from '~/server/raster';

const size = 50;
function draw(print: Print, colors: PrintFamily['colors'], turn: number) {
  const raster = new Raster(size, size, colors[print.ground]);
  const s = size / 100;
  const at = [turn & 1 ? -s : s, 0, 0, turn & 2 ? -s : s, turn & 1 ? size : 0, turn & 2 ? size : 0] as const;
  for (const shape of print.shapes) raster.fill(shape.d, colors[shape.ink], at);
  return raster.data;
}
/** Share of the cell, from 0 to 1, where 2 drawings differ clearly. */
function difference(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let n = 0;
  for (let i = 0; i < a.length; i += 3)
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 90) n++;
  return n / (size * size);
}

/** The mirrors that must look the same for each symmetry. */
const same: Record<string, number[]> = { none: [], sides: [1], ends: [2], all: [1, 2, 3], turn: [3] };

describe.each(config.families.map((f) => [f.id, f] as const))('%s', (_, family) => {
  it('has 3 or 4 front prints, 2 or 3 back prints, and unique names', () => {
    expect([3, 4]).toContain(family.front.length);
    expect([2, 3]).toContain(family.back.length);
    const names = printsOf(family).map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('says correctly which mirrored prints look the same', () => {
    for (const print of printsOf(family)) {
      expect(Object.keys(SYMMETRY)).toContain(print.symmetry);
      const open = draw(print, family.colors, 0);
      for (const turn of [1, 2, 3]) {
        const gap = difference(open, draw(print, family.colors, turn));
        const label = `${print.name}, mirror ${turn}`;
        if (same[print.symmetry].includes(turn)) expect(gap, label).toBeLessThan(0.012);
        // If the player must tell 2 versions apart, they have to look different.
        else expect(gap, label).toBeGreaterThan(0.04);
      }
    }
  });

  it('tells its prints apart by shape, not only by color', () => {
    // The ground becomes white and inks become grays in the order they appear.
    const drawn = printsOf(family).map((p) => {
      const order = [...new Set(p.shapes.map((s) => s.ink))].filter((i) => i !== p.ground);
      const gray = [0, 1, 2, 3].map((i) => (i === p.ground ? '#ffffff' : (['#000000', '#888888', '#444444'][order.indexOf(i as Ink)] ?? '#444444')));
      return draw(p, gray as unknown as PrintFamily['colors'], 0);
    });
    drawn.forEach((a, i) => drawn.slice(i + 1).forEach((b) => expect(difference(a, b)).toBeGreaterThan(0.06)));
  });

  it('has colors that can be read', () => {
    expect(contrast(darkest(family), config.colors.table)).toBeGreaterThan(4.5);
    const levels = strong(family);
    expect(new Set(levels).size).toBe(4);
    const sorted = [...levels].sort((a, b) => contrast(a, '#000000') - contrast(b, '#000000'));
    for (let i = 1; i < 4; i++) expect(contrast(sorted[i - 1], sorted[i])).toBeGreaterThan(2.4);
  });
});

it('has at least 14 families, each with its own colors', () => {
  expect(config.families.length).toBeGreaterThanOrEqual(14);
  expect(new Set(config.families.map((f) => f.colors.join())).size).toBe(config.families.length);
});
