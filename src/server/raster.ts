import type { PrintFamily } from '~/prints/types';
import { misprint, parse } from '~/prints/ink';
import { printsOf } from '~/game/generator';
import type { Picture } from '~/game/rules';

/**
 * A small painter for flat shapes, so share pictures need no browser and no
 * extra package. It adds up the exact area each edge covers in every pixel.
 */
export class Raster {
  readonly data: Uint8ClampedArray;
  constructor(
    readonly width: number,
    readonly height: number,
    background: string
  ) {
    this.data = new Uint8ClampedArray(width * height * 3);
    const [r, g, b] = parse(background);
    for (let i = 0; i < this.data.length; i += 3) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
    }
  }

  /** `at` maps path units to pixels: [a, b, c, d, e, f] as in SVG. */
  fill(d: string, color: string, at: Matrix, clip: Box = [0, 0, this.width, this.height], opacity = 1, holes = false) {
    const [r, g, b] = parse(color);
    const rings = flatten(d, at);
    // Shapes may overlap themselves; with `holes`, inner rings cut out instead.
    for (const group of holes ? [rings] : rings.map((ring) => [ring]))
      if (group.length) this.rings(group, r, g, b, opacity, clip);
  }

  private rings(rings: number[][], r: number, g: number, b: number, opacity: number, clip: Box) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of rings) for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i]);
      x1 = Math.max(x1, p[i]);
      y0 = Math.min(y0, p[i + 1]);
      y1 = Math.max(y1, p[i + 1]);
    }
    const left = Math.max(Math.round(clip[0]), Math.floor(x0));
    const right = Math.min(Math.round(clip[2]), Math.ceil(x1) + 1);
    const top = Math.max(Math.round(clip[1]), Math.floor(y0));
    const bottom = Math.min(Math.round(clip[3]), Math.ceil(y1) + 1);
    const w = right - left;
    const h = bottom - top;
    if (w <= 0 || h <= 0) return;
    const area = new Float32Array((w + 1) * h);

    for (const p of rings) for (let i = 0; i < p.length; i += 2) {
      let ax = p[i] - left;
      let ay = p[i + 1] - top;
      const j = (i + 2) % p.length;
      let bx = p[j] - left;
      let by = p[j + 1] - top;
      if (ay === by) continue;
      const sign = ay < by ? 1 : -1;
      if (sign < 0) [ax, ay, bx, by] = [bx, by, ax, ay];
      const slope = (bx - ax) / (by - ay);
      for (let y = Math.max(0, Math.floor(ay)); y < Math.min(h, by); y++) {
        const from = Math.max(ay, y);
        const to = Math.min(by, y + 1);
        if (to <= from) continue;
        const cover = (to - from) * sign;
        let xa = ax + (from - ay) * slope;
        let xb = ax + (to - ay) * slope;
        if (xa > xb) [xa, xb] = [xb, xa];
        xa = Math.min(Math.max(xa, 0), w);
        xb = Math.min(Math.max(xb, 0), w);
        const row = y * (w + 1);
        const first = Math.floor(xa);
        const last = Math.floor(xb);
        if (first === last) {
          const mid = (xa + xb) / 2 - first;
          area[row + first] += cover * (1 - mid);
          if (first + 1 <= w) area[row + first + 1] += cover * mid;
        } else {
          const per = cover / (xb - xa);
          let before = 0;
          for (let x = first; x <= Math.min(last, w); x++) {
            const l = Math.max(xa, x);
            const e = Math.min(xb, x + 1);
            const part = Math.max(0, e - l) * per;
            const here = part * (1 - ((l + e) / 2 - x));
            area[row + x] += here + before;
            before = part - here;
          }
          if (last + 1 <= w) area[row + last + 1] += before;
        }
      }
    }
    for (let y = 0; y < h; y++) {
      let sum = 0;
      for (let x = 0; x < w; x++) {
        sum += area[y * (w + 1) + x];
        const a = Math.min(1, Math.abs(sum)) * opacity;
        if (a < 0.004) continue;
        const i = ((y + top) * this.width + x + left) * 3;
        this.data[i] += (r - this.data[i]) * a;
        this.data[i + 1] += (g - this.data[i + 1]) * a;
        this.data[i + 2] += (b - this.data[i + 2]) * a;
      }
    }
  }

  async png(): Promise<Uint8Array> {
    const row = this.width * 3;
    const raw = new Uint8Array((row + 1) * this.height);
    for (let y = 0; y < this.height; y++)
      raw.set(this.data.subarray(y * row, (y + 1) * row), y * (row + 1) + 1);
    const packed = new Uint8Array(
      await new Response(
        new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))
      ).arrayBuffer()
    );
    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, this.width);
    view.setUint32(4, this.height);
    header.set([8, 2, 0, 0, 0], 8);
    const parts = [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', header),
      chunk('IDAT', packed),
      chunk('IEND', new Uint8Array())
    ];
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const part of parts) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  }
}

/** Left, top, right, bottom in pixels. */
export type Box = readonly [number, number, number, number];
export type Matrix = readonly [number, number, number, number, number, number];

function flatten(d: string, [a, b, c, e, f, g]: Matrix): number[][] {
  const rings: number[][] = [];
  let ring: number[] = [];
  let x = 0;
  let y = 0;
  const put = (px: number, py: number) =>
    ring.push(a * px + c * py + f, b * px + e * py + g);
  for (const [, op, text] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const v = text.trim() ? text.trim().split(/[\s,]+/).map(Number) : [];
    if (op === 'M') {
      ring = [];
      rings.push(ring);
    }
    if (op === 'M' || op === 'L') {
      for (let i = 0; i < v.length; i += 2) put((x = v[i]), (y = v[i + 1]));
    } else if (op === 'C') {
      for (let i = 0; i < v.length; i += 6) {
        for (let k = 1; k <= 10; k++) {
          const t = k / 10;
          const u = 1 - t;
          const mix = (p: number, q: number, r: number, s: number) =>
            u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s;
          put(mix(x, v[i], v[i + 2], v[i + 4]), mix(y, v[i + 1], v[i + 3], v[i + 5]));
        }
        x = v[i + 4];
        y = v[i + 5];
      }
    } else if (op === 'Q') {
      for (let i = 0; i < v.length; i += 4) {
        for (let k = 1; k <= 8; k++) {
          const t = k / 8;
          const u = 1 - t;
          put(
            u * u * x + 2 * u * t * v[i] + t * t * v[i + 2],
            u * u * y + 2 * u * t * v[i + 1] + t * t * v[i + 3]
          );
        }
        x = v[i + 2];
        y = v[i + 3];
      }
    }
  }
  return rings;
}

let crcTable: Uint32Array | undefined;
function crc(bytes: Uint8Array) {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  let c = 0xffffffff;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Uint8Array) {
  const out = new Uint8Array(body.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(body, 8);
  view.setUint32(8 + body.length, crc(out.subarray(4, 8 + body.length)));
  return out;
}

/** Paints printed cells: the open cloth, or a picture. */
export function paintCells(
  raster: Raster,
  family: PrintFamily,
  { w, h, cells }: Picture,
  left: number,
  top: number,
  size: number
) {
  const all = printsOf(family);
  const shift = misprint(family);
  const s = size / 100;
  const place = (i: number, turn: number, [dx, dy] = [0, 0]): Matrix => {
    const x = left + (i % w) * size;
    const y = top + Math.floor(i / w) * size;
    const sx = turn & 1 ? -s : s;
    const sy = turn & 2 ? -s : s;
    return [sx, 0, 0, sy, x + (turn & 1 ? size : 0) + dx * sx, y + (turn & 2 ? size : 0) + dy * sy];
  };
  if (cells.length !== w * h) throw new RangeError('Cells do not fill the shape');
  cells.forEach((code, i) => {
    const print = all[code >> 2];
    const x = left + (i % w) * size;
    const y = top + Math.floor(i / w) * size;
    const box: Box = [x, y, x + size, y + size];
    raster.fill('M-1 -1L101 -1L101 101L-1 101Z', family.colors[print.ground], place(i, 0), box);
    for (const shape of print.shapes)
      raster.fill(shape.d, family.colors[shape.ink], place(i, code & 3, shift[shape.ink]), box);
  });
}
