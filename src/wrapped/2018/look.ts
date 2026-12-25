import { clamp, mix, smooth, type Frame, type Look } from '../engine';
import { createGround } from './ground';
import { createHelix } from './helix';
import { GAMES, STEP } from './games';
import { Lcd } from './lcd';
import { createTune } from './tune';

/** Size of the console, and of its screen, in its own pixels */
const BODY = { width: 780, height: 1330 };
const SCREEN = { x: 390, y: 406, width: 480 };

/** The flavor of each chapter: the two colors behind, the shell, the cartridge and what its label says */
interface Flavor {
  scene: string;
  ground: [string, string];
  shell: string;
  cart: string;
  label: string;
}
const FLAVORS: Flavor[] = [
  { scene: 'cover', ground: ['#ffd21f', '#ffa81f'], shell: '#6a3bd1', cart: '#8b8f9b', label: 'YOLO\n2018' },
  { scene: 'run', ground: ['#ff8a75', '#ff6257'], shell: '#00a5a0', cart: '#ff4d4d', label: 'RUN\nYOANN\nRUN' },
  { scene: 'world', ground: ['#8fe0ff', '#5cc4f5'], shell: '#ff3d81', cart: '#2f9e5a', label: 'WORLD\nON FOOT' },
  { scene: 'sleep', ground: ['#1d1a52', '#100e36'], shell: '#5a62ff', cart: '#3a3f9e', label: 'SLEEP\nMODE' },
  { scene: 'gym', ground: ['#ffb8d6', '#ff93bd'], shell: '#7ac600', cart: '#ff5a1f', label: '15,600\nREPS' },
  { scene: 'dna', ground: ['#c9f7e2', '#97ecc9'], shell: '#9a8cff', cart: '#ffd21f', label: 'MY\nDNA' },
  { scene: 'battle', ground: ['#ffcf8f', '#ffb45c'], shell: '#d1304f', cart: '#7a3bd1', label: 'SAPIENS\nVS\nNEANDER' },
  { scene: 'status', ground: ['#bfe9ff', '#8ed3fa'], shell: '#ff7a1a', cart: '#e23d5b', label: 'PLAYER\nSTATUS' },
  { scene: 'online', ground: ['#ff9d2e', '#ff7d1a'], shell: '#6a3bd1', cart: '#17a7c9', label: 'WORK\nWORK\nWORK' },
  { scene: 'books', ground: ['#b7ec6e', '#8fd93f'], shell: '#2b59ff', cart: '#ff6b4a', label: '20\nBOOKS\nPUZZLE' },
  { scene: 'movies', ground: ['#0f3334', '#071d22'], shell: '#4c6b70', cart: '#d8b73a', label: '25\nMOVIES' },
  { scene: 'music', ground: ['#ff6db2', '#ff4496'], shell: '#ffbf00', cart: '#2bb3ff', label: 'THE\nTUNE' },
  { scene: 'road', ground: ['#fff08a', '#ffdf3d'], shell: '#12a150', cart: '#f2a900', label: 'COIN\nROAD' },
  { scene: 'link', ground: ['#4b5470', '#343b54'], shell: '#8d97ab', cart: '#6b7386', label: '2\nPLAYERS' },
  { scene: 'end', ground: ['#ffd21f', '#ffa81f'], shell: '#6a3bd1', cart: '#ff4d8d', label: 'YOLO\n2019' },
];

/** Where the camera stands. Positions are shares of the zone kept for the console. */
interface Shot {
  /** Point of the console in the middle of its zone */
  focus: [x: number, y: number];
  /** Size of the console for a zone of that size */
  scale(width: number, height: number): number;
  /** Turns, in degrees */
  yaw?: number;
  pitch?: number;
  roll?: number;
  open?: number;
  bare?: number;
  /** Sideways shift, in widths of the zone */
  shift?: number;
}
const center: Shot['focus'] = [390, 665];
const whole = (width: number, height: number) => Math.min((height * 0.84) / BODY.height, (width * 0.8) / BODY.width);
const SHOTS = {
  cover: { focus: center, scale: whole, yaw: -24, pitch: 10, roll: 5 },
  swap: { focus: [390, 480], scale: (width, height) => whole(width, height) * 0.8, yaw: 20, pitch: 6, roll: -3 },
  play: { focus: [SCREEN.x, 410], scale: (width, height) => Math.min((width * 0.79) / SCREEN.width, (height * 0.74) / 432) },
  bed: { focus: [SCREEN.x, 440], scale: (width, height) => Math.min((width * 0.72) / SCREEN.width, (height * 0.66) / 432), pitch: 16, roll: -4 },
  shaft: { focus: [390, -1000], scale: (width, height) => whole(width, height), pitch: 4 },
  gone: { focus: [390, -2600], scale: (width, height) => whole(width, height) * 0.95 },
  apart: { focus: center, scale: (width, height) => whole(width, height) * 0.66, yaw: 38, pitch: 12, roll: -5, open: 0.62, shift: -0.06 },
  board: { focus: [390, 545], scale: (width, height) => Math.min((width * 0.94) / 700, (height * 0.92) / 1010), open: 0.3, bare: 1 },
  pair: { focus: center, scale: (width, height) => whole(width, height) * 0.62, yaw: 14, pitch: 6, shift: -0.62 },
} satisfies Record<string, Shot>;

type Cue = [scene: string, at: number, shot: keyof typeof SHOTS];
const chapter = (scene: string, leave: number, shot: keyof typeof SHOTS = 'play'): Cue[] => [
  [scene, -0.45, 'swap'], [scene, -0.05, 'swap'], [scene, 0.5, shot], [scene, leave, shot],
];
const CUES: Cue[] = [
  ['cover', 0, 'cover'], ['cover', 0.35, 'cover'],
  ...chapter('run', 3.4), ...chapter('world', 4.8), ...chapter('sleep', 2.3, 'bed'), ...chapter('gym', 2.4),
  ['dna', -0.45, 'swap'], ['dna', -0.05, 'swap'], ['dna', 0.4, 'shaft'], ['dna', 1.3, 'shaft'], ['dna', 1.9, 'gone'], ['dna', 4.1, 'gone'],
  ...chapter('battle', 2.9), ...chapter('status', 3.6),
  ['online', -0.45, 'swap'], ['online', -0.05, 'swap'], ['online', 0.9, 'apart'], ['online', 1.6, 'apart'], ['online', 2.4, 'board'], ['online', 4.4, 'board'],
  ...chapter('books', 2.6), ...chapter('movies', 2.4), ...chapter('music', 2.6), ...chapter('road', 3.4),
  ['link', -0.45, 'swap'], ['link', -0.05, 'swap'], ['link', 0.6, 'pair'], ['link', 3.1, 'pair'],
  ['end', -0.2, 'swap'], ['end', 0.1, 'play'], ['end', 0.75, 'play'], ['end', 1.3, 'cover'],
];

const hex = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const blend = (a: string, b: string, t: number) => {
  const to = hex(b);
  return `rgb(${hex(a).map((value, i) => Math.round(mix(value, to[i], t))).join(' ')})`;
};

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const find = <T extends Element = HTMLElement>(name: string) => root.querySelector<T & HTMLElement>(`[data-${name}]`)!;
  const body = find('console');
  const cartridge = find('cartridge');
  const label = find('label');
  const chips = find('chips');
  const buttons = [...chips.querySelectorAll('button')];
  const reading = find('reading');
  const player = find<HTMLButtonElement>('tune');
  const [pad, a, b] = ['pad', 'a', 'b'].map((name) => find<SVGElement>(name));
  const lcd = new Lcd(find<HTMLCanvasElement>('lcd'));
  const ground = createGround(find<HTMLCanvasElement>('ground'));
  const helix = createHelix(find<HTMLCanvasElement>('helix'));
  const tune = createTune();

  // The other player: the same console, switched off
  const friend = body.cloneNode(true) as HTMLElement;
  friend.removeAttribute('data-console');
  friend.querySelector('[data-chips]')!.remove();
  friend.style.setProperty('--shell', '#c3c9d6');
  friend.style.setProperty('--led', '0.15');
  friend.style.setProperty('--glow', '0');
  find('friend').append(friend);

  void Promise.all([document.fonts.load('8px "Press Start 2P"'), document.fonts.load('20px "Jersey 10"')]).then(() => lcd.forget());

  let pressed = Infinity;
  const press = () => (pressed = 0);
  root.addEventListener('click', (event) => {
    if (!(event.target as Element).closest('button, a')) press();
  });
  addEventListener('keydown', (event) => {
    if (event.key !== ' ' || (event.target as Element).closest('button, a')) return;
    event.preventDefault();
    if (!event.repeat) press();
  });

  chips.addEventListener('click', (event) => {
    const chip = (event.target as Element).closest('button');
    if (!chip) return;
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === chip));
    reading.textContent = chip.dataset.note!;
  });
  player.addEventListener('click', () => {
    if (tune.playing) tune.stop();
    else tune.start();
    player.setAttribute('aria-pressed', String(tune.playing));
    player.textContent = tune.playing ? 'Stop the tune' : 'Play a tune';
  });

  const aim = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  if (!reduced) {
    root.addEventListener('pointermove', ({ clientX, clientY, pointerType }) => {
      if (pointerType === 'touch') return;
      const box = root.getBoundingClientRect();
      aim.x = ((clientX - box.left) / box.width) * 2 - 1;
      aim.y = ((clientY - box.top) / box.height) * 2 - 1;
    });
    root.addEventListener('pointerleave', () => (aim.x = aim.y = 0));
  }

  let shown = -1;

  return {
    frame({ time, delta, width, height, position, at }: Frame) {
      const start = (scene: string) => position - at(scene);
      pressed += delta;

      // The chapter being played, and the one it melts from
      const current = Math.max(0, FLAVORS.findLastIndex(({ scene }) => at(scene) >= -0.28));
      const flavor = FLAVORS[current];
      const before = FLAVORS[Math.max(0, current - 1)];
      const melt = current ? clamp((at(flavor.scene) + 0.28) / 0.5) : 1;
      ground(width, height, before.ground, flavor.ground, melt, reduced ? 0 : time * 3);
      if (shown !== current) {
        shown = current;
        label.textContent = flavor.label;
        cartridge.style.setProperty('--cart', flavor.cart);
      }
      body.style.setProperty('--shell', blend(before.shell, flavor.shell, smooth(melt)));

      // The cartridge goes up, changes out of the frame, and comes back down with a clack.
      const swapped = at(flavor.scene);
      const upcoming = FLAVORS[current + 1];
      let lift = current ? 1 - smooth(clamp((swapped + 0.28) / 0.38)) : 0;
      if (upcoming) lift = Math.max(lift, smooth(clamp((at(upcoming.scene) + 0.6) / 0.32)));
      if (flavor.scene === 'dna') lift = Math.max(lift, smooth(clamp((swapped - 0.15) / 0.4)));
      cartridge.style.setProperty('--lift', lift.toFixed(4));

      // The camera
      const next = CUES.findIndex(([scene, moment]) => start(scene) + moment > position);
      const to = CUES[next < 0 ? CUES.length - 1 : next];
      const from = CUES[next < 0 ? CUES.length - 1 : Math.max(0, next - 1)];
      const begin = start(from[0]) + from[1];
      const finish = start(to[0]) + to[1];
      const t = finish > begin ? smooth(clamp((position - begin) / (finish - begin))) : 0;
      const [one, two]: Shot[] = [SHOTS[from[2]], SHOTS[to[2]]];
      const tall = width < height;
      const zone = tall ? { x: 0.5, y: 0.29, width, height: height * 0.56 } : { x: 0.727, y: 0.5, width: width * 0.56, height };
      const scale = Math.exp(mix(Math.log(one.scale(zone.width, zone.height)), Math.log(two.scale(zone.width, zone.height)), t));
      const pick = (name: 'yaw' | 'pitch' | 'roll' | 'open' | 'bare' | 'shift') => mix(one[name] ?? 0, two[name] ?? 0, t);

      lean.x = mix(aim.x, lean.x, Math.exp(-delta * 5));
      lean.y = mix(aim.y, lean.y, Math.exp(-delta * 5));
      const loose = 1 - 0.55 * pick('bare');
      const yaw = pick('yaw') + (lean.x * 13 + (reduced ? 0 : Math.sin(time * 0.7) * 4)) * loose;
      const pitch = pick('pitch') + (-lean.y * 9 + (reduced ? 0 : Math.cos(time * 0.55) * 2.5)) * loose;
      const clack = current && swapped > 0.1 && swapped < 0.22 ? Math.sin((swapped - 0.1) * 26) * 9 : 0;
      const x = width * zone.x + pick('shift') * (tall ? width * 0.36 : zone.width * 0.62);
      const y = height * zone.y + clack;
      const focus = [mix(one.focus[0], two.focus[0], t) - BODY.width / 2, mix(one.focus[1], two.focus[1], t) - BODY.height / 2];
      body.style.transform = `translate(${x}px, ${y}px) scale(${scale}) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${pick('roll')}deg) translate(${-focus[0]}px, ${-focus[1]}px)`;
      body.style.setProperty('--open', pick('open').toFixed(4));
      body.style.setProperty('--bare', pick('bare').toFixed(4));
      const board = pick('bare') > 0.8;
      chips.style.pointerEvents = board ? 'auto' : 'none';
      for (const chip of buttons) chip.tabIndex = board ? 0 : -1;

      // Its friend, too far to plug the cable
      const lonely = at('link');
      const near = clamp((lonely - 0.4) / 0.6) * (1 - clamp((lonely - 3.1) / 0.5));
      friend.style.display = near ? '' : 'none';
      if (near) {
        const away = mix(1.5, tall ? 0.74 : 0.82, smooth(near)) + 0.12 * smooth(clamp((lonely - 1.6) / 1.2));
        friend.style.transform = `translate(${width * away}px, ${height * zone.y}px) scale(${scale}) rotateX(${pitch}deg) rotateY(${-22 + lean.x * 6}deg) rotateZ(4deg)`;
      }

      // What plays on the screen
      const settled = current === 0 || swapped > 0.05;
      const leaving = upcoming && at(upcoming.scene) > -0.45;
      const game = GAMES[settled && !leaving && GAMES[flavor.scene] ? flavor.scene : 'empty'];
      game.draw(lcd, { at: swapped, time: reduced ? 3 : time, delta, pressed });
      lcd.show(game.palette);

      const jumping = pressed < 0.16;
      a.classList.toggle('down', jumping || (flavor.scene === 'gym' && (time * 5) % 1 < 0.5));
      b.classList.toggle('down', flavor.scene === 'gym' && (time * 5) % 1 >= 0.5);
      pad.classList.toggle('down', flavor.scene === 'run' && settled);
      const asleep = flavor.scene === 'sleep';
      body.style.setProperty('--led', (asleep && !reduced ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * 1.6)) : 1).toFixed(2));
      body.style.setProperty('--boom', (flavor.scene === 'music' ? 1 + 0.16 * (1 - ((time / STEP / 4) % 1)) : 1).toFixed(3));

      // It comes out of the top of the cartridge.
      const mouth = Math.min(tall ? height * 0.57 : height, y + (-600 - focus[1] - BODY.height / 2) * scale);
      helix({ width, height, time, at: at('dna'), mouth });

      const musical = at('music');
      if (tune.playing && (musical < -0.3 || musical > 3.1)) player.click();
    },
  };
}
