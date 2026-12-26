/** The glass of an old television. Without WebGL, the picture is shown as it is. */
const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time, snow, power, calm;
uniform sampler2D film;
out vec4 color;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 at(vec2 uv) { return texture(film, uv).rgb; }

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1.0 - uv.y;
  // The tube bulges.
  vec2 c = uv - 0.5;
  vec2 q = 0.5 + c * (0.985 + dot(c, c) * 0.09);
  // Off, the picture shrinks into a line, then into a dot.
  float tall = smoothstep(0.35, 1.0, power), wide = smoothstep(0.0, 0.4, power);
  q = 0.5 + (q - 0.5) / vec2(max(wide, 0.004), max(tall, 0.006));
  float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * step(0.001, power);

  float tick = floor(time * 25.0) * (1.0 - calm);
  float line = floor(q.y * 240.0);
  q.x += (hash(vec2(line, tick)) - 0.5) * (0.0008 * (1.0 - calm) + snow * 0.09);
  q.y = mix(q.y, fract(q.y + snow * 0.35), step(0.02, snow));

  // The colors run a little to the right of the light.
  float px = 1.0 / 640.0;
  vec3 here = at(q);
  vec3 late = vec3(at(q - vec2(px * 1.7, 0)).r, here.g, at(q + vec2(px * 1.5, 0)).b);
  vec3 soft = (at(q - vec2(px * 2.5, 0)) + at(q + vec2(px * 2.5, 0)) + at(q - vec2(0, 0.005)) + at(q + vec2(0, 0.005))) * 0.25;
  vec3 p = mix(here, late, 0.75);
  p += (p - soft) * 0.25;
  p += soft * soft * 0.13;

  float grain = hash(vec2(floor(q.x * 320.0) + tick * 7.0, line + tick * 3.0));
  p += (grain - 0.5) * 0.045 * (1.0 - calm);
  p = mix(p, vec3(calm > 0.5 ? 0.12 : grain), clamp(snow * 1.3, 0.0, 1.0));
  // The rows of the beam, and the red, green and blue of the dots
  float rows = size.y > 420.0 ? 0.11 : 0.05;
  p *= 1.0 - rows + rows * cos(q.y * 240.0 * 6.2832);
  float dot3 = mod(gl_FragCoord.x, 3.0);
  p *= 1.0 + 0.05 * vec3(dot3 < 1.0 ? 1.0 : -0.5, dot3 >= 1.0 && dot3 < 2.0 ? 1.0 : -0.5, dot3 >= 2.0 ? 1.0 : -0.5);
  p = mix(vec3(1.0), p, smoothstep(0.2, 0.95, power));
  p *= inside;

  // The glass itself is never quite black.
  p *= 1.0 - dot(c, c) * 0.6;
  p += vec3(0.035, 0.04, 0.045) * (1.0 - power * 0.6);
  vec2 g = (uv - vec2(0.24, 0.13)) * vec2(1.0, 1.7);
  p += 0.055 * smoothstep(0.34, 0.0, length(g));
  // Round corners
  vec2 e = abs(c) * size - size * 0.5 + size.y * 0.06;
  float edge = length(max(e, 0.0)) - size.y * 0.06;
  color = vec4(p * smoothstep(0.5, -1.5, edge), 1);
}`;

export interface Signal {
  time: number;
  /** From 0, a clear picture, to 1, nothing but snow */
  snow: number;
  /** From 0, off, to 1, on */
  power: number;
  calm: boolean;
}

export function createTube(glass: HTMLCanvasElement, film: HTMLCanvasElement) {
  const gl = glass.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) {
    const pen = glass.getContext('2d')!;
    return ({ power }: Signal) => {
      pen.fillStyle = '#0a0b0c';
      pen.fillRect(0, 0, glass.width, glass.height);
      if (power > 0.5) pen.drawImage(film, 0, 0, glass.width, glass.height);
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
  const [size, time, snow, power, calm] = ['size', 'time', 'snow', 'power', 'calm'].map((name) => gl.getUniformLocation(program, name));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  return (signal: Signal) => {
    gl.viewport(0, 0, glass.width, glass.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film);
    gl.uniform2f(size, glass.width, glass.height);
    gl.uniform1f(time, signal.time % 1000);
    gl.uniform1f(snow, signal.snow);
    gl.uniform1f(power, signal.power);
    gl.uniform1f(calm, signal.calm ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
