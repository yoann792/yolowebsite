import { BAYER } from '../wrapped/2018/lcd';

/** Pixel drawing for the stages: nothing here is ever blurred. */

const GLYPHS: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655',
  L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552',
  W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757',
  7: '71122', 8: '75757', 9: '75717', '-': '00700', '.': '00002', ':': '02020', ',': '00024', '!': '22202', '?': '71202', '+': '02720', '€': '34643',
  '%': '51245', '/': '11244', '’': '22000',
};

export const noise = (x: number, y = 0) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
export const grain = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

export class Kit {
  readonly picture: HTMLCanvasElement;
  readonly pen: CanvasRenderingContext2D;

  constructor(readonly width: number, readonly height: number) {
    this.picture = document.createElement('canvas');
    this.picture.width = width;
    this.picture.height = height;
    this.pen = this.picture.getContext('2d')!;
  }

  rect(x: number, y: number, width: number, height: number, color: string) {
    this.pen.fillStyle = color;
    this.pen.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    return this;
  }

  dot(x: number, y: number, color: string) {
    return this.rect(x, y, 1, 1, color);
  }

  disc(cx: number, cy: number, rx: number, color: string, ry = rx) {
    for (let y = -Math.floor(ry); y <= ry; y++) {
      const half = Math.sqrt(Math.max(0, 1 - (y / (ry + 0.3)) ** 2)) * rx;
      this.rect(cx - half, cy + y, half * 2 + 1, 1, color);
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, thick = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) this.rect(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, thick, thick, color);
    return this;
  }

  /** Fills the shape between its corners. */
  shape(points: [number, number][], color: string) {
    const ys = points.map(([, y]) => y);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const cuts: number[] = [];
      points.forEach(([x0, y0], i) => {
        const [x1, y1] = points[(i + 1) % points.length];
        if (y0 <= y + 0.5 !== y1 <= y + 0.5) cuts.push(x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0));
      });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) this.rect(cuts[i], y, Math.max(1, Math.round(cuts[i + 1]) - Math.round(cuts[i])), 1, color);
    }
    return this;
  }

  /** From one color to the next with dots, as with a small palette */
  fade(x: number, y: number, width: number, height: number, colors: string[]) {
    for (let row = 0; row < height; row++) {
      const at = (row / height) * (colors.length - 1);
      const band = Math.floor(at);
      this.rect(x, y + row, width, 1, colors[band]);
      this.pen.fillStyle = colors[Math.min(colors.length - 1, band + 1)];
      for (let column = 0; column < width; column++) {
        if (at - band > grain(x + column, y + row)) this.pen.fillRect(x + column, y + row, 1, 1);
      }
    }
    return this;
  }

  /** A skyline: the height of each column comes from a function. */
  ridge(top: (x: number) => number, bottom: number, color: string, from = 0, to = this.width) {
    for (let x = from; x < to; x++) {
      const y = Math.round(top(x));
      if (y < bottom) this.rect(x, y, 1, bottom - y, color);
    }
    return this;
  }

  text(words: string, x: number, y: number, color: string, size = 1) {
    [...words].forEach((letter, i) =>
      [...(GLYPHS[letter] ?? '00000')].forEach((row, line) => {
        for (let bit = 0; bit < 3; bit++) if (Number(row) & (4 >> bit)) this.rect(x + (i * 4 + bit) * size, y + line * size, size, size, color);
      }),
    );
    return this;
  }

  clear() {
    this.pen.clearRect(0, 0, this.width, this.height);
    return this;
  }
}

export const widthOf = (words: string, size = 1) => (words.length * 4 - 1) * size;
