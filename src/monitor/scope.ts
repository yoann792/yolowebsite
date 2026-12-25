/** The screen of the monitor: one signal on a cathode tube, from the first report to the last. */
import { GROUPS, YEARS, peakOf, rangeOf, runs, write, type Signal } from './data';

const GRID = 'rgb(70 160 110 / 0.2)';
const INK = '#8fb8a2';
const FONT = '11px "Geneva", "Verdana", system-ui, sans-serif';
const PAD = { left: 52, right: 18, top: 16, bottom: 24 };

/** A short axis label: 600k, 1.5M */
const brief = (signal: Signal, value: number) =>
  value >= 10000 ? `${signal.euros ? '€' : ''}${+(value / 1000).toFixed(1)}k` : write(signal, value);

/** The same signal, with its highest year at 100 */
const percents = (signal: Signal): Signal => {
  const most = signal.values[peakOf(signal)]!;
  return {
    ...signal,
    euros: false,
    decimals: 0,
    range: [0, 100],
    values: signal.values.map((value) => (value == null ? null : (value / most) * 100)),
  };
};

export interface View {
  signal: Signal;
  /** A second signal. Each one is then drawn in percents of its own peak, on one scale. */
  other?: Signal;
  /** Index of the year under the cursor */
  year: number;
  /** How far the beam has drawn, in years from the first */
  beam: number;
  /** In seconds. Stands still when motion is not wanted. */
  time: number;
}

export function createScope(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext('2d')!;
  let width = 0;
  let height = 0;

  const x = (index: number) => PAD.left + ((width - PAD.left - PAD.right) * (index + 0.5)) / YEARS.length;

  /** Fits the drawing to the box. The box can be empty while its window is closed. */
  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /** The year under a point of the screen */
  const yearAt = (left: number) =>
    Math.max(0, Math.min(YEARS.length - 1, Math.floor(((left - PAD.left) / (width - PAD.left - PAD.right)) * YEARS.length)));

  function draw({ signal: chosen, other, year, beam, time }: View) {
    if (!width || !height) return;
    const { color, glow } = GROUPS[chosen.group];
    const signal = other ? percents(chosen) : chosen;
    const [bottom, top] = rangeOf(signal);
    const floor = height - PAD.bottom;
    const y = (value: number) => floor - ((value - bottom) / (top - bottom)) * (floor - PAD.top);
    const step = x(1) - x(0);

    pen.clearRect(0, 0, width, height);
    pen.font = FONT;
    pen.lineWidth = 1;

    // The grid slides to the left, as if time was going by.
    pen.save();
    pen.beginPath();
    pen.rect(PAD.left, PAD.top, width - PAD.left - PAD.right, floor - PAD.top);
    pen.clip();
    pen.strokeStyle = GRID;
    pen.beginPath();
    const cell = 16;
    for (let left = PAD.left - ((time * 9) % cell); left < width; left += cell) {
      pen.moveTo(left, PAD.top);
      pen.lineTo(left, floor);
    }
    for (let line = floor; line > PAD.top; line -= cell) {
      pen.moveTo(PAD.left, line - 0.5);
      pen.lineTo(width, line - 0.5);
    }
    pen.stroke();

    // The years without a reading
    signal.values.forEach((value, i) => {
      if (value != null) return;
      const left = x(i) - step / 2;
      pen.save();
      pen.beginPath();
      pen.rect(left + 1, PAD.top, step - 2, floor - PAD.top);
      pen.clip();
      pen.fillStyle = '#0a1a12';
      pen.fillRect(left, PAD.top, step, floor - PAD.top);
      pen.strokeStyle = 'rgb(143 184 162 / 0.16)';
      pen.beginPath();
      for (let from = -height; from < step; from += 7) {
        pen.moveTo(left + from, floor);
        pen.lineTo(left + from + height, floor - height);
      }
      pen.stroke();
      pen.translate(x(i), (PAD.top + floor) / 2);
      pen.rotate(-Math.PI / 2);
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillStyle = INK;
      pen.fillText('NO SIGNAL', 0, 0);
      pen.restore();
    });
    pen.restore();

    pen.fillStyle = INK;
    pen.textBaseline = 'middle';
    pen.textAlign = 'right';
    for (const value of [bottom, (bottom + top) / 2, top]) pen.fillText(brief(signal, value) + (other ? '%' : ''), PAD.left - 7, y(value));

    pen.textAlign = 'center';
    const short = step < 34;
    YEARS.forEach((name, i) => {
      pen.fillStyle = i === year ? '#fff' : INK;
      pen.fillText(short ? `’${String(name).slice(2)}` : String(name), x(i), floor + 13);
    });

    // The cursor
    pen.fillStyle = 'rgb(255 255 255 / 0.09)';
    pen.fillRect(x(year) - step / 2, PAD.top, step, floor - PAD.top);

    // The trace, as far as the beam went
    const reach = x(beam);
    pen.save();
    pen.beginPath();
    pen.rect(0, 0, reach + 5, height);
    pen.clip();
    for (const run of runs(signal.values)) {
      const points = run.map((i) => [x(i), y(signal.values[i]!)] as const);
      if (points.length > 1) {
        pen.beginPath();
        points.forEach(([left, up]) => pen.lineTo(left, up));
        pen.lineTo(points.at(-1)![0], floor);
        pen.lineTo(points[0][0], floor);
        pen.globalAlpha = 0.13;
        pen.fillStyle = color;
        pen.fill();
        pen.globalAlpha = 1;
        pen.beginPath();
        points.forEach(([left, up]) => pen.lineTo(left, up));
        pen.lineJoin = 'round';
        pen.lineWidth = 2;
        pen.strokeStyle = glow;
        pen.shadowColor = color;
        pen.shadowBlur = 12;
        pen.stroke();
        pen.shadowBlur = 0;
      }
      pen.fillStyle = glow;
      for (const [left, up] of points) pen.fillRect(left - 3, up - 3, 6, 6);
    }
    if (other) {
      const { values } = percents(other);
      pen.strokeStyle = pen.fillStyle = '#fff';
      pen.lineWidth = 1.5;
      pen.setLineDash([5, 4]);
      for (const run of runs(values)) {
        pen.beginPath();
        run.forEach((i) => pen.lineTo(x(i), y(values[i]!)));
        pen.stroke();
        for (const i of run) pen.fillRect(x(i) - 2, y(values[i]!) - 2, 4, 4);
      }
      pen.setLineDash([]);
    }
    pen.restore();

    // The spot of the beam, then a pulse that keeps running along the trace
    const last = YEARS.length - 1;
    const spot = beam < last ? beam : (time * 2.2) % (last + 4);
    const from = Math.floor(spot);
    const a = signal.values[from];
    const b = signal.values[Math.min(from + 1, last)];
    if (time && spot <= last && a != null && b != null) {
      pen.fillStyle = '#fff';
      pen.shadowColor = glow;
      pen.shadowBlur = 16;
      pen.beginPath();
      pen.arc(x(spot), y(a + (b - a) * (spot - from)), 3.5, 0, 7);
      pen.fill();
      pen.shadowBlur = 0;
    }

    const value = signal.values[year];
    if (value != null && year <= beam + 0.5) {
      pen.lineWidth = 2;
      pen.strokeStyle = '#fff';
      pen.strokeRect(x(year) - 6, y(value) - 6, 12, 12);
    }
  }

  return { resize, draw, yearAt };
}
