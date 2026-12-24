/** The line of the water, as a row of springs: a push at one point travels and dies out. */
export const COLUMNS = 160;

const STEP = 1 / 120;
const TENSION = 7000;
const DAMPING = 1.1;

export class Surface {
  /** Height of each column around the resting level, in pixels */
  readonly heights = new Float32Array(COLUMNS);
  #speeds = new Float32Array(COLUMNS);
  #left = 0;

  /** Pushes the water around a point (0 to 1), in pixels per second. */
  push(at: number, force: number, spread = 5) {
    const center = at * (COLUMNS - 1);
    for (let i = 0; i < COLUMNS; i++) {
      this.#speeds[i] += force * Math.exp(-(((i - center) / spread) ** 2));
    }
  }

  update(delta: number) {
    const { heights } = this;
    const speeds = this.#speeds;
    for (this.#left += delta; this.#left >= STEP; this.#left -= STEP) {
      for (let i = 0; i < COLUMNS; i++) {
        const left = heights[Math.max(i - 1, 0)];
        const right = heights[Math.min(i + 1, COLUMNS - 1)];
        const pull = (left + right - 2 * heights[i]) * TENSION - heights[i] * 14;
        speeds[i] = (speeds[i] + pull * STEP) * (1 - DAMPING * STEP);
      }
      for (let i = 0; i < COLUMNS; i++) {
        heights[i] = Math.max(-70, Math.min(heights[i] + speeds[i] * STEP, 70));
      }
    }
  }
}
