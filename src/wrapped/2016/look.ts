import { clamp, mix, type Frame, type Look } from '../engine';
import { PROGRAMS } from './programs';
import { createTube, Terminal } from './terminal';

type Tint = [number, number, number];
const GREEN: Tint = [0.36, 1, 0.5];
const AMBER: Tint = [1, 0.68, 0.16];
const WHITE: Tint = [0.82, 0.93, 1];
const TINTS: Record<string, Tint> = { mirror: WHITE, beer: AMBER };

/** What the visitor can type, and where it leads */
const PLACES: Record<string, [scene: string, at: number]> = {
  start: ['cover', 0], code: ['code', 1.5], run: ['marathon', 0.8], nessie: ['marathon', 2.95], map: ['map', 1.3], books: ['books', 1.9],
  movies: ['mirror', 0.7], mirror: ['mirror', 2.1], music: ['music', 1.1], beer: ['beer', 1.1], money: ['beer', 3.1], rocket: ['end', 0],
};
const ANSWERS: Record<string, string> = {
  help: Object.keys(PLACES).join(' '),
  ls: Object.keys(PLACES).join(' '),
  nails: 'cut 39 times in 2016, or once every 9.3 days. Yes, it is weird to count this.',
  weight: 'lowest 60.1 kg, highest 64 kg, during the coding bootcamp season.',
  whoami: 'yoann, 29 years old',
  sudo: 'nice try',
  exit: 'there is no exit, only 2017',
};

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const find = <T extends Element = HTMLElement>(name: string) => root.querySelector<T & HTMLElement>(`[data-${name}]`)!;
  const canvas = find<HTMLCanvasElement>('tube');
  const terminal = new Terminal();
  const tube = createTube(canvas, terminal);
  void document.fonts.load('32px VT323').then(() => tube.reload());

  const sections = [...root.querySelectorAll<HTMLElement>('[data-scene]')];
  const field = find<HTMLInputElement>('command');
  const answer = find('answer');
  field.closest('form')!.addEventListener('submit', (event) => {
    event.preventDefault();
    const word = field.value.trim().toLowerCase();
    field.value = '';
    if (!word) return;
    const place = PLACES[word];
    if (place) {
      answer.textContent = '';
      let screens = place[1];
      for (const section of sections) {
        if (section.dataset.scene === place[0]) break;
        screens += Number(section.dataset.screens);
      }
      root.scrollTo({ top: screens * root.clientHeight, behavior: reduced ? 'auto' : 'smooth' });
    } else answer.textContent = ANSWERS[word] ?? `${word.slice(0, 20)}: command not found. Try help.`;
  });
  // Typing goes to the prompt, wherever the visitor is.
  addEventListener('keydown', (event) => {
    if (event.key.length !== 1 || event.key === ' ' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (!(event.target as Element).closest('input')) field.focus({ preventScroll: true });
  });

  let tint: Tint = GREEN;
  let scene = '';
  let tear = 0;

  return {
    frame({ time, delta, width, height, at }: Frame) {
      const wide = width >= height;
      const ratio = Math.min(2, devicePixelRatio);
      const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const tall = wide ? Math.max(15, height / 40) : (width / 46) * 2;
      terminal.size(Math.round((width / tall) * 2), Math.round(height / tall));

      const current = sections.findLast(({ dataset }) => at(dataset.scene!) >= -0.42)!.dataset.scene!;
      if (current !== scene) {
        if (scene && !reduced) tear = 1;
        scene = current;
      }
      tear = Math.max(0, tear - delta * 3.2);

      terminal.clear();
      PROGRAMS[scene](terminal, { at: at(scene), time: reduced ? 4 : time, rows: Math.floor(terminal.rows * (wide ? 0.68 : 0.56)), wide });
      terminal.fade(delta, reduced);

      const goal = TINTS[scene] ?? GREEN;
      tint = tint.map((value, i) => mix(goal[i], value, Math.exp(-delta * 7))) as Tint;
      const color = `rgb(${tint.map((value) => Math.round((0.35 + value * 0.65) * 255)).join(' ')})`;
      root.style.setProperty('--phosphor', color);
      tube.draw({ tint, time: reduced ? 0 : time, tear: tear ** 2, power: reduced ? 1 : clamp((time - 0.15) / 0.35) ** 3 });
    },
  };
}
