import { WEAVE, clothTexture, layout, program, type Program } from './gl';

/** 1 place on the clothesline, in CSS pixels of the canvas. */
export type Hung = {
  /** Middle of the top edge, and the width of the open cloth. */
  x: number;
  y: number;
  size: number;
  /** Which row's rope it hangs on. */
  row: number;
  /** Open and full, thrown over the rope, or only 2 empty pegs. */
  as: 'open' | 'over' | 'pegs';
  front?: HTMLCanvasElement;
  back?: HTMLCanvasElement;
  phase: number;
};
export type Rope = { left: number; right: number; y: number; sag: number };

const CLOTH_VERTEX = `
in vec2 a_uv;
uniform vec2 u_view; uniform vec2 u_at; uniform float u_size; uniform float u_time; uniform float u_phase;
uniform vec2 u_part; uniform float u_shadow; uniform float u_calm;
out vec2 v_uv; out float v_light; out vec2 v_box;
void main() {
  vec2 q = u_shadow > 0.5 ? (a_uv - 0.5) * 1.12 + 0.5 : a_uv;
  v_box = q;
  float down = max(0.0, q.y) * u_part.y;
  float gust = 0.6 + 0.4 * sin(u_time * 0.31 + u_phase * 0.2);
  float wave = sin(q.x * 5.2 - u_time * 1.7 + u_phase + down * 2.4) * down;
  float lean = (sin(u_time * 0.9 + u_phase * 0.7) + 0.45 * sin(u_time * 2.1 + u_phase)) * 0.028 * gust * u_calm;
  vec2 p;
  p.x = (q.x - 0.5) * (1.0 - 0.02 * down) + lean * down * down * 1.4 + 0.010 * wave * gust;
  p.y = q.y * u_part.y + 0.022 * sin(q.x * 3.14159) * (1.0 - down) + 0.014 * wave * gust * u_calm;
  if (u_shadow > 0.5) p += vec2(0.055, 0.075);
  v_uv = vec2(q.x, u_part.x + q.y * u_part.y);
  v_light = cos(q.x * 5.2 - u_time * 1.7 * u_calm + u_phase + down * 2.4) * down * 0.11 * gust
          + cos(q.x * 9.4 + u_phase * 3.0) * 0.035;
  vec2 at = u_at + p * u_size;
  gl_Position = vec4(at.x / u_view.x * 2.0 - 1.0, 1.0 - at.y / u_view.y * 2.0, 0.0, 1.0);
}`;
const CLOTH_FRAGMENT = `
in vec2 v_uv; in float v_light; in vec2 v_box;
uniform sampler2D u_art; uniform float u_shadow; uniform float u_dark;
out vec4 color;
${WEAVE}
void main() {
  if (u_shadow > 0.5) {
    vec2 d = min(v_box, 1.0 - v_box);
    float a = smoothstep(-0.06, 0.07, d.x) * smoothstep(-0.06, 0.07, d.y);
    color = vec4(0.03, 0.04, 0.03, 1.0) * a * 0.15;
    return;
  }
  vec3 c = weave(texture(u_art, v_uv).rgb, v_uv * 6.0, u_dark);
  float hem = min(min(v_uv.x, 1.0 - v_uv.x), min(v_uv.y, 1.0 - v_uv.y)) * 6.0;
  c *= 1.0 - 0.12 * (1.0 - smoothstep(0.05, 0.09, hem));
  c *= 1.0 + v_light - u_dark * 0.22;
  color = vec4(c, 1.0);
}`;
const FLAT_VERTEX = `
in vec2 a_at; in vec4 a_color; uniform vec2 u_view; out vec4 v_color;
void main() { v_color = a_color; gl_Position = vec4(a_at.x / u_view.x * 2.0 - 1.0, 1.0 - a_at.y / u_view.y * 2.0, 0.0, 1.0); }`;
const FLAT_FRAGMENT = `in vec4 v_color; out vec4 color; void main() { color = vec4(v_color.rgb * v_color.a, v_color.a); }`;

const N = 14;

/** Cloths on a line that move a little in the wind. */
export class Clothesline {
  private gl: WebGL2RenderingContext;
  private cloth: Program;
  private flat: Program;
  private mesh: WebGLVertexArrayObject;
  private flatVao: WebGLVertexArrayObject;
  private flatBuffer: WebGLBuffer;
  private items: (Hung & { art?: WebGLTexture; reverse?: WebGLTexture })[] = [];
  private ropes: Rope[] = [];
  private view = { w: 1, h: 1 };
  private frame = 0;
  private visible = true;
  private watcher: IntersectionObserver;
  private started = performance.now();

  constructor(
    private canvas: HTMLCanvasElement,
    public calm = false
  ) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    this.cloth = program(gl, CLOTH_VERTEX, CLOTH_FRAGMENT);
    this.flat = program(gl, FLAT_VERTEX, FLAT_FRAGMENT);
    const points: number[] = [];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++)
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]])
          points.push((x + i) / N, (y + j) / N);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    this.mesh = layout(gl, this.cloth, buffer, [['a_uv', 2]]);
    this.flatBuffer = gl.createBuffer();
    this.flatVao = layout(gl, this.flat, this.flatBuffer, [['a_at', 2], ['a_color', 4]]);
    // No wind while the line is out of sight.
    this.watcher = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.wake();
    });
    this.watcher.observe(canvas);
  }

  set(width: number, height: number, items: Hung[], ropes: Rope[]) {
    const { gl } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    this.view = { w: width, h: height };
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    for (const old of this.items) {
      if (old.art) gl.deleteTexture(old.art);
      if (old.reverse) gl.deleteTexture(old.reverse);
    }
    this.items = items.map((item) => ({
      ...item,
      art: item.front && clothTexture(gl, item.front),
      reverse: item.back && clothTexture(gl, item.back)
    }));
    this.ropes = ropes;
    this.draw();
    this.wake();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.frame = -1;
    this.watcher.disconnect();
    for (const { art, reverse } of this.items) {
      if (art) this.gl.deleteTexture(art);
      if (reverse) this.gl.deleteTexture(reverse);
    }
  }

  private wake() {
    if (this.frame === 0 && !this.calm) this.frame = requestAnimationFrame(this.tick);
  }
  private tick = () => {
    if (this.frame === -1) return;
    this.frame = 0;
    if (!this.visible || this.gl.isContextLost()) return;
    this.draw();
    this.wake();
  };

  private ropeAt({ left, right, y, sag }: Rope, x: number) {
    const t = Math.min(1, Math.max(0, (x - left) / (right - left)));
    return y + sag * 4 * t * (1 - t);
  }

  private draw() {
    const { gl, view } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const time = this.calm ? 0 : (performance.now() - this.started) / 1000;

    this.cloth.use();
    gl.bindVertexArray(this.mesh);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.cloth.at('u_art'), 0);
    gl.uniform2f(this.cloth.at('u_view'), view.w, view.h);
    gl.uniform1f(this.cloth.at('u_time'), time);
    gl.uniform1f(this.cloth.at('u_calm'), this.calm ? 0 : 1);
    const hang = (item: (typeof this.items)[number], shadow: boolean) => {
      if (!item.art) return;
      const y = this.ropeAt(this.ropes[item.row], item.x);
      const part = (art: WebGLTexture, from: number, length: number, dark: number, dy: number) => {
        gl.bindTexture(gl.TEXTURE_2D, art);
        gl.uniform2f(this.cloth.at('u_at'), item.x, y + dy);
        gl.uniform1f(this.cloth.at('u_size'), item.size);
        gl.uniform1f(this.cloth.at('u_phase'), item.phase);
        gl.uniform2f(this.cloth.at('u_part'), from, length);
        gl.uniform1f(this.cloth.at('u_shadow'), shadow ? 1 : 0);
        gl.uniform1f(this.cloth.at('u_dark'), dark);
        gl.drawArrays(gl.TRIANGLES, 0, N * N * 6);
      };
      if (item.as === 'open') part(item.art, 0, 1, 0, 0);
      else {
        // Thrown over the rope: the far half hangs a little lower.
        if (!shadow) part(item.reverse ?? item.art, 0.42, 0.58, 1, 0);
        part(item.art, 0.5, shadow ? 0.56 : 0.5, 0, -item.size * 0.012);
      }
    };
    for (const item of this.items) hang(item, true);
    this.flatDraw(false);
    this.cloth.use();
    gl.bindVertexArray(this.mesh);
    for (const item of this.items) hang(item, false);
    this.flatDraw(true);
  }

  /** The ropes go behind the cloths, the pegs in front. */
  private flatDraw(pegs: boolean) {
    const out: number[] = [];
    const quad = (x: number, y: number, w: number, h: number, c: readonly number[]) => {
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]])
        out.push(x + w * i, y + h * j, ...c);
    };
    if (!pegs) {
      const segments = 48;
      for (const rope of this.ropes)
        for (let i = 0; i < segments; i++) {
          const [a, b] = [i / segments, (i + 1) / segments].map((t) => {
            const x = rope.left + (rope.right - rope.left) * t;
            return [x, this.ropeAt(rope, x)];
          });
          for (const [dy, thick, color] of [
            [4, 1.5, [0.1, 0.12, 0.08, 0.1]],
            [0, 1.6, [0.36, 0.37, 0.33, 1]]
          ] as const)
            for (const [x, y, k] of [[...a, 0], [...b, 0], [...a, 1], [...a, 1], [...b, 0], [...b, 1]])
              out.push(x, y + dy + k * thick, ...color);
        }
    } else {
      for (const item of this.items) {
        if (item.as === 'over') continue;
        const tall = Math.max(7, Math.min(15, item.size * 0.13));
        const wide = tall * 0.36;
        for (const side of [-0.38, 0.38]) {
          const x = item.x + side * item.size;
          const y = this.ropeAt(this.ropes[item.row], x) - tall * 0.42;
          quad(x - wide / 2 + 1, y + 1.5, wide, tall, [0.06, 0.07, 0.05, 0.22]);
          quad(x - wide / 2, y, wide, tall, [0.74, 0.58, 0.39, 1]);
          quad(x - wide * 0.06, y, wide * 0.14, tall, [0.42, 0.3, 0.18, 1]);
          quad(x - wide / 2, y + tall * 0.4, wide, Math.max(1, tall * 0.1), [0.45, 0.46, 0.44, 1]);
        }
      }
    }
    if (!out.length) return;
    const { gl } = this;
    this.flat.use();
    gl.uniform2f(this.flat.at('u_view'), this.view.w, this.view.h);
    gl.bindVertexArray(this.flatVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.flatBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, out.length / 6);
  }
}

