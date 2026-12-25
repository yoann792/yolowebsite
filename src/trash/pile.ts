/**
 * The pile at the bottom of the Trash: round bodies that fall, push each other and can be
 * thrown around. It stops computing as soon as everything lies still.
 */
interface Body {
  element: HTMLElement;
  x: number;
  y: number;
  /** Where it was one step before: its speed is the difference */
  px: number;
  py: number;
  radius: number;
  angle: number;
  /** Paper rolls, the rest only leans */
  rolls: boolean;
  held: boolean;
  /** Falls through the floor */
  gone: boolean;
}

const GRAVITY = 0.42;
const AIR = 0.992;
const PASSES = 6;
const STILL = 0.06; // pixels per step
const CLICK = 5; // pixels before a press becomes a drag
const STEP = 1000 / 60;

export function createPile(stage: HTMLElement, calm: boolean) {
  let width = stage.clientWidth;
  let height = stage.clientHeight;
  let frame = 0;
  let last = 0;
  let quiet = 0;

  const elements = [...stage.querySelectorAll<HTMLElement>('[data-body]')];
  const bodies = elements.map((element): Body => {
    const rolls = element.dataset.body === 'paper';
    return {
      element,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      radius: 0,
      angle: rolls ? Math.random() * 360 : (Math.random() - 0.5) * 44,
      rolls,
      held: false,
      gone: false,
    };
  });

  /** Things look right when they touch, so a body is a little smaller than its picture. */
  const measure = () => bodies.forEach((body) => (body.radius = body.element.offsetWidth * 0.43));

  /** Above the stage, in a random order, ready to fall. What is hidden stays out. */
  function pour() {
    measure();
    const order = bodies.filter(({ element }) => !element.hidden).map((body) => ({ body, key: Math.random() })).sort((a, b) => a.key - b.key);
    const columns = Math.max(1, Math.floor(width / (bodies[0].radius * 2.3)));
    order.forEach(({ body }, index) => {
      const step = width / columns;
      body.x = body.px = step * ((index % columns) + 0.5) + (Math.random() - 0.5) * 20;
      body.y = body.py = -body.radius - Math.floor(index / columns) * body.radius * 2.4 - Math.random() * 30;
      body.gone = body.held = false;
    });
    wake();
  }

  function step() {
    let fastest = 0;
    for (const body of bodies) {
      if (body.held || body.element.hidden) continue;
      const vx = (body.x - body.px) * AIR;
      const vy = (body.y - body.py) * AIR;
      body.px = body.x;
      body.py = body.y;
      body.x += vx;
      body.y += vy + GRAVITY;
    }
    for (let pass = 0; pass < PASSES; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (a.gone || a.element.hidden) continue;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (b.gone || b.element.hidden) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const reach = a.radius + b.radius;
          const square = dx * dx + dy * dy;
          if (square >= reach * reach) continue;
          const distance = Math.sqrt(square) || 0.01;
          const push = (reach - distance) / distance / (a.held || b.held ? 1 : 2);
          if (!a.held) {
            a.x -= dx * push;
            a.y -= dy * push;
          }
          if (!b.held) {
            b.x += dx * push;
            b.y += dy * push;
          }
        }
      }
      for (const body of bodies) {
        if (body.gone) continue;
        body.x = Math.max(body.radius, Math.min(body.x, width - body.radius));
        if (body.y > height - body.radius) {
          body.y = height - body.radius;
          // The floor brakes.
          body.px += (body.x - body.px) * 0.12;
        }
      }
    }
    for (const body of bodies) {
      if (body.element.hidden || body.held) continue;
      // A push out of a neighbour is not a speed to keep: without this, the pile would boil.
      const vx = Math.max(-28, Math.min((body.x - body.px) * 0.985, 28));
      const vy = Math.max(-28, Math.min((body.y - body.py) * 0.985, 28));
      body.px = body.x - vx;
      body.py = body.y - vy;
      if (body.rolls) body.angle += (vx / body.radius) * 57;
      if (body.gone && body.y > height + body.radius * 2) body.element.hidden = true;
      fastest = Math.max(fastest, Math.abs(vx), Math.abs(vy));
    }
    return fastest;
  }

  const draw = () => {
    for (const { element, x, y, angle, held } of bodies) {
      const half = element.offsetWidth / 2;
      element.style.transform = `translate(${x - half}px, ${y - half}px) rotate(${held ? 0 : angle}deg)`;
    }
  };

  function loop(now: number) {
    // The same speed on every screen, and no jump after a pause.
    let due = Math.min(now - last, 5 * STEP);
    let fastest = Infinity;
    while (due >= STEP * 0.9) {
      fastest = step();
      due -= STEP;
      last = now - Math.max(0, due);
    }
    draw();
    if (fastest !== Infinity) quiet = fastest < STILL + GRAVITY ? quiet + 1 : 0;
    const held = bodies.some((body) => body.held);
    frame = quiet > 40 && !held ? 0 : requestAnimationFrame(loop);
  }

  function wake() {
    quiet = 0;
    if (calm) {
      for (let i = 0; i < 700; i++) step();
      draw();
      return;
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  for (const body of bodies) {
    const { element } = body;
    let dragged = false;
    element.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      dragged = false;
      const start = { x: event.clientX, y: event.clientY };
      const grab = { x: body.x - event.clientX, y: body.y - event.clientY };
      const move = (next: PointerEvent) => {
        if (next.pointerId !== event.pointerId) return;
        if (!dragged) {
          if (Math.hypot(next.clientX - start.x, next.clientY - start.y) < CLICK) return;
          dragged = body.held = true;
          // Not before: a captured press would send its click to this element, not to the button in it.
          element.setPointerCapture(event.pointerId);
          element.classList.add('held');
        }
        body.px = body.x;
        body.py = body.y;
        body.x = Math.max(body.radius, Math.min(next.clientX + grab.x, width - body.radius));
        body.y = Math.max(body.radius, Math.min(next.clientY + grab.y, height - body.radius));
        moved = performance.now();
        if (calm) draw();
        else wake();
      };
      let moved = 0;
      const drop = (end: PointerEvent) => {
        if (end.pointerId !== event.pointerId) return;
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', drop);
        removeEventListener('pointercancel', drop);
        element.classList.remove('held');
        if (!body.held) return;
        body.held = false;
        // Held still before letting go: it drops, it is not thrown.
        if (calm || performance.now() - moved > 80) {
          body.px = body.x;
          body.py = body.y;
        }
        wake();
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', drop);
      addEventListener('pointercancel', drop);
    });
    // The end of a drag is not a click.
    element.addEventListener(
      'click',
      (event) => {
        if (dragged && event.detail) event.stopImmediatePropagation();
        else if (body.rolls) {
          body.py = body.y + 9;
          body.px = body.x + (Math.random() - 0.5) * 12;
          wake();
        }
      },
      true,
    );
  }

  new ResizeObserver(() => {
    if (!stage.clientWidth || (stage.clientWidth === width && stage.clientHeight === height)) return;
    const fresh = !width;
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (fresh) return pour();
    measure();
    wake();
  }).observe(stage);

  if (width) pour();

  return {
    pour,
    /** Opens the floor under everything but what cannot be deleted. Resolves once it is all gone. */
    empty(keep: (element: HTMLElement) => boolean) {
      const leaving = bodies.filter(({ element }) => !keep(element));
      leaving.forEach((body) => (body.gone = true));
      if (calm) leaving.forEach(({ element }) => (element.hidden = true));
      wake();
      return new Promise<void>((resolve) => setTimeout(resolve, calm ? 0 : 1500));
    },
  };
}
