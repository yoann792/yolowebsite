/** What each track shows, drawn with neon tubes in a square from -50 to 50. */
import { clamp, mix, smooth } from '../engine';

export interface Stage {
  c: CanvasRenderingContext2D;
  time: number;
  /** Screens scrolled in this scene */
  at: number;
  /** 1 on the beat, then down to 0 */
  beat: number;
  bands: number[];
  colors: [string, string, string];
}

const TAU = Math.PI * 2;
export const noise = (n: number) => {
  const x = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
};

type Spot = [number, number];
function tools({ c, colors }: Stage) {
  const tube = (color = colors[2], fill?: string, width = 1.3) => {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const shape = (spots: Spot[], closed = true) => {
    c.beginPath();
    spots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (closed) c.closePath();
  };
  const round = (x: number, y: number, r: number, from = 0, to = TAU) => {
    c.beginPath();
    c.arc(x, y, r, from, to);
  };
  const box = (x: number, y: number, w: number, h: number, r = 2) => {
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, r);
  };
  const at = (x: number, y: number, size: number, turn: number, draw: () => void) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(size, size);
    draw();
    c.restore();
  };
  const word = (text: string, x: number, y: number, size: number, color = colors[2]) => {
    c.font = `${size}px Audiowide, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, x, y);
  };
  return { tube, shape, round, box, at, word };
}
const veil = (color: string, alpha = '55') => color + alpha;

function ring({ c, bands, colors, time }: Stage, r: number, tall: number) {
  const count = 72;
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + time * 0.12;
    const level = bands[Math.abs((i % 36) - 18) % bands.length] ?? 0;
    c.strokeStyle = colors[i % 2];
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    c.lineTo(Math.cos(a) * (r + 1 + level * tall), Math.sin(a) * (r + 1 + level * tall));
    c.stroke();
  }
}

function mic(stage: Stage, live = 0) {
  const { tube, shape, round, box } = tools(stage);
  const [a, b, light] = stage.colors;
  shape([[-6, 4], [6, 4], [3.6, 40], [-3.6, 40]]);
  tube(light, veil(a));
  round(0, -7, 12 + live);
  tube(light, veil(b));
  const { c } = stage;
  c.save();
  c.clip();
  for (let i = -12; i <= 12; i += 4) {
    shape([[i - 12, -20], [i + 12, 6]], false);
    tube(light, undefined, 0.5);
    shape([[i + 12, -20], [i - 12, 6]], false);
    tube(light, undefined, 0.5);
  }
  c.restore();
  box(0, 3, 17, 4);
  tube(light, a);
}

function envelope(stage: Stage, open = 0) {
  const { tube, shape, box } = tools(stage);
  const [a, , light] = stage.colors;
  box(0, 0, 24, 16, 1.5);
  tube(light, veil(a, '66'));
  shape([[-12, -7.6], [0, mix(2, -16, open)], [12, -7.6]], false);
  tube(light);
}

type Draw = (stage: Stage) => void;

const back: Draw = (stage) => {
  const { at: here, beat, time, colors } = stage;
  const { at, box, shape, tube, word } = tools(stage);
  ring(stage, 34, 13);
  // Messages pile up: "when is it out?"
  const count = Math.floor(clamp(here / 1.1) * 24);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const r = 27 + noise(i) * 21;
    const age = clamp(here * 22 - i);
    at(Math.cos(a) * r, Math.sin(a) * r * 0.95 + Math.sin(time + i) * 1.3, 0.75 * smooth(age), Math.sin(time * 1.3 + i) * 0.1, () => {
      box(0, 0, 15, 9, 3.5);
      tube(colors[2], i % 2 ? colors[0] : colors[1], 0.8);
      shape([[-4, 4], [-6.5, 8], [0, 4.4]]);
      tube(colors[2], i % 2 ? colors[0] : colors[1], 0.8);
      word(i % 3 ? '?' : '???', 0, 0.4, 6.5, '#14081c');
    });
  }
  at(0, 2 - beat * 2, 0.86 + beat * 0.05, -0.35 + Math.sin(time) * 0.12, () => mic(stage, beat * 1.5));
};

const salary: Draw = (stage) => {
  const { at: here, time, beat, colors, c } = stage;
  const { at, box, round, tube, word, shape } = tools(stage);
  const out = smooth(clamp(here / 0.7));
  // A printer, and a payslip that never came out before
  c.save();
  c.beginPath();
  c.rect(-50, -16, 100, 80);
  c.clip();
  at(0, -52 + out * 54, 1, 0, () => {
    const zig: Spot[] = Array.from({ length: 13 }, (_, i) => [24 - i * 4, 34 + (i % 2) * 3]);
    shape([[-24, -34], [24, -34], ...zig]);
    tube(colors[2], '#f6fff8', 1);
    word('PAYSLIP', 0, -16, 8, '#0b3b22');
    c.fillStyle = '#0b3b22';
    for (let i = 0; i < 5; i++) c.fillRect(-18, -7 + i * 5, 14 + noise(i) * 12, 1.6);
    word('No. 1', 0, 25, 9, '#0c9a52');
  });
  c.restore();
  box(0, -20, 68, 16, 4);
  tube(colors[2], '#0f2a1d');
  box(0, -15, 56, 2.5, 1);
  tube(colors[0], '#000');
  round(27, -23, 1.8);
  tube(colors[2], beat > 0.4 ? colors[1] : '#0f2a1d', 0.6);
  for (let i = 0; i < 12; i++) {
    const t = (time * 0.4 + noise(i)) % 1;
    const x = (i % 2 ? 1 : -1) * (33 + noise(i + 5) * 12);
    at(x, mix(-54, 54, t), 1, 0, () => {
      c.scale(Math.cos(time * 4 + i), 1);
      round(0, 0, 5);
      tube(colors[2], colors[1], 0.8);
      word('€', 0, 0.6, 6.5, '#0b3b22');
    });
  }
};

const crowd: Draw = (stage) => {
  const { at: here, time, beat, colors, c } = stage;
  const { round, tube, word } = tools(stage);
  const come = clamp((here + 0.2) / 1.1);
  for (let i = 0; i < 488; i++) {
    const own = smooth(clamp(come * 1.7 - noise(i) * 0.7));
    const a = i * 2.39996;
    const packed = Math.sqrt(i / 488) * (30 + beat * 1.5);
    const far = 60 + noise(i + 7) * 30;
    const r = mix(far, packed, own);
    const turn = a + time * 0.12 + (1 - own) * 2.4;
    const [x, y] = [Math.cos(turn) * r, Math.sin(turn) * r];
    c.fillStyle = colors[i % 3];
    c.beginPath();
    c.arc(x, y - 0.75, 0.62, 0, TAU);
    c.arc(x, y + 0.75, 0.95, Math.PI, 0);
    c.fill();
  }
  round(0, 0, 33 + beat * 1.5);
  c.setLineDash([3, 3]);
  tube(colors[2], undefined, 0.7);
  c.setLineDash([]);
  if (come > 0.9) {
    c.globalAlpha = clamp((come - 0.9) * 10);
    round(0, 0, 16);
    tube(colors[2], '#0a1630', 1.2);
    word('488', 0, 0.8, 12);
    c.globalAlpha = 1;
  }
};

const heel: Draw = (stage) => {
  const { at: here, time, beat, colors, c } = stage;
  const { round, tube, shape, at } = tools(stage);
  at(-2, 2, 1, Math.sin(time * 2) * 0.02, () => {
    c.beginPath();
    c.moveTo(12, -46);
    c.bezierCurveTo(10, -26, 16, -10, 21, 4);
    c.bezierCurveTo(28, 18, 24, 32, 12, 32);
    c.bezierCurveTo(-2, 32, -6, 26, -18, 28);
    c.bezierCurveTo(-32, 34, -46, 32, -45, 24);
    c.bezierCurveTo(-44, 16, -30, 16, -20, 8);
    c.bezierCurveTo(-8, -2, -8, -24, -12, -46);
    tube(colors[2], veil(colors[0], '44'), 1.6);
    for (let i = 0; i < 4; i++) {
      round(-42 + i * 4.6, 18.6 - i * 1.6, 2.4, Math.PI * 0.95, Math.PI * 1.9);
      tube(colors[2], undefined, 0.8);
    }
    // The bandage goes around as the scroll goes.
    const turns = Math.floor(clamp((here - 0.1) / 0.9) * 6);
    for (let i = 0; i < turns; i++) {
      shape([[-13 + i * 1.6, -7 + i * 4.4], [18 + i * 1.6, -12 + i * 7], [20 + i * 1.2, -6 + i * 7], [-14 + i * 1.6, -2 + i * 4.4]]);
      tube(colors[0], '#fff6f0', 0.7);
    }
  });
  const pain = beat;
  for (let ringIndex = 0; ringIndex < 3; ringIndex++) {
    round(20, 24, 6 + ringIndex * 6 + pain * 4, -0.7, 1.7);
    c.globalAlpha = (1 - ringIndex * 0.28) * (0.3 + pain * 0.7);
    tube(colors[1], undefined, 1.8);
  }
  c.globalAlpha = 0.4 + pain * 0.6;
  for (const [x, y, turn] of [[38, 8, 0.5], [42, 28, 1.5], [30, 43, 2.4]] as const) {
    at(x, y, 0.9 + pain * 0.4, turn, () => {
      shape([[0, -9], [-4, 1], [0, 0], [-2, 9], [5, -2], [1, -1.4], [4, -9]]);
      tube(colors[2], '#ffd23d', 0.7);
    });
  }
  c.globalAlpha = 1;
};

const kyiv: Draw = (stage) => {
  const { at: here, time, colors, c } = stage;
  const { round, tube, shape, box, at } = tools(stage);
  const way = clamp(here / 1.6);
  // Golden domes grow at the end of the road.
  at(6, 4, mix(0.42, 0.95, smooth(way)), 0, () => {
    box(0, 0, 62, 22, 0);
    tube(colors[2], '#103a66');
    for (const [x, tall, r] of [[-25, 8, 5], [25, 8, 5], [-13, 15, 6.5], [13, 15, 6.5], [0, 24, 9]] as const) {
      box(x, -11 - tall / 2, r * 1.5, tall, 0);
      tube(colors[2], '#1a5a96', 0.9);
      const top = -11 - tall;
      c.beginPath();
      c.moveTo(x - r * 0.75, top);
      c.bezierCurveTo(x - r * 1.7, top - r * 0.9, x - r * 0.3, top - r * 1.3, x, top - r * 2.1);
      c.bezierCurveTo(x + r * 0.3, top - r * 1.3, x + r * 1.7, top - r * 0.9, x + r * 0.75, top);
      c.closePath();
      tube(colors[2], colors[0], 0.9);
      shape([[x, top - r * 2.1], [x, top - r * 2.1 - 5]], false);
      tube(colors[0], undefined, 1);
      shape([[x - 1.7, top - r * 2.1 - 3], [x + 1.7, top - r * 2.1 - 3]], false);
      tube(colors[0], undefined, 1);
    }
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.roundRect(i * 8 - 1.7, -4, 3.4, 9, [2, 2, 0, 0]);
      tube(colors[0], '#ffe9a0', 0.5);
    }
  });
  shape([[-6, 14], [14, 14], [44, 50], [-44, 50]]);
  tube(colors[1], '#0a1c33');
  for (let i = 0; i < 6; i++) {
    const t = ((i / 6 + time * 0.12 + here * 0.6) % 1) ** 2;
    shape([[mix(4, 0, t) - 0.3 - t * 1.6, mix(15, 50, t)], [mix(4, 0, t) + 0.3 + t * 1.6, mix(15, 50, t)], [mix(4, 0, t) + 0.4 + t * 1.8, mix(16, 57, t)], [mix(4, 0, t) - 0.4 - t * 1.8, mix(16, 57, t)]]);
    tube(colors[0], colors[0], 0.2);
  }
  // The walker
  const step = Math.sin(time * 5 + here * 14);
  const lift = Math.abs(step) * 1.2;
  at(-13, 30 - lift, 1.05, 0.05, () => {
    for (const side of [1, -1]) {
      const swing = step * side;
      shape([[0, 4], [swing * 4, 9.5], [swing * 6.5 - 1, 16 - Math.max(0, -swing) * 3], [swing * 6.5 + 2.4, 16 - Math.max(0, -swing) * 3]], false);
      tube(colors[2], undefined, 2.4);
      shape([[0, -7], [-swing * 4.5, -1], [-swing * 3 + 3.5, 3]], false);
      tube(colors[1], undefined, 2);
    }
    box(0, -2, 6.5, 13, 3);
    tube(colors[2], colors[1], 1);
    box(-4, -3, 4, 9, 1.6);
    tube(colors[2], colors[0], 0.8);
    round(0.6, -13, 4);
    tube(colors[2], '#ffd9b8', 1);
  });
};

const sleep: Draw = (stage) => {
  const { at: here, time, colors, c } = stage;
  const { round, tube, at, word, shape } = tools(stage);
  for (let i = 0; i < 40; i++) {
    c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + i * 1.7));
    c.fillStyle = colors[2];
    c.fillRect((noise(i) - 0.5) * 110, (noise(i + 60) - 0.5) * 92, 0.9, 0.9);
  }
  c.globalAlpha = 1;
  at(0, Math.sin(time * 0.7) * 2 - 5, 1, -0.2 + Math.sin(time * 0.5) * 0.05, () => {
    c.beginPath();
    c.arc(0, 0, 27, 0.75, TAU - 0.75);
    c.arc(13, 0, 19.5, TAU - 1.22, 1.22, true);
    c.closePath();
    tube(colors[2], '#ffe9a8', 1.4);
    round(-14, -5, 3, 0.2, Math.PI - 0.2);
    tube('#4a3a9a', undefined, 1.2);
    round(-11, 9, 2.4, 0, Math.PI);
    tube('#4a3a9a', undefined, 1.2);
    c.beginPath();
    c.moveTo(-23, -15);
    c.quadraticCurveTo(-18, -44, 16, -31);
    c.quadraticCurveTo(-2, -32, 0, -26);
    c.closePath();
    tube(colors[2], colors[0], 1.2);
    round(17, -29, 3.6);
    tube(colors[2], '#fff', 0.8);
  });
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.18 + i / 4) % 1;
    c.globalAlpha = Math.sin(t * Math.PI);
    at(12 + t * 26 + Math.sin(t * 7) * 3, 0 - t * 42, 1, 0.2, () => word('Z', 0, 0, 5 + t * 9));
  }
  c.globalAlpha = 1;
  // Sheep over the fence
  shape([[-50, 47], [50, 47]], false);
  tube(colors[1], undefined, 0.9);
  for (const x of [-4, 4]) {
    shape([[x, 47], [x, 33]], false);
    tube(colors[2], undefined, 1.6);
  }
  shape([[-9, 38], [9, 38]], false);
  tube(colors[2], undefined, 1.6);
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.1 + here * 0.25 + i / 3) % 1;
    const x = mix(-58, 58, t);
    at(x, 41 - Math.max(0, 1 - (x / 17) ** 2) * 19, 0.9, clamp(x / 20, -1, 1) * 0.35, () => {
      for (const leg of [-4, 4]) {
        shape([[leg, 3], [leg + Math.sin(time * 6 + leg) * 1.4, 7.6]], false);
        tube('#2b2357', undefined, 1.5);
      }
      c.beginPath();
      for (let k = 0; k < 7; k++) c.arc(Math.cos((k / 7) * TAU) * 5.6, Math.sin((k / 7) * TAU) * 3, 3.2, 0, TAU);
      c.fillStyle = '#fff';
      c.fill();
      round(8, -2, 2.8);
      tube('#fff', '#2b2357', 0.6);
    });
  }
};

const inbox: Draw = (stage) => {
  const { at: here, time, beat, colors, c } = stage;
  const { at, round, tube, word } = tools(stage);
  // A tunnel of mail
  for (let i = 0; i < 34; i++) {
    const deep = 1 - ((noise(i) + time * 0.22 + here * 0.3) % 1);
    const near = 1 / (deep * 3 + 0.35);
    const a = i * 2.4 + time * 0.1;
    c.globalAlpha = clamp((1 - deep) * 3) * clamp(deep * 9);
    at((Math.cos(a) * 26 * near), Math.sin(a) * 26 * near, near * 0.62, Math.sin(time * 1.4 + i) * 0.4, () => envelope(stage, 0.5 + 0.5 * Math.sin(time * 3 + i)));
  }
  c.globalAlpha = 1;
  round(0, 0, 19 + beat * 2);
  tube(colors[2], '#ff2e4d', 2);
  word(String(Math.floor(553 * clamp((here + 0.1) / 0.9))), 0, 1, 14, '#fff');
};

const silence: Draw = (stage) => {
  const { at: here, colors, c } = stage;
  const { shape, tube, word } = tools(stage);
  // Nothing moves but the scroll. The book stays shut.
  shape([[-30, 14], [6, 26], [32, 10], [-4, 0]]);
  tube(colors[2], '#2c323d', 1);
  shape([[-30, 14], [-30, 24], [6, 36], [6, 26]]);
  tube(colors[2], '#c9cfda', 1);
  shape([[6, 26], [6, 36], [32, 20], [32, 10]]);
  tube(colors[2], '#dfe4ec', 1);
  for (let i = 1; i < 4; i++) {
    shape([[-30, 14 + i * 2.5], [6, 26 + i * 2.5], [32, 10 + i * 2.5]], false);
    tube('#8a94a6', undefined, 0.4);
  }
  c.globalAlpha = clamp((here + 0.2) * 2);
  word('0', 0, -24, 48);
  c.globalAlpha = 1;
};

const screen: Draw = (stage) => {
  const { at: here, time, beat, colors, c } = stage;
  const { at, round, tube, shape, box } = tools(stage);
  const second = smooth(clamp((here - 0.95) / 0.4));
  if (second < 1) {
    // A dancer covered in gold, who comes out of a lake
    c.globalAlpha = 1 - second;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.ellipse(0, 41, 14 + i * 8 + beat * 2, 2.5 + i * 1.7, 0, 0, TAU);
      tube(i % 2 ? '#2fd6c3' : colors[1], undefined, 0.7);
    }
    at(Math.sin(time * 1.6) * 3, 0, 1, Math.sin(time * 2.2) * 0.12, () => {
      for (let i = 0; i < 26; i++) {
        const a = Math.PI + ((i + 0.5) / 26) * Math.PI;
        const r = 21 + (i % 2) * 5 + Math.sin(time * 6 + i) * 1.3;
        shape([[Math.cos(a) * 12, -13 + Math.sin(a) * 12], [Math.cos(a) * r, -13 + Math.sin(a) * r]], false);
        tube(i % 3 ? colors[0] : '#2fd6c3', undefined, 1.2);
        round(Math.cos(a) * r, -13 + Math.sin(a) * r, 1.6);
        tube(colors[2], i % 2 ? colors[1] : colors[0], 0.5);
      }
      c.beginPath();
      c.ellipse(0, -9, 11, 14.5, 0, 0, TAU);
      tube(colors[2], '#5a2430', 1.2);
      for (const side of [-1, 1]) {
        c.beginPath();
        c.ellipse(side * 4.4, -9, 3, 1.5, side * -0.15, 0, TAU);
        tube(colors[0], '#fff', 0.8);
        round(side * 4.4, -9, 1);
        tube('#2fd6c3', '#111', 0.4);
        shape([[side * 5.5, 5], [side * 24, 12], [side * (33 + Math.sin(time * 2.2) * 4), -6 - Math.cos(time * 2.2 + side) * 9]], false);
        tube(colors[0], undefined, 3.4);
      }
      shape([[-2.6, -1], [0, 0.4], [2.6, -1], [0, 1.8]]);
      tube(colors[1], colors[1], 0.6);
      for (let row = 0; row < 7; row++) {
        for (let i = 0; i < 9 - Math.abs(row - 3) * 0.6; i++) {
          const x = (i - 4) * (2.6 + row * 0.35);
          round(x + Math.sin(time * 5 + row) * 0.6, 8 + row * 4.4, 1.7);
          tube(colors[2], (i + row) % 3 ? colors[0] : colors[1], 0.35);
        }
      }
    });
  }
  if (second > 0) {
    // A caped hero nobody should trust
    c.globalAlpha = second;
    const shake = Math.sin(time * 40) * 0.3 * beat;
    for (const side of [-1, 1]) {
      shape([[side * 4.5 + shake, -20], [side * 60, 30 + Math.sin(time * 1.4) * 12], [side * 60, 38 + Math.sin(time * 1.4) * 12]]);
      tube('#ff2e2e', '#ff2e2ecc', 0.8);
    }
    shape([[-20, 0], [20, 0], [34, 50], [-34, 50]]);
    tube(colors[2], '#d8232f', 1);
    shape([[-22, -1], [22, -1], [15, 34], [-15, 34]]);
    tube(colors[2], '#1f49b8', 1.2);
    box(0, -20, 19, 24, 8);
    tube(colors[2], '#f5c9a4', 1.2);
    c.beginPath();
    c.moveTo(-10, -19);
    c.bezierCurveTo(-14, -40, 14, -40, 10, -19);
    c.bezierCurveTo(7, -29, -5, -26, -10, -19);
    tube(colors[2], '#ffd76a', 1);
    for (const side of [-1, 1]) {
      round(side * 4.5, -19.6, 1.7);
      tube('#fff', '#ff2e2e', 0.6);
      shape([[side * 2, -23.6], [side * 7.6, -22.6]], false);
      tube('#8a5a1c', undefined, 1);
      shape([[side * 9, 2], [side * 23, 6]], false);
      tube(colors[0], undefined, 2.4);
    }
    shape([[-3.6, -12], [0, -11], [4, -12.6]], false);
    tube('#7a2a2a', undefined, 1);
    shape(Array.from({ length: 10 }, (_, i): Spot => [Math.cos((i / 10) * TAU - Math.PI / 2) * (i % 2 ? 3 : 7), 14 + Math.sin((i / 10) * TAU - Math.PI / 2) * (i % 2 ? 3 : 7)]));
    tube(colors[2], colors[0], 0.8);
  }
  c.globalAlpha = 1;
};

const lana: Draw = (stage) => {
  const { time, beat, bands, colors, c } = stage;
  const { round, tube, box, at } = tools(stage);
  const heart = (size: number) => {
    c.beginPath();
    c.moveTo(0, size * 0.9);
    c.bezierCurveTo(-size * 1.5, -size * 0.1, -size * 0.8, -size * 1.15, 0, -size * 0.42);
    c.bezierCurveTo(size * 0.8, -size * 1.15, size * 1.5, -size * 0.1, 0, size * 0.9);
  };
  for (let i = 3; i >= 0; i--) {
    c.globalAlpha = 1 - i * 0.22;
    heart(24 + i * 6 + beat * (2 + i));
    tube(i % 2 ? colors[1] : colors[0], i ? undefined : veil(colors[0], '77'), 1.6);
  }
  c.globalAlpha = 1;
  c.save();
  heart(24 + beat * 2);
  c.clip();
  for (let i = 0; i < 14; i++) {
    const tall = 3 + (bands[i] ?? 0) * 30;
    box(-27 + i * 4.2, 0, 2.6, tall, 1);
    c.fillStyle = colors[2];
    c.fill();
  }
  c.restore();
  // Headphones on it
  round(0, -3, 34, Math.PI * 1.02, Math.PI * 1.98);
  tube(colors[2], undefined, 4);
  round(0, -3, 34, Math.PI * 1.02, Math.PI * 1.98);
  tube('#241031', undefined, 2);
  for (const side of [-1, 1]) {
    box(side * 34, 3, 11, 24, 5);
    tube(colors[2], '#241031', 1.4);
    box(side * 29, 3, 5, 19, 2.5);
    tube(colors[2], colors[1], 1);
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.35 + i / 3) % 1;
      c.globalAlpha = 1 - t;
      at(side * (42 + t * 12), -10 - t * 32, 1.1, side * 0.2, () => {
        round(-2, 4, 2.4);
        tube(colors[2], colors[2], 0.4);
        c.beginPath();
        c.moveTo(0.2, 4);
        c.lineTo(0.2, -6);
        c.quadraticCurveTo(4, -4, 5, 0);
        tube(colors[2], undefined, 1.1);
      });
      c.globalAlpha = 1;
    }
  }
};

const TOYS: ((stage: Stage) => void)[] = [
  (stage) => {
    // A car with doors like wings
    const { shape, round, tube } = tools(stage);
    const { time } = stage;
    const open = 0.5 + 0.5 * Math.sin(time * 1.4);
    for (const side of [-1, 1]) {
      shape([[side * 5, -9], [side * (18 + open * 5), -9 - open * 19], [side * (22 + open * 5), -5 - open * 17], [side * 14, 0]]);
      tube('#fff', '#9fb6c8', 1);
    }
    shape([[-24, 4], [-19, -1], [-12, -10], [12, -10], [19, -1], [24, 4], [24, 12], [-24, 12]]);
    tube('#fff', '#c3d0da', 1.2);
    shape([[-14, -1], [-9.5, -8], [9.5, -8], [14, -1]]);
    tube('#fff', '#22384c', 0.8);
    for (const side of [-1, 1]) {
      shape([[side * 12, 4], [side * 22, 4], [side * 22, 8], [side * 12, 8]]);
      tube('#fff', '#ffe27a', 0.6);
      round(side * 16, 13, 4.6);
      tube('#fff', '#1a1a22', 1);
    }
  },
  (stage) => {
    // A robot
    const { box, round, tube, shape } = tools(stage);
    const { time, beat } = stage;
    for (const side of [-1, 1]) {
      box(side * 6, 20 + Math.max(0, Math.sin(time * 6) * side) * -2, 7, 10, 1);
      tube('#fff', '#8f1f1a', 1);
      shape([[side * 13, -2], [side * 21, 3 + Math.sin(time * 6 + side) * 5], [side * 20, 12 + Math.sin(time * 6 + side) * 5]], false);
      tube('#ffd93d', undefined, 3.4);
    }
    box(0, 5, 25, 23, 3);
    tube('#fff', '#e8352b', 1.2);
    box(0, 4, 15, 10, 1);
    tube('#fff', '#1c2b45', 0.8);
    for (let i = 0; i < 4; i++) {
      box(-5.2 + i * 3.5, 6 - i * beat, 2, 4 + i * beat * 2, 0.4);
      tube('#ffd93d', '#ffd93d', 0.2);
    }
    box(0, -15, 19, 14, 3);
    tube('#fff', '#e8352b', 1.2);
    for (const side of [-1, 1]) {
      round(side * 4.4, -16, 2.9);
      tube('#fff', beat > 0.4 ? '#ffd93d' : '#7fe8ff', 0.8);
    }
    shape([[0, -22], [0, -28]], false);
    tube('#fff', undefined, 1);
    round(0, -29, 2);
    tube('#fff', '#ffd93d', 0.6);
  },
  (stage) => {
    // Bricks that click together
    const { box, tube, round, shape } = tools(stage);
    const drop = Math.abs(Math.sin(stage.time * 2)) * 7;
    [['#2f6fe0', 18, 0], ['#ffd93d', 8, 0], ['#e8352b', -2 - drop, 5]].forEach(([color, y, x]) => {
      for (let i = 0; i < 4; i++) {
        box(Number(x) - 14 + i * 9.4, Number(y) - 6.5, 5.6, 3.5, 0.8);
        tube('#fff', String(color), 0.9);
      }
      box(Number(x), Number(y), 40, 10, 1);
      tube('#fff', String(color), 1.1);
    });
    // A starry night on the bricks
    round(12, 8, 2.5);
    tube('#2f6fe0', '#fff8c9', 0.6);
    shape([[-12, 11], [-9, 5], [-6, 11]]);
    tube('#2f6fe0', '#1c2b45', 0.6);
  },
  (stage) => {
    // A doll in a big dress
    const { round, tube, box, shape } = tools(stage);
    const { c, time } = stage;
    c.beginPath();
    c.moveTo(-4, -4);
    c.quadraticCurveTo(-8, 14, -23 + Math.sin(time * 2), 25);
    c.quadraticCurveTo(0, 31, 23 + Math.sin(time * 2), 25);
    c.quadraticCurveTo(8, 14, 4, -4);
    c.closePath();
    tube('#fff', '#ff7ab8', 1.2);
    for (let i = 0; i < 9; i++) {
      round(-14 + (i % 5) * 7, 13 + Math.floor(i / 5) * 8, 1.7);
      tube('#fff', '#17131f', 0.5);
    }
    box(0, -8, 9, 12, 3);
    tube('#fff', '#17131f', 1);
    for (const side of [-1, 1]) {
      shape([[side * 4, -11], [side * 13, -5], [side * 16, 2]], false);
      tube('#ffd9c2', undefined, 2);
    }
    round(0, -21, 9);
    tube('#fff', '#ffe27a', 1);
    round(0, -19.5, 6.4);
    tube('#fff', '#ffe0cc', 0.8);
    for (const side of [-1, 1]) {
      round(side * 2.6, -19.6, 1.5);
      tube('#fff', '#2b6fd6', 0.5);
    }
  },
];

const toys: Draw = (stage) => {
  const { at: here, time, beat, colors } = stage;
  const { at, tube, shape } = tools(stage);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + time * 0.15;
    shape([[0, 0], [Math.cos(a) * 70, Math.sin(a) * 70], [Math.cos(a + TAU / 32) * 70, Math.sin(a + TAU / 32) * 70]]);
    stage.c.fillStyle = i % 2 ? veil(colors[0], '30') : veil(colors[1], '30');
    stage.c.fill();
  }
  // Each toy pops out of the box in its turn.
  const turn = clamp((here + 0.1) / 1.9, 0, 0.999) * TOYS.length;
  TOYS.forEach((toy, i) => {
    const age = turn - i;
    if (age < 0 || age > 1.12) return;
    const inside = smooth(clamp(age * 4));
    const leave = i === TOYS.length - 1 ? 0 : smooth(clamp((age - 0.88) * 4.2));
    const jump = Math.sin(clamp(age * 4) * Math.PI) * 9;
    at(leave * -80, 30 - inside * 38 - jump - beat * 1.5, 0.3 + inside * 1.05, Math.sin(time * 2) * 0.06 - leave, () => toy(stage));
  });
  shape([[-26, 28], [26, 28], [22, 50], [-22, 50]]);
  tube(colors[2], '#7a2ad6', 1.4);
  for (const side of [-1, 1]) {
    shape([[side * 26, 28], [side * 42, 21 + Math.sin(time * 3) * 1.5], [side * 38, 30], [side * 25, 34]]);
    tube(colors[2], '#5a1aa8', 1.2);
  }
  shape(Array.from({ length: 10 }, (_, i): Spot => [Math.cos((i / 10) * TAU - Math.PI / 2) * (i % 2 ? 3 : 7), 39 + Math.sin((i / 10) * TAU - Math.PI / 2) * (i % 2 ? 3 : 7)]));
  tube(colors[2], colors[1], 0.8);
};

const guests: Draw = (stage) => {
  const { at: here, time, bands, colors, c } = stage;
  const { at, word, round, tube } = tools(stage);
  const count = Math.round(clamp((here + 0.1) / 0.8) * 22);
  // Later, what did not make it to the album is scratched.
  const cut = smooth(clamp((here - 0.95) / 0.35));
  if (cut < 1) {
    c.globalAlpha = 1 - cut;
    for (let i = 0; i < count; i++) {
      const a = (i / 22) * TAU + time * 0.1;
      const live = (bands[i % 14] ?? 0) * 5;
      at(Math.cos(a) * (37 - live), Math.sin(a) * (37 - live), 0.36, a - Math.PI / 2, () => mic(stage, live * 0.8));
    }
    word(String(count), 0, 1, 27 + (bands[2] ?? 0) * 5);
    c.globalAlpha = 1;
  }
  if (cut > 0) {
    const items: [string, string][] = [['TYPYC', '#ff8a3d'], ['KITCHEN', '#3dffc0'], ['2 CARS', '#ff5f9e']];
    items.forEach(([name, color], i) => {
      const age = clamp((here - 1.1 - i * 0.16) / 0.18);
      at((1 - smooth(clamp((here - 0.95 - i * 0.12) / 0.3))) * 90, -28 + i * 28, 1, (i - 1) * 0.05, () => {
        round(-32, 0, 10);
        tube(colors[2], '#101820', 1.2);
        round(-32, 0, 3);
        tube(colors[2], color, 1);
        c.textAlign = 'left';
        c.font = '13px Audiowide, sans-serif';
        c.fillStyle = color;
        c.fillText(name, -18, 1);
        c.beginPath();
        c.moveTo(-20, 2);
        c.lineTo(-20 + 66 * age, 2 - 4 * age);
        tube('#fff', undefined, 2.2);
      });
    });
  }
};

const body: Draw = (stage) => {
  const { at: here, time, beat, colors, c } = stage;
  const { round, tube, shape, box, at, word } = tools(stage);
  const second = smooth(clamp((here - 1) / 0.35));
  if (second < 1) {
    // A dial that stops where it should
    c.globalAlpha = 1 - second;
    const settle = smooth(clamp((here + 0.2) / 0.75));
    const kilos = mix(56, 62.5, settle) + Math.sin(time * 9) * (1 - settle) * 1.2;
    const angle = (kg: number) => -Math.PI / 2 + ((kg - 60) / 10) * 2.1;
    round(0, 0, 41);
    tube(colors[2], veil(colors[0], '22'), 1.6);
    round(0, 0, 33, angle(62), angle(63));
    tube(colors[0], undefined, 5 + beat * 2);
    for (let kg = 52; kg <= 68; kg++) {
      const a = angle(kg);
      const long = kg % 4 ? 3 : 6;
      shape([[Math.cos(a) * 38, Math.sin(a) * 38], [Math.cos(a) * (38 - long), Math.sin(a) * (38 - long)]], false);
      tube(colors[2], undefined, kg % 4 ? 0.7 : 1.3);
      if (kg % 4 === 0) word(String(kg), Math.cos(a) * 26, Math.sin(a) * 26, 5.4);
    }
    const a = angle(kilos);
    shape([[Math.cos(a + 1.57) * 2.4, Math.sin(a + 1.57) * 2.4], [Math.cos(a) * 34, Math.sin(a) * 34], [Math.cos(a - 1.57) * 2.4, Math.sin(a - 1.57) * 2.4]]);
    tube(colors[1], colors[1], 1);
    round(0, 0, 3.4);
    tube(colors[2], '#0b1622', 1);
    box(0, 22, 30, 12, 3);
    tube(colors[2], '#0b1622', 1);
    word(kilos.toFixed(1), 0, 22.6, 9, colors[0]);
  }
  if (second > 0) {
    // Pull-ups, until the elbow hurts
    c.globalAlpha = second;
    const hurt = smooth(clamp((here - 1.7) / 0.3));
    const up = (0.5 - 0.5 * Math.cos(time * 2.6)) * (1 - hurt * 0.85);
    const y = mix(6, -17, up);
    shape([[-46, -36], [46, -36]], false);
    tube(colors[2], undefined, 3);
    for (const side of [-1, 1]) {
      const elbow: Spot = [side * mix(19, 27, up), mix(-19, -13, up)];
      shape([[side * 18, -36], elbow, [side * 9, y + 6]], false);
      tube(colors[2], undefined, 5.6);
      shape([[side * 18, -36], elbow, [side * 9, y + 6]], false);
      tube('#ffcfa6', undefined, 3.8);
      shape([[side * 4, y + 28], [side * 6, y + 39], [side * 4 - 3, y + 48]], false);
      tube(colors[2], undefined, 6);
      shape([[side * 4, y + 28], [side * 6, y + 39], [side * 4 - 3, y + 48]], false);
      tube('#1f49b8', undefined, 4.2);
      if (side > 0) {
        for (let i = 0; i < 3; i++) {
          round(elbow[0], elbow[1], 4 + i * 5 + beat * 3);
          c.globalAlpha = second * hurt * (1 - i * 0.3);
          tube(colors[1], undefined, 1.8);
        }
        c.globalAlpha = second;
      }
    }
    box(0, y + 17, 20, 25, 6);
    tube(colors[2], colors[0], 1.2);
    round(0, y - 5, 8.4);
    tube(colors[2], '#ffcfa6', 1.2);
    shape([[-8.6, y - 6], [-6, y - 13], [6, y - 13], [8.6, y - 6]]);
    tube(colors[2], '#e8352b', 1);
    round(0, y - 15, 2.2);
    tube(colors[2], '#fff', 0.7);
    at(0, 0, 1, 0, () => {
      for (const side of [-1, 1]) {
        round(side * 3, y - 3.6, hurt > 0.5 ? 0.6 : 0.9);
        tube('#14081c', '#14081c', 0.5);
      }
      round(0, hurt > 0.5 ? y + 2.6 : y - 1.4, 2.4, hurt > 0.5 ? Math.PI * 1.15 : Math.PI * 0.15, hurt > 0.5 ? Math.PI * 1.85 : Math.PI * 0.85);
      tube('#14081c', undefined, 0.8);
    });
  }
  c.globalAlpha = 1;
};

const SPENT: [string, number][] = [['RENT', 15950], ['BILLS', 6744], ['FOOD OUT', 3334], ['CLOTHES', 1100], ['GROCERY', 1050], ['BARS', 888]];
const budget: Draw = (stage) => {
  const { at: here, time, beat, bands, colors, c } = stage;
  const { round, tube, shape, box, at, word } = tools(stage);
  const second = smooth(clamp((here - 1) / 0.35));
  if (second < 1) {
    // An equalizer: one light for 600 euros
    c.globalAlpha = 1 - second;
    box(0, 0, 100, 92, 4);
    tube(colors[2], '#0a141fcc', 1.2);
    SPENT.forEach(([name, value], i) => {
      const x = -41 + i * 16.4;
      const grown = smooth(clamp((here + 0.25 - i * 0.05) / 0.5));
      const lights = (value / 600) * grown;
      for (let k = 0; k < 27; k++) {
        const on = clamp(lights - k);
        const top = k >= Math.floor(lights) - 1;
        box(x, 33 - k * 2.45, 12, 1.7, 0.3);
        c.fillStyle = on > 0 ? (k > 17 ? '#ff4b3e' : k > 9 ? '#ffd93d' : colors[0]) : '#ffffff12';
        c.globalAlpha = (1 - second) * (on > 0 ? (top ? 0.55 + 0.45 * (bands[i * 2] ?? 0) + beat * 0.2 : 1) * Math.max(0.35, on) : 1);
        c.fill();
      }
      c.globalAlpha = 1 - second;
      word(name, x, 40, name.length > 6 ? 2.7 : 3.3);
      word(Math.round(value * grown).toLocaleString('en-US'), x, 33 - Math.max(1, lights) * 2.45 - 2.4, 3.9, '#fff');
    });
  }
  if (second > 0) {
    // The building, and the flat that leaves it
    c.globalAlpha = second;
    const gone = smooth(clamp((here - 1.45) / 0.45));
    shape([[-34, -18], [0, -40], [34, -18]]);
    tube(colors[2], '#d8593a', 1.4);
    box(0, 13, 60, 62, 0);
    tube(colors[2], '#5b2c1e', 1.4);
    for (let i = 0; i < 6; i++) {
      const [x, y] = [i % 2 ? 14 : -14, -6 + Math.floor(i / 2) * 20];
      const sold = i === 1;
      if (sold) {
        box(x, y, 21, 15, 0);
        tube(colors[1], '#0a141f', 1);
      }
      at(x + (sold ? gone * 17 : 0), y - (sold ? gone * 13 : 0), sold ? 1 + gone * 0.35 : 1, sold ? gone * 0.16 : 0, () => {
        box(0, 0, 21, 15, 0.6);
        tube(colors[2], sold ? colors[0] : '#ffd98a', sold ? 1.4 : 0.9);
        shape([[0, -7.5], [0, 7.5]], false);
        tube('#5b2c1e', undefined, 1);
        shape([[-10.5, 0], [10.5, 0]], false);
        tube('#5b2c1e', undefined, 1);
        if (sold && gone > 0.4) {
          box(0, 0, 20, 7.6, 1);
          tube('#fff', '#e8352b', 0.9);
          word('SOLD', 0, 0.4, 5.6, '#fff');
        }
      });
    }
    for (let i = 0; i < 9; i++) {
      const t = (time * 0.35 + noise(i)) % 1;
      c.globalAlpha = second * gone * (1 - t);
      at(26 + (noise(i + 4) - 0.5) * 34, -20 - t * 28, 1, 0, () => {
        c.scale(Math.cos(time * 4 + i), 1);
        round(0, 0, 3.6);
        tube(colors[2], '#ffd93d', 0.7);
      });
    }
  }
  c.globalAlpha = 1;
};

const drop: Draw = (stage) => {
  const { at: here, time, beat, colors, c } = stage;
  const { round, tube, shape, box, at, word } = tools(stage);
  const second = smooth(clamp((here - 1) / 0.35));
  if (second < 1) {
    // The level falls with the scroll, to the scale.
    c.globalAlpha = 1 - second;
    const fall = smooth(clamp((here + 0.1) / 0.7));
    const value = mix(245000, 197775, fall);
    const high = (euros: number) => 40 - (euros / 245000) * 76;
    for (let i = 0; i < 5; i++) {
      shape([[-48, high(i * 61250)], [48, high(i * 61250)]], false);
      tube(veil(colors[2], '44'), undefined, 0.5);
    }
    box(-27, (high(245000) + 40) / 2, 26, 40 - high(245000), 1);
    c.setLineDash([2.4, 2]);
    tube(colors[2], veil(colors[1], '30'), 1);
    c.setLineDash([]);
    word('2021', -27, 45, 5);
    word('245,000', -27, high(245000) - 4, 5.4);
    const top = high(value) + (fall > 0.95 ? beat * 0.8 : 0);
    box(20, (top + 40) / 2, 34, 40 - top, 1);
    tube(colors[2], veil(colors[0], 'cc'), 1.4);
    word('2022', 20, 45, 5);
    word(Math.round(value).toLocaleString('en-US'), 20, top + 9, 7.4, '#fff');
    word(`-${Math.round((1 - value / 245000) * 100)}%`, 20, (top + 50) / 2, 11, '#fff');
    for (let i = 0; i < 12; i++) {
      const t = (time * 0.9 + noise(i)) % 1;
      const x = 5 + noise(i + 8) * 30;
      c.globalAlpha = (1 - second) * (1 - t) * 0.8;
      shape([[x, top - 26 + t * 24], [x, top - 20 + t * 24]], false);
      tube(colors[0], undefined, 1.1);
    }
  }
  if (second > 0) {
    // A door of steel, and the coins behind it
    c.globalAlpha = second;
    const shut = smooth(clamp((here - 1.25) / 0.55));
    box(0, 0, 88, 84, 6);
    tube(colors[2], '#141a33', 1.6);
    round(0, 0, 34);
    tube(colors[2], '#05070f', 1.4);
    c.save();
    round(0, 0, 33);
    c.clip();
    for (let i = 0; i < 26; i++) {
      const row = Math.floor(i / 7);
      const [x, y] = [-26 + (i % 7) * 8.7 + (row % 2) * 4, 27 - row * 8.4 + Math.sin(time * 2 + i) * 0.4];
      round(x, y, 5);
      tube('#fff3c0', i % 3 ? '#ffb02e' : '#8f9bff', 0.8);
      word(i % 3 ? 'B' : 'E', x, y + 0.4, 5, '#2a1800');
    }
    c.restore();
    // It turns on its hinge.
    at(-34, 0, 1, 0, () => {
      c.scale(Math.max(0.05, mix(0.16, 1, shut)), 1);
      round(34, 0, 33);
      tube(colors[2], '#3b4470', 1.6);
      round(34, 0, 26);
      tube(colors[1], undefined, 1.2);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        round(34 + Math.cos(a) * 29.5, Math.sin(a) * 29.5, 1.5);
        tube(colors[2], '#141a33', 0.6);
      }
      at(34, 0, 1, shut * 5 + time * 0.1, () => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          shape([[0, 0], [Math.cos(a) * 17, Math.sin(a) * 17]], false);
          tube(colors[2], undefined, 2.6);
          round(Math.cos(a) * 18, Math.sin(a) * 18, 2.6);
          tube(colors[2], colors[0], 0.8);
        }
        round(0, 0, 6);
        tube(colors[2], '#141a33', 1.2);
      });
    });
    if (shut > 0.97) {
      round(0, 0, 37 + beat * 4);
      c.globalAlpha = second * (0.2 + beat * 0.8);
      tube(colors[0], undefined, 1.6);
    }
  }
  c.globalAlpha = 1;
};

const cover: Draw = (stage) => ring(stage, 41, 10);
const end: Draw = (stage) => ring(stage, 41, 10);

export const drawings: Record<string, Draw> = { cover, back, salary, crowd, heel, kyiv, sleep, inbox, silence, screen, lana, toys, guests, body, budget, drop, end };
