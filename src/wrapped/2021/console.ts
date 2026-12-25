/** The machine: few pixels, 32 levels per color, and corners that jump from one pixel to the next. */
import { STRIDE, type Mesh, type Point } from './mesh';

const VERTEX = `#version 300 es
layout(location = 0) in vec3 place;
layout(location = 1) in vec3 paint;
layout(location = 2) in float glow;
uniform vec3 eye, turn;
uniform vec2 lens, grid, bend;
uniform float far, sky;
out vec3 tint;
out vec3 spot;
out float haze;
out float shine;
void main() {
  spot = place;
  vec3 p = place - eye;
  vec2 c = cos(turn.xy), s = sin(turn.xy);
  p.xz = vec2(c.x * p.x - s.x * p.z, s.x * p.x + c.x * p.z);
  p.yz = vec2(c.y * p.y - s.y * p.z, s.y * p.y + c.y * p.z);
  p.xy = vec2(cos(turn.z) * p.x - sin(turn.z) * p.y, sin(turn.z) * p.x + cos(turn.z) * p.y);
  // The slope turns and falls away.
  float deep = max(p.z, 0.0);
  if (sky < 0.5) p.xy += bend * deep * deep;
  gl_Position = vec4(p.xy * lens, p.z * 1.002 - 0.2, p.z);
  if (p.z > 0.2) gl_Position.xy = floor(gl_Position.xy / p.z * grid * 0.5 + 0.5) / grid * 2.0 * p.z;
  tint = paint;
  shine = min(glow, 1.0);
  haze = sky > 0.5 ? 0.0 : clamp((p.z - far * 0.3) / (far * 0.7), 0.0, 1.0) * max(0.0, 1.0 - glow * 0.6);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 tint;
in vec3 spot;
in float haze;
in float shine;
uniform vec3 fog, light;
uniform float ground;
out vec4 color;
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 c = tint * mix(light, vec3(1), shine);
  if (ground > 0.5) {
    c *= 0.955 + 0.09 * hash(floor(spot.xz * 5.0));
    c *= 1.0 - 0.05 * step(0.8, fract(spot.x * 1.6 + sin(spot.z * 0.3) * 0.4));
  }
  c = mix(c, fog, haze);
  ivec2 at = ivec2(gl_FragCoord.xy) % 4;
  c = floor(c * 31.0 + BAYER[at.y * 4 + at.x] / 16.0) / 31.0;
  color = vec4(c, 1);
}`;

export interface Shot {
  eye: Point;
  /** Turns of the camera: yaw, pitch and roll */
  turn: Point;
  bend: [number, number];
  fog: Point;
  light: Point;
  zoom: number;
}

export function createConsole(canvas: HTMLCanvasElement) {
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
  gl.enable(gl.DEPTH_TEST);
  const uniform = Object.fromEntries(['eye', 'turn', 'lens', 'grid', 'bend', 'far', 'sky', 'fog', 'light', 'ground'].map((name) => [name, gl.getUniformLocation(program, name)]));

  const load = (mesh: Mesh, fixed: boolean) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (fixed) gl.bufferData(gl.ARRAY_BUFFER, mesh.data.subarray(0, mesh.count * STRIDE), gl.STATIC_DRAW);
    for (const [i, size, from] of [[0, 3, 0], [1, 3, 3], [2, 1, 6]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, from * 4);
    }
    return { mesh, fixed, array, buffer };
  };
  type Loaded = ReturnType<typeof load>;

  return {
    load,
    draw(shot: Shot, layers: { loaded: Loaded; ground?: boolean; sky?: boolean }[]) {
      const [w, h] = [canvas.width, canvas.height];
      gl.viewport(0, 0, w, h);
      gl.clearColor(...shot.fog, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const aspect = w / h;
      const lens = shot.zoom * Math.min(1.25, 0.62 + aspect * 0.55);
      gl.uniform2f(uniform.lens, lens / aspect, lens);
      gl.uniform2f(uniform.grid, w, h);
      gl.uniform3f(uniform.turn, ...shot.turn);
      gl.uniform2f(uniform.bend, ...shot.bend);
      gl.uniform1f(uniform.far, 74);
      gl.uniform3f(uniform.fog, ...shot.fog);
      for (const { loaded, ground, sky } of layers) {
        gl.uniform1f(uniform.sky, sky ? 1 : 0);
        gl.uniform1f(uniform.ground, ground ? 1 : 0);
        gl.uniform3f(uniform.light, ...shot.light);
        gl.uniform3f(uniform.eye, ...((sky ? [0, shot.eye[1] * 0.02, 0] : shot.eye) as Point));
        gl.bindVertexArray(loaded.array);
        if (!loaded.fixed) {
          gl.bindBuffer(gl.ARRAY_BUFFER, loaded.buffer);
          gl.bufferData(gl.ARRAY_BUFFER, loaded.mesh.data.subarray(0, loaded.mesh.count * STRIDE), gl.DYNAMIC_DRAW);
        }
        gl.drawArrays(gl.TRIANGLES, 0, loaded.mesh.count);
        if (sky) gl.clear(gl.DEPTH_BUFFER_BIT);
      }
    },
  };
}
