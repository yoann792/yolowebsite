/** Draws on two sheets at once: flat colors on one, ink lines on the other. The press puts them together. */
export type Spot = [x: number, y: number];
export type Fill = string | CanvasGradient;
export const TAU = Math.PI * 2;
export const chance = (n: number) => {
  const x = Math.sin(n * 78.233 + 1.7) * 43758.5453;
  return x - Math.floor(x);
};

export class Pen {
  /** Changes at each redrawn picture, so that the lines tremble as if drawn by hand */
  take = 0;
  private count = 0;

  constructor(
    readonly color: CanvasRenderingContext2D,
    readonly ink: CanvasRenderingContext2D,
  ) {}

  both(work: (sheet: CanvasRenderingContext2D) => void) {
    work(this.color);
    work(this.ink);
  }

  start() {
    this.count = 0;
    this.both((sheet) => {
      sheet.setTransform(1, 0, 0, 1, 0, 0);
      sheet.clearRect(0, 0, sheet.canvas.width, sheet.canvas.height);
      sheet.lineJoin = sheet.lineCap = 'round';
    });
  }

  at(x: number, y: number, size: number, turn: number, draw: () => void) {
    this.both((sheet) => {
      sheet.save();
      sheet.translate(x, y);
      sheet.rotate(turn);
      sheet.scale(size, size);
    });
    draw();
    this.both((sheet) => sheet.restore());
  }

  shape(path: Path2D, fill?: Fill, line = 1.5) {
    const { color, ink } = this;
    const seed = this.take * 13 + this.count++;
    const [dx, dy] = [(chance(seed) - 0.5) * 0.4, (chance(seed + 0.5) - 0.5) * 0.4];
    if (fill) {
      color.fillStyle = fill;
      color.fill(path);
      // What is in front hides the lines behind.
      ink.globalCompositeOperation = 'destination-out';
      ink.fill(path);
      ink.globalCompositeOperation = 'source-over';
    }
    if (line) {
      ink.lineWidth = line;
      ink.translate(dx, dy);
      ink.stroke(path);
      ink.translate(-dx, -dy);
    }
  }

  /** Color alone, without any line around */
  tint(path: Path2D, fill: string, width = 0) {
    const { color } = this;
    color.fillStyle = color.strokeStyle = fill;
    color.lineWidth = width;
    if (width) color.stroke(path);
    else color.fill(path);
  }

  /** Solid black */
  black(path: Path2D) {
    this.ink.fill(path);
    this.color.fillStyle = '#1b1b2a';
    this.color.fill(path);
  }

  poly(spots: Spot[], fill?: Fill, line?: number, closed = true) {
    const path = new Path2D();
    spots.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    if (closed) path.closePath();
    this.shape(path, fill, line);
  }
  line(spots: Spot[], width = 1.5) {
    this.poly(spots, undefined, width, false);
  }
  /** A thick stroke with its own color, edged in ink: arms and legs */
  limb(spots: Spot[], color: string, width: number, edge = 1.3) {
    const path = new Path2D();
    spots.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    const { color: paint, ink } = this;
    paint.strokeStyle = color;
    paint.lineWidth = width;
    paint.stroke(path);
    ink.lineWidth = width + edge * 2;
    ink.stroke(path);
    ink.globalCompositeOperation = 'destination-out';
    ink.lineWidth = width;
    ink.stroke(path);
    ink.globalCompositeOperation = 'source-over';
  }
  round(x: number, y: number, r: number, fill?: Fill, line?: number, flat = 1) {
    const path = new Path2D();
    path.ellipse(x, y, r, r * flat, 0, 0, TAU);
    this.shape(path, fill, line);
  }
  dot(x: number, y: number, r: number, flat = 1) {
    const path = new Path2D();
    path.ellipse(x, y, r, r * flat, 0, 0, TAU);
    this.black(path);
  }
  box(x: number, y: number, w: number, h: number, fill?: Fill, line?: number, r = 1) {
    const path = new Path2D();
    path.roundRect(x - w / 2, y - h / 2, w, h, r);
    this.shape(path, fill, line);
  }
  curve(d: string, fill?: Fill, line?: number) {
    this.shape(new Path2D(d), fill, line);
  }
  star(x: number, y: number, points: number, big: number, small: number, fill: Fill, line = 1.6, turn = 0) {
    this.poly(Array.from({ length: points * 2 }, (_, i) => {
      const a = (i / points) * Math.PI + turn;
      const r = i % 2 ? small : big * (0.86 + chance(i + points) * 0.28);
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    }), fill, line);
  }
  fade(x0: number, y0: number, x1: number, y1: number, from: string, to: string) {
    const fade = this.color.createLinearGradient(x0, y0, x1, y1);
    fade.addColorStop(0, from);
    fade.addColorStop(1, to);
    return fade;
  }
  word(text: string, x: number, y: number, size: number, fill: string, edge = size * 0.1, font = 'Bangers') {
    this.both((sheet) => {
      sheet.font = `${size}px ${font}, sans-serif`;
      sheet.textAlign = 'center';
      sheet.textBaseline = 'middle';
    });
    this.color.fillStyle = fill;
    this.color.fillText(text, x, y);
    const { ink } = this;
    if (edge) {
      ink.lineWidth = edge * 2;
      ink.strokeText(text, x, y);
      ink.globalCompositeOperation = 'destination-out';
      ink.fillText(text, x, y);
      ink.globalCompositeOperation = 'source-over';
    } else {
      ink.globalCompositeOperation = 'destination-out';
      ink.fillText(text, x, y);
      ink.globalCompositeOperation = 'source-over';
    }
  }
}
