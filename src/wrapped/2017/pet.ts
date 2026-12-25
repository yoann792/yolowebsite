/** The life of the pet, on 40 by 30 dots. */
import { clamp, mix, smooth } from '../engine';
import { Dots } from './lcd';

export const COLUMNS = 40;
export const ROWS = 30;
export interface Moment {
  at: number;
  time: number;
  /** Which of the three buttons was pressed last, and how long ago */
  button: number;
  since: number;
}
export const ramp = (at: number, from: number, to: number) => smooth(clamp((at - from) / (to - from)));
const number = (value: number) => Math.round(value).toLocaleString('en-US');

const EGG = ['    ####    ', '   #....#   ', '  #..##..#  ', ' #...##...# ', ' #........# ', '#.##....##.#', '#.##....##.#', '#..........#', '#....##....#', ' #...##...# ', '  #......#  ', '   ######   '];
const BABY = ['  ####  ', ' #....# ', '#.#..#.#', '#......#', '#..##..#', ' ###### '];
/** Two steps, eyes open or closed, with a quiff */
const BODY = ['     ###      ', '    #####     ', '   ########   ', '  #........#  ', ' #..........# ', ' #..#....#..# ', ' #..#....#..# ', ' #..........# ', ' #....##....# ', '  #........#  ', '   ########   '];
const ASLEEP = BODY.map((row, i) => (i === 5 ? ' #..........# ' : i === 6 ? ' #.##....##.# ' : row));
const HAPPY = BODY.map((row, i) => (i === 5 ? ' #..#....#..# ' : i === 6 ? ' #.#.#..#.#.# ' : i === 8 ? ' #...####...# ' : row));
const FEET = [['   #      #   ', '  ##     ##   '], ['    #    #    ', '    ##  ##    ']];
const FOX = ['#          #  ', '##        ##  ', '#.########.#  ', '#..........#  ', '#..#....#..#  ', '#..........#  ', ' #...##...#   ', '  #......#    ', '   ######    ', '   #....# ### ', '   #....##..# ', '   ######### '];

type Mood = 'awake' | 'asleep' | 'happy';
function pet(dots: Dots, x: number, y: number, step: number, mood: Mood = 'awake', flip = false) {
  dots.sprite(mood === 'asleep' ? ASLEEP : mood === 'happy' ? HAPPY : BODY, x, y, flip);
  dots.sprite(FEET[step & 1], x, y + 11, flip);
}
const TIE = ['##', '##', ' #', '##', '##'];

const SOFA = [' ##                          ## ', '####                        ####', '####                        ####', '################################', '#..............................#', '################################', ' ##                          ## ', ' ##                          ## ', ' ##                          ## ', ' ##                          ## ', ' ##                          ## '];
const HOUSE = ['    #    ', '   ###   ', '  #####  ', ' ####### ', '#########', ' #.#.#.# ', ' ####### ', ' ###.### ', ' ###.### '];
const EIFFEL = ['   #   ', '   #   ', '   #   ', '  ###  ', '  # #  ', '  # #  ', '  ###  ', ' #   # ', ' ##### ', ' #   # ', '#     #', '#     #'];
const BASIL = ['     #     ', '    ###    ', ' #  ###  # ', '### ### ###', '### ### ###', ' #  # #  # ', '### ### ###', '# # # # # #', '# ### ### #', '#  #   #  #', '#  #   #  #', '###########'];
const TREE = ['  #  ', ' ### ', ' ### ', '#####', '#####', '  #  '];
const SCREEN = ['##############', '#............#', '#............#', '#............#', '#............#', '#............#', '#............#', '##############', '    ######    '];

export const LIVES: Record<string, (dots: Dots, moment: Moment) => void> = {
  cover(dots, { at, time }) {
    const beat = Math.floor(time * 2.4);
    if (at < 0.35) {
      dots.sprite(EGG, 14 + (beat % 4 === 1 ? -1 : beat % 4 === 3 ? 1 : 0), 10);
      dots.center('2017', 2);
      dots.rect(8, 23, 24, 1);
      return;
    }
    // It hatches.
    const open = ramp(at, 0.35, 0.8);
    dots.sprite(EGG.slice(0, 6), 14, 10 - open * 13);
    dots.sprite(BABY, 16, 14 + (beat & 1));
    dots.sprite(EGG.slice(7), 14, 18);
    dots.rect(8, 23, 24, 1);
    for (let i = 0; i < 8; i++) if ((beat + i) % 3) dots.set(20 + Math.cos(i * 0.785) * 14, 15 + Math.sin(i * 0.785) * 9);
  },

  steps(dots, { at, time }) {
    const share = ramp(at, 0.1, 1.5);
    const way = share * 150 + time * 1.5;
    const step = Math.floor(time * 5);
    dots.text(number(4540045 * share), 40 - number(4540045 * share).length * 4, 1);
    for (let i = 0; i < 40; i++) if ((i + Math.floor(way * 2)) % 6 < 4) dots.set(i, 28);
    dots.sprite(EIFFEL, 27 - share * 50, 16);
    for (let i = 0; i < 4; i++) dots.sprite(TREE, 52 + i * 21 - share * 110, 22);
    dots.sprite(BASIL, 28 + (1 - share) * 90, 16);
    pet(dots, 4, 14 + (step & 1 ? 0 : 1), step, share === 1 ? 'happy' : 'awake');
  },

  quality(dots, { at, time, button, since }) {
    // A day, then its night. The buttons choose the day; without them, the scroll does.
    const day = since < 6 && button >= 0 ? button : at < 0.95 ? 0 : at < 1.7 ? 1 : 2;
    const share = since < 6 && button >= 0 ? clamp(since / 3) : ramp(at, [0, 0.95, 1.7][day], [0.65, 1.35, 2.1][day]);
    const beat = Math.floor(time * [1.5, 3, 6][day]);
    if (share < 0.55) {
      dots.center(['5,000', '11,000', '20,000'][day], 1);
      if (day === 0) {
        // On the sofa
        dots.sprite(SOFA, 4, 17);
        pet(dots, 13, 12, 0);
      } else {
        const way = time * [0, 9, 22][day];
        for (let i = 0; i < 3; i++) dots.sprite(day === 1 ? HOUSE : TREE, ((i * 17 - way) % 51 + 51) % 51 - 9, day === 1 ? 19 : 22);
        pet(dots, 13, 14 + (beat & 1), beat);
      }
      dots.rect(0, 28, 40, 1);
      return;
    }
    const bad = day === 1;
    dots.center(bad ? 'BAD NIGHT' : 'GOOD NIGHT', 1);
    dots.sprite(bad ? BODY : ASLEEP, 12 + (bad ? (Math.floor(time * 4) & 1) * 2 - 1 : 0), 12);
    dots.rect(2, 20, 36, 7, 0);
    dots.rect(2, 20, 36, 1);
    dots.rect(2, 14, 1, 14);
    dots.rect(37, 17, 1, 11);
    for (let i = 0; i < 36; i++) if (i % 4 < 2) dots.rect(2 + i, 22 + (i % 8 < 4 ? 0 : 2), 1, 2);
    dots.rect(2, 26, 36, 1);
    if (bad) dots.text('!', 32, 8);
    else for (let i = 0; i < 3; i++) dots.text('Z', 27 + i * 4, 11 - i * 2 - (Math.floor(time * 2) & 1));
  },

  gym(dots, { at, time, button, since }) {
    // The buttons choose the exercise; without them, the scroll does.
    const move = since < 6 && button >= 0 ? button : at < 0.95 ? 0 : at < 1.55 ? 1 : 2;
    const up = Math.floor(time * 4) & 1;
    const goal = [10320, 7320, 5131][move];
    const share = since < 6 && button >= 0 ? clamp(since / 0.8) : ramp(at, [0.1, 0.95, 1.55][move], [0.8, 1.4, 2][move]);
    dots.center(['JUMPS', 'SQUATS', 'PUSHUPS'][move], 1);
    dots.center(number(goal * share), 7);
    if (move === 0) {
      pet(dots, 13, up ? 12 : 15, up);
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) dots.set(19.5 + side * (7 + i), (up ? 17 : 24) + (up ? -i : i * 0.7));
    } else if (move === 1) {
      dots.sprite(BODY, 13, up ? 17 : 14);
      dots.rect(up ? 14 : 16, 25 + (up ? 2 : 0), up ? 3 : 2, up ? 1 : 3);
      dots.rect(up ? 23 : 22, 25 + (up ? 2 : 0), up ? 3 : 2, up ? 1 : 3);
      dots.rect(4, up ? 20 : 17, 32, 1);
      for (const x of [3, 34]) dots.rect(x, up ? 17 : 14, 3, 7);
    } else {
      const y = up ? 15 : 17;
      dots.sprite(BODY, 5, y);
      dots.rect(17, y + 6, 15, 3);
      dots.rect(31, y + 7, 2, 28 - y - 7);
      dots.rect(12, y + 10, 2, 28 - y - 10);
    }
    dots.rect(2, 28, 36, 1);
  },

  work(dots, { at, time }) {
    const beat = Math.floor(time * 3);
    if (at < 0.7) {
      pet(dots, 13, 13 + (beat & 1), 0);
      dots.center('GROWTH', 1);
      dots.center('HACKER', 7);
    } else if (at < 1.15) {
      // Evolution
      const flash = Math.floor(time * 12) & 1;
      if (flash) dots.cells.fill(1);
      const cells = dots.cells;
      const copy = new Dots(COLUMNS, ROWS);
      pet(copy, 13, 11, 0);
      for (let i = 0; i < cells.length; i++) if (copy.cells[i]) cells[i] = flash ? 0 : 1;
    } else {
      dots.center('CMO', 1);
      pet(dots, 13, 9 + (beat & 1), 0, 'happy');
      dots.sprite(TIE, 19, 20 + (beat & 1));
      for (const x of [1, 32]) {
        dots.sprite(BABY.map((row) => row.slice(0, 7)), x, 21 + ((beat + x) & 1));
      }
      dots.rect(0, 28, 40, 1);
    }
  },

  movies(dots, { at, time }) {
    const seen = Math.round(36 * ramp(at, 0.05, 1));
    if (at < 1.25) {
      dots.sprite(SCREEN, 24, 7);
      const flicker = Math.floor(time * 6);
      for (let i = 0; i < 26; i++) dots.set(25 + ((i * 7 + flicker * 5) % 12), 8 + ((i * 3 + flicker) % 6), 1);
      pet(dots, 4, 15, 0, seen === 36 ? 'happy' : 'awake');
      dots.text(`${seen}`, 2, 2);
      dots.text('MOVIES', 12, 2);
    } else {
      const jump = Math.abs(Math.sin(time * 5)) * 6;
      dots.sprite(FOX, 13, 16 - jump);
      dots.center('FANTASTIC', 2);
      for (let i = 0; i < 5; i++) dots.sprite(TREE, ((i * 14 - time * 14) % 70 + 70) % 70 - 10, 23);
    }
    dots.rect(0, 29, 40, 1);
  },

  end(dots, { at, time, button, since }) {
    const beat = Math.floor(time * 3);
    if (since < 4 && button >= 0) {
      // Feed, play, sleep
      const eaten = Math.floor(since * 3);
      pet(dots, button === 0 ? 6 : 13, 13, button === 1 ? beat : 0, button === 2 ? 'asleep' : 'happy');
      if (button === 0) {
        dots.center('WATER!', 2);
        const drops = ['  #  ', ' ### ', '#####', '#####', ' ### '];
        if (eaten < 5) dots.sprite(drops.slice(eaten), 27, 17 + eaten);
      } else if (button === 1) {
        dots.center('A HUG!', 2);
        for (let i = 0; i < 4; i++) dots.sprite([' # # ', '#####', ' ### ', '  #  '], 3 + i * 10, 22 - ((time * 9 + i * 5) % 14));
      } else dots.text('Z Z Z', 24, 4 + (beat & 1));
      return;
    }
    dots.center('HAPPY', 2);
    dots.center('2018', 8);
    pet(dots, 13, 15 + (beat & 1), beat, 'happy');
    for (let i = 0; i < 16; i++) dots.set((i * 17) % 40, (i * 11 + time * 9) % 28);
    void at;
  },
};
