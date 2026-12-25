import { clamp, mix, smooth, type Frame, type Look } from '../engine';
import { createConsole } from './console';
import { Mesh, type Point } from './mesh';
import { buildWorld, FLIGHT, hash, height, line, PACE, RAMP, type Track } from './slope';

/** The hour of each scene: the sky, the light, and where the slope turns */
const HOURS: Record<string, [sky: string, light: string, bend: number]> = {
  cover: ['#8fc4ff', '#ffffff', 0], leap: ['#8fc4ff', '#ffffff', 0.0016], words: ['#a9d3ff', '#ffffff', -0.0022], crash: ['#c6cfe0', '#d3dbee', 0.0012],
  steps: ['#8fd0ff', '#ffffff', 0.0026], body: ['#ffe9a8', '#fffaf0', 0.0014], money: ['#ffd98a', '#fff4d8', 0.0018], book: ['#ffd6a0', '#fff0dc', -0.0018], travel: ['#ffb36b', '#ffe7c4', 0.0016], night: ['#241a4d', '#8f8fd6', -0.0014],
  podcasts: ['#ff9ec4', '#ffe4f0', 0.002], house: ['#8fdcf0', '#ffffff', -0.0016], end: ['#ffcf5c', '#fff3d2', 0],
};
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Point;
const blend = (a: Point, b: Point, t: number) => a.map((value, i) => mix(value, b[i], t)) as Point;

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const canvas = find<HTMLCanvasElement>('game');
  const machine = createConsole(canvas);
  const [hud, flakesText, speedText, cheer] = ['hud', 'flakes', 'speed', 'cheer'].map(find);

  const starts: Record<string, number> = {};
  let length = 0;
  for (const { dataset } of root.querySelectorAll<HTMLElement>('[data-scene]')) {
    starts[dataset.scene!] = length * PACE;
    length += Number(dataset.screens);
  }
  const names = Object.keys(starts);
  const track: Track = { starts, length: length * PACE, jumps: [starts.words - 6, starts.steps + 28, starts.travel + 6, starts.podcasts - 9, starts.house + 26].map((z) => Math.round(z / 1.25) * 1.25) };
  const world = buildWorld(track);
  const live = new Mesh(5000);
  const loaded = machine && { ground: machine.load(world.ground, true), props: machine.load(world.props, true), horizon: machine.load(world.horizon, true), live: machine.load(live, false) };

  const flakes = Array.from({ length: Math.floor((track.length - 40) / 4) }, (_, i) => ({ z: 26 + i * 4, taken: false })).filter(({ z }) => z < track.length - 24);
  const men = [0.7, 1.9].flatMap((stop) => ['words', 'steps', 'book', 'house'].map((scene, i) => ({ z: starts[scene] + stop * PACE, side: i % 2 ? 1 : -1, hit: Infinity })));

  // A hand on the picture guides the rider. Without it, they follow the snowflakes.
  let aim: number | undefined;
  let hop = Infinity;
  const guide = (event: PointerEvent) => {
    const { left, width } = canvas.getBoundingClientRect();
    aim = ((event.clientX - left) / width - 0.5) * 11;
  };
  root.addEventListener('pointermove', guide);
  root.addEventListener('pointerdown', (event) => {
    guide(event);
    if (!(event.target as Element).closest('button, a') && hop > 1) hop = 0;
  });
  const held = new Set<string>();
  addEventListener('keydown', ({ key }) => held.add(key.toLowerCase()));
  addEventListener('keyup', ({ key }) => held.delete(key.toLowerCase()));

  let x = 0;
  let lean = 0;
  let score = 0;
  let cheered = 0;
  let before = 0;
  let pace = 0;
  const shout = (text: string) => {
    cheer.textContent = text;
    cheered = 1.3;
  };

  function rider(z: number, time: number, share: { crash: number; spin: number; air: number }) {
    const { crash, spin, air } = share;
    const tumble = crash > 0 && crash < 1;
    const y = height(track, x, z) + air + (tumble ? Math.abs(Math.sin(crash * 9)) * 1.6 * (1 - crash) : 0);
    const roll = -lean * 0.5 + (tumble ? Math.sin(crash * 13) * 0.8 : 0);
    const flip = tumble ? crash * Math.PI * 6 : -0.08;
    const face = 1.15 + spin * Math.PI * 2 + lean * 0.35;
    const board = tumble ? live.at(x + crash * 2.4, y + Math.sin(crash * 3) * 1.8, z + 1 + crash * 3, 1, crash * 14, crash * 9, 0) : live.at(x, y + 0.1, z, 1, spin * Math.PI * 2, -0.05, roll);
    board.box(0, 0, 0, 0.62, 0.09, 2.3, '#ff3d7f', 0.94, '#ffd23f');
    board.box(0, 0.06, 1.25, 0.5, 0.16, 0.4, '#ff3d7f', 0.8);
    live.at(x, y + 0.2, z, 1, face, flip, roll);
    const bend = air > 0.3 ? 0.18 : 0.05 + Math.abs(lean) * 0.1 + Math.sin(time * 6) * 0.015;
    for (const side of [-1, 1]) {
      live.box(side * 0.42, 0, 0, 0.32, 0.24, 0.5, '#23283a');
      live.box(side * 0.34, 0.2, 0, 0.3, 0.72 - bend, 0.34, '#2f55c4', 1.1);
    }
    live.box(0, 0.88 - bend, 0, 0.82, 0.86, 0.5, '#ff7a1f', 1.1);
    live.box(0, 1.1 - bend, -0.02, 0.86, 0.2, 0.54, '#ffe27a', 1.05);
    for (const side of [-1, 1]) {
      const up = air > 0.3 ? 0.55 : Math.sin(time * 2.2 + side) * 0.07;
      live.box(side * 0.68, 1.34 - bend + up * 0.5, 0, 0.6, 0.26, 0.28, '#ff7a1f');
      live.box(side * 1.04, 1.34 - bend + up * 0.8, 0, 0.24, 0.28, 0.3, '#23283a');
    }
    live.box(0, 1.8 - bend, 0, 0.46, 0.5, 0.46, '#f0b890');
    live.box(0, 2.02 - bend, -0.03, 0.52, 0.16, 0.5, '#23283a');
    live.box(0, 2.24 - bend, 0, 0.54, 0.26, 0.54, '#e8443a', 0.7);
    live.box(0, 2.46 - bend, 0, 0.2, 0.2, 0.2, '#ffffff');
  }

  return {
    frame({ time, delta, width, height: tall, speed, position, at }: Frame) {
      if (!machine || !loaded) return;
      const now = reduced ? 1 : time;
      // Few pixels, but whole ones
      const block = Math.max(2, Math.round(tall / 300));
      const [w, h] = [Math.ceil(width / block), Math.ceil(tall / block)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const z = position * PACE;
      const next = names.findIndex((name) => at(name) < 0);
      const index = next < 0 ? names.length - 1 : Math.max(0, next - 1);
      const here = names[index];
      const after = names[next < 0 ? index : next];
      const turn = next < 0 ? 0 : smooth(clamp((at(after) + 0.7) / 0.7));
      const crash = clamp((at('crash') - 0.15) / 0.85);

      if (held.has('q') || held.has('a')) aim = clamp((aim ?? x) - delta * 9, -5, 5);
      if (held.has('d')) aim = clamp((aim ?? x) + delta * 9, -5, 5);
      const old = x;
      const goal = clamp(aim ?? line(z), -4.8, 4.8);
      x += (goal - x) * (1 - Math.exp(-delta * 5));
      lean = mix(clamp((x - old) / delta / 7, -1, 1) + Math.sin(now * 1.7) * 0.12, lean, Math.exp(-delta * 8));

      // Jumps from the ramps, and those of the visitor
      let air = 0;
      let spin = 0;
      for (const start of track.jumps) {
        const t = (z - start - RAMP) / FLIGHT;
        if (t > 0 && t < 1 && Math.abs(x) < 3) {
          air = Math.max(air, Math.sin(Math.PI * t) * 2.4 + (1 - t) * 1.5 * (t < 0.2 ? 1 : 0));
          spin = smooth(t);
          if ((before - start - RAMP) / FLIGHT < 0.5 && t >= 0.5) shout('360°!');
        }
      }
      hop += delta / 0.8;
      if (hop < 1) {
        air += Math.sin(Math.PI * hop) * 1.7;
        spin += smooth(hop);
      }

      if (position < 0.1 && score) {
        score = 0;
        for (const flake of flakes) flake.taken = false;
      }
      for (const flake of flakes) {
        if (!flake.taken && before < flake.z && z >= flake.z && Math.abs(x - line(flake.z)) < 1.5) {
          flake.taken = true;
          score++;
        }
      }
      for (const man of men) {
        const side = line(man.z) + man.side * 2.3;
        if (man.hit === Infinity && before < man.z && z >= man.z && Math.abs(x - side) < 1 && air < 1.4) {
          man.hit = 0;
          shout('Sorry!');
        }
        if (position < 0.1) man.hit = Infinity;
        else man.hit += delta;
      }
      before = z;

      live.clear();
      rider(z, now, { crash, spin, air });
      for (const flake of flakes) {
        if (flake.taken || flake.z < z - 3 || flake.z > z + 60) continue;
        const spot = line(flake.z);
        live.glow = 1;
        for (let k = 0; k < 3; k++) {
          live.at(spot, height(track, spot, flake.z) + 1 + Math.sin(now * 3 + flake.z) * 0.12, flake.z, 1, now * 2.6 + flake.z, 0, (k * Math.PI) / 3);
          live.box(0, -0.42, 0, 0.13, 0.84, 0.13, k ? '#7fe8ff' : '#ffffff');
        }
        live.glow = 0;
      }
      for (const man of men) {
        const side = line(man.z) + man.side * 2.3;
        if (man.z < z - 6 || man.z > z + 60) continue;
        const base = height(track, side, man.z);
        const fly = man.hit === Infinity ? 0 : Math.min(3, man.hit);
        if (fly >= 3) continue;
        const up = (v: number) => fly * v - fly * fly * 5;
        live.at(side - fly * 2, base + Math.max(-2, up(4)), man.z + fly * 5, 1, fly * 5, fly * 7);
        live.ball(0, 0.55, 0, 0.7, '#ffffff', 7, 4);
        live.at(side + fly * 3, base + Math.max(-3, up(7)), man.z + fly * 7, 1, fly * 9, fly * 4);
        live.ball(0, 1.45, 0, 0.45, '#ffffff', 7, 4);
        live.box(0, 1.38, -0.6, 0.12, 0.12, 0.5, '#ff7a1f', 0.3);
        live.box(0, 1.8, 0, 0.5, 0.45, 0.5, '#23283a');
      }
      // The snowball that gives its name to the year grows along the way.
      const roll = clamp((z - starts.leap - 4) / (starts.crash - starts.leap));
      if (z > starts.leap - 20 && z < starts.crash + 6) {
        const size = 0.4 + roll * 2.2;
        const spot = -5 - size * 0.4;
        const ahead = z + 6;
        live.at(spot, height(track, spot, ahead) + size * 0.92, ahead, size, 0, z / size);
        live.ball(0, 0, 0, 1, '#ffffff', 9, 7);
        for (let k = 0; k < 6; k++) live.box(Math.cos(k * 1.1) * 0.5, Math.sin(k * 2.3) * 0.86 - 0.1, Math.cos(k * 2.3) * 0.86, 0.3, 0.2, 0.2, '#a9c8f2');
      }
      // The sails of the mill, the smoke of the volcano, and bats in the night
      const mill = starts.travel + 1.9 * PACE + 13;
      if (Math.abs(mill - z) < 70) {
        for (let k = 0; k < 4; k++) {
          live.at(7.4, height(track, 7.4, mill) + 5, mill - 1.8, 1, 0, 0, now * 0.9 + (k * Math.PI) / 2);
          live.box(0, 0.2, 0, 0.14, 3.4, 0.1, '#6b4329');
          live.box(0.35, 0.8, 0, 0.7, 2.7, 0.05, '#ffffff');
        }
        for (let k = 0; k < 7; k++) {
          const t = (now * 0.16 + k / 7) % 1;
          live.at(17 + t * 5, 14 + t * 9, starts.travel + 0.5 * PACE + 40, 1 + t * 2.6, k + t * 2, k);
          live.box(0, -0.5, 0, 1, 1, 1, '#6d5a66');
        }
      }
      if (at('night') > -1.5 && at('night') < 3.1) {
        for (let k = 0; k < 7; k++) {
          const a = now * 0.7 + k;
          const flap = Math.sin(now * 13 + k * 2) * 0.55;
          live.at(Math.sin(a) * (4 + k * 0.6) + 3, 6.4 + Math.sin(a * 1.7) * 1.4 + k * 0.3, z + 13 + Math.cos(a) * 4, 0.8, a);
          live.box(0, 0, 0, 0.24, 0.24, 0.4, '#120b26');
          for (const side of [-1, 1]) {
            live.tri([0, 0.15, -0.2], [side * 1.2, 0.2 + flap, 0], [0, 0.15, 0.3], '#120b26');
            live.tri([0, 0.15, 0.3], [side * 1.2, 0.2 + flap, 0], [0, 0.15, -0.2], '#120b26');
          }
        }
        live.glow = 2;
        live.at(-13, 17, z + 50, 1);
        live.ball(0, 0, 0, 4.2, '#fff3b8', 10, 7);
        live.glow = 0;
      }
      // The rocket of the token takes off when the rider passes.
      if (at('money') > 1.2 && at('money') < 4.6) {
        const pad = starts.money + 3.05 * PACE + 11;
        const up = clamp((at('money') - 3.15) / 0.9);
        const base = height(track, 6.6, pad) + 0.6 + up * up * 40;
        const shake = up > 0 && up < 0.3 ? Math.sin(now * 50) * 0.06 : 0;
        live.at(6.6 + shake, base, pad, 1.35, now * 0.5);
        live.lathe(0, 0.7, 0, [[0.55, 0], [0.95, 1.1], [0.95, 2.6], [0.62, 3.7, '#e8443a'], [0, 4.8, '#e8443a']], '#ffffff', 9);
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          live.box(Math.cos(a) * 1.05, 0.1, Math.sin(a) * 1.05, k % 2 ? 0.16 : 0.8, 1.7, k % 2 ? 0.8 : 0.16, '#e8443a', 0.5);
        }
        live.glow = 1;
        live.ball(0, 2.8, 0, 1.02, '#7fe8ff', 8, 3);
        for (let k = 0; k < 9; k++) {
          const t = (now * 2.2 + k / 9) % 1;
          live.at(6.6 + (hash(k) - 0.5) * (0.6 + t * 1.6), base + 0.5 - t * (1.6 + up * 5), pad + (hash(k + 9) - 0.5) * (0.6 + t * 1.6), (1 - t) * (0.5 + up), now * 5 + k);
          live.box(0, -0.5, 0, 1, 1, 1, ['#ffffff', '#ffe27a', '#ff8a3a'][k % 3]);
        }
        live.glow = 0;
      }
      // Snow in the air, thrown by the board too
      live.glow = 1;
      for (let k = 0; k < 90; k++) {
        const side = (hash(k) - 0.5) * 26 + Math.sin(now + k) * 0.5;
        const up = ((hash(k + 200) * 11 - now * (1.4 + hash(k + 60))) % 11 + 11) % 11;
        const deep = ((hash(k + 400) * 26 - z * 1.0) % 26 + 26) % 26;
        live.at(side, up - 1, z - 3 + deep, 0.045 + hash(k) * 0.04);
        live.quad([-1, -1, 0], [-1, 1, 0], [1, 1, 0], [1, -1, 0], '#ffffff');
      }
      const spray = air > 0.2 ? 0 : clamp(Math.abs(lean) * 1.2 + Math.abs(speed) * 0.35 + 0.15) + (crash > 0 && crash < 1 ? 1 : 0);
      for (let k = 0; k < 26 * spray; k++) {
        const t = (now * 2.6 + hash(k)) % 1;
        live.at(x - Math.sign(lean) * t * 1.6 + (hash(k + 5) - 0.5) * 1.2, height(track, x, z) + t * (1.6 - t * 1.5) * (0.5 + hash(k + 9)), z - 0.8 - t * 1.4, 0.05 + hash(k + 3) * 0.08);
        live.quad([-1, -1, 0], [-1, 1, 0], [1, 1, 0], [1, -1, 0], '#ffffff');
      }
      if (at('end') > -0.4) {
        for (let k = 0; k < 90; k++) {
          const fall = ((hash(k + 30) * 9 - now * (1.5 + hash(k))) % 9 + 9) % 9;
          live.at((hash(k) - 0.5) * 16, fall, z - 9 + hash(k + 70) * 10, 0.12, now * 3 + k, now * 2 + k);
          live.quad([-1, -0.6, 0], [-1, 0.6, 0], [1, 0.6, 0], [1, -0.6, 0], ['#e8443a', '#2f7de0', '#ffc22e', '#2fae6b', '#ff7ab0'][k % 5]);
        }
      }
      live.glow = 0;

      // The camera: in front of the rider at first, then behind them, close to the snow
      const intro = 1 - smooth(clamp((at('cover') - 0.05) / 0.85));
      const outro = smooth(clamp((at('end') + 0.2) / 0.9));
      const orbit = Math.PI * 0.86 * intro + Math.sin(now * 0.4) * 0.1 * intro + outro * 2.5;
      const back = mix(6.4, 5.2, Math.max(intro, outro));
      const sway = mix(x * 0.62, x, Math.max(intro, outro));
      const eye: Point = [sway - Math.sin(orbit) * back, height(track, sway, z) + mix(3.1, 1.7, Math.max(intro, outro)) + air * 0.35, z - Math.cos(orbit) * back];
      // On a wide picture, the rider leaves room to the text.
      const aside = width > tall ? (-0.2 * intro) - 0.2 * outro : 0;
      const [sky, light, bend] = HOURS[here];
      const [sky2, light2, bend2] = HOURS[after];
      machine.draw(
        {
          eye,
          turn: [orbit + aside - lean * 0.02, mix(width > tall ? 0.07 : 0.23, width > tall ? 0.14 : 0.04, Math.max(intro, outro)) - (width > tall ? 0 : 0.17 * outro), lean * 0.05 + (crash > 0 && crash < 1 && !reduced ? Math.sin(now * 30) * 0.02 : 0)],
          bend: [mix(bend, bend2, turn), -0.0035 * (1 - intro)],
          fog: blend(channels(sky), channels(sky2), turn),
          light: blend(channels(light), channels(light2), turn),
          zoom: 1.12 - clamp(Math.abs(speed) * 0.03, 0, 0.16),
        },
        [{ loaded: loaded.horizon, sky: true }, { loaded: loaded.ground, ground: true }, { loaded: loaded.props }, { loaded: loaded.live }],
      );

      cheered = Math.max(0, cheered - delta);
      cheer.style.opacity = String(clamp(cheered * 3));
      cheer.style.scale = String(1 + clamp(cheered - 1) * 1.6);
      pace = mix(Math.abs(speed) * 34 + 18 + Math.sin(now * 2) * 2, pace, Math.exp(-delta * 5));
      const write = (element: HTMLElement, text: string) => {
        if (element.textContent !== text) element.textContent = text;
      };
      write(flakesText, String(score).padStart(3, '0'));
      write(speedText, String(Math.min(199, Math.round(pace))));
      hud.style.opacity = String(1 - intro);
    },
  };
}
