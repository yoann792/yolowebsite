import { clamp, mix, smooth } from '../engine';

/** One step of the ladder for each percent, in the order of the report */
const STEPS = 100;
const ITALY = [30, 39];
const FRANCE = [39, 40.5];
const share = (i: number) => (i < 59 ? '#2456ff' : i < 95 ? '#d81e6a' : '#8b86a0');

/** The DNA that unwinds out of its cartridge, in blocks like the rest of the year */
export function createHelix(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext('2d')!;
  let empty = true;

  return (view: { width: number; height: number; time: number; at: number; mouth: number }) => {
    const { width, height, time, at, mouth } = view;
    const here = clamp((at - 0.25) / 0.7) * (1 - clamp((at - 4.15) / 0.5));
    if (here <= 0) {
      if (!empty) pen.clearRect(0, 0, canvas.width, canvas.height);
      empty = true;
      return;
    }
    empty = false;
    const ratio = Math.min(2, devicePixelRatio);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);

    const tall = width < height;
    // Upright out of the cartridge, then lying back so that the hundred steps can be read at once
    const lie = smooth(clamp((at - 1.35) / 0.6));
    const close = smooth(clamp((at - 2.75) / 0.5));
    const region = tall ? height * 0.56 : height;
    const cx = tall ? width / 2 : width * 0.727;
    const radius = mix(Math.min(width * 0.13, region * 0.17), Math.min(width * 0.15, region * 0.2), lie);
    const gap = mix(mix((mouth * 0.95) / STEPS, (region * 0.94) / STEPS, lie), (region * 0.82) / 14, close);
    const block = mix(Math.max(3, gap * 0.72), 15, close);
    const base = tall ? region : height;
    const middle = mix(50, 35, close);
    const parts: { z: number; draw: () => void }[] = [];
    const color = (i: number) => {
      if (!close) return share(i);
      if (i >= ITALY[0] && i < ITALY[1]) return '#0a7d3c';
      if (i >= FRANCE[0] && i < FRANCE[1]) return '#17131f';
      return '#b9c3e6';
    };
    for (let i = 0; i < STEPS; i++) {
      const grown = clamp(here * 1.6 - (i / STEPS) * 0.6);
      if (!grown) continue;
      const low = mouth - i * gap;
      const centered = base / 2 + (middle - i) * gap;
      const y = mix(mix(mouth, low, smooth(grown)), centered, lie);
      if (lie < 0.5 && y > mouth) continue;
      if (y < -30 || y > base + 30) continue;
      const turn = i * mix(0.115, 0.34, close) + time * 0.7;
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      const wide = radius * grown;
      const thin = i >= 40 && i < 41 && close ? 0.5 : 1;
      parts.push({
        z: 0,
        draw() {
          pen.fillStyle = color(i);
          pen.fillRect(cx - Math.abs(s) * wide, y - (block * 0.36 * thin), Math.abs(s) * wide * 2, block * 0.72 * thin);
          pen.fillStyle = 'rgb(255 255 255 / 0.35)';
          pen.fillRect(cx - Math.abs(s) * wide, y - block * 0.36 * thin, Math.abs(s) * wide * 2, block * 0.2 * thin);
        },
      });
      for (const side of [-1, 1]) {
        const z = c * side;
        const size = block * (1.5 + z * 0.35);
        parts.push({
          z,
          draw() {
            const x = cx + s * side * wide;
            pen.fillStyle = '#17131f';
            pen.fillRect(x - size / 2 - 1.5, y - size / 2 - 1.5, size + 3, size + 3);
            pen.fillStyle = side > 0 ? '#ffd21f' : '#fff';
            pen.fillRect(x - size / 2, y - size / 2, size, size);
          },
        });
      }
    }
    parts.sort((a, b) => a.z - b.z);
    pen.globalAlpha = 1 - clamp((at - 4.15) / 0.4);
    for (const { draw } of parts) draw();
    pen.globalAlpha = 1;
  };
}
