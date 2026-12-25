/** What the board says in each scene. */
import { clamp, mix, smooth } from '../engine';
import { BLACK, Board, WHITE, YELLOW, type Sheet } from './board';

export interface Moment {
  /** Position inside the scene, in screens */
  at: number;
  time: number;
  /** Rows above the sign */
  rows: number;
  wide: boolean;
  world: Sheet;
  photos: Sheet[];
  /** Which photo the visitor is at */
  photo: number;
  /** What the visitor typed */
  typed: string;
}
export type Program = (board: Board, moment: Moment) => void;

const RED = '#e8442e';
const BLUE = '#2f7fd8';
const GREEN = '#39a86b';
const SKY = '#8fd0f0';
const GREY = '#33353b';

export const ramp = (at: number, from: number, to: number) => smooth(clamp((at - from) / (to - from)));
const number = (value: number) => Math.round(value).toLocaleString('en-US');

/** Digits three flaps wide and five high */
const DIGITS: Record<string, string> = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111',
};

/** A number as large as the board allows, else on one line. Returns the row after it. */
function big(board: Board, text: string, row: number, paper: string) {
  const width = [...text].reduce((sum, letter) => sum + (DIGITS[letter] ? 4 : 2), -1);
  if (width > board.columns - 2) {
    board.center(text, row + 2, BLACK, paper);
    return row + 5;
  }
  let column = Math.floor((board.columns - width) / 2);
  for (const letter of text) {
    const digit = DIGITS[letter];
    if (digit) [...digit].forEach((on, i) => on === '1' && board.color(column + (i % 3), row + Math.floor(i / 3), paper));
    else board.color(column, row + 4, paper);
    column += digit ? 4 : 2;
  }
  return row + 5;
}

function sprite(board: Board, art: string[], left: number, top: number, colors: Record<string, string>) {
  art.forEach((line, y) => [...line].forEach((mark, x) => colors[mark] && board.color(left + x, top + y, colors[mark])));
}

const CHAPTERS = [
  ['07:10', 'THE WORLD', '47,458 KM'], ['08:25', 'TOKYO', '35 CITIES'], ['09:40', 'MY CAMERA', '768 PHOTOS'],
  ['11:05', 'MUNICH', 'RUNNING'], ['12:30', 'LUNCH', '256 BURGERS'], ['14:15', 'WORK', 'ON TIME'],
  ['16:00', 'THE BEATLES', 'ON REPEAT'], ['18:45', 'THE PUB', 'BOARDING'], ['23:55', 'SPACE', 'GO TO GATE'],
];

/** Each flight of the year, with the distance the report gives */
export const LEGS: [from: string, to: string, km: number][] = [
  ['CDG', 'HEL', 1900], ['HEL', 'JFK', 6626], ['JFK', 'LAS', 3618], ['LAS', 'JFK', 3618], ['JFK', 'HEL', 6626], ['HEL', 'CDG', 1900],
  ['CDG', 'CPH', 1006], ['CPH', 'CDG', 1006], ['CDG', 'AMS', 399], ['AMS', 'NRT', 9342], ['NRT', 'AMS', 9342], ['AMS', 'CDG', 399],
  ['ORY', 'VCE', 838], ['VCE', 'ORY', 838],
];
const TOTAL = LEGS.reduce((sum, [, , km]) => sum + km, 0);
/** How far the year of flights is, from 0 to the number of legs. The long ones take longer. */
export function flown(at: number) {
  let km = ramp(at, 0.3, 2.7) * TOTAL;
  const total = km;
  for (let i = 0; i < LEGS.length; i++) {
    if (km <= LEGS[i][2]) return { leg: i, share: km / LEGS[i][2], km: total };
    km -= LEGS[i][2];
  }
  return { leg: LEGS.length - 1, share: 1, km: total };
}

const CITIES: [country: string, color: string, names: string[]][] = [
  ['JAPAN', RED, ['TOKYO', 'OBUSE', 'NARA', 'ENOSHIMA', 'KYOTO', 'OSAKA', 'HAKODATE', 'NAGANO', 'YAMANOUCHI', 'UJI', 'HAKONE', 'YOKOHAMA', 'MATSUMOTO', 'HIROSHIMA']],
  ['FRANCE', BLUE, ['PARIS', 'RENNES', 'LION-SUR-MER', 'DEAUVILLE', 'MARSEILLE', 'AIX-EN-PROVENCE', 'LA CELLE', 'MONACO', 'NICE', 'LE LAVANDOU', 'COTIGNAC']],
  ['BELGIUM', YELLOW, ['BRUSSELS', 'ANTWERP', 'GHENT']],
  ['USA', SKY, ['LAS VEGAS', 'NEW YORK CITY']],
  ['DENMARK', RED, ['COPENHAGEN']], ['UK', BLUE, ['LONDON']], ['NETHERLANDS', '#f28c28', ['AMSTERDAM']], ['ITALY', GREEN, ['VENICE']], ['SWITZERLAND', RED, ['BASEL']],
];
const STOPS = CITIES.flatMap(([country, color, names]) => names.map((name) => ({ country, color, name })));

/** The man of the airport signs, late for his plane */
const RUNNER = [
  ['......11..', '......11..', '...111....', '..1.111...', '.1..11.11.', '....11....', '...1111...', '..11..1...', '.11...11..', '1......11.'],
  ['......11..', '......11..', '....11....', '...1111...', '...1111...', '....11....', '....111...', '...1111...', '...1.11...', '..11.1....'],
];
const BURGER = ['.1111.', '111111', '222222', '333333', '444444', '.1111.'];

/** Kilos, twice a month, read on the curve of the scale */
const WEIGHT = [61.5, 62, 62.3, 62.4, 62.2, 62.1, 62.1, 62, 62.1, 63.7, 62.2, 61.7, 61.3, 61.2, 60.2, 61.8, 62.2, 61.5, 61.5, 61.1, 61, 61.4, 61.8, 61.9];
/** A bar on the ground, then over the head */
const LIFTER = [
  ['.............', '.............', '.............', '.....11......', '.....11......', '...1111......', '..11111......', '.3.1.11.1.3..', '3322222222233', '.3..1..1..3..'],
  ['.3.........3.', '3322222222233', '.3..1..1..3..', '....1111.....', '.....11......', '....1111.....', '....1111.....', '....1..1.....', '...11..11....', '...1....1....'],
];

const HOURS = ['04:43', '05:00', '05:30', '05:40', '05:45', '05:50', '05:55'];

const BARS = [RED, '#f28c28', YELLOW, GREEN, SKY, BLUE];

const ROCKET = ['..1..', '.111.', '.121.', '.111.', '.111.', '11111', '1.3.1'];

export const PROGRAMS: Record<string, Program> = {
  cover(board, { rows, wide, time }) {
    const top = wide ? 1 : 2;
    const left = wide ? 2 : 1;
    board.write('YOLO REPORT', left, top, BLACK, YELLOW);
    board.write('2015', wide ? board.columns - 6 : left, wide ? top : top + 1, YELLOW);
    if (wide) board.write('DEPARTURES', left, top + 1, WHITE);
    const first = top + 3;
    CHAPTERS.slice(0, rows - first).forEach(([hour, name, status], i) => {
      const row = first + i;
      board.write(hour, left, row, YELLOW);
      board.write(wide ? name : name.replace(/^(THE|MY) /, ''), left + 6, row);
      if (left + 6 + name.length + 2 + status.length <= board.columns - 2) board.write(status, board.columns - 2 - status.length, row, i === 8 && time % 1.4 < 0.7 ? BLACK : WHITE, i === 8 && time % 1.4 < 0.7 ? YELLOW : BLACK);
    });
  },

  flights(board, { at, rows, world }) {
    const { leg, km } = flown(at);
    board.picture(world, rows);
    const [from, to, length] = LEGS[leg];
    board.write(`${number(km)} KM`.padStart(9), 1, 1, BLACK, YELLOW);
    const flight = board.columns > 24 ? `${from} ${to} ${number(length)} KM` : `${from} ${to}`;
    board.write(flight.padStart(board.columns > 24 ? 16 : 7), 1, 2, WHITE);
  },

  cities(board, { at, rows, wide }) {
    const left = wide ? 2 : 1;
    const lines = rows - 3;
    const reach = Math.round(ramp(at, 0.3, 2.9) * (STOPS.length - lines));
    board.write('ARRIVALS', left, 1, BLACK, YELLOW);
    board.write(`${String(Math.min(STOPS.length, reach + lines)).padStart(2)}/${STOPS.length}`, board.columns - left - 5, 1, YELLOW);
    for (let i = 0; i < lines; i++) {
      const stop = STOPS[reach + i];
      if (!stop) continue;
      const row = i + 3;
      board.color(left, row, stop.color);
      board.write(wide ? stop.name : stop.name.replace('AIX-EN-PROVENCE', 'AIX'), left + 2, row);
      if (wide) board.write(stop.country, board.columns - 2 - stop.country.length, row, YELLOW);
    }
  },

  photos(board, { at, photos, photo }) {
    if (!photos.length) return;
    const shown = (Math.max(0, Math.floor((at - 0.1) / 0.55)) + photo) % photos.length;
    board.picture(photos[shown], board.rows);
    board.write(`${number(768 * ramp(at, 0.2, 2.4))} PHOTOS`.padStart(10), 1, 1, BLACK, YELLOW);
  },

  run(board, { at, time, rows, wide }) {
    const stage = Math.max(-1, rows - 12);
    const man = RUNNER[Math.floor(time * 3.2) & 1];
    if (at < 1.95) {
      const ground = Math.min(rows - 1, stage + 11);
      for (let x = 0; x < board.columns; x++) if ((x + Math.floor(time * 6)) % 5 < 3) board.color(x, ground, GREY);
      sprite(board, man, wide ? 2 : 3, stage + 1, { 1: YELLOW });
      const steps = number(3273300 * ramp(at, 0.3, 1.5));
      if (wide) {
        board.write(steps.padStart(9), board.columns - 11, stage + 4, BLACK, WHITE);
        board.write('STEPS', board.columns - 7, stage + 6);
      } else board.center(steps, 1, BLACK, WHITE);
      return;
    }
    // One flap for each of the 163 runs
    const runs = Math.round(163 * ramp(at, 2.05, 3.2));
    const columns = board.columns - 2;
    const head = 2;
    board.write(`${runs} RUNS`, 1, 0, BLACK, YELLOW);
    if (wide) board.write(`${number(runs * 5)} KM`.padStart(6), board.columns - 7, 0, YELLOW);
    for (let i = 0; i < 163; i++) {
      const row = head + Math.floor(i / columns);
      board.color(1 + (i % columns), row, i < runs ? (i === runs - 1 ? WHITE : [YELLOW, '#f2b400'][Math.floor(i / 5) % 2]) : GREY);
    }
  },

  burgers(board, { at, rows, wide }) {
    const eaten = Math.round(256 * ramp(at, 0.6, 2.1));
    if (at < 0.5) {
      const size = { left: Math.floor((board.columns - 6) / 2), top: Math.max(1, Math.floor((rows - 6) / 2)) };
      sprite(board, BURGER, size.left, size.top, { 1: '#e39a3b', 2: GREEN, 3: '#7a3d20', 4: YELLOW });
      return;
    }
    const stripes = ['#e39a3b', GREEN, '#7a3d20', YELLOW];
    const lines = Math.ceil(256 / board.columns);
    for (let i = 0; i < eaten; i++) board.color(i % board.columns, rows - 1 - Math.floor(i / board.columns), stripes[(lines * 4 - Math.floor(i / board.columns)) % 4]);
    board.write(`${eaten} BIG MACS`.padStart(12), wide ? board.columns - 13 : 1, 0, BLACK, WHITE);
  },

  body(board, { at, time, rows, wide }) {
    if (at < 1.95) {
      const reach = ramp(at, 0.1, 1.2) * (board.columns - 1);
      const floor = rows - 1;
      const high = rows - 5;
      let now = WEIGHT[0];
      for (let x = 0; x <= reach; x++) {
        const month = (x / (board.columns - 1)) * (WEIGHT.length - 1);
        const i = Math.min(WEIGHT.length - 2, Math.floor(month));
        now = mix(WEIGHT[i], WEIGHT[i + 1], month - i);
        // With few columns, the two extreme days still get theirs.
        for (const day of [9, 14]) if (x === Math.round((day / (WEIGHT.length - 1)) * (board.columns - 1))) now = WEIGHT[day];
        const height = Math.max(1, Math.round(((now - 59.8) / 4) * high));
        for (let y = 0; y < height; y++) board.color(x, floor - y, y === height - 1 ? WHITE : now > 63 ? RED : now < 60.8 ? BLUE : GREEN);
      }
      const done = at > 1.2;
      board.write(done ? 'MAX 63.7 MAY 26' : `${now.toFixed(1)} KG`.padEnd(15), wide ? 1 : 0, wide ? 0 : 1, BLACK, done ? RED : YELLOW);
      if (done) board.write('MIN 60.2 AUG 01', wide ? 1 : 0, wide ? 1 : 2, WHITE, BLUE);
      return;
    }
    const lift = Math.sin(time * 3.4) > 0 ? 1 : 0;
    const left = Math.floor((board.columns - 13) / 2);
    const top = Math.max(2, Math.floor((rows - 8) / 2) + 1);
    board.center(`${Math.round(161 * ramp(at, 2.05, 2.9))} WORKOUTS`, wide ? 0 : 1, BLACK, YELLOW);
    sprite(board, LIFTER[lift], left, top, { 1: YELLOW, 2: WHITE, 3: RED });
    for (let x = 0; x < board.columns; x++) board.color(x, Math.min(rows - 1, top + 9), GREY);
  },

  hours(board, { at, rows, time }) {
    if (at < 1.75) {
      const total = board.columns * rows;
      const work = Math.round((total * 88) / 365) * ramp(at, 0.2, 0.8);
      const asleep = Math.round((total * 99) / 365) * ramp(at, 0.7, 1.3);
      for (let i = 0; i < total; i++) {
        const row = Math.floor(i / board.columns);
        const column = i % board.columns;
        if (i < work) board.color(column, row, BLUE);
        else if (total - i <= asleep) board.color(column, row, '#4b3f9e');
      }
      if (at > 0.7) board.write('WORK 88 DAYS', 1, 1, WHITE, BLUE);
      if (at > 1.2) board.write('SLEEP 99 DAYS', 1, rows - 2, WHITE, '#4b3f9e');
      return;
    }
    const alarms = Math.round(68 * ramp(at, 1.85, 2.7));
    const top = Math.max(0, Math.floor((rows - 9) / 2));
    board.center(`${alarms} ALARMS`, top, BLACK, YELLOW);
    HOURS.forEach((hour, i) => {
      if (at < 1.95 + i * 0.1) return;
      const ringing = Math.floor(time * 2.2) % HOURS.length === i;
      board.center(hour, top + 2 + i, ringing ? WHITE : YELLOW, ringing ? RED : BLACK);
    });
  },

  music(board, { at, time, rows }) {
    const beat = Math.floor(time * 5);
    for (let x = 0; x < board.columns; x++) {
      const swing = Math.abs(Math.sin(x * 0.9 + beat * 0.7) * 0.6 + Math.sin(x * 0.37 - beat * 1.13) * 0.5);
      const height = Math.round(clamp(swing * ramp(at, -0.2, 0.5)) * (rows - 3)) + 1;
      for (let y = 0; y < height; y++) board.color(x, rows - 1 - y, BARS[Math.max(0, BARS.length - 1 - Math.floor((y / (rows - 2)) * BARS.length))]);
    }
    const line = at < 1.6 ? `${number(18000 * ramp(at, 0.2, 1.1))} MINUTES` : at < 2.1 ? '1,001 ARTISTS' : '2,104 SONGS';
    board.center(line, 1, BLACK, WHITE);
  },

  beer(board, { at, rows, time }) {
    if (at < 1.55) {
      // The board is the glass.
      const level = ramp(at, 0.1, 1.1) * (rows - 2);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < board.columns; x++) {
          const depth = y - (rows - level);
          if (depth < 0) continue;
          const foam = depth < 2;
          const bubble = (x * 7 + y * 3 + Math.floor(time * 3) * 3) % 23 === 0;
          board.color(x, y, foam ? WHITE : bubble ? '#ffe08a' : ['#f5b21c', '#eda50f'][(x + y) % 2]);
        }
      }
      board.center(`${number(298 * ramp(at, 0.1, 1.1))} PINTS`, 0, BLACK, WHITE);
      return;
    }
    const grown = clamp((at - 2.05) / 1.1) ** 2.4;
    const value = 1749.66 * (201699.53 / 1749.66) ** clamp((at - 2.05) / 1.1);
    const money = at > 3.15 ? 201699.53 : value;
    for (let x = 0; x < board.columns; x++) {
      const share = x / (board.columns - 1);
      if (share > clamp((at - 2.05) / 1.1)) break;
      const height = 1 + Math.round(share ** 4 * (rows - 6) + Math.abs(Math.sin(x * 2.3)) * share * 1.4);
      for (let y = 0; y < height; y++) board.color(x, rows - 1 - y, GREEN);
    }
    board.write('AAPL', 1, 1, BLACK, WHITE);
    board.write(grown ? '1994-2015' : '1994', 6, 1, YELLOW);
    board.write(`$${money.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 1, 3, BLACK, YELLOW);
  },

  smoke(board, { at, rows }) {
    const days = Math.round(333 * ramp(at, 0.2, 1.3));
    const top = Math.max(0, Math.floor((rows - 9) / 2));
    board.center('DAYS WITHOUT', top, WHITE);
    const next = big(board, String(days), top + 2, days === 333 ? GREEN : WHITE);
    board.center('A CIGARETTE', next + 1, WHITE);
  },

  rocket(board, { at, rows, time }) {
    const count = 10 - Math.floor(clamp((at - 0.15) / 1.1) * 10.99);
    if (at < 1.3) {
      const top = Math.max(1, Math.floor((rows - 5) / 2));
      const paper = count < 4 ? RED : YELLOW;
      big(board, String(Math.max(0, count)), top, paper);
      return;
    }
    const height = clamp((at - 1.35) / 1.5) ** 1.8;
    for (let y = 0; y < board.rows; y++) {
      for (let x = 0; x < board.columns; x++) {
        const star = (x * 31 + y * 17) % 29 === 0;
        board.color(x, y, height > 0.55 ? (star ? WHITE : '#0b1030') : height > 0.25 ? '#1f4f9e' : BLUE);
      }
    }
    const left = Math.floor((board.columns - 5) / 2);
    const top = Math.round((rows - 7) * (1 - height) - height * 12);
    const plume = Math.floor(time * 9);
    for (let y = top + 7; y < board.rows; y++) {
      const spread = Math.min(board.columns / 2, 1 + (y - top - 7) * 0.45);
      for (let x = Math.ceil(-spread); x <= spread; x++) {
        const hot = y - top < 10;
        board.color(left + 2 + x, y, hot ? ((x + y + plume) % 2 ? YELLOW : RED) : (x * 3 + y + plume) % 4 ? WHITE : '#c9ced6');
      }
    }
    sprite(board, ROCKET, left, top, { 1: WHITE, 2: SKY, 3: RED });
  },

  end(board, { rows, typed, time, wide }) {
    const top = Math.max(1, Math.floor(rows / 2) - 2);
    board.center('WHERE TO NEXT', top, WHITE);
    const width = Math.min(board.columns - 2, 17);
    const left = Math.floor((board.columns - width) / 2);
    const text = typed || (Math.floor(time / 2.6) % 3 === 0 ? 'SCOTLAND' : Math.floor(time / 2.6) % 3 === 1 ? 'BUDAPEST' : 'THE MOON');
    board.write(text.slice(-width).padEnd(width), left, top + 2, BLACK, YELLOW);
    if (typed && time % 1 < 0.5 && typed.length < width) board.put(left + typed.length, top + 2, '_', BLACK, YELLOW);
    if (wide) board.center('SEE YOU IN 2016', top + 4, WHITE);
  },
};
