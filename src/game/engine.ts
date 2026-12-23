// Game rules only: no DOM, no drawing. Everything moves from tile to tile.

export type Dir = 'up' | 'down' | 'left' | 'right';
export type Phase = 'attract' | 'ready' | 'playing' | 'dying' | 'over' | 'won';
export type Sound = 'dot' | 'power' | 'ghost' | 'death' | 'win';

// # wall, . dot, o power dot, - ghost door, G ghost house, S start, space empty
export const MAZE = [
  '###############',
  '#o.....#.....o#',
  '#.##.#.#.#.##.#',
  '#....#...#....#',
  '##.#.##.##.#.##',
  '#..#.......#..#',
  '#.##.##-##.##.#',
  '..##.#GGG#.##..',
  '#.##.#####.##.#',
  '#..#...S...#..#',
  '##.#.##.##.#.##',
  '#....#...#....#',
  '#.##.#.#.#.##.#',
  '#o.....#.....o#',
  '###############',
];
export const COLS = MAZE[0].length;
export const ROWS = MAZE.length;

export const VECTORS: Record<Dir, [number, number]> = {
  up: [0, -1],
  left: [-1, 0],
  down: [0, 1],
  right: [1, 0],
};
const DIRS = Object.keys(VECTORS) as Dir[];
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

const PLAYER_SPEED = 6.4; // tiles per second
const GHOST_SPEED = 4.4;
const SCARED_SPEED = 2.8;
const SCARED_TIME = 6;
const SCATTER_TIME = 4;
const CHASE_TIME = 9;

interface Mover {
  x: number;
  y: number;
  dir: Dir;
  /** How far along the way to the next tile, from 0 to 1. */
  progress: number;
  moving: boolean;
}

export interface Ghost extends Mover {
  id: number;
  scared: boolean;
  /** Seconds left in the house before coming out. */
  wait: number;
}

const wrap = (x: number) => (x + COLS) % COLS;
export const tileAt = (x: number, y: number) => MAZE[y]?.[wrap(x)] ?? '#';
const key = (x: number, y: number) => y * COLS + x;

function canEnter(x: number, y: number, ghost: boolean) {
  const tile = tileAt(x, y);
  if (tile === '#') return false;
  return ghost || (tile !== '-' && tile !== 'G');
}

export class Game {
  phase: Phase = 'attract';
  phaseTime = 0;
  score = 0;
  lives = 3;
  dots = new Map<number, 'dot' | 'power'>();
  player!: Mover;
  ghosts: Ghost[] = [];
  scaredTime = 0;
  wanted: Dir | null = null;

  private clock = 0;
  private combo = 0;
  private onSound: (sound: Sound) => void;
  private random: () => number;

  constructor(onSound: (sound: Sound) => void = () => {}, random: () => number = Math.random) {
    this.onSound = onSound;
    this.random = random;
    this.reset();
  }

  /** Real-valued position, for drawing and collisions. */
  static position(m: Mover) {
    const [dx, dy] = VECTORS[m.dir];
    return { x: m.x + dx * m.progress, y: m.y + dy * m.progress };
  }

  start() {
    this.reset();
    this.setPhase('ready');
  }

  steer(dir: Dir) {
    this.wanted = dir;
  }

  update(dt: number) {
    this.phaseTime += dt;
    if (this.phase === 'ready' && this.phaseTime > 1.2) this.setPhase('playing');
    if (this.phase === 'dying' && this.phaseTime > 1.1) {
      if (this.lives === 0) {
        this.setPhase('over');
      } else {
        this.placeMovers();
        this.setPhase('ready');
      }
    }
    if (this.phase !== 'playing') return;

    this.clock += dt;
    if (this.scaredTime > 0) {
      this.scaredTime -= dt;
      if (this.scaredTime <= 0) this.ghosts.forEach((g) => (g.scared = false));
    }
    this.movePlayer(dt);
    for (const ghost of this.ghosts) {
      this.moveGhost(ghost, dt);
      this.collide(ghost);
      if (this.phase !== 'playing') return;
    }
  }

  private setPhase(phase: Phase) {
    this.phase = phase;
    this.phaseTime = 0;
  }

  private reset() {
    this.score = 0;
    this.lives = 3;
    this.dots.clear();
    MAZE.forEach((row, y) =>
      [...row].forEach((tile, x) => {
        if (tile === '.') this.dots.set(key(x, y), 'dot');
        if (tile === 'o') this.dots.set(key(x, y), 'power');
      }),
    );
    this.placeMovers();
  }

  private placeMovers() {
    const y = MAZE.findIndex((row) => row.includes('S'));
    this.player = { x: MAZE[y].indexOf('S'), y, dir: 'left', progress: 0, moving: false };
    this.wanted = null;
    this.scaredTime = 0;
    this.clock = 0;
    this.ghosts = [
      { id: 0, x: 7, y: 5, wait: 0 },
      { id: 1, x: 7, y: 7, wait: 2.5 },
      { id: 2, x: 8, y: 7, wait: 6 },
    ].map((g) => ({ ...g, dir: 'left' as Dir, progress: 0, moving: false, scared: false }));
  }

  private movePlayer(dt: number) {
    const p = this.player;
    // Turning back is allowed anywhere, even between two tiles.
    if (this.wanted === OPPOSITE[p.dir] && p.progress > 0) {
      const [dx, dy] = VECTORS[p.dir];
      p.x = wrap(p.x + dx);
      p.y += dy;
      p.progress = 1 - p.progress;
      p.dir = this.wanted;
    }
    let left = PLAYER_SPEED * dt;
    while (left > 0) {
      if (p.progress === 0) {
        if (this.wanted && this.isOpen(p, this.wanted, false)) p.dir = this.wanted;
        p.moving = this.wanted !== null && this.isOpen(p, p.dir, false);
        if (!p.moving) return;
      }
      const step = Math.min(left, 1 - p.progress);
      p.progress += step;
      left -= step;
      if (p.progress >= 1 - 1e-9) {
        this.arrive(p);
        this.eat();
        if (this.phase !== 'playing') return;
      }
    }
  }

  private moveGhost(g: Ghost, dt: number) {
    if (g.wait > 0) {
      g.wait -= dt;
      return;
    }
    let left = (g.scared ? SCARED_SPEED : GHOST_SPEED) * dt;
    while (left > 0) {
      if (g.progress === 0) g.dir = this.chooseDir(g);
      g.moving = true;
      const step = Math.min(left, 1 - g.progress);
      g.progress += step;
      left -= step;
      if (g.progress >= 1 - 1e-9) this.arrive(g);
    }
  }

  private arrive(m: Mover) {
    const [dx, dy] = VECTORS[m.dir];
    m.x = wrap(m.x + dx);
    m.y += dy;
    m.progress = 0;
  }

  private isOpen(m: Mover, dir: Dir, ghost: boolean) {
    const [dx, dy] = VECTORS[dir];
    return canEnter(m.x + dx, m.y + dy, ghost);
  }

  private chooseDir(g: Ghost): Dir {
    const inHouse = 'G-'.includes(tileAt(g.x, g.y));
    const options = DIRS.filter((d) => {
      const [dx, dy] = VECTORS[d];
      // Once outside, the house is closed.
      if (!inHouse && 'G-'.includes(tileAt(g.x + dx, g.y + dy))) return false;
      return this.isOpen(g, d, true) && (inHouse || d !== OPPOSITE[g.dir]);
    });
    if (options.length === 0) return OPPOSITE[g.dir];
    if (!inHouse && (g.scared || (g.id === 2 && this.random() < 0.6))) {
      return options[Math.floor(this.random() * options.length)];
    }
    const target = inHouse ? { x: 7, y: 5 } : this.target(g);
    const distance = (d: Dir) => {
      const [dx, dy] = VECTORS[d];
      return (g.x + dx - target.x) ** 2 + (g.y + dy - target.y) ** 2;
    };
    return options.reduce((best, d) => (distance(d) < distance(best) ? d : best));
  }

  private target(g: Ghost) {
    const scatter = this.clock % (SCATTER_TIME + CHASE_TIME) < SCATTER_TIME;
    if (scatter) return [{ x: 13, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 13 }][g.id];
    const ahead = g.id === 1 ? 3 : 0;
    const [dx, dy] = VECTORS[this.player.dir];
    return { x: this.player.x + dx * ahead, y: this.player.y + dy * ahead };
  }

  private eat() {
    const at = key(this.player.x, this.player.y);
    const dot = this.dots.get(at);
    if (!dot) return;
    this.dots.delete(at);
    this.score += dot === 'power' ? 50 : 10;
    this.onSound(dot);
    if (dot === 'power') {
      this.combo = 0;
      this.scaredTime = SCARED_TIME;
      this.ghosts.forEach((g) => (g.scared = true));
    }
    if (this.dots.size === 0) {
      this.setPhase('won');
      this.onSound('win');
    }
  }

  private collide(g: Ghost) {
    const a = Game.position(this.player);
    const b = Game.position(g);
    if (Math.hypot(a.x - b.x, a.y - b.y) > 0.65) return;
    if (g.scared) {
      this.combo += 1;
      this.score += 100 * 2 ** this.combo;
      this.onSound('ghost');
      Object.assign(g, { x: 7, y: 7, progress: 0, scared: false, wait: 2.5 });
      return;
    }
    this.lives -= 1;
    this.setPhase('dying');
    this.onSound('death');
  }
}
