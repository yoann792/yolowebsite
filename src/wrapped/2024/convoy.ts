/** Who drives on the road of 2024. Each scene has its vehicle, seen from behind. */
import { clamp, mix, smooth } from '../engine';
import { chance, TAU, type Brush, type Spot } from './brush';

export interface Ride {
  b: Brush;
  time: number;
  /** Screens scrolled in the scene */
  at: number;
}
type Draw = (ride: Ride) => void;

const PINK = '#ff3fa4';
const CYAN = '#33e6ff';
const YELLOW = '#ffd84a';
const DARK = '#1a0f33';

function wheels(b: Brush, half: number, r = 0.36) {
  for (const side of [-1, 1]) b.box(side * half - 0.17, 0, 0.34, r * 2, '#0c0818', '#3b2a5e', 0.03, 0.08);
}
function tail(b: Brush, half: number, y: number, wide = 0.42) {
  for (const side of [-1, 1]) {
    b.box(side * half - wide / 2, y, wide, 0.16, '#ff2b4e', '#ffb0bd', 0.02);
    b.lamp(side * half, y + 0.08, 0.6, '#ff2040');
  }
}
/** An open truck: what it carries is drawn on its bed, at 1 meter from the ground */
function truck(ride: Ride, color: string, load: () => void, plate = 'YOLO 24') {
  const { b, time } = ride;
  const bounce = Math.sin(time * 9) * 0.012;
  b.round(0, 0.04, 2, '#00000066', undefined, 0, 0.09);
  wheels(b, 1.25, 0.45);
  b.at(0, bounce, 1, 0, () => {
    b.box(-0.95, 1, 1.9, 1.75, DARK, color, 0.05, 0.16);
    b.box(-0.72, 1.75, 1.44, 0.75, '#4a3a8a', CYAN, 0.025, 0.08);
    load();
    b.box(-1.62, 0.55, 3.24, 0.52, DARK, color, 0.06, 0.06);
    b.neon([[-1.5, 0.98], [1.5, 0.98]], color, 0.045);
    tail(b, 1.3, 0.66);
    b.box(-0.45, 0.63, 0.9, 0.3, '#f4f0ff', undefined, 0, 0.03);
    b.word(plate, 0, 0.77, 0.19, '#1a0f33');
  });
}

/** The car of the visitor, a coupe with a round back and one line of light */
export function player(b: Brush, time: number, steer: number, turbo: number, night: number) {
  const lean = steer * 0.05;
  b.round(0, 0.03, 1.15, '#000000aa', undefined, 0, 0.09);
  wheels(b, 0.72, 0.31);
  b.at(0, Math.sin(time * 13) * 0.008, 1, -lean, () => {
    b.at(steer * 0.05, 0, 1, 0, () => {
      b.curve('M-.66 .82C-.6 1.12-.42 1.29-.2 1.3H.2C.42 1.29.6 1.12.66 .82Z', '#c01648', '#ff7aa8', 0.025);
      b.curve('M-.52 .86C-.47 1.08-.34 1.2-.18 1.21H.18C.34 1.2.47 1.08.52 .86Z', '#24123f', CYAN, 0.018);
      // Someone drives, with a red hat.
      b.round(-0.22, 0.99, 0.1, '#e8302f');
      b.round(-0.22, 1.09, 0.035, '#fff');
    });
    b.curve('M-.93 .33C-.97 .62-.86 .8-.62 .84H.62C.86 .8.97 .62.93 .33L.86 .2H-.86Z', '#e81e58', '#ff8fb4', 0.03);
    b.curve('M-.6 .84C-.5 .74.5 .74.6 .84Z', '#8f0f38');
    for (let i = 0; i < 5; i++) b.line([[-0.28, 0.77 - i * 0.018], [0.28, 0.77 - i * 0.018]], '#5a0824', 0.008);
    b.box(-0.84, 0.52, 1.68, 0.1, '#ff2b4e', '#ffc2cf', 0.015, 0.05);
    b.lamp(-0.62, 0.57, 0.5 + night * 0.25, '#ff2040');
    b.lamp(0.62, 0.57, 0.5 + night * 0.25, '#ff2040');
    b.box(-0.27, 0.32, 0.54, 0.15, '#f4f0ff', undefined, 0, 0.02);
    b.word('YOANN', 0, 0.39, 0.13, '#1a0f33');
    b.box(-0.86, 0.17, 1.72, 0.13, '#2a0f24', undefined, 0, 0.05);
    for (const x of [-0.42, -0.32, 0.32, 0.42]) {
      b.round(x, 0.22, 0.045, '#c9c4e8');
      if (turbo > 0.05) {
        const long = turbo * (0.22 + chance(Math.floor(time * 30) + x * 9) * 0.22);
        b.poly([[x - 0.05, 0.22], [x + 0.05, 0.22], [x, 0.22 - long]], '#8ff4ff');
        b.lamp(x, 0.2, 0.35 * turbo, '#33a0ff');
      }
    }
  });
}

const billboard: Draw = (ride) => {
  const { b, at, time } = ride;
  truck(ride, PINK, () => {
    b.box(-1.55, 1.1, 3.1, 2.25, '#160a2e', PINK, 0.06, 0.08);
    const turn = smooth(clamp((at - 0.35) / 0.5));
    b.word('2000', mix(0, -0.72, turn), mix(2.2, 2.75, turn), mix(1, 0.46, turn), '#8f7bff');
    if (turn > 0) {
      b.word('2050', 0.1, 1.95, turn, YELLOW);
      b.neon([[-0.95, 1.5], [1 + Math.sin(time * 5) * 0.08, 1.5]], CYAN, 0.06);
      b.poly([[1.02 + Math.sin(time * 5) * 0.08, 1.36], [1.28 + Math.sin(time * 5) * 0.08, 1.5], [1.02 + Math.sin(time * 5) * 0.08, 1.64]], CYAN);
    }
  });
};

const godfather: Draw = ({ b, time }) => {
  // A very small car for a very small person
  b.round(0, 0.04, 1.3, '#00000066', undefined, 0, 0.09);
  wheels(b, 0.72, 0.36);
  b.curve('M-1 .35C-1.05 1.05-.8 1.35-.5 1.4H.5C.8 1.35 1.05 1.05 1 .35Z', '#ff9ccb', '#fff', 0.045);
  // The hood of a pram, and who sits under it
  b.curve('M-.82 1.35C-.85 2.5.85 2.5.82 1.35Z', '#6fd9ff', '#fff', 0.045);
  b.curve('M-.6 1.38C-.6 2.16.6 2.16.6 1.38Z', '#2a1a55');
  b.at(Math.sin(time * 2) * 0.03, 0, 1, Math.sin(time * 2.6) * 0.07, () => {
    b.round(0, 1.62, 0.33, '#ffd9bf', '#fff', 0.025);
    for (const side of [-1, 1]) {
      b.round(side * 0.13, 1.66, 0.105, '#8ff4ff', '#1a0f33', 0.035);
      b.curve(`M${side * 0.3} 1.35Q${side * 0.62} ${1.5 + Math.sin(time * 8) * 0.1} ${side * 0.64} ${1.72 + Math.sin(time * 8) * 0.14}`, undefined, '#ffd9bf', 0.12);
    }
    b.line([[-0.32, 1.67], [0.32, 1.67]], '#1a0f33', 0.03);
    b.curve('M-.1 1.47Q0 1.36.1 1.47Z', '#c2325e');
    b.curve('M0 1.94q-.02 .16.1 .16', undefined, '#a8623a', 0.05);
  });
  for (let i = 0; i < 3; i++) {
    const [x, y]: Spot = [(i - 1) * 0.62 + Math.sin(time * 1.4 + i) * 0.1, 3.2 + (i % 2) * 0.35 + Math.sin(time * 1.8 + i) * 0.06];
    b.line([[0, 2.2], [x, y - 0.35]], '#ffffff', 0.015);
    b.round(x, y, 0.3, [PINK, YELLOW, CYAN][i], '#fff', 0.02, 1.2);
    b.round(x - 0.1, y + 0.14, 0.06, '#ffffffcc');
  }
  tail(b, 0.72, 0.85, 0.26);
  b.box(-0.42, 0.52, 0.84, 0.27, '#fff', undefined, 0, 0.03);
  b.word('MAY 24', 0, 0.645, 0.23, '#1a0f33');
};

const donuts: Draw = (ride) => {
  const { b, at } = ride;
  truck(ride, YELLOW, () => {
    // 136 of them, more with the scroll
    const count = Math.floor(136 * smooth(clamp((at + 0.15) / 1.3)));
    let n = 0;
    for (let row = 0; n < count; row++) {
      const wide = 17 - row;
      for (let i = 0; i < wide && n < count; i++, n++) {
        const [x, y]: Spot = [(i - (wide - 1) / 2) * 0.18, 1.14 + row * 0.158];
        const icing = ['#ff7ab8', '#7a4526', '#8ff4ff', '#fff0c0'][Math.floor(chance(n) * 4)];
        b.round(x, y, 0.1, '#d8954a');
        b.round(x, y + 0.012, 0.08, icing);
        b.round(x, y, 0.032, '#3a1f3a');
      }
    }
  }, '136');
};

const taxi: Draw = (ride) => {
  const { b, time } = ride;
  b.round(0, 0.04, 1.5, '#00000066', undefined, 0, 0.09);
  wheels(b, 0.95, 0.4);
  b.curve('M-.95 1.05L-.74 1.85H.74L.95 1.05Z', '#ffc21f', '#fff3b8', 0.035);
  b.curve('M-.78 1.12L-.62 1.74H.62L.78 1.12Z', '#2b1b52', CYAN, 0.025);
  b.box(-1.18, 0.38, 2.36, 0.74, '#ffc21f', '#fff3b8', 0.035, 0.14);
  for (let i = 0; i < 16; i++) b.box(-1.12 + i * 0.14, 0.52 + (i % 2) * 0.07, 0.14, 0.07, '#1a0f33', undefined, 0, 0);
  tail(b, 0.95, 0.84, 0.3);
  b.box(-0.4, 0.72, 0.8, 0.25, '#f4f0ff', undefined, 0, 0.03);
  b.word('NYC FEB', 0, 0.835, 0.2, '#1a0f33');
  b.box(-0.42, 1.88, 0.84, 0.26, '#fff', '#ffc21f', 0.03);
  b.word('OFF DUTY', 0, 2.01, 0.17, '#1a0f33');
  // The one who prefers to walk, on the roof of the taxi
  const step = Math.sin(time * 7);
  for (const side of [-1, 1]) b.line([[0, 2.75], [step * side * 0.14, 2.45], [step * side * 0.22, 2.18 + Math.max(0, -step * side) * 0.1]], '#3b57c9', 0.13);
  b.box(-0.2, 2.68, 0.4, 0.56, '#ff8a1f', '#ffd0a0', 0.02, 0.12);
  for (const side of [-1, 1]) b.line([[side * 0.19, 3.12], [side * 0.3, 2.9], [side * 0.26, 2.72 + step * side * 0.08]], '#ff8a1f', 0.11);
  b.round(0, 3.42, 0.2, '#e8302f');
  b.round(0, 3.66, 0.07, '#fff');
};

const bed: Draw = (ride) => {
  const { b, time } = ride;
  truck(ride, '#8f7bff', () => {
    b.box(-1.5, 1.05, 0.14, 1.5, '#b06a3a', '#ffcf9a', 0.03);
    b.box(1.36, 1.05, 0.14, 1.05, '#b06a3a', '#ffcf9a', 0.03);
    b.box(-1.38, 1.15, 2.76, 0.42, '#fff', '#c9c4e8', 0.03, 0.1);
    b.box(-1.32, 1.52, 0.72, 0.34, '#fff', '#c9c4e8', 0.03, 0.15);
    b.round(-0.86, 1.92, 0.24, '#ffd3ae');
    b.curve('M-1.12 1.95C-1.12 2.4-.6 2.4-.6 1.95Z', '#e8302f');
    b.round(-0.86, 2.3, 0.08, '#fff');
    b.curve('M-.95 1.88q.04 -.05 .08 0m.1 0q.04 -.05 .08 0', undefined, '#1a0f33', 0.025);
    const breath = Math.sin(time * 1.6) * 0.05;
    b.curve(`M-.62 1.4V1.72Q0 ${2.05 + breath} .5 ${1.86 + breath / 2}T1.36 1.7V1.4Z`, '#5d6bff', '#b9c0ff', 0.03);
  });
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.25 + i / 3) % 1;
    b.c.globalAlpha *= Math.sin(t * Math.PI);
    b.word('Z', -0.6 + t * 1.3, 2.5 + t * 1.5, 0.35 + t * 0.4, '#e4e0ff');
    b.c.globalAlpha /= Math.sin(t * Math.PI) || 1;
  }
};

const phone: Draw = (ride) => {
  const { b, time } = ride;
  truck(ride, CYAN, () => {
    b.at(0, 1.1, 1, 0.03 * Math.sin(time * 1.3), () => {
      b.box(-0.95, 0, 1.9, 3.1, '#0c0818', '#d6f8ff', 0.06, 0.24);
      b.box(-0.82, 0.14, 1.64, 2.82, b.fade(0.1, 3, '#ff3fa4', '#4a2fd0'), undefined, 0, 0.16);
      b.word('7 H', 0, 2.42, 0.62, '#fff');
      b.word('A DAY', 0, 1.99, 0.26, '#fff');
      for (let i = 0; i < 12; i++) {
        const lit = Math.floor(time * 3) % 12 === i;
        b.box(-0.68 + (i % 4) * 0.36, 1.35 - Math.floor(i / 4) * 0.4, 0.28, 0.28, lit ? '#fff' : ['#33e6ff', '#ffd84a', '#24d67a', '#ff8a3d', '#ff5f9e'][(i * 3) % 5], undefined, 0, 0.07);
      }
      b.box(-0.24, 2.78, 0.48, 0.09, '#0c0818', undefined, 0, 0.045);
      b.lamp(0, 1.6, 2.1, '#8a3fff');
    });
  });
};

const crow: Draw = ({ b, time }) => {
  // It flies low, with its book.
  const flap = Math.sin(time * 6);
  b.round(0, 0.04, 1, '#00000044', undefined, 0, 0.08);
  b.at(0, 2.5 + Math.sin(time * 6 - 1) * 0.12, 1, Math.sin(time * 1.1) * 0.07, () => {
    for (const side of [-1, 1]) {
      const lift = flap * 0.75;
      b.poly([[side * 0.2, 0.25], [side * 1.05, 0.5 + lift * 0.75], [side * 2.1, 0.3 + lift * 1.25], [side * 1.85, 0.04 + lift], [side * 1.6, 0.05 + lift * 0.9], [side * 1.4, -0.18 + lift * 0.7], [side * 1.12, -0.14 + lift * 0.5], [side * 0.9, -0.34 + lift * 0.3], [side * 0.25, -0.22]], '#1c1436', '#8f7bff', 0.035);
    }
    b.poly([[-0.16, -0.3], [-0.34, -0.95], [0, -0.85], [0.34, -0.95], [0.16, -0.3]], '#1c1436', '#8f7bff', 0.03);
    b.round(0, 0, 0.36, '#1c1436', '#8f7bff', 0.035, 1.2);
    b.round(0, 0.46, 0.25, '#1c1436', '#8f7bff', 0.035);
    for (const side of [-1, 1]) b.round(side * 0.1, 0.52, 0.045, YELLOW);
    b.poly([[-0.07, 0.44], [0.07, 0.44], [0, 0.2]], '#c9c4e8');
    for (const side of [-1, 1]) b.line([[side * 0.13, -0.38], [side * 0.18, -0.72]], '#c9c4e8', 0.045);
    b.at(0, -1.15, 1, flap * 0.05, () => {
      b.box(-0.5, -0.36, 1, 0.8, '#fff6dd', '#fff', 0.02);
      b.box(-0.54, -0.32, 1.02, 0.8, '#1f9c8a', '#8ffff0', 0.03);
      b.word('CORNEILLES', 0, 0.23, 0.145, '#fff');
      b.word('1', 0, -0.06, 0.42, YELLOW);
    });
  });
};

const robot: Draw = (ride) => {
  const { b, time } = ride;
  truck(ride, '#24d67a', () => {
    b.at(0, 1.05, 1, Math.sin(time * 1.2) * 0.03, () => {
      for (const side of [-1, 1]) b.line([[side * 0.55, 1], [side * 1.05, 0.75], [side * 1.12, 0.25]], '#8a94b8', 0.17);
      b.round(0, 0.72, 0.8, '#aab4d4', '#fff', 0.035);
      b.line([[-0.79, 0.72], [0.79, 0.72]], '#5a6288', 0.03);
      b.round(0, 0.7, 0.2, '#33e6ff', '#fff', 0.025);
      b.lamp(0, 0.7, 0.7, '#33a0ff');
      b.round(0, 1.88, 0.52, '#c3cbe6', '#fff', 0.035, 0.82);
      for (const side of [-1, 1]) {
        b.round(side * 0.2, 1.9, 0.14, '#1a0f33');
        b.round(side * 0.2, 1.9, 0.085, YELLOW);
        b.lamp(side * 0.2, 1.9, 0.3, '#ffd84a');
      }
      b.line([[0.1, 2.3], [0.18, 2.62]], '#8a94b8', 0.04);
      // A gosling on the shoulder, and grass that grew there
      b.at(0.72, 1.36, 1, Math.sin(time * 5) * 0.09, () => {
        b.round(0, 0.12, 0.23, YELLOW, '#fff3b8', 0.02, 0.85);
        b.round(-0.07, 0.42, 0.15, YELLOW, '#fff3b8', 0.02);
        b.round(-0.11, 0.45, 0.028, '#1a0f33');
        b.poly([[-0.2, 0.44], [-0.35, 0.4], [-0.2, 0.36]], '#ff8a3d');
      });
      for (let i = 0; i < 5; i++) b.line([[-0.7 + i * 0.09, 1.2], [-0.74 + i * 0.1, 1.42 + (i % 2) * 0.1]], '#24d67a', 0.035);
    });
  }, '28 FILMS');
};

const speakers: Draw = (ride) => {
  const { b, time } = ride;
  const beat = (1 - ((time * 1.75) % 1)) ** 2;
  truck(ride, PINK, () => {
    for (let i = 0; i < 6; i++) {
      const [x, y]: Spot = [((i % 3) - 1) * 1.04, 1.1 + Math.floor(i / 3) * 1.22];
      b.box(x - 0.49, y, 0.98, 1.17, '#241548', i % 2 ? CYAN : PINK, 0.035, 0.06);
      b.round(x, y + 0.45, 0.34 + beat * 0.03, '#0c0818', '#c9c4e8', 0.03);
      b.round(x, y + 0.45, 0.2 + beat * 0.05, '#4a3a8a');
      b.round(x, y + 0.95, 0.12 + beat * 0.02, '#0c0818', '#c9c4e8', 0.025);
    }
    for (let i = 0; i < 12; i++) {
      const tall = 0.12 + Math.abs(Math.sin(time * (3 + chance(i) * 5) + i)) * 0.65;
      b.box(-1.5 + i * 0.255, 3.58, 0.18, tall, i % 2 ? PINK : YELLOW, undefined, 0, 0.03);
    }
  }, '85,717');
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.875 + i / 2) % 1;
    b.c.globalAlpha *= 1 - t;
    b.round(0, 2.3, 1.6 + t * 1.6, undefined, PINK, 0.05);
    b.c.globalAlpha /= 1 - t || 1;
  }
};

const safe: Draw = (ride) => {
  const { b, time } = ride;
  // An armored car for a telephone in its box
  b.round(0, 0.04, 2, '#00000066', undefined, 0, 0.09);
  wheels(b, 1.2, 0.45);
  b.box(-1.55, 0.5, 3.1, 3.1, '#3a4468', '#c9d3f2', 0.06, 0.16);
  for (const x of [-1.4, 1.4]) for (let i = 0; i < 6; i++) b.round(x, 0.8 + i * 0.5, 0.045, '#c9d3f2');
  b.box(-1.15, 0.95, 2.3, 2.35, '#12081f', YELLOW, 0.05, 0.08);
  b.lamp(0, 2.1, 1.5, '#ffd84a');
  b.at(0, 2.12 + Math.sin(time * 1.6) * 0.06, 1, Math.sin(time * 0.9) * 0.08, () => {
    b.box(-0.55, -0.9, 1.1, 1.75, '#08060f', '#fff', 0.03, 0.05);
    b.box(-0.33, -0.65, 0.66, 1.2, '#1a1a26', '#c9c4e8', 0.03, 0.1);
    b.box(-0.27, -0.42, 0.54, 0.8, '#0c0818', undefined, 0, 0.02);
    for (let i = 0; i < 12; i++) b.box(-0.23 + (i % 4) * 0.125, 0.2 - Math.floor(i / 4) * 0.17, 0.09, 0.09, ['#24d67a', '#33a0ff', '#ffd84a', '#ff5f6e'][(i * 5) % 4], undefined, 0, 0.02);
    b.round(0, -0.53, 0.06, '#0c0818', '#c9c4e8', 0.015);
    // The seal
    const shine = ((time * 0.4) % 1.6) - 0.3;
    b.c.save();
    b.c.beginPath();
    b.c.rect(-0.55, -0.9, 1.1, 1.75);
    b.c.clip();
    b.poly([[shine - 0.6, -0.9], [shine - 0.35, -0.9], [shine + 0.35, 0.85], [shine + 0.1, 0.85]], '#ffffff55');
    b.c.restore();
  });
  tail(b, 1.2, 0.6, 0.4);
  b.box(-0.42, 0.57, 0.84, 0.28, '#f4f0ff', undefined, 0, 0.03);
  b.word('2007', 0, 0.7, 0.25, '#1a0f33');
};

const snowball: Draw = (ride) => {
  const { b, at, time } = ride;
  const size = mix(0.75, 1.55, smooth(clamp((at + 0.2) / 1.7)));
  truck(ride, '#8fd8ff', () => {
    b.round(0, 1 + size, size, b.fade(1, 1 + size * 2, '#a9c8f2', '#ffffff'), '#fff', 0.04);
    for (let i = 0; i < 7; i++) {
      const a = time * 0.9 + i * 0.9;
      b.curve(`M${Math.cos(a) * size * 0.65 - 0.14} ${1 + size + Math.sin(a) * size * 0.65}q.14 .1 .28 0`, undefined, '#8fb4e8', 0.035);
    }
    for (const side of [-1, 1]) b.round(side * size * 0.24, 1 + size * 1.15, size * 0.075, '#1a0f33');
    b.curve(`M${-size * 0.22} ${1 + size * 0.88}Q0 ${1 + size * 0.68} ${size * 0.22} ${1 + size * 0.88}`, undefined, '#1a0f33', 0.05);
  }, '65,000');
};

const gym: Draw = (ride) => {
  const { b, at, time } = ride;
  const second = smooth(clamp((at - 0.95) / 0.35));
  truck(ride, '#24d67a', () => {
    b.box(-1.55, 1.06, 3.1, 0.14, '#2f6fe0', '#8ff4ff', 0.03);
    if (second < 1) {
      // A scale, and a needle that stays in its lane
      b.at(0, 1.2, 1 - second, 0, () => {
        b.poly([[-1.1, 0], [1.1, 0], [0.8, 0.42], [-0.8, 0.42]], '#4a3a8a', '#fff', 0.035);
        b.round(0, 1.5, 1.12, '#fff', PINK, 0.09);
        const angle = (kg: number) => Math.PI / 2 - ((kg - 62) / 8) * 1.9;
        b.poly([[0, 1.5], ...Array.from({ length: 9 }, (_, i): Spot => [Math.cos(angle(60 + i / 2)) * 0.98, 1.5 + Math.sin(angle(60 + i / 2)) * 0.98])], '#24d67a88');
        for (let kg = 56; kg <= 68; kg += 2) {
          const a = angle(kg);
          b.line([[Math.cos(a) * 1.02, 1.5 + Math.sin(a) * 1.02], [Math.cos(a) * 0.9, 1.5 + Math.sin(a) * 0.9]], '#1a0f33', 0.035);
          b.word(String(kg), Math.cos(a) * 0.72, 1.5 + Math.sin(a) * 0.72, 0.24, '#1a0f33');
        }
        const a = angle(62 + Math.sin(time * 1.3) * 1.8);
        b.line([[0, 1.5], [Math.cos(a) * 0.92, 1.5 + Math.sin(a) * 0.92]], '#e8302f', 0.07);
        b.round(0, 1.5, 0.1, '#1a0f33');
      });
    }
    if (second > 0) {
      // Squats, then a jump
      const beat = time * 4.2;
      const low = clamp(-Math.sin(beat));
      const jump = clamp(Math.sin(beat)) * 0.55;
      b.at(0, 1.2 + jump, second, 0, () => {
        const hip = 0.95 - low * 0.42;
        for (const side of [-1, 1]) {
          b.line([[side * 0.14, hip], [side * (0.24 + low * 0.34), hip * 0.55], [side * 0.26, 0.08]], '#3b57c9', 0.24);
          b.box(side * 0.28 - 0.17, 0, 0.34, 0.15, '#fff', undefined, 0, 0.06);
          b.line([[side * 0.28, hip + 0.68], [side * (0.55 + jump * 0.3), hip + 0.55 + jump * 0.9], [side * (0.42 + jump * 0.5), hip + 0.72 + jump * 1.4]], '#ff8a1f', 0.17);
        }
        b.box(-0.32, hip - 0.06, 0.64, 0.92, '#ff8a1f', '#ffd0a0', 0.03, 0.18);
        b.round(0, hip + 1.16, 0.3, '#ffd3ae');
        b.curve(`M-.32 ${hip + 1.2}C-.32 ${hip + 1.68} .32 ${hip + 1.68} .32 ${hip + 1.2}Z`, '#e8302f');
        b.round(0, hip + 1.6, 0.1, '#fff');
      });
    }
  }, '60-64 KG');
};

/** Crates as large as what they cost, on a bed of 3 meters: name, amount, corner, size, color */
const CRATES: [string, number, number, number, number, number, string][] = [
  ['RENT', 16080, -1.5, 1.1, 1.36, 1.576, '#5d6bff'], ['INVESTED', 15830, -0.12, 1.1, 1.62, 1.303, '#24a86a'],
  ['BILLS', 11843, -1.5, 2.696, 1.36, 1.161, '#e8304e'], ['RESTAURANTS', 3853, -0.12, 2.423, 0.8, 0.642, '#ff8a3d'],
  ['GROCERIES', 2999, 0.7, 2.423, 0.8, 0.5, '#c23fa4'], ['BARS', 1367, 0.7, 2.943, 0.8, 0.228, '#1fa8c8'],
];
const crates: Draw = (ride) => {
  const { b, at, time } = ride;
  truck(ride, YELLOW, () => {
    CRATES.forEach(([name, value, x, y, w, h, color], i) => {
      const fall = smooth(clamp((at + 0.45 - i * 0.09) / 0.3));
      if (!fall) return;
      const loud = name === 'BILLS' ? smooth(clamp((at - 1.05) / 0.3)) : 0;
      const shake = loud * Math.sin(time * 28) * 0.02;
      b.at(x + w / 2 + shake, y + h / 2 + (1 - fall) * 2.6, 1 + loud * 0.12, shake, () => {
        if (loud) b.lamp(0, 0, 1.5, '#ff2040');
        b.box(-w / 2, -h / 2, w, h, color, '#fff', 0.03, 0.03);
        for (const side of [-1, 1]) b.line([[side * (w / 2 - 0.07), -h / 2 + 0.05], [side * (w / 2 - 0.07), h / 2 - 0.05]], '#ffffff55', 0.025);
        const size = Math.min(h * 0.4, (w * 1.55) / name.length, 0.42);
        b.word(name, 0, h > 0.4 ? size * 0.42 : 0, size, '#fff');
        if (h > 0.4) b.word(value.toLocaleString('en-US'), 0, -size * 0.6, size * 0.82, '#fff');
      });
    });
  }, '61,042');
};

const gold: Draw = (ride) => {
  const { b, at, time } = ride;
  // 61 bars, one for 10,000 euros: crypto, stocks, art, startups
  const kinds: [number, string, string][] = [[32, '#ff9a2e', '#ffe0a0'], [52, '#24c87a', '#c8ffd8'], [59, '#c25fff', '#f0d0ff'], [61, '#33c8ff', '#d0f8ff']];
  const lost = smooth(clamp((at - 2.1) / 0.3));
  truck(ride, YELLOW, () => {
    const count = Math.floor(mix(33, 61, smooth(clamp((at + 0.05) / 0.65))));
    const told = smooth(clamp((at - 1.05) / 0.4));
    let n = 0;
    for (let row = 0; n < count; row++) {
      const wide = 11 - row;
      for (let i = 0; i < wide && n < count; i++, n++) {
        const [x, y]: Spot = [(i - (wide - 1) / 2) * 0.285, 1.1 + row * 0.235];
        const [, color, edge] = told * 61 > n ? kinds.find(([end]) => n < end)! : [0, '#ffc21f', '#fff3b0'];
        b.poly([[x - 0.135, y], [x + 0.135, y], [x + 0.1, y + 0.2], [x - 0.1, y + 0.2]], color, edge, 0.018);
        if (Math.floor(time * 5) % 61 === n) b.lamp(x, y + 0.14, 0.5, '#fff6c0');
      }
    }
  }, '611,487');
  if (lost > 0) {
    // Three coins of five fall off the truck.
    for (let i = 0; i < 5; i++) {
      const drop = i < 3 ? ((time * 0.55 + i / 3) % 1) * lost : 0;
      b.at(-1.55 + i * 0.36 - drop * 1.2, 3.75 + Math.sin(time * 3 + i) * 0.05 + Math.sin(drop * Math.PI) * 0.5 - drop * drop * 3.4, lost, drop * 6, () => {
        b.round(0, 0, 0.23, i < 3 ? '#a89ab8' : '#24d67a', '#fff', 0.03);
        b.word('100', 0, -0.01, 0.17, '#1a0f33');
      });
    }
  }
};

const house: Draw = (ride) => {
  const { b, at } = ride;
  // The flat moves with its street front.
  truck(ride, '#ff8a3d', () => {
    b.box(-1.5, 1.05, 3, 2.7, b.fade(1, 3.8, '#e8975a', '#ffcf8a'), '#ffe9c0', 0.035, 0);
    b.poly([[-1.68, 3.75], [1.68, 3.75], [1.3, 4.35], [-1.3, 4.35]], '#d8593a', '#ffb090', 0.035);
    const open = smooth(clamp((at - 0.2) / 0.8));
    for (let i = 0; i < 6; i++) {
      const [x, y]: Spot = [((i % 3) - 1) * 0.95, 1.4 + Math.floor(i / 3) * 1.2];
      b.box(x - 0.22, y, 0.44, 0.82, chance(i) < open ? '#fff0a8' : '#3a2a5e', '#fff', 0.025, 0.02);
      if (chance(i) < open) b.lamp(x, y + 0.4, 0.6, '#ffb84a');
      for (const side of [-1, 1]) b.box(x + side * (0.24 + open * 0.09) - 0.09, y - 0.03, 0.18, 0.88, '#7fb8a8', '#d8fff0', 0.015, 0.01);
    }
    for (let i = 0; i < 9; i++) b.round(-1.2 + i * 0.3, 2.53 + chance(i) * 0.05, 0.075, i % 2 ? PINK : '#a48bff');
  }, 'AIX');
};

export const convoy: Record<string, Draw> = { years: billboard, godfather, run: donuts, body: gym, budget: crates, worth: gold, york: taxi, sleep: bed, screens: phone, crow, robot, music: speakers, safe, snowball, aix: house };
