import { clamp, type Frame, type Look } from '../engine';
import { FOOTAGE, LINES } from './footage';
import { createTape } from './tape';
import car from './photos/car.webp';
import castle from './photos/castle.webp';
import circle from './photos/circle.webp';
import marseille from './photos/marseille.webp';
import night from './photos/night.webp';
import roofs from './photos/roofs.webp';
import rubble from './photos/rubble.webp';
import stairs from './photos/stairs.webp';

const EFFECTS = ['Off', 'Nega.art', 'Sepia', 'Solarize', 'Nightshot'];
/** The date printed on each sequence. A second one takes over later in the scene. */
const DATES: Record<string, [string, number?, string?]> = {
  cover: ['JAN  1 2020'], street: ['JAN 15 2020', 1.1, 'APR 2020'], call: ['SPRING 2020'], races: ['MAR 17 2020', 1.45, 'LATE 2020'],
  body: ['APR 2020', 1.1, 'DEC 2020'], money: ['2020'], ghost: ['NOV 21 2020'], octopus: ['OCT 10 2020'], music: ['2020'], trips: ['2020'], house: ['2020'], snowball: ['AUG 2020'], end: ['DEC 31 2020'],
};

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const canvas = find<HTMLCanvasElement>('film');
  const film = document.createElement('canvas');
  film.height = LINES;
  const pen = film.getContext('2d', { alpha: false })!;
  const tape = createTape(canvas, film);
  const names = [...root.querySelectorAll<HTMLElement>('[data-scene]')].map(({ dataset }) => dataset.scene!);
  const photos = Object.fromEntries(
    Object.entries({ car, castle, circle, marseille, night, roofs, rubble, stairs }).map(([name, { src }]) => {
      const photo = new Image();
      photo.src = src;
      return [name, photo];
    }),
  );
  const [mode, counter, date, effectName, zoomBar] = ['mode', 'counter', 'date', 'effect-name', 'zoom-bar'].map(find);

  let effect = 0;
  let zoom = 1;
  let pull = 0;
  const focus: [number, number] = [0.5, 0.5];
  const aim: [number, number] = [0.5, 0.5];
  find('effect').addEventListener('click', () => {
    effect = (effect + 1) % EFFECTS.length;
    effectName.textContent = EFFECTS[effect];
  });
  // The rocker of the zoom works as long as it is held.
  for (const button of root.querySelectorAll<HTMLElement>('[data-pull]')) {
    const way = Number(button.dataset.pull);
    button.addEventListener('pointerdown', () => (pull = way));
    button.addEventListener('contextmenu', (event) => event.preventDefault());
    button.addEventListener('keydown', ({ key }) => {
      if (key === 'Enter' || key === ' ') zoom = clamp(zoom * (way > 0 ? 1.3 : 0.77), 1, 5);
    });
  }
  for (const name of ['pointerup', 'pointercancel', 'blur']) addEventListener(name, () => (pull = 0));
  root.addEventListener('pointermove', (event) => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    aim[0] = clamp((event.clientX - left) / width);
    aim[1] = clamp((event.clientY - top) / height);
  });

  let wind = 0;
  let cut = 0;
  let scene = '';
  const write = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  return {
    frame({ time, delta, width, height, speed, position, at }: Frame) {
      const ratio = Math.min(1.5, devicePixelRatio);
      const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const wide = Math.max(60, Math.round((LINES * width) / height));
      if (film.width !== wide) film.width = wide;

      const now = names.findLast((name) => at(name) >= -0.5) ?? names[0];
      if (now !== scene) {
        if (scene) cut = 1;
        scene = now;
      }
      cut = Math.max(0, cut - delta * 2.6);
      const share = at(now);
      pen.textAlign = 'start';
      FOOTAGE[now](pen, { at: share, time: reduced ? 1 : time, width: wide, photos });

      const push = reduced ? 0 : Math.sign(speed) * clamp((Math.abs(speed) - 1.6) / 3);
      wind += (push - wind) * (1 - Math.exp(-delta * 7));
      zoom = clamp(zoom * Math.exp(pull * delta * 1.5), 1, 5);
      for (const i of [0, 1]) focus[i] += (aim[i] - focus[i]) * (1 - Math.exp(-delta * 4));
      const start = now === 'cover' ? 0.32 * clamp(1 - share * 2) + clamp(share - 0.6) * 1.4 : 0;
      tape({ time: reduced ? 1 : time % 600, loss: reduced ? 0 : clamp(Math.max(start * 0.6, cut * 0.75)), wind, zoom, focus, effect });

      write(mode, now === 'cover' && share < 0.3 ? 'STOP' : now === 'end' && Math.abs(wind) < 0.1 ? 'STOP' : wind > 0.25 ? 'FF ▶▶' : wind < -0.25 ? 'REW ◀◀' : 'PLAY ▶');
      const seconds = Math.max(0, Math.round(position * 61));
      write(counter, [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((value, i) => String(Math.floor(value)).padStart(i ? 2 : 1, '0')).join(':'));
      const [first, from, second] = DATES[now];
      write(date, from !== undefined && share > from ? second! : first);
      zoomBar.style.setProperty('--zoom', ((zoom - 1) / 4).toFixed(3));
      zoomBar.classList.toggle('on', zoom > 1.01);
    },
  };
}
