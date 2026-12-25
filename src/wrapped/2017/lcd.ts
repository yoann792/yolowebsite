/** Liquid crystals: black shapes that cast a shadow on the plate behind them, and the ghost of those at rest. */
const INK = '#1b2119';
const GHOST = 'rgb(27 33 25 / 0.055)';
const SHADOW = 'rgb(27 33 25 / 0.2)';

/** The seven bars of a digit, in a box one wide and two high */
const BARS = [
  [[0.14, 0.04], [0.86, 0.04], [0.72, 0.2], [0.28, 0.2]],
  [[0.94, 0.1], [0.94, 0.94], [0.86, 0.98], [0.78, 0.86], [0.78, 0.26]],
  [[0.94, 1.06], [0.94, 1.9], [0.78, 1.74], [0.78, 1.14], [0.86, 1.02]],
  [[0.28, 1.8], [0.72, 1.8], [0.86, 1.96], [0.14, 1.96]],
  [[0.06, 1.06], [0.14, 1.02], [0.22, 1.14], [0.22, 1.74], [0.06, 1.9]],
  [[0.06, 0.1], [0.22, 0.26], [0.22, 0.86], [0.14, 0.98], [0.06, 0.94]],
  [[0.2, 1], [0.3, 0.92], [0.7, 0.92], [0.8, 1], [0.7, 1.08], [0.3, 1.08]],
];
const DIGITS: Record<string, string> = {
  0: '1111110', 1: '0110000', 2: '1101101', 3: '1111001', 4: '0110011', 5: '1011011', 6: '1011111', 7: '1110000', 8: '1111111', 9: '1111011',
  '-': '0000001', E: '1001111', r: '0000101', o: '0011101', H: '0110111', ' ': '0000000',
};

export class Lcd {
  readonly pen: CanvasRenderingContext2D;
  constructor(readonly canvas: HTMLCanvasElement, readonly width: number, readonly height: number, ratio = 2) {
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    this.pen = canvas.getContext('2d')!;
    this.pen.scale(ratio, ratio);
  }

  clear() {
    this.pen.clearRect(0, 0, this.width, this.height);
  }

  /** Draws a shape three times: its place at rest, its shadow, then the ink. */
  private lay(on: boolean, draw: () => void, depth: number) {
    const { pen } = this;
    if (!on) {
      pen.fillStyle = GHOST;
      draw();
      return;
    }
    pen.save();
    pen.translate(depth, depth);
    pen.fillStyle = SHADOW;
    draw();
    pen.restore();
    pen.fillStyle = INK;
    draw();
  }

  /** Digits, right aligned on their places. `.` and `:` sit between two of them. */
  digits(text: string, places: number, x: number, y: number, tall: number) {
    const { pen } = this;
    const wide = tall / 2;
    const step = wide * 1.12;
    const letters: { letter: string; mark: string }[] = [];
    for (const letter of text) {
      if ((letter === '.' || letter === ':') && letters.length) letters[letters.length - 1].mark = letter;
      else letters.push({ letter, mark: '' });
    }
    while (letters.length < places) letters.unshift({ letter: ' ', mark: '' });
    letters.slice(-places).forEach(({ letter, mark }, i) => {
      const bars = DIGITS[letter] ?? DIGITS[' '];
      const left = x + i * step;
      BARS.forEach((points, k) =>
        this.lay(
          bars[k] === '1',
          () => {
            pen.beginPath();
            points.forEach(([px, py]) => pen.lineTo(left + (px - (py - 1) * 0.05) * wide, y + py * wide));
            pen.fill();
          },
          tall * 0.035,
        ),
      );
      if (mark) {
        const dots = mark === ':' ? [0.62, 1.38] : [1.86];
        for (const py of dots) this.lay(true, () => pen.fillRect(left + wide * 0.985, y + py * wide - wide * 0.07, wide * 0.14, wide * 0.14), tall * 0.035);
      }
    });
  }

  /** Small dots, for the letters of a watch and for the pet */
  matrix(cells: Uint8Array, columns: number, x: number, y: number, size: number, ghost = true) {
    const { pen } = this;
    const dot = size * 0.88;
    const all = (on: number, shift: number, color: string) => {
      pen.fillStyle = color;
      for (let i = 0; i < cells.length; i++) if (cells[i] === on) pen.fillRect(x + (i % columns) * size + shift, y + Math.floor(i / columns) * size + shift, dot, dot);
    };
    if (ghost) all(0, 0, GHOST);
    all(1, size * 0.34, SHADOW);
    all(1, 0, INK);
  }

  bar(x: number, y: number, width: number, height: number, on: boolean) {
    this.lay(on, () => this.pen.fillRect(x, y, width, height), 3);
  }
}

/** Letters three dots wide and five high */
export const LETTERS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
  H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101',
  O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111',
  V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001', 5: '111100111001111',
  6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', ',': '000000000010100', '.': '000000000000010', '!': '010010010000010',
  '+': '000010111010000', '-': '000000111000000', ':': '000010000010000', ' ': '000000000000000', '%': '101001010100101',
};

export class Dots {
  readonly cells: Uint8Array;
  constructor(readonly columns: number, readonly rows: number) {
    this.cells = new Uint8Array(columns * rows);
  }

  clear() {
    this.cells.fill(0);
  }

  set(x: number, y: number, on = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < this.columns && y >= 0 && y < this.rows) this.cells[y * this.columns + x] = on;
  }

  rect(x: number, y: number, width: number, height: number, on = 1) {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.set(x + i, y + j, on);
  }

  /** `#` is black, `.` is cleared, the rest lets the background through. */
  sprite(rows: string[], x: number, y: number, flip = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const mark = row[flip ? row.length - 1 - i : i];
        if (mark === '#') this.set(x + i, y + j);
        else if (mark === '.') this.set(x + i, y + j, 0);
      }
    });
  }

  text(text: string, x: number, y: number) {
    [...text].forEach((letter, k) => {
      const glyph = LETTERS[letter] ?? LETTERS[' '];
      for (let i = 0; i < 15; i++) if (glyph[i] === '1') this.set(x + k * 4 + (i % 3), y + Math.floor(i / 3));
    });
  }

  center(text: string, y: number) {
    this.text(text, Math.round((this.columns - text.length * 4 + 1) / 2), y);
  }
}
