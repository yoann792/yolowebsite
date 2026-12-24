/**
 * A split-flap board as large as the frame. Every flap has its own face, a letter, a
 * flat color or a piece of picture, and gets to the next one by turning.
 */
export interface Sheet {
  /** Two sheets with the same name hold the same picture. */
  name: string;
  canvas: OffscreenCanvas;
}
export interface Face {
  key: string;
  letter?: string;
  ink?: string;
  paper: string;
  /** A piece of a picture, cut at this flap */
  sheet?: Sheet;
  column?: number;
  row?: number;
}

export const BLACK = '#17181b';
export const WHITE = '#f4f1e6';
export const YELLOW = '#ffc917';
const TURN = 0.075;
const REEL = 'ABCDEFGHIKLMNOPRSTUVWY0123456789';

interface Flap {
  shown: Face;
  next: Face;
  goal: Face;
  /** Turns left before the goal, and how far this one is */
  turns: number;
  progress: number;
  wait: number;
}

const blank: Face = { key: BLACK, paper: BLACK };

export class Board {
  columns = 0;
  rows = 0;
  /** Size of a flap, in pixels of the canvas */
  cell = { width: 0, height: 0 };
  /** How many flaps fell since the last frame */
  clicks = 0;
  private flaps: Flap[] = [];
  private wanted: Face[] = [];
  private faces = new Map<string, OffscreenCanvas>();
  private pen: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.pen = canvas.getContext('2d', { alpha: false })!;
  }

  /** Cuts the frame into flaps. True when their number or their size changed. */
  fit(width: number, height: number) {
    const ratio = Math.min(2, devicePixelRatio);
    const columns = width < height ? 15 : Math.max(24, Math.round(width / ((height / 16) * 0.7)));
    const flap = Math.round((width * ratio) / columns);
    const rows = Math.ceil((height * ratio) / (flap / 0.7));
    const tall = Math.ceil((height * ratio) / rows);
    if (columns === this.columns && rows === this.rows && flap === this.cell.width && tall === this.cell.height) return false;
    this.columns = columns;
    this.rows = rows;
    this.cell = { width: flap, height: tall };
    this.canvas.width = columns * flap;
    this.canvas.height = rows * tall;
    this.canvas.style.width = `${(columns * flap) / ratio}px`;
    this.canvas.style.height = `${(rows * tall) / ratio}px`;
    this.forget();
    this.flaps = Array.from({ length: columns * rows }, () => ({ shown: blank, next: blank, goal: blank, turns: 0, progress: 0, wait: 0 }));
    this.wanted = this.flaps.map(() => blank);
    for (let i = 0; i < this.flaps.length; i++) this.paint(i);
    return true;
  }

  /** After the font arrives, the letters have to be printed again. */
  forget() {
    this.faces.clear();
  }

  repaint() {
    for (let i = 0; i < this.flaps.length; i++) this.paint(i);
  }

  clear(paper = BLACK) {
    this.wanted.fill(paper === BLACK ? blank : { key: paper, paper });
  }

  put(column: number, row: number, letter: string, ink = WHITE, paper = BLACK) {
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) return;
    this.wanted[row * this.columns + column] = letter === ' ' ? { key: paper, paper } : { key: letter + ink + paper, letter, ink, paper };
  }

  color(column: number, row: number, paper: string) {
    this.put(column, row, ' ', WHITE, paper);
  }

  write(text: string, column: number, row: number, ink = WHITE, paper = BLACK) {
    [...text].forEach((letter, i) => this.put(column + i, row, letter, ink, paper));
  }

  center(text: string, row: number, ink = WHITE, paper = BLACK) {
    this.write(text, Math.floor((this.columns - text.length) / 2), row, ink, paper);
  }

  /** Shows a picture on the flaps, from the top left corner. */
  picture(sheet: Sheet, rows: number) {
    for (let row = 0; row < Math.min(rows, this.rows); row++) {
      for (let column = 0; column < this.columns; column++) {
        this.wanted[row * this.columns + column] = { key: `${sheet.name}/${column}/${row}`, paper: BLACK, sheet, column, row };
      }
    }
  }

  /** Makes a flap turn once for nothing. */
  tickle(column: number, row: number) {
    const flap = this.flaps[row * this.columns + column];
    if (!flap || flap.turns) return;
    flap.turns = 1;
    flap.next = flap.goal;
    flap.progress = 0;
    flap.wait = 0;
  }

  /** Sends the flaps to what was put on the board. The wave says how late each of them starts. */
  turn(delta: number, wave: (column: number, row: number) => number, calm: boolean) {
    this.clicks = 0;
    for (let i = 0; i < this.flaps.length; i++) {
      const flap = this.flaps[i];
      const wanted = this.wanted[i];
      if (wanted.key !== flap.goal.key) {
        flap.goal = wanted;
        if (calm) {
          flap.shown = flap.next = wanted;
          flap.turns = 0;
          this.paint(i);
          continue;
        }
        if (!flap.turns) {
          flap.wait = wave(i % this.columns, Math.floor(i / this.columns));
          flap.progress = 0;
          // From far, a few letters go by first. For a counter, one turn is enough.
          flap.turns = flap.wait > 0 ? 2 + ((i * 7) % 3) : 1;
          flap.next = this.passing(flap);
        } else if (flap.turns === 1) flap.turns = 2;
      }
      if (!flap.turns) continue;
      if (flap.wait > 0) {
        flap.wait -= delta;
        continue;
      }
      flap.progress += delta / TURN;
      while (flap.progress >= 1 && flap.turns) {
        flap.progress -= 1;
        flap.turns -= 1;
        flap.shown = flap.next;
        flap.next = this.passing(flap);
        this.clicks += 1;
      }
      if (!flap.turns) flap.progress = 0;
      this.paint(i);
    }
  }

  private passing(flap: Flap): Face {
    if (flap.turns <= 1) return flap.goal;
    const { ink = WHITE, paper } = flap.goal;
    const letter = REEL[Math.floor(Math.random() * REEL.length)];
    return { key: letter + ink + paper, letter, ink, paper };
  }

  private print(face: Face) {
    let canvas = this.faces.get(face.key);
    if (canvas) return canvas;
    const { width, height } = this.cell;
    canvas = new OffscreenCanvas(width, height);
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = face.paper;
    pen.fillRect(0, 0, width, height);
    if (face.letter) {
      pen.fillStyle = face.ink!;
      pen.font = `600 ${Math.round(height * 0.86)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      pen.textAlign = 'center';
      pen.textBaseline = 'alphabetic';
      pen.fillText(face.letter, width / 2, height * 0.8, width * 0.94);
    }
    this.faces.set(face.key, canvas);
    return canvas;
  }

  /** Draws the top or the bottom of a face, folded by `open`: 1 is flat. */
  private half(face: Face, x: number, y: number, bottom: boolean, open: number) {
    const { width, height } = this.cell;
    const middle = Math.round(height / 2);
    const from = bottom ? middle : 0;
    const size = bottom ? height - middle : middle;
    const tall = size * open;
    const top = bottom ? y + middle : y + middle - tall;
    if (face.sheet) this.pen.drawImage(face.sheet.canvas, face.column! * width, face.row! * height + from, width, size, x, top, width, tall);
    else this.pen.drawImage(this.print(face), 0, from, width, size, x, top, width, tall);
  }

  private paint(i: number) {
    const { pen, cell } = this;
    const flap = this.flaps[i];
    const x = (i % this.columns) * cell.width;
    const y = Math.floor(i / this.columns) * cell.height;
    const { progress } = flap;
    this.half(progress ? flap.next : flap.shown, x, y, false, 1);
    this.half(flap.shown, x, y, true, 1);
    if (progress) {
      const first = progress < 0.5;
      const open = Math.abs(1 - progress * 2);
      this.half(first ? flap.shown : flap.next, x, y, !first, open);
      pen.fillStyle = `rgb(0 0 0 / ${(0.55 * (1 - open)).toFixed(2)})`;
      const middle = y + cell.height / 2;
      pen.fillRect(x, first ? middle - (cell.height / 2) * open : middle, cell.width, (cell.height / 2) * open);
    }
    // The light from above, the slit in the middle and the gap around
    const line = Math.max(1, Math.round(cell.height / 34));
    pen.fillStyle = 'rgb(255 255 255 / 0.055)';
    pen.fillRect(x, y, cell.width, cell.height / 2);
    pen.fillStyle = 'rgb(0 0 0 / 0.75)';
    pen.fillRect(x, y + Math.round(cell.height / 2) - Math.ceil(line / 2), cell.width, line);
    pen.fillStyle = '#050506';
    pen.fillRect(x, y, line, cell.height);
    pen.fillRect(x + cell.width - line, y, line, cell.height);
    pen.fillRect(x, y, cell.width, line * 1.5);
    pen.fillRect(x, y + cell.height - line * 1.5, cell.width, line * 1.5);
  }
}
