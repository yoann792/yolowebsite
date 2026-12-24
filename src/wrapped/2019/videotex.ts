/** The page of a videotex terminal: 40 columns, 24 rows, 8 colors, and blocks cut in 2 by 3 for the drawings. */
export const COLUMNS = 40;
export const ROWS = 24;
/** Dots of the drawings */
export const WIDTH = COLUMNS * 2;
export const HEIGHT = ROWS * 3;

export const BLACK = 0;
export const RED = 1;
export const GREEN = 2;
export const YELLOW = 3;
export const BLUE = 4;
export const PINK = 5;
export const CYAN = 6;
export const WHITE = 7;
const PALETTE = ['#07080d', '#ff3b30', '#25e05b', '#ffe92e', '#2b46ff', '#ff4fd8', '#2fe6ff', '#fbfbff'];

interface Style {
  ink?: number;
  paper?: number;
  /** Letters of double height, double width, or both */
  tall?: boolean;
  wide?: boolean;
}

/**
 * One cell in a number: what it shows (a character, or 6 dots), its two colors, and its part of a double letter.
 * Bits: 0-7 character or dots, 8 drawing, 9-11 ink, 12-14 paper, 15 tall, 16 lower half, 17 wide, 18 right half.
 */
const pack = (content: number, drawing: number, ink: number, paper: number, extra = 0) => content | (drawing << 8) | (ink << 9) | (paper << 12) | extra;
const BLANK = pack(32, 0, WHITE, BLACK);

export class Page {
  readonly cells = new Int32Array(COLUMNS * ROWS);

  clear(paper = BLACK) {
    this.cells.fill(pack(32, 0, WHITE, paper));
  }

  fill(x: number, y: number, width: number, height: number, paper: number) {
    for (let j = Math.max(0, y); j < Math.min(ROWS, y + height); j++) {
      for (let i = Math.max(0, x); i < Math.min(COLUMNS, x + width); i++) this.cells[j * COLUMNS + i] = pack(32, 0, WHITE, paper);
    }
  }

  private put(x: number, y: number, code: number, ink: number, paper: number | undefined, extra: number) {
    if (x < 0 || x >= COLUMNS || y < 0 || y >= ROWS) return;
    const at = y * COLUMNS + x;
    this.cells[at] = pack(code, 0, ink, paper ?? (this.cells[at] >> 12) & 7, extra);
  }

  text(text: string, x: number, y: number, { ink = WHITE, paper, tall = false, wide = false }: Style = {}) {
    const step = wide ? 2 : 1;
    [...text].forEach((letter, k) => {
      const code = letter.charCodeAt(0);
      for (let j = 0; j < (tall ? 2 : 1); j++) {
        for (let i = 0; i < step; i++) {
          this.put(x + k * step + i, y + j, code, ink, paper, (tall ? 1 << 15 : 0) | (j << 16) | (wide ? 1 << 17 : 0) | (i << 18));
        }
      }
    });
  }

  center(text: string, y: number, style: Style = {}) {
    this.text(text, Math.round((COLUMNS - text.length * (style.wide ? 2 : 1)) / 2), y, style);
  }

  /** Text on several lines. Returns the row after it. */
  lines(text: string, x: number, y: number, width: number, style: Style = {}) {
    let line = '';
    for (const word of text.split(' ')) {
      if (line && line.length + word.length + 1 > width) {
        this.text(line, x, y++, style);
        line = word;
      } else line += (line ? ' ' : '') + word;
    }
    this.text(line, x, y, style);
    return y + 1;
  }

  /** One dot. A cell has a single ink: the last one drawn wins, as on the real screen. */
  dot(x: number, y: number, ink: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return;
    const at = Math.floor(y / 3) * COLUMNS + (x >> 1);
    const cell = this.cells[at];
    const bit = 1 << ((y % 3) * 2 + (x & 1));
    const paper = (cell >> 12) & 7;
    const dots = cell & 256 ? cell & 63 : 0;
    this.cells[at] = ink === paper ? pack(dots & ~bit, 1, (cell >> 9) & 7, paper) : pack(dots | bit, 1, ink, paper);
  }

  block(x: number, y: number, width: number, height: number, ink: number) {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.dot(x + i, y + j, ink);
  }

  disc(x: number, y: number, radius: number, ink: number, squash = 0.83) {
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) if (i * i + (j * j) / (squash * squash) <= radius * radius) this.dot(x + i, y + j, ink);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, ink: number) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) this.dot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, ink);
  }

  /** A drawing: one digit per dot, for its color. Anything else is see-through. */
  sprite(rows: string[], x: number, y: number, flip = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = row.charCodeAt(flip ? row.length - 1 - i : i) - 48;
        if (color >= 0 && color < 8) this.dot(x + i, y + j, color);
      }
    });
  }
}

/** The tube. The line is slow, so a new page is painted cell after cell, from the top. */
export class Tube {
  private readonly shown = new Int32Array(COLUMNS * ROWS).fill(-1);
  private readonly pen: CanvasRenderingContext2D;
  private place = 0;
  /** Where the last cell was received */
  head = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d', { alpha: false })!;
  }

  size(width: number, height: number) {
    if (this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.repaint();
  }

  repaint() {
    this.shown.forEach((cell, at) => this.draw(at, cell < 0 ? BLANK : cell));
  }

  /** Receives at most `budget` cells that changed. */
  receive(page: Page, budget: number) {
    let left = budget;
    for (let i = 0; i < this.shown.length && left > 0; i++) {
      const at = this.place;
      this.place = (this.place + 1) % this.shown.length;
      if (this.shown[at] === page.cells[at]) continue;
      this.shown[at] = page.cells[at];
      this.draw(at, page.cells[at]);
      this.head = at;
      left--;
    }
    return budget - left;
  }

  private draw(at: number, cell: number) {
    const { pen } = this;
    const [w, h] = [this.canvas.width / COLUMNS, this.canvas.height / ROWS];
    const [column, row] = [at % COLUMNS, Math.floor(at / COLUMNS)];
    const [left, top] = [Math.round(column * w), Math.round(row * h)];
    const [right, bottom] = [Math.round((column + 1) * w), Math.round((row + 1) * h)];
    pen.fillStyle = PALETTE[(cell >> 12) & 7];
    pen.fillRect(left, top, right - left, bottom - top);
    pen.fillStyle = PALETTE[(cell >> 9) & 7];
    const content = cell & 255;
    if (cell & 256) {
      for (let k = 0; k < 6; k++) {
        if (!(content & (1 << k))) continue;
        const [x0, y0] = [Math.round(left + ((k & 1) * (right - left)) / 2), Math.round(top + ((k >> 1) * (bottom - top)) / 3)];
        const [x1, y1] = [Math.round(left + (((k & 1) + 1) * (right - left)) / 2), Math.round(top + (((k >> 1) + 1) * (bottom - top)) / 3)];
        pen.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
    } else if (content !== 32) {
      const [tall, lower, wide, second] = [15, 16, 17, 18].map((bit) => (cell >> bit) & 1);
      pen.save();
      pen.beginPath();
      pen.rect(left, top, right - left, bottom - top);
      pen.clip();
      pen.translate(left - second * w, top - lower * h);
      pen.scale(((w * 2) / h) * 1.03 * (1 + wide), 1 + tall);
      pen.font = `${h * 0.94}px DotGothic16, monospace`;
      pen.textBaseline = 'alphabetic';
      pen.fillText(String.fromCharCode(content), 0, h * 0.85);
      pen.restore();
    }
    // The lines of the tube
    pen.fillStyle = 'rgb(0 0 0 / 0.16)';
    const line = (bottom - top) / 10;
    if (line >= 1.5) for (let i = 0; i < 10; i++) pen.fillRect(left, top + Math.round((i + 0.68) * line), right - left, Math.max(1, Math.round(line * 0.3)));
  }
}
