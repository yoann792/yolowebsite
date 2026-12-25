import { clamp, mix, smooth, type Frame, type Look } from '../engine';
import { album } from './album';
import { createBand } from '../band';
import { drawings, noise } from './neon';
import { createTrails } from './trails';

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const MODES = ['Tunnel', 'Swirl', 'Ripple', 'Mirror'];
/** Screens per second when the player plays */
const PACE = 0.2;

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const glow = find<HTMLCanvasElement>('trails');
  const board = find<HTMLCanvasElement>('neon');
  const c = board.getContext('2d')!;
  const meter = find<HTMLCanvasElement>('meter');
  const bars = meter.getContext('2d')!;
  const trails = createTrails(glow);
  const [box, player, list, clock, title, playButton, soundButton, mode] = ['case', 'player', 'list', 'clock', 'marquee', 'play', 'sound', 'mode'].map(find);

  const starts: Record<string, number> = {};
  let length = 0;
  const copies: { scene: string; from: number; words: HTMLElement[] }[] = [];
  for (const scene of root.querySelectorAll<HTMLElement>('[data-scene]')) {
    starts[scene.dataset.scene!] = length;
    length += Number(scene.dataset.screens);
    for (const beat of scene.querySelectorAll<HTMLElement>('[data-beat]')) copies.push({ scene: scene.dataset.scene!, from: Number(beat.dataset.beat!.split(' ')[0]), words: [...beat.querySelectorAll<HTMLElement>('[data-word]')] });
  }

  let playing = false;
  let sound = false;
  let visual = 0;
  let band: ReturnType<typeof createBand> | undefined;
  let scroll = -1;
  const hear = (on: boolean) => {
    sound = on;
    if (on) band ??= createBand();
    void band?.listen(on);
    soundButton.ariaPressed = String(on);
    soundButton.textContent = on ? 'SOUND ON' : 'SOUND OFF';
  };
  const play = (on: boolean) => {
    playing = on;
    scroll = root.scrollTop;
    playButton.classList.toggle('playing', on);
    playButton.ariaLabel = on ? 'Pause' : 'Play';
  };
  /** Where a track that was picked starts, while the player winds to it */
  let goal: number | undefined;
  const open = (name: string) => {
    goal = starts[name] + (name === 'cover' ? 0 : 0.35);
    scroll = root.scrollTop;
    if (reduced) root.scrollTop = goal * root.clientHeight;
  };
  for (const gesture of ['wheel', 'touchstart', 'pointerdown']) root.addEventListener(gesture, () => (goal = undefined), { passive: true });
  let here = 0;
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('button');
    if (!button) return;
    const { dataset } = button;
    if ('start' in dataset) {
      hear(true);
      play(true);
    } else if ('play' in dataset) play(!playing);
    else if ('sound' in dataset) hear(!sound);
    else if ('mode' in dataset) {
      visual = (visual + 1) % MODES.length;
      mode.textContent = MODES[visual];
    } else if ('open' in dataset) player.classList.toggle('listed');
    else if ('skip' in dataset) open(album[clamp(here + Number(dataset.skip), 0, album.length - 1)].scene);
    else if (dataset.track) open(dataset.track);
  });
  document.addEventListener('visibilitychange', () => {
    if (sound) void band?.listen(!document.hidden);
  });

  // The case follows the pointer, and its disc shines with it.
  const lean = [0, 0];
  const pointer = [0, 0];
  root.addEventListener('pointermove', ({ clientX, clientY }) => {
    const { left, top, width, height } = root.getBoundingClientRect();
    pointer[0] = (clientX - left) / width - 0.5;
    pointer[1] = (clientY - top) / height - 0.5;
  });

  const peaks = Array<number>(16).fill(0);
  const write = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };
  const items = [...list.querySelectorAll<HTMLElement>('[data-track]')];

  return {
    frame({ time, delta, width, height, speed, position, at }: Frame) {
      if (goal !== undefined) {
        const left = goal * height - scroll;
        scroll += Math.sign(left) * Math.min(Math.abs(left), delta * height * clamp(Math.abs(left / height) * 5, 0.5, 16));
        root.scrollTop = scroll;
        if (Math.abs(left) < 1) goal = undefined;
      } else if (playing) {
        if (Math.abs(root.scrollTop - scroll) > 3) scroll = root.scrollTop;
        scroll += delta * PACE * height;
        root.scrollTop = scroll;
        if (position > length - 1.02) play(false);
      }
      const next = album.findIndex(({ scene }) => at(scene) < -0.25);
      here = next < 0 ? album.length - 1 : Math.max(0, next - 1);
      const { scene, tune, colors, title: name } = album[here];
      band?.set(tune);

      // Without sound, the levels are those the music would give.
      const now = reduced ? 0.4 : time;
      const beats = tune ? (now * tune.bpm) / 60 : 0;
      const beat = tune ? (1 - (beats % 1)) ** 2 * (tune.kick ? 1 : 0.45) : 0;
      const heard = sound ? band!.bands(16) : Array.from({ length: 16 }, (_, i) => (tune ? clamp((0.75 - i * 0.03) * (0.35 + 0.65 * Math.abs(Math.sin(now * (2 + noise(i) * 5) + i))) * (i < 4 ? 0.5 + beat * 0.6 : 0.55 + noise(Math.floor(beats * 4) + i) * 0.45)) : 0));
      const wide = width > height;

      // The neon drawing of the track, sharp in front and melted behind
      const density = Math.min(devicePixelRatio, 1100 / Math.max(width, height), 2);
      const [w, h] = [Math.round(width * density), Math.round(height * density)];
      if (board.width !== w || board.height !== h) {
        [board.width, board.height] = [w, h];
        const small = Math.min(1, 620 / Math.max(width, height));
        [glow.width, glow.height] = [Math.round(width * small), Math.round(height * small)];
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      const focus: [number, number] = wide ? [0.725, 0.42] : [0.5, 0.56];
      const size = (wide ? Math.min(w * 0.44, h * 0.68) : Math.min(w * 0.86, h * 0.42)) / 100;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      album.forEach((track, i) => {
        const inside = at(track.scene);
        const end = i + 1 < album.length ? at(album[i + 1].scene) : -1;
        // One track leaves like a record thrown behind, the next comes from the light.
        const come = smooth(clamp((inside + 0.55) / 0.5));
        const go = smooth(clamp((end + 0.62) / 0.4));
        if (come <= 0 || go >= 1) return;
        const scale = size * mix(0.2, 1, come) * (1 + go * 1.4);
        c.setTransform(scale, 0, 0, scale, focus[0] * w, focus[1] * h);
        c.rotate((1 - come) * -0.7 + go * 0.4);
        c.save();
        c.globalAlpha = 1;
        board.style.opacity = '1';
        drawings[track.scene]({ c, time: now, at: inside, beat, bands: heard, colors: track.colors });
        c.restore();
        if (come < 1 || go > 0) {
          // Only what is drawn fades: the melted copy keeps the shape.
          c.setTransform(1, 0, 0, 1, 0, 0);
          board.style.opacity = String(come * (1 - go));
        }
      });
      const quiet = scene === 'silence' ? 1 : scene === 'sleep' ? 0.35 : 0;
      trails?.(board, { time: now, beat: beat * (1 - quiet), pull: clamp(Math.abs(speed) * 0.012, 0, 0.05), calm: quiet, mode: visual, focus, ink: channels(colors[0]), second: channels(colors[1]) });

      // The words light up as they are sung.
      for (const { scene: owner, from, words } of copies) {
        const sung = clamp((at(owner) - from - 0.12) / 0.42) * words.length;
        words.forEach((word, i) => word.classList.toggle('lit', i < sung));
      }

      // The case opens, gives its disc to the player, and takes it back at the end.
      const first = at('cover');
      const last = at('end');
      const near = last > -0.9;
      box.hidden = first > 1.25 && !near;
      if (!box.hidden) {
        const lid = near ? 1 - smooth(clamp((last - 0.25) / 0.4)) : smooth(clamp(first / 0.45));
        const out = near ? 1 - smooth(clamp((last + 0.35) / 0.55)) : smooth(clamp((first - 0.35) / 0.55));
        const away = near ? 1 - smooth(clamp((last + 0.8) / 0.5)) : smooth(clamp((first - 0.75) / 0.4));
        lean[0] = mix(pointer[0], lean[0], Math.exp(-delta * 6));
        lean[1] = mix(pointer[1], lean[1], Math.exp(-delta * 6));
        const { style } = box;
        style.setProperty('--lid', lid.toFixed(3));
        style.setProperty('--out', out.toFixed(3));
        style.setProperty('--away', away.toFixed(3));
        style.setProperty('--spin', `${(now * (40 + out * 500)).toFixed(1)}deg`);
        style.setProperty('--shine', `${(lean[0] * 160 + lean[1] * 90 + now * 14).toFixed(1)}deg`);
        style.setProperty('--turn', `${(-24 + lean[0] * 34 + Math.sin(now * 0.8) * 5 + lid * 10).toFixed(2)}deg`);
        style.setProperty('--tip', `${(9 - lean[1] * 24 + Math.sin(now * 0.6) * 3).toFixed(2)}deg`);
      }
      player.classList.toggle('in', first > 0.75);

      // The player's own screen
      const seconds = Math.floor(clamp(position / (length - 1)) * 244);
      write(clock, `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`);
      const running = `${here + 1}. YOANN LOPEZ - ${name.toUpperCase()}  ***  `;
      const from = Math.floor(now * 4) % running.length;
      write(title, (running.slice(from) + running + running).slice(0, 34));
      items.forEach((item, i) => item.classList.toggle('on', i === here));
      bars.clearRect(0, 0, 64, 20);
      heard.forEach((level, i) => {
        peaks[i] = Math.max(level, peaks[i] - delta * 0.6);
        for (let y = 0; y < Math.round(level * 18); y += 2) {
          bars.fillStyle = y > 13 ? '#ff4b3e' : y > 7 ? '#ffd93d' : '#3dff7a';
          bars.fillRect(i * 4, 18 - y, 3, 1);
        }
        bars.fillStyle = '#d6dbe6';
        bars.fillRect(i * 4, 18 - Math.round(peaks[i] * 18), 3, 1);
      });
    },
  };
}
