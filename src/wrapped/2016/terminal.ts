import { clamp } from '../engine';

/** From the faintest to the brightest */
export const SHADES = ' .,:;-~=+*xoXO#%&@';
const BLOCKS = '█▓▒░▀▄│─┌┐└┘┼╱╲●';

/** A screen of characters. Each one has its own light, which fades like phosphor. */
export class Terminal {
  columns = 0;
  rows = 0;
  letters = new Uint8Array(0);
  /** Light asked for in this frame, from 0 to 1 */
  light = new Float32Array(0);
  /** What the phosphor shows, trail included */
  glow = new Float32Array(0);
  shown = new Uint8Array(0);

  size(columns: number, rows: number) {
    if (columns === this.columns && rows === this.rows) return;
    this.columns = columns;
    this.rows = rows;
    this.letters = new Uint8Array(columns * rows);
    this.light = new Float32Array(columns * rows);
    this.glow = new Float32Array(columns * rows);
    this.shown = new Uint8Array(columns * rows);
  }

  clear() {
    this.light.fill(0);
  }

  static code(letter: string) {
    const block = BLOCKS.indexOf(letter);
    return block >= 0 ? 96 + block : clamp(letter.charCodeAt(0) - 32, 0, 95);
  }

  put(x: number, y: number, letter: string, light = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= this.columns || y < 0 || y >= this.rows) return;
    const i = y * this.columns + x;
    this.letters[i] = Terminal.code(letter);
    this.light[i] = light;
  }

  /** A shade of light: both the character and its glow say how bright it is. */
  shade(x: number, y: number, amount: number) {
    if (amount > 0.02) this.put(x, y, SHADES[Math.min(SHADES.length - 1, Math.floor(amount * SHADES.length))], 0.22 + amount * 0.78);
  }

  write(text: string, x: number, y: number, light = 1) {
    for (let i = 0; i < text.length; i++) if (text[i] !== ' ') this.put(x + i, y, text[i], light);
  }

  center(text: string, y: number, light = 1) {
    this.write(text, Math.round((this.columns - text.length) / 2), y, light);
  }

  fade(delta: number, instant: boolean) {
    const decay = instant ? 0 : Math.exp(-delta * 9);
    for (let i = 0; i < this.light.length; i++) {
      const kept = this.glow[i] * decay;
      if (this.light[i] >= kept * 0.8) {
        this.glow[i] = this.light[i];
        this.shown[i] = this.letters[i];
      } else this.glow[i] = kept < 0.02 ? 0 : kept;
    }
  }
}

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size, grid;
uniform vec3 tint;
uniform float time, tear, power;
uniform sampler2D cells, halo, font;
out vec4 color;

float hash(float n) { return fract(sin(n * 91.7) * 4375.5); }

float letter(vec2 at) {
  vec2 cell = floor(at);
  if (any(lessThan(cell, vec2(0))) || any(greaterThanEqual(cell, grid))) return 0.0;
  vec2 data = texelFetch(cells, ivec2(cell), 0).rg;
  float code = floor(data.r * 255.0 + 0.5);
  vec2 spot = (vec2(mod(code, 16.0), floor(code / 16.0)) + (at - cell)) / vec2(16.0, 7.0);
  return textureLod(font, spot, 0.0).r * data.g;
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1.0 - uv.y;
  // The glass bulges.
  vec2 c = uv * 2.0 - 1.0;
  c *= 1.0 + 0.035 * c.yx * c.yx;
  c.y /= mix(0.004, 1.0, power);
  vec2 q = c * 0.5 + 0.5;
  // The picture loses its grip between two programs.
  float line = floor(q.y * grid.y * 3.0);
  q.x += tear * (hash(line + floor(time * 30.0)) - 0.5) * 0.16;
  q.y = tear > 0.0 ? fract(q.y + tear * tear * 0.6) : q.y;
  vec2 at = q * grid;
  float spread = 0.06;
  float ink = letter(at) * 0.72 + letter(at + vec2(spread, 0)) * 0.2 + letter(at - vec2(spread, 0)) * 0.2;
  float bloom = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.4;
    float r = 0.7 + float(i) * 0.33;
    bloom += texture(halo, (at + vec2(cos(a) * r * 1.8, sin(a) * r)) / grid).g;
  }
  bloom /= 12.0;
  float scan = 0.8 + 0.2 * cos(q.y * grid.y * 8.0 * 6.2832);
  float beam = 1.0 + 0.09 * smoothstep(0.92, 1.0, fract(q.y * 0.5 - time * 0.11));
  float inside = step(abs(c.x), 1.0) * step(abs(c.y), 1.0);
  float edge = smoothstep(1.06, 0.8, abs(c.x)) * smoothstep(1.08, 0.78, abs(c.y));
  vec3 light = tint * ink * scan * 1.15 + mix(tint, vec3(1), 0.55) * pow(ink, 3.0) * 0.4;
  light += tint * bloom * 0.34 + tint * 0.032;
  light *= beam * inside * (0.35 + 0.65 * edge);
  // Switched off, what is left is a bright line.
  light += tint * (1.0 - power) * smoothstep(0.012, 0.0, abs(uv.y - 0.5)) * 1.6;
  // The room, seen on the glass
  light += vec3(0.05, 0.06, 0.06) * smoothstep(0.9, 0.0, length((uv - vec2(0.16, 0.05)) * vec2(1.0, 1.7)));
  color = vec4(light + (hash(gl_FragCoord.x * 0.37 + gl_FragCoord.y * 1.91 + time) - 0.5) * 0.02, 1);
}`;

/** Draws every character once, for the shader to pick from. */
function print(width: number, height: number) {
  const canvas = new OffscreenCanvas(width * 16, height * 7);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fff';
  pen.font = `${height}px VT323, monospace`;
  pen.textBaseline = 'alphabetic';
  for (let i = 0; i < 95; i++) pen.fillText(String.fromCharCode(32 + i), (i % 16) * width, Math.floor(i / 16) * height + height * 0.78);
  const [w, h] = [width, height];
  const thick = Math.max(2, w / 6);
  const dots = (x: number, y: number, step: number) => {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) if ((i + j * step) % step === 0 || (step === 2 && (i + j) % 2 === 0)) pen.fillRect(x + (i * w) / 4, y + (j * h) / 8, w / 4, h / 8);
  };
  const slash = (x: number, y: number, up: boolean) => {
    pen.save();
    pen.beginPath();
    pen.rect(x, y, w, h);
    pen.clip();
    pen.lineWidth = thick;
    pen.strokeStyle = '#fff';
    pen.beginPath();
    pen.moveTo(x, up ? y + h : y);
    pen.lineTo(x + w, up ? y : y + h);
    pen.stroke();
    pen.restore();
  };
  const [cx, cy] = [(w - thick) / 2, (h - thick) / 2];
  [...BLOCKS].forEach((block, i) => {
    const x = i * w;
    const y = 6 * h;
    if (block === '█') pen.fillRect(x, y, w, h);
    else if (block === '▓') {
      pen.fillRect(x, y, w, h);
      pen.globalCompositeOperation = 'destination-out';
      for (let j = 0; j < 4; j++) pen.fillRect(x + ((j % 2) * w) / 2, y + (j * h) / 4, w / 4, h / 8);
      pen.globalCompositeOperation = 'source-over';
    } else if (block === '▒') dots(x, y, 2);
    else if (block === '░') for (let j = 0; j < 4; j++) pen.fillRect(x + ((j % 2) * w) / 2, y + (j * h) / 4, w / 4, h / 8);
    else if (block === '▀') pen.fillRect(x, y, w, h / 2);
    else if (block === '▄') pen.fillRect(x, y + h / 2, w, h / 2);
    else if (block === '╱') slash(x, y, true);
    else if (block === '╲') slash(x, y, false);
    else if (block === '●') {
      pen.beginPath();
      pen.arc(x + w / 2, y + h / 2, w * 0.46, 0, 7);
      pen.fill();
    } else {
      if ('─┌└┼'.includes(block)) pen.fillRect(x + cx, y + cy, w - cx, thick);
      if ('─┐┘┼'.includes(block)) pen.fillRect(x, y + cy, cx + thick, thick);
      if ('│┌┐┼'.includes(block)) pen.fillRect(x + cx, y + cy, thick, h - cy);
      if ('│└┘┼'.includes(block)) pen.fillRect(x + cx, y, thick, cy + thick);
    }
  });
  return canvas;
}

export interface Picture {
  tint: [number, number, number];
  time: number;
  /** From 0, a steady picture, to 1, a lost one */
  tear: number;
  /** From 0, switched off, to 1 */
  power: number;
}

/** The tube that shows the terminal. Without WebGL, the same characters on a flat screen. */
export function createTube(canvas: HTMLCanvasElement, terminal: Terminal) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) {
    const pen = canvas.getContext('2d', { alpha: false })!;
    return {
      reload() {},
      draw({ tint }: Picture) {
        const { columns, rows, shown, glow } = terminal;
        const width = canvas.width / columns;
        const height = canvas.height / rows;
        pen.fillStyle = '#03100a';
        pen.fillRect(0, 0, canvas.width, canvas.height);
        pen.font = `${height}px VT323, monospace`;
        for (let i = 0; i < shown.length; i++) {
          if (glow[i] < 0.1) continue;
          pen.fillStyle = `rgb(${tint.map((value) => Math.round(value * glow[i] * 255)).join(' ')})`;
          const letter = shown[i] >= 96 ? BLOCKS[shown[i] - 96] : String.fromCharCode(shown[i] + 32);
          pen.fillText(letter, (i % columns) * width, Math.floor(i / columns) * height + height * 0.78);
        }
      },
    };
  }

  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'The screen did not start');
  gl.useProgram(program);
  const place = (name: string) => gl.getUniformLocation(program, name);
  const at = { size: place('size'), grid: place('grid'), tint: place('tint'), time: place('time'), tear: place('tear'), power: place('power') };

  const texture = (unit: number, name: string, filter: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, filter);
    gl.uniform1i(place(name), unit);
  };
  texture(0, 'cells', gl.NEAREST);
  texture(1, 'halo', gl.LINEAR);
  texture(2, 'font', gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let data = new Uint8Array(0);

  const reload = () => {
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print(32, 64));
  };
  reload();

  return {
    reload,
    draw({ tint, time, tear, power }: Picture) {
      const { columns, rows, shown, glow } = terminal;
      if (data.length !== shown.length * 2) data = new Uint8Array(shown.length * 2);
      for (let i = 0; i < shown.length; i++) {
        data[i * 2] = shown[i];
        data[i * 2 + 1] = glow[i] * 255;
      }
      for (const unit of [0, 1]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, columns, rows, 0, gl.RG, gl.UNSIGNED_BYTE, data);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, canvas.width, canvas.height);
      gl.uniform2f(at.grid, columns, rows);
      gl.uniform3fv(at.tint, tint);
      gl.uniform1f(at.time, time % 600);
      gl.uniform1f(at.tear, tear);
      gl.uniform1f(at.power, power);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
