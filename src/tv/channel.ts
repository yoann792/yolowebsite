/** Runs the show: who speaks, for how long, which lot is next, and what a phone call changes. */
import { createTube } from './crt';
import { FOR_SALE, LOTS, type Line, type Lot } from './shows';
import { createSound } from './sound';
import { FONTS, HEIGHT, WIDTH, createStudio, type Scene } from './studio';

const TITLES = 3.6; // seconds
const SNOW = 0.5;
const FRAME = 1 / 31;
const KEY = 'flop-tv';

interface Hooks {
  /** Another lot, a purchase, the power, the sound, a pause */
  onChange(state: { lot: number; owned: ReadonlySet<string>; power: boolean; sound: boolean; paused: boolean; calling: boolean }): void;
}

const lengthOf = ({ text }: Line) => 0.45 + text.length * 0.047;
const pauseAfter = ({ who, shot }: Line) => (shot === 'sold' ? 2.4 : who === 'Y' ? 1.5 : 0.8);

export async function createChannel(glass: HTMLCanvasElement, icons: Record<string, string>, { onChange }: Hooks) {
  const film = document.createElement('canvas');
  film.width = WIDTH;
  film.height = HEIGHT;
  const pictures = new Map<string, HTMLImageElement>();
  await Promise.all([
    ...FONTS.map((font) => document.fonts.load(font)),
    ...Object.entries(icons).map(async ([id, source]) => {
      const picture = new Image();
      picture.src = source;
      await picture.decode();
      pictures.set(id, picture);
    }),
  ]).catch(() => {});

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = createStudio(film.getContext('2d', { alpha: false })!, pictures);
  const show = createTube(glass, film);
  const sound = createSound();

  const owned = new Set<string>();
  try {
    for (const id of JSON.parse(localStorage.getItem(KEY) ?? '[]')) if (LOTS.some(({ main }) => main.id === id)) owned.add(id);
  } catch {}

  let lot = 0;
  let lines: Line[] = LOTS[0].lines;
  let index = 0;
  let at = 0;
  let cut = -1;
  let left = 180;
  let time = 0;
  let titles = true;
  let snow = 0;
  let power = 0;
  let powered = false;
  let paused = false;
  let calling = false;
  /** Kept while the set is off */
  let loud = false;

  const tell = () => onChange({ lot, owned, power: powered, sound: sound.on, paused, calling });

  function speak() {
    const line = lines[index];
    if (line.shot === 'more') sound.play('more');
    else if (line.shot === 'sold') sound.play('sold');
    else if (line.shot === 'extra' || line.shot === 'product') sound.play('pop');
    else if (line.who === 'R' && index === lines.length - 1) sound.play('clap');
    if (line.who === 'Y') sound.play('snow');
    sound.say(line.who, lengthOf(line), line.shot === 'more' ? 1.5 : 0);
  }

  function tune(to: number) {
    lot = (to + LOTS.length) % LOTS.length;
    lines = LOTS[lot].lines;
    index = at = 0;
    cut = -1;
    left = 180;
    titles = calling = false;
    snow = 1;
    sound.play('snow');
    speak();
    tell();
  }

  function next() {
    if (titles) return tune(lot);
    if (index < lines.length - 1) {
      index++;
      at = 0;
      speak();
    } else tune(lot + 1);
  }

  function call() {
    if (!powered || calling) return;
    if (titles) tune(lot);
    paused = false;
    const { main, thanks, notForSale } = LOTS[lot];
    const barb = (text: string): Line => ({ who: 'B', text, shot: 'phone' });
    const already = owned.has(main.id);
    if (notForSale) lines = [barb(thanks), { who: 'R', text: 'Is that… music?', shot: 'rick' }, barb('Yes. It is the only thing that works.')];
    else if (already) lines = [barb('You already own this one. Believe me, one is plenty.')];
    else {
      lines = [
        barb('Home Flopping Network. What are you giving up on today?'),
        barb(thanks),
        { who: 'R', text: 'SOLD! To the very brave person on the phone!', shot: 'sold' },
      ];
      if (owned.size === FOR_SALE - 1) lines.push({ who: 'B', text: 'That was the last one. Yoann thanks you for the space.', shot: 'wide' });
    }
    index = at = 0;
    calling = true;
    cut = Math.max(cut, 0);
    speak();
    sound.play(notForSale ? 'hold' : 'ring');
    if (!notForSale && !already) {
      owned.add(main.id);
      try {
        localStorage.setItem(KEY, JSON.stringify([...owned]));
      } catch {}
    }
    tell();
  }

  function advance(step: number) {
    time += step;
    power = Math.max(0, Math.min(1, power + (powered ? step * 1.9 : -step * 3)));
    snow = Math.max(0, snow - step / SNOW);
    if (!powered || paused) return;
    at += step;
    if (titles) {
      if (time > TITLES) tune(lot);
      return;
    }
    left = Math.max(0, left - step);
    if (cut >= 0) cut += step;
    // The price falls once the customer has spoken.
    else if (!LOTS[lot].notForSale && lines[index - 1]?.who === 'Y') {
      cut = 0;
      sound.play('cut');
    }
    const line = lines[index];
    if (at > lengthOf(line) + pauseAfter(line)) next();
  }

  /** In a window out of sight, the show waits. */
  const visible = () => !document.hidden && (window.frameElement?.checkVisibility?.({ visibilityProperty: true }) ?? true);

  let last = performance.now();
  let unseen = false;
  let looked = 0;
  function loop(now: number) {
    requestAnimationFrame(loop);
    const step = (now - last) / 1000;
    if (step < FRAME) return;
    last = now;
    if (now - looked > 300) {
      looked = now;
      const hidden = !visible();
      if (hidden !== unseen) {
        unseen = hidden;
        if (sound.on || resume) mute(hidden);
      }
    }
    if (unseen) return;
    advance(Math.min(step, 0.1));
    render();
  }

  let resume = false;
  /** Silence while the window is away, and only then */
  function mute(away: boolean) {
    if (away) {
      resume = sound.on;
      sound.turnOff();
    } else if (resume) {
      resume = false;
      sound.turnOn();
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || unseen) return;
    unseen = true;
    if (sound.on) mute(true);
  });

  function render() {
    const { width, height } = glass.getBoundingClientRect();
    const ratio = Math.min(2, devicePixelRatio);
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (!w || !h) return;
    if (glass.width !== w || glass.height !== h) Object.assign(glass, { width: w, height: h });
    if (power > 0) {
      const current: Lot = LOTS[lot];
      const line = lines[index];
      const scene: Scene = {
        time, titles, lot: current, line, index: calling ? Infinity : index, at, spoken: lengthOf(line), cut,
        owned: owned.has(current.main.id) && !(calling && line.shot === 'phone'), left, calm: calm.matches,
      };
      draw(scene);
    }
    show({ time, snow: snow > 0 ? Math.min(1, snow * 1.6) : 0, power, calm: calm.matches });
  }
  requestAnimationFrame(loop);
  tell();

  return {
    next,
    call,
    tune,
    up: () => tune(titles ? lot : lot + 1),
    down: () => tune(titles ? lot : lot - 1),
    /** Chooses the first lot, before the opening titles */
    begin(first = 0) {
      lot = first;
      lines = LOTS[lot].lines;
    },
    power(on = !powered) {
      if (on === powered) return;
      powered = on;
      if (on) {
        if (loud) sound.turnOn();
        time = 0;
        titles = true;
        index = at = 0;
        lines = LOTS[lot].lines;
        cut = -1;
      } else {
        sound.play('off');
        sound.hush();
        if (sound.on) setTimeout(() => !powered && sound.turnOff(), 260);
      }
      paused = calling = false;
      tell();
    },
    pause(on = !paused) {
      paused = on;
      if (on) sound.hush();
      tell();
    },
    /** The only way to cancel */
    forget() {
      owned.clear();
      try {
        localStorage.removeItem(KEY);
      } catch {}
      tell();
    },
    sound(on = !sound.on) {
      loud = on;
      if (on) sound.turnOn();
      else sound.turnOff();
      tell();
    },
  };
}
