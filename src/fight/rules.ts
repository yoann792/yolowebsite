import { levelOf, type Fighter, type Kind, type Trait } from './roster';

/**
 * The rules of a fight, sixty steps a second, without a single pixel: the page draws
 * what is here, and a test can play thousands of rounds.
 */

/** The ground goes from 0 to WORLD */
export const WORLD = 560;
const WALL = 24;
const GRAVITY = 0.42;
export const ROUND = 60;
const ENERGY = 100;

export interface Input {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  punch: boolean;
  kick: boolean;
  special: boolean;
}
export const IDLE: Input = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };

export type State =
  | 'stand' | 'walk' | 'back' | 'crouch' | 'jump' | 'attack' | 'special' | 'block' | 'hurt' | 'fall' | 'down' | 'rise' | 'asleep' | 'out' | 'win';

interface Blow {
  /** Steps before it lands, while it does, and after */
  start: number;
  active: number;
  after: number;
  reach: number;
  /** From the ground, bottom and top */
  height: [number, number];
  damage: number;
  stun: number;
  push: number;
  /** Knocks down */
  fells?: boolean;
}

export const BLOWS = {
  punch: { start: 4, active: 3, after: 9, reach: 47, height: [44, 80], damage: 5, stun: 15, push: 2.2 },
  kick: { start: 8, active: 4, after: 14, reach: 60, height: [36, 78], damage: 8, stun: 19, push: 3.4 },
  sweep: { start: 7, active: 4, after: 18, reach: 58, height: [0, 22], damage: 7, stun: 20, push: 2, fells: true },
  uppercut: { start: 5, active: 6, after: 20, reach: 42, height: [44, 122], damage: 9, stun: 20, push: 2.2, fells: true },
  dive: { start: 4, active: 22, after: 0, reach: 44, height: [-14, 46], damage: 8, stun: 20, push: 2.6 },
} satisfies Record<string, Blow>;
export type Attack = keyof typeof BLOWS;

/** What each trait does, from its worst year to its best */
const SPREAD: Record<Trait, [worst: number, best: number]> = {
  life: [90, 112],
  speed: [1.5, 2.15],
  power: [0.9, 1.1],
  aim: [0.26, 0.03],
  wits: [0.8, 1.35],
};
const spread = (trait: Trait, level: number) => SPREAD[trait][0] + (SPREAD[trait][1] - SPREAD[trait][0]) * level;

export interface Man {
  fighter: Fighter;
  side: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 1 looks to the right */
  face: 1 | -1;
  state: State;
  /** Steps spent in this state, and how many it lasts when it ends by itself */
  t: number;
  lasts: number;
  attack?: Attack;
  /** This blow goes crooked: too much beer */
  hic: boolean;
  landed: boolean;
  /** Asked a little too early: kept for a few steps */
  wish?: 'punch' | 'kick' | 'special';
  wishFor: number;
  life: number;
  full: number;
  energy: number;
  /** Blows received in a row */
  combo: number;
  /** Steps left of somebody else's beer */
  drunk: number;
  /** Steps during which nothing touches him */
  safe: number;
  /** What the special move is this time */
  kind: Kind;
  traits: { speed: number; power: number; aim: number; wits: number };
  before: Input;
}

export interface Shot {
  kind: Kind;
  owner: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  t: number;
  size: number;
  damage: number;
  hits: number;
  /** Steps before it can hit again */
  rest: number;
  /** Told apart from its sisters */
  index: number;
  gone?: boolean;
}

export type Event =
  | { type: 'hit' | 'block' | 'heavy'; x: number; y: number; damage: number }
  | { type: 'hic' | 'swing' | 'jump' | 'land' | 'special' | 'out' | 'asleep'; x: number; y: number; side: 0 | 1 };

export interface Fight {
  men: [Man, Man];
  shots: Shot[];
  /** Everything stands still for a few steps when a blow lands */
  freeze: number;
  /** The one whose special move is starting stops the clock */
  flash: number;
  time: number;
  /** Rounds won */
  score: [number, number];
  round: number;
  phase: 'intro' | 'fight' | 'over' | 'done';
  t: number;
  winner?: 0 | 1;
  perfect?: boolean;
  events: Event[];
  random: () => number;
}

const KINDS: Kind[] = ['plane', 'run', 'beers', 'slam', 'truck', 'snowball', 'coins', 'sleep', 'bill', 'crows', 'music'];

function createMan(fighter: Fighter, side: 0 | 1, random: () => number): Man {
  const level = (trait: Trait) => (fighter.year ? levelOf(fighter.year, trait) : 0.35 + random() * 0.6);
  const full = spread('life', level('life'));
  return {
    fighter, side, x: 0, y: 0, vx: 0, vy: 0, face: 1, state: 'stand', t: 0, lasts: 0, hic: false, landed: false, wishFor: 0,
    life: full, full, energy: 40, combo: 0, drunk: 0, safe: 0, kind: fighter.special.kind,
    traits: {
      speed: spread('speed', level('speed')),
      power: spread('power', level('power')),
      aim: spread('aim', level('aim')),
      wits: spread('wits', level('wits')),
    },
    before: IDLE,
  };
}

export function createFight(one: Fighter, two: Fighter, random = Math.random): Fight {
  const fight: Fight = {
    men: [createMan(one, 0, random), createMan(two, 1, random)],
    shots: [], freeze: 0, flash: 0, time: ROUND * 60, score: [0, 0], round: 0, phase: 'intro', t: 0, events: [], random,
  };
  nextRound(fight);
  return fight;
}

function nextRound(fight: Fight) {
  fight.round++;
  fight.phase = 'intro';
  fight.t = 0;
  fight.time = ROUND * 60;
  fight.shots = [];
  fight.winner = undefined;
  fight.perfect = false;
  fight.men.forEach((man, side) => {
    Object.assign(man, {
      x: WORLD / 2 + (side ? 74 : -74), y: 0, vx: 0, vy: 0, face: side ? -1 : 1, life: man.full, combo: 0, drunk: 0, safe: 0,
      hic: false, wish: undefined, attack: undefined,
    });
    enter(man, 'stand');
  });
}

function enter(man: Man, state: State, lasts = 0) {
  man.state = state;
  man.t = 0;
  man.lasts = lasts;
}

const isFree = ({ state }: Man) => state === 'stand' || state === 'walk' || state === 'back' || state === 'crouch';
/** Still in the game: can be hit */
export const isUp = (man: Man) => !man.safe && !['fall', 'down', 'rise', 'out', 'win'].includes(man.state);
export const heightOf = ({ state }: Man) => (state === 'crouch' ? 56 : 84);

const gain = (man: Man, energy: number) => (man.energy = Math.min(ENERGY, man.energy + energy * man.traits.wits));

function strike(fight: Fight, man: Man, attack: Attack) {
  const blow = BLOWS[attack];
  man.attack = attack;
  man.landed = false;
  man.hic = fight.random() < (man.drunk ? Math.max(0.55, man.traits.aim) : man.traits.aim);
  enter(man, 'attack', blow.start + blow.active + blow.after + (man.hic ? 7 : 0));
  if (attack !== 'dive') man.vx = man.hic ? -man.face * 0.8 : man.face * 0.7;
  fight.events.push({ type: man.hic ? 'hic' : 'swing', x: man.x, y: man.y + 96, side: man.side });
}

/** How long the special moves last, and when they leave the hands */
export const CAST = 22;
const CASTING: Record<Kind, number> = {
  plane: 44, run: 62, beers: 56, slam: 66, truck: 46, snowball: 46, coins: 60, sleep: 54, bill: 64, crows: 52, music: 60, anything: 50,
};

function cast(fight: Fight, man: Man) {
  man.energy = 0;
  man.kind = man.fighter.special.kind === 'anything' ? KINDS[Math.floor(fight.random() * KINDS.length)] : man.fighter.special.kind;
  man.landed = false;
  man.vx = 0;
  enter(man, 'special', CASTING[man.kind]);
  fight.flash = 34;
  fight.events.push({ type: 'special', x: man.x, y: 60, side: man.side });
}

/** What leaves the hands during a special move, step by step */
function perform(fight: Fight, man: Man) {
  const { t, face, x } = man;
  const shoot = (shot: Partial<Shot>) =>
    fight.shots.push({
      kind: man.kind, owner: man.side, face, x: x + face * 26, y: 54, vx: 0, vy: 0, t: 0, size: 12, damage: 10, hits: 1, rest: 0, index: 0, ...shot,
    });
  const at = (step: number) => t === step;
  switch (man.kind) {
    case 'plane':
      if (at(CAST)) shoot({ x: x - face * 120, y: 58, vx: face * 5.2, size: 17, damage: 17 });
      break;
    case 'run':
      if (t >= CAST - 8 && t < 52) {
        man.vx = face * 5.4;
        if (t % 8 === 0) man.landed = false;
      }
      break;
    case 'beers':
      [0, 1, 2].forEach((index) => at(CAST - 6 + index * 11) && shoot({ index, y: 78, vx: face * (2.1 + index * 0.95), vy: 4.4, size: 11, damage: 11.5 }));
      break;
    case 'slam':
      if (at(12)) man.vy = 8.6;
      if (at(12)) man.y = 1;
      if (t > 12 && man.y <= 0 && !man.landed) {
        man.landed = true;
        for (const way of [1, -1] as const) shoot({ x: x + way * 12, y: 9, face: way, vx: way * 4.6, size: 15, damage: 19, index: way });
      }
      break;
    case 'truck':
      if (at(CAST)) shoot({ x: x - face * 150, y: 27, vx: face * 4.3, size: 30, damage: 16 });
      break;
    case 'snowball':
      if (at(CAST)) shoot({ y: 14, vx: face * 3.1, size: 9, damage: 12 });
      break;
    case 'coins': {
      const target = fight.men[1 - man.side].x;
      if (t >= CAST && t < CAST + 30 && (t - CAST) % 5 === 0) {
        const index = (t - CAST) / 5;
        shoot({ index, x: target + [0, -22, 20, -8, 26, 6][index % 6], y: 200, vy: -7, size: 11, damage: 7.5 });
      }
      break;
    }
    case 'sleep':
      if (at(CAST)) {
        shoot({ y: 56, vx: face * 2.7, size: 14, damage: 4 });
        man.life = Math.min(man.full, man.life + 5);
      }
      break;
    case 'bill':
      if (at(CAST - 4)) shoot({ x: x + face * 22, y: 56, size: 10, damage: 8, hits: 3 });
      break;
    case 'crows':
      if (t >= CAST - 6 && t < CAST + 19 && (t - CAST + 6) % 5 === 0) {
        const index = (t - CAST + 6) / 5;
        shoot({ index, x: x - face * 50, y: 90 + (index % 3) * 16, vx: face * 3.4, size: 11, damage: 10 });
      }
      break;
    case 'music':
      [0, 1, 2, 3].forEach((index) => at(CAST - 6 + index * 9) && shoot({ index, y: 52, vx: face * 4, size: 13, damage: 6.4 }));
      break;
  }
}

/** Gives a blow, or lets it be blocked. Tells if it was felt. */
function hurt(fight: Fight, from: Man, to: Man, blow: { damage: number; stun: number; push: number; fells?: boolean }, x: number, y: number, special = false) {
  const away = to.x === from.x ? from.face : ((Math.sign(to.x - from.x) || 1) as number);
  const guard = to.state === 'block' || (to.y <= 0 && (to.state === 'back' || (to.state === 'crouch' && holdsBack(to))));
  if (guard) {
    const damage = blow.damage * (special ? 0.25 : 0.12);
    to.life = Math.max(1, to.life - damage);
    to.vx = away * blow.push;
    from.vx = -away * 1.3;
    enter(to, 'block', 13);
    gain(to, 3);
    gain(from, 3);
    fight.freeze = 4;
    fight.events.push({ type: 'block', x, y, damage });
    return false;
  }
  to.combo++;
  // The more blows in a row, the less each one hurts.
  const damage = blow.damage * from.traits.power * Math.max(0.4, 1 - (to.combo - 1) * 0.14);
  to.life = Math.max(0, to.life - damage);
  to.vx = away * blow.push;
  to.face = -away as 1 | -1;
  to.hic = false;
  gain(from, special ? 0 : damage * 1.9);
  gain(to, damage * 1.5);
  const heavy = damage > 7.5 || !!blow.fells;
  fight.freeze = heavy ? 9 : 6;
  fight.events.push({ type: heavy ? 'heavy' : 'hit', x, y, damage });
  if (to.life <= 0 || blow.fells || to.y > 0 || to.combo >= 6) {
    to.vy = 4.4;
    to.y = Math.max(to.y, 1);
    to.vx = away * Math.max(2.4, blow.push);
    enter(to, 'fall');
    if (to.life <= 0) fight.events.push({ type: 'out', x: to.x, y: 50, side: to.side });
  } else enter(to, 'hurt', blow.stun);
  return true;
}

const holdsBack = (man: Man) => (man.face > 0 ? man.before.left : man.before.right) && !(man.before.left && man.before.right);

function control(fight: Fight, man: Man, input: Input) {
  const press = (key: 'punch' | 'kick' | 'special') => input[key] && !man.before[key];
  for (const key of ['punch', 'kick', 'special'] as const) {
    if (press(key)) {
      man.wish = key;
      man.wishFor = 9;
    }
  }
  if (man.wishFor && !--man.wishFor) man.wish = undefined;

  const { wish } = man;
  const act = (attack: Attack) => {
    man.wish = undefined;
    strike(fight, man, attack);
  };

  if (man.state === 'jump') {
    if (wish === 'punch' || wish === 'kick') act('dive');
    return;
  }
  // A punch that lands can go on with another blow, or with the special move.
  const chain = man.state === 'attack' && man.landed && man.attack === 'punch' && man.t > BLOWS.punch.start + 3;
  if (!isFree(man) && !chain) return;

  if (wish === 'special') {
    if (man.energy >= ENERGY) {
      man.wish = undefined;
      return cast(fight, man);
    }
    if (press('special')) man.wish = undefined;
  }
  if (wish === 'punch') return act(input.down ? 'uppercut' : 'punch');
  if (wish === 'kick') return act(input.down ? 'sweep' : 'kick');
  if (chain) return;

  const way = Number(input.right) - Number(input.left);
  if (input.up) {
    man.vy = 7.1;
    man.y = 0.1;
    man.vx = way * (man.traits.speed + 0.75);
    fight.events.push({ type: 'jump', x: man.x, y: 0, side: man.side });
    return enter(man, 'jump');
  }
  const wanted: State = input.down ? 'crouch' : !way ? 'stand' : way === man.face ? 'walk' : 'back';
  if (wanted !== man.state) enter(man, wanted);
  man.vx = wanted === 'walk' ? way * man.traits.speed : wanted === 'back' ? way * man.traits.speed * 0.78 : 0;
}

function move(fight: Fight, man: Man) {
  const flies = man.y > 0;
  man.x += man.vx;
  if (flies) {
    man.y += man.vy;
    man.vy -= GRAVITY;
    if (man.y <= 0) {
      man.y = 0;
      man.vy = 0;
      if (man.state === 'fall') {
        man.vx *= 0.4;
        enter(man, man.life > 0 ? 'down' : 'out', 26);
        fight.events.push({ type: 'land', x: man.x, y: 0, side: man.side });
      } else if (man.state !== 'special') {
        man.vx = 0;
        fight.events.push({ type: 'land', x: man.x, y: 0, side: man.side });
        enter(man, 'stand');
      }
    }
  } else if (!isFree(man) && !(man.state === 'special' && man.kind === 'run')) man.vx *= 0.86;
  man.x = Math.max(WALL, Math.min(WORLD - WALL, man.x));

  man.t++;
  if (man.safe) man.safe--;
  if (man.drunk) man.drunk--;
  if (man.lasts && man.t >= man.lasts && man.y <= 0) {
    if (man.state === 'down') enter(man, 'rise', 16);
    else if (man.state === 'rise') {
      man.combo = 0;
      man.safe = 14;
      enter(man, 'stand');
    } else if (man.state !== 'out') {
      if (man.state !== 'block') man.combo = 0;
      man.attack = undefined;
      man.hic = false;
      enter(man, 'stand');
    }
  }
}

function fly(fight: Fight, shot: Shot) {
  const from = fight.men[shot.owner];
  const to = fight.men[1 - shot.owner];
  shot.t++;
  if (shot.rest) shot.rest--;
  shot.x += shot.vx;
  shot.y += shot.vy;
  let push = 3;
  switch (shot.kind) {
    case 'beers':
      shot.vy -= 0.21;
      if (shot.y < 6) shot.gone = true;
      break;
    case 'slam':
      if (shot.t > 34) shot.gone = true;
      break;
    case 'snowball':
      shot.size = Math.min(27, 9 + shot.t * 0.2);
      shot.y = shot.size;
      shot.damage = Math.min(25, 12 + shot.t * 0.16);
      break;
    case 'coins':
      shot.vy = Math.max(-9, shot.vy - 0.12);
      if (shot.y < 5) shot.gone = true;
      break;
    case 'crows': {
      const aim = to.y + (to.state === 'crouch' ? 34 : 56) + ((shot.index % 3) - 1) * 8;
      if (Math.sign(to.x - shot.x) === shot.face) shot.y += Math.max(-1.7, Math.min(1.7, (aim - shot.y) * 0.06));
      break;
    }
    case 'music':
      shot.size = Math.min(22, 13 + shot.t * 0.15);
      break;
    case 'bill':
      // It stays in the hand, and unrolls.
      shot.x = from.x + from.face * 22;
      if (shot.t > 40 || from.state !== 'special') shot.gone = true;
      break;
  }
  if (shot.x < -170 || shot.x > WORLD + 170 || shot.y < -40) shot.gone = true;
  if (shot.gone || shot.rest || !isUp(to)) return;

  const tall = heightOf(to);
  const reach = shot.kind === 'bill' ? billLength(shot) : 0;
  const near =
    shot.kind === 'bill'
      ? (to.x - shot.x) * shot.face > -6 && (to.x - shot.x) * shot.face < reach + 10
      : Math.abs(to.x - shot.x) < shot.size + 11;
  // Crouching is enough to let pass what flies at the height of the head.
  if (!near || shot.y + shot.size * 0.7 < to.y || shot.y - shot.size * 0.7 > to.y + tall) return;

  if (shot.kind === 'bill') push = 0.6;
  const felt = hurt(fight, from, to, {
    damage: shot.damage, stun: shot.kind === 'bill' ? 26 : 20, push,
    fells: ['plane', 'truck', 'snowball', 'slam'].includes(shot.kind) || (shot.kind === 'bill' && shot.hits === 1),
  }, shot.kind === 'bill' ? to.x : (shot.x + to.x) / 2, Math.max(20, Math.min(shot.y, 80)), true);
  if (felt && to.life > 0) {
    if (shot.kind === 'beers') to.drunk = 420;
    if (shot.kind === 'sleep' && to.y <= 0) {
      enter(to, 'asleep', 70);
      fight.events.push({ type: 'asleep', x: to.x, y: 90, side: to.side });
    }
  }
  shot.hits--;
  shot.rest = 10;
  if (!shot.hits) {
    // The big ones go on their way.
    if (shot.kind === 'plane' || shot.kind === 'truck') shot.rest = 999;
    else if (shot.kind !== 'bill') shot.gone = true;
    else shot.rest = 999;
  }
}

export const billLength = ({ t }: Shot) => Math.min(168, t * 13);

function clash(fight: Fight, man: Man, other: Man) {
  if (!isUp(other) || man.landed) return;
  if (man.state === 'special' && man.kind === 'run' && man.t >= CAST - 8 && man.t < 52) {
    if (Math.abs(other.x - man.x) > 34 || other.y > 66) return;
    man.landed = true;
    const last = man.t >= 44 || other.combo >= 3;
    hurt(fight, man, other, { damage: 6.6, stun: 22, push: 4.6, fells: last }, (man.x + other.x) / 2, 56, true);
    return;
  }
  if (man.state !== 'attack' || !man.attack) return;
  const blow: Blow = BLOWS[man.attack];
  if (man.t < blow.start || man.t >= blow.start + blow.active) return;
  const distance = (other.x - man.x) * man.face;
  const reach = blow.reach + 10 - (man.hic ? 17 : 0);
  if (distance < -12 || distance > reach) return;
  const [bottom, top] = blow.height;
  if (man.y + top < other.y || man.y + bottom > other.y + heightOf(other)) return;
  man.landed = true;
  // A crooked blow seldom lands. When it does, nobody saw it coming.
  hurt(fight, man, other, man.hic ? { ...blow, damage: blow.damage * 1.5 } : blow, other.x - man.face * 12, man.y + (bottom + top) / 2);
}

/** The two never stand in each other. */
function part([one, two]: [Man, Man]) {
  if (one.state === 'out' || two.state === 'out' || Math.abs(one.y - two.y) > 60) return;
  if ([one, two].some(({ state }) => state === 'down' || state === 'fall')) return;
  const gap = two.x - one.x;
  const missing = 30 - Math.abs(gap);
  if (missing <= 0) return;
  const way = Math.sign(gap) || 1;
  one.x -= (way * missing) / 2;
  two.x += (way * missing) / 2;
  for (const man of [one, two]) {
    const inside = Math.max(WALL, Math.min(WORLD - WALL, man.x));
    const other = man === one ? two : one;
    other.x += inside - man.x;
    man.x = inside;
  }
}

/** Plays one sixtieth of a second. */
export function step(fight: Fight, inputs: [Input, Input]) {
  fight.events.length = 0;
  const { men } = fight;
  fight.t++;

  if (fight.phase === 'done') {
    men.forEach((man) => man.t++);
    return;
  }
  if (fight.phase === 'intro') {
    men.forEach((man) => man.t++);
    men.forEach((man, side) => (man.before = inputs[side]));
    if (fight.t >= 130) {
      fight.phase = 'fight';
      fight.t = 0;
    }
    return;
  }

  if (fight.flash) {
    fight.flash--;
    return;
  }
  if (fight.freeze) {
    fight.freeze--;
    // What is pressed during the pause is not lost.
    men.forEach((man, side) => {
      for (const key of ['punch', 'kick', 'special'] as const) {
        if (inputs[side][key] && !man.before[key]) {
          man.wish = key;
          man.wishFor = 9;
        }
      }
      man.before = inputs[side];
    });
    return;
  }

  const playing = fight.phase === 'fight';
  men.forEach((man, side) => {
    const other = men[1 - side];
    if (isFree(man) && other.x !== man.x) man.face = other.x > man.x ? 1 : -1;
    const input = playing ? inputs[side] : IDLE;
    control(fight, man, input);
    man.before = input;
    if (playing) gain(man, 0.045);
    if (man.state === 'special') perform(fight, man);
  });
  men.forEach((man) => move(fight, man));
  part(men);
  // Both can land at the same time. The order changes, so that nobody has the last word.
  const order = fight.t % 2 ? [0, 1] : [1, 0];
  if (playing) for (const side of order) clash(fight, men[side], men[1 - side]);
  for (const shot of fight.shots) if (playing || fight.phase === 'over') fly(fight, shot);
  fight.shots = fight.shots.filter(({ gone }) => !gone);

  if (playing) {
    fight.time--;
    const out = men.map(({ life }) => life <= 0);
    if (out[0] || out[1] || fight.time <= 0) {
      const share = men.map(({ life, full }) => life / full);
      const winner = out[0] && out[1] ? undefined : share[0] === share[1] ? undefined : share[0] > share[1] ? 0 : 1;
      fight.phase = 'over';
      fight.t = 0;
      fight.winner = winner;
      fight.shots = [];
      if (winner !== undefined) {
        fight.score[winner]++;
        fight.perfect = share[winner] >= 0.999;
      }
      fight.freeze = 26;
    }
  } else {
    if (fight.winner !== undefined) {
      const man = men[fight.winner];
      if (fight.t > 50 && isFree(man)) enter(man, 'win');
    }
    if (fight.t >= 210) {
      if (Math.max(...fight.score) >= 2 || (fight.round >= 4 && fight.score[0] !== fight.score[1])) {
        fight.phase = 'done';
        fight.winner = fight.score[0] > fight.score[1] ? 0 : 1;
      } else nextRound(fight);
    }
  }
}
