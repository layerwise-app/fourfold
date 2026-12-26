import {
  type Cloth,
  type Crease,
  type Fold,
  type Folded,
  type Picture,
  type Side,
  compare,
  creases as creaseLines,
  edgeShift,
  fold,
  isAcross,
  look,
  samePicture,
  showsBack,
  spread
} from '~/game/rules';
import type { PrintFamily } from '~/prints/types';
import { type Bend, EYE, type Hold, TIGHT, type Profile, hold, profile, sample } from './bend';
import { type Program, WEAVE, clothTexture, layout, program } from './gl';
import { type Colors, backOf, canvasOf, frontOf, paintCells } from './paint';

const CELL_VERTEX = `
in vec3 a_at; in vec4 a_top; in vec4 a_under; in vec3 a_normal; in vec2 a_pale;
uniform vec2 u_middle; uniform vec2 u_center; uniform vec2 u_view; uniform float u_cell;
out vec3 v_top; out vec3 v_under; out vec3 v_normal; out vec2 v_pale; out float v_z; out vec2 v_screen;
void main() {
  float near = 1.0 / (1.0 - a_at.z / ${EYE.toFixed(1)});
  vec2 p = u_center + (a_at.xy - u_middle) * near * u_cell;
  v_top = a_top.xyz; v_under = a_under.xyz; v_normal = a_normal; v_pale = a_pale; v_z = a_at.z;
  v_screen = p / u_view;
  gl_Position = vec4(p.x / u_view.x * 2.0 - 1.0, 1.0 - p.y / u_view.y * 2.0, 0.0, 1.0);
}`;

const CELL_FRAGMENT = `
in vec3 v_top; in vec3 v_under; in vec3 v_normal; in vec2 v_pale; in float v_z; in vec2 v_screen;
uniform sampler2D u_front; uniform sampler2D u_back; uniform sampler2D u_shadow;
uniform vec2 u_size; uniform float u_plain;
out vec4 color;
${WEAVE}
void main() {
  vec3 n = normalize(v_normal);
  bool top = n.z >= 0.0;
  vec3 at = top ? v_top : v_under;
  float pale = top ? v_pale.x : v_pale.y;
  if (!top) n = -n;
  vec2 uv = at.xy / u_size;
  vec3 ink = at.z < 0.5 ? texture(u_front, uv).rgb : texture(u_back, uv).rgb;
  vec2 rim = min(at.xy, u_size - at.xy);
  float hem = min(rim.x, rim.y);
  float edge = fwidth(hem);
  vec3 c = mix(weave(ink, at.xy, at.z * 7.0), ink, u_plain);
  // A narrow hem with a line of stitches.
  c *= 1.0 - 0.13 * (1.0 - smoothstep(0.055, 0.055 + edge, abs(hem - 0.012)));
  c *= 1.0 - 0.10 * (1.0 - smoothstep(0.0, 0.02 + edge, abs(hem - 0.07)));
  vec3 light = normalize(vec3(-0.55, -0.62, 1.0));
  c *= max(0.68, 1.0 + (top ? 0.75 : 0.42) * (dot(n, light) - light.z));
  c = mix(c, vec3(0.905, 0.915, 0.89), pale * 0.56);
  float shade = texture(u_shadow, vec2(v_screen.x, 1.0 - v_screen.y)).g;
  // The part that is turned over casts the shadow and doesn't catch it.
  if (top) c *= 1.0 - 0.46 * shade * (1.0 - smoothstep(0.02, 0.2, v_z));
  color = vec4(c, 1.0);
}`;

const SHADOW_VERTEX = `
in vec3 a_at;
uniform vec2 u_middle; uniform vec2 u_center; uniform vec2 u_view; uniform float u_cell; uniform float u_rise; uniform float u_lift;
out float v_z;
void main() {
  float z = a_at.z + u_rise;
  vec2 p = u_center + (a_at.xy + z * vec2(0.42, 0.5) - u_middle) * u_cell;
  v_z = a_at.z;
  gl_Position = vec4(p.x / u_view.x * 2.0 - 1.0, 1.0 - p.y / u_view.y * 2.0, 0.0, 1.0);
}`;
const SHADOW_FRAGMENT = `
in float v_z; uniform float u_lift; out vec4 color;
void main() { color = vec4(smoothstep(u_lift * 0.02, u_lift * 0.10 + 1e-5, v_z + (1.0 - u_lift))); }`;

const FULL_VERTEX = `
out vec2 v_at;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v_at = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const BLUR_FRAGMENT = `
in vec2 v_at; uniform sampler2D u_from; uniform vec2 u_step; out vec4 color;
void main() {
  color = texture(u_from, v_at) * 0.196;
  color += (texture(u_from, v_at + u_step * 1.41) + texture(u_from, v_at - u_step * 1.41)) * 0.297;
  color += (texture(u_from, v_at + u_step * 3.29) + texture(u_from, v_at - u_step * 3.29)) * 0.0945;
  color += (texture(u_from, v_at + u_step * 5.18) + texture(u_from, v_at - u_step * 5.18)) * 0.0104;
}`;
const TABLE_FRAGMENT = `
in vec2 v_at; uniform sampler2D u_from; out vec4 color;
void main() { color = vec4(vec3(0.09, 0.11, 0.08), 1.0) * texture(u_from, v_at).r * 0.42; }`;

const LINE_VERTEX = `
in vec2 a_at; in vec4 a_color;
uniform vec2 u_middle; uniform vec2 u_center; uniform vec2 u_view; uniform float u_cell;
out vec4 v_color;
void main() {
  vec2 p = u_center + (a_at - u_middle) * u_cell;
  v_color = a_color;
  gl_Position = vec4(p.x / u_view.x * 2.0 - 1.0, 1.0 - p.y / u_view.y * 2.0, 0.0, 1.0);
}`;
const LINE_FRAGMENT = `in vec4 v_color; out vec4 color; void main() { color = vec4(v_color.rgb * v_color.a, v_color.a); }`;

const FIELDS = [
  ['a_at', 3],
  ['a_top', 4],
  ['a_under', 4],
  ['a_normal', 3],
  ['a_pale', 2]
] as const;
const FLOATS = 16;

export type StageEvents = {
  /** A fold was let go or undone; `folds` is the new list. */
  onChange(folds: Fold[], why: 'fold' | 'undo' | 'reset'): void;
  /** The cloth came to rest. */
  onRest?(): void;
  /** A side is held over a line, or not any more. */
  onHold?(fold: Fold | null): void;
  onSound?(sound: 'lift' | 'snap' | 'slide'): void;
};

/** A side of the cloth that is off the table. */
type Flap = {
  side: Side;
  state: Folded;
  size: number;
  bend: Bend;
  line: number;
  /** Where the finger is along the fold, and how far it strayed sideways. */
  along: number;
  stray: number;
};

type Motion = {
  time: number;
  length: number;
  step(t: number): void;
  end(): void;
  /** Pale cells turn clear again, because the choice is made. */
  clear: boolean;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const PI = Math.PI;

/**
 * The cloth on the table. It keeps the folds, follows the finger, and draws.
 * The page tells it what to do and listens to `StageEvents`.
 */
export class Stage {
  private gl: WebGL2RenderingContext;
  private cells!: Program;
  private shadow!: Program;
  private blur!: Program;
  private table!: Program;
  private lines!: Program;
  private vao!: WebGLVertexArrayObject;
  private shadowVao!: WebGLVertexArrayObject;
  private lineVao!: WebGLVertexArrayObject;
  private emptyVao!: WebGLVertexArrayObject;
  private buffer!: WebGLBuffer;
  private index!: WebGLBuffer;
  private lineBuffer!: WebGLBuffer;
  private targets: { texture: WebGLTexture; frame: WebGLFramebuffer }[] = [];
  private front: WebGLTexture | null = null;
  private back: WebGLTexture | null = null;
  private data = new Float32Array(0);
  private order = new Uint16Array(0);

  private cloth!: Cloth;
  private goal!: Picture;
  private art!: { family: PrintFamily; colors: Colors };
  private state!: Folded;
  /** Where the top left corner of the folded cloth lies on the table. */
  private origin = { x: 0, y: 0 };
  private middle = { x: 3, y: 3 };
  private flap: Flap | null = null;
  private motion: Motion | null = null;
  private queue: (() => void)[] = [];
  private pale: { top: Float32Array; under: Float32Array } = {
    top: new Float32Array(0),
    under: new Float32Array(0)
  };
  private held: Fold | null = null;
  private hintLine: { across: boolean; line: number } | null = null;
  private creased: Crease[] = [];
  private frame = 0;
  private last = 0;
  private view = { w: 1, h: 1, ratio: 1 };
  private place = { x: 0, y: 0, cell: 60 };
  private lost = false;

  folds: Fold[] = [];
  /** Off while the page shows something else, such as the finished cloth. */
  enabled = true;
  /** Milliseconds each of the last frames took, for tests. */
  readonly frames: number[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private events: StageEvents,
    public calm = false
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true
    });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    this.setup();
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
  }

  private onLost = (event: Event) => {
    event.preventDefault();
    this.lost = true;
  };
  private onRestored = () => {
    this.lost = false;
    this.targets = [];
    this.front = this.back = null;
    this.setup();
    this.print();
    this.resizeTargets();
    this.wake();
  };

  private setup() {
    const { gl } = this;
    this.cells = program(gl, CELL_VERTEX, CELL_FRAGMENT);
    this.shadow = program(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
    this.blur = program(gl, FULL_VERTEX, BLUR_FRAGMENT);
    this.table = program(gl, FULL_VERTEX, TABLE_FRAGMENT);
    this.lines = program(gl, LINE_VERTEX, LINE_FRAGMENT);
    this.buffer = gl.createBuffer();
    this.index = gl.createBuffer();
    this.lineBuffer = gl.createBuffer();
    this.vao = layout(gl, this.cells, this.buffer, FIELDS, this.index);
    this.shadowVao = layout(
      gl,
      this.shadow,
      this.buffer,
      [['a_at', 3], ['', FLOATS - 3]],
      this.index
    );
    this.lineVao = layout(gl, this.lines, this.lineBuffer, [['a_at', 2], ['a_color', 4]]);
    this.emptyVao = gl.createVertexArray();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.frame = -1;
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    const { gl } = this;
    for (const t of [this.front, this.back, ...this.targets.map((x) => x.texture)])
      if (t) gl.deleteTexture(t);
  }

  /** Puts a cloth on the table with some folds already made. */
  lay(
    cloth: Cloth,
    goal: Picture,
    art: { family: PrintFamily; colors: Colors },
    folds: readonly Fold[] = []
  ) {
    this.cloth = cloth;
    this.goal = goal;
    this.art = art;
    this.motion = null;
    this.queue = [];
    this.flap = null;
    this.hintLine = null;
    this.creased = [];
    this.settle(folds);
    this.print();
    this.middle = this.centerOf(this.state, this.origin);
    this.wake();
  }

  /** Same cloth, other colors. */
  dye(colors: Colors) {
    this.art = { ...this.art, colors };
    this.print();
    this.wake();
  }

  private settle(folds: readonly Fold[]) {
    this.folds = [...folds];
    this.state = spread(this.cloth);
    this.origin = { x: 0, y: 0 };
    for (const f of folds) {
      this.shiftOrigin(this.state, f);
      this.state = fold(this.state, f);
    }
    this.clearPale();
  }

  private shiftOrigin(state: Folded, f: Fold, back = false) {
    const by = edgeShift(state, f) * (back ? -1 : 1);
    if (isAcross(f.side)) this.origin.x += by;
    else this.origin.y += by;
  }

  private clearPale() {
    const n = this.state.stacks.length;
    this.pale = { top: new Float32Array(n), under: new Float32Array(n) };
  }

  private centerOf(state: Folded, origin: { x: number; y: number }) {
    return { x: origin.x + state.w / 2, y: origin.y + state.h / 2 };
  }

  private print() {
    const { cloth, art, gl } = this;
    if (!cloth) return;
    const cell = Math.min(256, Math.max(96, Math.ceil((this.place.cell * this.view.ratio) / 32) * 32 + 32));
    const make = (picture: Picture, old: WebGLTexture | null) => {
      const [canvas, g] = canvasOf(cloth.w * cell, cloth.h * cell);
      paintCells(g, art.family, art.colors, picture, 0, 0, cell);
      return clothTexture(gl, canvas, old);
    };
    this.front = make(frontOf(cloth), this.front);
    this.back = make(backOf(cloth), this.back);
  }

  /** Sizes in CSS pixels; `x` and `y` are where the middle of the cloth lies. */
  resize(width: number, height: number, x: number, y: number, cell: number) {
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      3,
      Math.sqrt(5_000_000 / Math.max(1, width * height))
    );
    const bigger = Math.abs(cell * ratio - this.place.cell * this.view.ratio) > 24;
    this.view = { w: width, h: height, ratio };
    this.place = { x, y, cell };
    this.shadowCell = cell;
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.resizeTargets();
    if (bigger) this.print();
    if (this.cloth) this.draw();
  }

  private resizeTargets() {
    const { gl } = this;
    for (const t of this.targets) {
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.frame);
    }
    const [w, h] = this.shadowSize();
    this.targets = [0, 1].map(() => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
      for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, frame };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private shadowSize(): [number, number] {
    // About 13 dots for each cell: soft on every screen and cheap on phones.
    const dots = 13 / this.shadowCell;
    return [Math.max(8, Math.round(this.view.w * dots)), Math.max(8, Math.round(this.view.h * dots))];
  }
  private shadowCell = 60;

  // ---- The finger ---------------------------------------------------------

  private grab: {
    x: number;
    y: number;
    side: Side | null;
    at: number;
    hold: Hold | null;
  } | null = null;

  private toTable(px: number, py: number) {
    const { x, y, cell } = this.place;
    return {
      x: this.middle.x + (px - x) / cell,
      y: this.middle.y + (py - y) / cell
    };
  }

  /** Is this point, in CSS pixels, on the cloth (or close to its edge)? */
  touches(px: number, py: number, near = 0.35): boolean {
    const p = this.toTable(px, py);
    return (
      p.x > this.origin.x - near &&
      p.y > this.origin.y - near &&
      p.x < this.origin.x + this.state.w + near &&
      p.y < this.origin.y + this.state.h + near
    );
  }

  press(px: number, py: number): boolean {
    if (!this.enabled) return false;
    this.finish();
    this.setFlap(null);
    if (!this.touches(px, py)) return false;
    this.middle = this.centerOf(this.state, this.origin);
    const p = this.toTable(px, py);
    this.grab = { ...p, side: null, at: 0, hold: null };
    return true;
  }

  drag(px: number, py: number) {
    const { grab, state, origin } = this;
    if (!grab) return;
    const p = this.toTable(px, py);
    const dx = p.x - grab.x;
    const dy = p.y - grab.y;
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    if (!grab.side || far < 0.45) {
      if (far < 0.06) {
        if (grab.side) this.setFlap(null);
        grab.side = null;
        return;
      }
      const across =
        Math.abs(dx) === Math.abs(dy)
          ? grab.side === null || isAcross(grab.side)
          : Math.abs(dx) > Math.abs(dy);
      let side: Side = across ? (dx < 0 ? 'R' : 'L') : dy < 0 ? 'B' : 'T';
      if ((across ? state.w : state.h) < 2) side = across ? (dy < 0 ? 'B' : 'T') : dx < 0 ? 'R' : 'L';
      if ((isAcross(side) ? state.w : state.h) < 2) return;
      if (grab.side !== side) {
        if (grab.side === null) this.events.onSound?.('lift');
        grab.side = side;
      }
    }
    const { side } = grab;
    if (!side) return;
    const across = isAcross(side);
    const size = across ? state.w : state.h;
    const low = side === 'L' || side === 'T';
    // Distance along the cloth from the side that stays.
    const along = (at: { x: number; y: number }) => {
      const v = across ? at.x - origin.x : at.y - origin.y;
      return low ? size - v : v;
    };
    const from = Math.min(size, Math.max(0, along(grab)));
    const to = Math.min(from, along(p));
    const bent = hold(from, to, size, along(this.middle));
    grab.hold = bent;
    grab.at = from;
    this.setFlap({
      side,
      state,
      size,
      bend: bent,
      line: bent.line,
      along: across ? grab.y - origin.y : grab.x - origin.x,
      stray: Math.max(-0.6, Math.min(0.6, across ? dy : dx))
    });
    this.wake();
  }

  release() {
    const { grab, flap } = this;
    this.grab = null;
    if (!grab?.hold || !flap) return this.lower();
    if (grab.hold.ready) this.land(this.foldOf(flap));
    else this.slideBack();
  }

  cancel() {
    if (!this.grab) return;
    this.grab = null;
    this.slideBack();
  }

  private foldOf({ side, line, size }: Flap): Fold {
    return { side, line: side === 'L' || side === 'T' ? size - line : line };
  }

  private setFlap(flap: Flap | null) {
    this.flap = flap;
    const now = flap ? this.foldOf(flap) : null;
    if (now?.side !== this.held?.side || now?.line !== this.held?.line) {
      this.held = now;
      this.events.onHold?.(now);
    }
  }

  // ---- Movements ----------------------------------------------------------

  private play(length: number, step: (t: number) => void, end: () => void, clear = false) {
    this.motion = { time: 0, length: this.calm ? 0.001 : length, step, end, clear };
    this.wake();
  }

  /** Jumps to the end of whatever is moving. */
  finish() {
    for (let i = 0; i < 40 && (this.motion || this.queue.length); i++) {
      const m = this.motion;
      this.motion = null;
      if (m) {
        m.step(1);
        m.end();
      } else this.queue.shift()?.();
    }
  }

  get busy() {
    return this.motion !== null || this.queue.length > 0 || this.grab !== null;
  }

  private land(move: Fold) {
    const flap = this.flap!;
    const from = { ...flap.bend };
    const stray = flap.stray;
    const target = flap.line;
    this.folds = [...this.folds, move];
    const down = 0.05 + 0.2 * (1 - from.angle / PI);
    this.events.onChange(this.folds, 'fold');
    let snapped = false;
    this.play(
      down + 0.26,
      (t) => {
        const time = t * (down + 0.26);
        const a = Math.min(1, time / down);
        const b = Math.max(0, (time - down) / 0.26);
        if (b > 0 && !snapped) {
          snapped = true;
          this.events.onSound?.('snap');
        }
        // Drops, then a small bounce that dies away.
        const bounce = Math.abs(Math.cos(b * PI * 1.5)) * (1 - b) ** 2;
        this.flap = {
          ...flap,
          stray: stray * (1 - a),
          bend: {
            hinge: from.hinge + (target - from.hinge) * a * a,
            angle: from.angle + (PI - from.angle) * a * a,
            r: a < 1 ? from.r + (0.15 - from.r) * a : TIGHT * 0.6 + 0.13 * bounce
          }
        };
      },
      () => {
        this.shiftOrigin(this.state, move);
        this.state = fold(this.state, move);
        this.setFlap(null);
        this.clearPale();
        this.events.onRest?.();
      },
      true
    );
  }

  private slideBack() {
    const flap = this.flap;
    if (!flap) return;
    const from = { ...flap.bend };
    this.events.onSound?.('slide');
    this.play(
      0.24,
      (t) => {
        const e = 1 - (1 - t) ** 3;
        this.flap = {
          ...flap,
          stray: flap.stray * (1 - e),
          bend: { ...from, angle: from.angle * (1 - e) }
        };
      },
      () => {
        this.setFlap(null);
        this.clearPale();
      },
      true
    );
  }

  private flapFor(state: Folded, f: Fold, bend: Omit<Bend, 'hinge'>): Flap {
    const size = isAcross(f.side) ? state.w : state.h;
    const line = f.side === 'L' || f.side === 'T' ? size - f.line : f.line;
    return {
      side: f.side,
      state,
      size,
      line,
      bend: { hinge: line, ...bend },
      along: (isAcross(f.side) ? state.h : state.w) / 2,
      stray: 0
    };
  }

  /** Lifts a side to show what Enter would fold. */
  peek(f: Fold | null) {
    this.finish();
    this.grab = null;
    if (!f) return this.lower();
    const angle = 0.62;
    this.setFlap(this.flapFor(this.state, f, { r: 0.3, angle: 0 }));
    const flap = this.flap!;
    this.play(
      0.16,
      (t) => (this.flap = { ...flap, bend: { ...flap.bend, angle: angle * ease(t) } }),
      () => {}
    );
  }

  private lower() {
    if (this.flap) this.slideBack();
  }

  /** Lifts a side a little and lets it fall: a wordless "pull here". */
  nudge(f: Fold) {
    if (this.busy || this.flap) return;
    const flap = this.flapFor(this.state, f, { r: 0.35, angle: 0 });
    this.play(
      1.5,
      (t) => {
        const up = Math.sin(PI * t) ** 2;
        this.flap = { ...flap, bend: { ...flap.bend, angle: 1.25 * up } };
      },
      () => {
        this.flap = null;
      }
    );
  }

  /** Makes a fold from a key or a hint. */
  make(f: Fold) {
    this.finish();
    this.grab = null;
    const start = this.flap && this.held?.side === f.side && this.held.line === f.line ? this.flap.bend.angle : 0;
    const flap = this.flapFor(this.state, f, { r: 0.3, angle: start });
    this.setFlap(flap);
    this.events.onSound?.('lift');
    this.play(
      0.38,
      (t) => (this.flap = { ...flap, bend: { ...flap.bend, angle: start + (PI - start) * 0.93 * ease(t) } }),
      () => this.land(f)
    );
  }

  /** Takes back the last fold. */
  undo(why: 'undo' | 'reset' = 'undo', quick = 1) {
    this.finish();
    this.grab = null;
    this.setFlap(null);
    const last = this.folds.at(-1);
    if (!last) return;
    this.folds = this.folds.slice(0, -1);
    this.openLast(last, 0.4 * quick, () => this.events.onRest?.());
    this.events.onSound?.('slide');
    this.events.onChange(this.folds, why);
  }

  private openLast(last: Fold, length: number, done: () => void) {
    let before = spread(this.cloth);
    for (const f of this.folds) before = fold(before, f);
    this.shiftOrigin(before, last, true);
    this.state = before;
    this.clearPale();
    const flap = this.flapFor(before, last, { r: TIGHT, angle: PI });
    this.flap = flap;
    this.play(
      length,
      (t) => {
        const e = ease(t);
        this.flap = {
          ...flap,
          bend: { ...flap.bend, r: TIGHT + (0.34 - TIGHT) * Math.min(1, e * 4), angle: PI * (1 - e) }
        };
      },
      () => {
        this.flap = null;
        done();
      }
    );
  }

  /** Opens everything, 1 fold after another. */
  reset() {
    this.finish();
    const n = this.folds.length;
    if (!n) return;
    const next = () => {
      if (!this.folds.length) return;
      const last = this.folds.at(-1)!;
      this.folds = this.folds.slice(0, -1);
      this.openLast(last, Math.max(0.16, 0.5 / n), () => {
        if (this.folds.length) next();
        else this.events.onRest?.();
      });
    };
    this.events.onSound?.('slide');
    next();
    this.events.onChange([], 'reset');
  }

  /** The end: opens fold by fold and leaves its crease lines on the cloth. */
  unfold(): Promise<void> {
    this.finish();
    this.enabled = false;
    this.hintLine = null;
    this.creased = creaseLines(this.cloth, this.folds);
    return new Promise((resolve) => {
      const next = () => {
        const last = this.folds.at(-1);
        if (!last) return resolve();
        this.events.onSound?.('slide');
        this.folds = this.folds.slice(0, -1);
        this.openLast(last, 0.52, next);
      };
      this.play(0.45, () => {}, next);
    });
  }

  /** Carries the open cloth to a place on the page, such as a clothesline. */
  carry(x: number, y: number, cell: number): Promise<void> {
    const from = { ...this.place };
    return new Promise((resolve) =>
      this.play(
        0.75,
        (t) => {
          const e = ease(t);
          this.place = {
            x: from.x + (x - from.x) * e,
            y: from.y + (y - from.y) * e - Math.sin(PI * t) * 0.35 * from.cell,
            cell: from.cell + (cell - from.cell) * e
          };
        },
        resolve
      )
    );
  }

  showLine(f: Fold | null) {
    this.hintLine = f && { across: isAcross(f.side), line: f.line };
    this.wake();
  }

  get solved() {
    return samePicture(look(this.cloth, this.state), this.goal);
  }

  // ---- Drawing ------------------------------------------------------------

  wake() {
    if (this.frame === 0) {
      this.last = 0;
      this.frame = requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number) => {
    if (this.frame === -1) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    if (this.last) {
      this.frames.push(now - this.last);
      if (this.frames.length > 600) this.frames.shift();
    }
    this.last = now;
    let moving = this.grab !== null;
    if (this.motion) {
      const m = this.motion;
      m.time += dt;
      const t = Math.min(1, m.time / m.length);
      m.step(t);
      if (t >= 1 && this.motion === m) {
        this.motion = null;
        m.end();
      }
      moving = true;
    }
    // The cloth is drawn back to the middle of the table when it comes to rest.
    if (!this.grab) {
      const goal = this.centerOf(this.flap ? this.flap.state : this.state, this.origin);
      const pull = this.calm ? 1 : 1 - Math.exp(-dt * (this.flap ? 5 : 11));
      for (const axis of ['x', 'y'] as const) {
        const gap = goal[axis] - this.middle[axis];
        this.middle[axis] = Math.abs(gap) < 0.002 ? goal[axis] : this.middle[axis] + gap * pull;
        if (gap) moving = true;
      }
    }
    if (this.fade(dt)) moving = true;
    this.draw();
    this.frame = moving ? requestAnimationFrame(this.tick) : 0;
  };

  /** Turns cells pale that would not match if the held side came down now. */
  private fade(dt: number): boolean {
    const { state, pale, held, cloth, goal } = this;
    const n = state.stacks.length;
    const top = new Float32Array(n);
    const under = new Float32Array(n);
    if (held && this.flap && !this.motion?.clear) {
      const next = fold(state, held);
      const match = compare(look(cloth, next), goal).cells;
      const across = isAcross(held.side);
      const low = held.side === 'L' || held.side === 'T';
      const shift = edgeShift(state, held);
      for (let i = 0; i < n; i++) {
        const x = i % state.w;
        const y = Math.floor(i / state.w);
        const at = across ? x : y;
        const moves = low ? at < held.line : at >= held.line;
        const to = (moves ? 2 * held.line - 1 - at : at) - shift;
        const ok = match[across ? y * next.w + to : to * next.w + x];
        if (moves) under[i] = ok ? 0 : 1;
        else top[i] = ok ? 0 : 1;
      }
    }
    const speed = this.calm ? 1 : 1 - Math.exp(-dt * 16);
    let moving = false;
    for (const [now, then] of [
      [pale.top, top],
      [pale.under, under]
    ])
      for (let i = 0; i < n; i++) {
        const gap = then[i] - now[i];
        if (Math.abs(gap) < 0.01) now[i] = then[i];
        else {
          now[i] += gap * speed;
          moving = true;
        }
      }
    return moving;
  }

  private count = 0;
  private quads = 0;

  /** Builds every cell as a small mesh, bent if part of it is off the table. */
  private build() {
    const { flap, origin, pale } = this;
    const state = flap ? flap.state : this.state;
    const { w, h, stacks } = state;
    const across = flap ? isAcross(flap.side) : true;
    const low = flap ? flap.side === 'L' || flap.side === 'T' : false;
    const [length, width] = across ? [w, h] : [h, w];
    const fine = 10;
    const side = flap ? 4 : 1;

    // The flap is a little behind the finger farther along the fold.
    const profiles: Profile[] = [];
    if (flap) {
      const lag = 0.16 * Math.sin(flap.bend.angle);
      for (let j = 0; j <= width * side; j++) {
        const away = Math.min(1, (j / side - flap.along) ** 2 / 16);
        profiles.push(profile({ ...flap.bend, angle: flap.bend.angle * (1 - lag * away * (this.grab ? 1 : 0.4)) }, length));
      }
    }
    const flat = flap ? Math.floor(flap.bend.hinge - 1e-6) : length;

    let quads = 0;
    let vertices = 0;
    for (let a = 0; a < length; a++) {
      const steps = a >= flat ? fine : 1;
      const sides = a >= flat ? side : 1;
      quads += steps * sides * width;
      vertices += (steps + 1) * (sides + 1) * width;
    }
    if (this.data.length < vertices * FLOATS) this.data = new Float32Array(vertices * FLOATS);
    if (this.order.length < quads * 6) this.order = new Uint16Array(quads * 6);
    const { data, order } = this;
    let v = 0;
    let q = 0;

    // From the fold outward, so the flap covers what lies below it.
    for (let a = 0; a < length; a++) {
      const at = low ? length - 1 - a : a;
      const bent = a >= flat;
      const steps = bent ? fine : 1;
      const sides = bent ? side : 1;
      for (let b = 0; b < width; b++) {
        const i = across ? b * w + at : at * w + b;
        const stack = stacks[i];
        const topLayer = stack[stack.length - 1];
        const bottom = stack[0];
        for (let k = 0; k <= steps; k++) {
          for (let j = 0; j <= sides; j++) {
            const s = a + k / steps;
            const along = b + j / sides;
            let x = s;
            let z = 0;
            let tilt = 0;
            let drift = 0;
            if (bent) {
              const p = sample(profiles[Math.round(along * side)], s);
              ({ x, z, tilt } = p);
              const reach = Math.max(0, (s - flap!.bend.hinge) / Math.max(0.6, flap!.size - flap!.bend.hinge));
              drift = flap!.stray * reach * Math.min(1, flap!.bend.angle);
            }
            const u = low ? length - x : x;
            data[v] = origin.x + (across ? u : along + drift);
            data[v + 1] = origin.y + (across ? along + drift : u);
            data[v + 2] = z;
            // Place in the cell, then on the open cloth.
            const cu = low ? 1 - k / steps : k / steps;
            const cx = across ? cu : j / sides;
            const cy = across ? j / sides : cu;
            this.texel(v + 3, topLayer, cx, cy, showsBack(topLayer));
            this.texel(v + 7, bottom, cx, cy, !showsBack(bottom));
            const lean = -Math.sin(tilt) * (low ? -1 : 1);
            data[v + 11] = across ? lean : 0;
            data[v + 12] = across ? 0 : lean;
            data[v + 13] = Math.cos(tilt);
            data[v + 14] = pale.top[i] ?? 0;
            data[v + 15] = pale.under[i] ?? 0;
            v += FLOATS;
          }
        }
      }
      // In strips across the whole flap: nearer strips cover farther ones, and
      // no cell can paint over the raised part of its neighbor.
      const each = (steps + 1) * (sides + 1);
      const first = v / FLOATS - each * width;
      for (let k = 0; k < steps; k++)
        for (let b = 0; b < width; b++)
          for (let j = 0; j < sides; j++) {
            const p = first + b * each + k * (sides + 1) + j;
            const o = p + sides + 1;
            order[q++] = p;
            order[q++] = p + 1;
            order[q++] = o;
            order[q++] = o;
            order[q++] = p + 1;
            order[q++] = o + 1;
          }
    }
    this.count = q;
    // Quads that lie flat come first and never throw a shadow on the cloth.
    this.quads = Math.min(q, flat * width * 6);
    const { gl } = this;
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, v), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order.subarray(0, q), gl.DYNAMIC_DRAW);
  }

  private texel(at: number, layer: number, cx: number, cy: number, back: boolean) {
    const cell = layer >> 2;
    const { data, cloth } = this;
    data[at] = (cell % cloth.w) + (layer & 1 ? 1 - cx : cx);
    data[at + 1] = Math.floor(cell / cloth.w) + (layer & 2 ? 1 - cy : cy);
    data[at + 2] = back ? 1 : 0;
    data[at + 3] = 0;
  }

  /** Soft steps where cloth lies on cloth, creases, and the hinted line. */
  private strokes(): Float32Array {
    const { flap, origin } = this;
    const state = flap ? flap.state : this.state;
    const { w, h, stacks } = state;
    const out: number[] = [];
    const quad = (x: number, y: number, dx: number, dy: number, ex: number, ey: number, a: readonly number[], b: readonly number[]) => {
      const p = [x + origin.x, y + origin.y];
      out.push(p[0], p[1], ...a, p[0] + ex, p[1] + ey, ...a, p[0] + dx, p[1] + dy, ...b);
      out.push(p[0] + dx, p[1] + dy, ...b, p[0] + ex, p[1] + ey, ...a, p[0] + dx + ex, p[1] + dy + ey, ...b);
    };
    const dark = (alpha: number) => [0.07, 0.09, 0.06, alpha];
    const bright = (alpha: number) => [1, 1, 0.97, alpha];
    // Lines on cells that are off the table would float, so leave those out.
    const lifted = (x: number, y: number) => {
      if (!flap) return false;
      const at = isAcross(flap.side) ? x : y;
      const low = flap.side === 'L' || flap.side === 'T';
      return low ? flap.size - at > flap.bend.hinge + 1e-3 : at + 1 > flap.bend.hinge + 1e-3;
    };
    const creased = new Set(this.creased.map((c) => c.cell * 2 + (c.across ? 1 : 0)));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        for (const across of [true, false]) {
          const [nx, ny] = across ? [x + 1, y] : [x, y + 1];
          if (nx >= w || ny >= h || lifted(x, y) || lifted(nx, ny)) continue;
          const a = stacks[y * w + x];
          const b = stacks[ny * w + nx];
          const ta = a[a.length - 1];
          const tb = b[b.length - 1];
          const [ca, cb] = [ta >> 2, tb >> 2];
          const step = Math.abs(ca - cb);
          const joined =
            (ta & 3) === (tb & 3) &&
            step === (across ? 1 : this.cloth.w) &&
            (!across || Math.floor(ca / this.cloth.w) === Math.floor(cb / this.cloth.w));
          const [ex, ey] = across ? [0, 1] : [1, 0];
          const line = (offset: number, wide: number, from: readonly number[], to: readonly number[]) =>
            quad(nx + (across ? offset : 0), ny + (across ? 0 : offset), across ? wide : 0, across ? 0 : wide, ex, ey, from, to);
          if (joined) {
            if (creased.has(Math.min(ca, cb) * 2 + (across ? 1 : 0))) {
              line(0, -0.1, dark(0.2), dark(0));
              line(0, 0.1, bright(0.34), bright(0));
              line(-0.012, 0.024, dark(0.22), dark(0.22));
            }
            continue;
          }
          // The thicker side lies on top and shades the thinner one. The
          // light comes from the top left, so shadows are longer on the right.
          const high = a.length >= b.length;
          if (high) {
            line(0, 0.2, dark(0.46), dark(0));
            line(0, -0.05, bright(0.3), bright(0));
          } else {
            line(0, -0.12, dark(0.46), dark(0));
            line(0, 0.05, bright(0.4), bright(0));
          }
        }
    const dashes = (across: boolean, at: number, strong: boolean) => {
      const length = across ? h : w;
      const wide = strong ? 0.075 : 0.04;
      for (let t = 0.1; t < length; t += 0.25) {
        const put = (extra: number, color: readonly number[]) =>
          across
            ? quad(at - wide / 2 - extra, t - extra, wide + extra * 2, 0, 0, 0.14 + extra * 2, color, color)
            : quad(t - extra, at - wide / 2 - extra, 0, wide + extra * 2, 0.14 + extra * 2, 0, color, color);
        put(0.022, dark(0.85));
        put(0, bright(1));
      }
    };
    if (this.hintLine && !(this.motion && !flap)) dashes(this.hintLine.across, this.hintLine.line, true);
    return new Float32Array(out);
  }

  private place2d(p: Program) {
    const { gl, view, place, middle } = this;
    gl.uniform2f(p.at('u_view'), view.w, view.h);
    gl.uniform2f(p.at('u_center'), place.x, place.y);
    gl.uniform2f(p.at('u_middle'), middle.x, middle.y);
    gl.uniform1f(p.at('u_cell'), place.cell);
  }

  private draw() {
    const { gl } = this;
    if (this.lost || !this.cloth || this.targets.length < 2) return;
    this.build();
    const [sw, sh] = this.shadowSize();
    const [one, two] = this.targets;

    // Shadows: red falls on the table, green on the cloth itself.
    gl.bindFramebuffer(gl.FRAMEBUFFER, one.frame);
    gl.viewport(0, 0, sw, sh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    this.shadow.use();
    this.place2d(this.shadow);
    gl.bindVertexArray(this.shadowVao);
    gl.colorMask(true, false, false, false);
    const layers = Math.max(...this.state.stacks.map((s) => s.length));
    gl.uniform1f(this.shadow.at('u_rise'), 0.05 + Math.min(12, layers) * 0.012);
    gl.uniform1f(this.shadow.at('u_lift'), 0);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    if (this.flap) {
      gl.colorMask(false, true, false, false);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.uniform1f(this.shadow.at('u_rise'), 0.04);
      gl.uniform1f(this.shadow.at('u_lift'), 1);
      gl.drawElements(gl.TRIANGLES, this.count - this.quads, gl.UNSIGNED_SHORT, this.quads * 2);
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
    }
    gl.colorMask(true, true, true, true);
    this.blur.use();
    gl.bindVertexArray(this.emptyVao);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.blur.at('u_from'), 0);
    for (const reach of [0.55, 1]) {
      for (const [to, from, x, y] of [
        [two, one, reach / sw, 0],
        [one, two, 0, reach / sh]
      ] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
        gl.bindTexture(gl.TEXTURE_2D, from.texture);
        gl.uniform2f(this.blur.at('u_step'), x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, one.texture);
    this.table.use();
    gl.uniform1i(this.table.at('u_from'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const cloth = (from: number, count: number) => {
      if (!count) return;
      this.cells.use();
      this.place2d(this.cells);
      gl.uniform2f(this.cells.at('u_size'), this.cloth.w, this.cloth.h);
      gl.uniform1f(this.cells.at('u_plain'), 0);
      const textures = [this.front, this.back, one.texture];
      ['u_front', 'u_back', 'u_shadow'].forEach((name, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.uniform1i(this.cells.at(name), i);
      });
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(this.vao);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, from * 2);
    };
    cloth(0, this.quads);
    const strokes = this.strokes();
    if (strokes.length) {
      this.lines.use();
      this.place2d(this.lines);
      gl.bindVertexArray(this.lineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, strokes, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, strokes.length / 6);
    }
    cloth(this.quads, this.count - this.quads);
    gl.bindVertexArray(null);
  }

  /** Where the open cloth is on the canvas, in CSS pixels. */
  get box() {
    const { x, y, cell } = this.place;
    const { w, h } = this.state;
    return { x: x - (w * cell) / 2, y: y - (h * cell) / 2, width: w * cell, height: h * cell };
  }
}

