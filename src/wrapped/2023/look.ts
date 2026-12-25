import { clamp, mix, smooth, type Frame, type Look } from '../engine';
import { Pen, type Spot } from './pen';
import { createPress } from './press';
import { hero, pagesOfTheYear, type Cell } from './story';

/** Where the camera goes for the next page: right, down, up... in frames */
const WAY: Spot[] = [[1, 0], [0, 1], [1, 0], [0, 1], [1, 0.0], [0, -1], [1, 0], [0, 1], [1, 0], [0, -1], [1, 0], [0, 1], [1, 0], [0, 1], [1, 0], [0, -1]];
const places = WAY.reduce<Spot[]>((all, [x, y]) => [...all, [all[all.length - 1][0] + x, all[all.length - 1][1] + y]], [[0, 0]]);

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const page = root.querySelector<HTMLCanvasElement>('[data-page]')!;
  const press = createPress(page);
  const sheets = [0, 1].map(() => document.createElement('canvas'));
  const pen = new Pen(sheets[0].getContext('2d')!, sheets[1].getContext('2d')!);
  const plain = press ? undefined : page.getContext('2d')!;
  const peel = root.querySelector<HTMLButtonElement>('[data-peel]')!;

  // The mouse is a magnifying glass that sees the pencil under the ink.
  const glass = { x: 0, y: 0, tx: 0, ty: 0, seen: 0, moved: -9 };
  let clock = 0;
  let drawn = '';
  root.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const { left, top } = root.getBoundingClientRect();
    glass.tx = event.clientX - left;
    glass.ty = event.clientY - top;
    if (glass.seen < 0.05) [glass.x, glass.y] = [glass.tx, glass.ty];
    glass.moved = clock;
  });
  root.addEventListener('pointerleave', () => (glass.moved = -9));
  let bare = 0;
  peel.addEventListener('click', () => {
    const on = peel.ariaPressed !== 'true';
    peel.ariaPressed = String(on);
    peel.textContent = on ? 'Back to ink' : 'See the pencil';
  });

  let here = 0;
  let printed = 0;
  root.addEventListener('click', (event) => {
    if ((event.target as Element).closest('button, a')) return;
    const { sounds } = pagesOfTheYear[here];
    const { left, top } = root.getBoundingClientRect();
    const sound = document.createElement('span');
    sound.className = 'sound';
    sound.textContent = sounds[printed++ % sounds.length];
    sound.style.left = `${event.clientX - left}px`;
    sound.style.top = `${event.clientY - top}px`;
    sound.style.setProperty('--tilt', `${((printed * 37) % 30) - 15}deg`);
    peel.parentElement!.append(sound);
    setTimeout(() => sound.remove(), 900);
  });

  function panel(corners: Spot[], pop: number, w: number, h: number, draw: (cell: Pick<Cell, 'w' | 'h'>) => void) {
    if (pop <= 0) return;
    const xs = corners.map(([x]) => x * w);
    const ys = corners.map(([, y]) => y * h);
    const [left, right, top, low] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    if (right - left < 24 || low - top < 24) return;
    const [cx, cy] = [(left + right) / 2, (top + low) / 2];
    const gap = Math.min(w, h) * 0.011;
    const path = new Path2D();
    corners.forEach(([x, y], i) => {
      const spot: Spot = [x * w - cx, y * h - cy];
      const inside = spot.map((value) => value - Math.sign(value) * gap) as Spot;
      path[i ? 'lineTo' : 'moveTo'](...inside);
    });
    path.closePath();
    const unit = Math.min(right - left, low - top) / 100;
    // Panels land on the page a little too big, then settle.
    const size = pop < 1 ? mix(1.5, 1, 1 - (1 - pop) ** 3) : 1;
    pen.at(cx, cy, size, (1 - pop) * 0.12, () => {
      pen.both((sheet) => {
        sheet.save();
        sheet.globalAlpha = clamp(pop * 3);
        sheet.clip(path);
      });
      pen.at(0, 0, unit, 0, () => draw({ w: (right - left) / unit / 2, h: (low - top) / unit / 2 }));
      pen.both((sheet) => sheet.restore());
      pen.ink.lineWidth = Math.max(2.4, Math.min(w, h) * 0.0055);
      pen.ink.globalAlpha = clamp(pop * 3);
      pen.ink.stroke(path);
      pen.ink.globalAlpha = 1;
    });
  }

  return {
    frame({ time, delta, width, height, speed, at }: Frame) {
      clock += delta;
      const density = Math.min(devicePixelRatio, 1500 / Math.max(width, height), 2);
      const [w, h] = [Math.round(width * density), Math.round(height * density)];
      if (page.width !== w || page.height !== h) for (const canvas of [page, ...sheets]) [canvas.width, canvas.height] = [w, h];
      const phone = height > width;
      const now = Math.floor((reduced ? 1 : time) * 12) / 12;
      pen.take = Math.floor(now * 6) % 7;

      const next = pagesOfTheYear.findIndex(({ scene }) => at(scene) < 0);
      const index = next < 0 ? pagesOfTheYear.length - 1 : Math.max(0, next - 1);
      const travel = next < 0 ? 0 : smooth(clamp((at(pagesOfTheYear[next].scene) + 0.55) / 0.55));
      here = travel > 0.5 ? next : index;
      peel.hidden = here === 0;
      const from = places[index];
      const to = places[Math.min(index + 1, places.length - 1)];
      const eye: Spot = [mix(from[0], to[0], travel), mix(from[1], to[1], travel)];
      const back = 1 - Math.sin(travel * Math.PI) * 0.2;

      // Between two pictures, a page that does not move is only printed again.
      const picture = [now, w, h, ...pagesOfTheYear.slice(index, index + 2).map(({ scene }) => at(scene).toFixed(3))].join();
      if (picture !== drawn) draw();
      drawn = picture;

      function draw() {
        pen.start();
        pen.both((sheet) => {
          sheet.translate(w / 2, h / 2);
          sheet.rotate(Math.sin(travel * Math.PI) * (index % 2 ? 0.05 : -0.05));
          sheet.scale(back, back);
          sheet.translate(-w / 2, -h / 2);
        });
        pagesOfTheYear.forEach((story, i) => {
          const [dx, dy] = [places[i][0] - eye[0], places[i][1] - eye[1]];
          if (Math.abs(dx) > 1.15 || Math.abs(dy) > 1.15 || Math.abs(i - index) > 2) return;
          const inside = at(story.scene);
          const base = { pen, time: now, at: inside };
          const margin = 0.018;
          pen.at((dx * 1.02 + margin) * w, (dy * 1.02 + (margin * w) / h) * h, 1, 0, () => {
            const [pw, ph] = [w * (1 - margin * 2), h - margin * 2 * w];
            const { first, second, when = 9 } = story;
            if (story.scene === 'cover') return panel([[0, 0], [1, 0], [1, 1], [0, 1]], 1, pw, ph, (cell) => first!({ ...base, ...cell }));
            const cut = second ? smooth(clamp((inside - when + 0.3) / 0.35)) : 0;
            const lean = i % 2 ? 1 : -1;
            if (phone) {
              const line = 0.4;
              const split = mix(1, 0.7, cut);
              panel([[0, 0], [1, 0], [1, line - 0.02 * lean], [0, line + 0.02 * lean]], 1, pw, ph, (cell) => hero({ ...base, ...cell }, story, true));
              panel([[0, line + 0.02 * lean], [1, line - 0.02 * lean], [1, split + 0.02 * lean * cut], [0, split - 0.02 * lean * cut]], clamp((inside + 0.5) / 0.4), pw, ph, (cell) => first?.({ ...base, ...cell }));
              if (cut > 0) panel([[0, split - 0.02 * lean * cut], [1, split + 0.02 * lean * cut], [1, 1], [0, 1]], cut, pw, ph, (cell) => second?.({ ...base, ...cell }));
            } else {
              const side = 0.44;
              const split = mix(1, i % 3 ? 0.53 : 0.49, cut);
              const tilt = 0.035 * lean;
              const middle: Spot = [side + tilt * (1 - split * 2), split - 0.03 * lean * cut];
              panel([[0, 0], [side + tilt, 0], [side - tilt, 1], [0, 1]], 1, pw, ph, (cell) => hero({ ...base, ...cell }, story, false));
              panel([[side + tilt, 0], [1, 0], [1, split + 0.03 * lean * cut], middle], clamp((inside + 0.5) / 0.4), pw, ph, (cell) => first?.({ ...base, ...cell }));
              if (cut > 0) panel([middle, [1, split + 0.03 * lean * cut], [1, 1], [side - tilt, 1]], cut, pw, ph, (cell) => second?.({ ...base, ...cell }));
            }
          });
        });
      }

      glass.x = mix(glass.tx, glass.x, Math.exp(-delta * 14));
      glass.y = mix(glass.ty, glass.y, Math.exp(-delta * 14));
      glass.seen = mix(clock - glass.moved < 2.5 ? 1 : 0, glass.seen, Math.exp(-delta * 9));
      const wanted = peel.ariaPressed === 'true' ? 1 : 0;
      bare = reduced ? wanted : bare + clamp(wanted - bare, -delta * 1.6, delta * 1.6);
      if (press) {
        const lens = glass.seen * Math.min(w, h) * 0.13;
        press(sheets[0], sheets[1], { cell: Math.max(3.2, 4.6 * density), slip: (0.9 + clamp(Math.abs(speed) * 1.6, 0, 7)) * density, lens: [glass.x * density, glass.y * density, lens < 4 ? 0 : lens], bare });
      } else if (plain) {
        plain.fillStyle = '#f9f3e6';
        plain.fillRect(0, 0, w, h);
        for (const sheet of sheets) plain.drawImage(sheet, 0, 0);
      }
    },
  };
}
