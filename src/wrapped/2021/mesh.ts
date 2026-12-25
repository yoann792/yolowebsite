/** Triangles with one flat color each, as the consoles of 1995 drew them. */
import { LETTERS } from '../2017/lcd';

export type Point = [number, number, number];
/** Position, color, and how much the triangle shines by itself */
export const STRIDE = 7;
const SUN: Point = [-0.45, 0.8, -0.4];
const paint = new Map<string, Point>();
function channels(color: string): Point {
  let known = paint.get(color);
  if (!known) {
    known = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255) as Point;
    paint.set(color, known);
  }
  return known;
}

export class Mesh {
  data: Float32Array;
  count = 0;
  /** Colors that shine, for the lights and the letters */
  glow = 0;
  private place: Point = [0, 0, 0];
  private size = 1;
  private turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  constructor(triangles: number) {
    this.data = new Float32Array(triangles * 3 * STRIDE);
  }

  clear() {
    this.count = 0;
  }

  /** Where the next shapes go: their origin, their size, and their turns around y, x and z */
  at(x: number, y: number, z: number, size = 1, yaw = 0, pitch = 0, roll = 0) {
    this.place = [x, y, z];
    this.size = size;
    const [cy, sy, cx, sx, cz, sz] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
    this.turn = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx];
    return this;
  }

  private move([x, y, z]: Point): Point {
    const { turn: t, size, place } = this;
    return [place[0] + size * (t[0] * x + t[1] * y + t[2] * z), place[1] + size * (t[3] * x + t[4] * y + t[5] * z), place[2] + size * (t[6] * x + t[7] * y + t[8] * z)];
  }

  tri(a: Point, b: Point, c: Point, color: string) {
    if ((this.count + 3) * STRIDE > this.data.length) {
      const more = new Float32Array(this.data.length * 2);
      more.set(this.data);
      this.data = more;
    }
    const [p, q, r] = [this.move(a), this.move(b), this.move(c)];
    const [ux, uy, uz, vx, vy, vz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2], r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const long = Math.hypot(nx, ny, nz) || 1;
    const light = this.glow ? 1 : 0.56 + 0.5 * Math.max(0, (nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) / long) + 0.08 * (ny / long);
    const [red, green, blue] = channels(color);
    for (const [x, y, z] of [p, q, r]) {
      this.data.set([x, y, z, red * light, green * light, blue * light, this.glow], this.count * STRIDE);
      this.count++;
    }
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: string) {
    this.tri(a, b, c, color);
    this.tri(a, c, d, color);
  }

  /** A box standing on `y`. `top` narrows it upwards. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, top = 1, roof = color) {
    const [a, b, e, f] = [w / 2, d / 2, (w / 2) * top, (d / 2) * top];
    const low: Point[] = [[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]];
    const high: Point[] = [[x - e, y + h, z - f], [x + e, y + h, z - f], [x + e, y + h, z + f], [x - e, y + h, z + f]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.quad(low[i], high[i], high[j], low[j], color);
    }
    this.quad(high[0], high[3], high[2], high[1], roof);
  }

  /** A turned shape around the vertical: a list of radius and height, from the bottom */
  lathe(x: number, y: number, z: number, outline: [radius: number, height: number, color?: string][], color: string, sides = 7) {
    for (let k = 0; k < outline.length - 1; k++) {
      const [[r0, h0], [r1, h1, other]] = [outline[k], outline[k + 1]];
      for (let i = 0; i < sides; i++) {
        const [a, b] = [(i / sides) * Math.PI * 2, ((i + 1) / sides) * Math.PI * 2];
        const spot = (r: number, h: number, angle: number): Point => [x + Math.cos(angle) * r, y + h, z + Math.sin(angle) * r];
        if (r0 > 0) this.tri(spot(r0, h0, a), spot(r1, h1, b), spot(r0, h0, b), other ?? color);
        if (r1 > 0) this.tri(spot(r0, h0, a), spot(r1, h1, a), spot(r1, h1, b), other ?? color);
      }
    }
  }

  ball(x: number, y: number, z: number, r: number, color: string, sides = 7, rows = 5) {
    this.lathe(x, y, z, Array.from({ length: rows + 1 }, (_, i) => [Math.sin((i / rows) * Math.PI) * r, -Math.cos((i / rows) * Math.PI) * r]), color, sides);
  }

  /** Letters made of cubes, centered on x */
  text(text: string, x: number, y: number, z: number, dot: number, color: string, deep = dot) {
    const left = x - ((text.length * 4 - 1) * dot) / 2;
    [...text].forEach((letter, k) => {
      const glyph = LETTERS[letter];
      if (!glyph) return;
      for (let i = 0; i < 15; i++) {
        if (glyph[i] !== '1') continue;
        const [cx, cy] = [left + (k * 4 + (i % 3) + 0.5) * dot, y + (4 - Math.floor(i / 3)) * dot];
        if (deep) this.box(cx, cy, z, dot, dot, deep, color);
        else this.quad([cx - dot / 2, cy, z], [cx - dot / 2, cy + dot, z], [cx + dot / 2, cy + dot, z], [cx + dot / 2, cy, z], color);
      }
    });
  }
}
