/** What a cassette does to a picture. The picture comes from a small canvas; without WebGL it is shown as it is. */
const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size, focus;
uniform float time, loss, wind, zoom;
uniform int effect;
uniform sampler2D film;
out vec4 color;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const mat3 YIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
const mat3 RGB = mat3(1, 1, 1, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);

vec3 at(vec2 uv) { return YIQ * texture(film, focus + (uv - focus) / zoom).rgb; }

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1.0 - uv.y;
  float tick = floor(time * 25.0);
  float line = floor(uv.y * 240.0);
  vec2 q = uv;

  // Each line starts a little late, and the last ones much later.
  q.x += (noise(vec2(line * 0.35, tick)) - 0.5) * (0.0022 + loss * 0.05);
  float heel = smoothstep(0.965, 1.0, uv.y);
  q.x += heel * (0.05 + 0.05 * hash(vec2(line, tick)));
  // Bands of noise cross the picture: one when the tape is tired, many when it winds.
  float bands = 0.0;
  float drift = time * (0.13 + abs(wind) * 1.7) * (wind < 0.0 ? -1.0 : 1.0);
  float many = 1.0 + floor(abs(wind) * 3.0);
  float place = fract(uv.y * many + drift);
  bands = smoothstep(0.11, 0.0, abs(place - 0.5)) * clamp(loss * 1.4 + abs(wind), 0.0, 1.0);
  q.x += bands * (noise(vec2(line * 0.9, tick * 1.3)) - 0.35) * 0.16;
  q.x += wind * 0.05 * sin(uv.y * 9.0 + time * 14.0);
  q.y = fract(q.y + loss * loss * loss * time * 0.8);

  // The light is sharp, the color is late and wide.
  float px = 1.0 / 420.0;
  vec3 here = at(q);
  float soft = (at(q - vec2(px * 1.6, 0)).x + at(q + vec2(px * 1.6, 0)).x) * 0.5;
  float light = mix(here.x, soft, 0.35) + (here.x - soft) * 0.55;
  vec2 tone = vec2(0);
  for (int i = 0; i < 6; i++) tone += at(q - vec2((float(i) - 0.5) * px * 2.0, 0)).yz;
  tone = tone / 6.0 * 1.22;

  // Grain, and the white threads of lost powder
  light += (hash(vec2(gl_FragCoord.x * 0.71 + tick * 3.1, line)) - 0.5) * (0.07 + loss * 0.25);
  float thread = step(0.9986 - loss * 0.03 - bands * 0.2, hash(vec2(line, tick))) * step(0.45, noise(vec2(uv.x * 14.0 + line, tick)));
  light = mix(light, 0.95, thread * 0.75);
  float snow = hash(vec2(floor(gl_FragCoord.x / size.y * 300.0) + tick * 7.0, line * 1.7));
  light = mix(light, snow, max(bands * 0.72, heel * 0.6));
  tone *= 1.0 - max(bands, heel);

  vec3 c;
  if (effect == 1) c = vec3(1) - RGB * vec3(light, tone);
  else if (effect == 2) c = light * vec3(1.12, 0.88, 0.62);
  else if (effect == 3) { float s = floor(light * 5.0) / 4.0; c = 0.55 + 0.45 * cos(6.2832 * (s + vec3(0.0, 0.33, 0.67))); c *= 0.35 + s; }
  else if (effect == 4) c = pow(max(light, 0.0), 0.72) * vec3(0.5, 1.25, 0.55) + vec3(0.0, 0.05, 0.01);
  else c = RGB * vec3(light, tone);
  c = c * 0.93 + 0.035;
  c *= 0.93 + 0.07 * cos(line * 6.2832 + 3.1416 * tick);
  vec2 v = uv - 0.5;
  c *= 1.0 - dot(v, v) * 0.75;
  color = vec4(c, 1);
}`;

export interface Playback {
  time: number;
  /** From 0, a clean tape, to 1, nothing left */
  loss: number;
  /** Speed of the winding, negative when it goes back */
  wind: number;
  zoom: number;
  focus: [number, number];
  /** Rank of the camera effect, 0 for none */
  effect: number;
}

export function createTape(canvas: HTMLCanvasElement, film: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) {
    const pen = canvas.getContext('2d')!;
    const FILTERS = ['none', 'invert(1)', 'sepia(1)', 'hue-rotate(180deg) contrast(3)', 'grayscale(1) sepia(1) hue-rotate(70deg)'];
    return ({ zoom, focus, effect }: Playback) => {
      const [w, h] = [canvas.width, canvas.height];
      canvas.style.filter = FILTERS[effect];
      pen.drawImage(film, -focus[0] * w * (zoom - 1), -focus[1] * h * (zoom - 1), w * zoom, h * zoom);
    };
  }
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
  const place = (name: string) => gl.getUniformLocation(program, name);
  const [size, focus, time, loss, wind, zoom, effect] = ['size', 'focus', 'time', 'loss', 'wind', 'zoom', 'effect'].map(place);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  return (play: Playback) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform2f(focus, ...play.focus);
    gl.uniform1f(time, play.time);
    gl.uniform1f(loss, play.loss);
    gl.uniform1f(wind, play.wind);
    gl.uniform1f(zoom, play.zoom);
    gl.uniform1i(effect, play.effect);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
