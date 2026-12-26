/**
 * How the cloth bends, in cells, seen from the side. `s` runs along the cloth
 * away from the part that stays; everything past `hinge` rolls up over a
 * cylinder of radius `r` through `angle` and then trails behind. At an angle
 * of PI the flap lies back over the cloth. No drawing here.
 */
export type Bend = { hinge: number; r: number; angle: number };

export type Hold = Bend & {
  /** The grid line that a release would use, counted along `s`. */
  line: number;
  /** Would letting go now fold the cloth? */
  ready: boolean;
};

const PI = Math.PI;
/** A cloth edge is never perfectly sharp. */
export const TIGHT = 0.045;
/** Camera height above the table, in cells. */
export const EYE = 15;

const STEP = 0.1;

export type Profile = { x: Float32Array; z: Float32Array; tilt: Float32Array };

/** Position, height, and slope along the cloth, sampled every 0.1 cell. */
export function profile(b: Bend, size: number, out?: Profile): Profile {
  const n = Math.round(size / STEP) + 1;
  const p = out ?? {
    x: new Float32Array(n),
    z: new Float32Array(n),
    tilt: new Float32Array(n)
  };
  const { hinge, angle } = b;
  const r = Math.max(b.r, TIGHT * 0.5);
  const end = hinge + r * angle;
  const trail = 0.32 * Math.sin(angle);
  // Once the flap is over, it settles onto the cloth away from the fold.
  const over = Math.max(0, (angle - 2.4) / (PI - 2.4));
  const rollX = r * Math.sin(angle);
  const rollZ = r * (1 - Math.cos(angle));
  let x = hinge + rollX;
  let z = rollZ;
  for (let i = 0; i < n; i++) {
    const s = i * STEP;
    if (s <= hinge) {
      p.x[i] = s;
      p.z[i] = 0;
      p.tilt[i] = 0;
    } else if (s <= end) {
      const a = (s - hinge) / r;
      p.x[i] = hinge + r * Math.sin(a);
      p.z[i] = r * (1 - Math.cos(a));
      p.tilt[i] = a;
    } else {
      const from = Math.max(end, s - STEP);
      const t = (from + s) / 2 - end;
      const a = Math.max(0, angle - trail * t);
      const d = s - from;
      x += Math.cos(a) * d;
      z += Math.sin(a) * d;
      const settle = 1 - over * 0.6 * (1 - Math.exp(-(s - end) * 1.1));
      p.x[i] = x;
      p.z[i] = Math.max(0, z) * settle;
      p.tilt[i] = a;
    }
  }
  return p;
}

const read = (list: Float32Array, s: number) => {
  const at = Math.min(Math.max(s / STEP, 0), list.length - 1.0001);
  const i = Math.floor(at);
  return list[i] + (list[i + 1] - list[i]) * (at - i);
};
export const sample = (p: Profile, s: number) => ({
  x: read(p.x, s),
  z: read(p.z, s),
  tilt: read(p.tilt, s)
});

/** Things nearer the eye look a little larger and farther from the center. */
export const nearness = (z: number) => 1 / (1 - z / EYE);

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Where the fold runs for a finger that has folded the cloth at `c`. */
function hingeFor(c: number, first: number): { hinge: number; line: number } {
  const tight = (PI * TIGHT) / 2;
  const line = Math.max(1, Math.min(first, Math.round(c)));
  const u = c - line;
  // Loose cloth rolls at the grid line, so the fold stays exactly on it...
  if (u >= tight) {
    const slack = line === first ? 0 : 0.25 * smooth(Math.max(0, (u - 0.3) / 0.2));
    return { hinge: line + slack, line };
  }
  // ...tight cloth pulls the fold along, then slips to the next line.
  const slip = line === 1 ? 0 : smooth(Math.min(1, Math.max(0, (-u - 0.35) / 0.15)));
  return { hinge: c - tight - slip * (0.25 - tight), line };
}

/**
 * Bends the cloth so that the grabbed point is exactly under the finger.
 * `grab` and `finger` are measured along the cloth from the side that stays;
 * `middle` is where the eye looks, for the small effect of height.
 */
export function hold(grab: number, finger: number, size: number, middle = size / 2): Hold {
  const g = Math.min(size, Math.max(grab, 1.45));
  const p = finger + g - grab;
  const first = Math.max(1, Math.min(size - 1, Math.floor(g - 0.45)));
  const reach = g - first;
  const r = Math.min(0.3, (reach * 0.85) / PI);
  const seen = (b: Bend) => {
    const at = sample(profile(b, size), g);
    return middle + (at.x - middle) * nearness(at.z);
  };
  // First the flap stands up and turns over around the nearest line...
  if (p > seen({ hinge: first, r, angle: PI })) {
    let low = 0;
    let high = PI;
    for (let i = 0; i < 22; i++) {
      const mid = (low + high) / 2;
      if (seen({ hinge: first, r, angle: mid }) > p) low = mid;
      else high = mid;
    }
    const angle = p >= g ? 0 : (low + high) / 2;
    return { hinge: first, r, angle, line: first, ready: angle > PI * 0.52 };
  }
  // ...then it lies on the cloth, and pulling on moves the fold.
  let target = p;
  let bent: Hold = { hinge: first, r, angle: PI, line: first, ready: true };
  for (let i = 0; i < 7; i++) {
    const c = Math.max(0.62, (g + target) / 2);
    const { hinge, line } = hingeFor(c, first);
    bent = { hinge, r: Math.max(TIGHT, (2 * (c - hinge)) / PI), angle: PI, line, ready: true };
    target += p - seen(bent);
  }
  return bent;
}
