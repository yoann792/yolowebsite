/** Everything the camera sees, drawn on a small canvas of 640 x 480 like the television of the time. */
import { drawPerson, type Pose } from './people';
import { LOTS, SPEAKERS, TICKER, type Line, type Lot } from './shows';

type Pen = CanvasRenderingContext2D;

export const WIDTH = 640;
export const HEIGHT = 480;
const BAND = 376; // where the title and the price begin
const TITLE = "italic 900 1px 'Kanit'";
const BOLD = "italic 700 1px 'Kanit'";
const SCRIPT = "400 1px 'Mr Dafoe'";
const PLAIN = "400 1px 'VT323'";
export const FONTS = [TITLE, BOLD, SCRIPT, PLAIN].map((font) => font.replace('1px', '40px'));

export interface Scene {
  /** Seconds since the set was turned on */
  time: number;
  /** The opening titles, before the first lot */
  titles: boolean;
  lot: Lot;
  line: Line;
  index: number;
  /** Seconds since the line began, and how long it takes to say */
  at: number;
  spoken: number;
  /** Seconds since the price fell. Below 0: not yet */
  cut: number;
  /** The visitor has bought it */
  owned: boolean;
  /** Seconds left on the clock */
  left: number;
  calm: boolean;
}

const font = (name: string, size: number) => name.replace('1px', `${size}px`);
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(value, max));
/** Arrives too far, then comes back */
const pop = (t: number) => {
  const x = clamp(t);
  return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
};
const canvas = (width: number, height: number) => {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return [element, element.getContext('2d')!] as const;
};

function gradient(pen: Pen, y0: number, y1: number, ...colors: string[]) {
  const fill = pen.createLinearGradient(0, y0, 0, y1);
  colors.forEach((color, index) => fill.addColorStop(index / (colors.length - 1), color));
  return fill;
}

const CHROME = ['#ffffff', '#bfe9ff', '#3f7be0', '#101a5c', '#d7f4ff', '#ffffff'];
const GOLD = ['#fffbd0', '#ffe11a', '#ff9d1a', '#8a3a00', '#ffe98a', '#fff6b0'];

interface Text {
  name?: string;
  size: number;
  fill?: string | string[];
  edge?: string;
  width?: number;
  align?: CanvasTextAlign;
  /** The most it can take: smaller letters if it needs more */
  room?: number;
}

function write(pen: Pen, text: string, x: number, y: number, { name = TITLE, size, fill = '#fff', edge, width = 6, align = 'left', room }: Text) {
  pen.font = font(name, size);
  if (room) {
    const taken = pen.measureText(text).width;
    if (taken > room) pen.font = font(name, (size *= room / taken));
  }
  pen.textAlign = align;
  pen.textBaseline = 'alphabetic';
  pen.lineJoin = 'round';
  if (edge) {
    pen.strokeStyle = edge;
    pen.lineWidth = width;
    pen.strokeText(text, x, y);
  }
  pen.fillStyle = typeof fill === 'string' ? fill : gradient(pen, y - size * 0.75, y + size * 0.08, ...fill);
  pen.fillText(text, x, y);
}

function burst(pen: Pen, x: number, y: number, outer: number, inner: number, points: number, turn: number) {
  pen.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const [r, a] = [i % 2 ? inner : outer, (i / points) * Math.PI + turn];
    pen.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  pen.closePath();
}

function rays(pen: Pen, x: number, y: number, count: number, turn: number, color: string) {
  pen.fillStyle = color;
  pen.beginPath();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + turn;
    const half = Math.PI / count / 2;
    pen.moveTo(x, y);
    pen.lineTo(x + 700 * Math.cos(a - half), y + 700 * Math.sin(a - half));
    pen.lineTo(x + 700 * Math.cos(a + half), y + 700 * Math.sin(a + half));
  }
  pen.fill();
}

const SHAPES = ['#ffe11a', '#14f1ff', '#ff2d9b', '#2bff9e', '#ff6a13'];

/** The confetti of every studio, swimming pool and bus seat of 1994 */
function memphis(pen: Pen, width: number, height: number, count: number) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  pen.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const [x, y] = [((i * 0.618) % 1) * width, random() * height];
    pen.save();
    pen.translate(x, y);
    pen.rotate(random() * 6);
    pen.strokeStyle = pen.fillStyle = SHAPES[i % SHAPES.length];
    pen.lineWidth = 4;
    pen.beginPath();
    if (i % 4 === 0) {
      pen.moveTo(-22, 0);
      for (let j = 0; j < 4; j++) pen.lineTo(-14 + j * 11, j % 2 ? 7 : -7);
      pen.stroke();
    } else if (i % 4 === 1) {
      pen.moveTo(-9, 8);
      pen.lineTo(9, 8);
      pen.lineTo(0, -9);
      pen.fill();
    } else if (i % 4 === 2) {
      pen.arc(0, 0, 8, 0, 7);
      pen.stroke();
    } else {
      pen.moveTo(-15, 0);
      pen.bezierCurveTo(-6, -18, 6, 18, 15, 0);
      pen.stroke();
    }
    pen.restore();
  }
}

/** The set, painted once */
function paintSet() {
  const [picture, pen] = canvas(WIDTH, HEIGHT);
  pen.fillStyle = gradient(pen, 0, 380, '#2b1a6e', '#6a2aa8', '#c0419e');
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  pen.globalAlpha = 0.5;
  memphis(pen, WIDTH, 330, 46);
  pen.globalAlpha = 1;
  // Two bays with the night behind them: the show is on at 3 in the morning.
  for (const x of [22, 428]) {
    pen.fillStyle = '#f0b9e0';
    pen.fillRect(x - 6, 38, 202, 252);
    pen.fillStyle = gradient(pen, 44, 284, '#070a2c', '#1b2a6b', '#5b3b93');
    pen.fillRect(x, 44, 190, 240);
    for (let i = 0; i < 26; i++) {
      pen.fillStyle = i % 3 ? '#8fb6ff' : '#fff';
      pen.fillRect(x + ((i * 71) % 186), 48 + ((i * 37) % 120), 2, 2);
    }
    for (let i = 0; i < 9; i++) {
      const [left, high] = [x + i * 21, 60 + ((i * 47 + x) % 90)];
      pen.fillStyle = i % 2 ? '#0a0f33' : '#121a4a';
      pen.fillRect(left, 284 - high, 22, high);
      pen.fillStyle = '#ffd96b';
      for (let j = 0; j < high / 9 - 1; j++) for (let k = 0; k < 3; k++) if ((i * 5 + j * 3 + k * 7) % 4 === 0) pen.fillRect(left + 3 + k * 6, 288 - high + j * 9, 3, 4);
    }
    pen.fillStyle = '#f0b9e0';
    pen.fillRect(x + 92, 44, 6, 240);
    pen.fillRect(x, 150, 190, 5);
  }
  // The sign
  pen.fillStyle = '#1b0f4a';
  pen.beginPath();
  pen.roundRect(226, 30, 188, 92, 14);
  pen.fill();
  pen.lineWidth = 4;
  pen.strokeStyle = '#ffe11a';
  pen.stroke();
  pen.shadowColor = '#ff2d9b';
  pen.shadowBlur = 16;
  write(pen, 'HFN', 320, 84, { size: 58, fill: '#ffd9f0', align: 'center' });
  pen.shadowColor = '#14f1ff';
  write(pen, 'Home Flopping Network', 320, 110, { name: SCRIPT, size: 21, fill: '#c9fbff', align: 'center' });
  pen.shadowBlur = 0;
  return picture;
}

function paintDesk() {
  const [picture, pen] = canvas(WIDTH, 160);
  const top = (color: string | CanvasGradient, y: number, height: number) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.ellipse(320, y + 46, 420, 46, 0, Math.PI, 0);
    pen.lineTo(WIDTH, y + 46 + height);
    pen.lineTo(0, y + 46 + height);
    pen.fill();
  };
  top('#1b0f2e', 0, 100);
  top(gradient(pen, 0, 40, '#ffffff', '#e9d7ff'), 4, 100);
  top('#ff9d1a', 22, 100);
  top(gradient(pen, 30, 130, '#17c5bd', '#0b5f86'), 28, 110);
  return picture;
}

/** The living room of a stranger, who does not want to be seen */
function paintBlinds() {
  const [picture, pen] = canvas(WIDTH, HEIGHT);
  const light = pen.createRadialGradient(320, 190, 30, 320, 190, 380);
  light.addColorStop(0, '#bfe6ff');
  light.addColorStop(0.45, '#3f7fc4');
  light.addColorStop(1, '#0a1436');
  pen.fillStyle = light;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  for (let y = 0; y < HEIGHT; y += 20) {
    pen.fillStyle = 'rgb(3 8 30 / 0.55)';
    pen.fillRect(0, y, WIDTH, 8);
    pen.fillStyle = 'rgb(255 255 255 / 0.18)';
    pen.fillRect(0, y + 8, WIDTH, 2);
  }
  for (const x of [120, 520]) {
    pen.fillStyle = 'rgb(3 8 30 / 0.6)';
    pen.fillRect(x, 0, 3, HEIGHT);
  }
  return picture;
}

export function createStudio(pen: Pen, pictures: Map<string, HTMLImageElement>) {
  const set = paintSet();
  const desk = paintDesk();
  const blinds = paintBlinds();

  // The same pictures in the dark, for the thickness of the goods
  const dark = new Map(
    [...pictures].map(([id, picture]) => {
      const [side, brush] = canvas(32, 32);
      brush.drawImage(picture, 0, 0, 32, 32);
      brush.globalCompositeOperation = 'source-atop';
      brush.fillStyle = 'rgb(20 6 50 / 0.55)';
      brush.fillRect(0, 0, 32, 32);
      return [id, side];
    }),
  );

  /** A flat picture with some depth, which sways on its plate: slices of it, one behind the other. */
  function goods(id: string, x: number, y: number, pixel: number, angle: number) {
    const size = 32 * pixel;
    const wide = Math.cos(angle);
    const depth = 5 * pixel * Math.sin(angle);
    const slices = Math.max(2, Math.ceil(Math.abs(depth) / 1.5));
    pen.imageSmoothingEnabled = false;
    const slice = (picture: CanvasImageSource, part: number) => {
      pen.save();
      pen.translate(x + (part - 0.5) * depth, y);
      pen.scale(Math.abs(wide) < 0.03 ? 0.03 : wide, 1);
      pen.drawImage(picture, -size / 2, -size / 2, size, size);
      pen.restore();
    };
    // The far slices first
    const near = wide > 0 ? 1 : 0;
    for (let i = 0; i < slices; i++) slice(dark.get(id)!, near ? i / slices : 1 - i / slices);
    slice(pictures.get(id)!, near);
    pen.imageSmoothingEnabled = true;
  }

  function stand(x: number, y: number, radius: number, time: number) {
    const flat = radius * 0.24;
    pen.fillStyle = 'rgb(20 5 50 / 0.45)';
    pen.beginPath();
    pen.ellipse(x, y + radius * 0.34, radius * 1.15, flat * 1.2, 0, 0, 7);
    pen.fill();
    const steps = [
      [1, radius * 0.24, ['#7c2bd0', '#ff7ad0', '#fff', '#ff5fb8', '#5a1a9a']],
      [0.86, 0, ['#a86a00', '#ffe98a', '#fffbe0', '#ffc21a', '#7a4400']],
    ] as const;
    for (const [part, down, colors] of steps) {
      const r = radius * part;
      const shine = pen.createLinearGradient(x - r, 0, x + r, 0);
      colors.forEach((color, index) => shine.addColorStop(index / (colors.length - 1), color));
      pen.fillStyle = shine;
      pen.strokeStyle = '#1b0f2e';
      pen.lineWidth = 3;
      pen.beginPath();
      pen.ellipse(x, y + down, r, flat * part, 0, Math.PI, 0, true);
      pen.lineTo(x + r, y + down + radius * 0.22);
      pen.ellipse(x, y + down + radius * 0.22, r, flat * part, 0, 0, Math.PI);
      pen.closePath();
      pen.fill();
      pen.stroke();
    }
    pen.fillStyle = '#fff3b8';
    pen.beginPath();
    pen.ellipse(x, y, radius * 0.86, flat * 0.86, 0, 0, 7);
    pen.fill();
    pen.stroke();
    // Lights around the plate, which show that it turns
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + time;
      pen.fillStyle = i % 2 ? '#ff2d9b' : '#17a6a0';
      pen.beginPath();
      pen.ellipse(x + Math.cos(a) * radius * 0.7, y + Math.sin(a) * flat * 0.7, radius * 0.05, radius * 0.022, 0, 0, 7);
      pen.fill();
    }
  }

  function glints(x: number, y: number, reach: number, time: number) {
    pen.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const life = (time * 0.7 + i * 0.37) % 1;
      const round = Math.floor(time * 0.7 + i * 0.37);
      const a = round * 2.4 + i * 1.9;
      const size = Math.sin(life * Math.PI) * 15;
      burst(pen, x + Math.cos(a) * reach, y + Math.sin(a * 1.3) * reach * 0.8, size, size * 0.16, 4, 0);
      pen.fill();
    }
  }

  const turning = ({ time, calm }: Scene) => (calm ? 0.35 : Math.sin(time * 1.3) * 1.15);

  function pose(who: 'R' | 'B', scene: Scene): Pose {
    const { line, at, spoken, time, index } = scene;
    const speaks = line.who === who && at < spoken;
    // Syllables, more or less
    const talk = speaks ? Math.max(0, Math.sin(at * 21) * 0.6 + Math.sin(at * 13.7) * 0.4) * 0.9 + 0.08 : 0;
    const eye = (time + (who === 'R' ? 0 : 1.7)) % (who === 'R' ? 3.4 : 5.2);
    const side = who === 'R' ? 1 : -1;
    const base: Pose = { talk, gaze: 0, blink: eye < 0.13, time, lean: 0 };
    if (scene.calm) base.time = 0;
    const wave = scene.calm ? 0 : 1;
    if (who === 'R') {
      const beat = Math.sin(at * 7) * 12 * wave;
      if (line.who !== 'R') base.gaze = 0.9;
      // He never repeats a gesture twice in a row.
      else if (index % 3 === 0) Object.assign(base, { left: [-104, 10 + beat], right: [104, 6 - beat], lean: Math.sin(at * 4) * 0.5 * wave });
      else if (index % 3 === 1) Object.assign(base, { right: [112, 22 + beat], lean: 0.7 });
      else Object.assign(base, { left: [-98, -28 + beat], right: [66, 104], lean: -0.6 });
      return base;
    }
    // She looks at him, then at us.
    if (line.who === 'R') base.gaze = -0.9;
    else if (at > spoken) base.gaze = 0;
    if (speaks && index % 2) base.left = [-92, 74 + Math.sin(at * 5) * 5 * wave];
    base.lean = side * 0.1;
    return base;
  }

  function lights(time: number) {
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (const [x, swing, color] of [[90, 0, '#ffd9f022'], [550, 2, '#b8f6ff22'], [320, 4, '#fff6c41c']] as const) {
      const aim = x + Math.sin(time * 0.6 + swing) * 70;
      pen.fillStyle = color;
      pen.beginPath();
      pen.moveTo(x - 10, -10);
      pen.lineTo(x + 10, -10);
      pen.lineTo(aim + 90, 390);
      pen.lineTo(aim - 90, 390);
      pen.fill();
    }
    pen.restore();
  }

  /** Two hosts, one desk */
  function wide(scene: Scene) {
    pen.drawImage(set, 0, 0);
    lights(scene.calm ? 0 : scene.time);
    drawPerson(pen, 'R', 122, 196, 0.98, pose('R', scene));
    drawPerson(pen, 'B', 518, 200, 0.94, pose('B', scene));
    pen.drawImage(desk, 0, 300);
    stand(320, 276, 72, scene.calm ? 0 : scene.time);
    goods(scene.lot.main.id, 320, 206, 4, turning(scene));
    glints(320, 200, 70, scene.time);
  }

  /** One host, with the goods in a corner */
  function close(who: 'R' | 'B', scene: Scene, phone = false) {
    const x = who === 'R' ? 232 : 408;
    const zoom = 1.5 + (scene.calm ? 0 : Math.min(scene.at, 4) * 0.02);
    pen.drawImage(set, who === 'R' ? 0 : 640 - 400, 20, 400, 300, 0, 0, WIDTH, HEIGHT);
    pen.fillStyle = 'rgb(40 12 90 / 0.35)';
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    drawPerson(pen, who, x, 232, zoom, { ...pose(who, scene), phone });
    const left = who === 'R' ? 440 : 34;
    pen.save();
    pen.translate(left, 96);
    pen.fillStyle = '#1b0f2e';
    pen.fillRect(5, 6, 166, 150);
    pen.fillStyle = '#ffe11a';
    pen.fillRect(-4, -4, 174, 158);
    pen.fillStyle = gradient(pen, 0, 150, '#1b2a9b', '#14b8d6');
    pen.fillRect(0, 0, 166, 150);
    pen.beginPath();
    pen.rect(0, 0, 166, 150);
    pen.clip();
    rays(pen, 83, 75, 14, scene.calm ? 0 : scene.time * 0.4, '#ffffff22');
    goods(scene.lot.main.id, 83, 72, 4, turning(scene));
    pen.restore();
  }

  /** The goods, and three reasons to want them */
  function product(scene: Scene, second: boolean) {
    const { lot, time, at, calm, index } = scene;
    const shown = second ? lot.extra : lot.main;
    const spin = calm ? 0 : time * 0.25;
    pen.fillStyle = second ? gradient(pen, 0, BAND, '#0b7f6f', '#2bd49a', '#d8ff6b') : gradient(pen, 0, BAND, '#1b1a8c', '#8a2be0', '#ff5fb8');
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    rays(pen, 180, 170, 16, spin, '#ffffff20');
    stand(180, 262, 128, calm ? 0 : time);
    if (shown) {
      goods(shown.id, 180, 152, 6.4, turning(scene));
      glints(180, 150, 120, time);
    } else write(pen, '?', 180, 230, { size: 170, fill: '#ffffff55', align: 'center' });

    const shots = lot.lines.filter((line, rank) => line.shot === (second ? 'extra' : 'product') && rank <= index).length;
    const points: readonly string[] = second ? (lot.extraPoints ?? ['Absolutely nothing', 'Zero left']) : lot.points;
    points.forEach((point, rank) => {
      const age = rank < shots - 1 ? 1 : rank === shots - 1 ? (at - 0.35) * 4 : -1;
      // The last line has to show whatever is left.
      const last = !lot.lines.some((line, other) => other > index && line.shot === (second ? 'extra' : 'product'));
      const here = last && rank >= shots ? (at - 0.35 - (rank - shots + 1) * 0.5) * 4 : age;
      if (here <= 0) return;
      const scale = calm ? 1 : pop(here);
      pen.save();
      pen.translate(338, 118 + rank * 58);
      pen.scale(scale, scale);
      pen.fillStyle = '#1b0f2ecc';
      pen.beginPath();
      pen.roundRect(0, -28, 290, 44, 8);
      pen.fill();
      burst(pen, 20, -6, 24, 15, 10, 0.2);
      pen.fillStyle = '#ffe11a';
      pen.fill();
      pen.strokeStyle = '#d1124f';
      pen.lineWidth = 6;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(11, -7);
      pen.lineTo(18, 1);
      pen.lineTo(30, -15);
      pen.stroke();
      write(pen, point, 50, 3, { name: BOLD, size: 25, room: 232 });
      pen.restore();
    });
  }

  function butWait(scene: Scene) {
    const { time, at, calm } = scene;
    pen.fillStyle = '#ff2d9b';
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    rays(pen, 320, 190, 12, calm ? 0 : time * 0.7, '#ffe11a');
    drawPerson(pen, 'R', 320, 262, 1.12, {
      ...pose('R', scene),
      left: [-104, -76 + (calm ? 0 : Math.sin(at * 11) * 10)],
      right: [104, -76 - (calm ? 0 : Math.sin(at * 11) * 10)],
    });
    const big = calm ? 1 : pop(at * 2.4);
    pen.save();
    pen.translate(320, 84);
    pen.rotate(-0.05);
    pen.scale(big, big);
    write(pen, 'BUT WAIT!', 0, 0, { size: 92, fill: CHROME, edge: '#1b0f2e', width: 14, align: 'center' });
    pen.restore();
  }

  function customer(scene: Scene) {
    pen.drawImage(blinds, 0, 0);
    drawPerson(pen, 'Y', 320, 226, 1.32, { ...pose('R', scene), talk: 0 });
    pen.fillStyle = '#c8102e';
    pen.fillRect(28, 70, 232, 32);
    write(pen, 'ACTUAL CUSTOMER', 40, 94, { name: BOLD, size: 23 });
    pen.fillStyle = '#fff';
    pen.fillRect(28, 102, 232, 30);
    write(pen, `Y. L., ${scene.line.year}. Identity hidden.`, 40, 124, { name: PLAIN, size: 24, fill: '#1b0f2e', room: 210 });
  }

  function sold(scene: Scene) {
    const { time, at, calm, lot } = scene;
    pen.fillStyle = gradient(pen, 0, BAND, '#ffe11a', '#ff9d1a', '#ff5f3a');
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    rays(pen, 220, 170, 16, calm ? 0 : time * 0.6, '#ffffff55');
    stand(220, 262, 118, calm ? 0 : time);
    goods(lot.main.id, 220, 156, 6, turning(scene));
    drawPerson(pen, 'R', 508, 232, 1.05, { ...pose('R', scene), left: [-100, -52], right: [98, -62] });
    if (!calm)
      for (let i = 0; i < 46; i++) {
        const fall = (at * (110 + (i % 5) * 34) + i * 53) % 460;
        pen.save();
        pen.translate((i * 97 + Math.sin(at * 3 + i) * 16) % WIDTH, fall - 40);
        pen.rotate(at * 5 + i);
        pen.fillStyle = SHAPES[i % SHAPES.length];
        pen.fillRect(-6, -3, 12, 6);
        pen.restore();
      }
    const drop = calm ? 1 : clamp((at - 0.25) * 5);
    if (drop) stamp(220, 160, 1 + (1 - drop) * 2, drop);
  }

  function stamp(x: number, y: number, scale: number, alpha = 1) {
    pen.save();
    pen.globalAlpha = alpha;
    pen.translate(x, y);
    pen.rotate(-0.22);
    pen.scale(scale, scale);
    pen.fillStyle = '#c8102e';
    pen.strokeStyle = '#fff';
    pen.lineWidth = 5;
    pen.beginPath();
    pen.roundRect(-92, -38, 184, 72, 8);
    pen.fill();
    pen.stroke();
    write(pen, 'SOLD!', 0, 22, { size: 62, align: 'center' });
    pen.restore();
  }

  function titles({ time, calm }: Scene) {
    const t = calm ? 9 : time;
    pen.fillStyle = gradient(pen, 0, HEIGHT, '#12063f', '#5a1fa8', '#ff5fb8');
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    pen.globalAlpha = 0.6;
    memphis(pen, WIDTH, HEIGHT, 34);
    pen.globalAlpha = 1;
    rays(pen, 320, 220, 14, t * 0.4, '#ffffff14');
    const big = pop((t - 0.2) * 1.8);
    pen.save();
    pen.translate(320, 250);
    pen.scale(big, big);
    burst(pen, 0, -44, 238, 188, 22, t * 0.15);
    pen.fillStyle = '#1b0f4a';
    pen.fill();
    write(pen, 'HFN', 0, 10, { size: 178, fill: CHROME, edge: '#ff2d9b', width: 16, align: 'center' });
    pen.restore();
    const second = pop((t - 0.8) * 2);
    pen.save();
    pen.translate(320, 322);
    pen.scale(second, second);
    write(pen, 'Home Flopping Network', 0, 0, { name: SCRIPT, size: 60, fill: GOLD, edge: '#1b0f2e', width: 10, align: 'center' });
    pen.restore();
    if (t > 1.5) {
      pen.fillStyle = '#1b0f2e';
      pen.fillRect(0, 380, WIDTH, 46);
      write(pen, 'DREAMS, SLIGHTLY USED.', 320, 413, { name: BOLD, size: 30, fill: '#fff', align: 'center' });
    }
  }

  // What is laid over the picture

  function band(scene: Scene) {
    const { lot, cut, owned, time, calm, index } = scene;
    pen.fillStyle = gradient(pen, BAND, 450, '#3f6bff', '#1b1a8c', '#0b0b52');
    pen.fillRect(0, BAND, WIDTH, 74);
    pen.fillStyle = '#ffe11a';
    pen.fillRect(0, BAND - 5, WIDTH, 5);
    const bonus = lot.extra && lot.lines.findIndex(({ shot }) => shot === 'extra') <= index ? lot.extra : null;
    const rank = LOTS.indexOf(lot) + 1;
    write(pen, bonus ? `+ ${bonus.name}` : `ITEM ${rank} OF ${LOTS.length}. ONLY 1 LEFT!`, 18, BAND + 25, { name: BOLD, size: 21, fill: bonus ? '#ffe11a' : '#9fd8ff', room: 352 });
    write(pen, lot.main.name, 18, BAND + 62, { size: 40, fill: ['#ffffff', '#ffffff', '#a8dcff', '#ffffff'], edge: '#070733', width: 7, room: 352 });

    // The price
    pen.fillStyle = gradient(pen, BAND, 450, '#ff5fb8', '#d1124f');
    pen.beginPath();
    pen.moveTo(404, BAND - 5);
    pen.lineTo(WIDTH, BAND - 5);
    pen.lineTo(WIDTH, 450);
    pen.lineTo(380, 450);
    pen.fill();
    if (cut < 0 || lot.notForSale) {
      write(pen, lot.notForSale ? 'STILL ALIVE' : 'IT COST', 414, BAND + 25, { name: BOLD, size: 21 });
      write(pen, lot.was, 412, BAND + 60, { size: 38, edge: '#5a0630', room: 212 });
    } else {
      write(pen, lot.was, 414, BAND + 24, { name: BOLD, size: 21, room: 206 });
      const long = pen.measureText(lot.was).width;
      pen.strokeStyle = '#ffe11a';
      pen.lineWidth = 4;
      pen.beginPath();
      pen.moveTo(408, BAND + 20);
      pen.lineTo(408 + (long + 12) * clamp(cut * 3), BAND + 15);
      pen.stroke();
      const scale = calm ? 1 : pop((cut - 0.35) * 3);
      if (cut > 0.35 || calm) {
        pen.save();
        pen.translate(510, BAND + 64);
        pen.scale(scale, scale);
        write(pen, owned ? 'SOLD!' : '€0.00', 0, 0, { size: 50, fill: GOLD, edge: '#5a0630', width: 9, align: 'center' });
        pen.restore();
      }
    }

    // The ticker
    pen.fillStyle = '#ffe11a';
    pen.fillRect(0, 450, WIDTH, 30);
    const crawl = `${[lot.print.replace(/\.$/, ''), ...TICKER].join('   ★   ')}   ★   `;
    pen.font = font(PLAIN, 27);
    const long = pen.measureText(crawl).width;
    const x = calm ? 12 : -((time * 70) % long);
    for (const start of [x, x + long]) write(pen, crawl, start, 473, { name: PLAIN, size: 27, fill: '#1b0f2e' });
  }

  function callNow({ time, left, owned, lot, calm }: Scene) {
    const lit = calm || time % 1 < 0.6;
    pen.fillStyle = '#1b0f2e';
    pen.fillRect(462, 20, 158, 62);
    pen.fillStyle = lit ? '#ffe11a' : '#ff2d9b';
    pen.fillRect(466, 24, 150, 30);
    const clock = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    write(pen, owned ? 'YOURS!' : lot.notForSale ? 'ON HOLD' : 'CALL NOW!', 541, 48, { size: 26, fill: lit ? '#1b0f2e' : '#fff', align: 'center' });
    write(pen, owned || lot.notForSale ? '-:--' : clock, 541, 77, { name: PLAIN, size: 29, fill: '#2bff5e', align: 'center' });
  }

  /** Closed captions: white on black, two or three rows, word after word */
  function captions({ line, at, spoken, calm }: Scene) {
    pen.font = font(PLAIN, 30);
    const words = line.text.split(' ');
    const rows: string[] = [];
    let row = '';
    for (const word of words) {
      if (pen.measureText(`${row} ${word}`).width > 540) {
        rows.push(row);
        row = word;
      } else row = row ? `${row} ${word}` : word;
    }
    rows.push(row);
    let letters = calm ? Infinity : Math.ceil((at / spoken) * line.text.length + 6);
    const color = { R: '#fff', B: '#8ff5ff', Y: '#ffe11a' }[line.who];
    const top = BAND - 14 - rows.length * 31;
    const name = SPEAKERS[line.who].toUpperCase();
    rows.forEach((text, index) => {
      // A word appears whole.
      const cut = text.length <= letters ? text : text.slice(0, Math.max(0, text.lastIndexOf(' ', letters)));
      letters -= text.length + 1;
      if (!cut) return;
      pen.font = font(PLAIN, 30);
      const width = pen.measureText(text).width;
      const x = 320 - width / 2;
      pen.fillStyle = '#000000e6';
      pen.fillRect(x - 10, top + index * 31, pen.measureText(cut).width + 20, 31);
      write(pen, cut, x, top + 24 + index * 31, { name: PLAIN, size: 30, fill: color });
      if (index === 0) {
        pen.font = font(PLAIN, 22);
        pen.fillStyle = color;
        pen.fillRect(x - 10, top - 20, pen.measureText(name).width + 14, 20);
        write(pen, name, x - 3, top - 4, { name: PLAIN, size: 22, fill: '#000' });
      }
    });
  }

  return (scene: Scene) => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    if (scene.titles) return titles(scene);
    const { shot } = scene.line;
    if (shot === 'wide') wide(scene);
    else if (shot === 'rick') close('R', scene);
    else if (shot === 'barb') close('B', scene);
    else if (shot === 'phone') close('B', scene, true);
    else if (shot === 'more') butWait(scene);
    else if (shot === 'customer') customer(scene);
    else if (shot === 'sold') sold(scene);
    else product(scene, shot === 'extra');
    band(scene);
    if (shot !== 'more') callNow(scene);
    captions(scene);
  };
}
