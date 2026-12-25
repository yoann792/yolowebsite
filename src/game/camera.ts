import { clamp, mix, smooth } from '../wrapped/engine';
import { createGround } from '../wrapped/2018/ground';

/** Size of the console, and place of its screen, in its own pixels */
const BODY = { width: 780, height: 1330 };
const SCREEN = { x: 390, y: 406, width: 480, height: 432 };
const COLORS: [string, string] = ['#ff7f9c', '#ff5c86'];

interface Shot {
  /** Point of the console that stands at `x`, `y`, in shares of the window */
  focus: [number, number];
  x: number;
  y: number;
  scale: number;
  yaw: number;
  pitch: number;
  roll: number;
}

/** `free` is the height above the text, which stands at the bottom of tall windows. */
function shots(width: number, height: number, free: number): Record<'title' | 'play' | 'inside', Shot> {
  const tall = width <= height;
  const flat = { yaw: 0, pitch: 0, roll: 0 };
  // Wide windows show the screen and the top of the buttons, phones nearly the whole console.
  const close = Math.min((height * 0.8) / 640, (width * 0.98) / 620);
  return {
    title: tall
      ? { focus: [390, 665], x: 0.5, y: (free / height) * 0.47, scale: Math.min((free * 0.88) / BODY.height, (width * 0.8) / BODY.width), yaw: -20, pitch: 8, roll: 5 }
      : { focus: [390, 665], x: 0.715, y: 0.5, scale: Math.min((height * 0.82) / BODY.height, (width * 0.42) / BODY.width), yaw: -24, pitch: 10, roll: 5 },
    play: { focus: [SCREEN.x, 400], x: 0.5, y: tall ? 0.36 : 0.46, scale: close, ...flat },
    inside: { focus: [SCREEN.x, SCREEN.y], x: 0.5, y: 0.5, scale: Math.max(width / SCREEN.width, height / SCREEN.height) * 1.12, ...flat },
  };
}

/** Holds the console in front of the visitor: whole on the title, close for the game, then through its screen. */
export function createCamera(root: HTMLElement, reduced: boolean) {
  const body = root.querySelector<HTMLElement>('[data-console]')!;
  const cartridge = root.querySelector<HTMLElement>('[data-cartridge]')!;
  root.querySelector('[data-label]')!.textContent = 'SUPER\nYOLO';
  const copy = root.querySelector<HTMLElement>('[data-copy]')!;
  body.style.setProperty('--shell', '#0e9fbd');
  cartridge.style.setProperty('--cart', '#ffd02e');
  const ground = createGround(root.querySelector<HTMLCanvasElement>('[data-ground]')!);

  const aim = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  if (!reduced) {
    root.addEventListener('pointermove', ({ clientX, clientY, pointerType }) => {
      if (pointerType === 'touch') return;
      aim.x = (clientX / innerWidth) * 2 - 1;
      aim.y = (clientY / innerHeight) * 2 - 1;
    });
  }
  let playing = false;
  let close = 0;

  return {
    play() {
      playing = true;
    },
    /** `inside` is the time since the visitor went through the screen. */
    frame(time: number, delta: number, inside: number) {
      const width = root.clientWidth;
      const height = root.clientHeight;
      ground(width, height, COLORS, COLORS, 1, reduced ? 0 : time * 3);

      if (playing) close = reduced ? 1 : Math.min(1, close + delta / 0.85);
      const dive = clamp(inside / 0.8) ** 3;
      const t = smooth(close);
      const { title, play, inside: through } = shots(width, height, copy.offsetTop);
      const pick = (name: Exclude<keyof Shot, 'focus'>) => mix(mix(title[name], play[name], t), through[name], dive);
      const point = (i: 0 | 1) => mix(mix(title.focus[i], play.focus[i], t), through.focus[i], dive);
      const scale = Math.exp(mix(mix(Math.log(title.scale), Math.log(play.scale), t), Math.log(through.scale), dive));

      // It arrives from below, then the cartridge drops in with a clack.
      const rise = reduced ? 1 : 1 - (1 - clamp(time / 0.8)) ** 3;
      const drop = reduced ? 1 : clamp((time - 0.7) / 0.35) ** 2;
      const clack = !reduced && time > 1.05 && time < 1.3 ? Math.sin(((time - 1.05) / 0.25) * Math.PI) * 10 : 0;
      cartridge.style.setProperty('--lift', (1 - drop).toFixed(3));

      lean.x = mix(aim.x, lean.x, Math.exp(-delta * 5));
      lean.y = mix(aim.y, lean.y, Math.exp(-delta * 5));
      const loose = mix(1, 0.3, t) * (1 - dive);
      const yaw = pick('yaw') + (lean.x * 13 + (reduced ? 0 : Math.sin(time * 0.7) * 4)) * loose - (1 - rise) * 70;
      const pitch = pick('pitch') + (-lean.y * 9 + (reduced ? 0 : Math.cos(time * 0.55) * 2.5)) * loose;
      const x = width * pick('x');
      const y = height * (pick('y') + (1 - rise) * 1.1) + clack;
      body.style.transform = `translate(${x}px, ${y}px) scale(${scale}) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${pick('roll')}deg) translate(${BODY.width / 2 - point(0)}px, ${BODY.height / 2 - point(1)}px)`;
    },
  };
}
