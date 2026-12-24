import { clamp, mix, type Frame } from '../engine';

/** What falls in the water, floats on it or rolls over it, on a canvas in front of the water. */
export interface Stage {
  /** Height of the line of the water at x, in pixels from the bottom */
  line(x: number): number;
  /** Donuts wanted, out of 179 */
  donuts: number;
  /** Runs done, out of 133: each one makes a splash */
  runs: number;
  /** Position of the boat: 0 enters on the left, 1 is gone on the right */
  boat: number;
  /** Position of the snowball, likewise */
  snowball: number;
  snow: number;
  splash(x: number, force: number): void;
}

const DONUTS = 179;
/** The same numbers at every visit, so that scrolling back and forth stays coherent */
const dice = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 3.7) * 43758.5453;
  return value - Math.floor(value);
};

export function createProps(canvas: HTMLCanvasElement, reduced: boolean) {
  const context = canvas.getContext('2d')!;
  const sprites = ['#ff7eb6', '#7b4a2b', '#9fe3ff', '#ffd45e'].map(drawDonut);
  const donuts = Array.from({ length: DONUTS }, (_, i) => ({
    x: dice(i),
    // Most float in a bank around the line of the water, a few sink further.
    rest: (dice(i + 500) - 0.62) * 0.17,
    size: 0.85 + 0.4 * dice(i + 900),
    turn: dice(i + 1300) * 6.3,
    y: 0,
    speed: 0,
    state: 'away' as 'away' | 'falling' | 'floating',
  }));
  let drops: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
  const flakes = Array.from({ length: 90 }, (_, i) => ({ x: dice(i + 70), y: dice(i + 170), r: 1.5 + 3 * dice(i + 270) }));
  let runs = 0;
  let empty = true;

  const burst = (x: number, y: number, force: number, count: number) => {
    if (reduced) return;
    for (let i = 0; i < count; i++) {
      const spread = Math.random() - 0.5;
      drops.push({ x: x + spread * 16, y, vx: spread * force * 0.9, vy: force * (0.5 + 0.6 * Math.random()), r: 1.5 + 4 * Math.random() });
    }
  };

  return {
    burst,

    draw({ width, height, delta, time }: Frame, stage: Stage) {
      const busy = stage.donuts > 0 || stage.snow > 0.01 || drops.length > 0 || inside(stage.boat) || inside(stage.snowball) ||
        donuts.some(({ state }) => state !== 'away') || stage.runs !== runs;
      if (!busy && empty) return;
      const scale = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      empty = !busy;
      if (!busy) return;

      if (stage.runs > runs) {
        for (let i = Math.max(runs, stage.runs - 3); i < stage.runs; i++) {
          const x = (0.06 + 0.88 * dice(i + 40)) * width;
          stage.splash(x / width, -260);
          burst(x, stage.line(x), 420, 9);
        }
      }
      runs = stage.runs;

      const unit = clamp(Math.sqrt(width * height) * 0.066, 34, 74);
      donuts.forEach((donut, i) => {
        const x = donut.x * width;
        const rest = () => stage.line(x) + donut.rest * height + Math.sin(time * 1.6 + donut.turn) * 3;
        if (i < stage.donuts) {
          if (donut.state === 'away') {
            donut.state = reduced ? 'floating' : 'falling';
            donut.y = height + unit + dice(i + 77) * height * 0.5;
            donut.speed = 0;
          }
          if (donut.state === 'falling') {
            donut.speed -= 2600 * delta;
            donut.y += donut.speed * delta;
            if (donut.y < stage.line(x)) {
              donut.state = 'floating';
              stage.splash(donut.x, -120);
              if (i % 3 === 0) burst(x, stage.line(x), 300, 4);
            }
          } else if (reduced) {
            donut.y = rest();
          } else {
            // A plunge, then the water pushes back.
            donut.speed += ((rest() - donut.y) * 26 - donut.speed * 4.5) * delta;
            donut.y += donut.speed * delta;
          }
        } else if (donut.state !== 'away') {
          donut.speed = mix(donut.speed, -height * 1.1, clamp(delta * 3));
          donut.y += donut.speed * delta;
          if (donut.y < -unit || reduced) donut.state = 'away';
        }
        if (donut.state === 'away') return;
        const size = unit * donut.size;
        context.save();
        context.translate(x, height - donut.y);
        context.rotate(Math.sin(time * 0.8 + donut.turn) * 0.25 + donut.turn);
        const under = clamp((stage.line(x) - donut.y) / (height * 0.2));
        context.globalAlpha = 1 - 0.45 * under;
        context.drawImage(sprites[i % sprites.length], -size / 2, -size / 2, size, size);
        context.restore();
      });

      if (inside(stage.snowball)) drawSnowball(context, width, height, stage);
      if (inside(stage.boat)) drawBoat(context, width, height, time, stage);

      if (stage.snow > 0.01) {
        context.fillStyle = `rgb(255 255 255 / ${0.9 * stage.snow})`;
        for (const { x, y, r } of flakes) {
          const fall = (y + time * (0.03 + r * 0.014)) % 1;
          const left = (x + Math.sin(time * 0.6 + y * 20) * 0.015) * width;
          if ((1 - fall) * height < stage.line(left)) continue;
          context.beginPath();
          context.arc(left, fall * height, r, 0, 7);
          context.fill();
        }
      }

      drops = drops.filter((drop) => drop.y > stage.line(drop.x) - 14);
      for (const drop of drops) {
        drop.vy -= 1300 * delta;
        drop.x += drop.vx * delta;
        drop.y += drop.vy * delta;
        const top = height - drop.y;
        context.fillStyle = 'rgb(70 180 245 / 0.9)';
        context.beginPath();
        context.arc(drop.x, top, drop.r, 0, 7);
        context.fill();
        context.fillStyle = 'rgb(255 255 255 / 0.85)';
        context.beginPath();
        context.arc(drop.x - drop.r * 0.3, top - drop.r * 0.3, drop.r * 0.35, 0, 7);
        context.fill();
      }
    },
  };
}

const inside = (position: number) => position > 0 && position < 1;

function drawDonut(icing: string) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 160, height: 160 });
  const c = canvas.getContext('2d')!;
  c.translate(80, 80);
  const ring = (outer: number, inner: number, wave = 0) => {
    c.beginPath();
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 2;
      const r = outer + wave * Math.sin(a * 7);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.moveTo(inner, 0);
    c.arc(0, 0, inner, 0, Math.PI * 2, true);
  };
  const dough = c.createRadialGradient(0, 0, 18, 0, 0, 74);
  dough.addColorStop(0, '#a65f1e');
  dough.addColorStop(0.5, '#eba94f');
  dough.addColorStop(1, '#b06a22');
  c.fillStyle = dough;
  ring(74, 21);
  c.fill();
  c.fillStyle = icing;
  ring(63, 27, 3);
  c.fill();
  // Lit like everything else here: a soft shade all around, a sharp highlight on top
  const shade = c.createRadialGradient(0, 0, 26, 0, 0, 66);
  shade.addColorStop(0, 'rgb(0 0 0 / 0.28)');
  shade.addColorStop(0.35, 'rgb(255 255 255 / 0.22)');
  shade.addColorStop(0.7, 'rgb(255 255 255 / 0.05)');
  shade.addColorStop(1, 'rgb(0 0 0 / 0.22)');
  c.fillStyle = shade;
  ring(63, 27, 3);
  c.fill();
  const sprinkles = ['#fff', '#ffe14d', '#4db8ff', '#ff5d8f', '#7be07b'];
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4;
    const r = 34 + 22 * dice(i + 5);
    const tilt = dice(i + 60) * 6;
    c.strokeStyle = sprinkles[i % sprinkles.length];
    c.beginPath();
    c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    c.lineTo(Math.cos(a) * r + Math.cos(tilt) * 7, Math.sin(a) * r + Math.sin(tilt) * 7);
    c.stroke();
  }
  c.strokeStyle = 'rgb(255 255 255 / 0.8)';
  c.lineWidth = 9;
  c.beginPath();
  c.arc(0, 0, 50, -2.5, -1.5);
  c.stroke();
  return canvas;
}

function drawSnowball(c: CanvasRenderingContext2D, width: number, height: number, { snowball, line }: Stage) {
  const r = mix(0.035, 0.2, snowball) * height;
  const x = mix(-0.1, 1.25, snowball) * width;
  const y = height - line(clamp(x, 0, width)) - 10;
  // The track it leaves
  c.strokeStyle = 'rgb(120 175 215 / 0.45)';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-10, y + 1);
  c.lineTo(x, y + 1);
  c.stroke();

  c.save();
  c.translate(x, y - r);
  const white = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r);
  white.addColorStop(0, '#fff');
  white.addColorStop(0.6, '#e8f4fc');
  white.addColorStop(1, '#8fbddd');
  c.fillStyle = white;
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fill();
  c.clip();
  // Its lumps show that it rolls.
  c.rotate((x / Math.max(r, 1)) * 0.8);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const away = Math.sqrt((i + 0.5) / 14) * r * 0.92;
    const lump = r * (0.1 + 0.12 * dice(i + 11));
    for (const [shift, tone] of [[0.12, 'rgb(90 145 190 / 0.22)'], [0, 'rgb(246 251 255 / 0.6)']] as const) {
      c.fillStyle = tone;
      c.beginPath();
      c.ellipse(Math.cos(a) * away + lump * shift, Math.sin(a) * away + lump * shift, lump, lump * 0.75, a, 0, 7);
      c.fill();
    }
  }
  c.restore();
}

/** A black cat in a small sailing boat, seen against the sun */
function drawBoat(c: CanvasRenderingContext2D, width: number, height: number, time: number, { boat, line }: Stage) {
  const size = clamp(Math.min(width * 0.5, height * 0.5), 150, 480);
  const x = mix(-size, width + size, boat);
  const at = (offset: number) => line(clamp(x + offset, 0, width));
  const tilt = Math.atan2(at(-size * 0.25) - at(size * 0.25), size * 0.5) * 0.8;

  c.save();
  // The water in front hides the bottom of the hull.
  c.beginPath();
  c.moveTo(-10, -10);
  for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * width, height - line((i / 40) * width) + 1);
  c.lineTo(width + 10, -10);
  c.clip();

  c.translate(x, height - at(0) + size * 0.035);
  c.rotate(tilt + Math.sin(time * 1.1) * 0.02);
  c.scale(size / 200, size / 200);

  c.strokeStyle = '#2a1420';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(18, -20);
  c.lineTo(14, -178);
  c.stroke();
  const sail = c.createLinearGradient(-60, 0, 90, 0);
  sail.addColorStop(0, '#c2502e');
  sail.addColorStop(0.55, '#f39a4a');
  sail.addColorStop(1, '#ffd08a');
  c.fillStyle = sail;
  c.beginPath();
  c.moveTo(18, -174);
  c.bezierCurveTo(62, -146, 84, -92, 82, -44);
  c.bezierCurveTo(60, -50, 40, -50, 21, -44);
  c.closePath();
  c.fill();
  c.fillStyle = '#a8432b';
  c.beginPath();
  c.moveTo(11, -166);
  c.bezierCurveTo(-6, -130, -10, -90, -6, -48);
  c.quadraticCurveTo(4, -52, 14, -48);
  c.closePath();
  c.fill();

  c.fillStyle = '#3b1b22';
  c.beginPath();
  c.moveTo(-100, -36);
  c.quadraticCurveTo(0, -14, 104, -40);
  c.quadraticCurveTo(92, 12, 56, 20);
  c.lineTo(-58, 20);
  c.quadraticCurveTo(-92, 8, -100, -36);
  c.fill();
  c.strokeStyle = '#e8874a';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-100, -36);
  c.quadraticCurveTo(0, -14, 104, -40);
  c.stroke();

  // The cat, sitting at the back and looking ahead
  c.fillStyle = '#120b16';
  c.strokeStyle = '#120b16';
  c.lineCap = 'round';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(-72, -32);
  c.bezierCurveTo(-98, -40, -96, -70 + Math.sin(time * 1.7) * 6, -84, -82 + Math.sin(time * 1.7) * 8);
  c.stroke();
  c.beginPath();
  c.moveTo(-76, -26);
  c.bezierCurveTo(-82, -56, -66, -82, -48, -88);
  c.lineTo(-36, -84);
  c.bezierCurveTo(-32, -66, -34, -44, -34, -24);
  c.closePath();
  c.fill();
  c.beginPath();
  c.ellipse(-42, -97, 15, 13, 0, 0, 7);
  c.moveTo(-56, -101);
  c.lineTo(-54, -121);
  c.lineTo(-43, -109);
  c.moveTo(-41, -109);
  c.lineTo(-31, -121);
  c.lineTo(-28, -101);
  c.fill();
  c.fillStyle = '#ffd24a';
  const blink = Math.sin(time * 0.9) > 0.985 ? 0.15 : 1;
  c.beginPath();
  c.ellipse(-44, -98, 2.8, 3.8 * blink, 0, 0, 7);
  c.ellipse(-33, -98, 2.4, 3.8 * blink, 0, 0, 7);
  c.fill();
  c.restore();
}
