import { printsOf } from '~/game/generator';
import type { Cloth, Crease, Picture } from '~/game/rules';
import { misprint } from '~/prints/ink';
import type { PrintFamily } from '~/prints/types';

export type Colors = PrintFamily['colors'];

const paths = new Map<string, Path2D>();
function path(d: string) {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
}

/** Prints cells onto a 2D canvas: grounds first, then each cell's shapes. */
export function paintCells(
  g: CanvasRenderingContext2D,
  family: PrintFamily,
  colors: Colors,
  { w, cells }: Picture,
  left: number,
  top: number,
  size: number
) {
  const all = printsOf(family);
  const shift = misprint(family);
  cells.forEach((code, i) => {
    const print = all[code >> 2];
    const x = left + (i % w) * size;
    const y = top + Math.floor(i / w) * size;
    g.save();
    g.beginPath();
    g.rect(x, y, size, size);
    g.clip();
    g.fillStyle = colors[print.ground];
    g.fillRect(x, y, size, size);
    g.translate(x + (code & 1 ? size : 0), y + (code & 2 ? size : 0));
    g.scale(((code & 1 ? -1 : 1) * size) / 100, ((code & 2 ? -1 : 1) * size) / 100);
    for (const shape of print.shapes) {
      const [dx, dy] = shift[shape.ink];
      g.translate(dx, dy);
      g.fillStyle = colors[shape.ink];
      g.fill(path(shape.d));
      g.translate(-dx, -dy);
    }
    g.restore();
  });
}

export const frontOf = ({ w, h, front }: Cloth): Picture => ({ w, h, cells: front });
export const backOf = ({ w, h, back }: Cloth): Picture => ({ w, h, cells: back });

/** Soft lines where the cloth was folded. */
export function paintCreases(
  g: CanvasRenderingContext2D,
  creases: readonly Crease[],
  w: number,
  size: number
) {
  for (const { cell, across } of creases) {
    const x = (cell % w) * size;
    const y = Math.floor(cell / w) * size;
    const t = Math.max(1, size * 0.03);
    g.fillStyle = 'rgba(20,24,18,0.3)';
    if (across) g.fillRect(x + size - t, y, t, size);
    else g.fillRect(x, y + size - t, size, t);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    if (across) g.fillRect(x + size, y, t, size);
    else g.fillRect(x, y + size, size, t);
  }
}

export function canvasOf(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!] as const;
}
