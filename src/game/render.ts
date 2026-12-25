import { BAYER } from '../wrapped/2018/lcd';
import { createArt, canvas, GLASS, type Picture } from './art';
import { BLOCK, ROW, type Game } from './engine';

/** The screen of the console, in its own pixels */
export const WIDTH = 160;
export const HEIGHT = 144;
/** Each pixel is drawn this big, so that the gaps between them show from up close. */
const ZOOM = 6;
/** Height of the ground on the screen */
const LAND = 114;
const BONDI = '#1f8fa8';
const INK = '#231242';

const grain = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];
const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Paints a picture pixel by pixel: the painter returns a color, or nothing. */
function paint(width: number, height: number, painter: (x: number, y: number) => string | undefined): Picture {
  const { picture, pen } = canvas(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = painter(x, y);
      if (!color) continue;
      pen.fillStyle = color;
      pen.fillRect(x, y, 1, 1);
    }
  }
  return picture;
}

const SKY = ['#3f5bea', '#4f86f7', '#6cb6ff', '#a5dcff', '#ffe6cf', '#ffc7b0'];
const sky = () =>
  paint(WIDTH, LAND, (x, y) => {
    const sun = Math.hypot(x - 122, y - 40);
    if (sun < 14) return '#fff8d8';
    if (sun < 26 && (26 - sun) / 16 > grain(x, y)) return '#ffeeb0';
    const step = (y / LAND) * (SKY.length - 0.6);
    const band = Math.floor(step);
    return SKY[Math.min(SKY.length - 1, band + (step - band > grain(x, y) ? 1 : 0))];
  });

/** Every layer of the background repeats itself after this many pixels. */
const SPAN = 320;

const clouds = () => {
  const puffs: [number, number, number][] = [
    [30, 34, 8], [41, 30, 11], [54, 34, 8], [64, 37, 5],
    [150, 22, 5], [158, 19, 7], [168, 22, 5],
    [236, 40, 7], [247, 35, 11], [261, 37, 9], [272, 41, 5],
  ];
  const inside = (x: number, y: number, grow = 0) => puffs.some(([px, py, radius]) => y <= py + 5 + grow && Math.hypot(x - px, y - py) < radius + grow);
  return paint(SPAN, 60, (x, y) => {
    if (!inside(x, y)) return undefined;
    // Lit from the top, on the side of the sun
    if (!inside(x, y + 4) || !inside(x - 3, y + 2)) return '#b9d4ff';
    return '#ffffff';
  });
};

/** The Alps */
const mountains = () => {
  const peaks: [number, number, number][] = [[24, 34, 0.95], [78, 16, 1.05], [128, 38, 0.8], [178, 26, 0.95], [232, 12, 1.1], [290, 32, 0.9]];
  return paint(SPAN, 80, (x, y) => {
    let best: [number, number, number, number] | undefined;
    for (const [px, py, slope] of peaks) {
      for (const shift of [-SPAN, 0, SPAN]) {
        const across = x - px - shift;
        const depth = y - py - Math.abs(across) * slope - Math.sin(across * 0.9) * 0.9;
        if (depth >= 0 && (!best || py > best[3])) best = [depth, across, y - py, py];
      }
    }
    if (!best) return undefined;
    const [, across, below] = best;
    const lit = across + Math.sin(below * 0.55) * 2.4 > 0;
    const snow = below < 14 + Math.sin(across * 1.25) * 3.5;
    // The foot of the mountains fades into the haze.
    if ((y - 42) / 46 > grain(x, y)) return '#a9b8f2';
    if (snow) return lit ? '#ffffff' : '#c3cffc';
    return lit ? '#8f97ea' : '#6a6cd0';
  });
};

/** Rooftops, and a tower one can see from everywhere */
const city = () =>
  paint(SPAN, 60, (x, y) => {
    const haze = '#7f8fe6';
    for (const center of [70]) {
      const across = Math.abs(x - center);
      const down = y - 4;
      if (down >= 0) {
        const half = down < 6 ? 0.6 : 1 + (down / 56) ** 2.4 * 17;
        const arch = down > 42 && Math.hypot(across, (down - 56) * 0.75) < 9;
        if (across < half && !arch && !(down > 12 && down < 40 && across < half - 2 && (x + y) % 3 === 0)) return haze;
        if ([20, 38].some((level) => Math.abs(down - level) < 1.5) && across < half + 2) return haze;
      }
    }
    const slot = Math.floor(x / 20);
    const tall = 14 + ((slot * 37) % 15);
    if (x > 100 && x % 20 < 18 && y > 60 - tall) {
      const window = x % 5 === 2 && y % 6 < 3 && y > 64 - tall;
      return window ? '#ffe9a8' : haze;
    }
    return undefined;
  });

const hills = () => {
  const mounds: [number, number, number][] = [[30, 40, 44], [104, 26, 34], [168, 46, 52], [244, 32, 40], [300, 22, 30]];
  return paint(SPAN, 56, (x, y) => {
    let shown: string | undefined;
    for (const [px, height, half] of mounds) {
      for (const shift of [-SPAN, 0, SPAN]) {
        const across = (x - px - shift) / half;
        if (Math.abs(across) >= 1) continue;
        const depth = y - (56 - height * Math.sqrt(1 - across ** 2));
        if (depth < 0) continue;
        if (depth < 1.3) shown = '#1f7a62';
        else {
          const shade = across * -0.7 + depth / 70;
          shown = shade > grain(x, y) * 0.9 + 0.1 ? '#2f9e6b' : '#4cc47a';
          if (depth < 4 && across > -0.3) shown = '#8fe58c';
          if ((x * 3 + y * 5) % 34 < 2 && y % 9 < 3 && depth > 6) shown = '#8fe58c';
        }
      }
    }
    return shown;
  });
};

/** Bushes and flowers along the road */
const garden = () => {
  const bushes: [number, number][] = [[14, 9], [27, 12], [40, 8], [128, 8], [139, 11], [214, 10], [227, 13], [242, 10], [254, 6]];
  const flowers: [number, string][] = [[70, '#ff3f91'], [82, '#ffd02e'], [168, '#ffffff'], [180, '#ff3f91'], [190, '#ffd02e'], [284, '#ffffff'], [296, '#ff3f91']];
  return paint(SPAN, 26, (x, y) => {
    for (const [fx, color] of flowers) {
      const [dx, dy] = [x - fx, y - 17];
      if (Math.abs(dx) + Math.abs(dy) === 0) return '#ff9a3d';
      if (Math.abs(dx) + Math.abs(dy) <= 2 && (dx === 0 || dy === 0 || Math.abs(dx) === 1)) return color;
      if (dx === 0 && dy > 2) return '#1f7a62';
      if (dy === 6 && dx > 0 && dx < 3) return '#1f7a62';
    }
    const inside = (px: number, py: number) => bushes.some(([bx, radius]) => Math.hypot(px - bx, py - 26) < radius);
    if (!inside(x, y)) return undefined;
    if (!inside(x, y - 1) || !inside(x - 1, y) || !inside(x + 1, y)) return INK;
    if (!inside(x + 2, y - 4)) return '#9af08a';
    return (y - 12) / 16 > grain(x, y) ? '#179066' : '#35bd6f';
  });
};

/** Grass over earth, in tiles of 32 pixels */
const soil = () =>
  paint(32, HEIGHT - LAND, (x, y) => {
    const fringe = 7 + [0, 1, 2, 3, 3, 2, 1, 0][x % 8] + ((x >> 3) % 2);
    if (y === 0) return INK;
    if (y === 1) return '#d6ff8a';
    if (y < fringe) return y < 3 + (x % 3 === 0 ? 1 : 0) ? '#8dea5a' : '#4fc957';
    if (y < fringe + 1) return '#1f7a62';
    if (y < fringe + 3) return '#a14a35';
    const stones: [number, number, number][] = [[6, 17, 3], [20, 15, 2], [27, 23, 4], [12, 26, 3]];
    for (const [sx, sy, radius] of stones) {
      const far = Math.hypot(x - sx, (y - sy) * 1.3);
      if (far < radius) return y < sy ? '#ffc58a' : '#e89a63';
      if (far < radius + 1) return '#a14a35';
    }
    return (y - 12) / 26 > grain(x, y) ? '#b85a3c' : '#d2764a';
  });

export function createRender(view: HTMLCanvasElement, action: string) {
  view.width = WIDTH * ZOOM;
  view.height = HEIGHT * ZOOM;
  const screen = view.getContext('2d', { alpha: false })!;
  screen.imageSmoothingEnabled = false;
  const { picture: small, pen } = canvas(WIDTH, HEIGHT);
  const art = createArt();
  const back = { sky: sky(), clouds: clouds(), mountains: mountains(), city: city(), hills: hills(), garden: garden(), soil: soil() };

  const cell = canvas(ZOOM, ZOOM);
  cell.pen.fillStyle = 'rgb(20 10 50 / 0.16)';
  cell.pen.fillRect(ZOOM - 1, 0, 1, ZOOM);
  cell.pen.fillRect(0, ZOOM - 1, ZOOM - 1, 1);
  const gaps = screen.createPattern(cell.picture, 'repeat')!;

  const letters = new Map<string, Picture>();
  void document.fonts.load('8px "Press Start 2P"').then(() => letters.clear());
  /** The browser smooths letters: only the full pixels are kept. */
  function letter(sign: string, color: string) {
    const key = sign + color;
    let picture = letters.get(key);
    if (!picture) {
      const draft = canvas(8, 8).picture.getContext('2d', { willReadFrequently: true })!;
      draft.font = '8px "Press Start 2P", monospace';
      draft.fillText(sign, 0, 8);
      const { data } = draft.getImageData(0, 0, 8, 8);
      picture = paint(8, 8, (x, y) => (data[(y * 8 + x) * 4 + 3] > 120 ? color : undefined));
      letters.set(key, picture);
    }
    return picture;
  }
  function text(words: string, x: number, y: number, color: string, { zoom = 1, center = false, outline = '' } = {}) {
    if (center) x -= (words.length * 8 * zoom - zoom) / 2;
    x = Math.round(x);
    y = Math.round(y);
    if (outline) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2], [1, 2], [-1, 2]]) text(words, x + dx, y + dy, outline, { zoom });
    }
    [...words].forEach((sign, i) => {
      if (sign !== ' ') pen.drawImage(letter(sign, color), x + i * 8 * zoom, y, 8 * zoom, 8 * zoom);
    });
  }

  const strip = (picture: Picture, y: number, offset: number) => {
    for (let x = -Math.round(wrap(offset, picture.width)); x < WIDTH; x += picture.width) pen.drawImage(picture, x, y);
  };

  function title(time: number) {
    const words = 'YOLO';
    const colors = ['#ff3f91', '#ffd02e', '#4ff08a', '#19e0f5'];
    text('SUPER', 80, 14 + Math.round(Math.sin(time * 2)), '#ffffff', { center: true, outline: INK });
    [...words].forEach((sign, i) => {
      const y = 28 + Math.round(Math.sin(time * 2 + 0.5 + i * 0.7) * 2);
      text(sign, 17 + i * 32, y + 3, INK, { zoom: 4, outline: INK });
      text(sign, 17 + i * 32, y, colors[i], { zoom: 4, outline: INK });
    });
    if ((time * 1.5) % 1 < 0.65) text('PRESS START', 80, 74, '#ffffff', { center: true, outline: INK });
  }

  /** `iris` goes from 0 to 1: the color of the desktop comes out of the computer and covers all. */
  return function draw(game: Game, time: number, iris = 0) {
    const { hero, phase } = game;
    const camera = Math.round(game.camera);
    const place = (x: number) => Math.round(x) - camera;
    pen.imageSmoothingEnabled = false;

    pen.drawImage(back.sky, 0, 0);
    strip(back.mountains, 30, camera * 0.12);
    strip(back.clouds, 4, camera * 0.2 + time * 3);
    strip(back.city, LAND - 60, camera * 0.3);
    strip(back.hills, LAND - 50, camera * 0.5);
    strip(back.garden, LAND - 25, camera);
    strip(back.soil, LAND, camera);

    for (const x of game.crates) pen.drawImage(art.crate, place(x), LAND - BLOCK + 1);
    for (const row of game.rows) {
      const kick = row.hit >= 0 && row.hit < 0.2 ? Math.round(Math.sin((row.hit / 0.2) * Math.PI) * 5) : 0;
      const y = LAND - ROW - BLOCK;
      if (game.mushroom && game.mushroom.age < 0.4 && row.hit >= 0) pen.drawImage(art.mushroom, place(game.mushroom.x), LAND - Math.round(game.mushroom.y) - 16);
      pen.drawImage(art.brick, place(row.x), y);
      pen.drawImage(art.brick, place(row.x + BLOCK * 2), y);
      const shine = [0, 0, 0, 1, 2, 1][Math.floor(time * 7) % 6];
      pen.drawImage(row.hit >= 0 ? art.empty : art.box[shine], place(row.x + BLOCK), y - kick);
      if (row.hit < 0) {
        // An arrow says where to jump.
        const bob = Math.round(Math.sin(time * 9) * 2);
        const x = place(row.x + BLOCK * 1.5);
        for (const [grow, color] of [[1, INK], [0, '#ffffff']] as const) {
          pen.fillStyle = color;
          for (let i = -grow; i < 5 + grow; i++) pen.fillRect(x - i - grow, y + 21 + i + bob, (i + grow) * 2 + 1, 1);
          pen.fillRect(x - 1 - grow, y + 25 + bob, 3 + grow * 2, 5 + grow);
        }
      }
    }
    for (const { x, y } of game.treasure) pen.drawImage(art.coin[Math.floor(time * 9 + x / 13) % 4], place(x), LAND - 9 - Math.round(y));
    for (const { x, flat } of game.snails) {
      if (flat > 0.5) continue;
      const picture = flat >= 0 ? art.flat : art.snail[Math.floor(time * 4) % 2];
      pen.drawImage(picture, place(x), LAND - picture.height + 1);
    }
    if (game.mushroom && game.mushroom.age >= 0.4) pen.drawImage(art.mushroom, place(game.mushroom.x), LAND - 15 - Math.round(game.mushroom.y));
    if (game.computer !== null) pen.drawImage(art.computer, place(game.computer), LAND - 43);

    // The hero
    if (phase !== 'won' && !(hero.hurt && hero.hurt < 0.75 && Math.floor(time * 16) % 2)) {
      const pose = !hero.grounded ? (hero.speed > -40 ? 'jump' : 'fall') : (['run0', 'run1', 'run2', 'run3'] as const)[Math.floor(hero.run * 11) % 4];
      const tall = hero.tall && !(phase === 'growing' && Math.floor(game.phaseTime * 14) % 2 === 0);
      const picture = (tall ? art.giant : art.hero)[phase === 'growing' ? 'run1' : pose];
      // The closer to the screen of the computer, the smaller
      const size = phase === 'leaping' ? 1 - 0.75 * Math.max(0, game.phaseTime / 0.6 - 0.35) / 0.65 : 1;
      const [width, height] = [Math.round(picture.width * size), Math.round(picture.height * size)];
      pen.drawImage(picture, place(hero.x) - (width >> 1) + (size === 1 ? 1 : 0), LAND + 1 - Math.round(hero.y) - height, width, height);
    }

    for (const { x, y, life, kind } of game.sparks) {
      pen.fillStyle = kind === 'dust' ? '#fff3d6' : Math.floor(life * 20) % 2 ? '#ffffff' : '#ffd02e';
      const size = life > 0.2 ? 2 : 1;
      pen.fillRect(place(x), LAND - Math.round(y) - 1, size, size);
      if (kind === 'star' && life > 0.3) pen.fillRect(place(x) - 1, LAND - Math.round(y), 4, 1);
    }

    if (phase === 'title') title(time);
    else {
      pen.drawImage(art.coin[0], 5, 5);
      text(`x${String(game.coins).padStart(2, '0')}`, 16, 6, '#ffffff', { outline: INK });
      if (phase === 'playing' && !game.jumps && game.phaseTime > 0.5) {
        text(action, 80, 34, '#ffffff', { center: true, outline: INK });
        text('TO JUMP', 80, 46, '#ffd02e', { center: true, outline: INK });
      } else if (phase === 'growing') text('YOLO!', 80, 32 - Math.round(Math.sin(Math.min(1, game.phaseTime * 4) * Math.PI) * 5), '#ffd02e', { zoom: 2, center: true, outline: INK });
    }

    if (iris > 0) {
      const x = place(game.computer!) + GLASS.x + GLASS.width / 2;
      const y = LAND - 43 + GLASS.y + GLASS.height / 2;
      const reach = iris * 215;
      pen.fillStyle = BONDI;
      for (let row = 0; row < HEIGHT; row++) {
        for (let column = 0; column < WIDTH; column++) {
          if (reach - Math.hypot(column - x, row - y) > grain(column, row) * 30) pen.fillRect(column, row, 1, 1);
        }
      }
    }

    screen.drawImage(small, 0, 0, view.width, view.height);
    if (iris < 1) {
      screen.fillStyle = gaps;
      screen.fillRect(0, 0, view.width, view.height);
    }
  };
}

