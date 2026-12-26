/** What each year wears. Two of them only have what the reports say: the rest is for the looks. */

/** Shade, color, light */
export type Ramp = [dark: string, middle: string, light: string];
export type Paint = Ramp | ((across: number, along: number) => Ramp);

type Point = [x: number, y: number];
interface Easel {
  stick(a: Point, ar: number, b: Point, br: number, paint: Paint): void;
  from(at: Point, angle: number, length: number): Point;
  chest: Point;
  hips: Point;
  neck: Point;
  /** Angle from the hips to the neck */
  spine: number;
  time: number;
}

export interface Wear {
  skin: Ramp;
  top: Paint;
  sleeve?: Paint;
  /** Bare forearms, or bare arms */
  short?: boolean;
  bare?: boolean;
  legs: Paint;
  shorts?: boolean;
  shoes: Paint;
  gloves?: Paint;
  hat?: string;
  edge?: string;
  /** Colors of the letters of the head and the hat */
  inks: Record<string, string>;
  behind?(easel: Easel): void;
  front?(easel: Easel): void;
}

const SKIN: Ramp = ['#c9704a', '#f2a878', '#ffcfa3'];
const HEAD = { h: '#4a2a22', H: '#2f1a1c', j: '#75452f', b: '#4a2a22', B: '#2f1a1c', M: '#a83a3f', w: '#ffffff', q: '#c9cfe0' };
const inks = (c: string, d: string, e: string, more: Record<string, string> = {}) => ({ ...HEAD, c, d, e, ...more });

const WHITE: Ramp = ['#b4bdd6', '#eef1fa', '#ffffff'];
const BLACK: Ramp = ['#17141f', '#2c2838', '#4b465c'];
const DENIM: Ramp = ['#223163', '#35509a', '#5478c9'];

/** A jacket worn open: the shirt shows on the side the fighter looks at. */
const open = (jacket: Ramp, shirt: Ramp, tie?: Ramp): Paint => (across, along) => {
  const front = across;
  if (tie && front > 0.42 && front < 0.72 && along < 0.75) return tie;
  return front > 0.22 && front < 0.95 - along * 0.35 ? shirt : jacket;
};
/** Tucked in, with a belt */
const belt = (top: Paint, ramp: Ramp, legs: Ramp): Paint => (across, along) =>
  along === 1 ? legs : along > 0.88 ? ramp : typeof top === 'function' ? top(across, along) : top;

export const WEAR: Record<number, Wear> = {
  // On the road: a backpack bigger than needed
  2015: {
    skin: SKIN, top: belt(open(['#8f2f1c', '#d9542b', '#ff8449'], WHITE), BLACK, ['#5e5138', '#8d7c55', '#b9a779']), sleeve: ['#8f2f1c', '#d9542b', '#ff8449'],
    legs: ['#5e5138', '#8d7c55', '#b9a779'], shoes: ['#4a2a1c', '#7d4a2c', '#b07243'], inks: inks('#d9542b', '#8f2f1c', '#ff8449'),
    behind({ stick, from, chest, hips, spine }) {
      const out = spine + 90;
      stick(from(chest, out, 13), 9.5, from(hips, out, 13), 8.5, (_, along) => (along > 0.42 && along < 0.56 ? ['#8a6512', '#e0a82a', '#ffd968'] : ['#1c4a52', '#2b7a80', '#4fb0ab']));
      stick(from(from(chest, out, 13), 180, 12), 4, from(from(chest, out, 6), 180, 13), 4, ['#8a6512', '#e0a82a', '#ffd968']);
    },
  },
  // Dressed for forty-two kilometers
  2016: {
    skin: SKIN, bare: true, shorts: true, hat: 'headband', legs: BLACK, shoes: ['#8f9c10', '#dcf02c', '#f7ff9a'],
    top: (across, along) => (across > -0.3 && across < 0.95 && along > 0.22 && along < 0.68 ? WHITE : ['#0f7a3c', '#1fc25e', '#7bf59b']),
    inks: inks('#1fc25e', '#0f7a3c', '#7bf59b'),
  },
  // Straight from a festival on a beach
  2017: {
    skin: SKIN, short: true, shorts: true, hat: 'shades', legs: ['#1f6f8f', '#36a9c9', '#8be3ef'], shoes: ['#a3502c', '#e08a4a', '#ffc08a'],
    top: (across, along) => ((Math.round(across * 2.4 + 5) + Math.round(along * 5)) % 3 === 0 ? ['#d9a318', '#ffe14d', '#fff6a8'] : ['#a81f6a', '#f0479a', '#ff8fc4']),
    sleeve: ['#a81f6a', '#f0479a', '#ff8fc4'], inks: inks('#f0479a', '#a81f6a', '#ff8fc4', { a: '#7be8ff' }),
  },
  // Nothing but pull-ups
  2018: {
    skin: SKIN, bare: true, legs: (across) => (across > -0.2 && across < 0.15 ? WHITE : ['#33304a', '#524d73', '#7c76a3']), shoes: ['#5d2a9c', '#9a55ea', '#cfa3ff'],
    top: ['#5d2a9c', '#9a55ea', '#cfa3ff'], gloves: WHITE, hat: 'headband', inks: inks('#ffffff', '#b4bdd6', '#ffffff'),
  },
  // Rents out two old yellow trucks
  2019: {
    skin: SKIN, short: true, hat: 'cap', shoes: ['#3a2a24', '#6b4a38', '#96705a'], legs: ['#142a5c', '#21449a', '#3f6bd1'],
    top: (_, along) => (along > 0.4 && along < 0.58 ? ['#c98a08', '#ffcb1f', '#ffec8a'] : ['#142a5c', '#21449a', '#3f6bd1']),
    sleeve: ['#142a5c', '#21449a', '#3f6bd1'], inks: inks('#ffcb1f', '#c98a08', '#ffec8a', { w: '#21449a' }),
  },
  // Has not been out in a while
  2020: {
    skin: SKIN, hat: 'mask', top: (across, along) => (along > 0.6 && across > -0.4 && along < 0.68 ? ['#4b5168', '#5b6178', '#767d96'] : ['#676e88', '#959cb5', '#c6ccde']),
    sleeve: ['#676e88', '#959cb5', '#c6ccde'], legs: (across, along) => ((Math.round(across * 3 + 6) + Math.round(along * 6)) % 2 ? ['#7c2434', '#b83a4d', '#e06a76'] : ['#3b2230', '#6d2a3c', '#93404f']),
    shoes: ['#c2708c', '#ffa6bf', '#ffd3de'], inks: inks('#9fd8ea', '#6fb0c9', '#d6f3fb'),
    behind({ stick, from, chest, spine }) {
      const at = from(chest, spine + 75, 8);
      stick(at, 6, from(at, spine - 20, 5), 5, ['#676e88', '#959cb5', '#c6ccde']);
    },
  },
  // Gold everywhere, and winter is coming
  2021: {
    skin: SKIN, hat: 'beanie', top: belt((_, along) => (Math.round(along * 9) % 3 === 0 ? ['#7a4a08', '#a86a10', '#d99a26'] : ['#b3760e', '#f4b522', '#ffe680']), BLACK, BLACK),
    sleeve: ['#b3760e', '#f4b522', '#ffe680'], legs: BLACK, shoes: WHITE, gloves: ['#7a1f2a', '#c93a3f', '#f2716b'], inks: inks('#c93a3f', '#7a1f2a', '#f2716b'),
  },
  // Slept through most of it
  2022: {
    skin: SKIN, hat: 'nightcap', shoes: ['#3a4a96', '#6b80dc', '#a9b9ff'],
    top: (across) => (Math.round(across * 4 + 8) % 2 ? WHITE : ['#4e63b8', '#7f97ee', '#b6c5ff']), sleeve: ['#4e63b8', '#7f97ee', '#b6c5ff'],
    legs: (across) => (Math.round(across * 3 + 6) % 2 ? WHITE : ['#4e63b8', '#7f97ee', '#b6c5ff']), inks: inks('#7f97ee', '#4e63b8', '#b6c5ff'),
  },
  // Every other Thursday, on television
  2023: {
    skin: SKIN, top: belt(open(['#141c3d', '#25346b', '#41559c'], WHITE, ['#8f1226', '#e0263f', '#ff6b74']), BLACK, ['#141c3d', '#25346b', '#41559c']), sleeve: ['#141c3d', '#25346b', '#41559c'],
    legs: ['#141c3d', '#25346b', '#41559c'], shoes: ['#2b1710', '#5a3222', '#8a5238'], inks: inks('#25346b', '#141c3d', '#41559c'),
  },
  // Friend of the crows
  2024: {
    skin: SKIN, hat: 'scarfhat', top: ['#15131c', '#2a2638', '#55486f'], legs: ['#15131c', '#262233', '#403a55'], shoes: ['#3a1c12', '#6e3a20', '#a05c34'], inks: inks('#6a3fa8', '#3f2370', '#9d74dc'),
    front({ stick, from, chest, neck, spine, time }) {
      const blows = Math.sin(time / 9) * 9;
      const back = from(neck, spine + 90, 7);
      const scarf: Ramp = ['#8f1440', '#e0285f', '#ff7096'];
      stick(back, 3.6, from(back, -74 + blows, 17), 3, scarf);
      stick(from(chest, spine, 7), 6.6, from(chest, spine, 9), 6.4, scarf);
    },
    behind({ stick, from, chest, hips, spine, time }) {
      // The tails of a long coat
      const low = from(hips, spine + 180, 4);
      stick(from(chest, spine + 90, 3), 9, from(low, -22 + Math.sin(time / 11) * 6, 17), 7, ['#15131c', '#2a2638', '#55486f']);
    },
  },
  // Never without music
  2025: {
    skin: SKIN, hat: 'headphones', top: (_, along) => (along > 0.36 && along < 0.5 ? ['#0b7f9c', '#19c4dc', '#9df3f7'] : WHITE), sleeve: WHITE,
    legs: DENIM, shoes: ['#0b7f9c', '#19c4dc', '#9df3f7'], inks: inks('#19c4dc', '#0b7f9c', '#9df3f7'),
  },
  // Not written yet
  0: {
    skin: ['#0c0a1c', '#171334', '#2a2360'], top: ['#0c0a1c', '#171334', '#2a2360'], legs: ['#0c0a1c', '#171334', '#2a2360'], shoes: ['#0c0a1c', '#171334', '#2a2360'],
    edge: '#3dfcff', hat: 'question',
    inks: { h: '#171334', H: '#171334', j: '#2a2360', b: '#171334', B: '#0c0a1c', M: '#171334', w: '#171334', a: '#ffffff' },
  },
};
