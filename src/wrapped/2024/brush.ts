/** Shapes in meters: x to the right, y up, from the ground under the thing that is drawn. */
export type Spot = [x: number, y: number];
export const TAU = Math.PI * 2;
export const chance = (n: number) => {
  const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

export class Brush {
  constructor(readonly c: CanvasRenderingContext2D) {}

  /** Puts the origin somewhere on the picture, with the size of a meter there */
  place(x: number, y: number, meter: number, turn = 0) {
    this.c.setTransform(meter * Math.cos(turn), meter * Math.sin(turn), meter * Math.sin(turn), -meter * Math.cos(turn), x, y);
    this.c.lineJoin = this.c.lineCap = 'round';
  }
  at(x: number, y: number, size: number, turn: number, draw: () => void) {
    this.c.save();
    this.c.translate(x, y);
    this.c.rotate(turn);
    this.c.scale(size, size);
    draw();
    this.c.restore();
  }
  private paint(fill?: string | CanvasGradient, edge?: string, width = 0.05) {
    if (fill) {
      this.c.fillStyle = fill;
      this.c.fill();
    }
    if (edge) {
      this.c.strokeStyle = edge;
      this.c.lineWidth = width;
      this.c.stroke();
    }
  }
  poly(spots: Spot[], fill?: string | CanvasGradient, edge?: string, width?: number) {
    this.c.beginPath();
    for (const [x, y] of spots) this.c.lineTo(x, y);
    this.c.closePath();
    this.paint(fill, edge, width);
  }
  line(spots: Spot[], color: string, width: number) {
    this.c.beginPath();
    for (const [x, y] of spots) this.c.lineTo(x, y);
    this.paint(undefined, color, width);
  }
  /** A tube of light: a wide soft stroke, then a thin bright one */
  neon(spots: Spot[], color: string, width = 0.07) {
    this.c.save();
    this.c.globalCompositeOperation = 'lighter';
    this.c.globalAlpha *= 0.35;
    this.line(spots, color, width * 3.4);
    this.c.restore();
    this.line(spots, color, width);
  }
  /** From its left low corner */
  box(x: number, y: number, w: number, h: number, fill?: string | CanvasGradient, edge?: string, width?: number, r = 0.04) {
    this.c.beginPath();
    this.c.roundRect(x, y, w, h, r);
    this.paint(fill, edge, width);
  }
  round(x: number, y: number, r: number, fill?: string | CanvasGradient, edge?: string, width?: number, flat = 1) {
    this.c.beginPath();
    this.c.ellipse(x, y, r, r * flat, 0, 0, TAU);
    this.paint(fill, edge, width);
  }
  curve(d: string, fill?: string, edge?: string, width = 0.05) {
    const path = new Path2D(d);
    if (fill) {
      this.c.fillStyle = fill;
      this.c.fill(path);
    }
    if (edge) {
      this.c.strokeStyle = edge;
      this.c.lineWidth = width;
      this.c.stroke(path);
    }
  }
  fade(y0: number, y1: number, low: string, high: string) {
    const fade = this.c.createLinearGradient(0, y0, 0, y1);
    fade.addColorStop(0, low);
    fade.addColorStop(1, high);
    return fade;
  }
  word(text: string, x: number, y: number, size: number, color: string, font = 'Kanit', style = 'italic 800') {
    this.c.save();
    this.c.translate(x, y);
    this.c.scale(size / 100, -size / 100);
    this.c.font = `${style} 100px ${font}, sans-serif`;
    this.c.textAlign = 'center';
    this.c.textBaseline = 'middle';
    this.c.fillStyle = color;
    this.c.fillText(text, 0, 0);
    this.c.restore();
  }
  /** A light and its halo */
  lamp(x: number, y: number, r: number, color: string) {
    const { c } = this;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const halo = c.createRadialGradient(x, y, 0, x, y, r);
    halo.addColorStop(0, color);
    halo.addColorStop(0.25, color + '66');
    halo.addColorStop(1, color + '00');
    c.fillStyle = halo;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
}
