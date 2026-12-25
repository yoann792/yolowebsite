import { createBand, type Tune } from '../band';
import { clamp, mix, smooth, type Frame, type Look } from '../engine';
import { Brush, chance } from './brush';
import { convoy, player } from './convoy';
import { places, plant, skyline, type Place } from './places';

const minor = (root: number) => [root, root + 3, root + 7, root + 12, root + 15, root + 19];
const major = (root: number) => [root, root + 4, root + 7, root + 12, root + 16, root + 19];
const STATIONS: { name: string; tune: Tune }[] = [
  { name: '88.4 NIGHT', tune: { bpm: 104, chords: [minor(0), major(-4), major(3), major(-2)], lead: 'sawtooth', kick: 'x---x---x---x---', snare: '----x-------x---', hat: 'x-x-x-x-x-x-x-x-', bass: 'x-x-x-x-x-x-x-x-', melody: '3-2-4-3-5---4-2-' } },
  { name: '92.7 COAST', tune: { bpm: 118, chords: [major(3), major(8), minor(0), major(-2)], lead: 'square', kick: 'x---x---x---x---', snare: '----x-------x-x-', hat: '--x---x---x---x-', bass: 'x--x--x-x--x--x-', melody: '4-3-2-3-5-4-3---' } },
  { name: '99.1 DRIFT', tune: { bpm: 84, chords: [minor(0), minor(5), major(-4), minor(-5)], lead: 'triangle', kick: 'x-----x---x-----', snare: '----x-------x---', bass: 'x-----x-x-----x-', melody: '0-3-2-4-3---2-1-' } },
];

/** Meters of road for one screen of scroll, and those driven each second without it */
const PACE = 95;
const CRUISE = 26;
const STEP = 3.2;
const FAR = 74;
const LANE = 4.6;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const blend = (a: string, b: string, t: number) => (t <= 0 ? a : t >= 1 ? b : `#${rgb(a).map((value, i) => Math.round(mix(value, rgb(b)[i], t)).toString(16).padStart(2, '0')).join('')}`);

const bend = (d: number) => Math.sin(d * 0.0031) * 0.9 + Math.sin(d * 0.0083 + 1) * 0.6;
const height = (d: number) => Math.sin(d * 0.011) * 2.6 + Math.sin(d * 0.027 + 2) * 0.8;

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const canvas = find<HTMLCanvasElement>('road');
  const c = canvas.getContext('2d', { alpha: false })!;
  const b = new Brush(c);
  const [hud, speedText, gear, stage, radio] = ['hud', 'speed', 'gear', 'stage-number', 'radio'].map(find);
  const lengths = Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-scene]')].map(({ dataset }) => [dataset.scene!, Number(dataset.screens)]));
  const names = Object.keys(lengths);

  let aim = 0;
  let pressed = false;
  root.addEventListener('pointermove', ({ clientX }) => {
    const { left, width } = root.getBoundingClientRect();
    aim = clamp(((clientX - left) / width - 0.5) * 2.4, -1, 1);
  });
  root.addEventListener('pointerdown', ({ target }) => (pressed = !(target as Element).closest('button, a')));
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => (pressed = false));

  let band: ReturnType<typeof createBand> | undefined;
  let station = -1;
  radio.addEventListener('click', () => {
    station = station === STATIONS.length - 1 ? -1 : station + 1;
    if (station >= 0) (band ??= createBand()).set(STATIONS[station].tune);
    void band?.listen(station >= 0);
    radio.textContent = station < 0 ? 'Radio off' : `FM ${STATIONS[station].name}`;
  });
  document.addEventListener('visibilitychange', () => {
    if (station >= 0) void band?.listen(!document.hidden);
  });

  let driven = 0;
  let x = 0;
  let steer = 0;
  let turbo = 0;
  let shown = 0;
  const write = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  return {
    frame({ time, delta, width, height: tall, speed, position, at }: Frame) {
      const density = Math.min(devicePixelRatio, 1440 / Math.max(width, tall), 2);
      const [w, h] = [Math.round(width * density), Math.round(tall * density)];
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
      const wide = w > h;
      const now = reduced ? 1 : time;

      // Where we are, and the land that comes
      const next = names.findIndex((name) => at(name) < 0);
      const index = next < 0 ? names.length - 1 : Math.max(0, next - 1);
      const here = names[index];
      const after = names[next < 0 ? index : next];
      const turn = next < 0 ? 0 : smooth(clamp((at(after) + 0.75) / 0.75));
      const [one, two] = [places[here], places[after]];
      const tone = (pick: (place: Place) => string) => blend(pick(one), pick(two), turn);
      const night = mix(one.night, two.night, turn);
      const land = turn > 0.5 ? two : one;

      // At the end the car slows down, and stops by the sea.
      const calm = smooth(clamp((at('end') + 0.1) / 0.8));
      turbo = mix(pressed ? 1 : 0, turbo, Math.exp(-delta * 5));
      const pace = (CRUISE + turbo * 46) * (1 - calm);
      if (!reduced) driven += pace * delta;
      const d = driven + position * PACE;
      const real = pace + Math.abs(speed) * PACE;
      shown = mix(real, shown, Math.exp(-delta * 4));

      const curve = bend(d) * (1 - calm);
      const old = x;
      const goal = aim * 2.5 * (1 - calm);
      x += (goal - x) * (1 - Math.exp(-delta * 3));
      steer = mix(clamp((x - old) / delta / 4 + curve * 0.35, -1.4, 1.4), steer, Math.exp(-delta * 7));

      const meter = Math.min(h * 0.92, w * 1.4) * (1 - turbo * 0.12);
      const horizon = h * (wide ? 0.5 : 0.54) + Math.sin(d * 0.008) * h * 0.012;
      const middle = w * (wide ? 0.6 : 0.5);
      const eye = 2.5;
      const ground = height(d);
      const spot = (z: number, side: number): [number, number, number] => {
        const size = meter / z;
        return [middle + (side - x * 0.72) * size + curve * z * z * 0.0085 * size, horizon + (eye + ground - height(d + z)) * size, size];
      };

      // The sky
      c.setTransform(1, 0, 0, 1, 0, 0);
      const sky = c.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, tone(({ sky }) => sky[0]));
      sky.addColorStop(0.62, tone(({ sky }) => sky[1]));
      sky.addColorStop(1, tone(({ sky }) => sky[2]));
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      if (night > 0.2) {
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 90; i++) {
          c.globalAlpha = (night - 0.2) * (0.35 + 0.65 * Math.abs(Math.sin(now * (0.5 + chance(i)) + i)));
          const size = (0.7 + chance(i + 9) * 1.4) * density;
          c.fillRect((((chance(i) - curve * 0.02) % 1) + 1) % 1 * w, chance(i + 30) * horizon * 0.75, size, size);
        }
        c.globalAlpha = 1;
      }
      const drift = -curve * w * 0.05;
      // The sun, cut in slices when it is low
      const up = mix(one.sun, two.sun, turn);
      const r = Math.min(w, h) * (wide ? 0.25 : 0.3) * (1 - clamp(up - 0.5) * 0.9);
      const [sx, sy] = [middle + drift + (wide ? w * 0.06 : 0), horizon - up * horizon * 0.72];
      const star = tone(({ star }) => star);
      const halo = c.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 2.6);
      halo.addColorStop(0, `${star}66`);
      halo.addColorStop(1, `${star}00`);
      c.fillStyle = halo;
      c.fillRect(0, 0, w, h);
      const disc = c.createLinearGradient(0, sy - r, 0, sy + r);
      disc.addColorStop(0, star);
      disc.addColorStop(1, blend(star, tone(({ sky }) => sky[1]), up < 0.55 ? 0.85 : 0.1));
      c.fillStyle = disc;
      const sliced = clamp((0.6 - up) * 6);
      c.save();
      c.beginPath();
      let top = sy - r;
      for (let i = 0; i < 9; i++) {
        const y = sy + r * (-0.1 + i * 0.13) + ((now * 3 * density) % (r * 0.13)) * sliced;
        c.rect(sx - r, top, r * 2, y - top - sliced * r * (0.012 + i * 0.007));
        top = y;
      }
      c.rect(sx - r, top, r * 2, r * 2);
      c.clip();
      c.beginPath();
      c.arc(sx, sy, r, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // The horizon of one land gives way to the next
      const base = spot(FAR * STEP, 0)[1] + 2;
      const unit = Math.min(w * 0.55, h * 0.75);
      const back = tone(({ sky, ground }) => blend(sky[1], ground[0], 0.6));
      for (const [place, share] of [[one, 1 - turn], [two, turn]] as const) {
        if (share <= 0.02 || (place === two && one === two)) continue;
        b.place(middle + drift * 2.4, base + (1 - share) * h * 0.1, unit);
        c.globalAlpha = share;
        skyline(b, place.horizon, (w / unit) * 1.15, place.horizon === 'peaks' ? blend(back, '#5a80c8', 0.6) : back, '#ffd98a', place.night);
        c.globalAlpha = 1;
      }

      // The ground and the road, from far to near
      c.setTransform(1, 0, 0, 1, 0, 0);
      const [near, far] = [tone(({ ground }) => ground[0]), tone(({ ground }) => ground[1])];
      const line = tone(({ line }) => line);
      const soil = c.createLinearGradient(0, base, 0, h);
      soil.addColorStop(0, far);
      soil.addColorStop(0.5, near);
      c.fillStyle = soil;
      c.fillRect(0, base - 1, w, h);
      const snowy = land.horizon === 'peaks' && land.night === 0;
      const tar = snowy ? '#5a6a9a' : night > 0.3 ? '#150a2c' : '#3f3560';
      const first = Math.floor(d / STEP);
      const strip = (z0: number, z1: number, from: number, to: number, color: string) => {
        const [a, ya, ma] = spot(z0, 0);
        const [f, yf, mf] = spot(z1, 0);
        if (ya < yf) return;
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(a + from * ma, ya + 1);
        c.lineTo(a + to * ma, ya + 1);
        c.lineTo(f + to * mf, yf);
        c.lineTo(f + from * mf, yf);
        c.fill();
      };
      const cars = names.filter((name) => convoy[name]).map((name) => {
        // Comes from the horizon, drives with us, then we pass it.
        const inside = at(name);
        const leave = inside - (lengths[name] - 0.95);
        const z = inside < 0 ? mix(170, 9.4, smooth(clamp((inside + 0.7) / 0.7)) ** 0.45) : leave > 0 ? mix(9.4, 1.1, smooth(clamp(leave / 0.42))) : 9.4 + Math.sin(now * 0.7) * 0.5;
        return { name, inside, z, seen: inside > -0.7 && leave < 0.42, side: (wide ? 2 : 0.7) + clamp(leave / 0.42) * 3.4 + Math.sin(now * 0.45) * 0.18 };
      }).filter(({ seen }) => seen);

      for (let n = FAR; n >= 0; n--) {
        const k = first + n;
        const z0 = Math.max(1.25, k * STEP - d);
        const z1 = (k + 1) * STEP - d;
        if (z1 <= z0) continue;
        const even = k % 2 === 0;
        c.globalAlpha = 1;
        // A grid of light on the ground, for the nights
        if (night > 0.25) {
          const [, y, size] = spot(z1, 0);
          c.globalAlpha = (night - 0.2) * clamp(1.3 - n / FAR);
          c.fillStyle = line;
          c.fillRect(0, y, w, Math.max(0.6, size * 0.035));
          for (let g = -9; g <= 9; g++) if (Math.abs(g) > 1) strip(z0, z1, g * 4.6 - 0.02, g * 4.6 + 0.02, line);
          c.globalAlpha = 1;
        } else if (Math.floor(k / 3) % 2) strip(z0, z1, -400, 400, snowy ? '#e4eefc' : `${far}55`);
        strip(z0, z1, -LANE - 0.45, LANE + 0.45, Math.floor(k / 2) % 2 ? line : '#ffffff');
        strip(z0, z1, -LANE, LANE, even ? tar : blend(tar, '#ffffff', 0.035));
        strip(z0, z1, -LANE + 0.25, -LANE + 0.38, line);
        strip(z0, z1, LANE - 0.38, LANE - 0.25, line);
        if (k % 4 < 2) strip(z0, z1, -0.09, 0.09, '#fff');

        if (k % 5 === 0 && z0 > 2.2) {
          const kind = land.plants[Math.floor(chance(k) * land.plants.length)];
          for (const side of [-1, 1]) {
            if (chance(k * 2 + side) < 0.16) continue;
            const [px, py, size] = spot(z0, side * (kind === 'tower' ? 12 : 7.4 + chance(k + side) * 2.6));
            if (px < -size * 9 || px > w + size * 9) continue;
            c.globalAlpha = clamp((FAR - n) / 16) * clamp((z0 - 2.2) / 2.5);
            b.place(px, py, size);
            plant(b, kind, k + side * 0.3, now, land, side);
            c.setTransform(1, 0, 0, 1, 0, 0);
          }
          c.globalAlpha = 1;
        }
        for (const { name, inside, z, side } of cars) {
          if (z < z0 || z >= z1) continue;
          const [px, py, size] = spot(z, side);
          c.globalAlpha = clamp((z - 1.1) / 2.4);
          b.place(px, py, size, curve * 0.02);
          convoy[name]({ b, time: now, at: inside });
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.globalAlpha = 1;
        }
      }

      // Lines of speed, then the car
      const rush = clamp((shown - 55) / 160) + turbo * 0.5;
      if (rush > 0.05 && !reduced) {
        c.strokeStyle = '#ffffff';
        for (let i = 0; i < 34; i++) {
          const a = chance(i) * Math.PI * 2;
          const t = (chance(i + 40) + now * 1.9) % 1;
          const near = Math.max(w, h) * (0.25 + t * 0.5);
          c.globalAlpha = rush * t * 0.5;
          c.lineWidth = density * (1 + t * 2);
          c.beginPath();
          c.moveTo(middle + Math.cos(a) * near, horizon + Math.sin(a) * near);
          c.lineTo(middle + Math.cos(a) * near * 1.18, horizon + Math.sin(a) * near * 1.18);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (snowy || land.horizon === 'aix') {
        c.fillStyle = snowy ? '#ffffff' : '#ffd0f0';
        for (let i = 0; i < 60; i++) {
          const t = (chance(i) + now * (0.12 + chance(i + 3) * 0.12)) % 1;
          const size = (1 + chance(i + 7) * 3) * density;
          c.fillRect((((chance(i + 20) + Math.sin(now + i) * 0.02 - curve * t * 0.1) % 1) + 1) % 1 * w, t * h, size, size);
        }
      }
      const [px, py, size] = spot(wide ? 5 : 5.4, x);
      b.place(px, py, size);
      if (night > 0.25) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = night * 0.22 * (1 - calm * 0.6);
        b.poly([[-0.7, 0.6], [0.7, 0.6], [1.5, 1.3], [-1.5, 1.3]], '#fff3c0');
        c.restore();
      }
      player(b, calm > 0.95 ? 0 : now, steer, turbo, night);
      if (Math.abs(steer) > 0.55 && calm < 0.5) {
        for (let i = 0; i < 12; i++) {
          const t = (now * 2.4 + chance(i)) % 1;
          c.globalAlpha = (1 - t) * 0.35 * (Math.abs(steer) - 0.4);
          b.round((i % 2 ? 0.75 : -0.75) - steer * t * 0.8, 0.1 + t * 0.4, 0.12 + t * 0.4, '#e8d8ff');
        }
      }
      c.globalAlpha = 1;
      c.setTransform(1, 0, 0, 1, 0, 0);

      const started = clamp((at('cover') - 0.3) * 3);
      hud.style.opacity = String(started);
      const kmh = Math.round(Math.min(293, shown * 3.6));
      write(speedText, String(calm > 0.98 ? 0 : kmh));
      write(gear, kmh > 150 ? 'HI' : 'LO');
      write(stage, String(Math.max(1, turn > 0.5 ? index + 1 : index)));
    },
  };
}
