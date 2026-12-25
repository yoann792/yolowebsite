/**
 * What every Wrapped shares: scenes pinned while the scroll plays them, stops for
 * the keyboard, and the zoom from the window to the whole screen. How a year looks
 * lives in its own folder and plugs in here as a `Look`.
 *
 * The unit everywhere is the "screen": one height of the visible frame.
 */

export interface Frame {
  /** Seconds since the start, and since the previous frame */
  time: number;
  delta: number;
  width: number;
  height: number;
  /** Screens scrolled per second */
  speed: number;
  /** Where the visitor is, from the first scene */
  position: number;
  /** Position inside a scene: 0 when it fills the frame, negative before that */
  at(scene: string): number;
}

export interface Look {
  frame(frame: Frame): void;
}

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(value, max));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Reads a value from [position, value] keyframes, easing between them. */
export function track(at: number, keys: [at: number, value: number][]) {
  const next = keys.findIndex(([position]) => position > at);
  if (next === 0) return keys[0][1];
  if (next < 0) return keys[keys.length - 1][1];
  const [from, a] = keys[next - 1];
  const [to, b] = keys[next];
  return mix(a, b, smooth((at - from) / (to - from)));
}

/** How long a beat takes to come in or to leave, in screens */
const FADE = 0.35;

export function startWrapped(root: HTMLElement, createLook: (reduced: boolean) => Look) {
  const frame = root.closest<HTMLElement>('.window')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const look = createLook(reduced);

  const scenes = [...root.querySelectorAll<HTMLElement>('[data-scene]')].map((element) => ({
    name: element.dataset.scene!,
    screens: Number(element.dataset.screens),
    stops: (element.dataset.stops ?? '0').split(' ').map(Number),
    start: 0,
    beats: [...element.querySelectorAll<HTMLElement>('[data-beat]')].map((beat) => {
      const [from, to = Infinity] = beat.dataset.beat!.split(' ').map(Number);
      return { beat, from, to, interactive: beat.querySelector('a, button') !== null };
    }),
  }));
  let length = 0;
  for (const scene of scenes) {
    scene.start = length;
    length += scene.screens;
  }
  const starts = Object.fromEntries(scenes.map(({ name, start }) => [name, start]));
  const last = length - 1;
  const stops = scenes.flatMap(({ start, stops }) => stops.map((stop) => start + stop));

  let width = root.clientWidth;
  let height = root.clientHeight;
  let target = height ? root.scrollTop / height : 0;
  let position = target;

  root.addEventListener(
    'scroll',
    () => {
      // While the frame changes size, the old offset means nothing: see the observer.
      if (root.clientHeight === height) target = root.scrollTop / height;
      if (reduced) requestAnimationFrame(render);
    },
    { passive: true },
  );
  new ResizeObserver(() => {
    width = root.clientWidth;
    height = root.clientHeight;
    root.scrollTop = target * height;
    if (reduced) requestAnimationFrame(render);
  }).observe(root);

  let before = performance.now();
  const start = before;

  function render(now: number) {
    const delta = clamp((now - before) / 1000, 0.001, 0.05);
    before = now;
    const previous = position;
    position = reduced ? target : mix(target, position, Math.exp(-delta * 10));
    if (!height) return;

    for (const { start, beats } of scenes) {
      for (const { beat, from, to, interactive } of beats) {
        const here = position - start;
        const seen = clamp((here - from) / FADE);
        const gone = clamp((here - to) / FADE);
        beat.style.setProperty('--in', seen.toFixed(3));
        beat.style.setProperty('--out', gone.toFixed(3));
        if (interactive) beat.inert = seen < 0.5 || gone > 0.5;
      }
    }
    frame.style.setProperty('--progress', clamp(position / last).toFixed(4));
    frame.classList.toggle('at-end', position > last - 0.2);
    look.frame({
      time: reduced ? 0 : (now - start) / 1000,
      delta,
      width,
      height,
      speed: (position - previous) / delta,
      position,
      at: (name) => position - starts[name],
    });
  }

  // Browsers stop calling this in a hidden tab. With reduced motion, only the scroll draws.
  const loop = (now: number) => {
    render(now);
    if (!reduced && root.isConnected) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  let trip = 0;
  /** Travels to a position, at a pace that lets the scenes play. */
  function go(to: number) {
    cancelAnimationFrame(trip);
    const from = root.scrollTop / height;
    if (reduced) {
      root.scrollTop = to * height;
      return;
    }
    const duration = clamp(Math.abs(to - from) * 1100, 700, 3200);
    const began = performance.now();
    const step = (now: number) => {
      const t = clamp((now - began) / duration);
      root.scrollTop = mix(from, to, smooth(t)) * height;
      if (t < 1) trip = requestAnimationFrame(step);
    };
    trip = requestAnimationFrame(step);
  }
  // Any gesture takes the scroll back.
  for (const gesture of ['wheel', 'touchstart', 'pointerdown']) {
    root.addEventListener(gesture, () => cancelAnimationFrame(trip), { passive: true });
  }

  const next = () => go(stops.find((stop) => stop > target + 0.05) ?? last);
  const back = () => go(stops.findLast((stop) => stop < target - 0.05) ?? 0);

  const zoomed = () => frame.classList.contains('zoomed');
  function zoom(on: boolean) {
    frame.classList.toggle('zoomed', on);
    // The iPhone, and some embedded pages, refuse the real full screen: the page is filled instead.
    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) void document.exitFullscreen();
    root.focus({ preventScroll: true });
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) frame.classList.remove('zoomed');
  });

  frame.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-zoom], [data-next], [data-restart]');
    if (!button) return;
    if ('zoom' in button.dataset) zoom(!zoomed());
    else if ('next' in button.dataset) next();
    else go(0);
  });

  addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    // The window was closed, or another one is in front.
    if (!root.isConnected || frame.classList.contains('behind')) return;
    // In a text field, the arrows move the cursor.
    const typing = event.target instanceof HTMLInputElement;
    if (event.key === 'ArrowRight' && !typing) next();
    else if (event.key === 'ArrowLeft' && !typing) back();
    else if (event.key === 'Escape' && zoomed()) zoom(false);
    else return;
    event.preventDefault();
  });

  root.focus({ preventScroll: true });
}
