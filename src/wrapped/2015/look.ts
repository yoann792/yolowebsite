import { clamp, mix, type Frame, type Look } from '../engine';
import { Board, type Sheet } from './board';
import { createClatter } from './clatter';
import { flown, LEGS, PROGRAMS, ramp } from './programs';
import { WORLD } from './world';

/** Longitude and latitude of the airports */
const PLACES: Record<string, [number, number]> = {
  CDG: [2.5, 49], ORY: [2.4, 48.7], HEL: [24.9, 60.3], JFK: [-73.8, 40.6], LAS: [-115.2, 36.1],
  CPH: [12.7, 55.6], AMS: [4.8, 52.3], NRT: [140.4, 35.8], VCE: [12.4, 45.5],
};
const RAD = Math.PI / 180;

/** The shortest way around the globe between two airports */
function arc(from: string, to: string, share: number): [number, number] {
  const point = ([lon, lat]: [number, number]) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const a = point(PLACES[from]);
  const b = point(PLACES[to]);
  const angle = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
  const [x, y, z] = a.map((value, i) => (value * Math.sin((1 - share) * angle) + b[i] * Math.sin(share * angle)) / Math.sin(angle));
  return [Math.atan2(y, x) / RAD, Math.asin(z) / RAD];
}

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const find = <T extends Element = HTMLElement>(name: string) => root.querySelector<T & HTMLElement>(`[data-${name}]`)!;
  const wall = find('wall');
  const canvas = find<HTMLCanvasElement>('board');
  const over = find<HTMLCanvasElement>('over');
  const sky = over.getContext('2d')!;
  const board = new Board(canvas);
  const clatter = createClatter();
  const images = [...root.querySelectorAll<HTMLImageElement>('[data-photo]')];
  const scenes = [...root.querySelectorAll<HTMLElement>('[data-scene]')].map(({ dataset }) => dataset.scene!);

  let world: Sheet;
  let photos: Sheet[] = [];
  let photo = 0;
  let typed = '';
  let rows = 0;
  let version = 0;
  let scene = '';
  /** Seconds since the scene changed, and which way the wave goes */
  let since = 0;
  let turnedPhoto = -1;

  /** Zone of the map shown on the board, in units of its drawing */
  const view = { x: 0, y: 0, scale: 1 };

  function draw(width: number, height: number) {
    const sheet = (name: string, tall: number, paint: (pen: OffscreenCanvasRenderingContext2D, w: number, h: number) => void) => {
      const target = new OffscreenCanvas(board.columns * board.cell.width, tall * board.cell.height);
      paint(target.getContext('2d')!, target.width, target.height);
      return { name: `${name}${version}`, canvas: target };
    };
    version += 1;
    world = sheet('world', rows, (pen, w, h) => {
      pen.fillStyle = '#17181b';
      pen.fillRect(0, 0, w, h);
      // From Las Vegas to Tokyo. A tall frame shows more of the north and the south.
      const span = 660 - 105;
      view.scale = w / span;
      view.x = 105;
      view.y = 92 - (h / view.scale) * 0.5;
      pen.setTransform(view.scale, 0, 0, view.scale, -view.x * view.scale, -view.y * view.scale);
      pen.fillStyle = '#d8d2bd';
      pen.fill(new Path2D(WORLD));
      pen.setTransform(1, 0, 0, 1, 0, 0);
      // As dots, like the lamps of an old control room
      const step = Math.max(4, board.cell.width / 4);
      pen.globalCompositeOperation = 'destination-in';
      pen.beginPath();
      for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
        pen.moveTo(x, y);
        pen.arc(x, y, step * 0.4, 0, 7);
      }
      pen.fill();
      pen.globalCompositeOperation = 'destination-over';
      pen.fillStyle = '#17181b';
      pen.fillRect(0, 0, w, h);
    });
    photos = images
      .filter((image) => image.complete && image.naturalWidth)
      .map((image, i) =>
        sheet(`photo${i}`, board.rows, (pen, w, h) => {
          const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
          pen.drawImage(image, (w - image.naturalWidth * scale) / 2, (h - image.naturalHeight * scale) / 2, image.naturalWidth * scale, image.naturalHeight * scale);
        }),
      );
    const ratio = Math.min(2, devicePixelRatio);
    over.width = width * ratio;
    over.height = height * ratio;
  }

  let stale = true;
  void Promise.all([document.fonts.load('600 40px "Barlow Condensed"'), ...images.map((image) => image.decode().catch(() => {}))]).then(() => {
    board.forget();
    board.repaint();
    stale = true;
  });

  const at = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    return [Math.floor(((event.clientX - box.left) / box.width) * board.columns), Math.floor(((event.clientY - box.top) / box.height) * board.rows)];
  };
  let last = '';
  root.addEventListener('pointermove', (event) => {
    if (reduced || event.pointerType === 'touch') return;
    const [column, row] = at(event);
    if (`${column},${row}` === last) return;
    last = `${column},${row}`;
    board.tickle(column, row);
  });
  root.addEventListener('click', (event) => {
    if ((event.target as Element).closest('button, a, input')) return;
    if (scene === 'photos') photo += 1;
    const [column, row] = at(event);
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (!reduced) board.tickle(column + x, row + y);
  });

  const field = find<HTMLInputElement>('typed');
  const clean = (text: string) => text.toUpperCase().replace(/[^A-Z0-9 .'-]/g, '').slice(0, 17);
  field.addEventListener('input', () => (typed = clean(field.value)));
  field.closest('form')!.addEventListener('submit', (event) => event.preventDefault());

  const sound = find<HTMLButtonElement>('sound');
  sound.addEventListener('click', () => {
    const on = clatter.toggle();
    sound.setAttribute('aria-pressed', String(on));
    sound.textContent = on ? 'Sound off' : 'Sound on';
  });

  /** The routes flown so far, and the plane */
  function planes(position: number, width: number, show: number) {
    const ratio = over.width / width;
    sky.setTransform(1, 0, 0, 1, 0, 0);
    sky.clearRect(0, 0, over.width, over.height);
    if (show <= 0) return;
    const size = (board.cell.width / Math.min(2, devicePixelRatio)) * ratio;
    const place = ([lon, lat]: [number, number]) => [((lon + 180) * 2 - view.x) * view.scale * (over.width / canvas.width), ((90 - lat) * 2 - view.y) * view.scale * (over.width / canvas.width)];
    const { leg, share } = flown(position);
    sky.globalAlpha = show;
    sky.lineCap = 'round';
    for (let i = 0; i <= leg; i++) {
      const [from, to] = LEGS[i];
      const until = i < leg ? 1 : share;
      sky.beginPath();
      for (let k = 0; k <= 40; k++) sky.lineTo(...(place(arc(from, to, (k / 40) * until)) as [number, number]));
      sky.lineWidth = size * 0.17;
      sky.strokeStyle = '#17181b';
      sky.stroke();
      sky.lineWidth = size * 0.1;
      sky.strokeStyle = i === leg ? '#ffc917' : '#e8442e';
      sky.stroke();
    }
    for (const name of new Set(LEGS.slice(0, leg + 1).flatMap(([from]) => from))) {
      const [x, y] = place(PLACES[name]);
      sky.beginPath();
      sky.arc(x, y, size * 0.17, 0, 7);
      sky.fillStyle = '#ffc917';
      sky.fill();
    }
    const [from, to] = LEGS[leg];
    const [x, y] = place(arc(from, to, share));
    const [bx, by] = place(arc(from, to, Math.min(1, share + 0.02)));
    const [ax, ay] = place(arc(from, to, Math.max(0, share - 0.02)));
    sky.save();
    sky.translate(x, y);
    sky.rotate(Math.atan2(by - ay, bx - ax));
    sky.scale(size * 0.055, size * 0.055);
    const plane = new Path2D('M14 0C14-1.6 11-2 9-2L4-2-3-12-6-12-2.500-2-8-2-11-6-13-6-11.500 0-13 6-11 6-8 2-2.500 2-6 12-3 12 4 2 9 2C11 2 14 1.600 14 0Z');
    sky.lineWidth = 3;
    sky.lineJoin = 'round';
    sky.strokeStyle = '#17181b';
    sky.stroke(plane);
    sky.fillStyle = '#fff';
    sky.fill(plane);
    sky.restore();
    sky.globalAlpha = 1;
  }

  return {
    frame({ time, delta, width, height, speed, at: inside }: Frame) {
      const wide = width >= height;
      if (board.fit(width, height) || stale) {
        stale = false;
        // The sign hides the bottom of the board.
        rows = Math.floor(board.rows * (wide ? 0.7 : 0.62));
        draw(width, height);
      }
      const current = scenes.findLast((name) => inside(name) >= -0.45) ?? scenes[0];
      if (current !== scene) {
        scene = current;
        since = 0;
      }
      since += delta;

      board.clear();
      PROGRAMS[scene](board, { at: inside(scene), time: reduced ? 0 : time, rows, wide, world, photos, photo, typed });
      const forward = speed >= 0;
      const pictures = scene === 'photos' ? Math.max(0, Math.floor((inside('photos') - 0.1) / 0.55)) + photo : -1;
      const changed = pictures !== turnedPhoto;
      turnedPhoto = pictures;
      // A new scene crosses the board as a wave. What moves inside a scene answers at once.
      board.turn(
        delta,
        (column, row) => {
          if (changed && pictures >= 0) return 0.02 + Math.hypot(column - board.columns / 2, row - rows / 2) * 0.035;
          if (since > 0.7) return 0;
          return 0.02 + (forward ? column : board.columns - column) * (0.55 / board.columns) + row * 0.012 + Math.random() * 0.08;
        },
        reduced,
      );
      clatter.play(board.clicks);

      const travel = inside('flights');
      planes(travel, width, ramp(travel, 0.1, 0.35) * (1 - ramp(travel, 3, 3.3)));

      // The wall shakes when the rocket leaves.
      const launch = inside('rocket');
      const shake = reduced ? 0 : ramp(launch, 1.3, 1.45) * (1 - ramp(launch, 2.2, 2.9)) * 5;
      wall.style.transform = shake ? `translate(${Math.sin(time * 71) * shake}px, ${Math.cos(time * 57) * shake}px) scale(${mix(1, 1.02, shake / 5)})` : '';
    },
  };
}
