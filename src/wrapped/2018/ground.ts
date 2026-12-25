import { clamp } from '../engine';
import { BAYER } from './lcd';

type Color = [number, number, number];
const parse = (hex: string): Color => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Color;

/**
 * The flat colors behind the console. One melts into the next pixel by pixel,
 * from the corner where the console stands.
 */
export function createGround(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', { alpha: false })!;
  const CELL = 7;
  let image: ImageData;
  let words: Uint32Array;
  let drawn = '';
  const word = ([r, g, b]: Color) => (255 << 24) | (b << 16) | (g << 8) | r;

  return (width: number, height: number, from: [string, string], to: [string, string], share: number, drift: number) => {
    const columns = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    drift = Math.round(drift);
    const key = [columns, rows, from, to, share.toFixed(3), drift].join();
    if (key === drawn) return;
    drawn = key;
    if (canvas.width !== columns || canvas.height !== rows || !image) {
      canvas.width = columns;
      canvas.height = rows;
      image = context.createImageData(columns, rows);
      words = new Uint32Array(image.data.buffer);
    }
    const [a0, a1, b0, b1] = [...from, ...to].map((color) => word(parse(color)));
    const reach = Math.hypot(columns, rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const grain = BAYER[((y + drift) & 3) * 4 + (x & 3)];
        // The second color rises from the bottom, in a slow wave.
        const low = (y / rows) * 1.5 - 0.72 + Math.sin(x * 0.07 + drift * 0.12) * 0.07 > grain;
        const far = Math.hypot(x - columns * 0.66, y - rows * 0.45) / reach;
        const swept = clamp((share * 1.35 - far) / 0.3) > grain;
        words[y * columns + x] = swept ? (low ? b1 : b0) : low ? a1 : a0;
      }
    }
    context.putImageData(image, 0, 0);
  };
}
