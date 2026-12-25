/** What was filmed in 2020. Each sequence is painted on 480 lines, as wide as the screen asks. */
import { clamp, mix, smooth } from '../engine';

export const LINES = 480;
export interface Shot {
  at: number;
  time: number;
  width: number;
  photos: Record<string, HTMLImageElement>;
}
type Pen = CanvasRenderingContext2D;
const ramp = (at: number, from: number, to: number) => smooth(clamp((at - from) / (to - from)));
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const box = (pen: Pen, color: string, x: number, y: number, w: number, h: number) => {
  pen.fillStyle = color;
  pen.fillRect(x, y, w, h);
};
const oval = (pen: Pen, color: string, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, 7);
  pen.fill();
};
const shape = (pen: Pen, color: string, points: number[][]) => {
  pen.fillStyle = color;
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.fill();
};
function fade(pen: Pen, w: number, stops: [number, string][]) {
  const wash = pen.createLinearGradient(0, 0, 0, LINES);
  for (const [at, color] of stops) wash.addColorStop(at, color);
  pen.fillStyle = wash;
  pen.fillRect(0, 0, w, LINES);
}

/** A photo filmed by hand: it fills the frame and drifts. `drift` goes from 0, its top, to 1. */
function still(pen: Pen, photo: HTMLImageElement | undefined, { width, time }: Shot, drift: number, close = 1.08) {
  if (!photo?.complete || !photo.naturalWidth) return box(pen, '#111', 0, 0, width, LINES);
  const scale = Math.max(width / photo.naturalWidth, LINES / photo.naturalHeight) * close;
  const [w, h] = [photo.naturalWidth * scale, photo.naturalHeight * scale];
  const [free, room] = [w - width, h - LINES];
  const x = free * (0.5 + Math.sin(time * 0.7) * 0.32);
  const y = room * clamp(mix(0.06, 0.94, drift) + Math.sin(time * 1.1) * 0.02);
  pen.drawImage(photo, -x, -y, w, h);
}

const COATS = ['#c33b3b', '#2f6fb3', '#e0b13c', '#3d8f5f', '#8a4fa8', '#444c5c', '#d97a3a', '#e8e2d6'];
function walker(pen: Pen, x: number, foot: number, tall: number, seed: number, step: number) {
  const coat = COATS[Math.floor(hash(seed) * COATS.length)];
  const stride = Math.sin(step) * tall * 0.1;
  pen.strokeStyle = hash(seed + 3) > 0.5 ? '#2b2f3d' : '#4b3b33';
  pen.lineWidth = tall * 0.085;
  pen.lineCap = 'round';
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(x + side * tall * 0.04, foot - tall * 0.45);
    pen.lineTo(x + side * stride, foot);
    pen.stroke();
  }
  pen.fillStyle = coat;
  pen.beginPath();
  pen.roundRect(x - tall * 0.14, foot - tall * 0.84, tall * 0.28, tall * 0.44, tall * 0.08);
  pen.fill();
  oval(pen, ['#e9b996', '#a5714d', '#f0cba8', '#6d4631'][Math.floor(hash(seed + 1) * 4)], x, foot - tall * 0.92, tall * 0.085);
  oval(pen, '#33241d', x, foot - tall * 0.965, tall * 0.088, tall * 0.055);
}

const SKINS = ['#e9b996', '#a5714d', '#f0cba8', '#6d4631'];
function caller(pen: Pen, x: number, y: number, w: number, h: number, seed: number, time: number, state: number) {
  pen.save();
  pen.beginPath();
  pen.rect(x, y, w, h);
  pen.clip();
  box(pen, ['#7fb7a8', '#e7a977', '#8d9fd6', '#d98a9b', '#d9c56b', '#88b06a'][seed % 6], x, y, w, h);
  const [cx, cy] = [x + w / 2 + Math.sin(time * 0.9 + seed * 2) * w * 0.02, y + h * 0.52];
  const s = Math.min(w, h);
  // A shelf, or a plant, behind
  if (seed % 2) for (let k = 0; k < 5; k++) box(pen, COATS[(k + seed) % 8], x + w * 0.06 + k * w * 0.045, y + h * 0.1, w * 0.035, h * 0.26);
  else for (let k = 0; k < 5; k++) oval(pen, '#2e6b45', x + w * 0.86, y + h * 0.4, w * 0.02, h * 0.2, (k - 2) * 0.5);
  if (state === 2) {
    // A cat took the seat.
    oval(pen, '#4a4038', cx, y + h * 1.02, s * 0.34, s * 0.4);
    oval(pen, '#4a4038', cx, cy, s * 0.24, s * 0.2);
    for (const side of [-1, 1]) {
      shape(pen, '#4a4038', [[cx + side * s * 0.22, cy - s * 0.02], [cx + side * s * 0.2, cy - s * 0.32], [cx + side * s * 0.05, cy - s * 0.17]]);
      oval(pen, '#d8e86a', cx + side * s * 0.09, cy - s * 0.02, s * 0.05, s * (Math.sin(time * 0.8) > 0.95 ? 0.005 : 0.05));
      oval(pen, '#111', cx + side * s * 0.09, cy - s * 0.02, s * 0.014, s * 0.04);
    }
    oval(pen, '#e39a9a', cx, cy + s * 0.07, s * 0.025, s * 0.018);
  } else {
    pen.fillStyle = COATS[(seed * 3) % 8];
    pen.beginPath();
    pen.roundRect(cx - s * 0.36, y + h * 0.82, s * 0.72, s * 0.5, s * 0.16);
    pen.fill();
    const skin = SKINS[seed % 4];
    box(pen, skin, cx - s * 0.08, cy, s * 0.16, s * 0.34);
    oval(pen, skin, cx, cy - s * 0.04, s * 0.2, s * 0.25);
    oval(pen, seed % 3 ? '#2d211b' : '#a9743a', cx, cy - s * 0.23, s * 0.22, s * 0.12);
    if (seed % 3 === 1) for (const side of [-1, 1]) oval(pen, '#2d211b', cx + side * s * 0.19, cy - s * 0.04, s * 0.05, s * 0.2);
    for (const side of [-1, 1]) oval(pen, '#1b1512', cx + side * s * 0.08, cy - s * 0.05, s * 0.022, s * (Math.sin(time * 1.3 + seed) > 0.96 ? 0.004 : 0.026));
    const talk = state === 1 ? 0.2 : Math.abs(Math.sin(time * 7 + seed * 1.9)) * (Math.sin(time * 0.6 + seed * 2.1) > 0.2 ? 1 : 0.1);
    oval(pen, '#7c2f2f', cx, cy + s * 0.09, s * 0.06, s * (0.008 + talk * 0.045));
    if (state === 1) {
      box(pen, 'rgb(0 0 0 / 0.55)', x, y, w, h);
      pen.strokeStyle = '#fff';
      pen.lineWidth = s * 0.03;
      pen.beginPath();
      pen.arc(cx, cy, s * 0.13, time * 5, time * 5 + 4.4);
      pen.stroke();
    }
  }
  pen.restore();
}

/** One caption of the video, in capitals */
function title(pen: Pen, text: string, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'center') {
  pen.font = `900 ${size}px 'Arial Narrow', Arial, sans-serif`;
  pen.textAlign = align;
  pen.textBaseline = 'middle';
  pen.fillStyle = 'rgb(0 0 0 / 0.55)';
  pen.fillText(text, x + size * 0.07, y + size * 0.07);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
const euros = (value: number) => Math.round(value).toLocaleString('en-US');

/** Someone in a leotard, who never gets tired. `beat` turns with the music. */
function dancer(pen: Pen, x: number, foot: number, tall: number, beat: number, suit: string, tights: string, skin: string) {
  const open = (1 - Math.cos(beat)) / 2;
  const hop = Math.abs(Math.sin(beat)) * tall * 0.07;
  const limb = (color: string, wide: number, points: number[][]) => {
    pen.strokeStyle = color;
    pen.lineWidth = wide * tall;
    pen.lineCap = pen.lineJoin = 'round';
    pen.beginPath();
    for (const [px, py] of points) pen.lineTo(x + px * tall, foot - hop - py * tall);
    pen.stroke();
  };
  for (const side of [-1, 1]) {
    const spread = mix(0.05, 0.27, open);
    limb(tights, 0.085, [[side * 0.06, 0.47], [side * mix(0.07, 0.19, open), 0.24], [side * spread, 0.03]]);
    limb('#fff', 0.1, [[side * spread, 0.09], [side * (spread + 0.05), 0.02]]);
    limb(skin, 0.055, [[side * 0.12, 0.77], [side * mix(0.2, 0.32, open), mix(0.6, 0.88, open)], [side * mix(0.2, 0.12, open), mix(0.44, 1.12, open)]]);
  }
  shape(pen, suit, [[-0.15, 0.8], [0.15, 0.8], [0.09, 0.6], [0.12, 0.44], [0, 0.38], [-0.12, 0.44], [-0.09, 0.6]].map(([px, py]) => [x + px * tall, foot - hop - py * tall]));
  limb('#ffe34d', 0.035, [[-0.09, 0.59], [0.09, 0.59]]);
  oval(pen, '#33241d', x, foot - hop - tall * 0.955, tall * 0.105, tall * 0.1);
  oval(pen, skin, x, foot - hop - tall * 0.92, tall * 0.082, tall * 0.09);
  limb('#ff3d7f', 0.03, [[-0.08, 0.96], [0.08, 0.96]]);
}

const BODY: ((pen: Pen, shot: Shot, at: number) => void)[] = [
  // A workout tape, as they were
  (pen, { time, width: w }, at) => {
    fade(pen, w, [[0, '#3a1c8c'], [0.55, '#e0489c'], [0.56, '#1d1250'], [1, '#3b1f86']]);
    for (let k = -14; k < 15; k++) shape(pen, '#ff6ad5', [[w / 2 + k * 30, 270], [w / 2 + k * 30 + 1.5, 270], [w / 2 + k * 96 + 4, LINES], [w / 2 + k * 96, LINES]]);
    for (let k = 0; k < 7; k++) box(pen, '#ff6ad5', 0, 270 + ((k + ((time * 0.8) % 1)) / 7) ** 2 * 210, w, 2.5);
    const wide = w > 420;
    const cx = w / 2;
    shape(pen, '#4fe3d2', [[cx + 60, 40], [cx + 230, 40], [cx + 145, 190]]);
    oval(pen, '#ffe34d', cx - 150, 105, 62);
    const beat = time * 6.4;
    const crew: [number, number, number, string, string, string][] = [[-0.36, 330, 190, '#39d0c0', '#ff9a3d', '#a5714d'], [0.36, 330, 190, '#ff9a3d', '#5a5cff', '#f0cba8'], [0, 372, 270, '#ff3d7f', '#39d0c0', '#e9b996']];
    for (const [side, foot, tall, suit, tights, skin] of crew) dancer(pen, cx + side * Math.min(w, 560) + (wide ? w * 0.06 : 0), foot - (wide ? 0 : 40), tall * (wide ? 1 : 0.86), beat + side, suit, tights, skin);
    title(pen, String(Math.round(246 * ramp(at, -0.1, 0.5))).padStart(3, '0'), w - 24, wide ? 98 : 116, 64, '#ffe34d', 'right');
    title(pen, 'OUT OF 260', w - 24, wide ? 142 : 158, 22, '#fff', 'right');
  },
  // The bathroom, seen from above
  (pen, { time, width: w }, at) => {
    box(pen, '#cfe3e6', 0, 0, w, LINES);
    for (let x = 0; x < w; x += 58) box(pen, '#a9c4ca', x, 0, 3, LINES);
    for (let y = 0; y < LINES; y += 58) box(pen, '#a9c4ca', 0, y, w, 3);
    const wide = w > 420;
    const [cx, cy, s] = [wide ? w * 0.6 : w / 2, wide ? 215 : 205, wide ? 1 : Math.min(1, w / 330)];
    pen.save();
    pen.translate(cx, cy);
    pen.scale(s, s);
    pen.fillStyle = 'rgb(0 0 0 / 0.25)';
    pen.beginPath();
    pen.roundRect(-140, -160, 300, 350, 34);
    pen.fill();
    pen.fillStyle = '#f2648c';
    pen.beginPath();
    pen.roundRect(-150, -172, 300, 350, 34);
    pen.fill();
    for (let k = 0; k < 9; k++) box(pen, 'rgb(120 20 60 / 0.25)', -128, 10 + k * 17, 256, 6);
    oval(pen, '#fff', 0, -76, 92, 80);
    const kilos = 58 + 2 * ramp(at, 0.05, 0.6) + Math.sin(time * 3) * 0.03;
    const angle = (kg: number) => ((kg - 60) / 5) * 1.25 - Math.PI / 2;
    // Where the needle should stop
    pen.strokeStyle = '#48c78a';
    pen.lineWidth = 13;
    pen.beginPath();
    pen.arc(0, -26, 104, angle(62), angle(63));
    pen.stroke();
    for (let kg = 56; kg <= 64; kg++) {
      const a = angle(kg);
      pen.strokeStyle = '#26303a';
      pen.lineWidth = 3;
      pen.beginPath();
      pen.moveTo(Math.cos(a) * 95, -26 + Math.sin(a) * 95);
      pen.lineTo(Math.cos(a) * 84, -26 + Math.sin(a) * 84);
      pen.stroke();
      if (kg % 2 === 0) {
        pen.font = '900 19px Arial, sans-serif';
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillStyle = '#26303a';
        pen.fillText(String(kg), Math.cos(a) * 68, -26 + Math.sin(a) * 68);
      }
    }
    pen.strokeStyle = '#e0243c';
    pen.lineWidth = 5;
    pen.beginPath();
    pen.moveTo(0, -26);
    pen.lineTo(Math.cos(angle(kilos)) * 92, -26 + Math.sin(angle(kilos)) * 92);
    pen.stroke();
    oval(pen, '#26303a', 0, -26, 9);
    // Two feet, that cannot keep still
    for (const side of [-1, 1]) {
      const wiggle = Math.sin(time * 5 + side) * 2;
      oval(pen, '#e9b996', side * 58, 118, 34, 66, side * 0.12);
      for (let k = 0; k < 5; k++) oval(pen, '#f3cbab', side * (36 + k * 12), 48 + k * k * 1.7 + wiggle * (k % 2 ? 1 : -1), 11 - k * 1.2);
    }
    pen.restore();
  },
  // The night, on a business channel
  (pen, { time, width: w }, at) => {
    fade(pen, w, [[0, '#101a4a'], [1, '#04061a']]);
    const wide = w > 420;
    const [left, right, top, floor] = [wide ? 40 : 16, w - (wide ? 40 : 16), wide ? 112 : 128, wide ? 240 : 262];
    for (let k = 0; k < 5; k++) box(pen, 'rgb(130 160 255 / 0.25)', left, top + ((floor - top) * k) / 4, right - left, 1.5);
    title(pen, 'SLEEP QUALITY', left, wide ? 82 : 98, wide ? 28 : 21, '#fff', 'left');
    title(pen, 'JAN', left, floor + 20, 18, '#9fb4ff', 'left');
    title(pen, 'DEC', right, floor + 20, 18, '#9fb4ff', 'right');
    // Only the shape is known: a crash, then a rise around the summer.
    const curve = (t: number) => (t < 0.24 ? mix(0.3, 0.92, smooth(t / 0.24)) : t < 0.42 ? 0.92 - Math.sin((t - 0.24) * 20) * 0.03 : mix(0.88, 0.2, smooth(clamp((t - 0.42) / 0.36)))) + Math.sin(t * 60) * 0.025;
    const drawn = ramp(at, -0.2, 0.5);
    pen.lineWidth = 6;
    pen.lineJoin = 'round';
    for (let i = 1; i <= 90 * drawn; i++) {
      const [a, b] = [(i - 1) / 90, i / 90];
      pen.strokeStyle = curve(b) > curve(a) + 0.002 ? '#ff4a5e' : '#5dff9b';
      pen.beginPath();
      pen.moveTo(mix(left, right, a), mix(top, floor, curve(a)));
      pen.lineTo(mix(left, right, b), mix(top, floor, curve(b)));
      pen.stroke();
    }
    const [x, y] = [mix(left, right, drawn), mix(top, floor, curve(drawn))];
    oval(pen, '#fff8c8', x, y - 26, 19);
    oval(pen, '#0c1440', x + 9, y - 31, 16);
    if (Math.sin(time * 3) > 0) title(pen, 'Z', x + 26, y - 50, 20, '#fff8c8');
    if (Math.sin(time * 3 + 1) > 0) title(pen, 'Z', x + 42, y - 66, 14, '#fff8c8');
  },
  // The bedroom, at three in the morning
  (pen, { time, width: w }, at) => {
    fade(pen, w, [[0, '#123018'], [0.7, '#2d6b3b'], [1, '#143a1e']]);
    const wide = w > 420;
    for (let i = -8; i < 9; i++) box(pen, 'rgb(160 255 180 / 0.07)', w / 2 + i * 52, 0, 12, LINES);
    // An ear on a pillow
    oval(pen, '#b9f5c4', w / 2, 450, Math.min(380, w * 0.7), 130);
    oval(pen, '#7fd293', w / 2 + 20, 400, 120, 92);
    oval(pen, '#5bab6e', w / 2 + 34, 398, 26, 36);
    oval(pen, '#7fd293', w / 2 + 38, 398, 14, 22);
    for (let k = 0; k < (wide ? 5 : 3); k++) {
      const own = time * (0.9 + k * 0.13) + k * 2.1;
      const big = k ? 0.35 + hash(k) * 0.35 : mix(0.7, wide ? 1.7 : 1.25, ramp(at, -0.3, 0.6));
      const [x, y] = [w / 2 + Math.sin(own) * w * (k ? 0.36 : 0.12), (k ? 120 : 170) + Math.sin(own * 1.7) * 52 + k * 14];
      pen.save();
      pen.translate(x, y);
      pen.scale(big * (Math.cos(own) > 0 ? 1 : -1), big);
      pen.strokeStyle = '#06140a';
      pen.lineCap = 'round';
      pen.lineWidth = 3;
      for (let leg = 0; leg < 6; leg++) {
        const lx = (leg - 2.5) * 9;
        pen.beginPath();
        pen.moveTo(lx * 0.4, 6);
        pen.lineTo(lx * 1.6, -12 + (leg % 3) * 3);
        pen.lineTo(lx * 2.1, 40 + Math.sin(time * 20 + leg) * 2);
        pen.stroke();
      }
      pen.fillStyle = 'rgb(215 255 225 / 0.55)';
      for (const side of [-1, 1]) {
        pen.beginPath();
        pen.ellipse(-12 + side * 8, -24, 34, 9, -0.6 + side * Math.sin(time * 70) * 0.5, 0, 7);
        pen.fill();
      }
      oval(pen, '#0a1e10', -26, 8, 32, 8, -0.28);
      oval(pen, '#0a1e10', 4, 0, 14, 12);
      oval(pen, '#0a1e10', 22, 4, 9);
      pen.lineWidth = 3.5;
      pen.beginPath();
      pen.moveTo(28, 7);
      pen.lineTo(52, 24);
      pen.stroke();
      pen.restore();
    }
  },
];

const RECEIPT: [string, number][] = [['RENT', 9238], ['BILLS', 7076], ['GROCERIES', 2755], ['RESTAURANTS', 2531], ['BARS', 1202]];
const OWNED: [string, number, string][] = [['STOCKS', 28591, '#36c275'], ['CASH', 24927, '#e8e2d6'], ['CRYPTO', 15650, '#ffb02e'], ['STARTUPS', 7040, '#ff5f7a'], ['ART', 4117, '#b48aff']];
const MONEY: ((pen: Pen, shot: Shot, at: number) => void)[] = [
  // The receipt of the year
  (pen, { time, width: w }, at) => {
    box(pen, '#3f5f58', 0, 0, w, LINES);
    for (let k = 0; k < 14; k++) box(pen, k % 2 ? '#38564f' : '#46685f', 0, ((k * 40 + time * 46) % 560) - 40, w, 36);
    const wide = w > 420;
    const [cx, half] = [wide ? w * 0.66 : w / 2, wide ? 158 : Math.min(158, w * 0.44)];
    const out = mix(-330, wide ? 26 : 100, ramp(at, -0.3, 0.45));
    pen.save();
    pen.translate(cx, out);
    pen.rotate(Math.sin(time * 1.3) * 0.012);
    const edge = Array.from({ length: 17 }, (_, i) => [half - (i * half) / 8, (wide ? 242 : 222) + (i % 2 ? 9 : 0)]);
    shape(pen, 'rgb(0 0 0 / 0.3)', [[-half + 9, 6], [half + 9, 6], ...edge.map(([x, y]) => [x + 9, y + 8])]);
    shape(pen, '#fdfbf2', [[-half, -20], [half, -20], ...edge]);
    pen.fillStyle = '#22242c';
    pen.textBaseline = 'middle';
    pen.font = '900 27px "Courier New", monospace';
    pen.textAlign = 'center';
    pen.fillText('THE YEAR 2020', 0, 30, half * 1.8);
    pen.font = `700 ${wide ? 23 : 15.5}px "Courier New", monospace`;
    RECEIPT.forEach(([name, value], i) => {
      const share = ramp(at, 0.05 + i * 0.09, 0.22 + i * 0.09);
      if (share <= 0) return;
      const y = 72 + i * (wide ? 35 : 31);
      if (name === 'GROCERIES') box(pen, '#ffe34d', -half + 8, y - (wide ? 17 : 15), (half * 2 - 16) * share, wide ? 32 : 29);
      pen.fillStyle = '#22242c';
      pen.textAlign = 'left';
      pen.fillText(name, -half + 16, y);
      pen.textAlign = 'right';
      pen.fillText(euros(value * share), half - 16, y);
    });
    pen.restore();
    // The till it comes from
    if (wide) box(pen, '#20242e', cx - half - 26, 0, half * 2 + 52, 30);
    else box(pen, '#20242e', 0, 0, w, 104);
  },
  // The news of March
  (pen, { time, width: w }, at) => {
    fade(pen, w, [[0, '#6d0f18'], [1, '#1c0306']]);
    const wide = w > 420;
    for (let k = 0; k < 9; k++) box(pen, 'rgb(255 120 120 / 0.14)', 0, k * 52 + ((time * 14) % 52), w, 2);
    const drop = ramp(at, -0.25, 0.4);
    const steps = [0, 0.05, 0.02, 0.12, 0.1, 0.36, 0.3, 0.62, 0.55, 1];
    const points = steps.map((value, i) => [mix(w * 0.06, w * 0.9, i / 9), mix(wide ? 112 : 142, wide ? 268 : 276, value)]);
    const shown = drop * 9;
    pen.lineJoin = 'round';
    pen.strokeStyle = '#fff';
    pen.lineWidth = 11;
    pen.beginPath();
    let [ex, ey, turn] = [points[0][0], points[0][1], 0];
    points.forEach(([x, y], i) => {
      if (i > shown + 1) return;
      const share = i > shown ? shown + 1 - i : 1;
      const [px, py] = points[Math.max(0, i - 1)];
      if (i) turn = Math.atan2(y - py, x - px);
      [ex, ey] = [mix(px, x, share), mix(py, y, share)];
      pen.lineTo(ex, ey);
    });
    pen.stroke();
    pen.save();
    pen.translate(ex, ey);
    pen.rotate(turn);
    shape(pen, '#fff', [[-10, -24], [30, 0], [-10, 24]]);
    pen.restore();
    const shake = drop > 0.97 ? Math.sin(time * 40) * 2.5 : 0;
    title(pen, '14,000', (wide ? w * 0.3 : w * 0.4) + shake, wide ? 212 : 240, wide ? 68 : 48, '#ffe34d');
    box(pen, '#c8101c', 0, wide ? 56 : 84, w, 38);
    const news = 'MARKETS FALL   •   LOCKDOWN IN FRANCE   •   ';
    pen.font = '900 24px Arial, sans-serif';
    const long = pen.measureText(news).width;
    for (let x = -((time * 90) % long); x < w; x += long) title(pen, news, x, wide ? 75 : 103, 24, '#fff', 'left');
  },
  // What is owned, as a program on business would show it
  (pen, { time, width: w }, at) => {
    fade(pen, w, [[0, '#173c9a'], [1, '#050b30']]);
    const wide = w > 420;
    for (let k = 0; k < 7; k++) {
      const x = ((k * 160 + time * 30) % (w + 320)) - 200;
      shape(pen, 'rgb(120 170 255 / 0.12)', [[x + 80, 0], [x + 150, 0], [x, LINES], [x - 70, LINES]]);
    }
    const total = mix(34655, 80325, ramp(at, -0.15, 0.4));
    const [left, top, room] = [wide ? w * 0.34 : 18, wide ? 106 : 142, wide ? 28 : 29];
    title(pen, `${euros(total)} €`, wide ? w - 30 : w - 18, wide ? 74 : 112, wide ? 50 : 44, '#ffe34d', 'right');
    const [tag, type] = wide ? [98, 19] : [58, 13];
    const most = w - left - (wide ? 40 : 8) - (wide ? 176 : 124);
    OWNED.forEach(([name, value, color], i) => {
      const share = ramp(at, -0.2 + i * 0.06, 0.08 + i * 0.06);
      const y = top + i * room;
      title(pen, name, left + tag, y + room * 0.4, type, '#fff', 'right');
      box(pen, 'rgb(0 0 0 / 0.35)', left + tag + 12, y + 5, (most * value * share) / 28591, room - 12);
      box(pen, color, left + tag + 9, y + 2, (most * value * share) / 28591, room - 12);
      title(pen, euros(value * share), left + tag + 16 + (most * value * share) / 28591, y + room * 0.4, type, '#fff', 'left');
    });
  },
  // A room of the museum
  (pen, { time, width: w }, at) => {
    fade(pen, w, [[0, '#f1eee6'], [0.72, '#ddd8cc'], [0.73, '#a27a52'], [1, '#7a5636']]);
    const wide = w > 420;
    const drift = Math.sin(time * 0.5) * 8 - ramp(at, -0.4, 0.8) * (wide ? 30 : 0);
    const frame = (x: number, y: number, fw: number, fh: number) => {
      box(pen, 'rgb(0 0 0 / 0.25)', x + 9, y + 11, fw, fh);
      box(pen, '#2a2622', x - 7, y - 7, fw + 14, fh + 14);
    };
    const s = wide ? 0.94 : w / 520;
    const [ax, ay, aw, ah] = [(wide ? w * 0.24 : w * 0.09) + drift, wide ? 62 : 128, 170 * s, 205 * s];
    frame(ax, ay, aw, ah);
    // Black, and the light that slides on it
    box(pen, '#0d0d10', ax, ay, aw, ah);
    for (let k = 0; k < 34; k++) {
      const shine = Math.max(0, Math.sin(k * 0.5 - time * 1.4)) ** 3;
      box(pen, `rgb(190 200 220 / ${(0.05 + shine * 0.5).toFixed(3)})`, ax, ay + (k * ah) / 34, aw, k % 7 === 3 ? 5 : 2);
    }
    // A face, flat and calm, on a flat color
    const [bx, by, bw, bh] = [ax + aw + 56 * s, ay + 20 * s, 190 * s, 160 * s];
    frame(bx, by, bw, bh);
    pen.save();
    pen.beginPath();
    pen.rect(bx, by, bw, bh);
    pen.clip();
    box(pen, '#f2a13b', bx, by, bw, bh);
    const [fx, fy] = [bx + bw * 0.55, by + bh * 0.56];
    oval(pen, '#2b1d18', fx, fy - 8 * s, 58 * s, 68 * s);
    box(pen, '#2b1d18', fx - 58 * s, fy, 116 * s, 90 * s);
    box(pen, '#e8b48e', fx - 15 * s, fy + 30 * s, 30 * s, 50 * s);
    oval(pen, '#f3c5a2', fx, fy, 41 * s, 52 * s);
    oval(pen, '#2b1d18', fx + 8 * s, fy - 42 * s, 44 * s, 20 * s, 0.2);
    for (const side of [-1, 1]) oval(pen, '#2b1d18', fx + side * 16 * s, fy - 4 * s, 6 * s, (Math.sin(time * 0.9) > 0.96 ? 0.6 : 3.4) * s);
    oval(pen, '#c23b3b', fx, fy + 26 * s, 12 * s, 4.4 * s);
    pen.restore();
  },
];
/** Sequences that follow each other in a scene, with the place where each one starts */
const reel = (cuts: number[], shots: ((pen: Pen, shot: Shot, at: number) => void)[]) => (pen: Pen, shot: Shot) => {
  const index = Math.max(0, cuts.findLastIndex((cut) => shot.at >= cut));
  shots[index](pen, shot, shot.at - cuts[index] - 0.25);
};

export const FOOTAGE: Record<string, (pen: Pen, shot: Shot) => void> = {
  cover(pen, { width: w, time }) {
    const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
    bars.forEach((color, i) => box(pen, color, Math.floor((i * w) / 7), 0, Math.ceil(w / 7) + 1, 330));
    ['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'].forEach((color, i) => box(pen, color, Math.floor((i * w) / 7), 330, Math.ceil(w / 7) + 1, 34));
    ['#00214c', '#fff', '#32006a', '#131313', '#090909', '#1d1d1d', '#131313'].forEach((color, i) => box(pen, color, Math.floor((i * w) / 7), 364, Math.ceil(w / 7) + 1, 116));
    box(pen, `rgb(0 0 0 / ${(0.05 + Math.sin(time * 9) * 0.03).toFixed(3)})`, 0, 0, w, LINES);
  },

  street(pen, { at, time, width: w }) {
    const empty = ramp(at, 1.05, 1.7);
    fade(pen, w, [[0, empty > 0.5 ? '#bcd3e6' : '#9db9d4'], [0.45, '#f1e4cf'], [0.46, '#7c7a78'], [1, '#54524f']]);
    const [cx, cy] = [w / 2 + Math.sin(time * 1.6) * 5, LINES * 0.44 + Math.sin(time * 3.2) * 3];
    const travel = at * 7 + time * 0.35;
    const spot = (x: number, y: number, z: number) => [cx + (x * 330) / z, cy + (y * 330) / z];
    const quad = (color: string, x: number, y0: number, y1: number, z0: number, z1: number) => shape(pen, color, [spot(x, y0, z0), spot(x, y0, z1), spot(x, y1, z1), spot(x, y1, z0)]);
    // Pavements, then the white dashes of the street
    for (const side of [-1, 1]) shape(pen, '#a7a29a', [spot(side * 0.95, 0.75, 0.4), spot(side * 0.95, 0.75, 30), spot(side * 1.6, 0.75, 30), spot(side * 1.6, 0.75, 0.4)]);
    for (let k = 14; k >= 0; k--) {
      const z = k * 1.6 + 1.6 - (travel % 1.6);
      if (z > 0.5) shape(pen, '#e8e4da', [spot(-0.035, 0.75, z), spot(0.035, 0.75, z), spot(0.035, 0.75, z + 0.7), spot(-0.035, 0.75, z + 0.7)]);
    }
    const LONG = 2.4;
    const first = Math.floor(travel / LONG);
    for (let k = 10; k >= 0; k--) {
      const z0 = Math.max(0.42, (first + k) * LONG - travel + 0.4);
      const z1 = (first + k + 1) * LONG - travel + 0.4;
      if (z1 < 0.5) continue;
      for (const side of [-1, 1]) {
        const seed = (first + k) * 2 + (side > 0 ? 1 : 0);
        const stone = ['#e6d3ae', '#dcc59b', '#eadcbf', '#d3bd98'][Math.floor(hash(seed) * 4)];
        const x = side * 1.6;
        const top = -2.1 - hash(seed + 9) * 0.5;
        quad(stone, x, top, 0.75, z0, z1);
        quad('#5d6a7c', x, top - 0.45, top, z0, z1);
        quad(side < 0 ? 'rgb(60 40 60 / 0.3)' : 'rgb(255 240 200 / 0.16)', x, top, 0.75, z0, z1);
        const start = (first + k) * LONG - travel + 0.4;
        for (let i = 0; i < 4; i++) {
          const a = start + 0.18 + i * 0.58;
          if (a < 0.45) continue;
          for (let j = 0; j < 4; j++) {
            const y = top + 0.18 + j * 0.56;
            quad(hash(seed + i * 5 + j * 11) > 0.72 && empty > 0.3 ? '#ffd98a' : '#5b6474', x, y, y + 0.36, a, a + 0.3);
            quad('#f7edd8', x, y + 0.36, y + 0.4, a - 0.04, a + 0.34);
          }
        }
        // Shops, open then shut
        quad(empty > 0.5 ? '#8d8f92' : COATS[Math.floor(hash(seed + 4) * 8)], x, 0.14, 0.75, Math.max(0.42, start + 0.1), z1 - 0.1);
        if (empty <= 0.5) quad('#fff1c4', x, 0.3, 0.7, Math.max(0.42, start + 0.25), z1 - 0.25);
        else for (let j = 0; j < 5; j++) quad('#74777b', x, 0.2 + j * 0.11, 0.22 + j * 0.11, Math.max(0.42, start + 0.1), z1 - 0.1);
      }
    }
    // The crowd goes home.
    const people = Array.from({ length: 46 }, (_, i) => {
      const pace = hash(i + 50) > 0.5 ? 0.45 : -0.5;
      const z = ((i * 0.41 - travel + time * pace) % 18 + 18) % 18 + 0.9;
      return { i, z, x: (hash(i + 7) - 0.5) * 2.7 };
    }).sort((a, b) => b.z - a.z);
    for (const { i, z, x } of people) {
      if (hash(i + 90) < empty * 1.05) continue;
      const [px, py] = spot(x, 0.75, z);
      walker(pen, px, py, 330 * 0.78 / z, i, time * 6 + i);
    }
    if (at > 1.7) {
      // Someone has to cross.
      const roll = time * 60 % (w + 120) - 60;
      pen.strokeStyle = '#8f7648';
      pen.lineWidth = 2;
      for (let k = 0; k < 9; k++) {
        pen.beginPath();
        pen.ellipse(roll, 408 - Math.abs(Math.sin(time * 4)) * 14, 24, 8 + k * 2, time * 3 + k * 0.7, 0, 7);
        pen.stroke();
      }
    }
  },

  call(pen, { at, time, width: w }) {
    box(pen, '#16181d', 0, 0, w, LINES);
    const many = w > 420 ? 3 : 2;
    const rows = w > 420 ? 3 : 4;
    const [tw, th] = [w / many, 400 / rows];
    for (let i = 0; i < many * rows; i++) {
      const share = ramp(at, -0.1 + hash(i) * 0.5, 0.15 + hash(i) * 0.5);
      if (share < 0.02) continue;
      const x = (i % many) * tw + 5;
      const y = 26 + Math.floor(i / many) * th + 5;
      caller(pen, x + (tw * (1 - share)) / 2, y + (th * (1 - share)) / 2, (tw - 10) * share, (th - 10) * share, i + 1, time, i === 5 ? 2 : i === 3 ? 1 : 0);
      if (Math.floor(time / 2.4) % (many * rows) === i) {
        pen.strokeStyle = '#6cff8d';
        pen.lineWidth = 4;
        pen.strokeRect(x, y, tw - 10, th - 10);
      }
    }
    box(pen, '#0c0d10', 0, 434, w, 46);
    ['#3b3f49', '#3b3f49', '#e0443b', '#3b3f49', '#3b3f49'].forEach((color, i) => oval(pen, color, w / 2 + (i - 2) * 46, 457, i === 2 ? 19 : 15));
  },

  races(pen, shot) {
    const { at, time, width: w } = shot;
    if (at > 1.45) return still(pen, shot.photos.marseille, shot, ramp(at, 1.4, 3.2), 1.25);
    box(pen, '#b48a5a', 0, 0, w, LINES);
    for (let i = 0; i < 90; i++) box(pen, i % 2 ? 'rgb(90 55 25 / 0.25)' : 'rgb(255 230 180 / 0.2)', hash(i) * w, hash(i + 200) * LINES, 5, 3);
    const many = w > 420 ? 4 : 3;
    const rows = 12 / many;
    const [bw, bh] = [Math.min(170, (w - 30) / many), 430 / rows];
    for (let i = 0; i < 12; i++) {
      const x = w / 2 + ((i % many) - (many - 1) / 2) * bw;
      const y = 24 + (Math.floor(i / many) + 0.5) * bh;
      pen.save();
      pen.translate(x, y);
      pen.rotate((hash(i + 5) - 0.5) * 0.16 + Math.sin(time * 1.6 + i) * 0.015);
      box(pen, 'rgb(0 0 0 / 0.3)', -bw * 0.43 + 5, -bh * 0.4 + 6, bw * 0.86, bh * 0.8);
      box(pen, '#fbf7ec', -bw * 0.43, -bh * 0.4, bw * 0.86, bh * 0.8);
      box(pen, ['#2f6fb3', '#c33b3b', '#3d8f5f', '#e08a2c'][i % 4], -bw * 0.43, -bh * 0.4, bw * 0.86, bh * 0.2);
      pen.fillStyle = '#fff';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.font = `bold ${bh * 0.13}px sans-serif`;
      pen.fillText('HALF-MARATHON', 0, -bh * 0.29, bw * 0.78);
      pen.fillStyle = '#1c1c22';
      pen.font = `900 ${bh * 0.46}px sans-serif`;
      pen.fillText(String(i + 1), 0, bh * 0.12);
      for (const side of [-1, 1]) oval(pen, '#9aa0a8', side * bw * 0.38, -bh * 0.34, 4);
      if (i < 11) {
        const hit = clamp((at - 0.25 - i * 0.055) / 0.07);
        if (hit > 0) {
          pen.rotate(-0.24 + hash(i) * 0.14);
          pen.scale(2.4 - 1.4 * hit, 2.4 - 1.4 * hit);
          pen.globalAlpha = hit;
          pen.strokeStyle = pen.fillStyle = '#c8201c';
          pen.lineWidth = 4;
          pen.strokeRect(-bw * 0.4, -bh * 0.13, bw * 0.8, bh * 0.27);
          pen.font = `900 ${bh * 0.19}px sans-serif`;
          pen.fillText('CANCELLED', 0, 2, bw * 0.72);
        }
      }
      pen.restore();
    }
  },

  ghost(pen, { at, time, width: w }) {
    // Filmed in the dark, with the green eye of the camera
    fade(pen, w, [[0, '#0a1a0e'], [0.62, '#1c4527'], [0.63, '#12301a'], [1, '#0a1a0d']]);
    const [cx, y] = [w / 2, 300];
    const glow = pen.createRadialGradient(cx, 210, 20, cx, 210, 330);
    glow.addColorStop(0, 'rgb(150 255 170 / 0.5)');
    glow.addColorStop(1, 'rgb(150 255 170 / 0)');
    pen.fillStyle = glow;
    pen.fillRect(0, 0, w, LINES);
    // The door at the end, and the wallpaper
    for (let i = -8; i < 9; i++) box(pen, 'rgb(160 255 180 / 0.06)', cx + i * 52, 0, 14, y);
    box(pen, '#071009', cx + 130, 70, 110, y - 70);
    box(pen, '#1e3f27', cx + 138, 78, 94, y - 78);
    oval(pen, '#9dffb0', cx + 222, 190, 4);
    box(pen, '#0a1a0d', cx - 250, 100, 120, 90);
    box(pen, '#2f6b3e', cx - 243, 107, 106, 76);
    const near = 1 + ramp(at, 0.2, 1.4) * 0.75 + Math.sin(time * 0.8) * 0.012;
    pen.save();
    pen.translate(cx + Math.sin(time * 0.5) * 12 - 20, 400);
    pen.scale(near, near);
    pen.fillStyle = '#d5ffdc';
    pen.beginPath();
    pen.moveTo(-88, 60);
    pen.bezierCurveTo(-96, -60, -72, -120, -46, -166);
    pen.bezierCurveTo(-38, -236, 38, -236, 46, -166);
    pen.bezierCurveTo(72, -120, 96, -60, 88, 60);
    for (let i = 0; i <= 8; i++) pen.lineTo(88 - i * 22, 60 + (i % 2 ? 9 : -4) + Math.sin(time * 1.4 + i) * 2);
    pen.fill();
    pen.strokeStyle = 'rgb(20 70 35 / 0.45)';
    pen.lineWidth = 4;
    for (const x of [-50, -24, 4, 30, 56]) {
      pen.beginPath();
      pen.moveTo(x * 0.55, -140);
      pen.quadraticCurveTo(x * 0.8 + Math.sin(time + x) * 3, -40, x, 56);
      pen.stroke();
    }
    for (const side of [-1, 1]) oval(pen, '#04110a', side * 16, -176, 8, 11);
    pen.restore();
    for (let i = 0; i < 26; i++) oval(pen, 'rgb(190 255 200 / 0.5)', ((hash(i) * w + time * 9 * hash(i + 4)) % w), (hash(i + 30) * LINES - time * 7 * hash(i + 8) + LINES * 9) % LINES, 1.6);
  },

  body: reel([-0.5, 1.1, 2.3, 3.48], BODY),
  money: reel([-0.5, 1.15, 2.35, 3.52], MONEY),

  octopus(pen, { at, time, width: w }) {
    fade(pen, w, [[0, '#2fb3c4'], [0.5, '#0f6d8e'], [1, '#062c46']]);
    for (let i = 0; i < 6; i++) {
      const x = w * (i / 5) + Math.sin(time * 0.4 + i) * 40;
      shape(pen, 'rgb(200 255 250 / 0.09)', [[x, 0], [x + 46, 0], [x - 60, LINES], [x - 190, LINES]]);
    }
    for (let i = 0; i < 12; i++) {
      const x = (i / 11) * w;
      pen.strokeStyle = i % 2 ? '#1f6b4d' : '#7a6a2c';
      pen.lineWidth = 12;
      pen.beginPath();
      for (let y = 0; y <= 10; y++) pen.lineTo(x + Math.sin(time * 1.1 + i + y * 0.5) * y * 3, LINES + 10 - y * (18 + hash(i) * 16));
      pen.stroke();
    }
    const [cx, cy] = [w * (w > 420 ? 0.62 : 0.5) + Math.sin(time * 0.6) * 26, 205 + Math.sin(time * 0.9) * 12];
    const s = Math.min(1.15, w / 430) * mix(0.8, 1.25, ramp(at, 0, 1.2));
    pen.save();
    pen.translate(cx, cy);
    pen.scale(s, s);
    for (const layer of [0, 1]) {
      for (let k = layer; k < 8; k += 2) {
        const side = (k - 3.5) / 3.5;
        for (let i = 0; i < 26; i++) {
          const t = i / 25;
          const wave = Math.sin(time * 2 - t * 5 + k * 1.3) * 26 * t;
          const x = side * (34 + t * 150) + wave * 0.6;
          const y = 46 + Math.sin(t * 2.6) * (120 - Math.abs(side) * 74) + wave;
          oval(pen, layer ? '#e0623f' : '#b8432f', x, y, 17 * (1 - t) + 3);
          if (layer && i % 3 === 0) oval(pen, '#ffc7a0', x, y + 8 * (1 - t), 4.5 * (1 - t) + 1);
        }
      }
    }
    oval(pen, '#e0623f', 0, -34, 66, 82);
    oval(pen, '#ef7f55', -16, -60, 34, 42);
    oval(pen, '#e0623f', 0, 32, 54, 34);
    for (const side of [-1, 1]) {
      oval(pen, '#f6d9b0', side * 30, 18, 17);
      oval(pen, '#1a1016', side * 30 + Math.sin(time * 0.6) * 4, 18, 13, 5);
    }
    pen.restore();
    for (let i = 0; i < 22; i++) {
      pen.strokeStyle = 'rgb(220 255 255 / 0.7)';
      pen.lineWidth = 1.6;
      pen.beginPath();
      pen.arc(hash(i) * w + Math.sin(time * 2 + i) * 8, LINES - ((hash(i + 9) * LINES + time * (30 + hash(i) * 50)) % (LINES + 20)), 2 + hash(i + 2) * 5, 0, 7);
      pen.stroke();
    }
  },

  music(pen, { time, at, width: w }) {
    box(pen, '#7a4a2b', 0, 0, w, LINES);
    for (let i = 0; i < 24; i++) box(pen, i % 2 ? '#6e4125' : '#835234', 0, i * 20, w, 9);
    const r = Math.min(200, w * 0.44);
    const [cx, cy] = [w / 2 + (w > 420 ? w * 0.17 : 0), w > 420 ? 225 : 180];
    pen.fillStyle = '#d8d2c4';
    pen.beginPath();
    pen.roundRect(cx - r * 1.2, cy - r * 1.12, r * 2.55, r * 2.24, 18);
    pen.fill();
    oval(pen, '#141317', cx, cy, r);
    pen.save();
    pen.translate(cx, cy);
    pen.strokeStyle = 'rgb(255 255 255 / 0.1)';
    pen.lineWidth = 1.5;
    for (let k = 0; k < 13; k++) {
      pen.beginPath();
      pen.arc(0, 0, r * (0.46 + k * 0.04), 0, 7);
      pen.stroke();
    }
    for (const turn of [0.6, 3.74]) {
      pen.fillStyle = 'rgb(255 255 255 / 0.1)';
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.arc(0, 0, r * 0.98, turn, turn + 0.42);
      pen.fill();
    }
    // The label is an apple: "pomme", in French.
    pen.rotate(time * 3.4);
    oval(pen, '#f4e8c8', 0, 0, r * 0.4);
    for (const side of [-1, 1]) oval(pen, '#d3342c', side * r * 0.1, r * 0.03, r * 0.16, r * 0.2);
    oval(pen, '#f28b72', -r * 0.15, -r * 0.04, r * 0.035, r * 0.07, 0.4);
    pen.strokeStyle = '#5a3a1e';
    pen.lineWidth = r * 0.03;
    pen.beginPath();
    pen.moveTo(0, -r * 0.12);
    pen.quadraticCurveTo(r * 0.02, -r * 0.22, r * 0.06, -r * 0.27);
    pen.stroke();
    oval(pen, '#4d9a45', r * 0.13, -r * 0.24, r * 0.09, r * 0.04, -0.5);
    pen.restore();
    oval(pen, '#c9c9cf', cx, cy, 5);
    // The arm walks to the middle as the page scrolls.
    pen.save();
    pen.translate(cx + r * 1.12, cy - r * 0.86);
    pen.rotate(mix(0.12, 0.5, clamp(at / 2.2)) + Math.sin(time * 3.4) * 0.006);
    box(pen, '#efeff2', -5, 0, 10, r * 1.35);
    box(pen, '#2b2b31', -11, r * 1.3, 22, r * 0.2);
    oval(pen, '#8d8d96', 0, 0, 22);
    pen.restore();
  },

  trips(pen, shot) {
    const { at } = shot;
    const reel = ['castle', 'stairs', 'roofs', 'circle', 'night'];
    const part = clamp(at / 3.1, 0, 0.9999) * reel.length;
    still(pen, shot.photos[reel[Math.floor(part)]], shot, part % 1);
  },

  house(pen, shot) {
    still(pen, shot.at < 1.5 ? shot.photos.rubble : shot.photos.car, shot, shot.at < 1.5 ? ramp(shot.at, -0.2, 1.5) : ramp(shot.at, 1.5, 2.6));
  },

  snowball(pen, { at, time, width: w }) {
    fade(pen, w, [[0, '#7db6e8'], [0.7, '#dcefff'], [1, '#fff']]);
    const roll = at * 520 + time * 40;
    for (let layer = 0; layer < 2; layer++) {
      pen.fillStyle = layer ? '#a9c4de' : '#c4d9ec';
      pen.beginPath();
      pen.moveTo(0, LINES);
      for (let i = 0; i <= 24; i++) {
        const n = i + Math.floor((roll * (0.1 + layer * 0.1)) / 60);
        const x = i * 60 - ((roll * (0.1 + layer * 0.1)) % 60);
        pen.lineTo(x, 180 + layer * 60 - hash(n + layer * 50) * 110);
      }
      pen.lineTo(w, LINES);
      pen.fill();
    }
    const slope = (x: number) => (w > 420 ? 350 : 270) + (x - w / 2) * 0.24;
    shape(pen, '#f7fbff', [[0, slope(0)], [w, slope(w)], [w, LINES], [0, LINES]]);
    for (let i = 0; i < 9; i++) {
      const x = ((i * 130 - roll) % 1170 + 1170) % 1170 - 100;
      const y = slope(x) + 4;
      box(pen, '#6b4a30', x - 4, y - 14, 8, 16);
      for (let k = 0; k < 3; k++) shape(pen, k % 2 ? '#2f6d50' : '#255a42', [[x - 26 + k * 6, y - 10 - k * 20], [x + 26 - k * 6, y - 10 - k * 20], [x, y - 48 - k * 20]]);
    }
    const r = mix(14, Math.min(150, w * 0.32), ramp(at, 0.2, 2.6));
    const x = w * (w > 420 ? 0.66 : 0.5);
    const y = slope(x) - r * 0.96;
    shape(pen, '#dbe8f5', [[0, slope(0) + 8], [x, slope(x) + 2], [x, slope(x) + 9], [0, slope(0) + 26]]);
    oval(pen, '#fff', x, y, r);
    pen.save();
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.clip();
    pen.translate(x, y);
    oval(pen, '#c9dcf0', r * 0.28, r * 0.32, r * 1.05);
    oval(pen, '#fff', -r * 0.14, -r * 0.16, r * 0.95);
    pen.rotate(roll / Math.max(40, r));
    // What it picked up on the way
    ['#c33b3b', '#f0b429', '#2f6fb3', '#3d8f5f', '#8a4fa8'].forEach((color, i) => {
      pen.save();
      pen.rotate(i * 1.26);
      box(pen, color, r * 0.5, -r * 0.05, r * 0.26, r * 0.17);
      box(pen, '#fff', r * 0.53, -r * 0.01, r * 0.2, r * 0.02);
      box(pen, '#fff', r * 0.53, r * 0.04, r * 0.14, r * 0.02);
      pen.restore();
    });
    pen.restore();
    for (let i = 0; i < 60; i++) oval(pen, '#fff', ((hash(i) * w - time * (30 + hash(i) * 60)) % w + w) % w, (hash(i + 70) * LINES + time * (40 + hash(i + 3) * 60)) % LINES, 1.2 + hash(i + 5) * 2.6);
  },

  end(pen, { width: w }) {
    box(pen, '#1322c9', 0, 0, w, LINES);
  },
};
