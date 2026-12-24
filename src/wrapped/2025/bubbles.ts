import { clamp, type Frame } from '../engine';

/** The apps, as bubbles whose area is the time spent. They push each other, and pop. */
export function createBubbles(box: HTMLElement, reduced: boolean) {
  const bubbles = [...box.querySelectorAll<HTMLButtonElement>('button')].map((element, i) => ({
    element,
    hours: Number(element.dataset.hours),
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 0,
    phase: i * 2.4,
  }));
  const total = bubbles.reduce((sum, { hours }) => sum + hours, 0);
  let width = 0;
  let height = 0;
  const pointer = { x: -999, y: -999 };

  box.addEventListener('pointermove', (event) => {
    const { left, top } = box.getBoundingClientRect();
    pointer.x = event.clientX - left;
    pointer.y = event.clientY - top;
  });
  box.addEventListener('pointerleave', () => (pointer.x = pointer.y = -999));

  for (const { element } of bubbles) {
    let timer = 0;
    element.addEventListener('click', () => {
      const open = element.getAttribute('aria-expanded') !== 'true';
      clearTimeout(timer);
      for (const other of bubbles) other.element.setAttribute('aria-expanded', `${open && other.element === element}`);
      if (open) timer = window.setTimeout(() => element.setAttribute('aria-expanded', 'false'), 6000);
    });
  }

  function measure() {
    if (box.clientWidth === width && box.clientHeight === height) return;
    const first = width === 0;
    width = box.clientWidth;
    height = box.clientHeight;
    // The bubbles together cover a fixed share of the space they have.
    const scale = Math.sqrt((Math.min(width, height * 1.5) * height * 0.46) / (Math.PI * total));
    bubbles.forEach((bubble, i) => {
      bubble.r = Math.sqrt(bubble.hours) * scale;
      bubble.element.style.setProperty('--d', `${(bubble.r * 2).toFixed(1)}px`);
      bubble.element.classList.toggle('small', bubble.r < 40);
      if (first) {
        bubble.x = width * (0.5 + 0.3 * Math.cos(i * 2.4));
        bubble.y = height * (0.5 + 0.3 * Math.sin(i * 2.4));
      }
    });
    if (reduced) for (let i = 0; i < 400; i++) step(1 / 60, 0);
  }

  /** Room around a bubble: the small ones wear their name underneath. */
  const reach = (r: number) => (r < 40 ? r + 26 : r + 5);

  function step(delta: number, time: number) {
    for (const a of bubbles) {
      a.vx += (width / 2 - a.x) * Math.min(height / width, 1) * 1.1 * delta + Math.sin(time * 0.7 + a.phase) * 9 * delta;
      a.vy += (height / 2 - a.y) * 2.2 * delta + Math.cos(time * 0.9 + a.phase) * 14 * delta;
      const dx = a.x - pointer.x;
      const dy = a.y - pointer.y;
      const near = Math.hypot(dx, dy);
      // The pointer nudges a bubble it comes up to, but lets itself in to click.
      if (near > a.r * 0.8 && near < a.r + 40) {
        a.vx += (dx / near) * 160 * delta;
        a.vy += (dy / near) * 160 * delta;
      }
    }
    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const a = bubbles[i];
        const b = bubbles[j];
        const dx = b.x - a.x || 0.01;
        const dy = b.y - a.y;
        const away = Math.hypot(dx, dy);
        const overlap = reach(a.r) + reach(b.r) - away;
        if (overlap <= 0) continue;
        const push = Math.min(overlap, 40) * 70 * delta;
        const share = a.r / (a.r + b.r);
        a.vx -= (dx / away) * push * (1 - share);
        a.vy -= (dy / away) * push * (1 - share);
        b.vx += (dx / away) * push * share;
        b.vy += (dy / away) * push * share;
      }
    }
    const drag = Math.exp(-delta * 1.8);
    for (const a of bubbles) {
      a.vx *= drag;
      a.vy *= drag;
      const edge = a.r < 40 ? 44 : a.r + 8;
      a.x = clamp(a.x + a.vx * delta, edge, Math.max(width - edge, edge));
      a.y = clamp(a.y + a.vy * delta, a.r, Math.max(height - a.r - (a.r < 40 ? 22 : 0), a.r));
    }
  }

  return (frame: Frame, visible: boolean) => {
    if (!visible) return;
    measure();
    if (!reduced) step(frame.delta, frame.time);
    for (const { element, x, y, vx, vy } of bubbles) {
      // A moving bubble stretches a little in its direction.
      const speed = Math.min(Math.hypot(vx, vy) / 900, 0.12);
      const angle = Math.atan2(vy, vx);
      element.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      element.style.setProperty(
        '--stretch',
        `rotate(${angle.toFixed(2)}rad) scale(${(1 + speed).toFixed(3)}, ${(1 - speed).toFixed(3)}) rotate(${(-angle).toFixed(2)}rad)`,
      );
    }
  };
}
