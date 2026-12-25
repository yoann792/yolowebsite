import { clamp, mix, smooth, type Frame, type Look } from '../engine';
import { Calculator, fit } from './calculator';
import { Dots, Lcd } from './lcd';
import { COLUMNS, LIVES, ramp, ROWS } from './pet';

/** The plastic of each chapter: what is behind, the body, and its details */
const COLORS: Record<string, [ground: string, body: string, trim: string]> = {
  cover: ['#ffe14d', '#ff5fa2', '#37c8f0'], run: ['#ff7a4d', '#2b2f3a', '#ffd23f'], steps: ['#8be0c4', '#ffd23f', '#ff5a5f'],
  sleep: ['#23215e', '#3a3f56', '#5ff2e0'], quality: ['#b8a4ff', '#ffe14d', '#ff5fa2'], gym: ['#5ab8ff', '#ff6b3d', '#fff3c9'], scale: ['#ffb199', '#1f7a8c', '#ffe14d'], work: ['#ffc2dc', '#5b4be0', '#ffe14d'],
  online: ['#c9d6df', '#20232c', '#e8442e'], movies: ['#ff9d3b', '#35b37e', '#ffe9b0'], beer: ['#ffd23f', '#5a5f6e', '#ff7a1a'],
  gear: ['#7fd8be', '#a8324a', '#ffe14d'], parts: ['#f3efe4', '#37c8f0', '#ff5fa2'], end: ['#ff8fb8', '#ffe14d', '#37c8f0'],
};
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const blend = (a: string, b: string, t: number) => {
  const to = channels(b);
  return `rgb(${channels(a).map((value, i) => Math.round(mix(value, to[i], t))).join(' ')})`;
};

/** What the calculator does by itself, one key after the other, while the page scrolls */
const SUMS: Record<string, { from: number; to: number; keys: string[] }> = {
  online: { from: 0.25, to: 1.1, keys: ['1', '8', '8', '4', '÷', '2', '4', '='] },
  gear: { from: 0.15, to: 1.15, keys: ['1', '2', '5', '0', '+', '3', '5', '0', '+', '1', '2', '0', '0', '+', '1', '0', '0', '='] },
  beer: { from: 0.2, to: 0.9, keys: ['3', '4', '4', '0', '÷', '0', '.', '0', '7', '='] },
};

/** Kilos over the year, two values a month, read on the curve of the scale */
const WEIGHT = [61, 60.7, 61.4, 62.1, 62, 62.2, 63.5, 61, 61.4, 61.3, 60, 59.8, 60.3, 60.5, 61, 60.6, 59.9, 59.3, 59.5, 59.2, 60.3, 59.4, 58.8, 60];

/** Where the heaviest and the lightest days are in it */
const HIGH = 6 / 23;
const LOW = 22 / 23;

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const backdrop = root.querySelector<HTMLElement>('[data-backdrop]')!;
  const strap = root.querySelector<HTMLElement>('[data-strap]')!;
  const names = Object.keys(COLORS);
  const dots = new Dots(COLUMNS, ROWS);
  const line = new Dots(58, 7);

  const devices = [...root.querySelectorAll<HTMLElement>('[data-device]')].map((element) => {
    const scene = element.closest<HTMLElement>('[data-scene]')!.dataset.scene!;
    const kind = element.dataset.device!;
    const canvas = element.querySelector('canvas')!;
    const [, body, trim] = COLORS[scene];
    element.style.setProperty('--body', body);
    element.style.setProperty('--trim', trim);
    return {
      element, scene, kind,
      lcd: kind === 'egg' ? new Lcd(canvas, 320, 240) : new Lcd(canvas, 480, kind === 'watch' ? 270 : 150),
      button: -1, since: Infinity,
      calculator: new Calculator(),
      /** Keys pressed by the page, and whether the visitor took over */
      done: -1, taken: false,
    };
  });

  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-button], [data-key]');
    if (!button) return;
    const device = devices.find(({ element }) => element.contains(button));
    if (!device) return;
    if (button.dataset.key) {
      device.taken = true;
      device.calculator.press(button.dataset.key);
    } else {
      device.button = Number(button.dataset.button);
      device.since = 0;
    }
  });

  const label = (lcd: Lcd, text: string, x = 14, y = 16, size = 7.8) => {
    line.clear();
    line.text(text, 0, 1);
    lcd.matrix(line.cells, line.columns, x, y, size, true);
  };

  return {
    frame({ time, delta, position, height, at }: Frame) {
      const now = reduced ? 1 : time;
      // The strap moves with the objects that leave and arrive.
      const starts = names.map((name) => position - at(name));
      const moved = starts.slice(1).reduce((sum, start) => sum + clamp(position - start + 1), 0);
      strap.style.transform = `translate(-50%, ${(-moved * height) % (height * 0.25)}px)`;
      const next = names.findIndex((name) => at(name) < 0);
      const index = next < 0 ? names.length - 1 : Math.max(0, next - 1);
      const coming = next < 0 ? 0 : clamp(at(names[next]) + 1);
      const [one, two] = [COLORS[names[index]], COLORS[names[next < 0 ? index : next]]];
      const share = smooth(clamp((coming - 0.25) / 0.5));
      backdrop.style.setProperty('--ground', blend(one[0], two[0], share));
      backdrop.style.setProperty('--strap', blend(one[1], two[1], share));

      for (const device of devices) {
        const here = at(device.scene);
        const seen = here > -1 && here < Number(device.element.closest<HTMLElement>('[data-scene]')!.dataset.screens);
        device.element.style.visibility = seen ? '' : 'hidden';
        if (!seen) continue;
        device.since += delta;
        const { lcd, scene, element } = device;
        lcd.clear();
        // It swings on the way in, then hangs still.
        const swing = reduced ? 0 : Math.sin(here * 7) * 9 * Math.exp(-Math.max(0, here + 1) * 2.2) + Math.sin(now * 1.1) * 1.2;
        element.style.setProperty('--swing', `${swing.toFixed(2)}deg`);
        element.dataset.pressed = device.since < 0.18 ? String(device.button) : '';

        if (device.kind === 'egg') {
          dots.clear();
          LIVES[scene === 'parts' ? 'cover' : scene](dots, { at: scene === 'parts' ? 0 : here, time: now, button: device.button, since: device.since });
          lcd.matrix(dots.cells, COLUMNS, 0, 0, 8);
          if (scene === 'parts') element.style.setProperty('--open', ramp(here, 0.15, 1.1).toFixed(3));
        } else if (scene === 'run') {
          const lap = here > 1.75;
          label(lcd, lap ? 'BEST 5 KM' : 'TOTAL  KM');
          const hours = ramp(here, 0.1, 1.2);
          if (lap) {
            const run = 21 * 60 * ramp(here, 1.8, 2.5);
            lcd.digits(`${String(Math.floor(run / 60)).padStart(2, '0')}:${String(Math.floor(run % 60)).padStart(2, '0')}`, 4, 90, 88, 130);
            lcd.digits(String(Math.floor((run * 97) % 100)).padStart(2, '0'), 2, 384, 150, 68);
          } else {
            lcd.digits(String(Math.round(1000 * hours)), 4, 90, 88, 130);
            lcd.digits(String(Math.round(162 * hours)), 3, 366, 150, 60);
          }
          for (let i = 0; i < 24; i++) lcd.bar(16 + i * 19, 240, 15, 14, i < 24 * (lap ? ramp(here, 1.8, 2.5) : hours));
        } else if (scene === 'scale') {
          // The year, then the lightest day
          const low = here > 1;
          const share = low ? mix(HIGH, LOW, ramp(here, 1, 1.55)) : ramp(here, -0.3, 0.5) * HIGH;
          const month = share * (WEIGHT.length - 1);
          const i = Math.min(WEIGHT.length - 2, Math.floor(month));
          label(lcd, share < HIGH || (share > HIGH && share < LOW) ? 'KILOS' : low ? 'LIGHTEST' : 'HEAVIEST');
          lcd.digits(mix(WEIGHT[i], WEIGHT[i + 1], month - i).toFixed(1), 3, 150, 74, 100);
          for (let k = 0; k < 24; k++) {
            const tall = ((WEIGHT[k] - 58) / 5.5) * 56 + 6;
            lcd.bar(16 + k * 19, 256 - tall, 15, tall, k <= Math.round(month));
          }
        } else if (scene === 'sleep') {
          const light = device.since < 2.6 ? 1 : ramp(here, -0.1, 0.35) * 0.62;
          element.style.setProperty('--light', light.toFixed(3));
          const bed = here < 1.45;
          label(lcd, bed ? 'DAYS ASLEEP' : 'GO TO BED');
          if (bed) lcd.digits(String(Math.round(95 * ramp(here, 0.1, 1))), 4, 90, 88, 130);
          else lcd.digits(now % 1 < 0.75 ? '12:25' : '1225', 4, 90, 88, 130);
          for (let i = 0; i < 24; i++) lcd.bar(16 + i * 19, 240, 15, 14, i < 6.3 * ramp(here, 0.1, 1));
        } else {
          const { calculator } = device;
          const sum = SUMS[scene];
          const due = here < sum.from ? 0 : Math.min(sum.keys.length, Math.ceil(clamp((here - sum.from) / (sum.to - sum.from)) * sum.keys.length));
          if (here < 0) device.taken = false;
          if (!device.taken && due !== device.done) {
            calculator.press('C');
            for (const key of sum.keys.slice(0, due)) calculator.press(key);
            device.done = due;
          }
          let text = calculator.shown;
          let note = scene === 'online' ? 'HOURS ONLINE' : scene === 'gear' ? 'EUROS OF GEAR' : 'EUROS OF BEER';
          if (!device.taken && due === sum.keys.length) {
            if (scene === 'online') note = 'DAYS ONLINE';
            else if (scene === 'gear') {
              if (here > 1.8) {
                note = 'EUROS SAVED';
                text = String(10 * Math.round(36 * ramp(here, 1.9, 2.5)));
              }
            }
            else if (here < 1.75) {
              note = 'BITCOINS';
              text = fit(49142);
            } else {
              const worth = 566690000 * clamp((here - 1.8) / 0.8) ** 3;
              note = worth >= 1e8 ? 'TOO MUCH!' : 'EUROS';
              text = worth >= 1e8 ? (now % 0.8 < 0.55 ? 'E' : ' ') : fit(Math.max(49142 * 0.07, Math.round(worth)));
            }
          }
          label(lcd, note, 12, 8, 6.4);
          lcd.digits(text, 8, 26, 58, 84);
          const pressed = !device.taken && !reduced && here > sum.from && here < sum.to ? sum.keys[due - 1] : '';
          for (const key of element.querySelectorAll<HTMLElement>('[data-key]')) key.classList.toggle('down', key.dataset.key === pressed);
        }
      }
    },
  };
}
