import { Kit, grain, noise, widthOf } from './kit';
import { WORLD } from './rules';

/**
 * Where each year fights: at home. Three layers that slide at different speeds, a floor
 * in perspective, and what moves on top.
 */

export const TALL = 288;
/** Where the feet stand, and where the floor starts */
export const GROUND = 262;
const FLOOR = 226;
const SIDE = 60;

interface Plan {
  name: string;
  /** Barely moves */
  sky(kit: Kit): void;
  /** Slides at a third of the speed */
  far?(kit: Kit): void;
  /** Right behind the fighters */
  near?(kit: Kit): void;
  /** Color of the floor. `depth` goes from 0, at the back, to 1. */
  floor(x: number, depth: number, y: number): string;
  /** Drawn at each frame, in the place of the layer behind the fighters */
  live?(kit: Kit, time: number): void;
  /** The same, behind the near layer */
  sway?(kit: Kit, time: number): void;
}

const pick = <T>(list: T[], x: number, y = 0) => list[Math.floor(noise(x, y) * list.length) % list.length];

/** Buildings with their windows */
function blocks(kit: Kit, base: number, low: number, high: number, wall: string, side: string, lights: string[], share: number, seed: number) {
  for (let x = -10, i = 0; x < kit.width; i++) {
    const width = 18 + Math.floor(noise(i, seed) * 26);
    const height = low + Math.floor(noise(i, seed + 9) * (high - low));
    kit.rect(x, base - height, width, height, wall).rect(x + width - 3, base - height, 3, height, side);
    for (let y = base - height + 4; y < base - 5; y += 6) {
      for (let column = x + 3; column < x + width - 5; column += 5) {
        if (noise(column, y + seed) < share) kit.rect(column, y, 2, 3, pick(lights, column, y));
      }
    }
    x += width + (noise(i, seed + 3) > 0.7 ? 3 : 0);
  }
}

function crow(kit: Kit, x: number, y: number, way: number, flap: number, color = '#17131f') {
  kit.disc(x, y, 4, color, 2).disc(x + way * 5, y - 2, 2, color).rect(x + (way > 0 ? 7 : -9), y - 2, 3, 1, '#c98a3a');
  kit.shape([[x - way * 3, y - 1], [x - way * 9, y + 2], [x - way * 3, y + 1]], color);
  if (flap) kit.shape([[x - 3, y - 1], [x + 3, y - 1], [x - way * 4, y - 9 * flap]], color);
}

const CITIES = ['TOKYO', 'KYOTO', 'VENICE', 'HAKODATE', 'NEW YORK', 'COPENHAGEN', 'LAS VEGAS', 'HIROSHIMA', 'LONDON', 'NARA', 'AMSTERDAM', 'MONACO', 'GHENT', 'BASEL'];

const PLANS: Record<number, Plan> = {
  // Thirty-five cities: at the airport more often than not
  2015: {
    name: 'Gate 15',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#2b3a8c', '#5a5fc0', '#b974c0', '#ff9a8a', '#ffd29a', '#ffe9c0']);
      kit.disc(330, 172, 17, '#fff4cf');
      for (let i = 0; i < 16; i++) kit.disc(noise(i, 1) * kit.width, 96 + noise(i, 2) * 84, 14 + noise(i, 3) * 26, pick(['#ffc0a8', '#f3a3b5', '#ffd9b0'], i), 2 + noise(i, 4) * 3);
    },
    far(kit) {
      kit.ridge((x) => 196 + Math.sin(x / 31) * 4 + Math.sin(x / 9) * 1.5, 226, '#7d5c9c');
      kit.rect(0, 206, kit.width, 20, '#4c4470').rect(0, 206, kit.width, 1, '#8a78a8');
      for (let x = 0; x < kit.width; x += 24) kit.rect(x, 215, 12, 1, '#d6c8e8');
      // The control tower
      kit.rect(148, 140, 9, 66, '#5b5080').shape([[138, 126], [167, 126], [162, 142], [143, 142]], '#3a3160').rect(140, 130, 26, 5, '#ffe08a').rect(151, 114, 2, 12, '#3a3160');
      // A plane at the gate
      kit.disc(396, 196, 74, '#f5f3fa', 9).rect(326, 197, 140, 3, '#e0563a').shape([[452, 192], [482, 160], [490, 160], [474, 194]], '#e0563a');
      kit.shape([[380, 201], [350, 212], [362, 212], [412, 202]], '#b9b3cc').disc(384, 210, 7, '#6a6190', 4);
      for (let x = 344; x < 452; x += 7) kit.rect(x, 191, 3, 3, '#33407c');
    },
    near(kit) {
      for (let x = 0; x < kit.width; x += 112) kit.rect(x, 54, 7, 172, '#2a2f4a').rect(x + 1, 54, 1, 172, '#5a6390');
      kit.rect(0, 0, kit.width, 62, '#20243c').rect(0, 58, kit.width, 4, '#3b4266').rect(0, 214, kit.width, 12, '#2a2f4a').rect(0, 214, kit.width, 1, '#5a6390');
      for (let x = 14; x < kit.width; x += 56) kit.rect(x, 48, 30, 3, '#fff1c4').rect(x, 51, 30, 1, '#c9a86a');
      // Rows of seats
      for (const start of [24, 440]) {
        for (let i = 0; i < 4; i++) kit.rect(start + i * 24, 192, 20, 17, '#1d6f7a').rect(start + i * 24, 192, 20, 2, '#46b0b0').rect(start + i * 24 - 1, 209, 22, 5, '#155058');
        kit.rect(start - 2, 214, 98, 3, '#9aa2c2').rect(start + 6, 217, 3, 12, '#9aa2c2').rect(start + 84, 217, 3, 12, '#9aa2c2');
      }
    },
    sway(kit, time) {
      const x = ((time * 1.1) % 900) - 120;
      const y = 150 - Math.max(0, x - 60) * 0.16;
      kit.disc(x, y, 15, '#ffffff', 2).shape([[x - 14, y - 1], [x - 20, y - 9], [x - 16, y - 9], [x - 8, y - 1]], '#e0563a').shape([[x - 2, y], [x - 12, y + 6], [x - 8, y + 6], [x + 6, y]], '#c4bcd8');
    },
    live(kit, time) {
      kit.rect(196, 66, 168, 58, '#0e1018').rect(196, 66, 168, 1, '#5a6390').rect(214, 60, 3, 6, '#5a6390').rect(343, 60, 3, 6, '#5a6390');
      kit.text('DEPARTURES', 202, 70, '#ffd23c');
      for (let line = 0; line < 5; line++) {
        const turn = Math.floor(time / 260 + line * 0.19);
        const age = (time + line * 49.4) % 260;
        const city = CITIES[(turn * 5 + line * 3) % CITIES.length];
        const y = 79 + line * 9;
        for (let i = 0; i < 11; i++) {
          kit.rect(202 + i * 9, y - 1, 8, 7, '#1d2130');
          const letter = age < 16 + i * 5 ? 'QXZKW7'[(Math.floor(time / 3) + i) % 6] : city[i];
          if (letter) kit.text(letter, 204 + i * 9, y, '#f6f1de');
        }
        const late = (turn + line) % 4 === 0;
        kit.text(late ? 'DELAYED' : 'YOLO ' + ((turn * 37 + line * 11) % 90 + 10), 308, y, late ? '#ff5a4a' : '#6fe08a');
      }
    },
    floor: (x, depth, y) => {
      if (Math.abs(x % 70) < 1 + depth || (y - FLOOR) % 13 === 0) return '#6f6a94';
      return grain(x, y) < 0.35 - Math.abs(((x + 700) % 140) - 70) / 120 ? '#cfc3dc' : depth < 0.12 ? '#8e88b2' : '#a49dc4';
    },
  },
  // The first marathon, along Loch Ness
  2016: {
    name: 'Loch Ness, kilometer 32',
    sky(kit) {
      kit.fade(0, 0, kit.width, 190, ['#0d1f3a', '#184a5e', '#2f8a7d', '#8fd0a0', '#f2efb6']);
      for (let i = 0; i < 60; i++) kit.dot(noise(i, 5) * kit.width, noise(i, 6) * 80, '#cfeee6');
      for (let i = 0; i < 14; i++) kit.disc(noise(i, 7) * kit.width, 40 + noise(i, 8) * 90, 24 + noise(i, 9) * 34, pick(['#2a6e74', '#3f9288', '#1d5a68'], i), 3 + noise(i, 3) * 4);
    },
    far(kit) {
      kit.ridge((x) => 134 + Math.sin(x / 47) * 22 + Math.sin(x / 17 + 2) * 7 + noise(x) * 1.6, 194, '#1f5d63');
      kit.ridge((x) => 158 + Math.sin(x / 39 + 2) * 16 + Math.sin(x / 13) * 4 + noise(x, 2) * 2, 196, '#154a4c');
      // The castle
      const wall = '#0e3336';
      kit.rect(388, 134, 22, 44, wall).rect(410, 154, 34, 24, wall).rect(444, 146, 14, 32, wall);
      for (const x of [388, 395, 402, 408]) kit.rect(x, 130, 4, 4, wall);
      kit.rect(396, 146, 3, 6, '#f7e08a').rect(449, 156, 3, 5, '#f7e08a').shape([[368, 180], [388, 172], [470, 172], [496, 182]], wall);
    },
    sway(kit, time) {
      kit.fade(0, 186, kit.width, 40, ['#9fd6a8', '#3f9c90', '#1c6a70', '#124c58']);
      for (let i = 0; i < 46; i++) {
        const y = 188 + (i * 7) % 36;
        const x = (noise(i, 4) * kit.width + time * (0.05 + (y - 186) * 0.006)) % kit.width;
        kit.rect(x, y, 6 + noise(i, 2) * 16, 1, i % 3 ? '#6fc4aa' : '#dff5c8');
      }
      // She only comes up now and then.
      const up = Math.max(0, Math.sin(time / 190)) * 26;
      if (up > 2) {
        const at = 250;
        const water = 210;
        const skin = '#0b2f38';
        for (let y = 0; y < up; y++) kit.rect(at + Math.sin(y / 7) * 3 + (up > 18 ? y / 9 : 0), water - y, 6, 1, skin);
        kit.disc(at + 7 + up / 9, water - up, 6, skin, 3).dot(at + 9 + up / 9, water - up - 1, '#f7e08a');
        for (const [away, size] of [[24, 13], [47, 9], [64, 5]]) kit.disc(at - away, water + 3 - up * 0.2, size, skin, Math.min(up / 2, size * 0.7));
        kit.rect(at - 74, water + 1, 96, 1, '#dff5c8').rect(at - 60, water + 3, 70, 1, '#6fc4aa');
        kit.rect(at - 74, water + 2, 100, 10, '#1f7278');
      }
    },
    near(kit) {
      // Heather, a fence and the sign that hurts
      for (let x = 0; x < kit.width; x += 40) kit.rect(x, 202, 4, 24, '#3a2a24').rect(x, 202, 1, 24, '#75563f');
      kit.rect(0, 206, kit.width, 2, '#5a4232').rect(0, 215, kit.width, 2, '#5a4232');
      kit.ridge((x) => 220 + Math.sin(x / 5) * 1.5 - noise(x, 7) * 5, 226, '#0f4a34');
      for (let i = 0; i < 90; i++) kit.dot(noise(i, 31) * kit.width, 216 + noise(i, 33) * 9, pick(['#d77ae0', '#9a55c0', '#f0b0ee'], i));
      kit.rect(106, 178, 3, 48, '#d9dfe6').rect(92, 158, 32, 24, '#f4f7fb').rect(92, 158, 32, 2, '#1fc25e').text('KM', 104, 163, '#0f5a34').text('32', 101, 170, '#0f5a34', 2);
    },
    floor: (x, depth, y) => {
      if (depth < 0.1) return noise(x, y) > 0.5 ? '#1b6b40' : '#13573a';
      if (depth > 0.55 && depth < 0.6 && (x + 700) % 50 < 26) return '#dfe7e2';
      return noise(x, y) > 0.86 ? '#4b5a64' : noise(x, y) < 0.1 ? '#2a363f' : '#38464f';
    },
  },
  // A festival on a beach in Corsica, and thirty-eight liters in a month
  2017: {
    name: 'A festival in Calvi',
    sky(kit) {
      kit.fade(0, 0, kit.width, 186, ['#3a1c71', '#8a2a8c', '#e0457b', '#ff8a5c', '#ffd36e']);
      kit.disc(262, 164, 27, '#fff0b0');
      for (let y = 158; y < 190; y += 5) kit.rect(230, y, 66, 1 + (y - 156) / 14, '#ffb668');
    },
    far(kit) {
      // The citadel, over the bay
      kit.ridge((x) => 170 + Math.sin(x / 34) * 7 + Math.sin(x / 11) * 2, 190, '#7a2f74', 300);
      const wall = '#a8486e';
      kit.shape([[392, 186], [404, 142], [512, 142], [528, 186]], wall).shape([[494, 142], [512, 142], [528, 186], [508, 186]], '#7a2f5e');
      kit.rect(424, 122, 26, 20, '#c25f78').rect(454, 128, 38, 14, '#b85472').disc(437, 122, 12, '#d9748a', 9).rect(436, 107, 2, 7, '#7a2f5e');
      for (let x = 428; x < 490; x += 9) kit.rect(x, 132, 2, 4, '#ffe08a');
      kit.fade(0, 186, kit.width, 40, ['#ff9e6a', '#d9527e', '#7a3490', '#4a2a7e']);
      for (let i = 0; i < 70; i++) kit.rect(262 + (noise(i, 1) - 0.5) * (30 + i), 188 + i * 0.5, 4 + noise(i, 2) * 14, 1, i % 2 ? '#fff0b0' : '#ffc67e');
      kit.shape([[60, 186], [98, 186], [92, 193], [66, 193]], '#5a1f5e').shape([[78, 150], [78, 184], [98, 184]], '#ffe9d0').shape([[76, 156], [76, 184], [62, 184]], '#f5b8a8');
    },
    near(kit) {
      // The stage
      kit.rect(20, 96, 118, 7, '#241338').rect(20, 96, 5, 130, '#241338').rect(133, 96, 5, 130, '#241338');
      for (let x = 26; x < 132; x += 9) kit.line(x, 103, x + 8, 96, '#5b3a7e');
      kit.rect(28, 196, 102, 30, '#2e1a48').rect(28, 196, 102, 2, '#ff5fa8');
      for (const x of [30, 108]) kit.rect(x, 146, 20, 50, '#150a24').disc(x + 10, 160, 6, '#3d2a5a').disc(x + 10, 160, 2, '#8a6ab8').disc(x + 10, 181, 8, '#3d2a5a').disc(x + 10, 181, 3, '#8a6ab8');
      // A palm tree
      for (let y = 0; y < 116; y++) kit.rect(486 + Math.sin(y / 60) * 16, 226 - y, 7 - y / 40, 1, y % 7 < 2 ? '#3a1a3a' : '#5c2a48');
      for (let i = 0; i < 9; i++) {
        const angle = -2.9 + i * 0.36;
        for (let k = 0; k < 42; k++) kit.rect(503 + Math.cos(angle) * k, 110 + Math.sin(angle) * k * 0.7 + (k * k) / 46, 3, 5 - k / 11, i % 2 ? '#1f5a4c' : '#2d7a5a');
      }
      // The bar
      kit.rect(330, 186, 104, 40, '#7a3a2a').rect(326, 182, 112, 5, '#c9743e').rect(330, 200, 104, 1, '#5a2820').rect(330, 213, 104, 1, '#5a2820').text('BEER', 350, 192, '#ffd36e', 4);
      for (let i = 0; i < 6; i++) kit.rect(334 + i * 17, 172, 8, 10, '#f7b52a').rect(334 + i * 17, 169, 8, 4, '#fff6dc').rect(342 + i * 17, 174, 3, 5, '#f3dfb0');
    },
    live(kit, time) {
      const beat = Math.abs(Math.sin(time / 14));
      // The one who plays, and the lights
      kit.rect(66, 180, 28, 16, '#0f071c').rect(68, 182, 24, 2, '#14f1ff').disc(80, 162 - beat * 3, 6, '#f2a878').rect(72, 169 - beat * 2, 16, 12, '#ffd02e').rect(73, 155 - beat * 3, 14, 3, '#231242');
      for (let i = 0; i < 4; i++) {
        const swing = Math.sin(time / 40 + i * 1.7) * 60;
        kit.pen.globalAlpha = 0.16;
        kit.shape([[38 + i * 26, 104], [42 + i * 26, 104], [62 + i * 26 + swing, 226], [28 + i * 26 + swing, 226]], ['#ff5fa8', '#14f1ff', '#ffe14d', '#9a55ea'][i]);
        kit.pen.globalAlpha = 1;
      }
      // Bulbs on a wire
      for (let i = 0; i < 26; i++) {
        const x = 138 + i * 14;
        const y = 98 + Math.sin(((i % 9) / 8) * Math.PI) * 17;
        kit.rect(x, y, 2, 3, (i + Math.floor(time / 18)) % 3 ? '#ffe9a0' : '#ff7a5c');
      }
    },
    floor: (x, depth, y) => (depth < 0.07 ? '#fff0d0' : noise(x, y) > 0.9 ? '#ffe2a8' : noise(x, y) < 0.09 ? '#b8705c' : grain(x, y) < depth * 0.6 ? '#d9946e' : '#eab07e'),
  },
  // Work until half past seven, home after eight
  2018: {
    name: 'The office, 8 pm',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#0a0820', '#1a1445', '#3a2470', '#74408c']);
      for (let i = 0; i < 70; i++) kit.dot(noise(i, 1) * kit.width, noise(i, 2) * 120, '#b9a6ff');
      kit.disc(430, 60, 13, '#f3ecff').disc(436, 56, 11, '#150f38');
    },
    far(kit) {
      blocks(kit, 226, 40, 96, '#241a4e', '#1a123c', ['#ffd98a', '#c98ae0'], 0.3, 21);
      // The Eiffel Tower, far away
      for (let y = 0; y < 98; y++) {
        const half = 1 + (y / 98) ** 2.4 * 22;
        kit.rect(236 - half, 128 + y, Math.max(1.5, half * 0.34), 1, '#e0a84a').rect(236 + half * 0.66, 128 + y, Math.max(1.5, half * 0.34), 1, '#e0a84a');
        if (y % 4 === 0 && y < 60) kit.rect(236 - half, 128 + y, half * 2, 1, '#e0a84a');
      }
      kit.rect(226, 172, 21, 3, '#ffd98a').rect(219, 196, 35, 3, '#ffd98a');
    },
    near(kit) {
      const wall = '#2b2546';
      kit.rect(0, 0, kit.width, 72, wall).rect(0, 204, kit.width, 22, wall).rect(0, 72, kit.width, 2, '#5b4f8c').rect(0, 203, kit.width, 2, '#5b4f8c');
      for (let x = 0; x < kit.width; x += 140) kit.rect(x, 72, 14, 134, wall).rect(x + 14, 74, 1, 130, '#5b4f8c');
      for (let x = 40; x < kit.width; x += 120) kit.rect(x, 30, 52, 4, '#e6dcff').rect(x, 34, 52, 1, '#9a86d6').rect(x + 8, 0, 1, 30, '#4a3f74').rect(x + 43, 0, 1, 30, '#4a3f74');
      // The bar, for the hundred pull-ups
      kit.rect(300, 92, 5, 134, '#8a86a8').rect(384, 92, 5, 134, '#8a86a8').rect(296, 88, 97, 5, '#c9c6e2').rect(296, 92, 97, 1, '#6a6690');
      // Desks
      for (const x of [18, 128]) {
        kit.rect(x, 192, 92, 5, '#b98a5c').rect(x, 197, 92, 2, '#7a5638').rect(x + 5, 199, 4, 27, '#4a3f74').rect(x + 83, 199, 4, 27, '#4a3f74');
        kit.rect(x + 28, 166, 36, 22, '#15112a').rect(x + 43, 188, 6, 4, '#15112a');
      }
      kit.rect(460, 176, 66, 50, '#c9c6e2').rect(460, 176, 66, 3, '#f2f0ff').rect(462, 200, 62, 1, '#8a86a8').disc(492, 158, 16, '#3a9a5c', 18).disc(484, 150, 8, '#5cc47a').rect(484, 170, 18, 7, '#e0704a');
    },
    live(kit, time) {
      for (const [x, seed] of [[48, 1], [158, 5]]) {
        kit.rect(x, 168, 32, 18, '#2a5ad6');
        for (let line = 0; line < 5; line++) kit.rect(x + 2, 170 + line * 3, 4 + noise(line + Math.floor(time / 30), seed) * 22, 1, line % 2 ? '#9fd0ff' : '#ffffff');
      }
      kit.rect(238, 90, 32, 14, '#0c0a18').text(time % 60 < 40 ? '20:07' : '20 07', 244, 95, '#ff4a5c');
      // Somebody left a towel swinging.
      const swing = Math.sin(time / 34) * 2;
      for (let y = 0; y < 22; y++) kit.rect(338 + (swing * y) / 22, 92 + y, 14, 1, y % 6 < 2 ? '#9a55ea' : '#f2f0ff');
    },
    floor: (x, _, y) => {
      const board = Math.floor((x + 700) / 38 + Math.floor((y - FLOOR) / 7) * 0.5);
      return (y - FLOOR) % 7 === 0 ? '#4a3252' : noise(board, Math.floor((y - FLOOR) / 7)) > 0.5 ? '#77506a' : '#6b4762';
    },
  },
  // Two yellow trucks that work while he runs
  2019: {
    name: 'Rue de la Poste',
    sky(kit) {
      kit.fade(0, 0, kit.width, 200, ['#3f8fe0', '#7cc0f5', '#c4e6fb', '#fdf3dc']);
      for (let i = 0; i < 13; i++) {
        const x = noise(i, 1) * kit.width;
        const y = 30 + noise(i, 2) * 80;
        for (let k = 0; k < 4; k++) kit.disc(x + k * 11, y - (k % 2) * 4, 9 + noise(i, k) * 5, '#ffffff', 6);
        kit.rect(x - 8, y + 4, 52, 3, '#d3e8f8');
      }
    },
    far(kit) {
      for (let i = 0, x = -6; x < kit.width; i++) {
        const width = 74 + Math.floor(noise(i, 3) * 20);
        const wall = pick(['#f0dfc0', '#e8d2ae', '#f5e8d0'], i);
        const top = 92 + Math.floor(noise(i, 5) * 14);
        kit.shape([[x + 4, top - 20], [x + width - 4, top - 20], [x + width, top], [x, top]], '#6b7f98').rect(x, top, width, 134, wall).rect(x, top, width, 3, '#fffaf0').rect(x + width - 2, top, 2, 134, '#c2a982');
        kit.rect(x + 14, top - 32, 9, 14, '#d98a64').rect(x + 15, top - 35, 3, 3, '#a85a3c');
        for (let column = x + 9; column < x + width - 12; column += 17) {
          kit.rect(column, top - 14, 8, 10, '#33465e').rect(column, top - 14, 8, 1, '#c9d6e6');
          for (let y = top + 10; y < 200; y += 27) kit.rect(column - 3, y, 3, 16, '#8fa9b8').rect(column + 8, y, 3, 16, '#8fa9b8').rect(column, y, 8, 16, noise(column, y) > 0.7 ? '#ffe9a8' : '#48627e').rect(column - 3, y + 14, 14, 3, '#3a3a48');
        }
        x += width;
      }
      kit.rect(0, 200, kit.width, 26, '#a9b2bc');
    },
    near(kit) {
      const truck = (x: number, plate: string) => {
        kit.rect(x + 6, 152, 88, 62, '#ffcb1f').rect(x + 6, 152, 88, 3, '#ffec8a').rect(x + 6, 206, 88, 8, '#d99a08').rect(x + 50, 156, 1, 50, '#d99a08');
        kit.shape([[x + 94, 164], [x + 112, 164], [x + 124, 186], [x + 126, 214], [x + 94, 214]], '#ffcb1f').shape([[x + 99, 168], [x + 110, 168], [x + 119, 186], [x + 99, 186]], '#8fd3ee');
        kit.rect(x + 122, 194, 4, 6, '#fff6c8').rect(x + 6, 194, 3, 7, '#e0453a').rect(x + 4, 212, 124, 4, '#5a5a6a').rect(x + 20, 172, 52, 11, '#21449a').text('FOR RENT', x + 31, 175, '#ffec8a');
        for (const wheel of [x + 28, x + 104]) kit.disc(wheel, 217, 9, '#23232e').disc(wheel, 217, 4, '#a9b2bc');
        kit.rect(x + 110, 206, 16, 6, '#ffffff').text(plate, x + 112, 206, '#23232e');
      };
      truck(18, '0.95');
      truck(396, '208');
      // A lamp and a letter box
      kit.rect(196, 118, 3, 108, '#23404a').rect(193, 220, 9, 6, '#23404a').disc(197, 113, 6, '#fff6c8').rect(191, 104, 13, 3, '#23404a');
      kit.rect(330, 184, 24, 34, '#ffcb1f').rect(330, 184, 24, 3, '#ffec8a').rect(334, 192, 16, 3, '#23232e').rect(338, 218, 8, 8, '#8a6a10').rect(335, 200, 14, 8, '#21449a');
    },
    live(kit, time) {
      // Pigeons, not impressed
      for (let i = 0; i < 4; i++) {
        const x = 220 + i * 26 + Math.floor(Math.sin(time / 70 + i * 2) * 5);
        const peck = Math.sin(time / 9 + i * 3) > 0.55 ? 3 : 0;
        kit.disc(x, 225, 4, '#7a8698', 3).disc(x + 4, 220 + peck, 2, '#4c5a70').rect(x + 6, 220 + peck, 2, 1, '#e0a03a');
      }
    },
    floor: (x, depth, y) => {
      if (depth < 0.16) return depth > 0.12 ? '#7a828c' : (x + 700) % 36 === 0 ? '#9aa2ac' : '#c4cad0';
      const row = Math.floor((y - FLOOR) / 5);
      return (y - FLOOR) % 5 === 0 || (x + 700 + (row % 2) * 6) % 13 === 0 ? '#5a6270' : noise(Math.floor((x + (row % 2) * 6) / 13), row) > 0.6 ? '#8b95a4' : '#7b8594';
    },
  },
  // Nobody outside
  2020: {
    name: 'Outside, April',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#7f94b8', '#a9b8d0', '#d3d9e4', '#f0ebe6']);
      kit.disc(120, 70, 15, '#fbf6ea');
    },
    far(kit) {
      blocks(kit, 226, 66, 116, '#9aa6bd', '#8490aa', ['#7a87a2'], 0.8, 40);
      for (let y = 0; y < 120; y++) {
        const half = 1.5 + (y / 120) ** 2.4 * 27;
        kit.rect(300 - half, 88 + y, Math.max(2, half * 0.34), 1, '#76829c').rect(300 + half * 0.66, 88 + y, Math.max(2, half * 0.34), 1, '#76829c');
        if (y % 5 === 0 && y < 74) kit.rect(300 - half, 88 + y, half * 2, 1, '#76829c');
      }
      kit.rect(287, 142, 27, 3, '#76829c').rect(278, 172, 45, 4, '#76829c');
    },
    near(kit) {
      const shop = (x: number, name: string, color: string, dark: string) => {
        kit.rect(x, 62, 150, 164, '#e6ddd2').rect(x, 62, 150, 3, '#fbf6ea').rect(x + 147, 62, 3, 164, '#b8aea4');
        for (let i = 0; i < 4; i++) {
          kit.rect(x + 11 + i * 35, 78, 20, 44, '#5b6684').rect(x + 20 + i * 35, 78, 2, 44, '#e6ddd2').rect(x + 8 + i * 35, 108, 26, 16, '#3d4358');
          for (let bar = 0; bar < 8; bar++) kit.rect(x + 9 + i * 35 + bar * 3, 110, 1, 12, '#8a93ac');
        }
        kit.rect(x + 6, 142, 138, 84, color).rect(x + 6, 142, 138, 2, '#ffffff').text(name, x + 75 - widthOf(name, 2) / 2, 148, '#fff6e0', 2);
        for (let y = 162; y < 224; y += 4) kit.rect(x + 13, y, 124, 3, '#a9b0bf').rect(x + 13, y + 3, 124, 1, '#7d8598');
        kit.rect(x + 54, 180, 42, 13, '#ffffff').text('CLOSED', x + 64, 184, dark);
      };
      shop(10, 'BAR', '#8c2f3e', '#b83a4d');
      shop(208, 'CINEMA', '#2f4a7a', '#b83a4d');
      shop(400, 'AIRPORT', '#3f7a5c', '#b83a4d');
      kit.rect(180, 116, 3, 110, '#3d4358').disc(181, 110, 7, '#f0ebe6').rect(174, 101, 15, 3, '#3d4358');
    },
    live(kit, time) {
      // People clap at the windows, a plastic bag has the street for itself.
      for (let i = 0; i < 6; i++) {
        const x = [22, 92, 220, 290, 412, 482][i];
        const clap = Math.sin(time / 5 + i) > 0 ? 1 : 0;
        kit.disc(x + 9, 96, 4, '#f2a878').rect(x + 4, 101, 11, 8, pick(['#c93a3f', '#36a9c9', '#e0a82a', '#7f97ee'], i)).rect(x + 8 - clap * 3, 103, 2, 4, '#f2a878').rect(x + 10 + clap * 3, 103, 2, 4, '#f2a878').rect(x + 5, 92, 9, 2, pick(['#4a2a22', '#8a5a2a', '#c9c6d2'], i, 3));
      }
      const x = ((time * 0.7) % 700) - 60;
      const y = 214 - Math.abs(Math.sin(time / 44)) * 26;
      kit.disc(x, y, 5, '#ffffff', 4).rect(x - 3, y - 7, 1, 4, '#ffffff').rect(x + 3, y - 7, 1, 4, '#ffffff').dot(x, y, '#e0453a');
    },
    floor: (x, depth, y) => {
      if (depth < 0.2) return (x + 700) % 44 === 0 || (y - FLOOR) % 4 === 0 ? '#a3a7b4' : '#bfc3ce';
      if (depth < 0.25) return '#8d93a3';
      return noise(x, y) > 0.93 ? '#8088a0' : depth > 0.62 && depth < 0.67 && (x + 700) % 60 < 34 ? '#f0f0f0' : '#686f84';
    },
  },
  // Three times richer in a year, on paper
  2021: {
    name: 'All-time high',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#0b1440', '#23307c', '#5a55b8', '#e88ab0', '#ffd6b0']);
      for (let i = 0; i < 60; i++) kit.dot(noise(i, 1) * kit.width, noise(i, 2) * 90, '#ffffff');
      kit.disc(452, 58, 24, '#fff3d0').disc(446, 52, 5, '#ead9b0').disc(460, 66, 4, '#ead9b0').disc(458, 48, 2, '#ead9b0');
    },
    far(kit) {
      // A range of mountains that is a price chart
      let level = 196;
      for (let x = 4, i = 0; x < kit.width; x += 11, i++) {
        const move = (noise(i, 14) - 0.4) * 26;
        const next = Math.max(62, Math.min(204, level - move - (i > 34 ? -3 : 0)));
        const up = next < level;
        const top = Math.min(level, next);
        const tall = Math.max(3, Math.abs(next - level));
        kit.rect(x + 3, top - 7 - noise(i, 2) * 8, 1, tall + 15, up ? '#7dffb0' : '#ff8a9a').rect(x, top, 8, tall, up ? '#1fc27a' : '#e0405f').rect(x, top, 8, 1, up ? '#a8ffd0' : '#ffb8c0');
        kit.rect(x - 1, top + tall + 8, 11, 226, '#2b2a72');
        kit.rect(x - 1, top + tall + 8, 11, 3, '#f4f8ff');
        level = next;
      }
    },
    near(kit) {
      kit.ridge((x) => 206 + Math.sin(x / 42) * 8 + Math.sin(x / 15) * 2, 226, '#dfe9ff');
      kit.ridge((x) => 214 + Math.sin(x / 33 + 2) * 6, 226, '#b7c8f5');
      const pine = (x: number, y: number, size: number) => {
        kit.rect(x - 2, y - 6, 4, 8, '#4a2f38');
        for (let i = 0; i < 4; i++) kit.shape([[x, y - size * (1.05 - i * 0.05) + i * size * 0.17], [x + 6 + i * size * 0.09, y - size * 0.62 + i * size * 0.18], [x - 6 - i * size * 0.09, y - size * 0.62 + i * size * 0.18]], i % 2 ? '#1c5a66' : '#24707a').rect(x - 4 - i * 3, y - size * 0.63 + i * size * 0.18, 5, 2, '#ffffff');
      };
      pine(40, 220, 84);
      pine(76, 224, 60);
      pine(520, 222, 78);
      pine(486, 225, 52);
      // The lift to the moon
      kit.rect(196, 96, 5, 130, '#33366a').rect(186, 96, 26, 3, '#33366a');
      kit.line(0, 128, 198, 95, '#1a1c40').line(198, 95, 452, 58, '#1a1c40');
      kit.rect(296, 188, 78, 26, '#6a3f2c').rect(296, 188, 78, 2, '#b07a50').text('TO THE MOON', 304, 193, '#ffe680').shape([[374, 188], [388, 201], [374, 214]], '#6a3f2c').rect(330, 214, 5, 12, '#4a2f38').rect(306, 203, 54, 1, '#f4b522');
    },
    live(kit, time) {
      for (let i = 0; i < 3; i++) {
        const t = ((time * 0.35 + i * 170) % 510) / 510;
        const x = t * 452;
        const y = x < 198 ? 128 - (x * 33) / 198 : 95 - ((x - 198) * 37) / 254;
        kit.line(x, y, x, y + 12, '#1a1c40').disc(x, y + 17, 7, '#b3760e').disc(x, y + 17, 5, '#ffd84a').text('€', x - 1, y + 15, '#8a5208');
      }
      for (let i = 0; i < 60; i++) kit.dot((noise(i, 3) * 560 + time * (0.2 + noise(i, 5) * 0.4) + Math.sin(time / 30 + i) * 4) % 560, (noise(i, 4) * 226 + time * (0.4 + noise(i, 6) * 0.5)) % 226, '#ffffff');
    },
    floor: (x, depth, y) => (noise(x, y) > 0.96 ? '#ffffff' : grain(x, y) < depth * 0.55 ? '#a9bdf0' : noise(Math.floor(x / 26), Math.floor(y / 3)) > 0.86 ? '#c0d0f8' : '#dbe6ff'),
  },
  // A hundred and thirty days in there
  2022: {
    name: 'The bedroom',
    sky(kit) {
      kit.rect(0, 0, kit.width, TALL, '#1c2352');
      for (let x = 0; x < kit.width; x += 22) kit.rect(x, 0, 11, 226, '#20295e');
      for (let y = 14; y < 220; y += 26) for (let x = 5; x < kit.width; x += 22) kit.dot(x, y, '#4a58a8').dot(x - 1, y + 1, '#4a58a8').dot(x + 1, y + 1, '#4a58a8').dot(x, y + 2, '#4a58a8');
    },
    far(kit) {
      // The window
      kit.rect(206, 48, 104, 108, '#8f9bd8').fade(212, 54, 92, 96, ['#060a26', '#12194a', '#2c3580']);
      for (let i = 0; i < 40; i++) kit.dot(212 + noise(i, 1) * 91, 54 + noise(i, 2) * 90, '#e6ebff');
      kit.disc(278, 84, 15, '#fff6d0').disc(285, 79, 13, '#0c1238').rect(256, 54, 4, 96, '#8f9bd8').rect(212, 100, 92, 4, '#8f9bd8');
      kit.shape([[190, 40], [226, 40], [208, 110], [200, 168], [188, 168]], '#6a4aa0').shape([[326, 40], [290, 40], [308, 110], [316, 168], [328, 168]], '#6a4aa0').rect(180, 36, 156, 5, '#c9a45a');
      kit.rect(380, 92, 52, 40, '#c9a45a').rect(384, 96, 44, 32, '#f2e8d0').text('GONE', 399, 104, '#6a4aa0').text('SLEEPING', 391, 114, '#6a4aa0');
    },
    near(kit) {
      // A bed for a giant
      kit.rect(20, 118, 14, 108, '#7a4a2e').rect(20, 118, 3, 108, '#b9784a').disc(27, 114, 9, '#b9784a').shape([[34, 136], [34, 210], [54, 210], [54, 146]], '#8f5a38');
      kit.rect(34, 176, 196, 38, '#dfe6ff').rect(34, 208, 196, 10, '#7a4a2e').rect(226, 164, 11, 62, '#7a4a2e').disc(231, 162, 8, '#b9784a');
      kit.disc(70, 168, 27, '#ffffff', 13).disc(74, 172, 24, '#dfe6ff', 9).rect(104, 164, 122, 40, '#4e63b8').disc(150, 166, 48, '#4e63b8', 13).disc(146, 163, 42, '#7f97ee', 8);
      for (let x = 108; x < 224; x += 16) kit.rect(x, 172, 8, 32, '#6b80dc');
      // The night stand
      kit.rect(420, 182, 58, 44, '#7a4a2e').rect(420, 182, 58, 3, '#b9784a').rect(426, 194, 46, 12, '#8f5a38').disc(449, 200, 2, '#ffd84a').rect(460, 150, 3, 32, '#c9a45a').shape([[448, 132], [475, 132], [482, 154], [441, 154]], '#ffd98a').disc(461, 158, 34, 'rgb(255 217 138 / 0.1)');
      for (let i = 0; i < 4; i++) kit.rect(496, 220 - i * 6, 40 - i * 3, 6, ['#c93a3f', '#36a9c9', '#e0a82a', '#5cc47a'][i]).rect(497, 222 - i * 6, 34, 2, '#fff6e0');
    },
    live(kit, time) {
      kit.rect(424, 168, 26, 14, '#15112a').text('8H32', 430, 173, time % 80 < 60 ? '#7dffb0' : '#1f7a4a');
      for (let i = 0; i < 3; i++) {
        const t = ((time + i * 60) % 180) / 180;
        kit.pen.globalAlpha = Math.min(1, (1 - t) * 2);
        kit.text('Z', 84 + t * 34 + Math.sin(t * 9) * 5, 146 - t * 60, '#dfe6ff', 1 + Math.floor(t * 4));
        kit.pen.globalAlpha = 1;
      }
    },
    floor: (x, depth, y) => {
      const u = (x - WORLD / 2) / 210;
      const rug = u * u + ((depth - 0.52) / 0.5) ** 2;
      if (rug < 1) return rug > 0.86 ? '#ffd98a' : rug > 0.6 && rug < 0.68 ? '#dfe6ff' : (x + y) % 6 < 3 ? '#6a4aa0' : '#5f4294';
      return (y - FLOOR) % 8 === 0 || (x + 700 + Math.floor((y - FLOOR) / 8) * 23) % 58 === 0 ? '#2c1c30' : '#4a3040';
    },
  },
  // Every other Thursday
  2023: {
    name: 'Live, on a Thursday',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#050a1e', '#0a1c4a', '#103a86']);
    },
    far(kit) {
      // The city, on a very large screen
      kit.rect(40, 62, 480, 122, '#0b1230').fade(44, 66, 472, 114, ['#ff9e5c', '#ff6a5c', '#a83a7a', '#4a2a78']);
      const part = new Kit(472, 114);
      blocks(part, 114, 20, 74, '#2a1c54', '#20143f', ['#ffd98a', '#ff9e5c'], 0.4, 77);
      kit.pen.drawImage(part.picture, 44, 66);
      for (let y = 66; y < 180; y += 3) kit.rect(44, y, 472, 1, 'rgb(5 10 30 / 0.28)');
      for (let x = 160; x < 500; x += 118) kit.rect(x, 62, 3, 122, '#0b1230');
    },
    near(kit) {
      // Spots, and the desk of the show
      kit.rect(0, 30, kit.width, 4, '#2c3a66').rect(0, 40, kit.width, 2, '#2c3a66');
      for (let x = 6; x < kit.width; x += 12) kit.line(x, 40, x + 6, 32, '#2c3a66');
      for (let x = 34; x < kit.width; x += 72) kit.shape([[x, 42], [x + 16, 42], [x + 19, 56], [x - 3, 56]], '#131a36').rect(x - 2, 56, 20, 3, '#fff6dc');
      kit.shape([[186, 186], [374, 186], [360, 226], [200, 226]], '#152a5c').rect(180, 181, 200, 6, '#e6ecff').rect(180, 187, 200, 2, '#7f97d6').rect(222, 197, 116, 18, '#e0263f').text('WHERE TO INVEST', 251, 204, '#ffffff');
      // The camera
      kit.rect(480, 158, 44, 24, '#131a36').rect(480, 158, 44, 2, '#4a5a90').rect(468, 163, 12, 14, '#23305c').rect(465, 165, 3, 10, '#7fd0ff').rect(500, 182, 5, 26, '#4a5a90').line(502, 206, 486, 225, '#4a5a90', 3).line(502, 206, 518, 225, '#4a5a90', 3);
    },
    live(kit, time) {
      if (time % 60 < 40) kit.disc(518, 153, 2, '#ff3a4a');
      kit.rect(46, 70, 32, 11, '#e0263f').text('LIVE', 55, 73, '#ffffff');
      kit.rect(40, 170, 480, 14, '#e0263f').rect(40, 170, 480, 1, '#ff8a94');
      const words = 'RESTAURANTS +55%   BARS +75%   BEER 300 L   GOALS REACHED 30.2%   STEPS -8%   NET WORTH +68.5%   ';
      const length = words.length * 4;
      const start = 44 - ((time * 0.6) % length);
      kit.pen.save();
      kit.pen.beginPath();
      kit.pen.rect(40, 170, 480, 14);
      kit.pen.clip();
      for (let x = start; x < 520; x += length) kit.text(words, x, 175, '#ffffff');
      kit.pen.restore();
      // Lights that follow
      for (let i = 0; i < 4; i++) {
        const swing = Math.sin(time / 60 + i * 1.4) * 40;
        kit.pen.globalAlpha = 0.09;
        kit.shape([[34 + i * 144, 59], [50 + i * 144, 59], [100 + i * 144 + swing, 226], [-10 + i * 144 + swing, 226]], '#bcd8ff');
        kit.pen.globalAlpha = 1;
      }
    },
    floor: (x, depth, y) => {
      const line = Math.abs(((x - WORLD / 2) / (0.6 + depth * 0.6)) % 60) < 1.4;
      return line || (y - FLOOR) % 12 === 0 ? '#3f7fe0' : grain(x, y) < 0.4 - Math.abs(x - WORLD / 2) / 420 ? '#1c3f8c' : '#0c1f50';
    },
  },
  // Two weeks in New York, and one book
  2024: {
    name: 'A roof in New York',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#2a1650', '#6a2a7a', '#d9486c', '#ff8f5a', '#ffd27a']);
      kit.disc(166, 150, 32, '#fff0c0');
      for (let i = 0; i < 12; i++) kit.disc(noise(i, 1) * kit.width, 60 + noise(i, 2) * 80, 20 + noise(i, 4) * 30, pick(['#b83a74', '#ff7a62', '#8a3080'], i), 2 + noise(i, 3) * 3);
    },
    far(kit) {
      blocks(kit, 226, 40, 84, '#7a2f6a', '#642458', ['#ffb668'], 0.25, 4);
      // The two that everybody knows
      const wall = '#4a1f58';
      kit.rect(300, 108, 34, 118, wall).rect(305, 96, 24, 12, wall).rect(310, 84, 14, 12, wall).rect(314, 72, 6, 12, wall).rect(316, 50, 2, 22, wall);
      kit.rect(420, 118, 26, 108, wall).shape([[420, 118], [446, 118], [433, 70]], wall).rect(432, 52, 2, 20, wall).disc(433, 104, 9, '#642458', 8);
      blocks(kit, 226, 20, 62, '#3a1a4c', '#2c1240', ['#ffd98a', '#ff9e5c'], 0.4, 61);
    },
    near(kit) {
      // The water tower
      const wood = '#5a2c34';
      for (const x of [52, 74, 96]) kit.rect(x, 172, 4, 54, '#24102e');
      kit.line(54, 176, 98, 222, '#24102e', 2).line(98, 176, 54, 222, '#24102e', 2).rect(46, 122, 60, 50, wood);
      for (let x = 46; x < 106; x += 6) kit.rect(x, 122, 1, 50, '#3f1c28');
      kit.rect(46, 122, 8, 50, '#8a4a48').rect(46, 134, 60, 2, '#24102e').rect(46, 158, 60, 2, '#24102e').shape([[40, 122], [112, 122], [76, 96]], '#33163a');
      // Bricks, a door, and wires for the birds
      kit.rect(430, 134, 130, 92, '#8a3a44').rect(426, 130, 134, 6, '#c25f58');
      for (let y = 138; y < 226; y += 6) for (let x = 430 + (y % 12 ? 0 : 6); x < 560; x += 12) kit.rect(x, y, 11, 5, noise(x, y) > 0.6 ? '#9c4650' : '#7c323e');
      kit.rect(476, 164, 36, 62, '#2f5a6a').rect(476, 164, 36, 2, '#5b94a0').rect(504, 194, 3, 5, '#ffd98a').rect(484, 150, 20, 6, '#ffe9a8');
      kit.rect(0, 212, 430, 14, '#5a2438').rect(0, 210, 430, 3, '#b0505a').rect(262, 112, 4, 100, '#24102e').rect(246, 118, 36, 3, '#24102e');
      for (let x = 106; x < 430; x++) kit.dot(x, 120 + Math.sin(((x - 106) / 159) * Math.PI) ** 2 * 11, '#24102e').dot(x, 128 + Math.sin(((x - 106) / 159) * Math.PI) ** 2 * 11, '#24102e');
    },
    live(kit, time) {
      for (let i = 0; i < 9; i++) {
        const x = 122 + i * 34 + (i > 4 ? 12 : 0);
        const y = 120 + Math.sin(((x - 106) / 159) * Math.PI) ** 2 * 11 - 3;
        const look = Math.sin(time / 50 + i * 2.4) > 0 ? 1 : -1;
        crow(kit, x, y - (Math.sin(time / 17 + i * 5) > 0.93 ? 2 : 0), look, 0);
      }
      const x = ((time * 0.9) % 800) - 100;
      crow(kit, x, 84 + Math.sin(time / 40) * 9, 1, Math.sin(time / 5));
      crow(kit, x - 34, 96 + Math.sin(time / 37) * 7, 1, Math.sin(time / 5 + 1));
    },
    floor: (x, depth, y) => (depth < 0.08 ? '#33163a' : noise(x, y) > 0.9 ? '#8a4a58' : noise(x, y) < 0.12 ? '#432038' : grain(x, y) < 0.5 - depth * 0.5 ? '#6e3448' : '#5c2a40'),
  },
  // Seventy-eight days of music, under water
  2025: {
    name: 'Under the music',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#7ff0f0', '#2cc4e0', '#1488c8', '#0f4f9c', '#0c2f70']);
    },
    far(kit) {
      kit.ridge((x) => 178 + Math.sin(x / 40) * 13 + Math.sin(x / 13) * 4, 226, '#0d4a8c');
      kit.ridge((x) => 196 + Math.sin(x / 27 + 3) * 9 + Math.sin(x / 8) * 2, 226, '#0b3c78');
      for (let i = 0; i < 12; i++) kit.disc(noise(i, 1) * kit.width, 196 + noise(i, 2) * 14, 8 + noise(i, 3) * 12, '#0b3c78', 10 + noise(i, 3) * 12);
    },
    near(kit) {
      const coral = (x: number, color: string, light: string, size: number) => {
        for (let i = 0; i < 6; i++) {
          const angle = -Math.PI / 2 + (i - 2.5) * 0.3;
          const long = size * (0.75 + noise(x, i) * 0.4);
          for (let k = 0; k < long; k++) kit.rect(x + Math.cos(angle) * k + Math.sin(k / 6 + i) * 2, 226 + Math.sin(angle) * k, 5 - (k / long) * 2, 2, color);
          kit.disc(x + Math.cos(angle) * long + 1, 226 + Math.sin(angle) * long, 3, light);
        }
      };
      coral(38, '#ff5f8a', '#ffb0c4', 52);
      coral(84, '#ffa53a', '#ffe09a', 34);
      coral(500, '#a86af0', '#dcb8ff', 56);
      coral(544, '#ff5f8a', '#ffb0c4', 36);
      kit.ridge((x) => 221 + Math.sin(x / 9) * 2, 226, '#e8d6a0');
    },
    sway(kit, time) {
      for (let i = 0; i < 6; i++) {
        const x = 30 + i * 100 + Math.sin(time / 90 + i) * 22;
        kit.pen.globalAlpha = 0.13;
        kit.shape([[x, 0], [x + 26, 0], [x - 40, 226], [x - 96, 226]], '#e6ffff');
        kit.pen.globalAlpha = 1;
      }
      for (let i = 0; i < 9; i++) {
        const way = i % 2 ? 1 : -1;
        const x = (((noise(i, 1) * 640 + time * (0.35 + noise(i, 2) * 0.4)) % 640) - 40) * way + (way < 0 ? 560 : 0);
        const y = 70 + noise(i, 3) * 100 + Math.sin(time / 30 + i) * 3;
        const [body, fin] = pick([['#ffd84a', '#f29a2a'], ['#ff7a5c', '#ffffff'], ['#7df0ff', '#ffffff']], i);
        kit.disc(x, y, 7, body, 4).shape([[x - way * 6, y], [x - way * 12, y - 4], [x - way * 12, y + 4]], fin).dot(x + way * 4, y - 1, '#0c1f50').rect(x, y - 3, 2, 7, fin);
      }
    },
    live(kit, time) {
      // The bars of the sound
      for (let i = 0; i < 26; i++) {
        const tall = 10 + Math.abs(Math.sin(time / 13 + i * 0.7) * Math.sin(time / 29 + i * 1.9)) * 62;
        for (let y = 0; y < tall; y += 5) kit.rect(126 + i * 12, 219 - y, 9, 4, y > 48 ? '#ff7ab0' : y > 28 ? '#ffe27a' : '#8df7e0');
      }
      for (let i = 0; i < 26; i++) {
        const y = 226 - ((noise(i, 2) * 240 + time * (0.5 + noise(i, 3))) % 240);
        const x = noise(i, 1) * 560 + Math.sin(time / 20 + i) * 4;
        const size = 1 + noise(i, 5) * 3.6;
        kit.disc(x, y, size, 'rgb(200 250 255 / 0.4)').dot(x - 1, y - 1, '#ffffff');
      }
    },
    floor: (x, depth, y) => {
      const ripple = Math.sin(x / 9 + Math.sin(y / 3) * 2) + Math.sin(y / 2.2 + x / 31);
      return ripple > 1.25 ? '#fff6cc' : noise(x, y) > 0.95 ? '#b99a5c' : grain(x, y) < depth * 0.5 ? '#d3b878' : '#e8d29a';
    },
  },
  // Nothing has been written there
  0: {
    name: 'No data yet',
    sky(kit) {
      kit.fade(0, 0, kit.width, 226, ['#03020c', '#0b0726', '#2a0f52', '#8a1f80']);
      for (let i = 0; i < 90; i++) kit.dot(noise(i, 1) * kit.width, noise(i, 2) * 190, i % 3 ? '#ffffff' : '#3dfcff');
    },
    far(kit) {
      kit.disc(280, 172, 62, '#ff3f9f', 62);
      for (let y = 118; y < 226; y += 7) {
        const half = Math.sqrt(62 ** 2 - Math.min(62, Math.abs(y - 172)) ** 2);
        kit.rect(280 - half, y, half * 2 + 1, 1 + (y - 112) / 22, '#4a1666');
      }
      kit.ridge((x) => 212 - Math.abs(Math.sin(x / 29) * 24) - noise(Math.floor(x / 7)) * 8, 226, '#0b0726');
    },
    live(kit, time) {
      for (let i = 0; i < 7; i++) {
        const x = 40 + i * 78;
        const y = 104 + Math.sin(time / 40 + i) * 12;
        kit.text('?', x, y, i % 2 ? '#3dfcff' : '#ff3f9f', 5);
      }
      if (time % 90 < 9) kit.rect(0, noise(Math.floor(time / 3)) * 220, 560, 3, '#3dfcff').rect(noise(Math.floor(time / 3), 2) * 400, noise(Math.floor(time / 3), 3) * 200, 130, 9, 'rgb(255 63 159 / 0.5)');
    },
    floor: (x, depth, y) => {
      const at = Math.abs(((x - WORLD / 2) / (0.35 + depth)) % 34);
      return at < 1.6 || [0, 3, 8, 15, 24, 35, 48].includes(y - FLOOR) ? '#3dfcff' : '#0b0726';
    },
  },
};

export interface Stage {
  name: string;
  /** Draws what is behind the fighters. The pen is moved so that `top` rows are cut off. */
  draw(pen: CanvasRenderingContext2D, camera: number, width: number, top: number, time: number): void;
}

const built = new Map<number, Stage>();

export function stageOf(year: number): Stage {
  let stage = built.get(year);
  if (!stage) built.set(year, (stage = build(PLANS[year] ?? PLANS[0])));
  return stage;
}

function build(plan: Plan): Stage {
  const layer = (paint?: (kit: Kit) => void) => {
    if (!paint) return undefined;
    const kit = new Kit(WORLD, TALL);
    paint(kit);
    return kit.picture;
  };
  const sky = layer(plan.sky);
  const far = layer(plan.far);
  const near = layer(plan.near);
  const wet = new Kit(WORLD, TALL);

  const ground = new Kit(WORLD + SIDE * 2, TALL - FLOOR);
  for (let y = FLOOR; y < TALL; y++) {
    for (let x = -SIDE; x < WORLD + SIDE; x++) {
      ground.dot(x + SIDE, y - FLOOR, plan.floor(x, (y - FLOOR) / (TALL - FLOOR), y));
    }
  }

  const live = (paint: Plan['live'], pen: CanvasRenderingContext2D, at: number, top: number, time: number) => {
    if (!paint) return;
    paint(wet.clear(), time);
    pen.drawImage(wet.picture, at, -top);
  };

  return {
    name: plan.name,
    draw(pen, camera, width, top, time) {
      const at = (speed: number) => -Math.round(camera * speed);
      if (sky) pen.drawImage(sky, at(0.1), -top);
      // Things that move far away do so behind or in front of the far layer.
      if (far) pen.drawImage(far, at(0.35), -top);
      live(plan.sway, pen, at(0.35), top, time);
      if (near) pen.drawImage(near, -Math.round(camera), -top);
      live(plan.live, pen, -Math.round(camera), top, time);
      for (let row = 0; row < TALL - FLOOR; row++) {
        // The feet slide exactly as much as the fighters do.
        const speed = 1 + ((row - (GROUND - FLOOR)) / (TALL - FLOOR)) * 0.35;
        const shift = (camera - (WORLD - width) / 2) * speed + (WORLD - width) / 2;
        pen.drawImage(ground.picture, Math.round(shift) + SIDE, row, width, 1, 0, FLOOR + row - top, width, 1);
      }
    },
  };
}
