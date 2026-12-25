import { clamp, mix, smooth, track, type Frame, type Look } from '../engine';
import { createBubbles } from './bubbles';
import { drawDigits } from './digits';
import { createProps, type Stage } from './props';
import { COLUMNS, Surface } from './surface';
import { createWater, SLOTS, swell } from './water';

const DAYS = 365;
/** From the report: 2,387 hours on the Mac, then about 2,555 on the iPhone */
const MAC = 2387 / 24;
const ONLINE = (2387 + 2555) / 24;

/** Width of a digit, and of the space between thousands, for a height of 1 */
const ADVANCE = 0.62;
const SPACE = 0.22;

/** Keyframes placed inside a scene: scene, position in it, value */
type Key = [scene: string, at: number, value: number];

/** Height of the water, 1 being the top of the frame. Beyond, the visitor is under water. */
const LEVEL: Key[] = [
  ['cover', 0, 0.2], ['run', 3, 0.24], ['run', 3.3, 0.24], ['walk', 0, 1.15],
  ['online', -0.8, 1.15], ['online', 0.3, 0.035], ['online', 1, 0.035], ['online', 2, MAC / DAYS], ['online', 2.8, MAC / DAYS],
  ['online', 3.8, ONLINE / DAYS], ['online', 4.7, ONLINE / DAYS], ['online', 5.6, ONLINE / DAYS + 1.05],
  ['music', -0.8, ONLINE / DAYS + 1.05], ['music', 0.1, 0.3], ['money', -0.9, 0.3], ['money', 0, 1.6],
  ['beer', -0.9, 1.6], ['beer', -0.1, 0.05], ['beer', 0.1, 0.05], ['beer', 1.3, 0.55],
  ['end', -0.7, 0.55], ['end', 0.2, 0.273],
];
/** From the surface (0) to the abyss (1) */
const DEPTH: Key[] = [
  ['walk', 2.6, 0], ['sleep', 0, 0.42], ['sleep', 1.6, 0.42], ['age', 0, 0.2], ['age', 2, 0.2], ['body', 1.3, 0.2], ['body', 2.2, 0.36], ['body', 5.8, 0.3], ['online', -0.2, 0],
  ['online', 4.7, 0], ['online', 5.6, 0.32], ['online', 7.4, 0.45], ['music', -0.8, 0.45], ['music', 0, 0],
  ['money', -0.8, 0], ['money', 0.1, 1], ['money', 2.7, 1], ['wealth', 0.2, 0.62], ['wealth', 4.4, 0.5], ['beer', -0.2, 0],
];
const SUNSET: Key[] = [['flow', -0.8, 0], ['flow', 0.1, 1], ['flow', 2.5, 1], ['snowball', -0.1, 0]];
const ICE: Key[] = [['snowball', -0.5, 0], ['snowball', 0.1, 1], ['snowball', 3.5, 1], ['budget', -0.4, 0]];
const BEER: Key[] = [['beer', -0.6, 0], ['beer', -0.15, 1], ['beer', 3.4, 1], ['end', -0.2, 0]];

/** The big numbers: when they show, what they say, and how high they sit */
interface Count {
  scene: string;
  from: number;
  to: number;
  value: (at: number) => number;
  /** Height of the center, 1 being the top of the frame. Missing: they float around a fifth. */
  y?: (at: number) => number;
  size?: number;
}
const upTo = (value: number, from: number, to: number) => (at: number) => track(at, [[from, 0], [to, value]]);
const COUNTS: Count[] = [
  { scene: 'cover', from: -9, to: 0.55, value: () => 2025, size: 0.5 },
  { scene: 'run', from: 0, to: 1.45, value: upTo(583, 0.1, 1.1) },
  { scene: 'run', from: 1.8, to: 3.4, value: upTo(179, 1.9, 2.8), y: () => 0.47 },
  { scene: 'walk', from: 0.05, to: 2.9, value: upTo(2640056, 0.1, 1.1), y: () => 0.17 },
  { scene: 'age', from: 0, to: 2.1, value: () => 38, y: () => 0.36, size: 0.52 },
  { scene: 'body', from: 0, to: 1.35, value: upTo(83, 0.05, 0.6), y: () => 0.52, size: 0.27 },
  { scene: 'body', from: 4.95, to: 5.95, value: upTo(51, 4.95, 5.35), y: () => 0.47, size: 0.23 },
  { scene: 'online', from: 1, to: 6, value: (at) => track(at, [[1, 0], [2, MAC], [2.8, MAC], [3.8, ONLINE]]), y: (at) => 0.37 + 1.05 * track(at, [[4.7, 0], [5.6, 1]]) },
  { scene: 'music', from: 0, to: 1.6, value: upTo(112837, 0.1, 1.1) },
  { scene: 'music', from: 1.95, to: 3.5, value: upTo(604, 2, 2.8), y: () => 0.2, size: 0.34 },
  { scene: 'snowball', from: 1.9, to: 3.5, value: upTo(583, 1.9, 2.7), y: () => 0.24 },
  { scene: 'budget', from: 0.05, to: 3.3, value: upTo(58395, 0.1, 0.9), y: () => 0.17 },
  { scene: 'money', from: 0, to: 2.6, value: (at) => track(at, [[0.5, 611487], [1.5, 588847]]), y: () => 0.2 },
  { scene: 'wealth', from: 3.3, to: 4.5, value: upTo(300000, 3.3, 3.75), y: () => 0.42 },
  { scene: 'beer', from: 0.1, to: 1.9, value: upTo(325, 0.1, 1.3), y: () => 0.36 },
  { scene: 'end', from: 0, to: 1.25, value: upTo(27, 0.1, 0.9) },
  // 2026 comes up from the bottom and bursts through the surface.
  { scene: 'end', from: 1.5, to: 99, value: () => 2026, y: (at) => track(at, [[1.5, -0.4], [2.2, 0.36], [2.4, 0.31]]), size: 0.5 },
];

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const marks = [...root.querySelectorAll<HTMLElement>('[data-ruler] li')];
  const route = root.querySelector<HTMLElement>('[data-route]')!;
  const disc = root.querySelector<HTMLElement>('[data-disc]')!;
  const gauge = root.querySelector<HTMLElement>('[data-gauge]')!;
  const tubes = root.querySelector<HTMLElement>('[data-tubes]')!;
  const updateBubbles = createBubbles(root.querySelector('[data-bubbles]')!, reduced);
  const props = createProps(root.querySelector('[data-props]')!, reduced);

  const water = createWater(root.querySelector('canvas')!);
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
  const wheels = new Float64Array(SLOTS);
  const centers = new Float32Array(SLOTS);
  let current: Count | undefined;

  let pointer: { x: number; y: number } | null = null;
  root.addEventListener('pointermove', (event) => {
    const { left, top, width, height } = root.getBoundingClientRect();
    const x = event.clientX - left;
    const y = event.clientY - top;
    if (pointer) {
      const near = Math.exp(-(((y - (height - level)) / 90) ** 2));
      const speed = Math.hypot(x - pointer.x, y - pointer.y);
      surface.push(x / width, -Math.min(speed, 40) * 7 * near, 4);
    }
    pointer = { x, y };
  });
  root.addEventListener('pointerleave', () => (pointer = null));

  let level = 0;
  let before = 0;
  let spin = 0;
  const lens = { x: 0, y: 0 };

  function placeDigits({ width, height, delta, time, at }: Frame) {
    const wanted = COUNTS.find(({ scene, from, to }) => at(scene) > from - 0.05 && at(scene) < to + 0.3);
    // The old number leaves before the next one comes.
    if (wanted !== current && (reduced || shown.every((size) => size < 0.02))) {
      current = wanted;
      shown.fill(0);
    }
    const active = current && current === wanted;
    const here = current ? at(current.scene) : 0;
    const value = current ? Math.round(current.value(here)) : 0;
    const visible = active ? smooth(clamp((here - current!.from + 0.05) / 0.3)) * smooth(clamp((current!.to + 0.3 - here) / 0.3)) : 0;
    const { length } = `${value}`;
    const widest = Math.max(3, length) * ADVANCE + Math.floor((length - 1) / 3) * (length > 4 ? SPACE : 0);
    const size = Math.min(height * (length > 4 ? 0.24 : (current?.size ?? 0.42)), (width * (length > 3 ? 0.92 : 0.8)) / widest);
    const y = current?.y ? current.y(here) * height : height * 0.2 + size * (current?.scene === 'cover' ? 0.3 : 0.4);
    const settle = reduced ? 1 : 1 - Math.exp(-delta * 9);

    let x = width / 2 + ((length - 1) / 2) * size * ADVANCE + (length > 4 ? (Math.floor((length - 1) / 3) / 2) * size * SPACE : 0);
    for (let i = 0; i < SLOTS; i++) {
      if (i > 0) x -= size * (ADVANCE + (length > 4 && i % 3 === 0 ? SPACE : 0));
      // Slot 0 holds the units: a wheel only turns when the one on its right completes a turn.
      const turn = Math.floor(value / 10 ** i);
      const fresh = shown[i] < 0.02;
      // Past a few turns nobody can follow: skip whole ones.
      if (Math.abs(turn - wheels[i]) > 12) wheels[i] = turn - Math.sign(turn - wheels[i]) * (2 + (Math.abs(turn - wheels[i]) % 10));
      wheels[i] = fresh ? turn : mix(wheels[i], turn, settle);
      if (Math.abs(wheels[i] - turn) < 0.004) wheels[i] = turn;
      centers[i] = fresh ? x : mix(centers[i], x, settle);
      shown[i] = mix(shown[i], i < length ? visible : 0, reduced ? 1 : 1 - Math.exp(-delta * 14));
      // Floating things bob, each at its own moment.
      const bob = Math.sin(time * 1.5 + i * 1.3) * size * 0.022;
      digits.set([centers[i], y + bob, size, ((wheels[i] % 10) + 10) % 10], i * 4);
    }
    return visible > 0.5 ? value : undefined;
  }

  return {
    frame(frame) {
      const { width, height, delta, time, position, at } = frame;
      const read = (keys: Key[]) => track(position, keys.map(([scene, here, value]) => [position - at(scene) + here, value]));
      level = read(LEVEL) * height;
      const ice = read(ICE);
      const online = at('online');
      const music = at('music');

      const value = placeDigits(frame);

      if (!reduced) {
        // A rising or falling level sloshes.
        const rise = before ? (level - before) / delta : 0;
        const push = clamp(rise / height, -1.5, 1.5) * 2600 * delta;
        surface.push(0.5 + 0.42 * Math.sin(time * 2.1), push, 14);
        surface.push(0.5 - 0.42 * Math.sin(time * 1.7), -push * 0.8, 10);
        // In the music scene the water dances, as the bars of an equalizer would.
        const loud = smooth(clamp(music / 0.4)) * smooth(clamp((3.9 - music) / 0.4));
        if (loud > 0) {
          const beat = Math.max(0, Math.sin(time * Math.PI * 2 * 1.9)) ** 6;
          for (let band = 0; band < 7; band++) {
            const dance = Math.sin(time * (3.1 + band * 1.3) + band * 2) * 0.6 + beat * (band % 2 ? -1 : 1);
            surface.push((band + 0.5) / 7, dance * 1500 * delta * loud, 6);
          }
        }
        // 2026 breaks through.
        const out = at('end');
        if (out > 1.75 && out < 2.05 && frame.speed > 0.1) {
          surface.push(0.3 + 0.4 * Math.random(), 1600 * delta, 9);
          const x = (0.2 + 0.6 * Math.random()) * width;
          props.burst(x, level, 620, 2);
        }
        surface.update(delta);
      }
      before = level;

      // The glass bubble of the age scene drifts by itself, and follows a pointer that calls it.
      const age = at('age');
      const glass = smooth(clamp((age - 0.25) / 0.35)) * smooth(clamp((2.3 - age) / 0.3));
      const units = [digits[0], digits[1], digits[2]];
      let aim = { x: units[0] + (reduced ? 0 : Math.sin(time * 0.7) * units[2] * 0.4), y: units[1] + (reduced ? 0 : Math.sin(time * 1.1) * units[2] * 0.06) };
      if (pointer && height - pointer.y < height * 0.68) aim = { x: pointer.x, y: height - pointer.y };
      const follow = reduced || glass < 0.05 ? 1 : 1 - Math.exp(-delta * 6);
      lens.x = mix(lens.x, aim.x, follow);
      lens.y = mix(lens.y, aim.y, follow);

      const clock = time + 20;
      if (water) {
        if (!ready) shown.fill(0);
        const lensRadius = glass * units[2] * 0.56;
        water.draw(
          { width, height, time: clock, level, depth: read(DEPTH), waves: surface.heights, digits, shown, sunset: read(SUNSET), ice, beer: read(BEER), lens: [lens.x, lens.y, lensRadius, 0] },
          delta,
        );
      } else {
        root.style.setProperty('--level', `${level}px`);
        count.textContent = value === undefined ? '' : value.toLocaleString('en');
      }

      const run = at('run');
      const stage: Stage = {
        line: (x) => {
          const heights = surface.heights[Math.round(clamp(x / width) * (COLUMNS - 1))];
          return level + heights * (1 - ice) + swell(x, clock % 3600, ice);
        },
        runs: Math.round(track(run, [[0.1, 0], [1.1, 133]])),
        donuts: run < 3.45 ? Math.round(track(run, [[1.9, 0], [2.8, 179]])) : 0,
        boat: clamp((at('flow') + 0.35) / 3),
        snowball: clamp((at('snowball') - 0.05) / 1.75),
        snow: ice,
        splash: (x, force) => surface.push(x, force, 4),
      };
      props.draw({ ...frame, time: clock }, stage);

      for (const mark of marks) mark.classList.toggle('wet', (Number(mark.dataset.day) / DAYS) * height < level - 8);
      updateBubbles(frame, online > 4.6 && online < 7.8);
      route.style.setProperty('--walked', track(at('walk'), [[1.1, 0], [2.3, 1]]).toFixed(3));
      gauge.style.setProperty('--worth', `${track(at('money'), [[-0.1, 550000], [0.5, 611487], [1.5, 588847]])}`);
      tubes.style.setProperty('--fill', track(at('budget'), [[0.05, 0], [0.95, 1]]).toFixed(3));
      if (music > 1.5 && music < 4.5) {
        spin += delta * (reduced ? 0 : 60 + Math.abs(frame.speed) * 300);
        disc.style.rotate = `${(spin % 360).toFixed(1)}deg`;
      }
    },
  };
}
