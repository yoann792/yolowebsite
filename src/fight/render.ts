import { createBody, BOX, FEET } from './body';
import { Kit, noise } from './kit';
import { ROUND, WORLD, billLength, type Event, type Fight, type Man, type Shot } from './rules';
import { GROUND, TALL, stageOf } from './stages';

/** Draws a fight. The scene is made of large pixels, and the words are written over it at full size. */

const NARROW = 384;
const LOW = 150;
const PIXEL = "'Press Start 2P', monospace";
const BIG = "'Jersey 10', 'Press Start 2P', monospace";

interface Spark {
  kind: 'hit' | 'heavy' | 'block' | 'hic' | 'dust' | 'zzz';
  x: number;
  y: number;
  t: number;
  seed: number;
}

export interface Words {
  big: string;
  small?: string;
  color?: string;
}

export function createScreen(view: HTMLCanvasElement, reduced: boolean) {
  const pen = view.getContext('2d', { alpha: false })!;
  let scene = new Kit(NARROW, 216);
  const lone = new Kit(BOX, BOX);
  const bodies = [createBody(), createBody()];
  /** Pixels of the screen for one of the scene */
  let scale = 2;
  let camera = (WORLD - NARROW) / 2;
  let shake = 0;
  let sparks: Spark[] = [];
  let caption: { name: string; fact: string; side: 0 | 1; t: number } | undefined;
  /** What the life bars still show of a loss, before they catch up */
  const ghosts = [1, 1];

  function resize() {
    const { clientWidth, clientHeight } = view;
    if (!clientWidth || !clientHeight) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    view.width = Math.round(clientWidth * ratio);
    view.height = Math.round(clientHeight * ratio);
    let width = NARROW;
    let height = (width * view.height) / view.width;
    if (height < LOW + 50) {
      height = Math.min(216, Math.max(LOW, view.height / ratio / 1.5));
      width = (height * view.width) / view.height;
    }
    if (width > WORLD) {
      width = WORLD;
      height = (width * view.height) / view.width;
    }
    if (height > TALL) {
      height = TALL;
      width = (height * view.width) / view.height;
    }
    scene = new Kit(Math.round(width), Math.round(height));
    scale = view.width / scene.width;
  }

  function add(kind: Spark['kind'], x: number, y: number) {
    sparks.push({ kind, x, y, t: 0, seed: Math.floor(Math.random() * 99) });
  }

  function notice(events: Event[], fight: Fight) {
    for (const event of events) {
      if (event.type === 'hit' || event.type === 'heavy' || event.type === 'block') {
        add(event.type, event.x, event.y);
        if (event.type === 'heavy') shake = 9;
      } else if (event.type === 'hic') add('hic', event.x, event.y);
      else if (event.type === 'asleep') add('zzz', event.x, event.y);
      else if (event.type === 'land') add('dust', event.x, 0);
      else if (event.type === 'out') shake = 16;
      else if (event.type === 'special') {
        const { name, fact } = fight.men[event.side].fighter.special;
        caption = { name, fact, side: event.side, t: 0 };
      }
    }
  }

  // The scene

  const toX = (x: number) => Math.round(x - camera);
  const toY = (y: number) => Math.round(GROUND - (TALL - scene.height) - y);

  function person(man: Man, index: number, time: number, twin: boolean, still: boolean, white: boolean) {
    const body = bodies[index];
    if (!still) body.follow(man, time, twin);
    const { pen: to } = scene;
    let picture = body.picture;
    if (white) {
      lone.clear().pen.drawImage(picture, 0, 0);
      lone.pen.globalCompositeOperation = 'source-atop';
      lone.rect(0, 0, BOX, BOX, '#ffffff');
      lone.pen.globalCompositeOperation = 'source-over';
      picture = lone.picture;
    }
    const tremble = still && (man.state === 'hurt' || man.state === 'fall') && !reduced ? (time % 4 < 2 ? 2 : -2) : 0;
    to.save();
    to.translate(toX(man.x) + tremble, toY(man.y) - FEET.y + 1);
    to.scale(man.face, 1);
    // Too much beer: the whole man sways.
    if (man.drunk) to.transform(1, 0, Math.sin(time / 9) * 0.09, 1, -Math.sin(time / 9) * 0.09 * FEET.y, 0);
    to.imageSmoothingEnabled = false;
    if (!man.safe || time % 6 < 3) to.drawImage(picture, -FEET.x, 0);
    to.restore();
  }

  function shadow(man: Man) {
    const size = Math.max(8, 21 - man.y / 9);
    scene.pen.globalAlpha = 0.32;
    scene.disc(toX(man.x), toY(0), size + (man.state === 'down' || man.state === 'out' ? 16 : 0), '#0a0618', 3);
    scene.pen.globalAlpha = 1;
  }

  function shot({ kind, x: at, y: height, face, t, size, index }: Shot, time: number) {
    const x = toX(at);
    const y = toY(height);
    const f = face;
    switch (kind) {
      case 'plane':
        scene.disc(x, y, 38, '#1a1026', 9).disc(x, y, 37, '#f5f3fa', 8).disc(x, y + 4, 34, '#c4bcd8', 3).rect(x - 34, y - 1, 68, 2, '#e0563a');
        scene.shape([[x - f * 24, y - 5], [x - f * 42, y - 24], [x - f * 32, y - 24], [x - f * 12, y - 6]], '#e0563a');
        scene.shape([[x + f * 6, y + 2], [x - f * 20, y + 17], [x - f * 10, y + 17], [x + f * 18, y + 3]], '#9d94b8');
        for (let i = -4; i < 4; i++) scene.rect(x + i * 6, y - 4, 3, 2, '#33407c');
        scene.rect(x + (f > 0 ? 27 : -32), y - 4, 6, 3, '#33407c');
        for (let i = 0; i < 4; i++) scene.rect(x - f * (44 + i * 15) - 6, y + 4 + (i % 2) * 5, 12, 1, '#ffffff');
        break;
      case 'truck': {
        const left = x - 44;
        const flip = (from: number, width: number) => (f > 0 ? left + from : left + 88 - from - width);
        scene.rect(left - 1, y - 32, 90, 52, '#1a1026').rect(flip(0, 60), y - 31, 60, 48, '#ffcb1f').rect(flip(0, 60), y - 31, 60, 3, '#ffec8a').rect(flip(60, 28), y - 20, 28, 37, '#f4b80f');
        scene.rect(flip(66, 18), y - 16, 18, 14, '#8fd3ee').rect(flip(84, 4), y + 4, 4, 6, '#fff6c8').rect(flip(8, 44), y - 18, 44, 12, '#21449a').text('EXPRESS', flip(8, 44) + 8, y - 14, '#ffec8a').rect(left, y + 10, 88, 7, '#d99a08');
        for (const wheel of [flip(12, 0), flip(72, 0)]) {
          scene.disc(wheel, y + 18, 9, '#1a1026').disc(wheel, y + 18, 5, '#a9b2bc').rect(wheel + Math.cos(time / 3) * 3, y + 18 + Math.sin(time / 3) * 3, 2, 2, '#1a1026');
        }
        for (let i = 0; i < 3; i++) scene.disc(x - f * (54 + i * 11), y + 16 - i * 3, 5 - i, '#d9d9e4');
        break;
      }
      case 'snowball':
        scene.disc(x, y, size + 1, '#5a78b8').disc(x, y, size, '#dbe6ff').disc(x - 2, y - 2, size * 0.78, '#ffffff');
        for (let i = 0; i < 4; i++) {
          const turn = (time / size) * 1.6 * f + i * 1.6;
          scene.rect(x + Math.cos(turn) * size * 0.6, y + Math.sin(turn) * size * 0.6, 3, 2, '#b7c8f5');
        }
        break;
      case 'beers': {
        const tilt = Math.floor(t / 5) % 4;
        scene.rect(x - 8, y - 9, 15, 18, '#1a1026').rect(x - 7, y - 4, 11, 12, '#f7b52a').rect(x - 7, y - 8, 11, 5, '#fffaf0').rect(x + 6, y - 3, 3, 8, '#e6d3a8').rect(x - 5, y - 2, 2, 8, '#ffe08a');
        for (let i = 0; i < 3; i++) scene.rect(x - f * (8 + i * 4), y - 10 - ((i + tilt) % 3) * 3, 2, 2, i % 2 ? '#f7b52a' : '#fffaf0');
        break;
      }
      case 'coins': {
        const half = [7, 5, 2, 5][Math.floor((t + index * 3) / 4) % 4];
        scene.disc(x, y, half + 1, '#7a4a08', 8).disc(x, y, half, '#ffd84a', 7);
        if (half > 4) scene.text('€', x - 1, y - 2, '#a86a10');
        for (let i = 1; i < 4; i++) scene.rect(x, y - 8 - i * 7, 1, 4, '#ffe680');
        break;
      }
      case 'sleep':
        scene.pen.globalAlpha = 0.35;
        scene.disc(x, y, size + 4 + Math.sin(time / 6) * 2, '#b6c5ff');
        scene.pen.globalAlpha = 1;
        scene.text('Z', x - 6, y - 10, '#1a1026', 5).text('Z', x - 7, y - 11, '#ffffff', 5).text('Z', x - f * 22, y - 1 + Math.sin(time / 7) * 4, '#b6c5ff', 3).text('Z', x - f * 34, y + 4 + Math.sin(time / 7 + 1) * 4, '#7f97ee', 2);
        break;
      case 'bill': {
        const long = Math.round(billLength({ t } as Shot));
        const start = f > 0 ? x : x - long;
        for (let i = 0; i < long; i++) {
          const bend = Math.round(Math.sin(i / 13 - time / 4) * 3);
          scene.rect(start + i, y - 11 + bend, 1, 22, '#1a1026').rect(start + i, y - 10 + bend, 1, 20, '#fffdf4');
          if (i % 26 > 3 && i % 26 < 20) scene.dot(start + i, y - 5 + bend, '#8a8698').dot(start + i, y + 5 + bend, '#8a8698');
          if (i % 26 > 6 && i % 26 < 17) scene.dot(start + i, y + bend, '#e0263f');
        }
        if (long > 70) scene.rect(start + long / 2 - 27, y - 6, 54, 13, '#fffdf4').text('€5,162', start + long / 2 - 23, y - 4, '#e0263f', 2);
        break;
      }
      case 'crows': {
        const flap = Math.sin(t / 2.5 + index);
        scene.disc(x, y, 6, '#17131f', 3).disc(x + f * 7, y - 2, 3, '#17131f').rect(x + f * 10 - (f < 0 ? 3 : 0), y - 2, 4, 2, '#e0a03a').dot(x + f * 8, y - 3, '#ffffff');
        scene.shape([[x - 5, y - 1], [x + 5, y - 1], [x - f * 6, y - 13 * flap]], '#33284a').shape([[x - f * 5, y - 2], [x - f * 14, y + 1], [x - f * 5, y + 2]], '#17131f');
        break;
      }
      case 'music': {
        const color = ['#ff7ab0', '#ffe27a', '#8df7e0', '#c9a6ff'][index % 4];
        for (let i = -9; i <= 9; i++) {
          const angle = (i / 9) * 1.05;
          scene.rect(x + f * (Math.cos(angle) * size - size * 0.5), y + Math.sin(angle) * size, 3, 3, color).rect(x + f * (Math.cos(angle) * size * 0.62 - size * 0.5), y + Math.sin(angle) * size * 0.62, 2, 2, '#ffffff');
        }
        scene.disc(x - f * 12, y + 6, 3, color, 2).rect(x - f * 12 + 2, y - 6, 2, 12, color).rect(x - f * 12 + 2, y - 6, 6, 2, color);
        break;
      }
      case 'slam':
        for (let i = 0; i < 5; i++) {
          const tall = Math.max(2, (28 - i * 5) * Math.min(1, t / 5) * (0.7 + noise(i, Math.floor(time / 3)) * 0.5));
          const near = x + f * (6 - i * 8);
          scene.shape([[near - 5, toY(0)], [near + f * 3, toY(tall)], [near + 5, toY(0)]], i % 2 ? '#cfa3ff' : '#ffffff');
        }
        break;
    }
  }

  function spark({ kind, x: at, y: height, t, seed }: Spark) {
    const x = toX(at);
    const y = toY(height);
    if (kind === 'dust') {
      for (let i = 0; i < 8; i++) scene.disc(x + (i - 3.5) * (3 + t * 0.7), y - noise(i, seed) * t * 0.6, Math.max(0, 4 - t / 4), '#e8e2f0');
      return t < 15;
    }
    if (kind === 'hic') {
      scene.rect(x - 11, y - 8 - t / 3, 24, 11, '#1a1026').rect(x - 10, y - 7 - t / 3, 22, 9, '#ffffff').rect(x - 1, y + 2 - t / 3, 3, 3, '#ffffff').text('HIC!', x - 7, y - 5 - t / 3, '#c97a10');
      return t < 36;
    }
    if (kind === 'zzz') {
      for (let i = 0; i < 3; i++) if (t > i * 14) scene.text('Z', x + 8 + i * 9, y - ((t - i * 14) % 40), '#dfe6ff', 1 + i);
      return t < 72;
    }
    const strong = kind === 'heavy';
    const colors = kind === 'block' ? ['#ffffff', '#7fd0ff', '#2a7ad6'] : ['#ffffff', '#ffe14d', '#ff6a3a'];
    const size = (strong ? 23 : kind === 'block' ? 13 : 15) * Math.min(1, 0.5 + t / 5);
    if (t < 9) {
      for (const [ring, color] of [[1, colors[2]], [0.72, colors[1]], [0.42, colors[0]]] as const) {
        const points: [number, number][] = [];
        for (let i = 0; i < 16; i++) {
          const angle = (i / 16) * Math.PI * 2 + seed;
          const far = size * ring * (i % 2 ? 0.42 : 1) * (1 - t / 22);
          points.push([x + Math.cos(angle) * far, y + Math.sin(angle) * far]);
        }
        scene.shape(points, color);
      }
    }
    for (let i = 0; i < (strong ? 12 : 7); i++) {
      const angle = noise(i, seed) * Math.PI * 2;
      const far = 6 + t * (1.2 + noise(i, seed + 1) * 2);
      if (t < 18) scene.rect(x + Math.cos(angle) * far, y + Math.sin(angle) * far + t * t * 0.05, t < 9 ? 2 : 1, t < 9 ? 2 : 1, colors[i % 3]);
    }
    return t < 18;
  }

  // The words. Sizes are in pixels of the scene.

  function write(words: string, x: number, y: number, size: number, color: string, more: { align?: CanvasTextAlign; font?: string; edge?: number; max?: number } = {}) {
    const { align = 'left', font = PIXEL, edge = 1.6, max } = more;
    pen.font = `${size * scale}px ${font}`;
    pen.textAlign = align;
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    pen.lineWidth = edge * 2 * scale;
    pen.strokeStyle = '#12081f';
    if (edge) pen.strokeText(words, x * scale, y * scale, max && max * scale);
    pen.fillStyle = color;
    pen.fillText(words, x * scale, y * scale, max && max * scale);
  }
  const box = (x: number, y: number, width: number, height: number, color: string) => {
    pen.fillStyle = color;
    pen.fillRect(Math.round(x * scale), Math.round(y * scale), Math.round(width * scale), Math.round(height * scale));
  };

  /** Under the life bars, and above the heads */
  const captionTop = () => Math.min(64, scene.height - 178);

  function bars(fight: Fight, time: number, keys: [string, string]) {
    const { width, height } = scene;
    const long = width / 2 - 26;
    fight.men.forEach((man, side) => {
      const share = man.life / man.full;
      if (share > ghosts[side]) ghosts[side] = share;
      else if (man.state !== 'hurt' && man.state !== 'fall') ghosts[side] = Math.max(share, ghosts[side] - 0.012);
      const left = side ? width - 8 - long : 8;
      const part = (value: number, color: string, y = 10, tall = 9) => box(side ? left : left + long * (1 - value), y, long * value, tall, color);
      box(left - 2, 8, long + 4, 13, '#12081f');
      box(left - 1, 9, long + 2, 11, '#ffffff');
      box(left, 10, long, 9, '#5a1030');
      part(ghosts[side], '#ffffff');
      const low = share < 0.25;
      part(share, low ? (time % 16 < 8 ? '#ff4a5c' : '#ff9a3d') : '#ffd23c');
      part(share, low ? '#ffb0a0' : '#fff3a8', 11, 2);

      const align = side ? 'right' : 'left';
      const edge = side ? width - 8 : 8;
      write(man.fighter.label, edge, 29, 9, '#ffffff', { align });
      if (width > 340) write(man.fighter.nickname, edge + (side ? -43 : 43), 28.5, 11, '#ffd23c', { align, font: BIG, edge: 1.2 });
      for (let i = 0; i < 2; i++) {
        const x = side ? width / 2 + 21 + i * 10 : width / 2 - 28 - i * 10;
        box(x - 1, 24, 9, 9, '#12081f');
        box(x, 25, 7, 7, fight.score[side] > i ? '#ff3f91' : '#4a3a66');
        if (fight.score[side] > i) box(x + 1, 26, 2, 2, '#ffffff');
      }

      // The special move
      const wide = Math.min(110, width / 2 - 50);
      const from = side ? width - 8 - wide : 8;
      const ready = man.energy >= 100;
      box(from - 2, height - 16, wide + 4, 10, '#12081f');
      box(from, height - 14, wide, 6, '#2c2250');
      const filled = (wide * man.energy) / 100;
      box(side ? from + wide - filled : from, height - 14, filled, 6, ready ? (time % 14 < 7 ? '#ffffff' : '#14f1ff') : '#2a8ad6');
      if (ready) write(keys[side] ? `Special: ${keys[side]}` : 'Special!', edge, height - 23, 12, '#14f1ff', { align, font: BIG, edge: 1.4 });
      if (fight.men[1 - side].combo > 1 && man.life > 0) write(`${fight.men[1 - side].combo} hits`, edge, captionTop() + 52, 17, '#ff3f91', { align, font: BIG, edge: 2 });
    });
    const left = Math.ceil(fight.time / 60);
    box(width / 2 - 15, 6, 30, 18, '#12081f');
    write(String(Math.max(0, Math.min(ROUND, left))).padStart(2, '0'), width / 2 + 0.6, 15.5, 11, left <= 10 ? '#ff4a5c' : '#ffffff', { align: 'center', edge: 0 });
  }

  function announce({ big, small, color = '#ffd23c' }: Words, t: number) {
    const { width, height } = scene;
    const grow = reduced ? 1 : 1 + Math.max(0, 1 - t / 8) ** 2 * 1.4;
    const size = Math.min(58, (width * 1.9) / Math.max(6, big.length)) * grow;
    const y = height * 0.44;
    write(big, width / 2 + 2, y + 3, size, '#ff3f91', { align: 'center', font: BIG, edge: 4 });
    write(big, width / 2, y, size, color, { align: 'center', font: BIG, edge: 2 });
    if (small && t > 5) write(small, width / 2, y + 30, 15, '#ffffff', { align: 'center', font: BIG, edge: 2, max: width - 20 });
  }

  const paint = () => {
    pen.imageSmoothingEnabled = false;
    pen.drawImage(scene.picture, 0, 0, view.width, view.height);
  };

  return {
    resize,
    /** Called at each step of the fight */
    notice,
    tick() {
      sparks.forEach((one) => one.t++);
      if (shake) shake--;
      if (caption && ++caption.t > 170) caption = undefined;
    },
    clear() {
      sparks = [];
      caption = undefined;
      shake = 0;
      ghosts.fill(1);
      bodies.forEach((body) => body.reset());
      camera = (WORLD - scene.width) / 2;
    },
    /** `home` is the year whose place this is. */
    draw(fight: Fight, home: number, time: number, more: { hud: boolean; words?: Words; since?: number; keys?: [string, string]; still?: boolean }) {
      const { men } = fight;
      const wanted = Math.max(0, Math.min(WORLD - scene.width, (men[0].x + men[1].x) / 2 - scene.width / 2));
      camera += (wanted - camera) * 0.14;
      const jolt = shake && !reduced ? Math.round(Math.sin(time * 2.1) * shake * 0.4) : 0;
      const top = TALL - scene.height;
      scene.clear();
      stageOf(home).draw(scene.pen, Math.max(0, Math.min(WORLD - scene.width, camera + jolt)), scene.width, top, time);
      if (fight.flash) scene.rect(0, 0, scene.width, scene.height, reduced ? 'rgb(10 4 30 / 0.35)' : 'rgb(10 4 30 / 0.66)');

      men.forEach(shadow);
      const twin = men[0].fighter.year === men[1].fighter.year;
      const first = men[1].state === 'attack' || men[1].state === 'special' ? 0 : 1;
      const still = !!more.still || fight.freeze > 0;
      for (const index of [first, 1 - first]) {
        const man = men[index];
        const struck = fight.freeze > 2 && (man.state === 'hurt' || man.state === 'fall') && man.t < 2;
        person(man, index, time, twin && index === 1, still, struck && !reduced);
        if (man.drunk && time % 50 < 30) scene.disc(toX(man.x) + 12, toY(man.y + 104 + (time % 50) / 3), 2, '#ffe08a').disc(toX(man.x) + 4, toY(man.y + 98 + (time % 50) / 4), 1, '#ffe08a');
      }
      for (const one of fight.shots) shot(one, time);
      sparks = sparks.filter(spark);
      if (fight.flash) {
        // Light gathers around the one who is about to do something special.
        const man = men.find(({ state, t }) => state === 'special' && t < 2);
        if (man) {
          for (let i = 0; i < 14; i++) {
            const angle = (i / 14) * Math.PI * 2 + time / 40;
            const far = 14 + ((fight.flash * 2.2 + i * 9) % 64);
            scene.line(toX(man.x) + Math.cos(angle) * far, toY(52) + Math.sin(angle) * far, toX(man.x) + Math.cos(angle) * (far + 9), toY(52) + Math.sin(angle) * (far + 9), i % 2 ? '#ffffff' : '#14f1ff');
          }
        }
      }
      paint();
      if (more.hud) bars(fight, time, more.keys ?? ['', '']);
      if (caption && more.hud && !more.words) {
        const { width } = scene;
        const slide = reduced ? 0 : Math.max(0, 1 - caption.t / 10) ** 2 * width * (caption.side ? 1 : -1);
        const y = captionTop();
        box(0, y, width, 40, 'rgb(18 8 31 / 0.72)');
        write(caption.name, width / 2 + slide, y + 12, 23, '#ffd23c', { align: 'center', font: BIG, edge: 2 });
        write(caption.fact, width / 2 - slide, y + 30, 13, '#ffffff', { align: 'center', font: BIG, edge: 0, max: width - 14 });
      }
      if (more.words) announce(more.words, more.since ?? 99);
    },
  };
}

/** The face of a year, for its button */
export function portrait(canvas: HTMLCanvasElement, year: number) {
  const body = createBody();
  const { head } = body.draw({ turn: 0, lean: 2, head: 0, front: [0, 0], back: [0, 0], legFront: [0, 0], legBack: [0, 0], foot: 90 }, year, 'calm', 1, false, 0);
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingEnabled = false;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(body.picture, Math.round(head[0] - canvas.width / 2 + 1), Math.round(head[1] - canvas.height + 7), canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
}
