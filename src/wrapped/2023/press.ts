/** Prints the two sheets: four inks in dots, none quite in its place, then the lines. */
const VERTEX = `#version 300 es
in vec2 place;
void main() { gl_Position = vec4(place, 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D colors, lines;
uniform vec2 size, lens;
uniform float cell, slip, radius, bare;
out vec4 result;
const vec3 PAPER = vec3(0.975, 0.955, 0.905);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
vec4 plates(vec2 at) {
  vec4 c = texture(colors, at / size);
  vec3 rgb = mix(vec3(1), c.rgb, c.a);
  float k = 1.0 - max(rgb.r, max(rgb.g, rgb.b));
  vec3 cmy = (1.0 - rgb - k) / max(1.0 - k, 0.001);
  // Bright paper: the light tones take less ink.
  return vec4(pow(cmy, vec3(1.3)), k * 0.72);
}
float dots(vec2 at, float angle, int plate, vec2 shift) {
  float c = cos(angle), s = sin(angle);
  mat2 turn = mat2(c, s, -s, c);
  vec2 p = turn * (at + shift) / cell;
  vec2 middle = transpose(turn) * (floor(p) + 0.5) * cell - shift;
  float much = plates(middle)[plate];
  // Where the color is full, its own edge is sharper than the dots.
  much = mix(much, plates(at + shift)[plate], step(0.92, much) * 0.9);
  float r = sqrt(much) * 0.74;
  float edge = 0.9 / cell;
  return smoothstep(r + edge, r - edge, length(fract(p) - 0.5)) * step(0.02, much);
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float grain = noise(at * 0.35) * 0.5 + noise(at * 1.3) * 0.5;
  vec3 paper = PAPER * (0.965 + 0.05 * grain);
  float near = length(at - lens);
  float glass = smoothstep(radius + 1.0, radius - 1.0, near);
  float raw = max(glass, step(length(at - vec2(size.x, 0)), bare * length(size) * 1.05) * step(0.001, bare));

  vec3 printed = paper;
  if (raw < 0.99) {
    float cyan = dots(at, 0.26, 0, vec2(slip, slip * 0.4));
    float magenta = dots(at, 1.31, 1, vec2(-slip * 0.8, slip * 0.6));
    float yellow = dots(at, 0.0, 2, vec2(slip * 0.3, -slip));
    float key = dots(at, 0.785, 3, vec2(0));
    printed *= mix(vec3(1), vec3(0.0, 0.66, 0.9), cyan);
    printed *= mix(vec3(1), vec3(0.93, 0.12, 0.45), magenta);
    printed *= mix(vec3(1), vec3(1.0, 0.86, 0.05), yellow);
    printed *= mix(vec3(1), vec3(0.16, 0.15, 0.24), key);
    float ink = texture(lines, at / size).a;
    printed = mix(printed, vec3(0.075, 0.065, 0.11), ink * (0.93 + 0.07 * grain));
  }
  if (raw > 0.01) {
    // The pencil drawing under the ink
    vec2 shake = (vec2(noise(at * 0.03), noise(at * 0.03 + 40.0)) - 0.5) * 5.0;
    float lead = max(texture(lines, (at + shake) / size).a * 0.8, texture(lines, (at - shake * 1.6) / size).a * 0.45);
    vec4 c = plates(at);
    float dark = clamp(dot(c, vec4(0.35, 0.4, 0.12, 0.9)), 0.0, 1.0);
    float stripes = smoothstep(0.45, 0.75, abs(fract((at.x + at.y + shake.x * 2.0) / (cell * 1.5)) - 0.5) * 2.0);
    vec3 sketch = vec3(0.985, 0.98, 0.965) * (0.97 + 0.04 * grain);
    sketch = mix(sketch, vec3(0.45, 0.68, 0.92), stripes * dark * 0.75);
    sketch = mix(sketch, vec3(0.25, 0.25, 0.29), lead * (0.45 + 0.75 * noise(at * 0.9)));
    printed = mix(printed, sketch, raw);
  }
  float rim = smoothstep(3.0, 1.5, abs(near - radius)) * step(1.0, radius);
  printed = mix(printed, vec3(0.075, 0.065, 0.11), rim);
  result = vec4(printed, 1);
}`;

export interface Run {
  /** Size of a dot, and how far the inks slip, in pixels */
  cell: number;
  slip: number;
  lens: [x: number, y: number, radius: number];
  /** 0: printed, 1: only the pencil */
  bare: number;
}

export function createPress(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'place'), 2, gl.FLOAT, false, 0, 0);
  const place = Object.fromEntries(['colors', 'lines', 'size', 'lens', 'cell', 'slip', 'radius', 'bare'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const sheets = [0, 1].map((unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, gl.LINEAR);
    return gl.TEXTURE0 + unit;
  });
  gl.uniform1i(place.colors, 0);
  gl.uniform1i(place.lines, 1);

  return (color: HTMLCanvasElement, ink: HTMLCanvasElement, { cell, slip, lens, bare }: Run) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    [color, ink].forEach((sheet, i) => {
      gl.activeTexture(sheets[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    });
    gl.uniform2f(place.size, canvas.width, canvas.height);
    gl.uniform2f(place.lens, lens[0], lens[1]);
    gl.uniform1f(place.radius, lens[2]);
    gl.uniform1f(place.cell, cell);
    gl.uniform1f(place.slip, slip);
    gl.uniform1f(place.bare, bare);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
