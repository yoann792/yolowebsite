/** What plays on the console: one small game per chapter of the year. */
import { clamp, mix, smooth } from '../engine';
import { LAND } from '../2025/map';
import { H, W, type Ink, type Lcd, type Palette } from './lcd';

export interface Play {
  /** Position inside the scene, in screens */
  at: number;
  time: number;
  delta: number;
  /** Seconds since the visitor last pressed the screen */
  pressed: number;
}

export interface Game {
  palette: Palette;
  draw(lcd: Lcd, play: Play): void;
}

const number = (value: number) => Math.round(value).toLocaleString('en-US');
/** Goes from 0 to 1 between two positions. */
const ramp = (at: number, from: number, to: number) => smooth(clamp((at - from) / (to - from)));

/* The hero: cap, big nose, always in a hurry. Ink 0 is skin and shirt, 3 the outline. */
const BODY = [
  '...33333....',
  '..3111113...',
  '..311111333.',
  '..333333333.',
  '..32030300..',
  '..3003000003',
  '..300000333.',
  '...33333....',
  '..3222223...',
  '.322222223..',
  '.302222203..',
  '.303222303..',
];
const LEGS = {
  stand: ['...31113....', '...31313....', '...33.33....', '...333333...'],
  wide: ['..3111113...', '.3113.3113..', '3333...333..', '33......333.'],
  pass: ['...31113....', '...33113....', '....3333....', '....333.....'],
  jump: ['..3111113...', '.31133113...', '.333..3333..', '............'],
};
const hero = (lcd: Lcd, x: number, y: number, legs: keyof typeof LEGS, flip = false, zoom = 1) =>
  lcd.sprite([...BODY, ...LEGS[legs]], x, y, { flip, zoom });
const stride = (time: number) => (['wide', 'pass', 'stand', 'pass'] as const)[Math.floor(time * 11) & 3];

const DONUT = ['..3333..', '.322223.', '32212223', '32133223', '31133113', '31111113', '.311113.', '..3333..'];
const HEART = ['.33.33.', '3223223', '3222223', '3222223', '.32223.', '..323..', '...3...'];
const STAR = ['....3....', '...323...', '...323...', '333222333', '.3222223.', '..32223..', '..32223..', '.3223223.', '.33...33.'];

/** The logo that falls from the top when the console is switched on */
const boot: Game = {
  palette: ['#e6f2b0', '#a9c96a', '#4f8a4c', '#143a2e'],
  draw(lcd, { time, at }) {
    lcd.clear(0);
    const fall = clamp((time - 0.5) / 1.7);
    const y = mix(-40, 48, fall);
    lcd.text('YOLO', 80, y, 3, { zoom: 4, center: true, shadow: 1 });
    if (fall < 1) return;
    lcd.text('REPORT 2018', 80, 88, 2, { center: true });
    if (time * 1.6 % 1 < 0.6 || at > 0.2) lcd.text('PRESS START', 80, 116, 3, { center: true });
  },
};

/* Paris on the left, Avignon and its broken bridge on the right */
function skyline(lcd: Lcd, offset: number) {
  const eiffel = 96 - offset;
  for (let i = 0; i < 58; i++) {
    const half = 1 + (i / 58) ** 2.6 * 16;
    if (i > 40 && i < 58) {
      lcd.rect(eiffel - half, 50 + i, half * 0.55, 1, 1);
      lcd.rect(eiffel + half * 0.45, 50 + i, half * 0.55, 1, 1);
    } else lcd.rect(eiffel - half, 50 + i, half * 2, 1, 1);
  }
  lcd.rect(eiffel - 7, 76, 14, 2, 1);
  lcd.rect(eiffel - 11, 90, 22, 2, 1);
  for (let i = 0; i < 9; i++) {
    const x = 168 + i * 21 - offset;
    const height = 14 + ((i * 37) % 17);
    lcd.rect(x, 108 - height, 17, height, 1);
    for (let j = 0; j < 4; j++) lcd.rect(x + 3 + (j & 1) * 7, 112 - height + (j >> 1) * 7, 3, 3, 0);
  }
  const palace = 420 - offset;
  lcd.rect(palace, 72, 66, 36, 1);
  for (const [x, height] of [[0, 14], [26, 8], [54, 18]]) {
    lcd.rect(palace + x, 72 - height, 13, height, 1);
    for (let i = 0; i < 3; i++) lcd.rect(palace + x + i * 5, 69 - height, 3, 3, 1);
  }
  for (let i = 0; i < 5; i++) lcd.rect(palace + 9 + i * 11, 82, 3, 10, 0);
  for (let i = 0; i < 4; i++) {
    const x = palace + 74 + i * 22;
    lcd.rect(x, 90, 22, 18, 1);
    lcd.disc(x + 11, 108, 8, 0);
    lcd.rect(x + 3, 102, 16, 6, 0);
  }
}

let height = 0;
let climb = 0;
let caught = 0;
let lastPress = Infinity;
const eaten = new Set<number>();

const run: Game = {
  palette: ['#fff3d6', '#ffc48a', '#e2574c', '#3b1631'],
  draw(lcd, { at, time, delta, pressed }) {
    const covered = ramp(at, 0.35, 1.7);
    const burning = ramp(at, 2.05, 3.1);
    const raining = at > 1.9;
    const way = time * 46 + at * 160;
    lcd.clear(0);
    lcd.dither(0, 20, W, 90, 1, (_, y) => (y - 40) / 190);
    skyline(lcd, covered * 330 + 10);
    lcd.rect(0, 108, W, 36, 2);
    lcd.rect(0, 108, W, 2, 3);
    for (let i = -1; i < 12; i++) {
      const x = i * 16 - (way % 16);
      lcd.rect(x, 114, 9, 2, 3);
      lcd.rect(x + 8, 122, 5, 2, 3);
    }

    if (pressed < lastPress && height === 0) climb = 175;
    lastPress = pressed;
    if (climb || height) {
      height += climb * delta;
      climb -= 480 * delta;
      if (height <= 0) height = climb = 0;
    }
    const feet = 92 - height;
    hero(lcd, 42, feet, height ? 'jump' : stride(time));
    if (!height) for (let i = 0; i < 3; i++) lcd.dot(38 - ((way * 2 + i * 9) % 14), 107 - ((i * 5 + time * 20) % 5), 3);

    if (raining) {
      for (let i = 0; i < 16; i++) {
        const life = (time * (0.5 + (i % 5) * 0.09) + i * 0.37) % 1;
        const side = ((i * 53) % 150) + 2;
        if (at < 3.4) lcd.sprite(DONUT, side, mix(-10, 112, life));
      }
      lcd.box(18, 18, 124, 42);
      lcd.text(number(219 * burning), 80, 24, 3, { zoom: 2, center: true });
      lcd.text('DONUTS', 80, 45, 2, { center: true });
    } else {
      // Donuts to jump for
      const first = Math.floor(way / 90);
      for (let i = first; i < first + 3; i++) {
        const x = 40 + i * 90 - way + 90;
        if (eaten.has(i)) continue;
        if (Math.abs(x - 44) < 11 && height > 14 && height < 44) {
          eaten.add(i);
          caught += 1;
        } else lcd.sprite(DONUT, x, 60 + Math.sin(time * 4 + i) * 2);
      }
      lcd.rect(0, 0, W, 28, 3);
      lcd.text(`${number(629 * covered)} KM`, 6, 7, 0, { zoom: 2 });
      if (caught) {
        lcd.sprite(DONUT, 118, 32);
        lcd.text(`x${caught}`, 128, 33, 3);
      }
    }
  },
};

/** The map of Europe, cut to the pixels of the screen */
const MAP = { x: 170, y: 118, scale: 0.236, top: 32 };
const ground = (() => {
  let cells: Uint8Array | undefined;
  return () => {
    if (cells) return cells;
    const pen = new OffscreenCanvas(W, H).getContext('2d')!;
    pen.setTransform(MAP.scale, 0, 0, MAP.scale, -MAP.x * MAP.scale, MAP.top - MAP.y * MAP.scale);
    pen.fill(new Path2D(LAND));
    const { data } = pen.getImageData(0, 0, W, H);
    cells = Uint8Array.from({ length: W * H }, (_, i) => (data[i * 4 + 3] > 120 ? 1 : 0));
    return cells;
  };
})();
/** Paris, Strasbourg, Munich, Vienna, Budapest, Belgrade, Sofia, Istanbul */
const PATH = [[267, 275], [357, 283], [437, 298], [518, 294], [562, 312], [588, 372], [652, 432], [752, 484]].map(
  ([x, y]) => [(x - MAP.x) * MAP.scale, MAP.top + (y - MAP.y) * MAP.scale],
);
function along(t: number) {
  const reach = clamp(t) * (PATH.length - 1);
  const i = Math.min(PATH.length - 2, Math.floor(reach));
  return [mix(PATH[i][0], PATH[i + 1][0], reach - i), mix(PATH[i][1], PATH[i + 1][1], reach - i)];
}

/** Where the year led, in the order of the report. The new ones carry a star. */
const CITIES: [name: string, x: number, y: number, fresh: boolean][] = [
  ['NEW YORK', 44, 104, false], ['NIAGARA FALLS', 24, 88, true], ['TORONTO', 18, 70, true], ['KINGSTON', 34, 60, true],
  ['MONTREAL', 50, 52, true], ['QUEBEC CITY', 64, 42, true], ['RENNES', 98, 76, true], ['BORDEAUX', 100, 98, true],
  ['CALVI', 134, 110, false], ['BRUXELLES', 124, 66, false], ['ANTWERP', 136, 54, false], ['GENT', 120, 46, false],
];

const world: Game = {
  palette: ['#f4ffe3', '#8fe0a0', '#3a8fd6', '#17254f'],
  draw(lcd, { at, time }) {
    if (at < 2.05) {
      const cells = ground();
      const walked = ramp(at, 0.4, 1.75);
      lcd.clear(2);
      for (let y = MAP.top; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (cells[y * W + x]) lcd.dot(x, y, 1);
          else if (cells[(y - 1) * W + x]) lcd.dot(x, y, 3);
          else if ((x + Math.floor(time * 3) + y * 7) % 23 === 0 && y % 5 === 0) lcd.dot(x, y, 0);
        }
      }
      for (let i = 0; i <= 70; i++) {
        const [x, y] = along(i / 70);
        if (i / 70 <= walked) lcd.rect(x - 1, y - 1, 2, 2, 3);
        else if (i % 2) lcd.dot(x, y, 3);
      }
      const [x, y] = along(walked);
      lcd.sprite(['33333', '30003', '30303', '30003', '33333'], PATH[0][0] - 2, PATH[0][1] - 2);
      lcd.sprite(['33333', '30003', '30303', '30003', '33333'], PATH[7][0] - 2, PATH[7][1] - 2);
      hero(lcd, x - 6, y - 16, walked > 0 && walked < 1 ? stride(time) : 'stand');
      lcd.rect(0, 0, W, 26, 3);
      const steps = number(4245807 * walked);
      lcd.text(steps, 80, 5, 0, { zoom: 2, center: true });
      lcd.rect(0, 134, W, 10, 3);
      lcd.text('PARIS', 3, 135, 0);
      lcd.text('ISTANBUL', 93, 135, walked === 1 ? 1 : 0);
      return;
    }
    const step = clamp((at - 2.5) / 2.2) * (CITIES.length - 1);
    const here = Math.min(CITIES.length - 1, Math.round(step));
    lcd.clear(2);
    for (let y = 30; y < 122; y += 6) {
      for (let x = (y * 5 + Math.floor(time * 4)) % 19; x < W; x += 19) lcd.rect(x, y, 3, 1, 0);
    }
    // Two islands: each side of the ocean
    for (const [ink, grow] of [[3, 3], [0, 2], [1, 0]] as [Ink, number][]) {
      for (const [x, y, radius] of [[26, 76, 17], [44, 100, 13], [40, 62, 15], [60, 46, 12], [102, 80, 13], [104, 97, 12], [126, 60, 17], [134, 110, 9]]) {
        lcd.disc(x, y, radius + grow, ink);
      }
    }
    CITIES.forEach(([, x, y], i) => {
      if (i) lcd.line(CITIES[i - 1][1], CITIES[i - 1][2], x, y, i <= step ? 3 : 2);
    });
    CITIES.forEach(([, x, y, fresh], i) => {
      lcd.rect(x - 3, y - 3, 7, 7, 3);
      lcd.rect(x - 2, y - 2, 5, 5, i <= step ? 0 : 2);
      if (fresh && i <= step && i !== here) lcd.sprite(STAR, x - 4, y - 7 - (Math.floor(time * 2 + i) & 1));
    });
    const from = Math.min(CITIES.length - 2, Math.floor(step));
    const t = step - from;
    const x = mix(CITIES[from][1], CITIES[from + 1][1], t);
    const y = mix(CITIES[from][2], CITIES[from + 1][2], t) - Math.sin(t * Math.PI) * 12;
    hero(lcd, x - 6, y - 15, t > 0.05 && t < 0.95 ? 'jump' : 'stand', CITIES[from + 1][1] < CITIES[from][1]);
    lcd.rect(0, 0, W, 26, 3);
    lcd.text(`CITY ${here + 1}/12`, 6, 4, 1);
    lcd.text(CITIES[here][0], 6, 15, 0);
    if (CITIES[here][3]) lcd.text('NEW!', 124, 4, time * 3 % 1 < 0.6 ? 0 : 1);
  },
};

const sleep: Game = {
  palette: ['#c9d6ff', '#6f7fe0', '#30358f', '#0c0d3a'],
  draw(lcd, { at, time }) {
    lcd.clear(3);
    for (let i = 0; i < 26; i++) {
      const x = (i * 61) % W;
      const y = (i * 37) % 78;
      if ((time * 0.6 + i * 0.3) % 1 > 0.15) lcd.dot(x, y, i % 3 ? 2 : 1);
    }
    const night = clamp(at / 2.4);
    const moon = [mix(20, 138, night), 40 - Math.sin(night * Math.PI) * 18];
    lcd.disc(moon[0], moon[1], 11, 0);
    lcd.disc(moon[0] + 5, moon[1] - 3, 9, 3);
    lcd.rect(0, 116, W, 28, 2);
    lcd.rect(0, 116, W, 1, 1);
    // The bed: the blanket rises with each breath.
    const breath = Math.round(Math.sin(time * 1.6) * 1.6);
    lcd.rect(34, 90, 5, 34, 1);
    lcd.rect(124, 100, 5, 24, 1);
    lcd.rect(38, 110, 88, 9, 1);
    lcd.rect(42, 101, 20, 9, 0);
    lcd.sprite(['..33333..', '.3111113.', '330000033', '.0330330.', '.0000000.', '..00300..'], 48, 96);
    lcd.rect(62, 100 - breath, 60, 12 + breath, 2);
    lcd.rect(62, 100 - breath, 60, 1, 0);
    for (let i = 0; i < 7; i++) lcd.dither(64 + i * 8, 102 - breath, 4, 9 + breath, 1, 0.5);
    for (let i = 0; i < 3; i++) {
      const life = (time * 0.33 + i / 3) % 1;
      lcd.text('Z', 62 + life * 26 + Math.sin(life * 9) * 4, 92 - life * 40, life > 0.7 ? 1 : 0, { zoom: life > 0.45 ? 2 : 1 });
    }
    lcd.text(`${Math.round(92 * ramp(at, 0.2, 1))} DAYS`, 80, 126, 0, { zoom: 2, center: true });
  },
};

const REPS = ['ABS', 'SIT-UPS', 'PULL-UPS'];
const gym: Game = {
  palette: ['#fffbe0', '#ffd84a', '#ff5a8a', '#2b1140'],
  draw(lcd, { at, time }) {
    const done = REPS.map((_, i) => ramp(at, 0.3 + i * 0.55, 0.85 + i * 0.55));
    const busy = done.some((share) => share > 0 && share < 1);
    const beat = busy ? time * 5 : time * 0.9;
    const up = Math.abs(Math.sin(beat * Math.PI));
    const shake = busy && up < 0.25 ? 1 : 0;
    lcd.clear(0);
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + time * 0.3;
      for (let r = 26; r < 130; r += 1) {
        const x = 80 + Math.cos(angle) * r;
        const y = 50 + Math.sin(angle) * r;
        for (let w = 0; w < r / 9; w++) lcd.dot(x + w, y, 1);
      }
    }
    lcd.rect(34, 12 + shake, 92, 4, 3);
    lcd.rect(34, 12 + shake, 4, 76, 3);
    lcd.rect(122, 12 + shake, 4, 76, 3);
    const y = mix(30, 13, up) + shake;
    lcd.rect(63, 15, 4, y - 15 + 26, 3);
    lcd.rect(93, 15, 4, y - 15 + 26, 3);
    lcd.rect(64, 15, 2, y - 15 + 25, 0);
    lcd.rect(94, 15, 2, y - 15 + 25, 0);
    hero(lcd, 64, y, up > 0.6 ? 'jump' : 'stand', false, 3);
    lcd.rect(0, 92, W, 52, 3);
    REPS.forEach((name, i) => {
      const y = 98 + i * 15;
      lcd.text(name, 6, y, done[i] === 1 ? 1 : 0);
      lcd.text(number(15600 * done[i]).padStart(6), 106, y, done[i] === 1 ? 1 : 0);
      lcd.rect(6, y + 10, 148 * done[i], 2, 2);
    });
  },
};

const NEANDERTHAL = [
  '......33333333......',
  '....333333333333....',
  '...33333333333333...',
  '..3333222222223333..',
  '..3332222222222333..',
  '..3323333223333233..',
  '..3222222222222223..',
  '..3222302222302223..',
  '.332222222222222233.',
  '.332222233332222233.',
  '..3222233333322223..',
  '..3332222222222333..',
  '..3333300000033333..',
  '...33333333333333...',
  '....333333333333....',
  '..333111333311133...',
  '.33111111111111113..',
  '.31111111111111133..',
  '3111331111111331113.',
  '3113.31111111133113.',
  '3113.31131131133113.',
  '.33..3331331333.33..',
  '.....3223..3223.....',
  '....33333..33333....',
];
const LINES: [until: number, lines: string[]][] = [
  [0.75, ['A WILD NEANDERTHAL', 'APPEARED!']],
  [1.45, ['WHAT WILL', 'HOMO SAPIENS DO?']],
  [2.3, ['SAPIENS USED LOVE.', 'IT IS SUPER CUTE!']],
  [9, ['YOANN GOT', '250 VARIANTS!']],
];
const battle: Game = {
  palette: ['#fbfff0', '#ffb86b', '#d1587b', '#2a1030'],
  draw(lcd, { at, time }) {
    lcd.clear(0);
    const step = LINES.findIndex(([until]) => at < until);
    const start = step ? LINES[step - 1][0] : 0.1;
    const enter = ramp(at, -0.1, 0.35);
    lcd.dither(84, 60, 72, 10, 1, 0.9);
    lcd.dither(2, 92, 70, 10, 1, 0.9);
    const love = step >= 2;
    const hop = love ? Math.abs(Math.sin(time * 5)) * 5 : 0;
    lcd.sprite(NEANDERTHAL, mix(170, 98, enter), 16 - hop, { zoom: 2 });
    hero(lcd, mix(-50, 14, enter), 50 - hop * 0.8, 'stand', false, 3);
    lcd.rect(4, 6, 78, 24, 0);
    lcd.text('NEANDER', 6, 8, 3);
    lcd.rect(6, 19, 72, 6, 3);
    lcd.rect(8, 20, 68, 4, love ? 2 : 1);
    if (love) {
      for (let i = 0; i < 9; i++) {
        const life = (time * 0.7 + i / 9) % 1;
        lcd.sprite(HEART, mix(46, 112, life) + Math.sin(i * 4 + life * 6) * 9, 62 - Math.sin(life * Math.PI) * 34 + (i % 3) * 5);
      }
    }
    lcd.box(0, 102, W, 42);
    const letters = Math.floor(clamp((at - start) / 0.42) * 40);
    const [one, two] = LINES[step][1];
    lcd.text(one.slice(0, letters), 8, 111, 3);
    lcd.text(two.slice(0, Math.max(0, letters - one.length)), 8, 127, 3);
  },
};

/** The status screen of a role-playing game: the body first, then what the genes say about it */
const TRAITS: [name: string, value: string, level: number][] = [
  ['POWER', 'ELITE', 10], ['COFFEE', 'MORE!', 8], ['WEIGHT', 'AVERAGE', 5], ['DEEP SLEEP', 'LOW', 3], ['MILK', 'NO WAY', 1],
];
const status: Game = {
  palette: ['#f3fbff', '#9ad4f2', '#e2574c', '#182a56'],
  draw(lcd, { at, time }) {
    lcd.clear(1);
    for (let y = 0; y < H; y += 8) for (let x = (y % 16) / 2; x < W; x += 8) lcd.dot(x, y, 0);
    lcd.box(2, 2, 156, 140);
    if (at < 1.85) {
      const share = ramp(at, 0.2, 1);
      hero(lcd, 12, 18 + Math.round(Math.abs(Math.sin(time * 3)) * -2), 'stand', false, 3);
      lcd.text('YOANN', 60, 12, 3, { zoom: 2 });
      lcd.text('LV 31', 60, 32, 2);
      lcd.text('BACK', 60, 46, 3);
      lcd.text(time % 1 < 0.65 ? 'OUCH!' : '', 104, 46, 2);
      lcd.text('NAILS CUT', 60, 58, 3);
      lcd.text('35', 138, 58, 2);
      // The weight in January, May and December. The scale was broken, so the rest is a straight line.
      const points = Array.from({ length: 12 }, (_, m) => (m < 4 ? mix(59.9, 62, m / 4) : mix(62, 59.7, (m - 4) / 7)));
      const month = share * 11;
      const i = Math.min(10, Math.floor(month));
      const kilos = mix(points[i], points[i + 1], month - i);
      const place = (m: number, value: number) => [12 + m * 12, 128 - (value - 59) * 9];
      lcd.text(`${kilos.toFixed(1)} KG`, 12, 78, 3, { zoom: 2 });
      for (let m = 0; m < i; m++) lcd.line(...(place(m, points[m]) as [number, number]), ...(place(m + 1, points[m + 1]) as [number, number]), 2);
      const [x, y] = place(month, kilos);
      lcd.line(...(place(i, points[i]) as [number, number]), x, y, 2);
      lcd.disc(x, y, 3, 3);
      [...'JFMAMJJASOND'].forEach((letter, m) => lcd.text(letter, 9 + m * 12, 131, m <= month ? 3 : 1));
      return;
    }
    lcd.text('SKILLS', 80, 11, 3, { zoom: 2, center: true });
    TRAITS.forEach(([name, value, level], i) => {
      const y = 33 + i * 17;
      const share = ramp(at, 1.95 + i * 0.13, 2.25 + i * 0.13);
      lcd.text(name, 10, y, 3);
      if (share > 0.9) lcd.text(value, 150 - value.length * 8, y, level < 4 ? 2 : 3);
      for (let k = 0; k < 10; k++) lcd.rect(10 + k * 14, y + 9, 12, 4, k < level * share ? (level < 4 ? 2 : 3) : 1);
    });
    if (at > 2.75) lcd.text('9 CHECKS: ALL FINE', 80, 125, time % 1 < 0.7 ? 3 : 2, { center: true });
  },
};

const COIN = [['..333..', '.32223.', '3202223', '3202223', '3202223', '.32223.', '..333..'], ['...3...', '..323..', '..323..', '..323..', '..323..', '..323..', '...3...']];
const PIPES: [name: string, sum: number][] = [['FUND', 400], ['RISK', 300], ['NEW', 300], ['CASH', 200]];
let coins = 0;
let lastCoin = Infinity;
const road: Game = {
  palette: ['#eafff0', '#8fe3a0', '#f2a900', '#133b2c'],
  draw(lcd, { at, time, pressed }) {
    lcd.clear(0);
    const spin = (i: number) => COIN[Math.floor(time * 5 + i) & 1];
    if (at < 1.35) {
      // The road goes up to the horizon, and the freedom flag waits there.
      lcd.disc(80, 58, 20, 2);
      lcd.rect(0, 58, W, 86, 1);
      for (let y = 58; y < H; y++) {
        const near = (y - 57) / 87;
        const half = 3 + near * 62;
        const x = 80 + Math.sin(near * 4 + 0.4) * (1 - near) * 26;
        lcd.rect(x - half, y, half * 2, 1, 3);
        if (Math.floor(1.6 / near + time * 3 + at * 9) % 2) lcd.rect(x - half * 0.05, y, half * 0.1 + 1, 1, 0);
        if (Math.floor(1.6 / near + time * 3 + at * 9) % 2) for (const side of [-1, 1]) lcd.rect(x + side * half * 0.94, y, near * 5, 1, 2);
      }
      const hop = Math.abs(Math.sin(time * 9)) * 2;
      hero(lcd, 62, 92 - hop, stride(time), false, 3);
      for (let i = 0; i < 5; i++) {
        const life = (time * 0.4 + i / 5) % 1;
        lcd.sprite(spin(i), 80 + Math.sin(i * 9) * life * 70 - 4, 62 + life * 62, { zoom: life > 0.5 ? 2 : 1 });
      }
      lcd.rect(0, 0, W, 24, 3);
      lcd.text(`SAVE ${Math.round(40 * ramp(at, 0.2, 0.65))}%`, 80, 5, 0, { zoom: 2, center: true });
      return;
    }
    if (pressed < lastCoin) coins += 1;
    lastCoin = pressed;
    lcd.rect(0, 0, W, 22, 3);
    lcd.text(`${number(1200 * ramp(at, 1.6, 2.6))} EUR`, 80, 4, 0, { zoom: 2, center: true });
    lcd.rect(0, 136, W, 8, 3);
    PIPES.forEach(([name, sum], i) => {
      const x = 4 + i * 39;
      const share = ramp(at, 1.6 + i * 0.12, 2.2 + i * 0.14);
      const tall = Math.round((sum / 400) * 52 * share);
      lcd.rect(x + 2, 76, 31, 60, 3);
      lcd.rect(x + 4, 78, 27, 57, 0);
      lcd.rect(x + 4, 135 - tall, 27, tall, 2);
      for (let k = 0; k < tall; k += 5) lcd.rect(x + 4, 135 - k, 27, 1, 3);
      lcd.rect(x, 70, 35, 9, 3);
      lcd.rect(x + 2, 72, 31, 5, 1);
      lcd.text(name.slice(0, 5), x + 17.5 - Math.min(5, name.length) * 3.5, 27, 3);
      lcd.text(String(Math.round(sum * share)), x + 5, 39, 2);
      if (share > 0 && share < 1) for (let k = 0; k < 2; k++) lcd.sprite(spin(k), x + 14, 46 + (((time * 1.8 + k / 2 + i * 0.2) % 1) * 26));
    });
    if (pressed < 0.7) lcd.sprite(spin(0), 14 + ((coins * 39) % 156), 62 - Math.sin((pressed / 0.7) * Math.PI) * 34);
    if (coins) lcd.text(`x${coins}`, 128, 60, 3);
  },
};

/** Eleven books, from the shortest to the longest of the year: only their number is exact. */
const BOOKS = [64, 48, 72, 56, 80, 48, 64, 88, 56, 72, 64];
const books: Game = {
  palette: ['#eef7ff', '#8ec5ff', '#ff6b4a', '#14224d'],
  draw(lcd, { at, time }) {
    lcd.clear(0);
    lcd.rect(0, 0, 14, H, 3);
    lcd.rect(106, 0, 54, H, 3);
    for (let y = 0; y < H; y += 8) {
      lcd.rect(2, y + 1, 10, 6, 1);
      lcd.rect(108, y + 1, 3, 6, 1);
    }
    const line = H - 20 * 6 - 4;
    for (let x = 14; x < 106; x += 6) lcd.rect(x, line, 3, 1, 2);
    const fallen = clamp((at - 0.25) / 1.9) * 11;
    BOOKS.forEach((width, i) => {
      if (i > fallen) return;
      const landing = 138 - i * 6;
      const drop = clamp((fallen - i) * 1.25);
      const y = i < Math.floor(fallen) || drop >= 1 ? landing : mix(-8, landing, Math.floor(drop * 14) / 14);
      const x = 14 + ((i * 29) % (92 - width));
      lcd.rect(x, y, width, 6, 3);
      lcd.rect(x + 1, y + 1, width - 2, 4, i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 0);
      lcd.rect(x + 6, y + 1, 2, 4, 3);
      lcd.rect(x + width - 9, y + 1, 2, 4, 3);
    });
    const count = Math.min(11, Math.floor(fallen + 0.05));
    lcd.text('GOAL', 118, 14, 1);
    lcd.text('20', 118, 25, 0, { zoom: 2 });
    lcd.text('READ', 118, 56, 1);
    lcd.text(String(count), 118, 67, 0, { zoom: 2 });
    if (count === 11 && time * 1.4 % 1 < 0.65) {
      lcd.text('9 TO', 118, 106, 2);
      lcd.text('GO', 118, 117, 2);
    }
  },
};

const fireflies: Game = {
  palette: ['#fdff9a', '#7fbf4a', '#1d4a3f', '#081b22'],
  draw(lcd, { at, time }) {
    lcd.clear(3);
    lcd.dither(0, 60, W, 60, 2, (_, y) => (y - 60) / 130);
    const lit = Math.round(25 * ramp(at, 0.15, 1.3));
    const blade = (x: number, base: number, size: number, ink: Ink) => {
      const lean = Math.sin(time * 0.9 + x * 0.06) * 3;
      for (let i = 0; i < size; i++) lcd.dot(x + lean * (i / size) ** 2, base - i, ink);
    };
    for (let x = 0; x < W; x += 2) blade(x, 143, 16 + ((x * 31) % 23), 2);
    for (let i = 0; i < lit; i++) {
      const x = 80 + Math.sin(i * 2.4 + time * (0.16 + (i % 4) * 0.03)) * (22 + (i * 13) % 54);
      const y = 72 + Math.cos(i * 1.7 + time * (0.2 + (i % 3) * 0.05)) * (14 + (i * 7) % 36);
      const glow = 0.5 + 0.5 * Math.sin(time * 1.7 + i * 1.9);
      if (glow > 0.35) {
        lcd.dither(Math.round(x) - 5, Math.round(y) - 5, 11, 11, 1, (px, py) => glow * 0.85 - Math.hypot(px - x, py - y) / 6.5);
        lcd.rect(x - 1, y - 1, 2, 2, 0);
      } else lcd.dot(x, y, 1);
    }
    for (let x = 1; x < W; x += 5) blade(x, 143, 9 + ((x * 17) % 15), 1);
    lcd.text(`${lit} MOVIES`, 80, 8, 0, { center: true });
  },
};

/** An own little tune: note numbers for the melody and the bass, one per step */
export const TUNE = {
  lead: [76, 0, 79, 0, 83, 81, 79, 0, 74, 0, 78, 0, 81, 79, 78, 0, 72, 0, 76, 0, 79, 78, 76, 0, 71, 74, 79, 83, 81, 0, 78, 0],
  bass: [52, 0, 52, 64, 0, 52, 64, 0, 50, 0, 50, 62, 0, 50, 62, 0, 48, 0, 48, 60, 0, 48, 60, 0, 47, 0, 47, 59, 0, 50, 62, 0],
};
export const STEP = 0.14;

const music: Game = {
  palette: ['#fff6fb', '#ffd23f', '#2bb3ff', '#241a5e'],
  draw(lcd, { at, time }) {
    lcd.clear(3);
    const beat = time / STEP;
    const now = Math.floor(beat) % 32;
    for (let i = 0; i < 24; i++) {
      const step = (Math.floor(beat) + i) % 32;
      const x = 20 + (i - (beat % 1)) * 8;
      if (step % 4 === 0) lcd.rect(x, 34, 1, 78, 2);
      const lead = TUNE.lead[step];
      const bass = TUNE.bass[step];
      if (lead) lcd.rect(x, 78 - (lead - 71) * 3, 7, 4, step === now ? 0 : 1);
      if (bass) lcd.rect(x, 108 - (bass - 47), 7, 3, step === now ? 0 : 2);
    }
    lcd.rect(0, 34, 20, 78, 0);
    for (let i = 0; i < 13; i++) {
      lcd.rect(0, 34 + i * 6, 20, 1, 3);
      if (i % 7 !== 2 && i % 7 !== 6) lcd.rect(0, 38 + i * 6, 12, 4, 3);
    }
    lcd.rect(20, 32, 1, 82, 0);
    lcd.text(number(22174 * ramp(at, 0.2, 1.2)), 80, 8, 0, { zoom: 2, center: true });
    // Four of them, crossing a road
    for (let i = 0; i < 4; i++) hero(lcd, 22 + i * 32, 122, stride(time * 0.6 + i * 0.02));
    lcd.rect(0, 138, W, 6, 2);
    for (let i = 0; i < 10; i++) lcd.rect(i * 18 - ((time * 26) % 18), 138, 9, 6, 0);
  },
};

const link: Game = {
  palette: ['#dfe6ea', '#9aa8b5', '#566273', '#1c2230'],
  draw(lcd, { at, time }) {
    lcd.clear(1);
    lcd.rect(0, 92, W, 52, 2);
    lcd.rect(0, 92, W, 1, 3);
    // Two chairs, one visitor
    for (const x of [38, 98]) {
      lcd.rect(x, 74, 3, 38, 3);
      lcd.rect(x, 92, 24, 3, 3);
      lcd.rect(x + 21, 92, 3, 20, 3);
    }
    hero(lcd, 44, 77 + (Math.sin(time * 1.5) > 0.6 ? 1 : 0), 'stand');
    lcd.dither(98, 72, 26, 42, 2, 0.35);
    lcd.box(4, 6, 152, 38);
    lcd.text('PLAYER 2', 80, 14, 3, { center: true });
    lcd.text(at > 1.7 ? 'SEE YOU IN 2019' : `WAITING${'.'.repeat(1 + (Math.floor(time * 1.5) % 3))}`, 80, 28, 3, { center: true });
  },
};

const GOALS = ['SEE MY PARENTS', 'SEE MY FRIENDS', 'RUN A MARATHON', 'READ 30 BOOKS', 'NEW COUNTRIES'];
const end: Game = {
  palette: boot.palette,
  draw(lcd, { at, time }) {
    lcd.clear(0);
    if (at < 0.75) {
      lcd.text('CONTINUE?', 80, 32, 3, { zoom: 2, center: true });
      lcd.text(String(Math.max(0, 9 - Math.floor(clamp(at / 0.7) * 9.99))), 80, 66, 2, { zoom: 6, center: true });
      return;
    }
    lcd.rect(0, 0, W, 30, 3);
    lcd.text('LEVEL 2019', 80, 8, 0, { zoom: 2, center: true });
    GOALS.forEach((goal, i) => {
      if (at < 0.85 + i * 0.09) return;
      lcd.frame(10, 42 + i * 19, 9, 9, 3);
      lcd.text(goal, 26, 43 + i * 19, 3);
    });
    if (time * 1.6 % 1 < 0.6) lcd.dot(150, 136, 3);
  },
};

/** What shows while the cartridges are swapped */
const empty: Game = {
  palette: boot.palette,
  draw(lcd, { time }) {
    lcd.clear(0);
    if (time * 2.4 % 1 < 0.5) lcd.text('INSERT GAME', 80, 68, 1, { center: true });
  },
};

export const GAMES: Record<string, Game> = { cover: boot, run, world, sleep, gym, battle, books, movies: fireflies, music, status, road, link, end, empty };
