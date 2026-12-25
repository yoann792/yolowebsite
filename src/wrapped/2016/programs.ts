/** What runs on the terminal in each scene. Everything is drawn with characters. */
import { clamp, mix, smooth } from '../engine';
import { LAND } from '../2025/map';
import type { Terminal } from './terminal';

export interface Run {
  /** Position inside the scene, in screens */
  at: number;
  time: number;
  /** Rows above the text */
  rows: number;
  wide: boolean;
}
export type Program = (screen: Terminal, run: Run) => void;

export const ramp = (at: number, from: number, to: number) => smooth(clamp((at - from) / (to - from)));
const number = (value: number) => Math.round(value).toLocaleString('en-US');
/** A character is twice as tall as it is wide. */
const TALL = 2;

/** Digits and letters five high, in blocks */
const FONT: Record<string, string> = {
  0: '###|# #|# #|# #|###', 1: ' # |## | # | # |###', 2: '###|  #|###|#  |###', 3: '###|  #|###|  #|###', 4: '# #|# #|###|  #|  #',
  5: '###|#  |###|  #|###', 6: '###|#  |###|# #|###', 7: '###|  #|  #|  #|  #', 8: '###|# #|###|# #|###', 9: '###|# #|###|  #|###',
  ',': ' | | | |#|#', '.': ' | | | |#', ':': ' |#| |#| ', ' ': '  |  |  |  |  ', h: '#  |#  |###|# #|# #', m: '     |     |## ##|# # #|# # #',
  Y: '# #|# #|###| # | # ', O: '###|# #|# #|# #|###', L: '#  |#  |#  |#  |###', '€': ' ##|#  |## |#  | ##', k: '#  |# #|## |# #|# #', '+': '   | # |###| # |   ', '%': '# #|  #| # |#  |# #',
};
function banner(screen: Terminal, text: string, y: number, light = 1) {
  const glyphs = [...text].map((letter) => (FONT[letter] ?? FONT[' ']).split('|'));
  const width = glyphs.reduce((sum, [row]) => sum + (row.length + 1) * 2, -2);
  if (width > screen.columns - 2) {
    // Too narrow for two characters per point
    const slim = glyphs.reduce((sum, [row]) => sum + row.length + 1, -1);
    let x = Math.round((screen.columns - slim) / 2);
    for (const rows of glyphs) {
      rows.forEach((row, j) => [...row].forEach((mark, i) => mark === '#' && screen.put(x + i, y + j, '█', light)));
      x += rows[0].length + 1;
    }
    return;
  }
  let x = Math.round((screen.columns - width) / 2);
  for (const rows of glyphs) {
    rows.forEach((row, j) => [...row].forEach((mark, i) => mark === '#' && (screen.put(x + i * 2, y + j, '█', light), screen.put(x + i * 2 + 1, y + j, '█', light))));
    x += (rows[0].length + 1) * 2;
  }
}

/** Points in space, drawn from the farthest to the nearest thanks to their depth */
let depths = new Float32Array(0);
function space(screen: Terminal, rows: number) {
  if (depths.length !== screen.columns * screen.rows) depths = new Float32Array(screen.columns * screen.rows);
  depths.fill(0);
  return (x: number, y: number, near: number, amount: number) => {
    const column = Math.round(x);
    const row = Math.round(y);
    if (column < 0 || row < 0 || column >= screen.columns || row >= rows) return;
    const i = row * screen.columns + column;
    if (near <= depths[i]) return;
    depths[i] = near;
    screen.shade(column, row, amount);
  };
}

/** The four letters, as a thick block of points with the direction each one faces */
const SOLID = (() => {
  const points: [x: number, y: number, z: number, nx: number, ny: number, nz: number][] = [];
  const FINE = 5;
  [...'YOLO'].forEach((letter, index) => {
    const rows = FONT[letter].split('|');
    const filled = (i: number, j: number) => rows[j]?.[i] === '#';
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 3; i++) {
        if (!filled(i, j)) continue;
        for (let a = 0; a < FINE; a++) {
          for (let b = 0; b < FINE; b++) {
            const x = i + index * 4 - 7.5 + (a + 0.5) / FINE;
            const y = j - 2.5 + (b + 0.5) / FINE;
            points.push([x, y, 0.75, 0, 0, 1], [x, y, -0.75, 0, 0, -1]);
            const t = (a + 0.5) / FINE;
            const z = ((b + 0.5) / FINE - 0.5) * 1.5;
            const left = i + index * 4 - 7.5;
            const top = j - 2.5;
            if (!filled(i - 1, j)) points.push([left, top + t, z, -1, 0, 0]);
            if (!filled(i + 1, j)) points.push([left + 1, top + t, z, 1, 0, 0]);
            if (!filled(i, j - 1)) points.push([left + t, top, z, 0, -1, 0]);
            if (!filled(i, j + 1)) points.push([left + t, top + 1, z, 0, 1, 0]);
          }
        }
      }
    }
  });
  return points;
})();

const LOG = [
  'YOLO/OS 2.0 (tty2016)', 'memory test ........ 29 years OK', 'mounting /home/yoann ..... OK', 'loading good friends ..... OK', 'unloading old job ........ OK', 'starting legs ............ OK',
];

/** A first program, in Ruby, as taught at the bootcamp */
const RUBY = [
  'class Yoann < Human', '  attr_reader :age, :skills', '', '  def initialize', '    @age    = 29', '    @skills = [:marketing]', '  end', '',
  '  def learn(skill, hours:)', '    hours.times do', '      read && try && fail', '      try_again until it_works?', '    end', '    @skills << skill', '  end', 'end', '',
  'yoann = Yoann.new', 'yoann.learn(:code, hours: 450)', '', 'puts yoann.skills', '# => [:marketing, :code]',
];

const noise = (x: number, y: number) => Math.sin(x * 0.13 + Math.sin(y * 0.09) * 2) * 0.5 + Math.sin(x * 0.31 - y * 0.21) * 0.28 + Math.sin(x * 0.07 + y * 0.17 + 2) * 0.5;

/** The loch between its hills, seen from the road, then its monster */
function loch(screen: Terminal, { at, time, rows }: Run) {
  const way = ramp(at, -0.4, 3.2) * 150 + time * 1.6;
  const tired = ramp(at, 1.7, 2.3);
  const bounce = Math.sin(time * mix(9, 5, tired)) * mix(0.35, 1.1, tired);
  const horizon = rows * 0.36 + bounce;
  const { columns } = screen;
  // Three rows of hills, each one fainter, sliding at its own pace
  for (const [far, high, light, seed] of [[0.012, 0.3, 0.2, 3], [0.03, 0.24, 0.36, 9], [0.07, 0.17, 0.6, 21]]) {
    for (let x = 0; x < columns; x++) {
      const u = (x / columns) * 150 + way * far * 30 + seed * 40;
      const ridge = high * rows * clamp(0.5 + 0.55 * noise(u * 0.6, seed) + 0.12 * noise(u * 3, seed));
      for (let y = Math.max(0, Math.round(horizon - ridge)); y < horizon; y++) {
        const deep = y - (horizon - ridge);
        screen.shade(x, y, light * (deep < 1 ? 1.5 : 0.75 + 0.35 * noise(u * 5, y * 6)));
      }
    }
  }
  // The water, and the road on its left
  for (let y = Math.max(0, Math.round(horizon)); y < rows; y++) {
    const z = 1 / (y - horizon + 0.7);
    for (let x = 0; x < columns; x++) {
      const wx = (x / columns - 0.5) * z * 26;
      const wz = z * 34 + way * 0.8;
      const shore = -2.4 * z + Math.sin(wz * 0.12) * 0.8 * z * 3 - 1.1;
      const over = wx - shore;
      if (over > 0) {
        const glint = Math.sin(wz * 3.1 + Math.sin(wx * 1.9 + time) * 1.6 + time * 1.8);
        if (glint > 0.35) screen.put(x, y, glint > 0.86 ? '=' : glint > 0.62 ? '~' : '-', 0.16 + 0.55 * (glint - 0.35));
      } else if (over > -0.3) screen.put(x, y, '%', 0.7);
      else {
        const line = Math.abs(over + 1.5) < 0.09 && Math.floor(wz * 0.8) % 2 === 0;
        screen.shade(x, y, line ? 1 : 0.3 + 0.16 * noise(wx * 22, wz * 9));
      }
    }
  }
  // Clouds, slower than the runner
  for (let y = 0; y < horizon - 3; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x;
      if (screen.light[i]) continue;
      const cloud = noise(x * 0.5 + time * 0.7, y * 5) - 0.62;
      if (cloud > 0) screen.shade(x, y, cloud * 0.5);
    }
  }
  // She was there.
  const rise = ramp(at, 2.35, 2.7) * (1 - ramp(at, 3.25, 3.5));
  if (rise > 0) {
    const base = Math.round(horizon + rows * 0.2);
    const x = Math.round(columns * 0.62 + Math.sin(time * 0.4) * 2);
    NESSIE.forEach((line, j) => {
      const y = base - Math.round(rise * NESSIE.length) + j;
      if (y >= base) return;
      const from = line.search(/\S/);
      // The dark around her makes her stand out from the hills.
      for (let i = from - 2; i < line.length + 2; i++) screen.put(x + i, y, line[i] ?? ' ', !line[i] || line[i] === ' ' ? 0.03 : line[i] === 'o' ? 1 : 0.9);
    });
    for (let i = -4; i < 30; i++) screen.put(x + i, base, Math.sin(i + time * 5) > 0 ? '~' : '-', 0.9);
  }
}
const NESSIE = [
  '     ____', '    /@@o@\\__', '   |@@@@@@@_)', '   |@@@/""', '   |@@|', '   |@@|          ___', '    \\@@\\   ___  /@@@\\   __', '     \\@@\\ /@@@\\/@@@@@\\ /@@\\', '      \\@@@@@@@@@@@@@@@@@@@|',
];

/** Europe, cut into characters */
const ROUTE = [[267, 275], [437, 282], [562, 312], [640, 372], [752, 484], [860, 480], [978, 500]];
let mapped = '';
let ground = new Uint8Array(0);
function europe(columns: number, rows: number) {
  const key = `${columns}x${rows}`;
  if (key === mapped) return ground;
  mapped = key;
  const pen = new OffscreenCanvas(columns, rows).getContext('2d', { willReadFrequently: true })!;
  const { scale, left, top } = frameMap(columns, rows);
  pen.setTransform(scale, 0, 0, scale / TALL, left, top);
  pen.fill(new Path2D(LAND));
  const { data } = pen.getImageData(0, 0, columns, rows);
  ground = Uint8Array.from({ length: columns * rows }, (_, i) => (data[i * 4 + 3] > 110 ? 1 : 0));
  return ground;
}
function frameMap(columns: number, rows: number) {
  const scale = Math.max(columns / 1000, Math.min((rows * TALL) / 560, columns / 860));
  return { scale, left: (columns - 1000 * scale) / 2 - (scale > columns / 1000 ? 40 * scale : 0), top: (rows - (560 * scale) / TALL) / 2 };
}

/** A ball that turns, with the hollows of packed snow */
function ball(screen: Terminal, rows: number, cx: number, cy: number, radius: number, spin: number) {
  for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(rows - 1, cy + radius); y++) {
    for (let x = Math.floor(cx - radius * TALL); x <= cx + radius * TALL; x++) {
      const px = (x - cx) / (radius * TALL);
      const py = (y - cy) / radius;
      const inside = 1 - px * px - py * py;
      if (inside <= 0) continue;
      const pz = Math.sqrt(inside);
      const light = clamp(px * -0.5 + py * -0.6 + pz * 0.62);
      const turn = Math.atan2(pz, px) + spin;
      const dent = Math.sin(turn * 5 + py * 4) * Math.sin(py * 9 + turn * 2);
      screen.shade(x, y, clamp(0.16 + light * 0.82 - (dent > 0.45 ? 0.24 : 0)));
    }
  }
}

/** Kilos over the year, every two weeks, read on the curve of the scale */
const WEIGHT = [61.8, 61.7, 62, 62.6, 62.5, 62.7, 62.8, 64, 62.8, 62.9, 63.1, 63.2, 62.4, 62.2, 61.6, 61.2, 60.9, 61, 60.95, 60.9, 60.9, 60.8, 60.1, 60.7];
const JACKS = [
  ['   ( )   ', '   /#\\   ', '  / # \\  ', '  | # |  ', '   | |   ', '   | |   ', '   ^ ^   '],
  ['   ( )   ', '  _/#\\_  ', ' /  #  \\ ', '    #    ', '   / \\   ', '  /   \\  ', '  ^   ^  '],
  [' \\ ( ) / ', '  \\ # /  ', '   \\#/   ', '    #    ', '   / \\   ', '  /   \\  ', ' ^     ^ '],
  ['   ( )   ', '  _/#\\_  ', ' /  #  \\ ', '    #    ', '   / \\   ', '  /   \\  ', '  ^   ^  '],
];

const GLASS = 16;

const ROCKET = ['   ^   ', '  / \\  ', ' /___\\ ', ' |   | ', ' | o | ', ' |   | ', ' |___| ', '/_| |_\\'];

export const PROGRAMS: Record<string, Program> = {
  cover(screen, { time, at, rows, wide }) {
    LOG.forEach((line, i) => {
      if (time > 0.35 + i * 0.22 && rows > 14) screen.write(line.slice(0, Math.floor((time - 0.35 - i * 0.22) * 90)), 2, 1 + i, 0.42);
    });
    const plot = space(screen, rows);
    const yaw = Math.sin(time * 0.7) * 0.62 + at * 2.4;
    const pitch = Math.sin(time * 0.5) * 0.24 - 0.12;
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const zoom = Math.min(screen.columns / 19, (rows * TALL) / (wide ? 11 : 9)) * (1 + at * 1.6);
    const middle = rows * (wide ? 0.62 : 0.6);
    for (const [x, y, z, nx, ny, nz] of SOLID) {
      const rx = x * cy + z * sy;
      const rz = z * cy - x * sy;
      const ry = y * cp - rz * sp;
      const deep = rz * cp + y * sp;
      const near = 14 / (14 - deep);
      const facing = -nx * sy + nz * cy;
      const front = facing * cp + ny * sp;
      if (front < 0) continue;
      const light = 0.12 + 0.88 * clamp((nx * cy + nz * sy) * -0.45 + (ny * cp - facing * sp) * -0.55 + front * 0.78);
      plot(screen.columns / 2 + rx * zoom * near, middle + (ry * zoom * near) / TALL, near, light);
    }
  },

  code(screen, { at, time, rows, wide }) {
    const typed = ramp(at, -0.1, 1.5) * RUBY.join('\n').length;
    const left = wide ? Math.max(4, Math.round(screen.columns / 2 - 24)) : 4;
    const lines = Math.min(rows - 7, RUBY.length);
    let count = 0;
    let line = 0;
    while (line < RUBY.length - 1 && count + RUBY[line].length + 1 < typed) count += RUBY[line++].length + 1;
    const first = Math.max(0, line - lines + 1);
    banner(screen, `${Math.round(450 * ramp(at, 0, 1.5))}h`, 1);
    for (let i = first; i <= line; i++) {
      const text = i < line ? RUBY[i] : RUBY[i].slice(0, Math.max(0, Math.round(typed - count)));
      const y = 7 + i - first;
      if (y >= rows) break;
      screen.write(String(i + 1).padStart(2), left - 3, y, 0.3);
      for (const { 0: word, index } of text.matchAll(/\S+/g)) {
        const key = /^(class|def|end|do|until|puts|attr_reader)$/.test(word);
        screen.write(word, left + 1 + index, y, key ? 1 : /[:@#]/.test(word) ? 0.85 : 0.6);
      }
      if (i === line && time % 0.9 < 0.5) screen.put(left + 1 + text.length, y, '█');
    }
  },

  marathon(screen, run) {
    loch(screen, run);
    const { at, rows } = run;
    const share = ramp(at, 0, 2.9);
    const width = Math.min(screen.columns - 4, 60);
    const left = Math.round((screen.columns - width) / 2);
    const done = Math.round(share * width);
    for (let i = 0; i < width; i++) screen.put(left + i, 2, i < done ? '█' : '░', i < done ? 1 : 0.45);
    const label = ` km ${(share * 42.195).toFixed(1).padStart(4)} `;
    [...label].forEach((letter, i) => screen.put(clamp(left + done - 5, 0, screen.columns - label.length) + i, 3, letter, 1));
    if (at > 3.12) {
      for (let y = 5; y < 12; y++) for (let x = Math.round(screen.columns / 2) - 17; x < screen.columns / 2 + 17; x++) screen.put(x, Math.min(rows - 1, y), ' ', 1);
      banner(screen, '3:53', 6);
    }
  },

  map(screen, { at, time, rows }) {
    const { columns } = screen;
    const cells = europe(columns, rows);
    const { scale, left, top } = frameMap(columns, rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const land = cells[y * columns + x];
        const coast = land && (!cells[y * columns + x + 1] || !cells[y * columns + x - 1] || !cells[(y + 1) * columns + x] || !cells[(y - 1) * columns + x]);
        if (coast) screen.put(x, y, '#', 0.55);
        else if (land) screen.put(x, y, (x + y) % 2 ? '.' : ':', 0.26);
        else if ((x * 3 + y * 7 + Math.floor(time * 2)) % 41 === 0) screen.put(x, y, '~', 0.22);
      }
    }
    const place = ([x, y]: number[]) => [left + x * scale, top + (y * scale) / TALL];
    // Budapest first, with the runs alone, then Yerevan with the walks
    const reach = ramp(at, 0.2, 1.2) * 2 + ramp(at, 1.9, 2.9) * 4;
    for (let i = 0; i < reach * 24; i++) {
      const step = Math.min(5, Math.floor(i / 24));
      const [ax, ay] = place(ROUTE[step]);
      const [bx, by] = place(ROUTE[step + 1]);
      screen.put(mix(ax, bx, (i - step * 24) / 24), mix(ay, by, (i - step * 24) / 24), '*', step < 2 ? 0.8 : 1);
    }
    const name = (index: number, text: string, side: number) => {
      const [x, y] = place(ROUTE[index]);
      screen.put(x, y, '●', 1);
      const from = clamp(Math.round(x) + (side < 0 ? -text.length - 1 : -Math.floor(text.length / 2)), 0, columns - text.length - 1);
      [...` ${text} `].forEach((letter, i) => screen.put(from + i - 1, y + (side < 0 ? 0 : side), letter, 1));
    };
    name(0, 'PARIS', 2);
    if (reach > 1.95) name(2, 'BUDAPEST', 2);
    if (reach > 5.9) name(6, 'YEREVAN', 2);
    const km = reach <= 2 ? 1334 * (reach / 2) : mix(1334, 4000, (reach - 2) / 4);
    const label = ` ${number(km)} km `;
    for (let y = 0; y < 3; y++) [...label].forEach((letter, i) => screen.put(2 + i, 1 + y, y === 1 ? letter : ' ', 1));
  },

  body(screen, { at, time, rows }) {
    const { columns } = screen;
    if (at < 2.85) {
      const share = ramp(at, 0, 1.15) * 0.46 + ramp(at, 1.65, 2.35) * 0.54;
      const left = 7;
      const width = columns - left - 3;
      const y = (kilos: number) => mix(rows - 3, 8, (kilos - 60) / 4.2);
      const kilos = (x: number) => {
        const i = clamp(x) * (WEIGHT.length - 1);
        const k = Math.min(WEIGHT.length - 2, Math.floor(i));
        return mix(WEIGHT[k], WEIGHT[k + 1], i - k);
      };
      for (let line = 60; line <= 64; line++) {
        screen.write(String(line), 2, Math.round(y(line)), 0.5);
        for (let x = left; x < left + width; x += 2) screen.put(x, y(line), '.', 0.22);
      }
      [...'JFMAMJJASOND'].forEach((letter, i) => screen.put(left + ((i + 0.5) / 12) * width, rows - 1, letter, 0.5));
      for (let x = 0; x <= share * width; x++) {
        const top = y(kilos(x / width));
        for (let row = Math.ceil(top); row < rows - 2; row++) screen.shade(left + x, row, 0.12 + 0.2 * (1 - (row - top) / rows));
        screen.put(left + x, top, '█', 1);
      }
      const x = left + share * width;
      screen.put(x, y(kilos(share)), '●', 1);
      if (time % 0.8 < 0.5) screen.put(x + 1, y(kilos(share)), '+', 1);
      banner(screen, at > 2.35 ? '60.1' : at > 1.15 && at < 1.65 ? '64' : kilos(share).toFixed(1), 1);
      return;
    }
    // Jumping jacks, one frame after the other
    const pose = JACKS[Math.floor(time * 5) % 4];
    const size = rows > 26 ? 2 : 1;
    const base = rows - 2;
    pose.forEach((line, j) => {
      for (let i = 0; i < line.length * size; i++) for (let k = 0; k < size; k++) {
        const letter = line[Math.floor(i / size)];
        if (letter !== ' ') screen.put(Math.round(columns / 2 - (line.length * size) / 2) + i, base - (pose.length - j) * size + k, letter, 1);
      }
    });
    for (let x = 0; x < columns; x++) screen.put(x, base, '=', 0.4);
    banner(screen, number(303 * ramp(at, 2.95, 3.7)), 1);
  },

  books(screen, { at, time, rows }) {
    const share = ramp(at, 0, 1.9);
    const radius = mix(1.4, rows * 0.36, share);
    const slope = (x: number) => rows * 0.72 + (x / screen.columns) * rows * 0.26;
    const x = mix(screen.columns * 0.12, screen.columns * 0.52, share);
    const y = slope(x) - radius * 0.96;
    for (let column = 0; column < screen.columns; column++) {
      const top = Math.round(slope(column));
      for (let row = top; row < rows; row++) screen.shade(column, row, row === top ? 0.62 : 0.2 + 0.1 * noise(column * 3 + share * 90, row * 5));
    }
    // The pages it picks up on the way
    for (let i = 0; i < 46; i++) {
      const life = (time * 0.35 + i * 0.137) % 1;
      const px = (i * 47) % screen.columns;
      const py = ((i * 19) % rows) * 0.6 + life * rows * 0.5;
      if (py < slope(px)) screen.put(px + Math.sin(life * 6 + i) * 2, py, i % 3 ? '*' : '.', 0.36);
    }
    ball(screen, rows, x, y, radius, -share * 16 - time * 0.5);
    banner(screen, number(5733 * share), 1);
  },

  mirror(screen, { at, time, rows, wide }) {
    const { columns } = screen;
    if (at < 1.35) {
      // The Revenant: snow, trees, someone far away
      for (let x = 0; x < columns; x += 1) {
        const tree = (x * 37) % 11 < 2;
        const height = 5 + ((x * 53) % Math.floor(rows * 0.55));
        const base = rows * 0.74 + Math.sin(x * 0.09) * 2;
        if (tree) for (let j = 0; j < height; j++) {
          const spread = Math.floor((height - j) / 4);
          for (let i = -spread; i <= spread; i++) screen.put(x + i, base - j, i ? (i < 0 ? '/' : '\\') : '|', 0.24 + (x % 5) * 0.05);
        }
      }
      for (let x = 0; x < columns; x++) for (let y = Math.round(rows * 0.74 + Math.sin(x * 0.09) * 2); y < rows; y++) screen.shade(x, y, 0.4 + 0.2 * noise(x * 2, y * 8));
      const walk = Math.round(columns * mix(0.2, 0.6, clamp(at / 1.4)));
      const foot = Math.round(rows * 0.8);
      const step = Math.floor(time * 2) % 2;
      ['  _  ', ' (_) ', '/###\\', '|###|', step ? ' / \\ ' : ' |\\  '].forEach((line, j) => [...line].forEach((letter, i) => letter !== ' ' && screen.put(walk + i, foot - 4 + j, letter, 1)));
      for (let i = 0; i < 90; i++) {
        const fall = (time * (0.18 + (i % 5) * 0.05) + i * 0.173) % 1;
        screen.put((i * 29 + fall * 26 + Math.sin(time + i) * 2) % columns, fall * rows, i % 4 ? '.' : '*', 0.75);
      }
      return;
    }
    // The glass breaks from one point.
    const crack = ramp(at, 1.45, 1.95);
    const hit = [columns * 0.58, rows * 0.42];
    for (let i = 0; i < 13; i++) {
      let angle = (i / 13) * Math.PI * 2 + 0.3;
      let [x, y] = hit;
      for (let k = 0; k < crack * columns * 0.62; k++) {
        angle += Math.sin(i * 7.3 + k * 0.31) * 0.16;
        x += Math.cos(angle);
        y += Math.sin(angle) / TALL;
        const slope = Math.sin(angle) / Math.cos(angle);
        screen.put(x, y < rows ? y : -1, Math.abs(slope) < 0.5 ? '─' : Math.abs(slope) > 2.6 ? '│' : slope > 0 ? '╲' : '╱', 0.9 - k * 0.006);
        if (k === Math.floor(6 + (i % 4) * 5)) for (let r = 0; r < 9; r++) screen.put(x + Math.cos(angle + 1.6) * r, y + (Math.sin(angle + 1.6) * r) / TALL, '.', 0.5);
      }
    }
    // What is left of the picture: whoever is looking
    if (crack === 1) {
      const face = ['  .-"""-.  ', ' /       \\ ', '|  o   o  |', '|    ^    |', '|   ___   |', ' \\       / ', "  '-...-'  "];
      const y0 = Math.round(rows * (wide ? 0.3 : 0.55));
      face.forEach((line, j) => {
        const slip = Math.sin(time * 13 + j * 4) > 0.93 ? 3 : 0;
        screen.write(line, Math.round(columns * (wide ? 0.16 : 0.12)) + slip, y0 + j, 0.42);
      });
    }
  },

  music(screen, { at, time, rows }) {
    const { columns } = screen;
    const loud = ramp(at, -0.2, 0.4);
    // The curve of an old oscilloscope, then one that folds on itself
    const fold = ramp(at, 1.5, 2);
    const middle = rows * 0.58;
    for (let i = 0; i < 900; i++) {
      const t = i / 900;
      const wave = Math.sin(t * 26 + time * 5) * 0.55 * Math.sin(t * 7 - time * 1.3) + Math.sin(t * 61 + time * 9) * 0.22;
      const flat = [t * columns, middle + wave * rows * 0.36 * loud];
      const angle = t * Math.PI * 2;
      const round = [columns / 2 + Math.sin(angle * 3 + time * 0.8) * Math.min(columns * 0.44, rows * 0.8), middle + Math.sin(angle * 4 + time * 0.5) * rows * 0.36];
      screen.put(mix(flat[0], round[0], fold), mix(flat[1], round[1], fold), i % 2 ? '●' : '*', 1);
    }
    for (let x = 0; x < columns; x += 8) screen.put(x, middle, '┼', 0.2);
    banner(screen, number(37000 * ramp(at, 0, 1.1)), 1);
  },

  beer(screen, { at, time, rows }) {
    const { columns } = screen;
    if (at < 1.6) {
      const width = Math.min(GLASS * 2, columns - 10);
      const left = Math.round((columns - width) / 2) - 2;
      const bottom = rows - 2;
      const top = 8;
      const level = ramp(at, 0, 1.1);
      const surface = Math.round(mix(bottom, top + 1, level));
      for (let y = surface; y < bottom; y++) {
        for (let x = 1; x < width; x++) {
          const bubble = Math.sin(x * 12.9 + Math.floor(y + time * 7) * 4.1) > 0.93;
          screen.put(left + x, y, y < surface + 3 ? 'o' : bubble ? 'o' : '▒', y < surface + 3 ? 0.7 + 0.3 * Math.sin(x * 3 + y) : bubble ? 1 : 0.5);
        }
      }
      for (let y = top; y <= bottom; y++) for (const x of [0, width]) screen.put(left + x, y, '│', 0.9);
      for (let x = 0; x <= width; x++) screen.put(left + x, bottom, x === 0 ? '└' : x === width ? '┘' : '─', 0.9);
      ['─────┐', '     │', '     │', '     │', '     │', '─────┘'].forEach((line, j) => screen.write(line, left + width + 1, top + 4 + j, 0.9));
      if (level < 1) for (let y = 0; y < surface; y++) screen.put(left + width / 2 + Math.sin(y * 0.9 + time * 12) * 0.6, y, '█', 0.8);
      banner(screen, `${Math.round(279 * level)}`, 1);
      return;
    }
    const grown = clamp((at - 1.95) / 1.15);
    const value = 2790 * (2313000 / 2790) ** grown;
    for (let x = 0; x < columns; x++) {
      const height = Math.round((x / columns) ** 5 * (rows - 9) * grown + Math.abs(Math.sin(x * 1.7)) * 1.2 * grown);
      for (let y = 0; y <= height; y++) screen.put(x, rows - 1 - y, y === height ? '€' : '▒', y === height ? 1 : 0.34);
    }
    for (let i = 0; i < 40 * grown; i++) {
      const fall = (time * 0.6 + i * 0.271) % 1;
      screen.put((i * 43) % columns, 7 + fall * (rows - 8), '€', 0.6);
    }
    banner(screen, number(value), 1);
  },

  end(screen, { at, time, rows }) {
    const { columns } = screen;
    // It took off, but it was not that stable.
    const flight = clamp((at + 0.35) / 1.5);
    const x = columns * (0.5 + Math.sin(flight * 15) * 0.17 * flight);
    const y = mix(rows - 9, -12, flight ** 1.5);
    const tilt = Math.cos(flight * 15) * flight * 1.1;
    ROCKET.forEach((line, j) => [...line].forEach((letter, i) => letter !== ' ' && screen.put(x + i - 3 + (4 - j) * tilt, y + j, letter, 1)));
    for (let i = 0; i < 70; i++) {
      const age = (time * 1.3 + i * 0.0143 * 3) % 1;
      const back = Math.max(0, flight - age * 0.24);
      const px = columns * (0.5 + Math.sin(back * 15) * 0.17 * back);
      const py = mix(rows - 9, -12, back ** 1.5) + 8 + age * 4;
      if (py < rows) screen.put(px + Math.sin(i * 7) * (1 + age * 5), py, age < 0.25 ? '#' : age < 0.6 ? 'o' : '.', 1 - age * 0.8);
    }
    for (let i = 0; i < 60; i++) screen.put((i * 71) % columns, (i * 29) % rows, '.', 0.2 + 0.3 * Math.abs(Math.sin(time * 0.8 + i)));
    for (let i = 0; i < columns; i++) screen.put(i, rows - 1, '─', 0.4);
  },
};
