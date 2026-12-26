import { BLOWS, IDLE, type Fight, type Input } from './rules';

/** The computer. `skill` goes from 0, a beginner, to 1, someone who sees blows coming. */
export function createBrain(side: 0 | 1, skill: number, random = Math.random) {
  let input: Input = IDLE;
  let wait = 0;

  return (fight: Fight): Input => {
    const me = fight.men[side];
    const other = fight.men[1 - side];
    if (fight.phase !== 'fight') return (input = IDLE);
    if (wait-- > 0) {
      // Buttons are pressed once, directions are held.
      input = { ...input, punch: false, kick: false, special: false, up: false };
      return input;
    }

    const gap = Math.abs(other.x - me.x);
    const chance = (part: number) => random() < part;
    const go = (way: 1 | -1 | 0, more: Partial<Input> = {}, steps = 6): Input => {
      const right = way * me.face > 0;
      wait = Math.round(steps + random() * (10 - skill * 7));
      return (input = { ...IDLE, right: !!way && right, left: !!way && !right, ...more });
    };

    // Something is coming
    const shot = fight.shots.find(({ owner, x, vx, kind }) => owner !== side && (kind === 'bill' || (me.x - x) * Math.sign(vx || 1) > 0) && Math.abs(me.x - x) < 95);
    const threat = other.state === 'attack' && other.attack && gap < BLOWS[other.attack].reach + 22 && other.t < 9;
    if ((shot || threat || (other.state === 'special' && gap < 130)) && chance(0.18 + skill * 0.62)) {
      if (shot && ['truck', 'snowball', 'slam'].includes(shot.kind) && Math.abs(me.x - shot.x) < 72 && chance(0.4)) return go(1, { up: true }, 4);
      return go(-1, {}, 12);
    }
    if (other.state === 'jump' && gap < 70 && chance(0.1 + skill * 0.4)) return go(0, { down: true, punch: true }, 8);
    if (other.state === 'asleep') return gap > 48 ? go(1) : go(0, chance(0.5) ? { kick: true } : { punch: true }, 4);
    if (['down', 'rise', 'fall'].includes(other.state)) return chance(0.6) ? go(gap < 70 ? -1 : 0, {}, 12) : go(gap > 80 ? 1 : 0, {}, 10);

    if (me.energy >= 100 && chance(0.12 + skill * 0.25) && (gap > 60 || me.kind === 'run')) return go(0, { special: true }, 10);
    if (me.state === 'attack' && me.landed) return go(0, chance(0.35 + skill * 0.4) ? { [chance(0.6) ? 'punch' : 'kick']: true } : {}, 3);

    if (gap > 150) return chance(0.12) ? go(1, { up: true }, 10) : go(1, {}, 14);
    if (gap > 66) {
      if (chance(0.1)) return go(1, { up: true }, 8);
      if (chance(0.16)) return go(-1, {}, 10);
      if (chance(0.16)) return go(0, {}, 10);
      return go(1, {}, 7);
    }
    // In range
    if (chance(0.28 - skill * 0.2)) return go(0, {}, 12);
    if (chance(0.14)) return go(-1, {}, 12);
    if (gap > 50) return go(0, chance(0.7) ? { kick: true } : { down: true, kick: true }, 5);
    if (chance(0.5)) return go(0, { punch: true }, 3);
    if (chance(0.5)) return go(0, { kick: true }, 6);
    return go(0, { down: true, [chance(0.6) ? 'kick' : 'punch']: true }, 6);
  };
}

/** The jump kick is only for whoever jumps on purpose: the computer decides it here. */
export function dive(fight: Fight, side: 0 | 1, input: Input): Input {
  const me = fight.men[side];
  const other = fight.men[1 - side];
  if (me.state !== 'jump' || me.vy > -0.5 || Math.abs(me.x - other.x) > 70) return input;
  return { ...input, kick: !me.before.kick };
}
