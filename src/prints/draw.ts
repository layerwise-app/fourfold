import type { Ink, Print, Shape } from './types';
import type { SymmetryName } from '~/game/rules';

type Point = readonly [number, number];
const n = (v: number) => String(Math.round(v * 100) / 100);
const at = (x: number, y: number) => `${n(x)} ${n(y)}`;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Straight-edged shape through the points. */
export const poly = (...points: Point[]) =>
  `M${points.map(([x, y]) => at(x, y)).join('L')}Z`;

export const rect = (x: number, y: number, w: number, h: number) =>
  poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);

export function ellipse(cx: number, cy: number, rx: number, ry = rx, turn = 0) {
  const k = 0.5523;
  const c = Math.cos(rad(turn));
  const s = Math.sin(rad(turn));
  const p = (x: number, y: number) =>
    at(cx + x * rx * c - y * ry * s, cy + x * rx * s + y * ry * c);
  return `M${p(1, 0)}C${p(1, k)} ${p(k, 1)} ${p(0, 1)}C${p(-k, 1)} ${p(-1, k)} ${p(-1, 0)}C${p(-1, -k)} ${p(-k, -1)} ${p(0, -1)}C${p(k, -1)} ${p(1, -k)} ${p(1, 0)}Z`;
}
export const circle = (cx: number, cy: number, r: number) => ellipse(cx, cy, r);

/** A pointed leaf from one tip to the other. `bend` bows it to one side. */
export function leaf(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  bend = 0
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const side = (k: number, t: number) =>
    at(x1 + dx * t + nx * k, y1 + dy * t + ny * k);
  const a = width * 0.667 + bend;
  const b = -width * 0.667 + bend;
  return `M${at(x1, y1)}C${side(a, 0.28)} ${side(a, 0.72)} ${at(x2, y2)}C${side(b, 0.72)} ${side(b, 0.28)} ${at(x1, y1)}Z`;
}

/** Pointed at the first end, round at the other. */
export function drop(x1: number, y1: number, x2: number, y2: number, width: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * width * 0.5;
  const ny = (dx / len) * width * 0.5;
  const p = (t: number, k: number) => at(x1 + dx * t + nx * k, y1 + dy * t + ny * k);
  return `M${p(0, 0)}C${p(0.3, 0.25)} ${p(0.5, 1)} ${p(0.74, 1)}C${p(0.92, 1)} ${p(1, 0.5)} ${p(1, 0)}C${p(1, -0.5)} ${p(0.92, -1)} ${p(0.74, -1)}C${p(0.5, -1)} ${p(0.3, -0.25)} ${p(0, 0)}Z`;
}

/** A slice of a disc; angles in degrees, clockwise from the right. */
export function wedge(cx: number, cy: number, r: number, from: number, to: number, inner = 0) {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) / 45));
  const arc = (radius: number, a0: number, a1: number) => {
    let d = '';
    const step = (a1 - a0) / steps;
    const k = (4 / 3) * Math.tan(rad(step) / 4) * radius;
    for (let i = 0; i < steps; i++) {
      const a = rad(a0 + i * step);
      const b = rad(a0 + (i + 1) * step);
      d += `C${at(cx + radius * Math.cos(a) - k * Math.sin(a), cy + radius * Math.sin(a) + k * Math.cos(a))} ${at(cx + radius * Math.cos(b) + k * Math.sin(b), cy + radius * Math.sin(b) - k * Math.cos(b))} ${at(cx + radius * Math.cos(b), cy + radius * Math.sin(b))}`;
    }
    return d;
  };
  const p = (radius: number, a: number) =>
    at(cx + radius * Math.cos(rad(a)), cy + radius * Math.sin(rad(a)));
  return inner
    ? `M${p(r, from)}${arc(r, from, to)}L${p(inner, to)}${arc(inner, to, from)}Z`
    : `M${at(cx, cy)}L${p(r, from)}${arc(r, from, to)}Z`;
}

/** A line with an even width; the third point pulls it into a curve. */
export function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  cx = (x1 + x2) / 2,
  cy = (y1 + y2) / 2
) {
  const normal = (dx: number, dy: number): Point => {
    const l = Math.hypot(dx, dy) || 1;
    return [((-dy / l) * width) / 2, ((dx / l) * width) / 2];
  };
  const a = normal(cx - x1, cy - y1);
  const b = normal(x2 - cx, y2 - cy);
  const m = normal(x2 - x1, y2 - y1);
  return `M${at(x1 + a[0], y1 + a[1])}Q${at(cx + m[0], cy + m[1])} ${at(x2 + b[0], y2 + b[1])}L${at(x2 - b[0], y2 - b[1])}Q${at(cx - m[0], cy - m[1])} ${at(x1 - a[0], y1 - a[1])}Z`;
}

/** A closed outline that runs smoothly through the points, like cut paper. */
export function smooth(...points: Point[]) {
  const count = points.length;
  const p = (i: number) => points[(i + count) % count];
  let d = `M${at(...p(0))}`;
  for (let i = 0; i < count; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${at(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${at(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${at(...c)}`;
  }
  return `${d}Z`;
}

/** The left half of an outline, mirrored so both sides match exactly. */
export const mirrored = (...left: Point[]) =>
  smooth(
    ...left,
    ...[...left]
      .reverse()
      .filter(([x]) => x !== 50)
      .map(([x, y]): Point => [100 - x, y])
  );

/** The same shape repeated around a center. */
export function around(
  count: number,
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  width: number,
  start = -90,
  shape: (x1: number, y1: number, x2: number, y2: number, w: number) => string = leaf
) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = rad(start + (360 / count) * i);
    d += shape(
      cx + inner * Math.cos(a),
      cy + inner * Math.sin(a),
      cx + outer * Math.cos(a),
      cy + outer * Math.sin(a),
      width
    );
  }
  return d;
}

export const ink = (color: Ink, ...d: string[]): Shape => ({
  ink: color,
  d: d.join('')
});

export const print = (
  name: string,
  ground: Ink,
  symmetry: SymmetryName,
  ...shapes: Shape[]
): Print => ({ name, ground, symmetry, shapes });
