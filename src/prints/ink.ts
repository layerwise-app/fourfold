import { hash } from '~/game/random';
import type { PrintFamily } from './types';

/**
 * Screens never line up perfectly. Each ink lands a little off, always the
 * same way for a family, in hundredths of a cell.
 */
export function misprint(family: PrintFamily): [number, number][] {
  return [0, 1, 2, 3].map((ink) => {
    if (ink === 0) return [0, 0];
    const h = hash(`${family.id} ink ${ink}`);
    const angle = ((h % 360) * Math.PI) / 180;
    const far = 0.8 + ((h >>> 9) % 100) / 100;
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  });
}

const channel = (v: number) =>
  v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

export const parse = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function luminance(hex: string) {
  const [r, g, b] = parse(hex).map((v) => channel(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** The darkest ink: links and marks for the day use it on the table. */
export const darkest = (family: PrintFamily) =>
  [...family.colors].sort((a, b) => luminance(a) - luminance(b))[0];

/**
 * High contrast keeps each hue but spreads the 4 colors from white to near
 * black, in the order they already have, about 2.7 times apart.
 */
export function strong(family: PrintFamily): PrintFamily['colors'] {
  const levels = [0.007, 0.105, 0.37, 1];
  const order = [0, 1, 2, 3].sort(
    (a, b) => luminance(family.colors[a]) - luminance(family.colors[b])
  );
  const out = [...family.colors] as [string, string, string, string];
  order.forEach((color, rank) => {
    out[color] = reach(family.colors[color], levels[rank]);
  });
  return out;
}

/** Moves a color toward black or white until it has this luminance. */
function reach(hex: string, target: number): string {
  if (target >= 1) return '#ffffff';
  const from = parse(hex);
  const goal = luminance(hex) > target ? 0 : 255;
  let low = 0;
  let high = 1;
  let out = hex;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    out = `#${from
      .map((v) =>
        Math.round(v + (goal - v) * mid)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')}`;
    const passed =
      goal === 0 ? luminance(out) < target : luminance(out) > target;
    if (passed) high = mid;
    else low = mid;
  }
  return out;
}
