import font from '@fontsource/nunito/files/nunito-latin-900-normal.woff2?url';

/** One cell of the sheet, in pixels. The shader knows the same numbers. */
const CELL = { width: 224, height: 256 };
const COLUMNS = 5;
const ROWS = 2;
/** How far from the edge of a digit the distance is kept, in pixels */
const REACH = 24;
/** Where the relief of the jelly flattens out, in pixels from the edge */
const BEVEL = 26;

export interface Sheet {
  width: number;
  height: number;
  /** Slope in red and green, thickness in blue, distance to the edge in alpha */
  pixels: Uint8Array;
}

/** Draws 0 to 9 and measures them, so the shader can light them like Aqua jelly. */
export async function drawDigits(): Promise<Sheet> {
  const face = await new FontFace('Aqua digits', `url(${font})`, { weight: '900' }).load();
  document.fonts.add(face);

  const width = CELL.width * COLUMNS;
  const height = CELL.height * ROWS;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.font = `900 ${CELL.height * 0.98}px "Aqua digits"`;
  context.textAlign = 'center';
  for (let digit = 0; digit < 10; digit++) {
    const x = ((digit % COLUMNS) + 0.5) * CELL.width;
    const y = (Math.floor(digit / COLUMNS) + 0.5) * CELL.height;
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = context.measureText(`${digit}`);
    context.fillText(`${digit}`, x, y + (up - down) / 2);
  }
  const ink = context.getImageData(0, 0, width, height).data;
  const inside = new Uint8Array(width * height);
  for (let i = 0; i < inside.length; i++) inside[i] = ink[i * 4 + 3] > 127 ? 1 : 0;

  const toEdge = distances(inside, 0, width, height);
  const toInk = distances(inside, 1, width, height);

  // A quarter circle from the edge inwards, then smoothed to melt the ridges.
  let relief = new Float32Array(inside.length);
  for (let i = 0; i < relief.length; i++) {
    const t = 1 - Math.min(toEdge[i] / BEVEL, 1);
    relief[i] = inside[i] ? Math.sqrt(1 - t * t) : 0;
  }
  for (let pass = 0; pass < 3; pass++) relief = blur(relief, width, height, 4);

  // The distance is softened too: it rounds the corners and hides the steps of the pixels.
  let edge = new Float32Array(inside.length);
  for (let i = 0; i < edge.length; i++) edge[i] = inside[i] ? toEdge[i] - 0.5 : 0.5 - toInk[i];
  for (let pass = 0; pass < 2; pass++) edge = blur(edge, width, height, 3);

  const pixels = new Uint8Array(inside.length * 4);
  const byte = (value: number) => Math.max(0, Math.min(Math.round(value * 255), 255));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const dx = relief[i + (x < width - 1 ? 1 : 0)] - relief[i - (x ? 1 : 0)];
      const dy = relief[i + (y < height - 1 ? width : 0)] - relief[i - (y ? width : 0)];
      pixels[i * 4] = byte(0.5 - dx * 6);
      pixels[i * 4 + 1] = byte(0.5 + dy * 6);
      pixels[i * 4 + 2] = byte(relief[i]);
      pixels[i * 4 + 3] = byte(0.5 + edge[i] / (2 * REACH));
    }
  }
  return { width, height, pixels };
}

/** Distance from each pixel to the nearest one holding `value`, by two sweeps of parabolas. */
function distances(grid: Uint8Array, value: number, width: number, height: number) {
  const far = 1e9;
  const result = new Float32Array(grid.length);
  for (let i = 0; i < grid.length; i++) result[i] = grid[i] === value ? 0 : far;

  const sweep = (count: number, offset: number, stride: number) => {
    const line = new Float32Array(count);
    for (let i = 0; i < count; i++) line[i] = result[offset + i * stride];
    const centers = new Int32Array(count);
    const bounds = new Float32Array(count + 1);
    let last = 0;
    bounds[0] = -Infinity;
    bounds[1] = Infinity;
    for (let i = 1; i < count; i++) {
      let cross: number;
      for (;;) {
        const c = centers[last];
        cross = (line[i] + i * i - line[c] - c * c) / (2 * (i - c));
        if (cross > bounds[last]) break;
        last--;
      }
      centers[++last] = i;
      bounds[last] = cross;
      bounds[last + 1] = Infinity;
    }
    for (let i = 0, k = 0; i < count; i++) {
      while (bounds[k + 1] < i) k++;
      result[offset + i * stride] = (i - centers[k]) ** 2 + line[centers[k]];
    }
  };
  for (let x = 0; x < width; x++) sweep(height, x, width);
  for (let y = 0; y < height; y++) sweep(width, y * width, 1);
  return result.map(Math.sqrt);
}

function blur(source: Float32Array<ArrayBuffer>, width: number, height: number, radius: number) {
  const pass = (from: Float32Array, lines: number, count: number, jump: number, stride: number) => {
    const to = new Float32Array(from.length);
    for (let line = 0; line < lines; line++) {
      const at = (i: number) => from[line * jump + Math.max(0, Math.min(i, count - 1)) * stride];
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += at(i);
      for (let i = 0; i < count; i++) {
        to[line * jump + i * stride] = sum / (radius * 2 + 1);
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
    return to;
  };
  return pass(pass(source, height, width, width, 1), width, height, 1, width);
}
