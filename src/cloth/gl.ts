/** The few WebGL helpers both scenes need. */
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const p = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed');
    gl.attachShader(p, shader);
  }
  gl.linkProgram(p);
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(p),
    at(name: string) {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(p, name));
      return places.get(name)!;
    },
    attribute: (name: string) => gl.getAttribLocation(p, name)
  };
}
export type Program = ReturnType<typeof program>;

/** Describes interleaved float attributes: [name, size] in order. */
export function layout(
  gl: WebGL2RenderingContext,
  p: Program,
  buffer: WebGLBuffer,
  fields: readonly (readonly [string, number])[],
  index?: WebGLBuffer
) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const stride = fields.reduce((n, [, size]) => n + size, 0) * 4;
  let offset = 0;
  for (const [name, size] of fields) {
    const place = p.attribute(name);
    if (place >= 0) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride, offset);
    }
    offset += size * 4;
  }
  if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bindVertexArray(null);
  return vao;
}

export function clothTexture(gl: WebGL2RenderingContext, source: TexImageSource, old?: WebGLTexture | null) {
  if (old) gl.deleteTexture(old);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}

/** Linen: threads over and under, uneven yarn, and ink that sinks in a little. */
export const WEAVE = `
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x),
             mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
vec3 weave(vec3 color, vec2 cell, float seen) {
  vec2 t = cell * 21.0;
  vec2 wide = fwidth(t);
  float close = 1.0 - smoothstep(0.16, 0.5, max(wide.x, wide.y));
  vec2 id = floor(t), f = fract(t);
  float over = mod(id.x + id.y, 2.0);
  vec2 round_ = sin(f * 3.14159);
  float thread = mix(round_.y * (0.72 + 0.28 * round_.x), round_.x * (0.72 + 0.28 * round_.y), over);
  float yarn = (hash1(id.x * 1.7 + seen) + hash1(id.y * 2.3 + 40.0 + seen)) * 0.5;
  float slub = noise2(vec2(t.x * 0.09, t.y * 1.3)) * noise2(vec2(t.x * 1.3, t.y * 0.09));
  float ink = noise2(cell * 2.7 + seen);
  float light = 1.0 + (thread - 0.62) * 0.2 * close + (yarn - 0.5) * 0.075 + (slub - 0.25) * 0.10 + (ink - 0.5) * 0.05;
  return color * light + (1.0 - color) * max(0.0, slub - 0.42) * 0.22;
}`;
