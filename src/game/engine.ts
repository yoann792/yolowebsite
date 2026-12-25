// Game rules only: no DOM, no drawing. The hero runs alone, the visitor only makes them jump.
// Distances are pixels of the small screen, heights go up from the ground.

export type Phase = 'title' | 'playing' | 'growing' | 'arriving' | 'leaping' | 'won';
export type Sound = 'jump' | 'coin' | 'stomp' | 'hurt' | 'block' | 'grow' | 'win';

export const HERO = { width: 10, height: 22 };
export const BLOCK = 16;
/** Height of the bottom of the blocks: any jump under them hits. */
export const ROW = 42;
/** Where the hero stands on the screen */
const LEAD = 46;

const SPEED = 74;
const GRAVITY = 620;
const JUMP = 225;
/** A press slightly too early still counts. */
const BUFFER = 0.16;

export interface Coin {
  x: number;
  y: number;
}
export interface Snail {
  x: number;
  /** Seconds since it was stomped */
  flat: number;
}
/** Two bricks around a box that holds the mushroom */
export interface Row {
  x: number;
  /** Seconds since it was hit */
  hit: number;
}
export interface Mushroom {
  x: number;
  y: number;
  speed: number;
  /** Seconds since it left the box */
  age: number;
  landed: boolean;
}
export interface Spark {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number;
  kind: 'star' | 'dust';
}

export class Game {
  phase: Phase = 'title';
  phaseTime = 0;
  coins = 0;
  jumps = 0;
  camera = 0;
  hero = { x: 0, y: 0, speed: 0, grounded: true, tall: false, hurt: 0, run: 0, pushing: false };
  crates: number[] = [];
  treasure: Coin[] = [];
  snails: Snail[] = [];
  rows: Row[] = [];
  mushroom: Mushroom | null = null;
  sparks: Spark[] = [];
  /** Left side of the computer at the end of the road */
  computer: number | null = null;

  private wanted = Infinity;
  private leap = { x: 0, y: 0 };
  private onSound: (sound: Sound) => void;

  constructor(onSound: (sound: Sound) => void = () => {}) {
    this.onSound = onSound;
    this.reset();
  }

  start() {
    if (this.phase !== 'title') return;
    this.reset();
    this.setPhase('playing');
    // Something to pick up, something to jump over, someone to jump on, then the box.
    this.arc(84, 5, 0);
    this.crates = [158];
    this.arc(150, 3, 34);
    this.snails = [{ x: 262, flat: -1 }];
    this.rows = [{ x: 338, hit: -1 }];
  }

  press() {
    this.wanted = 0;
  }

  update(dt: number) {
    this.phaseTime += dt;
    this.wanted += dt;
    this.moveSparks(dt);
    for (const row of this.rows) if (row.hit >= 0) row.hit += dt;
    for (const snail of this.snails) {
      if (snail.flat >= 0) snail.flat += dt;
      else snail.x -= 9 * dt;
    }

    if (this.phase === 'growing') {
      if (this.phaseTime > 0.75) {
        this.computer = this.camera + 172;
        this.setPhase('arriving');
      }
      return;
    }
    if (this.phase === 'won') return;
    if (this.phase === 'leaping') {
      this.fly();
      return;
    }

    if (this.phase === 'title') this.demo();
    this.run(dt);
    this.collect();
    this.meetSnails();
    if (this.phase === 'playing') {
      this.hitRows();
      this.moveMushroom(dt);
    }
    if (this.computer !== null && this.hero.x > this.computer - 30 && this.hero.grounded) {
      this.leap = { x: this.hero.x, y: this.hero.y };
      this.hero.grounded = false;
      this.onSound('jump');
      this.setPhase('leaping');
    }
    const ahead = this.hero.x - LEAD;
    // Once the computer shows, the picture settles on it.
    const goal = this.computer === null ? ahead : Math.min(ahead, this.computer - 84);
    this.camera += (goal - this.camera) * (1 - Math.exp(-dt * 14));
  }

  private setPhase(phase: Phase) {
    this.phase = phase;
    this.phaseTime = 0;
  }

  private reset() {
    this.coins = 0;
    this.jumps = 0;
    this.hero = { x: 24, y: 0, speed: 0, grounded: true, tall: false, hurt: 0, run: 0, pushing: false };
    this.camera = this.hero.x - LEAD;
    this.crates = [];
    this.treasure = [];
    this.snails = [];
    this.rows = [];
    this.sparks = [];
    this.mushroom = null;
    this.computer = null;
    this.wanted = Infinity;
  }

  /** Coins in line, or over an obstacle when there is a height */
  private arc(x: number, count: number, height: number) {
    for (let i = 0; i < count; i++) {
      const bend = height ? Math.sin(((i + 0.5) / count) * Math.PI) * height : 8;
      this.treasure.push({ x: x + i * 13, y: bend });
    }
  }

  /** Behind the title, the hero plays alone on an endless road. */
  private demo() {
    const { hero } = this;
    const last = Math.max(hero.x, ...this.crates, ...this.snails.map(({ x }) => x));
    if (last < hero.x + 180) {
      if (this.crates.length <= this.snails.length) {
        this.crates.push(last + 110);
        this.arc(last + 102, 3, 34);
      } else this.snails.push({ x: last + 120, flat: -1 });
    }
    const near = (x: number, distance: number) => x > hero.x && x - hero.x < distance;
    if (hero.grounded && (this.crates.some((x) => near(x, 22)) || this.snails.some(({ x, flat }) => flat < 0 && near(x, 44)))) this.press();
  }

  private floor(x: number) {
    const half = HERO.width / 2;
    return this.crates.some((crate) => x + half > crate && x - half < crate + BLOCK) ? BLOCK : 0;
  }

  private run(dt: number) {
    const { hero } = this;
    hero.hurt = Math.max(0, hero.hurt - dt);

    if (hero.grounded && this.wanted < BUFFER && this.phase !== 'arriving') {
      this.wanted = Infinity;
      this.jumps += 1;
      hero.speed = JUMP;
      hero.grounded = false;
      this.dust(hero.x - 3);
      if (this.phase === 'playing') this.onSound('jump');
    }

    let speed = this.phase === 'arriving' ? 105 : SPEED;
    // They slow down to watch where the mushroom goes.
    if (this.mushroom && !this.mushroom.landed) speed = 16;
    if (hero.hurt > 0.75) speed = -50;
    const next = hero.x + speed * dt;
    // A crate stops the hero, who keeps on running against it.
    hero.pushing = this.floor(next) > hero.y + 0.5;
    if (!hero.pushing) hero.x = next;
    hero.run += dt * (hero.pushing ? 0.7 : Math.abs(speed) / SPEED);

    const floor = this.floor(hero.x);
    if (hero.grounded && hero.y > floor) hero.grounded = false;
    if (!hero.grounded) {
      hero.speed -= GRAVITY * dt;
      hero.y += hero.speed * dt;
      if (hero.y <= floor && hero.speed <= 0) {
        hero.y = floor;
        hero.speed = 0;
        hero.grounded = true;
        this.dust(hero.x);
      }
    }
  }

  private collect() {
    const { hero } = this;
    this.treasure = this.treasure.filter(({ x, y }) => {
      const taken = Math.abs(x + 4 - hero.x) < 9 && y + 9 > hero.y && y < hero.y + HERO.height;
      if (taken) {
        this.coins += 1;
        this.burst(x + 4, y + 4, 4);
        if (this.phase === 'playing') this.onSound('coin');
      }
      return !taken && x > this.camera - 20;
    });
  }

  private meetSnails() {
    const { hero } = this;
    for (const snail of this.snails) {
      if (snail.flat >= 0 || hero.hurt || Math.abs(snail.x + 8 - hero.x) > 11 || hero.y > 11) continue;
      if (!hero.grounded && hero.speed < 0) {
        snail.flat = 0;
        hero.speed = 165;
        this.burst(snail.x + 8, 8, 6);
        if (this.phase === 'playing') this.onSound('stomp');
      } else {
        // Nobody loses here: a bump, and they go on.
        hero.hurt = 1;
        hero.speed = 110;
        hero.grounded = false;
        if (this.phase === 'playing') this.onSound('hurt');
      }
    }
  }

  private hitRows() {
    const { hero } = this;
    const last = this.rows.at(-1)!;
    if (this.mushroom) return;
    const over = hero.x + 5 > last.x && hero.x - 5 < last.x + BLOCK * 3;
    if (over && hero.y + HERO.height > ROW) {
      last.hit = 0;
      hero.y = ROW - HERO.height;
      hero.speed = -30;
      this.mushroom = { x: last.x + BLOCK, y: ROW, speed: 0, age: 0, landed: false };
      this.burst(last.x + BLOCK * 1.5, ROW + 8, 8);
      this.onSound('block');
    } else if (hero.x > last.x + BLOCK * 3 + 6) {
      // Missed: there is always another one a little further.
      this.rows.push({ x: last.x + 128, hit: -1 });
    }
  }

  private moveMushroom(dt: number) {
    const { mushroom, hero } = this;
    if (!mushroom) return;
    mushroom.age += dt;
    const row = this.rows.at(-1)!;
    if (mushroom.age < 0.4) {
      mushroom.y = ROW + BLOCK * (mushroom.age / 0.4);
      return;
    }
    // It never runs away: from behind, it catches up.
    mushroom.x += (mushroom.x + 8 < hero.x ? 120 : mushroom.landed ? 34 : 80) * dt;
    const floor = mushroom.x < row.x + BLOCK * 3 ? ROW + BLOCK : 0;
    if (mushroom.y > floor) {
      mushroom.speed -= GRAVITY * dt;
      mushroom.y = Math.max(floor, mushroom.y + mushroom.speed * dt);
      if (mushroom.y === 0) mushroom.landed = true;
    } else mushroom.speed = 0;

    if (Math.abs(mushroom.x + 8 - hero.x) < 12 && Math.abs(mushroom.y - hero.y) < 18) {
      this.mushroom = null;
      hero.tall = true;
      hero.hurt = 0;
      this.burst(hero.x, hero.y + 14, 16);
      this.onSound('grow');
      this.setPhase('growing');
    }
  }

  /** The last jump, straight into the screen of the computer */
  private fly() {
    const t = Math.min(1, this.phaseTime / 0.6);
    const to = { x: this.computer! + 22, y: 17 };
    this.hero.x = this.leap.x + (to.x - this.leap.x) * t;
    this.hero.y = this.leap.y + (to.y - this.leap.y) * t + Math.sin(t * Math.PI) * 34;
    if (t === 1) {
      this.burst(to.x, 26, 18);
      this.onSound('win');
      this.setPhase('won');
    }
  }

  private burst(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + 0.4;
      const force = 34 + (i % 3) * 16;
      this.sparks.push({ x, y, dx: Math.cos(angle) * force, dy: Math.sin(angle) * force + 20, life: 0.5, kind: 'star' });
    }
  }

  private dust(x: number) {
    for (const side of [-1, 1]) this.sparks.push({ x, y: this.hero.y + 1, dx: side * 16, dy: 9, life: 0.28, kind: 'dust' });
  }

  private moveSparks(dt: number) {
    for (const spark of this.sparks) {
      spark.life -= dt;
      spark.x += spark.dx * dt;
      spark.y += spark.dy * dt;
      if (spark.kind === 'star') spark.dy -= 150 * dt;
    }
    this.sparks = this.sparks.filter(({ life }) => life > 0);
  }
}
