/** The lands that the road goes through: their light, their horizon, and what grows on the sides. */
import { chance, TAU, type Brush, type Spot } from './brush';

export type Plant = 'palm' | 'lamp' | 'pine' | 'cypress' | 'cactus' | 'arrow' | 'tower';
export interface Place {
  sky: [top: string, middle: string, low: string];
  ground: [near: string, far: string];
  /** The lines on the road and the grid on the ground */
  line: string;
  /** Height of the sun over the horizon, from -1 to 1, and its color */
  sun: number;
  star: string;
  night: number;
  plants: Plant[];
  horizon: 'sea' | 'hills' | 'york' | 'kyiv' | 'peaks' | 'aix' | 'city';
}

const SUNSET: Place = { sky: ['#1b0f4a', '#c22a8a', '#ffb04a'], ground: ['#2a1050', '#8a2a80'], line: '#ff5fc4', sun: 0.42, star: '#ffd84a', night: 0.35, plants: ['palm'], horizon: 'sea' };
const NIGHT: Place = { sky: ['#05041a', '#1a1050', '#5a2a90'], ground: ['#0a0626', '#2a1860'], line: '#33e6ff', sun: 0.95, star: '#eef0ff', night: 1, plants: ['lamp'], horizon: 'city' };

export const places: Record<string, Place> = {
  cover: SUNSET,
  years: { ...SUNSET, sun: 0.36 },
  godfather: { sky: ['#3a5ad8', '#ff9ac8', '#ffe0b0'], ground: ['#2f8a6a', '#a8d88a'], line: '#ffffff', sun: 0.6, star: '#fff3b8', night: 0, plants: ['palm', 'cypress'], horizon: 'hills' },
  run: { sky: ['#ff5a2e', '#ff9a3d', '#ffe08a'], ground: ['#8a3a4a', '#ffb06a'], line: '#ffe14a', sun: 0.5, star: '#fff6c8', night: 0.1, plants: ['cactus', 'arrow'], horizon: 'hills' },
  body: { sky: ['#1f6ad8', '#6ad0e8', '#fff3b0'], ground: ['#c88a5a', '#ffdf9a'], line: '#ffffff', sun: 0.66, star: '#fffbd0', night: 0, plants: ['palm', 'arrow'], horizon: 'sea' },
  york: { sky: ['#1a1a5a', '#6a3fb0', '#ff8a8a'], ground: ['#1a1440', '#4a3078'], line: '#ffd84a', sun: 0.16, star: '#ffb04a', night: 0.7, plants: ['lamp', 'tower'], horizon: 'york' },
  sleep: { ...NIGHT, plants: ['pine'], horizon: 'hills', line: '#8f7bff' },
  screens: NIGHT,
  crow: { sky: ['#2a1a4a', '#7a3a80', '#ff7a5a'], ground: ['#241434', '#6a3058'], line: '#ff8a3d', sun: 0.2, star: '#ff6a4a', night: 0.5, plants: ['pine'], horizon: 'hills' },
  robot: { sky: ['#0f5a7a', '#3ac0a0', '#fff0a8'], ground: ['#0f4a3a', '#5ab87a'], line: '#d8ffb0', sun: 0.4, star: '#fffbd0', night: 0.1, plants: ['pine'], horizon: 'peaks' },
  music: { ...NIGHT, sky: ['#12042a', '#5a0f70', '#ff2f8f'], line: '#ff3fa4', plants: ['palm', 'lamp'], sun: 0.5, star: '#ff5fc4' },
  safe: { sky: ['#0a1440', '#2a3a90', '#8a7ae0'], ground: ['#101436', '#3a3a80'], line: '#ffd84a', sun: 0.8, star: '#fff3c0', night: 0.8, plants: ['lamp', 'arrow'], horizon: 'city' },
  snowball: { sky: ['#4a8ae0', '#a8d8ff', '#ffffff'], ground: ['#c8dcf6', '#ffffff'], line: '#4a8ae0', sun: 0.6, star: '#ffffff', night: 0, plants: ['pine'], horizon: 'peaks' },
  budget: { sky: ['#5a2a8a', '#ff6a5a', '#ffd98a'], ground: ['#7a3a4a', '#e8905a'], line: '#ffd84a', sun: 0.34, star: '#fff0a8', night: 0.15, plants: ['cactus', 'arrow'], horizon: 'hills' },
  worth: { sky: ['#1a0a2e', '#8a3a1f', '#ffc23d'], ground: ['#2a1420', '#8a5020'], line: '#ffd84a', sun: 0.3, star: '#fff0a0', night: 0.55, plants: ['palm', 'tower'], horizon: 'city' },
  aix: { sky: ['#2a7ae0', '#8ad0ff', '#fff0c8'], ground: ['#7a5ab8', '#c8a0e8'], line: '#ffffff', sun: 0.72, star: '#fff6b0', night: 0, plants: ['cypress'], horizon: 'aix' },
  end: { ...SUNSET, sky: ['#2a1a6a', '#ff5a8a', '#ffd06a'], sun: 0.2 },
};

/** Drawn at the bottom of the sky, in units where the picture is about 2 wide. `u` is the width to fill. */
export function skyline(b: Brush, name: Place['horizon'], wide: number, color: string, glow: string, night: number) {
  const { c } = b;
  const ridge = (seed: number, tall: number, sharp: number, fill: string) => {
    const spots: Spot[] = [[-wide, 0]];
    for (let i = 0; i <= 34; i++) spots.push([-wide + (i / 34) * wide * 2, 0.03 + tall * (0.35 + 0.65 * chance(i * sharp + seed)) * (0.7 + 0.3 * Math.sin(i * 0.7 + seed))]);
    spots.push([wide, 0]);
    b.poly(spots, fill);
  };
  const block = (x: number, w: number, h: number, lit = 0.35 + night * 0.3) => {
    b.box(x, 0, w, h, color, undefined, 0, 0);
    c.fillStyle = glow;
    for (let i = 0; i * 0.017 < w - 0.02; i++) for (let j = 0; j * 0.022 < h - 0.03; j++) if (chance(i * 7 + j * 13 + x * 91) < lit) c.fillRect(x + 0.01 + i * 0.017, 0.012 + j * 0.022, 0.007, 0.01);
  };
  if (name === 'sea') {
    c.fillStyle = color;
    c.fillRect(-wide, 0, wide * 2, 0.025);
  } else if (name === 'hills') ridge(3, 0.13, 1, color);
  else if (name === 'peaks') {
    for (let i = 0; i < 12; i++) {
      const [x, h] = [-wide + ((i + 0.5) / 12) * wide * 2, 0.16 + chance(i) * 0.17];
      b.poly([[x - h * 1.1, 0], [x, h], [x + h * 1.1, 0]], color);
      b.poly([[x - h * 0.33, h * 0.7], [x, h], [x + h * 0.33, h * 0.7], [x + h * 0.1, h * 0.76], [x - h * 0.08, h * 0.68]], '#ffffff');
    }
  } else if (name === 'city' || name === 'york') {
    for (let i = 0; i < 30; i++) block(-wide + (i / 30) * wide * 2, (wide / 15) * 0.86, 0.05 + chance(i + (name === 'york' ? 5 : 0)) * (name === 'york' ? 0.2 : 0.13));
    if (name === 'york') {
      for (const [x, h] of [[0.12, 0.42], [-0.62, 0.34]] as const) {
        block(x - 0.05, 0.1, h * 0.72, 0.6);
        block(x - 0.032, 0.064, h * 0.86, 0.6);
        b.poly([[x - 0.02, h * 0.86], [x, h * 1.12], [x + 0.02, h * 0.86]], color);
        b.line([[x, h], [x, h * 1.24]], glow, 0.004);
      }
      // A lady with a torch
      b.at(0.62, 0, 1, 0, () => {
        b.poly([[-0.05, 0], [0.05, 0], [0.035, 0.09], [-0.035, 0.09]], color);
        b.poly([[-0.03, 0.09], [0.03, 0.09], [0.014, 0.22], [-0.014, 0.22]], '#5fc4a8');
        b.round(0, 0.235, 0.014, '#5fc4a8');
        b.line([[0.01, 0.21], [0.03, 0.285]], '#5fc4a8', 0.01);
        b.lamp(0.032, 0.3, 0.05, '#ffd84a');
      });
    }
  } else if (name === 'aix') {
    ridge(8, 0.07, 1, '#8f86c4');
    // The Sainte-Victoire
    b.poly([[-0.35, 0], [0.02, 0.17], [0.2, 0.29], [0.34, 0.27], [0.62, 0.19], [1.3, 0]], '#b8b4dc');
    b.poly([[0.2, 0.29], [0.34, 0.27], [0.62, 0.19], [1.3, 0], [0.5, 0], [0.42, 0.12]], '#9c94cc');
    for (let i = 0; i < 24; i++) {
      const [x, h] = [-0.95 + i * 0.05, 0.035 + chance(i) * 0.04];
      b.box(x, 0, 0.052, h, ['#f0b87a', '#e8a066', '#ffd9a0'][i % 3], undefined, 0, 0);
      b.poly([[x - 0.004, h], [x + 0.026, h + 0.016], [x + 0.056, h]], '#d8694a');
    }
    b.box(-0.34, 0, 0.045, 0.15, '#e8a066', undefined, 0, 0);
    b.poly([[-0.345, 0.15], [-0.318, 0.2], [-0.29, 0.15]], '#d8694a');
  }
}

export function plant(b: Brush, kind: Plant, seed: number, time: number, place: Place, side: number) {
  const dark = place.night > 0.3;
  const rim = place.line;
  if (kind === 'palm') {
    const lean = side * -0.5 + chance(seed) * 0.4;
    const tall = 6 + chance(seed + 1) * 2.4;
    const trunk = dark ? '#1a0a30' : '#8a5a3a';
    b.curve(`M0 0Q${lean * 0.2} ${tall * 0.6} ${lean} ${tall}`, undefined, trunk, 0.34);
    b.curve(`M${side * -0.12} 0Q${lean * 0.2 - side * 0.14} ${tall * 0.6} ${lean - side * 0.12} ${tall}`, undefined, rim, 0.045);
    const leaf = dark ? '#1f0f3a' : '#2f9a5f';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + chance(seed) + Math.sin(time * 1.5 + seed) * 0.04;
      const [x, y] = [Math.cos(a) * 2.5, Math.sin(a) * 0.9];
      b.curve(`M${lean} ${tall}Q${lean + x * 0.6} ${tall + y + 1.15} ${lean + x} ${tall + y - 0.7}Q${lean + x * 0.5} ${tall + y * 0.6 + 0.35} ${lean} ${tall}Z`, leaf, rim, 0.03);
    }
  } else if (kind === 'lamp') {
    b.line([[0, 0], [0, 6.4], [side * -1.5, 6.9]], '#2a1c50', 0.16);
    b.line([[side * -1.5, 6.84], [side * -2.1, 6.9]], '#fff', 0.13);
    b.lamp(side * -1.8, 6.8, 1.7, rim);
  } else if (kind === 'pine') {
    const tall = 4 + chance(seed) * 3;
    b.box(-0.14, 0, 0.28, 1, '#3a2030');
    const snow = place.ground[1] === '#ffffff';
    for (let i = 0; i < 4; i++) {
      const y = 0.7 + (i * tall) / 5;
      const w = (4 - i * 0.8) * 0.42;
      b.poly([[-w, y], [w, y], [0, y + tall * 0.36]], dark ? '#160c30' : '#1f6a5a', snow ? '#fff' : rim, snow ? 0.12 : 0.03);
    }
  } else if (kind === 'cypress') {
    const tall = 5 + chance(seed) * 2.4;
    b.curve(`M0 .3C-1 1.4-.7 ${tall * 0.7} 0 ${tall}C.7 ${tall * 0.7} 1 1.4 0 .3Z`, '#1f6a4a', '#8fe0a0', 0.04);
    if (place.horizon === 'aix') for (let i = 0; i < 6; i++) b.round(-2.4 + i * 0.95, 0.32, 0.5, i % 2 ? '#8f5fd0' : '#a87ae8', undefined, 0, 0.8);
  } else if (kind === 'cactus') {
    b.line([[0, 0], [0, 3.1]], '#1f7a5a', 0.62);
    b.line([[0, 1.3], [-1, 1.4], [-1, 2.3]], '#1f7a5a', 0.4);
    b.line([[0, 1.7], [0.95, 1.8], [0.95, 2.7]], '#1f7a5a', 0.4);
    b.line([[-0.12, 0.1], [-0.12, 3]], '#8fe0a0', 0.05);
  } else if (kind === 'arrow') {
    b.line([[-0.8, 0], [-0.8, 1.6]], '#c9c4e8', 0.12);
    b.line([[0.8, 0], [0.8, 1.6]], '#c9c4e8', 0.12);
    b.box(-1.3, 1.1, 2.6, 1.1, '#12081f', rim, 0.07);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.7;
      const lit = (Math.floor(time * 6) + (side > 0 ? i : 2 - i)) % 3 === 0;
      b.line([[x + side * 0.16, 1.92], [x - side * 0.16, 1.65], [x + side * 0.16, 1.38]], lit ? '#fff' : rim, 0.13);
    }
  } else {
    const [w, h] = [5 + chance(seed) * 3, 11 + chance(seed + 2) * 13];
    const left = side > 0 ? 0 : -w;
    b.box(left, 0, w, h, '#1c1244', rim, 0.07);
    for (let i = 0; i < 4; i++) for (let j = 0; j < h / 2 - 1; j++) if (chance(seed + i * 5 + j * 11) > 0.45) b.box(left + 0.5 + (i * (w - 1)) / 4, 1 + j * 1.9, (w - 1) / 6, 0.95, j % 3 ? '#ffd98a' : '#ff8fc4');
  }
}
