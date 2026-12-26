import { WEAR, type Paint, type Ramp } from './wear';
import { FACES, HATS, INK, type Mood } from './heads';
import { BLOWS, CAST, type Man } from './rules';

/**
 * Draws a fighter pixel by pixel: a skeleton gives the pose, and each limb is a rounded
 * stick, shaded and outlined on its own. No picture to load, and every year wears its clothes.
 */

export const BOX = 176;
/** Where the feet stand in the box */
export const FEET = { x: BOX / 2, y: 158 };

type Pair = [upper: number, lower: number];
/** Angles in degrees: 0 hangs down, 90 points forward, 180 points up. */
export interface Pose {
  /** The whole body, around the hips */
  turn: number;
  lean: number;
  head: number;
  front: Pair;
  back: Pair;
  legFront: Pair;
  legBack: Pair;
  /** The front foot: 90 lies flat */
  foot: number;
}

const STANCE: Pose = { turn: 0, lean: 7, head: 0, front: [22, 132], back: [58, 142], legFront: [36, -4], legBack: [-10, -42], foot: 90 };
const pose = (more: Partial<Pose>): Pose => ({ ...STANCE, ...more });
const wave = (t: number, length: number) => Math.sin((t / length) * Math.PI * 2);

const POSES = {
  crouch: pose({ lean: 20, head: -8, legFront: [82, -14], legBack: [34, -72], front: [30, 135], back: [50, 140] }),
  jump: pose({ lean: 12, legFront: [74, -12], legBack: [28, -48], front: [40, 120], back: [-30, 40] }),
  punch: pose({ lean: 17, head: -6, front: [84, 92], back: [-28, 96], legFront: [40, 6], legBack: [-32, -40] }),
  load: pose({ lean: 0, front: [-32, 92], back: [44, 128] }),
  kick: pose({ lean: -24, head: 12, front: [-34, 40], back: [30, 118], legFront: [97, 96], legBack: [-8, -14], foot: 175 }),
  loadKick: pose({ lean: -8, legFront: [92, 6], legBack: [-6, -14], front: [10, 100] }),
  sweep: pose({ lean: -6, head: 6, front: [-40, 20], back: [40, 120], legFront: [86, 90], legBack: [66, -76], foot: 160 }),
  uppercut: pose({ lean: -6, head: -14, front: [166, 176], back: [-20, 70], legFront: [30, 8], legBack: [-14, -20] }),
  dive: pose({ lean: -16, head: 8, front: [-40, 30], back: [40, 110], legFront: [58, 62], legBack: [66, -46], foot: 140 }),
  block: pose({ lean: -7, head: 10, front: [46, 164], back: [62, 168], legFront: [30, 6], legBack: [-20, -34] }),
  hurt: pose({ lean: -26, head: -22, front: [24, 60], back: [-10, 30], legFront: [24, 2], legBack: [-20, -30] }),
  fall: pose({ turn: 58, lean: -14, head: -16, front: [120, 140], back: [90, 120], legFront: [62, 30], legBack: [38, 10] }),
  down: pose({ turn: 90, lean: 0, head: 0, front: [150, 165], back: [30, 10], legFront: [4, -2], legBack: [26, -24] }),
  asleep: pose({ lean: 15, head: 30, front: [4, 8], back: [8, 14], legFront: [14, -2], legBack: [-6, -12] }),
  cheer: pose({ lean: -4, head: -10, front: [160, 184], back: [156, 178], legFront: [12, 4], legBack: [-12, -8] }),
  proud: pose({ lean: -4, head: -4, front: [-24, 66], back: [160, 186], legFront: [16, 4], legBack: [-14, -8] }),
  push: pose({ lean: 18, head: -4, front: [84, 90], back: [92, 92], legFront: [44, 6], legBack: [-32, -44] }),
  gather: pose({ lean: -8, head: 4, front: [-40, 34], back: [-28, 44], legFront: [34, 0], legBack: [-10, -30] }),
  hang: pose({ lean: 0, head: -16, front: [174, 178], back: [176, 180], legFront: [20, -30], legBack: [6, -44] }),
  slam: pose({ lean: 46, head: -20, front: [30, 14], back: [44, 26], legFront: [84, -10], legBack: [30, -70] }),
};

const walk = (phase: number): Pose => {
  const swing = Math.sin(phase);
  const lift = Math.cos(phase);
  return pose({
    legFront: [6 + swing * 27, 0 + swing * 20 - Math.max(0, lift) * 34],
    legBack: [2 - swing * 27, -4 - swing * 20 - Math.max(0, -lift) * 34],
    front: [22 + swing * 7, 130], back: [56 - swing * 7, 140],
  });
};
const sprint = (phase: number): Pose => {
  const swing = Math.sin(phase);
  const lift = Math.cos(phase);
  return pose({
    lean: 26, head: -12,
    legFront: [18 + swing * 52, -14 + swing * 40 - Math.max(0, lift) * 60],
    legBack: [18 - swing * 52, -14 - swing * 40 - Math.max(0, -lift) * 60],
    front: [-swing * 62, 70 - swing * 50], back: [swing * 62, 70 + swing * 50],
  });
};

/** The pose a fighter goes to, and how fast: 1 is right away. */
export function poseOf(man: Man, time: number): [Pose, number] {
  const { state, t, attack } = man;
  switch (state) {
    case 'walk':
      return [walk(t * 0.19 * man.traits.speed * 0.6 + 0.6), 0.5];
    case 'back':
      return [walk(-t * 0.19 * man.traits.speed * 0.5), 0.5];
    case 'crouch':
      return [POSES.crouch, 0.4];
    case 'jump':
      return [POSES.jump, 0.3];
    case 'attack': {
      const { start, active } = BLOWS[attack!];
      if (attack === 'dive') return [POSES.dive, 0.5];
      if (t < start - 2) return [attack === 'punch' ? POSES.load : attack === 'kick' ? POSES.loadKick : POSES.crouch, 0.6];
      if (t < start + active + 3) return [POSES[attack!], 0.75];
      return [attack === 'sweep' ? POSES.crouch : POSES.load, 0.22];
    }
    case 'special': {
      if (man.kind === 'run') return t < CAST - 8 ? [POSES.gather, 0.4] : t < 52 ? [sprint(t * 0.5), 0.7] : [POSES.hurt, 0.2];
      if (man.kind === 'slam') return t < 12 ? [POSES.crouch, 0.4] : man.y > 0 ? [POSES.hang, 0.35] : [POSES.slam, 0.8];
      if (man.kind === 'coins') return [t < 12 ? POSES.gather : POSES.proud, 0.3];
      if (man.kind === 'crows') return [t < 12 ? POSES.gather : POSES.cheer, 0.3];
      if (man.kind === 'beers') return [(t - CAST + 6) % 11 < 5 && t > CAST - 7 && t < 46 ? POSES.punch : POSES.load, 0.55];
      return t < CAST - 5 ? [POSES.gather, 0.35] : [POSES.push, 0.6];
    }
    case 'block':
      return [POSES.block, 0.7];
    case 'hurt':
      return [POSES.hurt, t < 5 ? 0.7 : 0.1];
    case 'fall':
      return [POSES.fall, 0.3];
    case 'down':
    case 'out':
      return [POSES.down, 0.6];
    case 'rise':
      return [POSES.crouch, 0.25];
    case 'asleep':
      return [{ ...POSES.asleep, lean: 15 + wave(time, 90) * 3 }, 0.12];
    case 'win':
      if (man.fighter.special.kind === 'sleep') return [POSES.asleep, 0.1];
      return [man.fighter.year % 2 ? POSES.proud : { ...POSES.cheer, front: [160 + wave(t, 24) * 12, 184], back: [156 - wave(t, 24) * 12, 178] }, 0.2];
    default: {
      const breath = wave(time + man.side * 30, 74);
      return [{ ...STANCE, lean: 7 + breath * 2.4, front: [22 + breath * 5, 132 + breath * 4], back: [58 + breath * 4, 142], legFront: [36 + breath * 2, -4 - breath], legBack: [-10 + breath, -42 - breath * 2] }, 0.3];
    }
  }
}

const moodOf = ({ state, t, kind }: Man): Mood =>
  state === 'asleep' || state === 'out' || state === 'down' || (state === 'win' && kind === 'sleep')
    ? 'shut'
    : state === 'hurt' || state === 'fall'
      ? 'hurt'
      : state === 'attack' || state === 'special' || (state === 'win' && t % 60 < 40)
        ? 'shout'
        : 'calm';

const lerpPair = (a: Pair, b: Pair, t: number): Pair => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const blend = (a: Pose, b: Pose, t: number): Pose => ({
  turn: a.turn + (b.turn - a.turn) * t,
  lean: a.lean + (b.lean - a.lean) * t,
  head: a.head + (b.head - a.head) * t,
  foot: a.foot + (b.foot - a.foot) * t,
  front: lerpPair(a.front, b.front, t),
  back: lerpPair(a.back, b.back, t),
  legFront: lerpPair(a.legFront, b.legFront, t),
  legBack: lerpPair(a.legBack, b.legBack, t),
});

type Point = [x: number, y: number];
const RAD = Math.PI / 180;
const from = ([x, y]: Point, angle: number, length: number): Point => [x + Math.sin(angle * RAD) * length, y + Math.cos(angle * RAD) * length];

const rgb = (hex: string) => {
  const value = parseInt(hex.slice(1), 16);
  return (255 << 24) | ((value & 255) << 16) | (value & 0xff00) | (value >> 16);
};
const cache = new Map<string, number>();
const colorOf = (hex: string) => {
  let color = cache.get(hex);
  if (color === undefined) cache.set(hex, (color = rgb(hex)));
  return color;
};

export function createBody() {
  const picture = document.createElement('canvas');
  picture.width = picture.height = BOX;
  const pen = picture.getContext('2d')!;
  const image = pen.createImageData(BOX, BOX);
  const pixels = new Uint32Array(image.data.buffer);
  let current: Pose | undefined;
  /** Light comes from the same side whatever way the body looks */
  let light = -0.55;
  let edge = colorOf(INK);

  const put = (x: number, y: number, color: number) => {
    if (x >= 0 && y >= 0 && x < BOX && y < BOX) pixels[y * BOX + x] = color;
  };

  /** A rounded stick from a to b. `paint` picks the colors, from -1 to 1 across and 0 to 1 along. */
  function stick([ax, ay]: Point, ar: number, [bx, by]: Point, br: number, paint: Paint) {
    const most = Math.max(ar, br) + 2;
    const dx = bx - ax;
    const dy = by - ay;
    const long = dx * dx + dy * dy || 1;
    const size = Math.sqrt(long);
    for (let y = Math.floor(Math.min(ay, by) - most); y <= Math.max(ay, by) + most; y++) {
      for (let x = Math.floor(Math.min(ax, bx) - most); x <= Math.max(ax, bx) + most; x++) {
        const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long));
        const nx = x - ax - dx * along;
        const ny = y - ay - dy * along;
        const far = Math.hypot(nx, ny);
        const radius = ar + (br - ar) * along;
        if (far > radius + 1) continue;
        if (far > radius) {
          put(x, y, edge);
          continue;
        }
        const ramp = typeof paint === 'function' ? paint(((x - ax) * dy - (y - ay) * dx) / size / radius, along) : paint;
        const lit = (nx * light - ny * 0.75) / radius;
        put(x, y, colorOf(lit > 0.38 ? ramp[2] : lit < -0.34 ? ramp[0] : ramp[1]));
      }
    }
  }

  /** A sprite turned around a point of it, which lands on `at` */
  function stamp(rows: string[], [px, py]: Point, [x0, y0]: Point, angle: number, inks: Record<string, string>) {
    const cos = Math.cos(angle * RAD);
    const sin = Math.sin(angle * RAD);
    const reach = 34;
    for (let y = -reach; y <= reach; y++) {
      for (let x = -reach; x <= reach; x++) {
        const letter = rows[Math.round(-x * sin + y * cos + py)]?.[Math.round(x * cos + y * sin + px)];
        if (!letter || letter === '.' || letter === ' ') continue;
        put(Math.round(x0 + x), Math.round(y0 + y), letter === 'k' ? edge : colorOf(inks[letter] ?? '#ff00ff'));
      }
    }
  }

  function draw(shape: Pose, year: number, mood: Mood, face: 1 | -1, other: boolean, time: number) {
    pixels.fill(0);
    light = -0.55 * face;
    const wear = WEAR[year] ?? WEAR[0];
    edge = colorOf(wear.edge ?? INK);
    // Twice the same year: the second one has its colors the other way round.
    const swap = (ramp: Ramp): Ramp => (other ? (ramp.map((hex) => `#${hex.slice(5, 7)}${hex.slice(3, 5)}${hex.slice(1, 3)}`) as Ramp) : ramp);
    const dress = (paint: Paint): Paint => (!other ? paint : typeof paint === 'function' ? (u, v) => swap(paint(u, v)) : swap(paint));
    const top = dress(wear.top);
    const sleeve = dress(wear.sleeve ?? wear.top);
    const legs = dress(wear.legs);
    const shoes = dress(wear.shoes);
    const { skin } = wear;

    const spin = shape.turn;
    const limb = (start: Point, [a, b]: Pair, one: number, two: number): [Point, Point] => {
      const middle = from(start, a + spin, one);
      return [middle, from(middle, b + spin, two)];
    };
    // The hips are put at 0, then the lowest point of the body on the ground.
    const hips: Point = [0, 0];
    const spine = 180 - shape.lean + spin;
    const chest = from(hips, spine, 23);
    const neck = from(chest, spine, 9);
    const across = from([0, 0], spine - 90, 1);
    const shoulders: [Point, Point] = [
      [chest[0] - across[0] * 3, chest[1] - across[1] * 3 - 1],
      [chest[0] + across[0] * 5, chest[1] + across[1] * 5 - 1],
    ];
    const [elbow, hand] = limb(shoulders[0], shape.front, 15, 14);
    const [elbowBack, handBack] = limb(shoulders[1], shape.back, 15, 14);
    const [knee, ankle] = limb([hips[0] - 1, hips[1]], shape.legFront, 20, 20);
    const [kneeBack, ankleBack] = limb([hips[0] + 1, hips[1]], shape.legBack, 20, 20);
    const footOf = (at: Point, shin: number, angle: number) => from(at, Math.abs(shin) > 50 && angle === 90 ? shin + 80 + spin : angle + spin, 7);
    const toe = footOf(ankle, shape.legFront[1], shape.foot);
    const toeBack = footOf(ankleBack, shape.legBack[1], 90);
    const lowest = Math.max(ankle[1] + 4.5, ankleBack[1] + 4.5, toe[1] + 4, toeBack[1] + 4, hips[1] + 9, chest[1] + 10, neck[1] + 11, hand[1] + 4, kneeBack[1] + 6, knee[1] + 6);
    const down = FEET.y - lowest;
    const put2 = ([x, y]: Point): Point => [x + FEET.x, y + down];

    const [H, C, N] = [hips, chest, neck].map(put2);
    const arm = (shoulder: Point, joint: Point, end: Point) => {
      const [s, e, h] = [shoulder, joint, end].map(put2);
      stick(s, 5.6, e, 4.9, wear.bare ? skin : sleeve);
      stick(e, 4.6, h, 4, wear.short || wear.bare ? skin : sleeve);
      stick(h, 5.4, from(h, 90, 0.8), 5.2, wear.gloves ? dress(wear.gloves) : skin);
    };
    const leg = (start: Point, joint: Point, end: Point, tip: Point) => {
      const [s, k, a, f] = [start, joint, end, tip].map(put2);
      if (wear.shorts) {
        stick(k, 5, a, 4, skin);
        stick(s, 7.6, k, 5.2, skin);
        stick(s, 8, [s[0] + (k[0] - s[0]) * 0.62, s[1] + (k[1] - s[1]) * 0.62], 7, legs);
      } else {
        stick(s, 7.8, k, 6, legs);
        stick(k, 5.8, a, 4.8, legs);
      }
      stick(a, 4.4, f, 3.7, shoes);
    };

    arm(shoulders[1], elbowBack, handBack);
    wear.behind?.({ stick, from, chest: C, hips: H, neck: N, spine, time });
    leg([hips[0] + 1, hips[1]], kneeBack, ankleBack, toeBack);
    leg([hips[0] - 1, hips[1]], knee, ankle, toe);
    stick(C, 6, N, 4.5, skin);
    stick(C, 10.6, H, 8.4, top);
    wear.front?.({ stick, from, chest: C, hips: H, neck: N, spine, time });

    const tilt = -(spine - 180) * 0.35 + spin * 0.65 * -1 + shape.head;
    const at = from(N, spine, 1);
    const angle = spin ? -spine + 180 - shape.head * -1 : tilt;
    const inks = { ...wear.inks, s: skin[1], S: skin[0], l: skin[2] };
    stamp(FACES[mood], [8, 18], at, angle, inks);
    if (wear.hat) {
      const { rows, x, y } = HATS[wear.hat];
      stamp(rows, [8 - x, 18 - y], at, angle, inks);
    }
    arm(shoulders[0], elbow, hand);
    pen.putImageData(image, 0, 0);
    return { hand: put2(hand), head: at };
  }

  return {
    picture,
    draw,
    /** Moves the body one step closer to what the fighter does, and draws it. */
    follow(man: Man, time: number, other: boolean) {
      const [wanted, pace] = poseOf(man, time);
      current = current ? blend(current, wanted, pace) : wanted;
      return draw(current, man.fighter.year, moodOf(man), man.face, other, time);
    },
    reset: () => (current = undefined),
  };
}
export type Body = ReturnType<typeof createBody>;
export { STANCE, POSES };
