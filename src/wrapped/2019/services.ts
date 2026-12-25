/** The services of 2019. Each one paints its page from where the scroll is. */
import { clamp, mix, smooth } from '../engine';
import { BLACK, BLUE, CYAN, GREEN, PINK, RED, WHITE, WIDTH, YELLOW, type Page } from './videotex';

export interface Call {
  /** Screens scrolled in this scene */
  at: number;
  time: number;
}
const ramp = (at: number, from: number, to: number) => smooth(clamp((at - from) / (to - from)));
const number = (value: number) => Math.round(value).toLocaleString('en-US');
const typed = (text: string, share: number) => text.slice(0, Math.round(text.length * clamp(share)));

function header(page: Page, title: string, paper: number, ink = BLACK) {
  page.fill(0, 0, 40, 3, paper);
  page.text(title, 1, 1, { ink, paper, wide: title.length < 18 });
  page.text('3615 YOLO', 30, 0, { ink, paper });
}
function footer(page: Page, text: string, paper: number, ink = BLACK) {
  page.fill(0, 23, 40, 1, paper);
  page.text(text, 1, 23, { ink, paper });
}

const LETTERS: Record<string, string[]> = {
  Y: ['11000011', '11000011', '01100110', '01100110', '00111100', '00011000', '00011000', '00011000', '00011000', '00011000'],
  O: ['00111100', '01111110', '11100111', '11000011', '11000011', '11000011', '11000011', '11100111', '01111110', '00111100'],
  L: ['11000000', '11000000', '11000000', '11000000', '11000000', '11000000', '11000000', '11000000', '11111111', '11111111'],
};
function yolo(page: Page, x: number, y: number, scale: number, ink: (column: number, row: number) => number) {
  [...'YOLO'].forEach((letter, k) =>
    LETTERS[letter].forEach((row, j) => {
      for (let i = 0; i < 8; i++) if (row[i] === '1') page.block(x + (k * 10 + i) * scale, y + j * scale, scale, scale, ink(k * 10 + i, j));
    }),
  );
}

/** Two steps of a runner, 9 by 12 */
const runner = (shirt: number) => [
  ['...000...', '...333...', '...333...', '..111.1..', '.111111..', '1.1111...', '..1111...', '..4444...', '.44..44..', '.33...33.', '33.....3.', '7......77'],
  ['...000...', '...333...', '...333...', '..111....', '..1111...', '..11111..', '..1111...', '..444....', '..4444...', '...333...', '...3.3...', '...77.7..'],
].map((rows) => rows.map((row) => row.replace(/1/g, String(shirt)).replace(/0/g, '1')));

/** Two rows of cells: each has one ink and one paper, so the salad and the meat are papers. */
function burger(page: Page, x: number, y: number) {
  page.fill(x + 1, y, 2, 1, GREEN);
  page.fill(x, y + 1, 4, 1, RED);
  page.block(x * 2 + 1, y * 3, 6, 2, YELLOW);
  page.block(x * 2, y * 3 + 1, 8, 1, YELLOW);
  page.block(x * 2, y * 3 + 4, 8, 2, YELLOW);
}

const TRUCK = [
  '....333333333333333333....', '...33333333333333333333...', '...333333333333333333333..', '...3333333333333333344433.', '...33333444444333333444433', '...33333334433333333444443',
  '...33333444444333333444443', '...33333333333333333333333', '...33333333333333333333333', '...33333333333333333333333', '...44444444444444444444444', '...33000333333333330003333', '.....070...........070....', '.....000...........000....',
];

const HOUSE = ['.....11.....', '...111111...', '.1111111111.', '111111111111', '.7777777777.', '.7447777447.', '.7447007447.', '.7777007777.', '.7777007777.'];
const SAD = ['..333333..', '.33333333.', '3330330333', '3330330333', '3333333333', '3333003333', '3330330333', '.33333333.', '..333333..'];

const ROCKET = ['....7....', '....7....', '...777...', '...777...', '...000...', '...777...', '...777...', '...777...', '..77777..', '..70707..', '..77777..', '..77777..', '..77777..', '..77777..', '..00000..', '..77777..', '.7777777.', '.7771777.', '777717777', '7.70707.7'];

/** Kilos, month after month, read on the curve of the scale */
const WEIGHT = [60.1, 60.2, 60.1, 59.6, 59.8, 60, 60.3, 60.5, 60.4, 59.9, 58.9, 58];
const CHECKS = ['Macular degeneration', 'Alpha-1 antitrypsin', 'BRCA1 and BRCA2', 'Celiac disease', 'High cholesterol', 'G6PD deficiency', 'Amyloidosis', 'Hemochromatosis', 'Thrombophilia', 'Alzheimer', 'Polyposis', 'Parkinson', 'Type 2 diabetes'];
const SPENT: [name: string, sum: number, ink: number][] = [
  ['Rent', 11802, RED], ['Bills', 7116, PINK], ['Restaurants', 3194, YELLOW], ['Groceries', 2396, GREEN], ['Travels', 1981, CYAN], ['Bars', 1592, YELLOW],
  ['Uber, trains', 1053, CYAN], ['Going out', 681, PINK], ['Clothes', 257, WHITE], ['Haircuts', 144, WHITE], ['Books', 104, GREEN], ['Doctors', 100, RED],
];
const PIG = ['.....................', '....55.........55....', '....5555555555555....', '..55555555000555555..', '.5555555555555555555.', '555505555555555555555', '555555555555555555555', '555555555555555555555', '555555555555555555555', '.5555555555555555555.', '..55555555555555555..', '...555.........555...', '...555.........555...'];

export const SERVICES: Record<string, (page: Page, call: Call) => void> = {
  cover(page, { time }) {
    page.clear(BLUE);
    for (let k = 0; k < 9; k++) page.block(0, 6 + k * 7, WIDTH, 1, k % 2 ? PINK : CYAN);
    page.fill(2, 4, 36, 11, BLACK);
    const wave = Math.floor(time * 5);
    yolo(page, 1 + 1, 15, 2, (i, j) => [YELLOW, GREEN, CYAN, PINK, RED][Math.floor((i + j + wave) / 5) % 5]);
    page.text('3615', 3, 1, { ink: YELLOW, tall: true, wide: true });
    page.text('REPORT 2019', 17, 1, { ink: WHITE, tall: true, wide: true });
    page.center(' Welcome to my fifth YOLO report. ', 16, { ink: BLACK, paper: YELLOW });
    page.center(' I am 32.599285635 years old. ', 18, { ink: BLACK, paper: CYAN });
    if (time % 1 < 0.6) page.center(' Press SUITE to connect ', 21, { ink: WHITE, paper: RED });
  },

  menu(page, { time }) {
    page.clear();
    page.fill(0, 0, 40, 5, YELLOW);
    page.text('MENU', 2, 1, { ink: BLACK, paper: YELLOW, tall: true, wide: true });
    page.text('A year of my life, by phone', 12, 2, { ink: BLUE, paper: YELLOW });
    const rows = ['Friends and family', 'My second marathon', 'Weather of my walks', 'What time I go to bed', 'Muscles and health', 'Your phone bill', 'Tonight on TV, and books', 'The Top 5', 'Behind the Curtain', 'My money, all of it'];
    const lit = Math.floor(time * 1.5) % rows.length;
    rows.forEach((title, i) => {
      const ink = [CYAN, YELLOW, GREEN, PINK, WHITE][i >> 1];
      const y = 7 + i + (i >> 1);
      page.text(String((i + 1) % 10), 3, y, { ink: BLACK, paper: ink });
      page.text(title + (i === lit ? ' <' : ''), 6, y, { ink });
    });
    footer(page, 'Type a number, then ENVOI', WHITE);
    page.text(time % 0.8 < 0.45 ? '_' : ' ', 28, 23, { ink: BLACK, paper: WHITE });
  },

  friends(page, { at, time }) {
    page.clear();
    header(page, '3611 DIRECTORY', CYAN);
    const cards: [string, string, number, string][] = [
      ['My parents', 'The south of France', 2, 'Seen 2 times'],
      ['My best friends', 'The south of France', 3, 'Seen 3 times'],
      ['The other best friends', 'The south of France', 0, 'Not even once'],
    ];
    cards.forEach(([name, place, seen, answer], i) => {
      const from = 0.05 + i * 0.5;
      if (at < from - 0.05 && i) return;
      const y = 4 + i * 5;
      page.text('Name:', 1, y, { ink: CYAN });
      page.text(typed(name, (at - from + 0.15) / 0.2).padEnd(24, '.'), 8, y);
      page.text('Town:', 1, y + 1, { ink: CYAN });
      page.text(typed(place, (at - from) / 0.15).padEnd(24, '.'), 8, y + 1);
      if (at < from + 0.15) return;
      page.text(answer, 8, y + 2, { ink: seen ? GREEN : time % 1 < 0.6 ? RED : YELLOW, tall: true });
      if (seen) for (let k = 0; k < seen; k++) page.sprite(HOUSE, 44 + k * 12, y * 3 + 6);
      else page.sprite(SAD, 68, y * 3 + 4 + Math.round(Math.sin(time * 3)));
    });
    if (at > 1.45) {
      page.fill(0, 19, 40, 4, BLUE);
      page.lines('They live 3.5 hours from Paris. A big black hole absorbs your free time here. I will try to do better.', 1, 19, 38, { ink: YELLOW, paper: BLUE });
    }
    footer(page, '2018 was bad. 2019 was even worse.', CYAN);
  },

  marathon(page, { at, time }) {
    if (at < 1.95) {
      page.clear(BLUE);
      header(page, 'LOCH NESS LIVE', GREEN);
      // Two of me run the same race, three years apart.
      const share = ramp(at, 0.1, 1.4);
      [
        { y: 15, year: '2016', final: 232.87, ink: RED },
        { y: 36, year: '2019', final: 246.73, ink: PINK },
      ].forEach(({ y, year, final, ink }) => {
        const minutes = Math.min(final, 246.73 * share);
        const done = minutes / final;
        page.fill(0, y / 3, 40, 5, GREEN);
        for (let i = 0; i < WIDTH; i++) if ((i + Math.round(done * 160)) % 8 < 4) page.dot(i, y + 13, WHITE);
        for (let k = 0; k < 6; k++) {
          const x = ((k * 17 - done * 160) % 102 + 102) % 102 - 12;
          page.sprite(['..0..', '.000.', '00000', '..1..'], x, y + 1);
        }
        const step = done < 1 ? Math.floor(time * 7) % 2 : 1;
        page.sprite(runner(ink === RED ? 1 : 5)[step], 4 + done * 58, y + 2);
        page.block(75, y + 1, 1, 13, WHITE);
        page.sprite(['7070', '0707', '7070'], 76, y + 1);
        const clock = `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}:${String(Math.round((minutes * 60) % 60) % 60).padStart(2, '0')}`;
        page.text(` Me in ${year}  ${clock} `, 0, y / 3 + 5, { ink: BLACK, paper: done === 1 ? YELLOW : WHITE });
      });
      if (share === 1) page.text('14 minutes slower', 1, 19, { ink: YELLOW, paper: BLUE, wide: true, tall: true });
      else page.text('42.03 kilometers', 1, 19, { ink: WHITE, paper: BLUE, wide: true, tall: true });
      footer(page, share === 1 ? 'I was pretty disappointed.' : 'My second one, on October 6.', GREEN);
    } else {
      page.clear();
      header(page, 'THE COUNTER', RED, WHITE);
      const share = ramp(at, 2, 2.9);
      const eaten = Math.round(147 * share);
      const above = Math.max(0, Math.ceil(eaten / 8) - 4);
      for (let i = above * 8; i < eaten; i++) burger(page, (i % 8) * 5, 4 + (Math.floor(i / 8) - above) * 3);
      page.fill(0, 17, 40, 6, BLACK);
      page.text(`${number(79658 * share)} kcal`, 1, 17, { ink: YELLOW, tall: true, wide: true });
      page.text(`= ${eaten} Big Macs`, 23, 18, { ink: WHITE });
      page.lines('121 runs, 1,140 kilometers and 110 hours. 81% more than in 2018, and nearly as far as Florence.', 1, 20, 38, { ink: CYAN });
      footer(page, 'This does not seem a lot for 110 hours.', RED, WHITE);
    }
  },

  weather(page, { at, time }) {
    const winter = at > 1.15;
    page.clear(winter ? BLUE : CYAN);
    header(page, 'WEATHER OF MY WALKS', winter ? WHITE : YELLOW);
    if (!winter) {
      const turn = time * 0.6;
      for (let k = 0; k < 12; k++) {
        const angle = turn + (k * Math.PI) / 6;
        const [c, s] = [Math.cos(angle), Math.sin(angle) * 0.83];
        for (const push of [0, 0.05]) page.line(20 + Math.cos(angle + push) * 14, 32 + s * 14, 20 + c * (18 + (k % 2) * 3), 32 + s * (18 + (k % 2) * 3), YELLOW);
      }
      page.disc(20, 32, 11, YELLOW);
      page.text('AUGUST', 21, 5, { ink: BLUE, wide: true, tall: true });
      page.text(number(15512 * ramp(at, 0, 0.7)), 21, 8, { ink: RED, wide: true, tall: true });
      page.text('steps a day', 21, 10, { ink: BLACK });
      page.text('My best month, like', 21, 12, { ink: BLACK });
      page.text('every summer.', 21, 13, { ink: BLACK });
    } else {
      page.disc(12, 25, 8, WHITE);
      page.disc(22, 21, 11, WHITE);
      page.disc(31, 26, 7, WHITE);
      for (let k = 0; k < 26; k++) {
        const y = (k * 7 + time * 34) % 26;
        const x = 5 + ((k * 11) % 34) - y * 0.2;
        page.line(x, 33 + y * 0.7, x - 0.6, 34 + y * 0.7, CYAN);
      }
      page.text('NOVEMBER', 21, 5, { ink: YELLOW, wide: true, tall: true });
      page.text(number(mix(15512, 10459, ramp(at, 1.2, 1.7))), 21, 8, { ink: WHITE, wide: true, tall: true });
      page.text('steps a day', 21, 10, { ink: WHITE });
      page.text('My worst one. Still', 21, 12, { ink: WHITE });
      page.text('more than advised.', 21, 13, { ink: WHITE });
    }
    // A walker below, whatever the weather
    const ground = 56;
    page.fill(0, 17, 40, 2, GREEN);
    const step = Math.floor(time * 5) % 2;
    page.sprite(runner(winter ? 1 : 5)[step], 6 + ((time * 5) % 66), ground - 13);
    page.fill(0, 19, 40, 4, BLACK);
    page.text(number(4787370), 1, 19, { ink: YELLOW, wide: true, tall: true });
    page.text('steps this year', 20, 20, { ink: WHITE });
    page.text('2,970 km, almost Paris to Moscow. +13%.', 1, 22, { ink: CYAN });
    footer(page, 'The sun decides how much we walk.', winter ? WHITE : YELLOW);
  },

  sleep(page, { at, time }) {
    page.clear();
    header(page, 'WAKE-UP SERVICE', PINK);
    page.text('What time I go to bed', 1, 4, { ink: PINK });
    const nights: [string, string, number][] = [['Sunday', '11:26 pm', 0], ['Monday', '11:33 pm', 7], ['Tuesday', '11:44 pm', 18], ['Wednesday', '11:58 pm', 32], ['Thursday', '12:06 am', 40], ['Friday', '1:09 am', 103], ['Saturday', '1:04 am', 98]];
    nights.forEach(([day, hour, late], i) => {
      const share = ramp(at, 0.05 + i * 0.1, 0.35 + i * 0.1);
      const long = (14 + late * 0.225) * share;
      const y = 6 + i;
      page.text(day, 1, y, { ink: late > 90 ? YELLOW : WHITE });
      page.block(24, y * 3, long, 2, late > 90 ? YELLOW : late > 25 ? PINK : BLUE);
      if (share === 1) page.text(hour, 32, y, { ink: late > 90 ? YELLOW : CYAN });
    });
    for (let k = 0; k < 14; k++) if (Math.floor(time * 2 + k * 1.7) % 4) page.dot((k * 29) % 80, 42 + ((k * 5) % 9), k % 3 ? WHITE : YELLOW);
    if (at > 1.2) {
      page.disc(66, 47, 6, YELLOW);
      page.disc(63, 45, 5, BLACK);
      page.text('10 minutes', 1, 15, { ink: YELLOW, wide: true, tall: true });
      page.text('to fall asleep. The later I go', 1, 18, { ink: WHITE });
      page.text('to bed, the faster it goes.', 1, 19, { ink: WHITE });
      page.text('98 days asleep in 2019, 6 more than', 1, 21, { ink: CYAN });
      page.text('in 2018. I moved closer to my job.', 1, 22, { ink: CYAN });
    }
    footer(page, 'Alarm set for 5:30 am', PINK);
    if (time % 1 < 0.5) page.text('*', 38, 23, { ink: BLACK, paper: PINK });
  },

  muscles(page, { at, time }) {
    page.clear();
    header(page, '3615 MUSCLE', YELLOW);
    const share = ramp(at, 0.05, 1.1);
    const up = (Math.sin(time * 4) + 1) / 2;
    // Pull-ups
    page.block(4, 15, 26, 2, CYAN);
    const y = 19 + (1 - up) * 8;
    page.block(12, y - 1, 9, 9, YELLOW);
    page.block(12, y - 2, 9, 3, RED);
    page.dot(15, y + 3, BLACK);
    page.dot(18, y + 3, BLACK);
    for (const x of [8, 24]) {
      page.block(x, 16, 2, y - 7, YELLOW);
      page.block(x < 12 ? 8 : 20, y + 8, 6, 2, YELLOW);
    }
    page.block(11, y + 8, 11, 10, RED);
    page.block(11, y + 18, 11, 4, BLUE);
    page.block(12, y + 22, 3, 9, YELLOW);
    page.block(18, y + 22, 3, 9, YELLOW);
    page.fill(0, 5, 2, 14, BLACK);
    (['abs', 'sit-ups', 'pull-ups'] as const).forEach((name, i) => {
      page.text(number(15600 * share), 18, 5 + i * 4, { ink: [CYAN, GREEN, PINK][i], wide: true, tall: true });
      page.text(name, 31, 6 + i * 4, { ink: WHITE });
    });
    page.fill(0, 20, 40, 3, BLUE);
    page.lines('100 of each, 3 times a week. Next step: 2 to 3 kilos of muscle.', 1, 20, 38, { ink: YELLOW, paper: BLUE });
    footer(page, 'I quit Freeletics for this.', YELLOW);
  },

  scale(page, { at, time }) {
    page.clear();
    header(page, 'THE SCALE', CYAN);
    const share = ramp(at, 0, 0.9);
    const x = (month: number) => 9 + (month / 11.6) * 68;
    const y = (kilos: number) => 54 - (kilos - 57.5) * 8.5;
    for (let kilos = 58; kilos <= 60; kilos++) {
      page.text(String(kilos), 1, Math.floor(y(kilos) / 3), { ink: CYAN });
      for (let i = 9; i < 78; i += 3) page.dot(i, y(kilos), BLUE);
    }
    const month = share * (WEIGHT.length - 1);
    for (let i = 0; i <= month * 8; i++) {
      const at = Math.min(WEIGHT.length - 2, Math.floor(i / 8));
      const kilos = mix(WEIGHT[at], WEIGHT[at + 1], i / 8 - at);
      page.block(x(i / 8), y(kilos), 1, 2, YELLOW);
    }
    const here = Math.min(WEIGHT.length - 2, Math.floor(month));
    const now = mix(WEIGHT[here], WEIGHT[here + 1], month - here);
    if (share < 1 || time % 1 < 0.6) page.disc(x(month), y(now), 2, RED, 1);
    page.text(`${now.toFixed(1)} kg`, 1, 4, { ink: YELLOW, wide: true, tall: true });
    page.text(share < 0.75 ? 'January to' : 'December. It is always', 18, 4, { ink: WHITE });
    page.text(share < 0.75 ? 'December' : 'like this in winter.', 18, 5, { ink: WHITE });
    page.fill(0, 19, 40, 4, BLUE);
    page.lines(at < 1.2 ? 'My guess: the days are shorter, so I skip more dinners.' : 'I would like 62 or 63. The plan: the same running, and more muscle.', 1, 20, 38, { ink: YELLOW, paper: BLUE });
    footer(page, 'Please step off the scale.', CYAN);
  },

  dna(page, { at, time }) {
    if (at < 1.35) {
      page.clear(BLACK);
      header(page, '3615 ANCESTORS', PINK);
      for (let i = 0; i < 46; i++) {
        const turn = i * 0.24 + time * 1.4;
        const [a, b] = [Math.sin(turn) * 11, Math.sin(turn + Math.PI) * 11];
        if (i % 4 === 0) page.line(16 + a, 11 + i, 16 + b, 11 + i, i < 46 * ramp(at, 0, 0.8) ? (i < 23 ? BLUE : PINK) : WHITE);
        page.block(15 + a, 11 + i, 2, 1, i < 23 ? CYAN : YELLOW);
        page.block(15 + b, 11 + i, 2, 1, i < 23 ? CYAN : YELLOW);
      }
      page.text('50%', 18, 5, { ink: CYAN, wide: true, tall: true });
      page.text('European', 18, 7, { ink: WHITE });
      page.text('10% less than', 18, 8, { ink: WHITE });
      page.text('in 2018', 18, 9, { ink: WHITE });
      page.text('50%', 18, 12, { ink: YELLOW, wide: true, tall: true });
      page.text('Western Asian and', 18, 14, { ink: WHITE });
      page.text('North African', 18, 15, { ink: WHITE });
      page.fill(0, 20, 40, 3, BLUE);
      page.lines('They adjusted my results. I find that amazing.', 1, 20, 38, { ink: YELLOW, paper: BLUE });
      footer(page, 'Same me, new numbers.', PINK);
      return;
    }
    page.clear();
    header(page, 'THE LAB', GREEN);
    const share = ramp(at, 1.4, 2.1);
    CHECKS.forEach((name, i) => {
      if (i > share * CHECKS.length) return;
      page.text(name, 1, 4 + i, { ink: i ? WHITE : YELLOW });
      if (i < share * CHECKS.length - 0.5 || share === 1) page.text(i ? 'OK' : 'found, same risk', i ? 37 : 23, 4 + i, { ink: i ? GREEN : YELLOW });
    });
    page.fill(0, 18, 40, 5, BLUE);
    page.lines(share === 1 ? '13 checks, one variant, no higher risk. But no luck with milk: probably intolerant.' : 'Reading the report...', 1, 19, 38, { ink: WHITE, paper: BLUE });
    footer(page, 'Source: a DNA test from New York', GREEN);
  },

  bill(page, { at, time }) {
    page.clear();
    header(page, 'YOUR PHONE BILL', GREEN);
    page.text('Computer', 1, 4, { ink: GREEN });
    page.text(`${number(1564 * ramp(at, 0, 0.5))} hours`, 27, 4);
    page.text('iPhone, about', 1, 5, { ink: GREEN });
    page.text(`${number(1460 * ramp(at, 0.25, 0.7))} hours`, 27, 5);
    page.block(2, 19, 76, 1, GREEN);
    const total = 1564 * ramp(at, 0, 0.5) + 1460 * ramp(at, 0.25, 0.7);
    page.text(`${number(total)} hours online`, 1, 7, { ink: YELLOW, wide: true, tall: true });
    page.text(`or ${Math.round(total / 24)} days. That sounds crazy.`, 1, 10, { ink: WHITE });
    if (at < 1.35) {
      // The coins fall.
      for (let k = 0; k < 16; k++) {
        const fall = clamp(ramp(at, 0.5 + k * 0.03, 0.8 + k * 0.03));
        if (fall > 0) page.disc(8 + ((k * 23) % 64), mix(33, 63 - Math.floor(k / 8) * 6, fall), 3, k % 2 ? YELLOW : WHITE);
      }
      if (time % 1.2 < 0.8) page.center(' On a Minitel, I would be ruined. ', 13, { ink: BLACK, paper: YELLOW });
    } else {
      const apps: [string, number, number][] = [['Emails', 225, RED], ['Slack', 195, PINK], ['LinkedIn', 149, BLUE], ['Docs', 115, CYAN], ['Sheets', 102, GREEN], ['Notes', 52, YELLOW], ['Facebook', 2, WHITE]];
      apps.forEach(([name, hours, ink], i) => {
        const share = ramp(at, 1.4 + i * 0.05, 1.7 + i * 0.05);
        page.text(name, 1, 12 + i, { ink: WHITE });
        page.block(20, (12 + i) * 3, Math.max(1, hours * 0.2 * share), 2, ink);
        page.text(`${Math.round(hours * share)} h`, 34, 12 + i, { ink: WHITE });
      });
      page.text('Facebook lost. 60% less than in 2018.', 1, 21, { ink: YELLOW });
    }
    footer(page, 'Thank you for your patience.', GREEN);
  },

  tv(page, { at, time }) {
    if (at < 1.35) {
      page.clear(BLACK);
      const lift = ramp(at, 0.35, 1.25);
      for (let k = 0; k < 22; k++) page.dot((k * 31) % 52, 12 + ((k * 17 + lift * 60) % 46), k % 4 ? WHITE : CYAN);
      header(page, 'TONIGHT ON TV', BLUE, WHITE);
      const y = 40 - lift * 62;
      if (lift > 0) for (let k = 0; k < 40; k++) {
        const down = (k * 5 + time * 40) % 26;
        page.dot(21 + Math.sin(k * 3.7) * (1 + down * 0.22), y + 20 + down, [YELLOW, RED, WHITE][k % 3]);
      }
      page.sprite(ROCKET, 17, y);
      if (lift < 0.5) page.block(4, 61 + lift * 40, 34, 2, GREEN);
      const shows: [string, string, string, number][] = [['8:50', 'Joker', 'My movie of 2019', RED], ['10:35', 'Apollo 11', 'No voice over!', CYAN], ['0:15', 'Morning Show', 'What a finale.', YELLOW]];
      shows.forEach(([hour, name, note, ink], i) => {
        const line = 5 + i * 5;
        page.text(hour, 24, line, { ink });
        page.text(name, 24, line + 1, { ink: WHITE, tall: true });
        page.text(note.slice(0, 16), 24, line + 3, { ink });
      });
      page.fill(0, 21, 40, 2, BLACK);
      page.text('21 movies, 42 hours. Three in May,', 1, 21, { ink: WHITE });
      page.text('none in August.', 1, 22, { ink: WHITE });
      footer(page, 'Lift-off with SUITE', BLUE, WHITE);
    } else {
      page.clear();
      header(page, 'THE BOOK CLUB', RED, WHITE);
      const share = ramp(at, 1.4, 2);
      for (let k = 0; k < Math.round(12 * share); k++) {
        const tall = 14 + ((k * 7) % 9);
        page.block(4 + k * 6, 44 - tall, 4, tall, [RED, CYAN, GREEN, PINK, BLUE, WHITE][k % 6]);
        page.block(4 + k * 6, 44 - tall + 4, 4, 2, YELLOW);
      }
      page.block(2, 44, 76, 2, YELLOW);
      page.text(`${number(3338 * share)} pages`, 1, 4, { ink: YELLOW, wide: true, tall: true });
      page.text('in 12 books', 26, 5, { ink: WHITE });
      page.text('Best essay:', 1, 17, { ink: CYAN });
      page.text('Reinventing Organizations', 14, 17);
      page.text('Best story:', 1, 18, { ink: CYAN });
      page.text('Red Notice', 14, 18);
      page.lines('9 pages a day. That is all it takes to read one book a month.', 1, 20, 38, { ink: GREEN });
      footer(page, 'Also: 229 articles', RED, WHITE);
    }
  },

  top(page, { at, time }) {
    page.clear(PINK);
    for (let k = 0; k < 5; k++) for (let i = 0; i < 40; i++) {
      const x = i * 2 + ((k * 2 + Math.floor(time * 6)) % 4);
      if ((i + k) % 6 === 0) page.block(x, 9 + k * 12, 2, 12, WHITE);
    }
    header(page, 'THE TOP 5', YELLOW);
    const artists = ['Pomme', 'Thérapie TAXI', 'Billie Eilish', 'The Pirouettes', 'Angèle'];
    artists.forEach((name, i) => {
      const share = ramp(at, 0.05 + i * 0.16, 0.25 + i * 0.16);
      if (!share) return;
      const rank = 5 - i;
      const x = Math.round((1 - share) * 40) + 2;
      const y = 4 + (rank - 1) * 3;
      page.fill(x, y, 36, 2, rank === 1 ? YELLOW : BLACK);
      page.text(String(rank), x + 1, y, { ink: rank === 1 ? RED : YELLOW, tall: true, wide: true });
      page.text(name, x + 5, y, { ink: rank === 1 ? BLACK : WHITE, tall: true, wide: name.length < 15 });
    });
    page.fill(0, 19, 40, 4, BLUE);
    if (at < 1.2) page.lines('Looks like I have turned into a teenager. My favorite is still the Beatles.', 1, 20, 38, { ink: YELLOW, paper: BLUE });
    else {
      page.text(`${number(mix(22174, 45442, ramp(at, 1.25, 1.8)))} min`, 1, 19, { ink: YELLOW, paper: BLUE, wide: true, tall: true });
      page.text('31.5 days, twice as much as in 2018.', 1, 21, { ink: WHITE, paper: BLUE });
    }
    footer(page, 'Your vote counts double', YELLOW);
  },

  curtain(page, { at, time }) {
    page.clear();
    const open = ramp(at, 0.2, 1);
    page.disc(40, 33, 26, BLUE, 0.7);
    page.text('BEHIND', 14, 6, { ink: YELLOW, wide: true, tall: true });
    page.text('THE CURTAIN', 9, 8, { ink: YELLOW, wide: true, tall: true });
    page.text(number(1628 * ramp(at, 0.8, 1.5)), 13, 12, { ink: WHITE, wide: true, tall: true });
    page.text('people', 22, 13, { ink: WHITE });
    page.text('in the audience', 12, 15, { ink: CYAN });
    // Two halves of red velvet
    const edge = mix(41, 9, open);
    for (let y = 0; y < 54; y++) {
      const hang = edge + Math.sin(y * 0.16 + time * 1.4) * open * 1.6 + (y / 54) * open * 3;
      for (let x = 0; x < hang; x++) {
        const fold = Math.floor((x / hang) * 9 + Math.sin(time + y * 0.05) * 0.2) % 2;
        const ink = y > 50 ? YELLOW : fold ? RED : PINK;
        page.dot(x, y, ink);
        page.dot(79 - x, y, ink);
      }
    }
    page.fill(0, 18, 40, 5, BLACK);
    for (let k = 0; k < 9; k++) page.disc(4 + k * 9, 56 + (Math.floor(time * 3 + k * 1.3) % 3 ? 0 : -1), 3, k % 2 ? CYAN : GREEN);
    page.fill(0, 19, 40, 4, BLACK);
    page.lines(at < 0.9 ? 'October 27. A new baby I had not planned is born.' : 'My first newsletter, for people who want business to be more human. Two issues so far.', 1, 20, 38, { ink: WHITE });
    footer(page, 'Unplanned baby of the year', RED, WHITE);
  },

  money(page, { at, time }) {
    page.clear(CYAN);
    header(page, 'SAVINGS BANK', YELLOW, BLUE);
    page.text('Two old trucks of La Poste', 1, 4, { ink: BLACK });
    page.disc(66, 21, 6, YELLOW);
    page.fill(0, 13, 40, 2, GREEN);
    page.fill(0, 15, 40, 2, BLACK);
    const roll = ramp(at, -0.1, 0.9);
    for (let i = 0; i < 10; i++) page.block(((i * 9 - time * 14) % 90 + 90) % 90 - 6, 48, 4, 1, WHITE);
    for (const k of [0, 1]) page.sprite(TRUCK, -30 + roll * (74 - k * 34) + Math.sin(time * 9 + k) * 0.5, 30);
    page.fill(0, 17, 40, 6, BLACK);
    const text = at < 1.25 ? 'I bought them with a small bank loan and rented them to strangers. Then they got too old, and I sold them.' : 'I saved more than half of my salary. I spent more on restaurants than on groceries, and more on books than on doctors.';
    page.lines(text, 1, 18, 38, { ink: at < 1.25 ? YELLOW : GREEN });
    footer(page, 'First year I open my accounts', YELLOW, BLUE);
  },

  budget(page, { at, time }) {
    page.clear();
    header(page, 'MY ACCOUNT', GREEN);
    if (at < 1.45) {
      const share = ramp(at, 0, 0.7);
      page.text(`${number(38943 * share)}`, 1, 4, { ink: GREEN, wide: true, tall: true });
      page.text('euros earned,', 16, 4, { ink: WHITE });
      page.text('after taxes', 16, 5, { ink: WHITE });
      page.text('Salary', 1, 7, { ink: CYAN });
      page.block(24, 21, 40 * share, 2, CYAN);
      page.text('34,000', 34, 7);
      page.text('Trucks', 1, 8, { ink: YELLOW });
      page.block(24, 24, 6 * share, 2, YELLOW);
      page.text('5,000', 34, 8);
      // The pig fills up with what is saved.
      const saved = ramp(at, 0.45, 1.15);
      const bounce = saved > 0 && saved < 1 ? Math.round(Math.abs(Math.sin(time * 9)) * 2) : 0;
      page.sprite(PIG, 6, 35 - bounce);
      if (saved > 0 && saved < 1) for (let k = 0; k < 3; k++) page.disc(17, 27 + ((time * 26 + k * 4) % 9), 1, YELLOW);
      page.text(number(21235 * saved), 20, 12, { ink: PINK, wide: true, tall: true });
      page.text('euros saved', 20, 14, { ink: WHITE });
      page.lines('More than half of my salary. That was the goal, and I made it.', 20, 16, 19, { ink: YELLOW });
      footer(page, 'First year I open my accounts', GREEN);
      return;
    }
    page.text('Where the rest went', 1, 4, { ink: YELLOW });
    SPENT.forEach(([name, sum, ink], i) => {
      const share = ramp(at, 1.45 + i * 0.05, 1.75 + i * 0.05);
      page.text(name, 1, 6 + i, { ink: WHITE });
      page.block(28, (6 + i) * 3, Math.max(1, (sum / 11802) * 36 * share), 2, ink);
      page.text(number(sum * share).padStart(6), 33, 6 + i, { ink });
    });
    page.fill(0, 19, 40, 4, BLUE);
    page.lines('More restaurants than groceries: quite normal in Paris. And more books than doctors: thank you, France.', 1, 19, 38, { ink: YELLOW, paper: BLUE });
    footer(page, 'All amounts in euros', GREEN);
  },

  stocks(page, { at, time }) {
    page.clear();
    header(page, 'THE STOCK MARKET', BLUE, WHITE);
    // The quotes run at the bottom of every page.
    const tape = 'APPLE +390%   TESLA +165%   ALIBABA +182%   GOPRO -93%   ';
    const shift = Math.floor(time * 7) % tape.length;
    page.fill(0, 22, 40, 1, YELLOW);
    page.text((tape + tape).slice(shift, shift + 40), 0, 22, { ink: BLACK, paper: YELLOW });
    footer(page, 'I only put what I am ready to lose.', BLUE, WHITE);
    if (at < 1.45) {
      const share = ramp(at, 0, 0.9);
      page.text(number(mix(15652, 26410, share)), 1, 4, { ink: GREEN, wide: true, tall: true });
      page.text('euros of stocks', 16, 5, { ink: WHITE });
      for (let i = 0; i < 74 * share; i++) {
        const height = 8 + (i / 74) ** 1.3 * 26 + Math.sin(i * 0.55) * 2 + Math.sin(i * 0.21) * 3;
        page.block(3 + i, 63 - height, 1, height, GREEN);
        page.block(3 + i, 62 - height, 1, 2, WHITE);
      }
      if (share === 1) page.text(' +136% since I started ', 2, 8, { ink: BLACK, paper: time % 1 < 0.65 ? YELLOW : WHITE });
    } else if (at < 2.6) {
      const drop = ramp(at, 1.5, 1.95);
      page.text('GoPro', 1, 4, { ink: WHITE, wide: true, tall: true });
      page.text(`-${Math.round(93 * drop)}%`, 14, 4, { ink: RED, wide: true, tall: true });
      for (let i = 0; i < 40 * drop; i++) {
        const y = 24 + (1 - Math.exp(-i / 9)) * 32 + Math.sin(i * 1.3) * 1.4;
        page.block(2 + i, y, 1, 65 - y, RED);
      }
      page.lines('Not a smart investment.', 23, 8, 16, { ink: YELLOW });
      page.lines('My managed fund did better:', 23, 12, 16, { ink: WHITE });
      page.text(`+${(18.75 * ramp(at, 1.8, 2)).toFixed(2)}%`, 23, 15, { ink: GREEN, wide: true, tall: true });
      page.lines('without picking anything.', 23, 18, 16, { ink: WHITE });
    } else {
      page.text('And also...', 1, 4, { ink: YELLOW, wide: true });
      const rows: [string, string, number][] = [['5,000 euros', 'in comet, where I work', CYAN], ['20,000 euros', 'made on a flat in Paris', GREEN], ['5 rockets', 'by Lego: 1 to build,', PINK], ['', '4 to sell one day', PINK]];
      rows.forEach(([sum, note, ink], i) => {
        if (at < 2.65 + i * 0.12) return;
        page.text(sum, 1, 7 + i * 2 - (i > 2 ? 1 : 0), { ink });
        page.text(note, 15, 7 + i * 2 - (i > 2 ? 1 : 0), { ink: WHITE });
      });
      for (let k = 0; k < 5; k++) {
        const up = ramp(at, 2.9 + k * 0.05, 3.15 + k * 0.05);
        page.sprite(ROCKET, 6 + k * 14, 66 - 21 * up - (k ? 0 : Math.round(Math.abs(Math.sin(time * 2)) * 2)));
      }
      page.fill(0, 22, 40, 1, YELLOW);
      page.text((tape + tape).slice(shift, shift + 40), 0, 22, { ink: BLACK, paper: YELLOW });
      footer(page, 'I only put what I am ready to lose.', BLUE, WHITE);
    }
  },

  end(page, { time }) {
    page.clear(BLUE);
    for (let k = 0; k < 40; k++) page.dot((k * 37) % 80, 9 + ((k * 23 + time * 12) % 58), [YELLOW, CYAN, PINK, GREEN][k % 4]);
    page.fill(3, 3, 34, 9, BLACK);
    page.center('END OF CALL', 4, { ink: YELLOW, wide: true, tall: true });
    page.center('Duration: 365 days', 7, { ink: WHITE });
    page.center('My goals: 51% reached', 9, { ink: CYAN });
    page.center('I was way too ambitious.', 10, { ink: CYAN });
    page.center('HAPPY 2020', 14, { ink: time % 1 < 0.6 ? WHITE : YELLOW, paper: RED, wide: true, tall: true });
    page.center('everybody', 17, { ink: WHITE });
    footer(page, 'CONNEXION FIN to hang up', WHITE);
  },
};
