import { clamp, mix, smooth, track, type Look } from '../engine';
import { createBubbles } from './bubbles';
import { drawDigits } from './digits';
import { Surface } from './surface';
import { createWater, SLOTS } from './water';

const DAYS = 365;
/** From the report: 2,387 hours on the Mac, then about 2,555 on the iPhone */
const MAC = 2387 / 24;
const ONLINE = (2387 + 2555) / 24;

/** Width of a digit, for a height of 1 */
const ADVANCE = 0.62;

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const canvas = root.querySelector('canvas')!;
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const ruler = root.querySelector<HTMLElement>('[data-ruler]')!;
  const marks = [...ruler.querySelectorAll<HTMLElement>('li')];
  const updateBubbles = createBubbles(root.querySelector('[data-bubbles]')!, reduced);

  const water = createWater(canvas);
  let ready = false;
  if (water) {
    void drawDigits().then((sheet) => {
      water.setSheet(sheet);
      ready = true;
      root.dispatchEvent(new Event('scroll'));
    });
  } else {
    root.classList.add('flat');
  }

  const surface = new Surface();
  const digits = new Float32Array(SLOTS * 4);
  const shown = new Float32Array(SLOTS);
  /** What each wheel of the counter shows, counted from the first turn */
  const wheels = new Float32Array(SLOTS);
  const centers = new Float32Array(SLOTS);

  let pointer: { x: number; y: number } | null = null;
  root.addEventListener('pointermove', (event) => {
    const { left, top, width, height } = root.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    const y = event.clientY - top;
    if (pointer) {
      const line = height - level;
      const near = Math.exp(-(((y - line) / 90) ** 2));
      const speed = Math.hypot(event.clientX - left - pointer.x, y - pointer.y);
      surface.push(x, -Math.min(speed, 40) * 7 * near, 4);
    }
    pointer = { x: event.clientX - left, y };
  });
  root.addEventListener('pointerleave', () => (pointer = null));

  let level = 0;
  let before = 0;

  return {
    frame(frame) {
      const { width, height, delta, time } = frame;
      const online = frame.at('online');

      // The height of the frame is the year: 365 days from the bottom to the top.
      const days = track(online, [[1, 0], [2, MAC], [2.8, MAC], [3.8, ONLINE]]);
      const dive = track(online, [[4.7, 0], [5.6, 1]]);
      const filled = online < 0.6 ? track(online, [[-0.7, 0.2], [0.3, 0.035]]) : Math.max(days / DAYS, 0.035);
      level = (filled + dive * 1.05) * height;
      const depth = track(online, [[4.7, 0], [5.6, 0.32], [7, 0.45], [7.8, 1]]);

      const counting = online > -0.45;
      const value = counting ? Math.round(days) : 2025;
      const visible = counting ? smooth(clamp((online - 0.95) / 0.3)) : smooth(clamp((-online - 0.45) / 0.3));
      const length = `${value}`.length;

      const size = counting
        ? Math.min(height * 0.42, (width * 0.8) / (3 * ADVANCE))
        : Math.min(height * 0.5, (width * 0.92) / (4 * ADVANCE));
      const y = height * 0.2 + size * (counting ? 0.4 : 0.3) + dive * height * 1.05;
      const settle = reduced ? 1 : 1 - Math.exp(-delta * 9);
      for (let i = 0; i < SLOTS; i++) {
        // Slot 0 holds the units: a wheel only turns when the one on its right completes a turn.
        const wanted = Math.floor(value / 10 ** i);
        const present = i < length;
        const fresh = shown[i] < 0.02;
        wheels[i] = fresh ? wanted : mix(wheels[i], wanted, settle);
        if (Math.abs(wheels[i] - wanted) < 0.004) wheels[i] = wanted;
        const center = width / 2 + ((length - 1) / 2 - i) * size * ADVANCE;
        centers[i] = fresh ? center : mix(centers[i], center, settle);
        shown[i] = mix(shown[i], present ? visible : 0, reduced ? 1 : 1 - Math.exp(-delta * 14));
        // Floating things bob, each at its own moment.
        const bob = Math.sin(time * 1.5 + i * 1.3) * size * 0.022;
        digits.set([centers[i], y + bob, size, wheels[i]], i * 4);
      }

      // A rising or falling level sloshes.
      if (!reduced) {
        const rise = before ? (level - before) / delta : 0;
        const push = clamp(rise / height, -1.5, 1.5) * 260 * delta * 10;
        surface.push(0.5 + 0.42 * Math.sin(time * 2.1), push, 14);
        surface.push(0.5 - 0.42 * Math.sin(time * 1.7), -push * 0.8, 10);
        surface.update(delta);
      }
      before = level;

      if (water) {
        if (!ready) shown.fill(0);
        water.draw({ width, height, time: time + 20, level, depth, waves: surface.heights, digits, shown }, delta);
      } else {
        root.style.setProperty('--level', `${level}px`);
        count.textContent = visible > 0.5 ? `${value}` : '';
      }

      for (const mark of marks) mark.classList.toggle('wet', (Number(mark.dataset.day) / DAYS) * height < level - 8);
      updateBubbles(frame, online > 4.6 && online < 8);
    },
  };
}
