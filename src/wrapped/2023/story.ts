/** The panels of 2023. Each one is drawn around its middle; the smaller side goes from -50 to 50. */
import { clamp, mix, smooth } from '../engine';
import { chance, TAU, type Pen, type Spot } from './pen';

export interface Cell {
  pen: Pen;
  /** Seconds, by jumps: twelve pictures a second */
  time: number;
  /** Screens scrolled in this scene */
  at: number;
  /** Half sizes of the panel */
  w: number;
  h: number;
}
type Draw = (cell: Cell) => void;

export interface Page {
  scene: string;
  /** Background behind the hero, and their mood */
  sky: [string, string];
  mood: Mood;
  first?: Draw;
  second?: Draw;
  /** When the second panel comes in */
  when?: number;
  /** What a click prints */
  sounds: string[];
}
export type Mood = 'smile' | 'proud' | 'tired' | 'sleep' | 'wow' | 'calm';

const ORANGE = '#ff8a1f';
const RED = '#e8302f';
const SKIN = '#ffd3ae';
const HAIR = '#2b1812';
const SHINE = '#7d4c33';
const STUBBLE = '#d9a07c';
const NAVY = '#29357e';
const YELLOW = '#ffd91a';
const SKY = '#7fd0f5';
const MINT = '#8fe0b8';
const PINK = '#ff8fb8';

const sky = ({ pen, w, h }: Cell, top: string, low: string) => pen.box(0, 0, w * 2 + 6, h * 2 + 6, pen.fade(0, -h, 0, h, top, low), 0);
function rays({ pen, w, h, time }: Cell, x: number, y: number, color: string, count = 18) {
  const far = (w + h) * 2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + time * 0.05;
    pen.poly([[x, y], [x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(a + Math.PI / count) * far, y + Math.sin(a + Math.PI / count) * far]], color, 0);
  }
}
/** Lines of speed, from the edges to a point */
function rush({ pen, w, h, time }: Cell, x: number, y: number, clear: number) {
  for (let i = 0; i < 38; i++) {
    const a = chance(i + Math.floor(time * 12) * 3) * TAU;
    const near = clear * (1 + chance(i) * 0.6);
    const far = w + h;
    pen.black(new Path2D(`M${x + Math.cos(a) * near} ${y + Math.sin(a) * near}L${x + Math.cos(a) * far} ${y + Math.sin(a) * far}L${x + Math.cos(a + 0.025) * far} ${y + Math.sin(a + 0.025) * far}Z`));
  }
}

/** Loose curls: an outline of uneven waves from spot to spot, then a few locks that catch the light */
function curls(pen: Pen, edge: Spot[], locks: string[], line = 1.9) {
  let d = '';
  edge.forEach(([x, y], i) => {
    const [px, py] = edge[(i || edge.length) - 1];
    const r = Math.hypot(x - px, y - py) * (0.56 + chance(i + 5) * 0.16);
    d += i ? `A${r} ${r} 0 0 1 ${x} ${y}` : `M${x} ${y}`;
  });
  pen.curve(`${d}Z`, HAIR, line);
  locks.forEach((lock, i) => pen.tint(new Path2D(lock), SHINE, 1 + chance(i) * 0.5));
}
/** Up from one ear, over the top, down to the other, then back along the forehead */
const MANE: Spot[] = [
  [-16.4, 2.5], [-20.6, -2.5], [-21, -9.5], [-21.4, -16], [-16, -22], [-10.5, -27.5], [-2, -27.4], [4.6, -30], [12, -25.8], [18.2, -21.6], [21, -14.5], [21, -7.6], [20.2, -1.6], [16.4, 2.5],
  [15.8, -5], [12.4, -10.5], [6, -12.4], [1.5, -10.6], [-4, -13.6], [-9.5, -11], [-14, -9.4], [-15.8, -4.5],
];
const LOCKS = [
  'M-17.6 -3q-2 -3.4 .4 -5.6t-.4 -5.4', 'M-14 -12.6q-3 -3 .4 -5.2t4.4 -.6', 'M-9.4 -13.6q-2.6 -4.6 1.6 -6.4t2 -3.4', 'M-3.6 -15.6q-1.8 -3.6 1.8 -5.2t5.2 -3', 'M-13.6 -20.6q3 -1 3 -3.4', 'M4.6 -24.6q3.6 .8 5 -1.4',
  'M1 -12.8q4.4 -.8 3.4 -4.6t2.6 -4.4', 'M7.4 -14.2q4 -1.4 2.6 -4.6', 'M12.6 -12.4q3.6 -2.6 1.4 -5.4', 'M17 -4q2 -3.6 -.4 -5.8t.6 -4.6',
];

/** The hero: dark curls, a three-day beard, an orange jacket */
export function face(pen: Pen, mood: Mood, time: number) {
  const blink = Math.sin(time * 0.9) > 0.985 || mood === 'sleep';
  for (const side of [-1, 1]) pen.round(side * 17.2, 3, 3.6, SKIN, 1.7);
  pen.box(0, 2, 34, 36, SKIN, 1.9, 13);
  // Three days without a razor: a shade on the jaw, and short hairs
  pen.tint(new Path2D('M-17 3v4a13 13 0 0 0 13 13h8a13 13 0 0 0 13 -13v-4q-1.6 7.4 -7.4 7q-3.6 -.6 -9.6 -.6t-9.6 .6q-5.8 .4 -7.4 -7Z'), STUBBLE);
  for (let i = 0; i < 46; i++) {
    const x = (chance(i * 3) - 0.5) * 31;
    const low = 19 - (Math.abs(x) / 16) ** 3 * 9;
    const high = 10.4 - (Math.abs(x) / 16) ** 4 * 5;
    const y = mix(high, low, chance(i * 3 + 1));
    pen.line([[x, y], [x + (chance(i) - 0.5) * 0.7, y + 1]], 0.55);
  }
  for (const side of [-1, 1]) {
    if (blink || mood === 'calm') pen.curve(`M${side * 8 - 3.5} 1q3.5 3.4 7 0`, undefined, 1.8);
    else {
      pen.dot(side * 8, 1, mood === 'wow' ? 2.9 : 2.2, 1.25);
      if (mood === 'tired') pen.curve(`M${side * 8 - 4} 5.5q4 2.6 8 0`, undefined, 1);
    }
    const lift = { smile: -8, proud: -9, tired: -5, sleep: -6, wow: -11, calm: -7 }[mood];
    pen.line([[side * 4.5, lift + (mood === 'tired' ? -1.5 : 0)], [side * 12, lift + (mood === 'proud' ? -1.5 : mood === 'tired' ? 1.4 : 0)]], 2.2);
  }
  pen.curve('M-1.5 4q3.4 3 -.5 5', undefined, 1.4);
  const mouth = { smile: 'M-6 12q6 6 12 0', proud: 'M-7 11.5q7 9 14 0Z', tired: 'M-4 14q4 -1.6 8 0', sleep: 'M-2.6 13a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0', wow: 'M-3.5 14a3.5 4.4 0 1 0 7 0a3.5 4.4 0 1 0 -7 0', calm: 'M-5 12.4q5 3.6 10 0' }[mood];
  pen.curve(mouth, mood === 'proud' ? '#fff' : mood === 'wow' ? '#8a2338' : undefined, 1.8);
  // Some curls do as they please
  for (const free of ['M-13 -25q-4.4 -.6 -4.6 -4', 'M-3 -28q-.6 -4.4 3.4 -5', 'M17 -23.6q4 -.4 4.6 -3.6', 'M21 -5q3.6 .4 4 -2.4']) pen.curve(free, undefined, 1.6);
  curls(pen, MANE, LOCKS);
  pen.curve('M-1.4 -12.4q3.6 1.8 1.4 4.6q-1.8 1 -2 -.8', undefined, 1.5);
}
function bust(pen: Pen, mood: Mood, time: number) {
  const breath = Math.sin(time * 1.8) * 0.8;
  pen.at(0, breath, 1, 0, () => {
    pen.curve('M-34 62q-2 -36 20 -40h28q22 4 20 40Z', ORANGE, 2.1);
    pen.curve('M-13 21q13 12 26 0l-2 -6h-22Z', '#ffb25c', 1.6);
    pen.line([[0, 27], [0, 62]], 1.6);
    pen.box(0, 45, 74, 7, YELLOW, 0);
    pen.line([[-35, 41.5], [35, 41.5]], 1.2);
    pen.line([[-35, 48.5], [35, 48.5]], 1.2);
    pen.at(0, 0, 1, Math.sin(time * 0.8) * 0.04, () => face(pen, mood, time));
  });
}

export function hero(cell: Cell, page: Page, phone: boolean) {
  const { pen, w, h, time } = cell;
  sky(cell, ...page.sky);
  if (phone) {
    const size = Math.min(w, h) / 62;
    pen.at(w - 32 * size, h - 26 * size, size, 0, () => bust(pen, page.mood, time));
  } else pen.at(-w * 0.12, h - 45 * Math.min(1, h / 62), Math.min(1.12, h / 62), 0, () => bust(pen, page.mood, time));
}

/** Someone, small: head, body, arms */
function person(pen: Pen, x: number, y: number, size: number, coat: string, hair: string, wave = 0) {
  pen.at(x, y, size, 0, () => {
    pen.limb([[-5, 9], [-13, 15 - wave * 16], [-15, 8 - wave * 22]], coat, 4);
    pen.limb([[5, 9], [12, 16], [9, 22]], coat, 4);
    pen.curve('M-9 30q-1 -26 9 -26t9 26Z', coat, 1.5);
    pen.round(0, -3, 7.2, SKIN, 1.5);
    pen.curve('M-7.6 -3q-1 -9.4 7.6 -9.4t7.6 9.4q-7 1 -9 -4q-1.6 3.6 -6.2 4Z', hair, 1.4);
    pen.dot(-2.5, -1, 0.8);
    pen.dot(2.5, -1, 0.8);
    pen.curve('M-2.4 1.6q2.4 2 4.8 0', undefined, 0.9);
  });
}

const cover: Draw = (cell) => {
  const { pen, w, h, time, at } = cell;
  sky(cell, '#1aa7e0', '#ffe14a');
  rays(cell, w * 0.3, h * 0.2, '#ffffff66', 16);
  // A city seen from above, and a leap over it
  for (let i = 0; i < 12; i++) {
    const wide = (w * 2.2) / 12;
    const tall = 18 + chance(i) * 38;
    const x = -w * 1.1 + (i + 0.5) * wide;
    pen.box(x, h - tall / 2 + 6 + at * 30, wide + 0.6, tall + 12, ['#ff6a3d', '#8b4fd0', '#ff4f8f'][i % 3], 1.8, 0);
    for (let k = 0; k < 8; k++) if (chance(i * 9 + k) > 0.3) pen.box(x + ((k % 2) - 0.5) * wide * 0.42, h - tall + 9 + Math.floor(k / 2) * 9 + at * 30, 3.4, 4.6, '#ffe97a', 0.9, 0);
  }
  pen.at(w * 0.34, h * 0.08 + Math.sin(time * 1.4) * 3 - at * 50, Math.min(0.86, w / 60), -0.12 + Math.sin(time) * 0.03, () => {
    pen.star(0, 0, 13, 58, 42, YELLOW, 2.2, time * 0.06);
    pen.limb([[-8, 22], [-26, 32], [-22, 48]], NAVY, 11, 1.8);
    pen.limb([[8, 22], [24, 26], [40, 40]], NAVY, 11, 1.8);
    pen.box(-24, 51, 17, 8, '#fff', 1.8, 3);
    pen.at(43, 43, 1, 0.7, () => pen.box(0, 0, 17, 8, '#fff', 1.8, 3));
    pen.limb([[10, 0], [28, 6], [36, -8]], ORANGE, 10, 1.8);
    pen.curve('M-17 26q-5 -34 17 -34t17 34q-17 6 -34 0Z', ORANGE, 2);
    pen.box(0, 13, 33, 6, YELLOW, 0);
    pen.limb([[-10, 0], [-26, -14], [-24, -34]], ORANGE, 10, 1.8);
    pen.round(-24, -40, 6.5, SKIN, 1.8);
    pen.round(37, -13, 6, SKIN, 1.8);
    pen.at(0, -24, 0.82, 0.05, () => face(pen, 'proud', time));
  });
};

const past: Draw = (cell) => {
  const { pen, h, time } = cell;
  sky(cell, '#ffb65c', '#fff0c0');
  rays(cell, 0, 0, '#ffffff55');
  // A computer of 1976, in its wooden box
  pen.at(0, 8, 1, -0.05, () => {
    pen.poly([[-38, -4], [-28, -26], [28, -26], [38, -4]], '#a8602c', 2);
    pen.box(0, 10, 78, 28, '#c27a3c', 2, 1);
    for (let i = 0; i < 5; i++) pen.curve(`M-37 ${1 + i * 5}q20 ${chance(i) * 5 - 2} 37 0t37 0`, undefined, 0.7);
    pen.box(0, 9, 60, 17, '#3b3340', 1.6, 1);
    for (let i = 0; i < 27; i++) pen.box(-24.8 + (i % 9) * 6.2, 3.6 + Math.floor(i / 9) * 5.4, 5, 4.2, (Math.floor(time * 5) * 7) % 27 === i ? YELLOW : '#f0e6d2', 0.9, 0.8);
  });
  pen.word('1976', 0, -h + 18, 25, YELLOW);
};
const present: Draw = (cell) => {
  const { pen, h, time } = cell;
  sky(cell, '#4cc4d8', '#d9f7ee');
  // The round computer of 2000, then a phone
  pen.at(-24, 8, 0.78, 0.06, () => {
    pen.curve('M-28 24q-8 -50 28 -50t28 50Z', '#1fb6c9', 2);
    pen.box(0, 0, 42, 32, '#f4f8fa', 1.7, 7);
    pen.box(0, 0, 33, 24, '#28406b', 1.4, 4);
    pen.word('2000', 0, 0.8, 12, '#8fffd0', 0);
    pen.box(0, 24, 58, 8, '#e8f0f2', 1.7, 4);
  });
  pen.at(31, 4 + Math.sin(time * 2) * 1.5, 1, 0.12, () => {
    pen.box(0, 0, 26, 50, '#23233a', 2, 5);
    pen.box(0, 0, 21, 44, pen.fade(0, -22, 0, 22, '#ff8fb8', '#8b6cf0'), 1.2, 3);
    pen.word('2024', 0, 0, 11, '#fff', 1);
  });
  pen.word('24 YEARS LATER', 0, h - 12, 12, YELLOW);
};

/** A knot that slowly becomes a line */
const thread: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#bfe3ea', '#f8efdc');
  pen.box(0, h, w * 2.2, h * 0.62, '#e6c9a0', 1.6, 0);
  pen.round(0, h * 0.86, 42, '#f0dcc0', 1.2, 0.2);
  // Two chairs, face to face, in a quiet light
  for (const side of [-1, 1]) {
    pen.at(side * Math.min(40, w * 0.52), h * 0.42, Math.min(0.9, h / 62, w / 66), 0, () => {
      const coat = side < 0 ? '#7ab8a8' : '#e0a07a';
      for (const leg of [-13, 13]) pen.line([[leg, 20], [leg * 1.15, 32]], 3);
      pen.curve('M-20 -26q0 -9 9 -9h22q9 0 9 9v38h-40Z', coat, 1.9);
      pen.box(0, 12, 40, 16, coat, 1.9, 5);
      pen.box(-19, 6, 10, 26, coat, 1.8, 5);
      pen.box(19, 6, 10, 26, coat, 1.8, 5);
    });
  }
  const loose = smooth(clamp((at - 0.55) / 1.3));
  const spread = Math.min(40, w * 0.52);
  const spots: Spot[] = Array.from({ length: 260 }, (_, i) => {
    const t = i / 259;
    const [a, b] = [t * 46, t * 31];
    const knot: Spot = [Math.sin(a) * 15 + Math.sin(b * 1.7) * 9, Math.cos(b * 1.3) * 13 + Math.sin(a * 0.6) * 8];
    // It comes undone from one end to the other.
    const own = smooth(clamp(loose * 2.2 - t * 1.2));
    const flat: Spot = [mix(-spread, spread, t), Math.sin(t * Math.PI) * 9 + Math.sin(t * 9 + time * 1.2) * 1.4];
    return [mix(knot[0], flat[0], own), mix(knot[1], flat[1], own) - h * 0.24];
  });
  pen.limb(spots, '#d8483f', 1.9, 0.8);
};
const plant: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  const grow = smooth(clamp((at - 1) / 0.8));
  sky(cell, '#f7d9a8', '#fdf3dd');
  // A window, a plant, some sun
  pen.box(0, -4, Math.min(w * 1.3, 96), 78, '#fff', 1.8, 1);
  pen.box(0, -4, Math.min(w * 1.3, 96) - 8, 70, pen.fade(0, -40, 0, 30, '#8fd3f0', '#fbe9b8'), 1.5, 1);
  pen.round(18, 14 - grow * 26, 9, '#ffcf3d', 1.6);
  pen.line([[0, -39], [0, 31]], 2.6);
  pen.box(0, 41, w * 2.2, 7, '#e2b98a', 1.8, 0);
  pen.at(-18, 38, 1, 0, () => {
    const tall = 14 + grow * 32;
    pen.curve(`M0 -12q${Math.sin(time) * 2} ${-tall / 2} 0 ${-tall}`, undefined, 2.4);
    for (let i = 0; i < 6; i++) {
      const up = 0.2 + i * 0.16;
      const open = smooth(clamp(grow * 1.8 - i * 0.16 + 0.15));
      pen.at(0, -12 - tall * up, open, (i % 2 ? -1 : 1) * (0.9 + Math.sin(time * 1.2 + i) * 0.06), () => pen.curve('M0 0q-6 -9 0 -20q6 11 0 20Z', '#4fb878', 1.6));
    }
    pen.poly([[-11, -13], [11, -13], [8, 3], [-8, 3]], '#e0703f', 1.8);
    pen.box(0, -13, 25, 5, '#f08a55', 1.7, 1);
  });
};

const table: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#ff9ec0', '#ffe5a8');
  rays(cell, 0, -8, '#ffffff66');
  const people: [string, string][] = [['#4c8fe0', '#3a2620'], ['#8b6cf0', '#c98a3a'], ['#2fae7b', '#8a8f9c'], ['#f0c02a', '#24202c']];
  people.forEach(([coat, hair], i) => person(pen, (i - 1.5) * Math.min(24, w * 0.46), 4 + (i % 2) * 5, 1.05, coat, hair, 0));
  const clink = Math.abs(Math.sin(time * 1.6));
  for (const side of [-1, 1]) {
    pen.at(side * (6 + clink * 9), 14 - clink * 3, 1, side * (0.3 - clink * 0.25), () => {
      pen.poly([[-6, -9], [6, -9], [4.6, 9], [-4.6, 9]], '#ffc83a', 1.6);
      pen.box(0, -9, 12.6, 5, '#fff', 1.4, 2);
    });
  }
  if (clink < 0.35) pen.star(0, 0, 9, 13, 6, '#fff', 1.4);
  pen.poly([[-w - 5, h * 0.62], [w + 5, h * 0.52], [w + 5, h + 6], [-w - 5, h + 6]], '#d6804a', 2);
  if (at > 0.2) pen.at(0, -h + 15, smooth(clamp((at - 0.2) * 4)), -0.08, () => pen.word('CLINK!', 0, 0, 24, YELLOW));
};
const south: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  sky(cell, '#37b5ea', '#e5f8ff');
  pen.round(w * 0.55, -h * 0.5, 12, YELLOW, 1.8);
  pen.box(0, h * 0.62, w * 2.2, h * 0.8, '#1f8fd0', 1.6, 0);
  for (let i = 0; i < 9; i++) pen.curve(`M${-w + ((i * 23 + time * 5) % (w * 2 + 20)) - 10} ${h * 0.4 + (i % 3) * 9}q4 -4 8 0t8 0`, undefined, 1.2);
  // A pine, and the coast
  pen.curve(`M${-w - 5} ${h + 5}V${h * 0.1}q${w * 0.5} -4 ${w * 0.8} ${h * 0.3}t${w * 0.4} ${h * 0.75}Z`, '#f0c98a', 1.9);
  pen.at(-w * 0.55, h * 0.22, 1.1, Math.sin(time * 0.8) * 0.02, () => {
    pen.limb([[0, 6], [3, -14], [-2, -30]], '#9a5a34', 4);
    pen.curve('M-28 -30q-2 -14 14 -14q6 -10 20 -5q18 -3 18 11q4 9 -10 9h-34q-9 1 -8 -1Z', '#2f9a5f', 1.9);
  });
  pen.at(w * 0.42, h * 0.38 + Math.sin(time * 1.5) * 1.5, 0.9, Math.sin(time * 1.5) * 0.06, () => {
    pen.poly([[0, -32], [0, -4], [20, -4]], '#fff', 1.7);
    pen.poly([[-3, -28], [-3, -4], [-15, -4]], RED, 1.7);
    pen.curve('M-20 0h42q-5 11 -14 11h-18q-8 -2 -10 -11Z', '#fff', 1.8);
  });
};

function legs(pen: Pen, time: number) {
  const step = time * 9;
  for (const side of [Math.PI, 0]) {
    const swing = Math.sin(step + side);
    const lift = Math.max(0, Math.cos(step + side));
    const knee: Spot = [swing * 13 + 4, 16 - lift * 6];
    const foot: Spot = [swing * 25 - lift * 9, 38 - lift * 17];
    pen.limb([[0, 0], knee, foot], side ? '#e8b48c' : SKIN, 8, 1.6);
    pen.at(foot[0] + 3, foot[1] + 3, 1, -lift * 0.9 + swing * -0.25, () => {
      pen.curve('M-9 -5h8q5 5 13 5q3 0 3 5h-24Z', side ? '#c02a4a' : RED, 1.7);
      pen.box(3, 5.6, 24, 3.4, '#fff', 1.5, 1.5);
    });
  }
}
const run: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#ffe14a', '#ff9a3d');
  rush(cell, 0, 0, 46);
  pen.poly([[-w - 5, h * 0.72], [w + 5, h * 0.66], [w + 5, h + 6], [-w - 5, h + 6]], '#8f84b8', 2);
  const tall = Math.min(1, h / 76);
  pen.at(0, h * 0.78 - 45 * tall, tall, 0, () => {
    legs(pen, time);
    const step = time * 9;
    pen.limb([[0, -26], [-14, -16], [-8 + Math.sin(step) * 12, -4]], '#e07010', 7, 1.5);
    pen.curve('M-10 4q-6 -38 8 -38q14 2 10 38Z', ORANGE, 1.9);
    pen.box(0, 3, 20, 10, NAVY, 1.7, 3);
    pen.limb([[2, -26], [15, -16], [14 - Math.sin(step) * 14, -8]], ORANGE, 7, 1.5);
    pen.at(4, -47, 0.62, 0.1, () => face(pen, 'smile', time));
  });
  if (at > 0.15) for (let i = 0; i < 2; i++) pen.at((i ? 0.6 : -0.62) * w, h * (i ? 0.3 : -0.25), 0.9 + Math.sin(time * 9 + i * 3) * 0.12, i ? 0.2 : -0.25, () => pen.word('TAP', 0, 0, 20, '#fff'));
};
const burgers: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#e8302f', '#ff8a5c');
  rays(cell, 0, h * 0.4, '#ffd91a66', 14);
  const rows = [6, 5, 4, 3, 1];
  let n = 0;
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const age = clamp((at - 1.05) * 5 - n * 0.09);
      n++;
      if (!age) continue;
      const size = Math.min(1, (w * 2) / 128);
      pen.at((i - (count - 1) / 2) * 19 * size, h * 0.72 - row * 17 * size - (1 - age) * 60 + (age === 1 ? Math.abs(Math.sin(time * 3 + n)) * -1 : 0), 0.82 * size, (chance(n) - 0.5) * 0.14, () => {
        pen.curve('M-10 7h20q0 5 -4 5h-12q-4 0 -4 -5Z', '#e8a04a', 1.6);
        pen.box(0, 4, 23, 5, '#7a3a22', 1.5, 2.5);
        pen.curve('M-12 1q3 5 6 0t6 0t6 0t6 0Z', '#7ccf4a', 1.4);
        pen.curve('M-11 1q0 -11 11 -11t11 11Z', '#f0b055', 1.7);
        for (const x of [-5, 0, 5]) pen.dot(x, -5 + Math.abs(x) * 0.3, 0.6);
      });
    }
  });
};

const north: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#8ed8f2', '#fff1cf');
  // The painted houses of Stockholm, on the water
  const colors = ['#e8583a', '#f2b430', '#d98a5a', '#5fae9a', '#f0d08a', '#c24a5a'];
  const wide = Math.min(20, (w * 2) / 5.5);
  colors.forEach((color, i) => {
    const x = (i - 2.5) * wide;
    const tall = 40 + chance(i + 2) * 12;
    pen.poly([[x - wide / 2, 20], [x - wide / 2, 20 - tall], [x, 20 - tall - 13], [x + wide / 2, 20 - tall], [x + wide / 2, 20]], color, 1.8);
    for (let k = 0; k < 6; k++) pen.box(x + ((k % 2) - 0.5) * wide * 0.44, 24 - tall + Math.floor(k / 2) * 12, 4.4, 6.4, (k + i) % 4 ? '#fff' : YELLOW, 1.1, 0);
    pen.box(x, 15, 5.4, 10, NAVY, 1.2, 0);
  });
  pen.box(0, 20 + h, w * 2.4, h * 2, '#2f8fc4', 1.8, 0);
  for (let i = 0; i < 8; i++) pen.curve(`M${-w + ((i * 29 + time * 6) % (w * 2))} ${27 + (i % 3) * 8}q4 -3 8 0t8 0`, undefined, 1.1);
  pen.at(mix(-w - 30, w * 0.1, smooth(clamp((at + 0.2) / 1))), 31 + Math.sin(time * 1.7), 0.9, Math.sin(time * 1.7) * 0.04, () => {
    pen.curve('M0 0v-34q18 8 0 22', '#fff', 1.7);
    pen.curve('M-28 -5q4 14 16 14h26q12 0 17 -20q-8 2 -9 9h-41q-4 0 -9 -3Z', '#a8602c', 1.9);
    pen.at(-9, -10, 0.36, 0, () => bust(pen, 'smile', time));
  });
};
const shoes: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  sky(cell, '#ffcf3d', '#fff6d0');
  rays(cell, 0, 0, '#ffffff88');
  pen.at(0, -h * 0.1, Math.min(1, w / 50), -0.05, () => {
    pen.box(0, 0, 62, 56, '#fff', 2, 3);
    pen.box(0, -20, 62, 17, RED, 2, 3);
    pen.word('AUGUST', 0, -19.4, 12, '#fff', 0.8);
    pen.word('10', 0, 9, 38, NAVY, 0);
  });
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(time * 5 + (side > 0 ? Math.PI : 0))) * 7;
    pen.at(side * 21, h - 13 - up, 1.25, 0, () => {
      pen.curve('M-9 -5h8q5 5 13 5q3 0 3 5h-24Z', RED, 1.6);
      pen.box(3, 5.6, 24, 3.4, '#fff', 1.4, 1.5);
    });
  }
};

const night: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  sky(cell, '#2a2f86', '#7a6ad0');
  for (let i = 0; i < 26; i++) pen.round((chance(i) - 0.5) * w * 2, -h + chance(i + 50) * h * 1.2, 0.6 + (Math.sin(time * 2 + i) > 0.4 ? 0.7 : 0), '#fff', 0);
  pen.round(w * 0.55, -h * 0.55, 13, '#ffeaa0', 1.8);
  pen.round(w * 0.55 + 6, -h * 0.55 - 3, 11, '#33388e', 0);
  pen.at(0, h * 0.36, Math.min(1.1, w / 46), 0, () => {
    pen.box(-38, -6, 7, 44, '#a8602c', 1.8, 2);
    pen.box(38, 4, 6, 28, '#a8602c', 1.8, 2);
    pen.box(0, 8, 74, 14, '#fff', 1.8, 3);
    pen.box(-24, -3, 22, 12, '#fff', 1.7, 5);
    pen.at(-22, -9, 0.5, -1.35, () => face(pen, 'sleep', time));
    const breath = Math.sin(time * 1.6) * 2;
    pen.curve(`M-12 12v-14q12 ${-10 - breath} 26 ${-5}t22 6v13Z`, '#5fb4e8', 1.9);
    for (let i = 0; i < 4; i++) pen.line([[-6 + i * 10, -4 + (i > 1 ? 1 : -2)], [-6 + i * 10, 12]], 0.9);
  });
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.22 + i / 3) % 1;
    pen.at(-w * 0.4 + t * w * 0.7, -t * h * 0.85 + 6, 0.5 + t, 0.2, () => pen.word('Z', 0, 0, 20, '#fff'));
  }
};
const week: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#f0a23d', '#ffe39a');
  // Minutes to fall asleep, day by day
  const days: [string, number][] = [['S', 18], ['M', 17], ['T', 17], ['W', 19], ['T', 16], ['F', 17], ['S', 15]];
  const wide = Math.min(15, (w * 2 - 8) / 7);
  days.forEach(([day, minutes], i) => {
    const x = (i - 3) * wide;
    const grow = smooth(clamp((at - 1.05) * 3 - i * 0.12));
    const tall = (minutes - 11) * 7 * grow * Math.min(1, h / 52);
    const best = i === 3;
    pen.box(x, h - 19 - tall / 2, wide * 0.76, tall, best ? RED : '#4c6fd0', 1.7, 1);
    pen.word(day, x, h - 9, 13, best ? RED : '#fff');
    if (best && grow > 0.9) {
      pen.at(x, h - 32 - tall, 0.42, Math.sin(time * 3) * 0.08, () => face(pen, 'wow', time));
      pen.word('19 MIN', x, h - 60 - tall * 0.93, 11, '#fff');
    }
  });
};

const scale: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#7fd8c8', '#f3fbe8');
  for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) pen.box((i - 2) * w * 0.5, -h + 14 + k * 24, w * 0.46, 21, i % 2 === k % 2 ? '#a8e6d8' : '#c8f0e4', 0.7, 2);
  pen.box(0, h * 0.95, w * 2.3, h * 0.6, '#f0d8a8', 1.8, 0);
  const size = Math.min(1, w / 48, h / 60);
  pen.at(0, h * 0.52, size, 0, () => {
    // The feet, the legs, and a dial that hesitates
    pen.poly([[-40, 6], [40, 6], [46, 24], [-46, 24]], PINK, 2);
    pen.box(0, 27, 92, 9, '#e0608f', 1.9, 3);
    for (const side of [-1, 1]) {
      pen.limb([[side * 11, -52], [side * 12, 2]], SKIN, 13, 1.8);
      pen.curve(`M${side * 12 - 8} 0h15q${side * 2 + 2} 11 -2 13h-13q-5 -4 0 -13Z`, SKIN, 1.8);
    }
    pen.box(0, -53, 44, 24, NAVY, 1.9, 5);
    pen.line([[0, -50], [0, -41]], 1.4);
  });
  const come = smooth(clamp((at + 0.1) / 0.6));
  const kilos = mix(62.5, 60, come) + Math.sin(time * 6) * 0.25 * (1 - come);
  const mid = -h + 31 * size;
  pen.round(0, mid, 27 * size, '#fff', 2);
  const angle = (kg: number) => ((kg - 60) / 5) * 1.5 - Math.PI / 2;
  for (let kg = 56; kg <= 64; kg += 2) {
    const a = angle(kg);
    pen.line([[Math.cos(a) * 25 * size, mid + Math.sin(a) * 25 * size], [Math.cos(a) * 21 * size, mid + Math.sin(a) * 21 * size]], 1.4);
    pen.word(String(kg), Math.cos(a) * 15 * size, mid + Math.sin(a) * 15 * size, 7.4 * size, NAVY, 0);
  }
  const a = angle(kilos);
  pen.limb([[0, mid], [Math.cos(a) * 22 * size, mid + Math.sin(a) * 22 * size]], RED, 2.6 * size, 0.9);
  pen.dot(0, mid, 2.6 * size);
  pen.word('KG', 0, mid + 14 * size, 10 * size, RED, 0);
};
const bar: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  sky(cell, '#ff9a5c', '#ffe9b0');
  rays(cell, 0, -h * 0.3, '#ffffff66');
  const up = 0.5 - 0.5 * Math.cos(time * 3);
  const size = Math.min(1, w / 46, h / 60);
  pen.at(0, -h + 12, size, 0, () => {
    pen.limb([[-w * 1.2, 4], [w * 1.2, 4]], '#8fa0c8', 5, 1.6);
    const y = mix(48, 22, up);
    for (const side of [-1, 1]) {
      pen.limb([[side * 7, y + 40], [side * 10, y + 54], [side * 3, y + 64]], NAVY, 9, 1.7);
      pen.box(side * 3 - 1, y + 67, 13, 7, '#fff', 1.6, 3);
    }
    pen.curve(`M-15 ${y + 44}q-5 -30 15 -30t15 30q-15 5 -30 0Z`, ORANGE, 2);
    pen.box(0, y + 33, 28, 6, YELLOW, 0);
    for (const side of [-1, 1]) {
      pen.limb([[side * 12, y + 20], [side * mix(20, 29, up), mix(32, 30, up)], [side * 20, 6]], ORANGE, 8, 1.7);
      pen.round(side * 20, 4, 5.4, SKIN, 1.7);
    }
    pen.at(0, y, 0.8, Math.sin(time * 3) * 0.04, () => face(pen, up > 0.5 ? 'wow' : 'proud', time));
  });
  const count = 1 + (Math.floor((time * 3) / TAU) % 60);
  pen.at(w * 0.58, h * 0.55, 1 + up * 0.12, 0.12, () => {
    pen.star(0, 0, 11, 24, 17, YELLOW, 1.7);
    pen.word(String(count), 0, 1, 21, RED, 1.6);
  });
};

const online: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#5b2fb0', '#e84fa0');
  for (let i = 0; i < 13; i++) {
    const t = (chance(i) + time * 0.12 + at * 0.2) % 1;
    const a = i * 2.4;
    pen.at(Math.cos(a) * t * w * 1.3, -4 + Math.sin(a) * t * h * 1.3, 0.25 + t * 0.95, (chance(i + 4) - 0.5) * 0.5, () => {
      pen.box(0, 0, 32, 22, ['#fff', '#8ff0e0', YELLOW][i % 3], 1.8, 2);
      pen.box(0, -8, 32, 6, ['#4c8fe0', RED, '#2fae7b'][i % 3], 1.5, 2);
      for (let k = 0; k < 2; k++) pen.line([[-11, 1 + k * 5], [8 - k * 6, 1 + k * 5]], 1.6);
    });
  }
  pen.at(0, h * 0.42, 0.95, 0, () => {
    pen.poly([[-31, -27], [31, -27], [31, 13], [-31, 13]], '#c9d3e6', 2);
    pen.box(0, -7, 55, 33, '#1f2a5c', 1.6, 1);
    pen.word('168', 0, -9, 21, '#8fffd0', 0);
    pen.word('DAYS', 0, 4, 8, '#fff', 0);
    pen.poly([[-31, 13], [31, 13], [41, 24], [-41, 24]], '#e6ecf6', 2);
  });
};
const quiet: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  sky(cell, '#9fe3d0', '#f4fbe6');
  pen.round(w * 0.5, -h * 0.5, 14, YELLOW, 1.8);
  pen.box(0, h * 0.95, w * 2.3, h * 0.8, '#f0c48a', 1.9, 0);
  // A closed computer and something cold
  pen.at(-14, h * 0.42, 1, -0.03, () => {
    pen.box(0, 3, 58, 5, '#b9c4d8', 1.8, 2);
    pen.box(0, -2, 58, 5, '#dfe6f2', 1.8, 2);
  });
  pen.at(32, h * 0.42 - 11, 0.95, 0, () => {
    pen.line([[2, -14], [10, -31]], 2.4);
    pen.poly([[-9, -17], [9, -17], [7, 16], [-7, 16]], '#fff', 1.8);
    pen.poly([[-8, -9], [8.4, -9], [7, 15], [-6.8, 15]], '#ffe25c', 1.3);
    pen.box(-2, -3 + Math.sin(time) * 1, 6, 6, '#fff', 1.1, 1);
    pen.box(3, 5 - Math.sin(time) * 1, 5.4, 5.4, '#fff', 1.1, 1);
    pen.round(9, -17, 6, '#ffb52e', 1.6);
  });
  pen.at(-w * 0.35, -h * 0.35, 1, -0.06, () => pen.word('AAAH...', 0, 0, 19, '#fff'));
};

const shelf: Draw = (cell) => {
  const { pen, w, h, time, at } = cell;
  sky(cell, '#6f7fb8', '#c4cdea');
  pen.at(0, 14, 1.05, 0, () => {
    pen.poly([[-32, 0], [4, 12], [34, -4], [-2, -14]], '#3a8f7a', 2);
    pen.poly([[-32, 0], [-32, 10], [4, 22], [4, 12]], '#fff6dd', 1.8);
    pen.poly([[4, 12], [4, 22], [34, 6], [34, -4]], '#f2e4c0', 1.8);
    for (let i = 1; i < 4; i++) pen.line([[-32, i * 2.5], [4, 12 + i * 2.5], [34, -4 + i * 2.5]], 0.6);
  });
  // A spider had the time to settle.
  for (let i = 0; i < 6; i++) pen.line([[-w, -h], [-w + Math.cos(i * 0.31) * 58, -h + Math.sin(i * 0.31) * 58]], 0.9);
  for (let ring = 1; ring < 5; ring++) pen.line(Array.from({ length: 6 }, (_, i): Spot => [-w + Math.cos(i * 0.31) * ring * 13, -h + Math.sin(i * 0.31) * ring * 13]), 0.8);
  const drop = -h + 26 + Math.sin(time * 1.1) * 6 + clamp(at) * 12;
  pen.line([[w * 0.42, -h], [w * 0.42, drop]], 0.9);
  pen.at(w * 0.42, drop + 4, 1, 0, () => {
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) pen.line([[0, 0], [side * (6 + i), -5 + i * 3], [side * (8 + i * 0.6), 1 + i * 3]], 1.1);
    pen.dot(0, 0, 4.4);
    pen.round(-1.5, 1, 1.1, '#fff', 0);
    pen.round(1.5, 1, 1.1, '#fff', 0);
  });
  pen.word('0', -4, -13, 36, YELLOW);
};
const swing: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  const wild = Math.floor(time * 2.4) % 4;
  sky(cell, ...([['#ff3f8f', '#ffd23f'], ['#23c4e8', '#7a3fe0'], ['#8a3ff0', '#ff6a3d'], ['#14c79a', '#ffe14a']] as [string, string][])[wild]);
  // The city hangs from the top, as in the film.
  for (let i = 0; i < 9; i++) {
    const wide = (w * 2.2) / 9;
    const x = -w * 1.1 + (i + 0.5) * wide;
    const tall = 14 + chance(i + 3) * 30;
    pen.box(x, -h + tall / 2 - 4, wide, tall + 8, ['#3a2a80', '#5a34a8', '#2a4aa0'][i % 3], 1.7, 0);
    for (let k = 0; k < 6; k++) if (chance(i * 7 + k) > 0.4) pen.box(x + ((k % 2) - 0.5) * wide * 0.4, -h + 4 + Math.floor(k / 2) * 9, 3, 4, YELLOW, 0.7, 0);
  }
  rush(cell, 0, 8, 40);
  const sway = Math.sin(time * 1.5);
  pen.at(sway * 9, 10, Math.min(1.05, w / 42), 0.5 + sway * 0.25, () => {
    pen.line([[-22, -20], [-40, -120]], 1.8);
    pen.limb([[6, 14], [22, 10], [26, 28]], '#6a3fe0', 8, 1.6);
    pen.limb([[-4, 15], [2, 30], [-14, 40]], '#6a3fe0', 8, 1.6);
    pen.limb([[8, -4], [22, -12], [32, -4]], '#6a3fe0', 7, 1.6);
    pen.curve('M-10 16q-5 -28 8 -28t13 26q-9 6 -21 2Z', '#6a3fe0', 1.9);
    pen.star(1, 2, 5, 6.5, 2.6, YELLOW, 1);
    pen.limb([[-7, -4], [-19, -8], [-22, -20]], '#6a3fe0', 7, 1.6);
    pen.round(1, -22, 11.5, '#6a3fe0', 1.8, 1.12);
    for (const side of [-1, 1]) pen.curve(`M${1 + side * 1.6} -20q${side * 3} -9 ${side * 9} -6q0 9 ${-side * 9} 6Z`, '#fff', 1.2);
  });
  pen.at(w * 0.5, h * 0.66, 1, -0.12, () => pen.word('THWIP!', 0, 0, 19, '#fff'));
};

const song: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  sky(cell, '#20407a', '#6aa0c8');
  for (let i = 0; i < 34; i++) {
    const x = (chance(i) - 0.5) * w * 2.2;
    const y = -h + ((chance(i + 9) * h * 2 + time * 34) % (h * 2));
    pen.line([[x, y], [x - 2, y + 7]], 0.9);
  }
  pen.poly([[-14, -h - 5], [14, -h - 5], [w * 0.95, h + 5], [-w * 0.95, h + 5]], '#ffe9a066', 0);
  pen.box(0, h * 1.02, w * 2.3, h * 0.42, '#c98a4a', 1.8, 0);
  pen.at(0, h * 0.24, Math.min(1.15, h / 52), 0.32, () => {
    pen.box(0, -41, 7, 52, '#7a4526', 1.8, 1);
    pen.box(0, -70, 11, 13, '#5a3018', 1.8, 2);
    pen.curve('M-13 -16q-9 9 -3 17q-9 7 -7 19q3 13 23 13t23 -13q2 -12 -7 -19q6 -8 -3 -17q-6 -6 -13 -1q-7 -5 -13 1Z', '#e8983a', 2);
    pen.dot(0, 0, 7);
    pen.box(0, 18, 17, 4, '#5a3018', 1.3, 1);
    for (let i = 0; i < 5; i++) {
      const x = -2.6 + i * 1.3;
      const shake = Math.sin(time * 40 + i * 2) * 0.8 * Math.abs(Math.sin(time * 1.3 + i));
      pen.curve(`M${x} -66Q${x + shake} -20 ${x} 18`, undefined, 0.45);
    }
  });
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.17 + i / 4) % 1;
    pen.at((i % 2 ? 1 : -1) * (14 + t * w * 0.6), 8 - t * h * 0.95, 0.7 + t * 0.5, Math.sin(time + i) * 0.2, () => {
      pen.line([[3, 6], [3, -10], [11, -7]], 1.9);
      pen.dot(0, 7, 3.6, 0.8);
    });
  }
};

const crate: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#23a8d8', '#c8f2f8');
  const burst = smooth(clamp((at + 0.05) / 0.5));
  rays(cell, 0, 0, '#ffffff77');
  pen.star(0, -2, 15, 58 * burst, 40 * burst, YELLOW, 2);
  // A very big box for one pair of shoes
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 3.4;
    pen.at(Math.cos(a) * burst * (34 + chance(i) * 22), 10 + Math.sin(a) * burst * (32 + chance(i) * 22), 1, a + burst * 2, () => pen.box(0, 0, 26, 6, '#d69a55', 1.6, 0.6));
  }
  pen.at(0, h * 0.62, 1.1, 0, () => {
    pen.box(0, 0, 68, 27, '#d69a55', 2, 0.6);
    for (const y of [-9, 0, 9]) pen.line([[-34, y - 4.5], [34, y - 4.5]], 1.3);
    pen.box(-29, 0, 7, 27, '#b87838', 1.8, 0.6);
    pen.box(29, 0, 7, 27, '#b87838', 1.8, 0.6);
    for (const x of [-29, 29]) for (const y of [-9, 9]) pen.dot(x, y, 1);
  });
  pen.at(0, mix(h * 0.5, 0, burst) + Math.sin(time * 2) * 2, 0.4 + burst * 0.85, -0.12, () => {
    pen.curve('M-21 14q-3 -17 0 -33l15 -1q0 12 6 17q7 5 16 7q8 2 8 10Z', '#fff', 2);
    pen.box(1, 16, 45, 6, '#fff', 1.8, 2);
    for (let i = 0; i < 6; i++) pen.black(new Path2D(`M${-19 + i * 7} 19l3 -6h3l-3 6Z`));
    for (let i = 0; i < 4; i++) pen.line([[-11 + i * 3, -14 + i * 4], [-3 + i * 3.4, -15 + i * 4]], 1.4);
    pen.curve('M-16 4q4 -5 5 0t5 -2t6 2', undefined, 1.5);
  });
  if (at > 0.25) pen.at(-w * 0.45, -h + 17, smooth(clamp((at - 0.25) * 5)), -0.14, () => pen.word('CRACK!', 0, 0, 23, RED));
};
const bricks: Draw = (cell) => {
  const { pen, w, h, at } = cell;
  sky(cell, '#ffd91a', '#fff3b0');
  const size = Math.min(1, w / 48, h / 52);
  let n = 0;
  const lay = (x: number, y: number, wide: number, color: string) => {
    const age = clamp((at - 1.05) * 7 - n * 0.13);
    n++;
    if (!age) return;
    pen.at(x * size, h - 12 - (y + (1 - smooth(age)) * 60) * size, size, 0, () => {
      for (let i = 0; i < Math.round(wide / 6); i++) pen.box(-wide / 2 + 3 + i * 6, -4.6, 3.4, 2.6, color, 1, 0.5);
      pen.box(0, 0, wide, 7, color, 1.5, 0.6);
    });
  };
  // The tower
  const steel = '#8a7fa0';
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) lay(-24 + side * (15 - i * 2.6), i * 7, 9, steel);
  lay(-24, 28, 30, steel);
  for (let i = 0; i < 3; i++) lay(-24, 35 + i * 7, 18, steel);
  lay(-24, 56, 18, steel);
  for (let i = 0; i < 4; i++) lay(-24, 63 + i * 7, 6, steel);
  // The house
  for (let i = 0; i < 4; i++) {
    lay(14, i * 7, 12, '#fff');
    lay(38, i * 7, 12, '#fff');
    if (i > 2) lay(26, i * 7, 12, '#fff');
  }
  for (let i = 0; i < 4; i++) lay(26, 28 + i * 7, 42 - i * 10, RED);
};

/** 1 plate for 200 euros */
const EATEN: [string, number, string][] = [['OUT', 5162, RED], ['HOME', 2065, '#4c8fe0'], ['BARS', 1554, '#8b6cf0']];
const plates: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#ff7a5c', '#ffd98a');
  rays(cell, 0, h * 0.6, '#ffffff55');
  pen.poly([[-w - 5, h * 0.72], [w + 5, h * 0.72], [w + 5, h + 6], [-w - 5, h + 6]], '#c2703c', 2);
  const room = (w * 2) / 4.9;
  const thick = Math.min(3, (h * 1.72 - 34) / 27);
  EATEN.forEach(([name, value, color], i) => {
    const x = (i - 1.5) * room;
    const count = Math.round((value / 200) * smooth(clamp((at + 0.25 - i * 0.12) / 0.5)));
    for (let k = 0; k < count; k++) {
      const sway = Math.sin(time * 1.7 + i) * k * k * 0.006;
      const y = h * 0.72 - 2 - k * thick;
      pen.curve(`M${x - room * 0.44 + sway} ${y - thick * 0.7}h${room * 0.84}q${-room * 0.12} ${thick * 1.3} ${-room * 0.3} ${thick * 1.3}h${-room * 0.24}q${-room * 0.18} 0 ${-room * 0.3} ${-thick * 1.3}Z`, k % 2 ? '#fff' : color, 1);
    }
    pen.word(name, x, h * 0.86, 9.4, '#fff');
  });
  // Nothing on the hanger
  pen.at(1.5 * room, h * 0.3, Math.min(1, room / 26), Math.sin(time * 2) * 0.12, () => {
    pen.curve('M0 -16q6 0 6 -5t-6 -5t-6 4', undefined, 1.9);
    pen.poly([[0, -15], [15, -3], [-15, -3]], undefined, 2.2);
  });
  pen.word('CLOTHES', 1.5 * room, h * 0.3 - 38, 7.6, '#fff');
  pen.word('0', 1.5 * room, h * 0.52, 22, YELLOW);
};
const OWNED: [string, number, string][] = [['CRYPTO', 145455, '#ffb02e'], ['STOCKS', 107742, '#2fae7b'], ['ART', 59525, '#8b6cf0'], ['STARTUPS', 20569, PINK]];
const tower: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#4cc4f0', '#e8fbff');
  rays(cell, w * 0.2, -h * 0.4, '#ffffff66');
  const base = h - 15;
  const unit = (h * 2 - 50) / 333291;
  const wide = Math.min(38, w * 0.72);
  // The year before, in gray
  pen.box(-w * 0.55, base - (197775 * unit) / 2, wide * 0.8, 197775 * unit, '#b8c4d8', 1.9, 1);
  pen.word('197,775', -w * 0.55, base - 197775 * unit - 8, Math.min(11, w * 0.24), '#fff');
  pen.word('2022', -w * 0.55, h - 7, 11, '#fff');
  let y = base;
  OWNED.forEach(([name, value, color], i) => {
    const grow = smooth(clamp((at - 1.02 - i * 0.1) / 0.3));
    const tall = value * unit * grow;
    if (tall < 0.6) return;
    pen.box(w * 0.36, y - tall / 2, wide * 1.15, tall, color, 1.9, 1);
    const size = Math.min(10, tall * 0.8, wide * 0.27);
    if (size > 3) pen.word(name, w * 0.36, y - tall / 2, size, '#fff', size * 0.12);
    y -= tall;
  });
  pen.word('2023', w * 0.36, h - 7, 11, RED);
  if (at > 1.2) pen.at(w * 0.36, y - 11, 0.42, Math.sin(time * 4) * 0.12, () => face(pen, 'wow', time));
};

const door: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#8b6cf0', '#ffd0e8');
  pen.box(0, h, w * 2.3, h * 0.44, '#e8b878', 1.8, 0);
  const size = Math.min(1, w / 46, h / 58);
  const out = smooth(clamp((at + 0.1) / 0.7));
  pen.at(-10 * size, h * 0.78, size, 0, () => {
    pen.box(-4, -36, 48, 72, '#fff6c8', 2.2, 1);
    for (let i = 0; i < 6; i++) pen.poly([[-4, -36], [Math.cos(i * 1.05 + time * 0.3) * 60 - 4, Math.sin(i * 1.05 + time * 0.3) * 60 - 36], [Math.cos(i * 1.05 + 0.3 + time * 0.3) * 60 - 4, Math.sin(i * 1.05 + 0.3 + time * 0.3) * 60 - 36]].map(([x, y]) => [clamp(x, -28, 20), clamp(y, -72, 0)] as Spot), '#ffe98a', 0);
    pen.poly([[-28, -72], [-52, -64], [-52, 8], [-28, 0]], '#e8583a', 2);
    pen.dot(-33, -31, 2);
    pen.box(-4, -85, 38, 15, '#2fae7b', 1.9, 2);
    pen.word('EXIT', -4, -84.4, 12, '#fff', 0.8);
  });
  // Out, with three bags for one
  const step = time * 8;
  pen.at(mix(-10, w * 0.42, out), h * 0.74 - Math.abs(Math.sin(step)) * 3, size * 0.8, 0, () => {
    for (const side of [0, Math.PI]) pen.limb([[0, -26], [Math.sin(step + side) * 9 + 3, -13], [Math.sin(step + side) * 16, 0]], NAVY, 8, 1.6);
    pen.curve('M-13 -22q-4 -30 13 -30t13 30q-13 5 -26 0Z', ORANGE, 1.9);
    for (let i = 0; i < 3; i++) {
      const [x, y] = [[-20, -20], [20, -18], [0, -86]][i];
      if (i && out < 0.3 + i * 0.2) continue;
      pen.at(x, y + Math.sin(step + i) * 1.5, 1, 0, () => {
        pen.curve('M-5 -9q-14 12 -10 20q10 6 20 0q4 -8 -10 -20Z', YELLOW, 1.8);
        pen.poly([[-6, -9], [6, -9], [9, -15], [-9, -15]], YELLOW, 1.6);
        pen.word('5K', 0, 4, 10, NAVY, 0);
      });
    }
    pen.limb([[-11, -44], [-18, -36], [-20, -28]], ORANGE, 7, 1.6);
    pen.limb([[11, -44], [18, -36], [20, -28]], ORANGE, 7, 1.6);
    pen.at(0, -62, 0.66, 0.06, () => face(pen, 'proud', time));
  });
};
const keys: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#ffd23f', '#fff6cf');
  rays(cell, 0, 0, '#ffffff99');
  const size = Math.min(1, w / 46, h / 58);
  pen.at(0, h * 0.86, size, 0, () => {
    pen.box(0, -30, 74, 60, '#ffcf9a', 2, 0);
    pen.poly([[-43, -60], [43, -60], [32, -80], [-32, -80]], RED, 2);
    for (let i = 0; i < 6; i++) {
      const [x, y] = [(i % 3 - 1) * 23, -46 + Math.floor(i / 3) * 27];
      pen.box(x, y, 13, 17, i === 1 ? '#fff' : '#7fd0f5', 1.6, 0.5);
      if (i !== 1) pen.line([[x, y - 8], [x, y + 8]], 1);
      for (const side of [-1, 1]) pen.box(x + side * 9.4, y, 5.4, 18, '#2fae7b', 1.3, 0.5);
    }
    const stamp = smooth(clamp((at - 1.15) / 0.18));
    if (stamp > 0) pen.at(0, -46, 2.4 - stamp * 1.3, -0.16, () => {
      pen.box(0, 0, 44, 17, RED, 1.9, 2);
      pen.word('SOLD!', 0, 0.8, 15, '#fff', 0.8);
    });
  });
  pen.at(w * 0.6, -h * 0.5, size, 0.5 + Math.sin(time * 3) * 0.3, () => {
    pen.round(0, 0, 10, '#fff', 2);
    pen.round(0, 0, 4.4, YELLOW, 1.6);
    pen.box(0, 23, 5, 28, '#fff', 1.8, 1);
    pen.box(5, 31, 7, 4, '#fff', 1.6, 0.5);
    pen.box(5, 24, 6, 4, '#fff', 1.6, 0.5);
  });
};

const team: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#59c1f0', '#ecfaff');
  const coats = ['#8b6cf0', '#2fae7b', '#f0c02a', '#ff6a8f', '#4c8fe0', '#ff8a3d'];
  const hairs = ['#3a2620', '#c98a3a', '#24202c', '#8a4a2a', '#d8b86a'];
  pen.box(0, h, w * 2.3, h * 0.7, '#fff', 1.8, 0);
  // Twelve who write, four who build, and the ball they push
  for (let i = 0; i < 12; i++) {
    const come = smooth(clamp((at + 0.1) * 2.6 - i * 0.1));
    person(pen, (i - 5.5) * (w / 6.3), h * 0.18 + (i % 2) * 5 + (1 - come) * 90 + Math.sin(time * 5 + i) * 0.8, 0.72, coats[i % 6], hairs[i % 5], i % 3 ? 0 : 0.8);
  }
  const roll = time * 0.5;
  pen.at(w * 0.52, h * 0.5, Math.min(1, w / 52), 0, () => {
    pen.round(0, 0, 23, '#fff', 2);
    for (let i = 0; i < 5; i++) {
      const a = roll + i * 1.26;
      pen.curve(`M${Math.cos(a) * 14 - 4} ${Math.sin(a) * 14}q4 -4 8 0`, undefined, 1.3);
    }
  });
  for (let i = 0; i < 4; i++) {
    const come = smooth(clamp((at - 0.25) * 3 - i * 0.2));
    person(pen, w * 0.52 - (35 + i * 17) * Math.min(1, w / 52), h * 0.5 - 4 + (1 - come) * 90, 0.98 * Math.min(1, w / 45), coats[(i * 2 + 1) % 6], hairs[(i + 2) % 5], 0);
  }
};
const pages: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  sky(cell, '#ff7a4a', '#ffd98a');
  rays(cell, 0, h, '#ffffff44');
  const tower = (x: number, count: number, color: string, label: string, from: number) => {
    const size = Math.min(1, h / 50);
    const seen = Math.floor(count * smooth(clamp((at - from) * 1.6)));
    for (let i = 0; i < seen; i++) pen.box(x + (chance(i + x) - 0.5) * 3, h - 20 - i * 4 * size, Math.min(32, w * 0.62), 4 * size, i % 2 ? '#fff' : color, 1.2, 0.5);
    pen.word(label, x, h - 8, 10, '#fff');
    return h - 20 - seen * 4 * size;
  };
  const top = tower(-w * 0.42, 15, YELLOW, 'SNOWBALL', 1.0);
  const other = tower(w * 0.42, 10, '#8b6cf0', 'HARRY POTTER', 1.0);
  pen.at(-w * 0.42, top - 6, 0.34, 0, () => bust(pen, 'proud', time));
  pen.at(w * 0.42, other - 1, 0.9, 0.05, () => {
    pen.curve('M-13 2q8 -3 10 -22q3 -6 8 -4q-4 3 -3 8q2 13 11 18q-13 5 -26 0Z', NAVY, 1.7);
    pen.star(1, -6, 5, 3.4, 1.4, YELLOW, 0.8);
  });
};

const show: Draw = (cell) => {
  const { pen, w, h, time } = cell;
  sky(cell, '#ff5a7a', '#ffc24a');
  rays(cell, 0, 0, '#ffffff44');
  pen.at(0, 2, Math.min(1.1, w / 48, h / 50), 0, () => {
    pen.line([[-4, -34], [-20, -54]], 2);
    pen.line([[4, -34], [18, -52]], 2);
    pen.round(-20, -54, 2.6, RED, 1.4);
    pen.round(18, -52, 2.6, RED, 1.4);
    for (const x of [-26, 26]) pen.line([[x, 34], [x * 1.15, 46]], 3.4);
    pen.box(0, 0, 90, 68, '#a8602c', 2.1, 8);
    pen.box(-9, 0, 62, 54, '#23233a', 1.8, 9);
    pen.box(-9, 0, 56, 48, pen.fade(0, -24, 0, 24, '#3fc4e8', '#bff0f8'), 1.5, 8);
    pen.color.save();
    pen.ink.save();
    pen.both((sheet) => {
      sheet.beginPath();
      sheet.roundRect(-37, -24, 56, 48, 8);
      sheet.clip();
    });
    pen.at(-9, 5, 0.62, 0, () => bust(pen, Math.sin(time * 6) > 0 ? 'proud' : 'smile', time));
    pen.box(-9, 19, 56, 9, RED, 1.4, 0);
    pen.word('EVERY OTHER THURSDAY', -9, 19.4, 6.4, '#fff', 0);
    pen.color.restore();
    pen.ink.restore();
    for (let i = 0; i < 2; i++) {
      pen.round(33, -18 + i * 16, 5.6, YELLOW, 1.7);
      pen.line([[33, -18 + i * 16], [33 + Math.cos(time * (i + 0.4)) * 5, -18 + i * 16 + Math.sin(time * (i + 0.4)) * 5]], 1.6);
    }
    for (let i = 0; i < 4; i++) pen.line([[28, 13 + i * 4], [38, 13 + i * 4]], 1.5);
  });
};

const dawn: Draw = (cell) => {
  const { pen, w, h, at, time } = cell;
  const up = smooth(clamp((at + 0.4) / 1.1));
  sky(cell, '#ff9ec0', '#fff0b8');
  pen.round(0, mix(h * 0.7, -4, up), 25, '#ffd23f', 2);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + time * 0.08;
    const y = mix(h * 0.7, -4, up);
    pen.line([[Math.cos(a) * 31, y + Math.sin(a) * 31], [Math.cos(a) * (37 + (i % 2) * 6), y + Math.sin(a) * (37 + (i % 2) * 6)]], 2);
  }
  pen.curve(`M${-w - 5} ${h * 0.5}q${w * 0.5} -22 ${w} -4t${w + 10} -6V${h + 9}H${-w - 5}Z`, '#8fd07a', 2);
  pen.curve(`M-3 ${h * 0.42}q16 ${h * 0.14} -4 ${h * 0.26}t-14 ${h * 0.5}h58q-8 ${-h * 0.3} -12 ${-h * 0.42}t-24 ${-h * 0.34}Z`, '#fff3d6', 1.6);
  // Walking, not running
  pen.at(2, h * 0.62, 0.62, 0, () => {
    const step = Math.sin(time * 3.4);
    for (const side of [-1, 1]) pen.limb([[side * 5, 22], [side * 5, 36 - Math.max(0, step * side) * 5], [side * 5, 47 - Math.max(0, step * side) * 8]], NAVY, 8, 1.8);
    for (const side of [-1, 1]) pen.limb([[side * 13, -4], [side * 19, 9], [side * 17, 20 + step * side * 4]], ORANGE, 8, 1.8);
    pen.curve('M-16 26q-5 -38 16 -38t16 38Z', ORANGE, 2);
    pen.box(0, 6, 22, 26, '#4c6fd0', 1.9, 5);
    pen.box(0, 12, 15, 9, '#6f90e8', 1.5, 2);
    pen.box(0, -11, 11, 8, SKIN, 1.8, 3);
    curls(
      pen,
      [[-9, -14], [-13, -19], [-13.4, -25], [-10, -31], [-4, -35], [3, -35.6], [9, -32], [13, -26.5], [13, -20], [9.4, -14], [4, -11.6], [-3, -11.4]],
      ['M-9 -17q-2 -3.6 .8 -5.8t0 -5.4', 'M-4 -14q-2.6 -4 .8 -6.4t-.4 -6.4', 'M2 -14q3 -4 0 -6.6t1.4 -7.4', 'M7.6 -16.6q3 -3.4 .4 -6t.8 -5'],
      1.8,
    );
  });
};

export const pagesOfTheYear: Page[] = [
  { scene: 'cover', sky: [SKY, YELLOW], mood: 'smile', first: cover, sounds: ['YOLO!', 'NO. 9!', 'POW!'] },
  { scene: 'time', sky: ['#ffd98a', '#fff3cf'], mood: 'wow', first: past, second: present, when: 0.55, sounds: ['TICK', 'TOCK'] },
  { scene: 'therapy', sky: ['#cfe8e4', '#fbf3e2'], mood: 'calm', first: thread, second: plant, when: 1.15, sounds: ['...', 'OH.', 'HMM.', 'OK.'] },
  { scene: 'people', sky: [PINK, '#ffe3d0'], mood: 'smile', first: table, second: south, when: 1.05, sounds: ['CLINK!', 'HA HA!', 'HEY!'] },
  { scene: 'run', sky: ['#ffc23d', '#fff0b0'], mood: 'proud', first: run, second: burgers, when: 1.0, sounds: ['TAP!', 'VROOM!', 'YUM!'] },
  { scene: 'walk', sky: [SKY, '#eefaff'], mood: 'smile', first: north, second: shoes, when: 1.05, sounds: ['STEP!', 'HEJ!', 'SPLASH!'] },
  { scene: 'sleep', sky: ['#5a5fc0', '#a99cf0'], mood: 'tired', first: night, second: week, when: 1.0, sounds: ['ZZZ', 'SHHH', 'YAWN'] },
  { scene: 'body', sky: ['#8fe0b8', '#f0fbe6'], mood: 'calm', first: scale, second: bar, when: 1.0, sounds: ['HOP!', 'PFFF', 'ONE MORE!'] },
  { scene: 'online', sky: ['#e86ab0', '#ffd0e4'], mood: 'tired', first: online, second: quiet, when: 1.05, sounds: ['CLICK!', 'PING!', 'BZZZ'] },
  { scene: 'movies', sky: ['#8f9fd8', '#e0e6fa'], mood: 'wow', first: shelf, second: swing, when: 1.0, sounds: ['THWIP!', 'WHAM!', 'ZAP!'] },
  { scene: 'song', sky: ['#4a7ab0', '#b8d8ea'], mood: 'calm', first: song, sounds: ['STRUM', 'DING', 'HMMM'] },
  { scene: 'crate', sky: [MINT, '#e6faee'], mood: 'wow', first: crate, second: bricks, when: 1.0, sounds: ['CRACK!', 'CLICK!', 'SNAP!'] },
  { scene: 'budget', sky: ['#ffb347', '#fff0c4'], mood: 'smile', first: plates, second: tower, when: 1.0, sounds: ['YUM!', 'CLING!', 'KA-CHING!'] },
  { scene: 'exit', sky: ['#7fd0f5', '#f2fbff'], mood: 'proud', first: door, second: keys, when: 1.0, sounds: ['BYE!', 'CLACK!', 'SOLD!'] },
  { scene: 'team', sky: [SKY, '#fff'], mood: 'proud', first: team, second: pages, when: 1.0, sounds: ['HELLO!', 'ROLL!', 'FLAP!'] },
  { scene: 'show', sky: ['#ffb04a', '#ffe6b0'], mood: 'proud', first: show, sounds: ['ON AIR!', 'ACTION!'] },
  { scene: 'end', sky: ['#ffc4d4', '#fff3d6'], mood: 'calm', first: dawn, sounds: ['HAPPY 2024!', 'YOLO!'] },
];
