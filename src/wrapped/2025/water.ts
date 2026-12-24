import type { Sheet } from './digits';
import { COLUMNS } from './surface';

/** Enough for the steps of a year */
export const SLOTS = 7;

/** Everything the picture depends on. Pixels are CSS pixels, y goes up. */
export interface Water {
  width: number;
  height: number;
  time: number;
  /** Height of the waterline */
  level: number;
  /** 0 near the surface, 1 in the abyss */
  depth: number;
  waves: Float32Array;
  /** x, y, height and position (3.5 is halfway from 3 to 4) of each digit */
  digits: Float32Array;
  /** Size of each digit, from 0 (absent) to 1 */
  shown: Float32Array;
  /** The moods of the water, each from 0 to 1 */
  sunset: number;
  ice: number;
  beer: number;
  /** x, y and radius of a glass bubble, and the digit it shows in place of the units */
  lens: [x: number, y: number, radius: number, digit: number];
}

/** The slow swell of the line of the water, in pixels. The shader draws the same. */
export const swell = (x: number, time: number, ice: number) =>
  (1 - ice) * (3.5 * Math.sin(x * 0.011 + time * 1.3) + 2 * Math.sin(x * 0.023 - time * 1.9));

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uSize;
uniform float uScale;
uniform float uTime;
uniform float uLevel;
uniform float uDepth;
uniform highp sampler2D uWaves;
uniform sampler2D uSheet;
uniform vec4 uDigits[${SLOTS}];
uniform float uShown[${SLOTS}];
uniform float uSunset;
uniform float uIce;
uniform float uBeer;
uniform vec4 uLens;
out vec4 color;

bool inLens = false;

const float ASPECT = 0.875; // width of a cell of the sheet for a height of 1

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float surface(float x) {
  float at = clamp(x / uSize.x, 0.0, 1.0) * ${COLUMNS - 1}.0;
  int i = int(at);
  float pushed = mix(
    texelFetch(uWaves, ivec2(i, 0), 0).r,
    texelFetch(uWaves, ivec2(min(i + 1, ${COLUMNS - 1}), 0), 0).r,
    smoothstep(0.0, 1.0, fract(at)));
  return uLevel + (1.0 - uIce) * (pushed + 3.5 * sin(x * 0.011 + uTime * 1.3) + 2.0 * sin(x * 0.023 - uTime * 1.9));
}

// The ribbons of light that ripples draw under water
float caustics(vec2 p) {
  float t = uTime * 0.55;
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  float light = 0.0;
  for (int i = 0; i < 3; i++) {
    p = turn * p + 0.55 * sin(p.yx * 1.6 + t + float(i) * 1.7);
    light += pow(1.0 - abs(sin(p.x + sin(p.y * 0.9 - t))), 5.0);
    p *= 1.35;
  }
  return light;
}

// The cracks of the ice: the borders between scattered cells
float cracks(vec2 p) {
  vec2 cell = floor(p);
  float near = 9.0;
  float next = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 id = cell + vec2(x, y);
      float away = length(id + 0.15 + 0.7 * vec2(hash(id), hash(id + 9.7)) - p);
      if (away < near) {
        next = near;
        near = away;
      } else {
        next = min(next, away);
      }
    }
  }
  return smoothstep(0.05, 0.0, next - near);
}

// The pinstripes of Mac OS X, with a slow swoosh of blue behind them
vec3 air(vec2 p) {
  vec2 q = p / uSize.y;
  float swoosh = sin(q.x * 2.1 + q.y * 3.4 + sin(q.x * 1.3 - uTime * 0.08) * 1.6);
  vec3 c = mix(vec3(0.93, 0.965, 0.99), vec3(1.0), smoothstep(-0.6, 0.9, swoosh));
  c = mix(vec3(0.72, 0.88, 0.97), c, smoothstep(-0.15, 0.75, (p.y - uLevel) / uSize.y + 0.1));
  float high = clamp((p.y - uLevel) / uSize.y, 0.0, 1.0);
  c = mix(c, mix(vec3(1.0, 0.90, 0.70), vec3(1.0, 0.98, 0.93), high * 2.0), uBeer);
  // A grey winter sky, for the snow to show
  c = mix(c, mix(vec3(0.80, 0.90, 0.96), vec3(0.56, 0.74, 0.88), high * 1.4), uIce);
  if (uSunset > 0.0) {
    float up = (p.y - uLevel) / uSize.y;
    vec3 dusk = mix(vec3(1.0, 0.74, 0.36), vec3(0.95, 0.38, 0.30), smoothstep(0.0, 0.22, up));
    dusk = mix(dusk, vec3(0.36, 0.17, 0.42), smoothstep(0.15, 0.48, up));
    dusk = mix(dusk, vec3(0.10, 0.09, 0.28), smoothstep(0.42, 0.75, up));
    float sun = length(p - vec2(uSize.x * 0.68, uLevel + uSize.y * 0.10)) / uSize.y;
    dusk += vec3(1.0, 0.62, 0.25) * 0.55 * exp(-sun * 7.0);
    dusk = mix(dusk, vec3(1.0, 0.95, 0.74), smoothstep(0.094, 0.09, sun));
    c = mix(c, dusk, uSunset);
  }
  return c - 0.026 * step(2.0, mod(p.y, 4.0));
}

vec3 water(vec2 p, float below) {
  float deep = below / uSize.y * 0.75 + uDepth * 2.0;
  vec3 c = mix(vec3(0.33, 0.80, 0.98), vec3(0.03, 0.47, 0.90), smoothstep(0.0, 0.55, deep));
  c = mix(c, vec3(0.01, 0.16, 0.50), smoothstep(0.45, 1.3, deep));
  c = mix(c, vec3(0.0, 0.03, 0.13), smoothstep(1.2, 2.3, deep));

  c = mix(c, c * vec3(0.55, 0.50, 0.62) + vec3(0.30, 0.10, 0.04) * exp(-deep * 5.0), uSunset);
  vec3 ale = mix(vec3(1.0, 0.80, 0.26), vec3(0.93, 0.56, 0.05), smoothstep(0.0, 0.45, deep));
  c = mix(c, mix(ale, vec3(0.50, 0.21, 0.01), smoothstep(0.4, 1.6, deep)), uBeer);

  vec2 q = p / uSize.y;
  if (uIce > 0.0) {
    vec3 ice = mix(vec3(0.86, 0.96, 1.0), vec3(0.40, 0.72, 0.92), smoothstep(0.0, 0.3, deep));
    ice += 0.30 * cracks(q * vec2(3.0, 5.0)) + 0.16 * cracks(q * vec2(8.0, 11.0) + 3.0);
    c = mix(c, ice, uIce);
  }
  float slant = q.x * 7.0 + q.y * 3.2;
  float rays = sin(slant + uTime * 0.21) * sin(slant * 0.43 - uTime * 0.17 + 1.0) + 0.5 * sin(slant * 2.3 + uTime * 0.3);
  c += vec3(0.35, 0.62, 0.70) * smoothstep(0.1, 1.5, rays) * 0.55 * exp(-deep * 1.3) * (1.0 - 0.8 * max(uSunset, uBeer));
  c += vec3(0.55, 0.85, 0.80) * caustics(q * vec2(7.0, 11.0)) * 0.13 * exp(-deep * 2.6) * (1.0 - uIce) * (1.0 - 0.7 * uBeer);
  return c;
}

// Small bubbles on their way up, in three layers
vec3 bubbles(vec2 p, float below, vec3 c) {
  for (int i = 0; i < 3; i++) {
    float cell = 90.0 + 60.0 * float(i);
    vec2 q = p / cell;
    float column = floor(q.x);
    q.y -= uTime * (0.35 + 0.35 * hash(vec2(column, float(i))));
    vec2 id = vec2(column, floor(q.y));
    float dice = hash(id + float(i) * 7.1);
    if (dice > 0.42) continue;
    float r = cell * (0.02 + 0.13 * dice * dice * 4.0);
    vec2 center = vec2(0.5 + 0.22 * sin(uTime * 1.4 + dice * 40.0), 0.5);
    vec2 d = (fract(vec2(q.x, q.y)) - center) * cell;
    float away = length(d);
    float shape = smoothstep(r, r - 1.5, away) * smoothstep(0.0, 14.0, below - r) * (1.0 - uIce);
    float rim = smoothstep(r * 0.45, r, away);
    float spot = smoothstep(r * 0.3, r * 0.1, length(d - vec2(-0.35, 0.4) * r));
    c = mix(c, c + vec3(0.30, 0.42, 0.45) * rim + 0.7 * spot + 0.03, shape * (0.9 - 0.4 * uDepth));
  }
  return c;
}

// Slope, thickness and coverage of the digits at a point. Shift moves the edge, in digit heights.
vec4 digits(vec2 p, float soft) {
  vec4 found = vec4(0.0);
  for (int i = 0; i < ${SLOTS}; i++) {
    vec4 slot = uDigits[i];
    if (uShown[i] < 0.01 || abs(p.x - slot.x) > slot.z * 0.6 || abs(p.y - slot.y) > slot.z * 1.3) continue;
    for (int k = 0; k < 2; k++) {
      // The wheel of a counter: one digit leaves by the top while the next one comes.
      float offset = float(k) - fract(slot.w);
      float size = slot.z * uShown[i] * (1.0 - 0.5 * abs(offset));
      vec2 q = (p - slot.xy + vec2(0.0, offset * slot.z * 0.72)) / size;
      if (abs(q.x) > ASPECT * 0.5 || abs(q.y) > 0.5) continue;
      float digit = inLens && i == 0 ? uLens.w : mod(floor(slot.w) + float(k), 10.0);
      vec2 cell = vec2(mod(digit, 5.0), floor(digit / 5.0));
      vec4 texel = textureLod(uSheet, (cell + vec2(q.x / ASPECT + 0.5, 0.5 - q.y)) / vec2(5.0, 2.0), 0.0);
      float edge = max(256.0 / (size * uScale) / 48.0 * 0.8, soft);
      float cover = smoothstep(0.5 - edge, 0.5 + edge * (soft > 0.0 ? 0.6 : 1.0), texel.a);
      cover *= smoothstep(0.85, 0.35, abs(offset));
      if (cover > found.a) found = vec4((texel.rg - 0.5) * 2.0, texel.b, cover);
    }
  }
  return found;
}

// Tangerine jelly: dark on top, glowing below, with the sharp highlight of an Aqua button
vec3 jelly(vec4 g, vec3 behind) {
  vec3 n = normalize(vec3(g.xy * 1.9, 0.75));
  float glow = clamp(0.5 - 0.62 * n.y, 0.0, 1.0);
  vec3 c = mix(vec3(0.88, 0.20, 0.0), vec3(1.0, 0.66, 0.16), glow);
  c = mix(c, behind * vec3(1.0, 0.62, 0.30), 0.14);
  c *= 1.0 - 0.38 * pow(1.0 - n.z, 1.6) * (1.0 - glow);
  // On beer, the tangerine would drown: the jelly turns blue.
  c = mix(c, c.bgr * vec3(0.6, 0.85, 1.0) + vec3(0.0, 0.10, 0.05), uBeer);
  float shine = smoothstep(0.70, 0.86, dot(n, normalize(vec3(-0.28, 0.80, 0.55))));
  float low = smoothstep(0.80, 1.0, dot(n, normalize(vec3(0.30, -0.80, 0.40))));
  return c + vec3(1.0, 0.95, 0.88) * shine * 0.72 + vec3(1.0, 0.75, 0.35) * low * 0.35;
}

void main() {
  vec2 p = gl_FragCoord.xy / uScale;
  float front = surface(p.x);
  float below = front - p.y;
  vec3 c;

  float glass = uLens.z > 1.0 ? length(p - uLens.xy) / uLens.z : 2.0;
  if (glass < 1.0) {
    inLens = true;
    p = uLens.xy + (p - uLens.xy) * mix(0.82, 1.25, pow(glass, 6.0));
  }

  if (below > 0.0) {
    // Seen through water, everything sways.
    float sway = min(below * 0.08, 5.0);
    vec2 bent = p + sway * vec2(sin(p.y * 0.035 + uTime * 1.6), 0.5 * sin(p.x * 0.03 - uTime * 1.2));
    c = water(p, below);
    vec4 g = digits(bent, 0.0);
    if (g.a > 0.0) {
      vec3 lit = jelly(g, water(bent + g.xy * 40.0, below));
      lit += vec3(0.9, 0.8, 0.5) * caustics(bent / uSize.y * vec2(7.0, 11.0)) * 0.10;
      c = mix(c, mix(lit, c, 0.04 + 0.12 * smoothstep(0.0, 0.8, below / uSize.y + uDepth)), g.a);
    }
    c = bubbles(p, below, c);
    // The rim of the water, bright then dark, as at the edge of a glass
    c += vec3(0.75, 0.85, 0.85) * smoothstep(3.5, 0.5, below);
    c -= 0.10 * smoothstep(5.0, 8.0, below) * smoothstep(22.0, 8.0, below);
  } else {
    // A little of the top of the water shows behind its front line.
    float back = front + 13.0 + 3.0 * sin(p.x * 0.017 - uTime * 1.1);
    // Beer wears its head of foam here.
    back += uBeer * (26.0 + 7.0 * sin(p.x * 0.041) + 5.0 * sin(p.x * 0.097 + 1.0));
    float top = smoothstep(0.7, -0.7, p.y - back);
    c = air(p);
    c -= vec3(0.05, 0.16, 0.26) * digits(p + vec2(0.0, 16.0), 0.45).a * 0.8;
    vec3 sheet = mix(vec3(0.38, 0.80, 0.97), vec3(0.78, 0.95, 1.0), (p.y - front) / 14.0);
    sheet = mix(sheet, mix(vec3(0.75, 0.36, 0.30), vec3(1.0, 0.72, 0.42), (p.y - front) / 14.0), uSunset);
    sheet = mix(sheet, vec3(0.97, 0.99, 1.0), uIce);
    float froth = 0.05 * sin(p.x * 0.31 + sin(p.y * 0.4) * 2.0) * sin(p.y * 0.37 + sin(p.x * 0.23) * 2.0);
    sheet = mix(sheet, vec3(1.0, 0.965, 0.87) + froth - 0.10 * smoothstep(12.0, 0.0, p.y - front), uBeer);
    c = mix(c, sheet, top);
    vec4 g = digits(p, 0.0);
    if (g.a > 0.0) {
      vec3 lit = jelly(g, air(p + g.xy * 40.0));
      // The water throws some light back on what stands in it.
      lit = mix(lit, vec3(0.75, 0.93, 1.0), 0.35 * smoothstep(26.0, 0.0, p.y - front));
      c = mix(c, lit, g.a);
      c += g.a * 0.5 * smoothstep(3.0, 0.0, p.y - front);
    }
  }
  if (glass < 1.02) {
    vec2 n = (gl_FragCoord.xy / uScale - uLens.xy) / uLens.z;
    float rim = pow(clamp(glass, 0.0, 1.0), 9.0);
    vec3 lit = c + vec3(0.03, 0.07, 0.09) + rim * vec3(0.55, 0.80, 0.85);
    lit += 0.85 * smoothstep(1.0, 0.2, length((n - vec2(-0.42, 0.66)) * vec2(3.2, 6.0)));
    lit += vec3(0.4, 0.65, 0.65) * smoothstep(1.0, 0.0, length((n - vec2(0.15, -0.86)) * vec2(2.0, 7.0))) * 0.7;
    c = mix(c, lit, smoothstep(1.02, 0.995, glass));
  }
  color = vec4(c + (hash(p + fract(uTime)) - 0.5) / 255.0, 1.0);
}`;

const UNIFORMS = ['uSize', 'uScale', 'uTime', 'uLevel', 'uDepth', 'uWaves', 'uSheet', 'uDigits', 'uShown', 'uSunset', 'uIce', 'uBeer', 'uLens'] as const;

/** Draws the water on a canvas. Returns nothing when the browser cannot. */
export function createWater(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    for (const shader of gl.getAttachedShaders(program) ?? []) console.warn(gl.getShaderInfoLog(shader));
    return;
  }
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >;

  const texture = (unit: number, filter: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  texture(0, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.uniform1i(at.uSheet, 0);
  texture(1, gl.NEAREST);
  gl.uniform1i(at.uWaves, 1);

  // Sharp on a good graphics card, coarser on one that cannot keep up
  let quality = Math.min(devicePixelRatio, 2);
  let slow = 0;

  return {
    setSheet({ width, height, pixels }: Sheet) {
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    },

    draw(water: Water, delta: number) {
      slow = Math.max(0, slow + (delta > 0.024 ? 1 : -1));
      if (slow > 40 && quality > 0.6) {
        quality *= 0.8;
        slow = 0;
      }
      const width = Math.round(water.width * quality);
      const height = Math.round(water.height * quality);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, COLUMNS, 1, 0, gl.RED, gl.FLOAT, water.waves);
      gl.uniform2f(at.uSize, water.width, water.height);
      gl.uniform1f(at.uScale, quality);
      gl.uniform1f(at.uTime, water.time % 3600);
      gl.uniform1f(at.uLevel, water.level);
      gl.uniform1f(at.uDepth, water.depth);
      gl.uniform4fv(at.uDigits, water.digits);
      gl.uniform1fv(at.uShown, water.shown);
      gl.uniform1f(at.uSunset, water.sunset);
      gl.uniform1f(at.uIce, water.ice);
      gl.uniform1f(at.uBeer, water.beer);
      gl.uniform4f(at.uLens, ...water.lens);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
