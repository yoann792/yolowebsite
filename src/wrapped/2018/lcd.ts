/** The screen of the console: 160 by 144 pixels, four colors at a time. */
export const W = 160;
export const H = 144;
/** Each pixel is drawn this big, so that the gaps between them show from up close. */
const ZOOM = 4;

/** From the lightest to the darkest */
export type Palette = [string, string, string, string];
/** An index in the palette */
export type Ink = 0 | 1 | 2 | 3;

const rgb = (hex: string) => {
  const value = parseInt(hex.slice(1), 16);
  // Little endian ABGR, as the pixels are written
  return ((255 << 24) | ((value & 255) << 16) | (value & 0xff00) | (value >> 16)) >>> 0;
};

/** Dither pattern, to fake the shades between two inks */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((value) => (value + 0.5) / 16);

export class Lcd {
  private pixels = new Uint8Array(W * H);
  private small = new OffscreenCanvas(W, H).getContext('2d')!;
  private image = this.small.createImageData(W, H);
  private words = new Uint32Array(this.image.data.buffer);
  private view: CanvasRenderingContext2D;
  private gaps: CanvasPattern;
  private glyphs = new Map<string, Uint8Array>();
  private pen = new OffscreenCanvas(8, 8).getContext('2d', { willReadFrequently: true })!;

  constructor(canvas: HTMLCanvasElement) {
    canvas.width = W * ZOOM;
    canvas.height = H * ZOOM;
    this.view = canvas.getContext('2d', { alpha: false })!;
    this.view.imageSmoothingEnabled = false;
    const cell = new OffscreenCanvas(ZOOM, ZOOM).getContext('2d')!;
    cell.fillStyle = 'rgb(255 255 255 / 0.13)';
    cell.fillRect(ZOOM - 1, 0, 1, ZOOM);
    cell.fillRect(0, ZOOM - 1, ZOOM - 1, 1);
    this.gaps = this.view.createPattern(cell.canvas, 'repeat')!;
  }

  /** The letters drawn before the font arrived are the wrong ones. */
  forget() {
    this.glyphs.clear();
  }

  clear(ink: Ink) {
    this.pixels.fill(ink);
  }

  dot(x: number, y: number, ink: Ink) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) this.pixels[y * W + x] = ink;
  }

  at(x: number, y: number) {
    return this.pixels[y * W + x];
  }

  rect(x: number, y: number, width: number, height: number, ink: Ink) {
    const left = Math.max(0, Math.round(x));
    const right = Math.min(W, Math.round(x + width));
    const top = Math.max(0, Math.round(y));
    const bottom = Math.min(H, Math.round(y + height));
    if (right <= left) return;
    for (let row = top; row < bottom; row++) this.pixels.fill(ink, row * W + left, row * W + right);
  }

  frame(x: number, y: number, width: number, height: number, ink: Ink) {
    this.rect(x, y, width, 1, ink);
    this.rect(x, y + height - 1, width, 1, ink);
    this.rect(x, y, 1, height, ink);
    this.rect(x + width - 1, y, 1, height, ink);
  }

  /** Covers a share of the pixels of a zone, from 0 to 1. */
  dither(x: number, y: number, width: number, height: number, ink: Ink, share: number | ((x: number, y: number) => number)) {
    for (let row = Math.max(0, y); row < Math.min(H, y + height); row++) {
      for (let column = Math.max(0, x); column < Math.min(W, x + width); column++) {
        const amount = typeof share === 'number' ? share : share(column, row);
        if (amount > BAYER[(row & 3) * 4 + (column & 3)]) this.pixels[row * W + column] = ink;
      }
    }
  }

  disc(x: number, y: number, radius: number, ink: Ink) {
    for (let row = -Math.ceil(radius); row <= radius; row++) {
      const half = Math.sqrt(Math.max(0, radius * radius - row * row));
      this.rect(x - half, y + row, half * 2, 1, ink);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, ink: Ink) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) this.dot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, ink);
  }

  /** Rows of characters: 0 to 3 for the inks, anything else lets the background through. */
  sprite(rows: string[], x: number, y: number, { flip = false, zoom = 1 } = {}) {
    x = Math.round(x);
    y = Math.round(y);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ink = row.charCodeAt(flip ? row.length - 1 - i : i) - 48;
        if (ink >= 0 && ink < 4) this.rect(x + i * zoom, y + j * zoom, zoom, zoom, ink as Ink);
      }
    });
  }

  private glyph(letter: string) {
    let glyph = this.glyphs.get(letter);
    if (!glyph) {
      this.pen.clearRect(0, 0, 8, 8);
      this.pen.font = '8px "Press Start 2P", monospace';
      this.pen.textBaseline = 'alphabetic';
      this.pen.fillText(letter, 0, 8);
      const { data } = this.pen.getImageData(0, 0, 8, 8);
      glyph = Uint8Array.from({ length: 64 }, (_, i) => (data[i * 4 + 3] > 120 ? 1 : 0));
      this.glyphs.set(letter, glyph);
    }
    return glyph;
  }

  /** Letters are 8 pixels wide, so a line holds twenty of them. */
  text(text: string, x: number, y: number, ink: Ink, { zoom = 1, center = false, shadow }: { zoom?: number; center?: boolean; shadow?: Ink } = {}) {
    if (center) x -= (text.length * 8 * zoom - zoom) / 2;
    if (shadow !== undefined) this.text(text, x + zoom, y + zoom, shadow, { zoom });
    x = Math.round(x);
    y = Math.round(y);
    for (const letter of text) {
      if (letter !== ' ') {
        const glyph = this.glyph(letter);
        for (let i = 0; i < 64; i++) if (glyph[i]) this.rect(x + (i & 7) * zoom, y + (i >> 3) * zoom, zoom, zoom, ink);
      }
      x += 8 * zoom;
    }
  }

  /** A box with a double border, for what the game says */
  box(x: number, y: number, width: number, height: number) {
    this.rect(x, y, width, height, 0);
    this.frame(x, y, width, height, 3);
    this.frame(x + 2, y + 2, width - 4, height - 4, 3);
  }

  show(palette: Palette) {
    const inks = palette.map(rgb);
    for (let i = 0; i < this.pixels.length; i++) this.words[i] = inks[this.pixels[i]];
    this.small.putImageData(this.image, 0, 0);
    this.view.drawImage(this.small.canvas, 0, 0, W * ZOOM, H * ZOOM);
    this.view.fillStyle = this.gaps;
    this.view.fillRect(0, 0, W * ZOOM, H * ZOOM);
  }
}
