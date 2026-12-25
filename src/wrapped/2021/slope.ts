/** The slope of 2021, and all that stands beside it. */
import { Mesh, type Point } from './mesh';

/** Meters of slope for one screen of scroll */
export const PACE = 16;
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Ramps to jump from: where they start */
export interface Track {
  /** Where each scene starts, in meters */
  starts: Record<string, number>;
  length: number;
  jumps: number[];
}
export const RAMP = 5;
export const FLIGHT = 13;

export function height(track: Track, x: number, z: number) {
  const side = Math.max(0, Math.abs(x) - 5.5);
  let y = Math.sin(z * 0.045) * 0.9 + Math.sin(z * 0.11 + 1) * 0.3 + side * 0.2 + side * side * 0.012;
  if (side < 0.1) {
    for (const start of track.jumps) {
      const t = (z - start) / RAMP;
      if (t > 0 && t <= 1 && Math.abs(x) < 2.6) y += t * t * 1.5;
    }
  }
  return y;
}
/** The line of the snowflakes, that the rider follows without a hand to guide them */
export const line = (z: number) => Math.sin(z * 0.075) * 2.3 + Math.sin(z * 0.031) * 1.1;

function tree(mesh: Mesh, x: number, y: number, z: number, size: number, dark: boolean) {
  mesh.at(x, y, z, size, hash(x + z) * 6);
  mesh.lathe(0, -0.3, 0, [[0.2, 0], [0.16, 0.9]], '#6b4329', 4);
  const leaf = dark ? '#1f6a5c' : '#2b8a63';
  for (let k = 0; k < 3; k++) mesh.lathe(0, 0.5 + k * 0.85, 0, [[1.15 - k * 0.27, 0], [0.5 - k * 0.13, 0.72, leaf], [0, 1.25, '#f2f8ff']], leaf, 6);
}

function ground(track: Track) {
  const mesh = new Mesh(24000);
  const across = [-46, -30, -19, -12, -8, -5.5, -2.7, -2.5, 0, 2.5, 2.7, 5.5, 8, 12, 19, 30, 46];
  const STEP = 1.25;
  for (let z = -16; z < track.length + 90; z += STEP) {
    for (let i = 0; i < across.length - 1; i++) {
      const [x0, x1] = [across[i], across[i + 1]];
      const spot = (x: number, w: number): Point => [x, height(track, x, w) + (Math.abs(x) > 6 ? (hash(x * 3 + Math.round(w)) - 0.5) * 0.5 : 0), w];
      const track0 = Math.abs(x0 + x1) < 11;
      const ramp = track.jumps.some((start) => z >= start - 0.1 && z < start + RAMP) && Math.abs(x0 + x1) < 5;
      const color = ramp ? (Math.floor(z / STEP) % 2 ? '#ff5a3c' : '#ffd23f') : track0 ? (Math.floor(z / 5) % 2 ? '#e9f1ff' : '#dfeafc') : '#f7faff';
      mesh.quad(spot(x0, z), spot(x0, z + STEP), spot(x1, z + STEP), spot(x1, z), color);
    }
  }
  return mesh;
}

/** A sign on two posts */
function sign(mesh: Mesh, track: Track, x: number, z: number, words: string[], color: string, size = 1) {
  mesh.at(x, height(track, x, z), z, size, x > 0 ? 0.25 : -0.25);
  const wide = Math.max(...words.map((word) => word.length)) * 0.4 + 0.5;
  for (const side of [-1, 1]) mesh.box(side * (wide / 2 - 0.25), 0, 0.12, 0.18, 1.9 + words.length * 0.75, 0.18, '#7b4d2c');
  mesh.box(0, 1.5, 0, wide, words.length * 0.75 + 0.3, 0.16, color);
  mesh.glow = 1;
  words.forEach((word, i) => mesh.text(word, 0, 1.72 + (words.length - 1 - i) * 0.75, -0.1, 0.1, '#ffffff', 0));
  mesh.glow = 0;
}

function arch(mesh: Mesh, track: Track, z: number, text: string, color: string) {
  const y = height(track, 0, z);
  mesh.at(0, y, z);
  for (const side of [-1, 1]) {
    mesh.box(side * 5.4, -1, 0, 0.9, 7.4, 0.9, color);
    mesh.box(side * 5.4, 6.4, 0, 1.2, 0.5, 1.2, '#ffffff');
  }
  mesh.box(0, 4.7, 0, 11.6, 1.9, 0.7, color);
  mesh.glow = 1;
  mesh.text(text, 0, 5.05, -0.42, Math.min(0.24, 9.6 / (text.length * 4)), '#ffffff', 0);
  mesh.glow = 0;
}

const COLORS = ['#e8443a', '#2f7de0', '#ffc22e', '#2fae6b', '#9a55d6', '#ff7ab0'];
function book(mesh: Mesh, w: number, h: number, d: number, color: string) {
  mesh.box(0, 0, 0, w, h, d, color);
  mesh.box(0.06 * w, h * 0.03, -d * 0.02, w * 0.92, h * 0.94, d * 0.8, '#fff6dd');
  mesh.box(-w * 0.49, 0, 0, w * 0.06, h * 1.01, d * 1.03, color);
}

function props(track: Track) {
  const mesh = new Mesh(16000);
  const { starts } = track;
  const spot = (scene: string, stop: number, ahead = 11) => starts[scene] + stop * PACE + ahead;

  // The forest, away from the places where something is shown
  const busy = (z: number) => (z > starts.travel - 6 && z < starts.night + 10) || (z > starts.podcasts && z < starts.podcasts + 46) || (z > starts.money && z < starts.house - 4);
  for (let z = -8, i = 0; z < track.length + 80; z += 1.9, i++) {
    if (busy(z)) continue;
    const side = i % 2 ? 1 : -1;
    const x = side * (10 + hash(i) * 14);
    tree(mesh, x, height(track, x, z), z, 1 + hash(i + 9) * 1.1, hash(i + 4) > 0.5);
  }
  // Slalom gates
  for (let z = 22, i = 0; z < track.length; z += 11, i++) {
    if (busy(z) || track.jumps.some((start) => z > start - 4 && z < start + RAMP + FLIGHT)) continue;
    const x = line(z) + (i % 2 ? 1.9 : -1.9);
    mesh.at(x, height(track, x, z), z);
    mesh.box(0, 0, 0, 0.1, 1.7, 0.1, i % 2 ? '#e8443a' : '#2f7de0');
    mesh.quad([0, 1.65, 0], [0.9, 1.5, 0.1], [0.9, 1, 0.1], [0, 0.9, 0], i % 2 ? '#ff5f55' : '#4b97f5');
    mesh.quad([0, 0.9, 0], [0.9, 1, 0.1], [0.9, 1.5, 0.1], [0, 1.65, 0], i % 2 ? '#ff5f55' : '#4b97f5');
  }

  arch(mesh, track, 9, 'START 2021', '#e8443a');

  // An office chair, left on the side
  const office = spot('leap', 0.55);
  mesh.at(5.2, height(track, 5.2, office), office, 1.35, 0.5);
  mesh.box(0, 0, 0, 1.6, 0.16, 0.24, '#3b4252');
  mesh.box(0, 0, 0, 0.24, 0.16, 1.6, '#3b4252');
  mesh.box(0, 0.1, 0, 0.16, 0.9, 0.16, '#8c95a8');
  mesh.box(0, 1, 0, 1.3, 0.26, 1.2, '#2f7de0');
  mesh.box(0, 1.3, 0.6, 1.2, 1.4, 0.2, '#2f7de0');
  sign(mesh, track, -6.6, office + 9, ['OLD JOB', 'JANUARY'], '#4a5268', 1.2);

  // A tower of words
  const words = spot('words', 1.6);
  for (let k = 0; k < 7; k++) {
    mesh.at(6.4, height(track, 6.4, words) + k * 0.74, words, 1, (hash(k) - 0.5) * 0.7);
    mesh.box(0, 0, 0, 3.4, 0.7, 2.5, COLORS[k % 6]);
    mesh.box(0, 0.09, -0.08, 3.2, 0.52, 2.5, '#fff6dd');
  }

  // The heel
  const foot = spot('crash', 1.55);
  mesh.at(6.6, height(track, 6.6, foot) - 0.2, foot, 1.25, -0.9);
  mesh.box(0, 0, 0.3, 1.9, 1.3, 4.6, '#f0b890', 0.86);
  mesh.box(0, 0.9, 1.7, 1.6, 4.4, 1.6, '#f0b890', 1.1);
  for (let k = 0; k < 5; k++) mesh.box(-0.74 + k * 0.37, 0.05, -2.2 + Math.abs(k - 1) * 0.1, 0.33, 0.7 - k * 0.06, 0.8, '#f5c6a2', 0.8);
  mesh.box(0, 0.12, 1.75, 2.1, 1.7, 1.95, '#ffffff');
  mesh.glow = 1;
  mesh.box(-1.08, 0.75, 1.75, 0.06, 0.4, 1.1, '#e8443a');
  mesh.box(-1.08, 0.4, 1.75, 0.06, 1.1, 0.4, '#e8443a');
  mesh.glow = 0;

  // Three cities, a little closer each year
  const roads = spot('steps', 0.8);
  sign(mesh, track, 6.3, roads, ['VILNIUS', '2021'], '#1f9c62', 1.35);
  sign(mesh, track, -6.8, roads + 13, ['TALLINN', '2020'], '#2f7de0', 1.35);
  sign(mesh, track, 6.5, roads + 26, ['MOSCOW', '2019'], '#e8443a', 1.35);

  // A scale, the lunch that was missed, and a yoga mat
  const scale = spot('body', 0.65);
  mesh.at(5.9, height(track, 5.9, scale) + 0.2, scale, 1.5, 0.35, -0.5);
  mesh.box(0, 0, 0, 3.2, 0.4, 3.2, '#ff7ab0', 0.96, '#ff9cc4');
  mesh.lathe(0, 0.4, 0.75, [[0.95, 0], [0.85, 0.12], [0, 0.13]], '#ffffff', 12);
  mesh.glow = 1;
  mesh.box(0.12, 0.54, 0.85, 0.1, 0.03, 0.75, '#e8443a');
  mesh.glow = 0;
  for (let k = 0; k < 4; k++) mesh.box(0, 0.4, -0.35 - k * 0.3, 2.6, 0.05, 0.12, '#d8588e');
  const lunch = scale + 8;
  mesh.at(-6.9, height(track, -6.9, lunch) + 0.4, lunch, 1.35, 0.5);
  for (const [y, tall, wide, color] of [[0, 0.55, 3.2, '#e3a857'], [0.55, 0.18, 3.5, '#5cb85c'], [0.73, 0.2, 3.1, '#ffd23f'], [0.93, 0.26, 3.2, '#ff8a7a'], [1.19, 0.16, 3.4, '#e8443a'], [1.35, 0.7, 3.2, '#e3a857']] as const) mesh.box(0, y, 0, wide, tall, wide * 0.6, color, y > 1.3 ? 0.82 : 1);
  mesh.box(0.7, 2, 0, 0.07, 1.1, 0.07, '#7b4d2c');
  mesh.ball(0.7, 2.6, 0, 0.26, '#2fae6b');
  sign(mesh, track, -7.2, lunch + 4, ['LUNCH'], '#e8443a', 1.25);
  const mat = spot('body', 1.85);
  mesh.at(6.4, height(track, 6.4, mat) + 0.15, mat, 1.35, 0.45);
  mesh.box(0, 0, 0, 2.6, 0.12, 5, '#9a55d6');
  mesh.at(6.4, height(track, 6.4, mat) + 0.32, mat, 1.45, 0.75);
  // The tree: one leg up, hands together
  mesh.box(0.1, 0, 0, 0.32, 1.35, 0.34, '#2f55c4');
  mesh.box(-0.42, 0.75, 0, 0.9, 0.3, 0.32, '#2f55c4');
  mesh.box(0, 1.35, 0, 0.8, 1, 0.45, '#ff7a1f', 1.1);
  for (const side of [-1, 1]) {
    mesh.box(side * 0.52, 2.1, 0, 0.22, 0.8, 0.22, '#ff7a1f');
    mesh.box(side * 0.3, 2.85, 0, 0.5, 0.2, 0.2, '#f0b890');
  }
  mesh.box(0, 2.95, 0, 0.22, 0.45, 0.2, '#f0b890');
  mesh.box(0, 2.38, 0, 0.44, 0.5, 0.44, '#f0b890');
  mesh.box(0, 2.72, 0, 0.5, 0.18, 0.5, '#23283a');

  // The money: a pig, four towers of coins, a rocket and a car in ruins
  const bank = spot('money', 0.65);
  mesh.at(6.6, height(track, 6.6, bank) + 1, bank, 1.5, -0.7);
  mesh.ball(0, 1, 0, 1.35, '#ff9cc4', 10, 7);
  mesh.lathe(0, 0.95, -1.5, [[0.5, -0.4], [0.5, 0.4]], '#ff7ab0', 8);
  mesh.box(0, 0.75, -1.45, 0.75, 0.55, 0.6, '#ff7ab0');
  for (const side of [-1, 1]) {
    mesh.box(side * 0.18, 0.92, -1.78, 0.14, 0.2, 0.06, '#8a2f55');
    mesh.box(side * 0.5, 1.35, -1.12, 0.17, 0.22, 0.14, '#23283a');
    mesh.tri([side * 0.35, 2, -0.7], [side * 0.8, 2.7, -0.75], [side * 0.95, 1.8, -0.6], '#ff7ab0');
    mesh.tri([side * 0.95, 1.8, -0.6], [side * 0.8, 2.7, -0.75], [side * 0.35, 2, -0.7], '#ff7ab0');
    for (const deep of [-0.7, 0.7]) mesh.box(side * 0.65, -0.75, deep, 0.45, 0.8, 0.45, '#ff7ab0');
  }
  mesh.box(0, 2.28, 0, 0.18, 0.1, 0.8, '#8a2f55');
  mesh.lathe(0, 3.2, 0, [[0, -0.06], [0.62, -0.05], [0.62, 0.05], [0, 0.06]], '#ffc22e', 10);
  sign(mesh, track, -7, bank + 7, ['RENT', '15500'], '#4a5268', 1.35);

  const vault = spot('money', 1.75);
  const towers = [['CRYPTO', 143983, '#ffb02e'], ['STOCKS', 72979, '#ffc84d'], ['STARTUP', 20969, '#ffb02e'], ['ART', 6995, '#ffc84d']] as const;
  towers.forEach(([name, value, color], i) => {
    const [x, z] = [i % 2 ? -7.2 : 6.9, vault + i * 4.5];
    const coins = Math.max(1, Math.round(value / 5000));
    const base = height(track, x, z) - 0.2;
    for (let k = 0; k < coins; k++) {
      mesh.at(x + (hash(k + i * 9) - 0.5) * 0.24, base + k * 0.36, z + (hash(k + 50) - 0.5) * 0.24, 1);
      mesh.lathe(0, 0, 0, [[1.55, 0], [1.55, 0.29], [0, 0.3, '#ffe27a']], k % 2 ? color : '#e8951f', 11);
    }
    mesh.at(x - Math.sign(x) * 0.6, base, z - 2, 1.05, x > 0 ? 0.25 : -0.25);
    mesh.box(0, 0.35, 0, name.length * 0.5 + 0.3, 1, 0.14, '#1b2560');
    mesh.glow = 1;
    mesh.text(name, 0, 0.55, -0.1, 0.12, '#ffffff', 0);
    mesh.glow = 0;
  });

  const pad = spot('money', 3.05);
  mesh.at(6.6, height(track, 6.6, pad) - 0.2, pad, 1.3);
  mesh.lathe(0, 0, 0, [[2.2, 0], [2, 0.5], [0, 0.52]], '#8c95a8', 8);
  sign(mesh, track, -7, pad + 5, ['200', 'TO 10000'], '#9a55d6', 1.25);

  const wreck = spot('money', 4.2);
  mesh.at(6.5, height(track, 6.5, wreck) - 0.1, wreck, 1.5, 0.2);
  mesh.lathe(0, 0, 0, [[3.4, 0], [3.2, 0.9], [0, 0.92]], '#ffffff', 10);
  mesh.at(6.5, height(track, 6.5, wreck) + 1.75, wreck, 1.5, -0.95);
  mesh.box(0, 0.1, 0, 2, 0.6, 4.6, '#a3adba', 0.94);
  mesh.box(0, 0.7, 0.35, 1.8, 0.62, 2.1, '#4b5666', 0.72);
  for (const side of [-1, 1]) {
    // The doors open like wings.
    mesh.quad([side * 0.62, 1.32, -0.5], [side * 1.9, 2.15, -0.6], [side * 1.9, 2.15, 0.9], [side * 0.62, 1.32, 1], '#dfe4ea');
    mesh.quad([side * 0.62, 1.32, 1], [side * 1.9, 2.15, 0.9], [side * 1.9, 2.15, -0.6], [side * 0.62, 1.32, -0.5], '#dfe4ea');
    for (const deep of [-1.45, 1.45]) mesh.box(side * 0.92, -0.25, deep, 0.35, 0.8, 0.8, '#23283a', 0.8);
  }
  // Crystals grow where the metal is gone.
  for (let k = 0; k < 16; k++) {
    const [x, z] = [(hash(k + 3) - 0.5) * 1.9, (hash(k + 33) - 0.5) * 4.3];
    mesh.lathe(x, Math.abs(z - 0.35) < 1 ? 1.2 : 0.62, z, [[0.17, 0], [0.13, 0.25], [0, 0.45 + hash(k) * 0.35]], k % 3 ? '#bfe9ff' : '#f0dcff', 4);
  }

  // One book, and those that wait
  const shelf = spot('book', 0.7);
  mesh.at(6.2, height(track, 6.2, shelf), shelf, 1);
  mesh.lathe(0, -0.5, 0, [[2.1, 0], [1.9, 1.1], [1.6, 1.2], [1.6, 1.6]], '#c8a24a', 8);
  mesh.at(6.2, height(track, 6.2, shelf) + 1.1, shelf, 1.25, 0.45);
  book(mesh, 2, 2.9, 0.6, '#e8443a');
  mesh.glow = 1;
  mesh.text('1', 0.1, 0.85, -0.34, 0.26, '#ffffff', 0);
  mesh.glow = 0;
  for (let k = 0; k < 15; k++) {
    const [x, z] = [(k % 2 ? 1 : -1) * (6.4 + hash(k) * 2.4), shelf + 9 + k * 1.5];
    mesh.at(x, height(track, x, z) - 0.35, z, 0.75, hash(k + 3) * 6, (hash(k + 5) - 0.5) * 0.9, (hash(k + 8) - 0.5) * 0.9);
    book(mesh, 1.3, 1.9, 0.42, COLORS[k % 6]);
  }

  // Italy, with an island from the north at the end
  const south = spot('travel', 0.5, 14);
  mesh.at(17, -0.6, south + 26, 1);
  mesh.lathe(0, 0, 0, [[15, 0], [10, 5.5, '#6d7a4a'], [4.2, 13, '#7a5a4c'], [2.6, 15, '#5d4038'], [1.8, 13.6, '#ff6a2b']], '#7a8a4a', 9);
  mesh.at(-9.5, height(track, -9.5, south) - 0.5, south + 5, 1.15);
  for (let floor = 0; floor < 3; floor++) {
    const [r, y] = [4.3 - floor * 0.35, floor * 1.55];
    for (let i = 0; i < 14; i++) {
      if (floor === 2 && i > 3 && i < 9) continue;
      const a = (i / 14) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      mesh.box(x, y, z, 0.55, 1.2, 0.55, '#e3c08a');
      mesh.box(x, y + 1.2, z, 1.75, 0.35, 0.9, '#d1a86c');
    }
  }
  for (let k = 0; k < 9; k++) {
    // Lemon trees
    const [x, z] = [(k % 2 ? 1 : -1) * (7 + hash(k) * 2), south - 9 + k * 5.5];
    if (k === 2 || k === 4) continue;
    mesh.at(x, height(track, x, z), z, 1.1);
    mesh.lathe(0, -0.3, 0, [[0.16, 0], [0.13, 1.3]], '#7b5a36', 4);
    mesh.ball(0, 1.9, 0, 1.05, '#4fa045', 7, 4);
    for (let i = 0; i < 7; i++) mesh.ball(Math.cos(i * 2.2) * 0.95, 1.5 + hash(i + k) * 0.9, Math.sin(i * 2.2) * 0.95, 0.2, '#ffd92e', 4, 3);
  }
  const north = spot('travel', 1.9, 13);
  mesh.at(7.4, height(track, 7.4, north) - 0.3, north, 1.15);
  mesh.lathe(0, 0, 0, [[1.9, 0], [1.25, 4.4, '#f4ead6'], [1.4, 4.5, '#8c5a34'], [0, 6, '#8c5a34']], '#f4ead6', 8);
  mesh.box(0, 0, -1.7, 0.8, 1.5, 0.3, '#2f7de0');
  for (let k = 0; k < 8; k++) {
    const x = 5.8 + hash(k) * 3;
    mesh.at(x, height(track, x, north - 6 - k), north - 6 - k, 1);
    mesh.box(0, 0, 0, 0.06, 0.7, 0.06, '#3c9a4c');
    mesh.box(0, 0.65, 0, 0.3, 0.4, 0.3, COLORS[k % 6], 0.6);
  }

  // A city for the spider, a church for the priest
  const city = spot('night', 0.5, 12);
  for (let k = 0; k < 16; k++) {
    const side = k % 2 ? 1 : -1;
    const [x, z, tall] = [side * (9.5 + hash(k) * 9), city - 8 + k * 2.4, 6 + hash(k + 20) * 11];
    mesh.at(x, -1, z);
    mesh.box(0, 0, 0, 3.6, tall, 3.2, ['#3a3f7a', '#4a3a78', '#2f4a80'][k % 3]);
    mesh.glow = 2;
    for (let j = 0; j < 14; j++) if (hash(j + k * 17) > 0.35) mesh.quad([-1.4 + (j % 3) * 1.1, 1.5 + Math.floor(j / 3) * 1.7, -1.63], [-1.4 + (j % 3) * 1.1, 2.4 + Math.floor(j / 3) * 1.7, -1.63], [-0.8 + (j % 3) * 1.1, 2.4 + Math.floor(j / 3) * 1.7, -1.63], [-0.8 + (j % 3) * 1.1, 1.5 + Math.floor(j / 3) * 1.7, -1.63], hash(j * 3 + k) > 0.8 ? '#ff7ab0' : '#ffe27a');
    mesh.glow = 0;
  }
  const church = spot('night', 1.9, 14);
  mesh.at(7.6, height(track, 7.6, church) - 0.4, church, 1.3, 0.35);
  mesh.box(0, 0, 0, 3.4, 2.8, 5, '#d9d6ea');
  mesh.tri([-1.9, 2.8, -2.6], [0, 4.6, -2.6], [1.9, 2.8, -2.6], '#d9d6ea');
  mesh.quad([-1.9, 2.8, -2.7], [-1.9, 2.8, 2.6], [0, 4.7, 2.6], [0, 4.7, -2.7], '#4b3a66');
  mesh.quad([0, 4.7, -2.7], [0, 4.7, 2.6], [1.9, 2.8, 2.6], [1.9, 2.8, -2.7], '#4b3a66');
  mesh.box(0, 0, -2.9, 1.4, 5, 1.4, '#e9e6f6');
  mesh.box(0, 5, -2.9, 1.6, 2.4, 1.6, '#4b3a66', 0);
  mesh.box(0, 7.2, -2.9, 0.12, 1.1, 0.12, '#ffe27a');
  mesh.box(0, 7.8, -2.9, 0.6, 0.12, 0.12, '#ffe27a');
  mesh.glow = 1;
  mesh.box(0, 0, -3.62, 0.7, 1.4, 0.06, '#ff4f3a');
  mesh.box(0, 3.4, -3.62, 0.5, 0.8, 0.06, '#ff8a3a');
  mesh.glow = 0;

  // Nineteen microphones
  const stage = starts.podcasts + 8;
  for (let k = 0; k < 19; k++) {
    const side = k % 2 ? 1 : -1;
    const [x, z] = [side * (6.3 + (k % 3) * 0.5), stage + k * 2];
    mesh.at(x, height(track, x, z), z, 1.15, 0, 0, side * 0.12);
    mesh.lathe(0, 0, 0, [[0.9, 0], [0.8, 0.2], [0, 0.22]], '#2c3140', 7);
    mesh.box(0, 0, 0, 0.12, 2.5, 0.12, '#8c95a8');
    mesh.lathe(0, 2.4, 0, [[0.18, 0], [0.42, 0.9, COLORS[k % 6]], [0.5, 1, '#f2f4fa']], COLORS[k % 6], 7);
    mesh.ball(0, 3.75, 0, 0.6, '#c3cad8', 7, 5);
    mesh.box(0, 3.68, 0, 1.24, 0.13, 1.24, '#5a6278');
  }

  // The building: rubble, then a home
  const ruin = spot('house', 0.35);
  mesh.at(6.8, height(track, 6.8, ruin) - 0.2, ruin, 1.2, 0.3);
  mesh.box(-1.6, 0, 0, 0.4, 3.4, 4, '#b89a7a');
  mesh.box(1.6, 0, 0.8, 0.4, 1.7, 2.4, '#a88a6c');
  mesh.box(0, 0, 1.9, 3.4, 2.5, 0.4, '#c2a585');
  for (let k = 0; k < 22; k++) mesh.box((hash(k) - 0.5) * 3.4, hash(k + 40) * 0.5, -1.8 + hash(k + 70) * 3, 0.5 + hash(k + 9) * 0.5, 0.3, 0.4, ['#b4553c', '#c9b195', '#8f7a66'][k % 3]);
  const home = spot('house', 1.3);
  mesh.at(7.2, height(track, 7.2, home) - 0.3, home, 1.25, 0.3);
  mesh.box(0, 0, 0, 5, 5.6, 3.6, '#ffcf8f');
  mesh.box(0, 5.6, 0, 5.6, 1.3, 4.2, '#d8593a', 0.35);
  for (let k = 0; k < 6; k++) {
    const [x, y] = [-1.55 + (k % 3) * 1.55, 1.9 + Math.floor(k / 3) * 1.8];
    mesh.box(x, y, -1.82, 0.72, 1.15, 0.1, '#6fc8ff');
    for (const side of [-1, 1]) mesh.box(x + side * 0.52, y - 0.05, -1.84, 0.26, 1.25, 0.1, '#2fae6b');
  }
  mesh.box(0, 0, -1.84, 1, 1.5, 0.12, '#2f7de0');

  arch(mesh, track, spot('end', 0.25, 12), 'FINISH', '#2f7de0');
  const party = spot('end', 0.5, 13);
  mesh.at(0, height(track, 0, party + 9), party + 9);
  for (const [x, tall, color] of [[0, 2.2, '#ffc22e'], [-2.9, 1.4, '#c3cad8'], [2.9, 0.9, '#c98a4a']] as const) mesh.box(x, 0, 0, 2.8, tall, 2.4, color);
  return mesh;
}

/** Mountains and a sun that never come closer */
function horizon() {
  const mesh = new Mesh(400);
  mesh.glow = 1;
  for (let ring = 0; ring < 2; ring++) {
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2 + ring * 0.13;
      const [r, wide, tall] = [60 - ring * 9, 0.2, 9 - ring * 3.6 + hash(k + ring * 40) * 9];
      const base = (angle: number): Point => [Math.sin(angle) * r, -14, Math.cos(angle) * r];
      const top: Point = [Math.sin(a) * r, tall, Math.cos(a) * r];
      const cap = (angle: number): Point => {
        const [x, , z] = base(angle);
        return [top[0] + (x - top[0]) * 0.22, tall - (tall + 14) * 0.22, top[2] + (z - top[2]) * 0.22];
      };
      mesh.tri(base(a - wide), top, base(a), ring ? '#9ab6e8' : '#b9ccf0');
      mesh.tri(base(a), top, base(a + wide), ring ? '#7f9cd6' : '#a3b9e6');
      mesh.tri(cap(a - wide), top, cap(a), '#ffffff');
      mesh.tri(cap(a), top, cap(a + wide), '#dfe9fb');
    }
  }
  return mesh;
}

export const buildWorld = (track: Track) => ({ ground: ground(track), props: props(track), horizon: horizon() });
