/** Everything the small screen can show, drawn once pixel by pixel. */

export type Picture = HTMLCanvasElement;

const INKS: Record<string, string> = {
  k: '#231242', // outline
  w: '#ffffff',
  // The hero
  c: '#19bcd6', C: '#0a7f9f', s: '#ffcda3', S: '#ea9767', h: '#2e1a1a', H: '#6b4434',
  y: '#ffd02e', Y: '#f2931d', b: '#4a58d6', B: '#2f3797', p: '#ff3f91', P: '#b81f6d',
  // The mushroom
  r: '#ff3f91', R: '#c01f72', m: '#ffe9c4', M: '#e0b482',
  // The snail
  o: '#ff9a3d', O: '#d3611f', g: '#c8ef6a', G: '#7cb93a',
  // Wood, coins and bricks
  t: '#f0b36a', T: '#c9793a', u: '#8f4a26', e: '#fff3a8', d: '#ffc021', D: '#d97c10',
  q: '#ff8a5c', Q: '#d9524a',
};

export function canvas(width: number, height: number) {
  const picture = document.createElement('canvas');
  picture.width = width;
  picture.height = height;
  return { picture, pen: picture.getContext('2d')! };
}

/** One letter per pixel, anything unknown lets the background through. */
function sprite(rows: string[]): Picture {
  const { picture, pen } = canvas(Math.max(...rows.map((row) => row.length)), rows.length);
  rows.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      if (!INKS[letter]) return;
      pen.fillStyle = INKS[letter];
      pen.fillRect(x, y, 1, 1);
    }),
  );
  return picture;
}

/** A cap on curly hair. The curls stick out, so this part is 2 pixels wider on each side. */
const HEAD = [
  '......kkkkkk........',
  '.....kcccwwck.......',
  '....kcccccwwck......',
  '...kkccccccccckk....',
  '..kHkCCCCCCCCCCCk...',
  '.kHhhHhhHhhHkkkk....',
  '..khHhhHhhhksksk....',
  '.kHhhhHhhsssssSSk...',
  '..khHhhhssssssSk....',
  '.kHhhHhSsskkkk......',
  '..kkkkkkSSSk........',
];
const TORSO = {
  // Both arms swing against the legs.
  front: ['...kyyyyyykk....', '..kyyyyyyyyssk..', '..kyyYyyyYkkk...', '..kkYyyyyYk.....', '...kYYYYYYk.....'],
  back: ['...kyyyyyyk.....', '.kkyYyyyyyyk....', 'kssYyyyyyyyk....', '.kkkYyyyyYk.....', '...kYYYYYYk.....'],
  up: ['...kyyyyyykssk..', '..kyyyyyyyYsk...', '.kyYyyyyyYkk....', '.ksskyyyyYk.....', '..kkYYYYYYk.....'],
};
const LEGS = {
  wide: ['..kbbbbbbbbk....', '.kbbbbkkbbbbkk..', 'kpbbkk..kkbbppk.', 'kppk......kpppk.', '.kPk......kPPk..', '..k........kk...'],
  pass: ['...kbbbbbbk.....', '...kbbBbbbk.....', '....kbBbbk......', '....kBkbbkk.....', '...kPPkpppk.....', '....kkkPPPk.....'],
  cross: ['..kbbbbbbbk.....', '..kBBkbbbbk.....', '.kBBk.kbbbk.....', 'kPPk...kbbkk....', 'kPk....kpppk....', '.k.....kPPPk....'],
  jump: ['..kbbbbbbbbk....', '.kbbbbkbbbbbkk..', 'kpbbbk.kkbbbppk.', 'kppkk....kkpppk.', '.kPk.......kPk..', '..k.........k...'],
};
type Pose = 'run0' | 'run1' | 'run2' | 'run3' | 'jump' | 'fall';
const POSES: Record<Pose, [keyof typeof TORSO, keyof typeof LEGS]> = {
  run0: ['front', 'wide'], run1: ['front', 'pass'], run2: ['back', 'cross'], run3: ['back', 'pass'],
  jump: ['up', 'jump'], fall: ['back', 'wide'],
};
/** The tall one has the same head on longer legs and a longer sweater. */
const stretch = (rows: string[], at: number, times: number) => [
  ...rows.slice(0, at),
  // White stripes on the sweater
  ...Array.from({ length: times }, (_, i) => (i % 2 ? rows[at] : rows[at].replace(/y/gi, 'w'))),
  ...rows.slice(at),
];
const hero = (tall: boolean) =>
  Object.fromEntries(
    Object.entries(POSES).map(([pose, [torso, legs]]) => [
      pose,
      sprite([...HEAD, ...[...(tall ? stretch(TORSO[torso], 3, 4) : TORSO[torso]), ...(tall ? stretch(LEGS[legs], 0, 3) : LEGS[legs])].map((row) => `..${row}..`)]),
    ]),
  ) as Record<Pose, Picture>;

const MUSHROOM = [
  '.....kkkkkk.....',
  '...kkrrrrrrkk...',
  '..krwrreerrrrk..',
  '.krwrreeeerrrrk.',
  '.krrrreeeerreek.',
  'kreerrreerrreedk',
  'keeeerrrrrrreedk',
  'keeeerrreerrrRRk',
  'kReerrreeeerRRRk',
  '.kRRRRRddddRRRk.',
  '..kkkkkkkkkkkk..',
  '....kwmmmmMk....',
  '....kwmmmmMk....',
  '...kwmmmmmMMk...',
  '...kmmmmmMMMk...',
  '....kkkkkkkk....',
];
const SNAIL = [
  [
    '......kkkkk.....',
    '....kkoooookk...',
    'k..koookkkoook..',
    'gk.kookoookook..',
    'kg.kokookokook..',
    '.kgkokokkooOok..',
    '.kggkokoooOOok..',
    'kgwwkookkkOOk...',
    'kgkwgkOOOOOkkk..',
    'kgggggkkkkkgggk.',
    '.kGGGGGGGGGGGGk.',
    '..kkkkkkkkkkkk..',
  ],
];
SNAIL.push([...SNAIL[0].slice(0, 9), '.kggggkkkkkgggkk', '.kkGGGGGGGGGGGGk', '..kkkkkkkkkkkkk.']);
const FLAT = ['....kkkkkkkk....', '..kkoOoOoOoOkk..', '.kggGGGGGGGGGGk.', '..kkkkkkkkkkkk..'];

const COINS = [
  ['..kkkk..', '.kedddk.', 'kedDDddk', 'kedDdedk', 'kedDdedk', 'kedDdedk', 'keddeedk', '.kdddDk.', '..kkkk..'],
  ['...kk...', '..kedk..', '.keddDk.', '.kedDDk.', '.kedDDk.', '.kedDDk.', '.keddDk.', '..kdDk..', '...kk...'],
  ['...kk...', '...ek...', '..kedk..', '..kedk..', '..kedk..', '..kedk..', '..kedk..', '...dk...', '...kk...'],
];

const CRATE = [
  'kkkkkkkkkkkkkkkk',
  'kttttttttttttttk',
  'ktTTTTTTTTTTTTuk',
  'ktTuuuuuuuuuuTuk',
  'ktTutttttttTuTuk',
  'ktTuTttttttuuTuk',
  'ktTuuTTTTTuutTuk',
  'ktTutuuuuuuttTuk',
  'ktTuttuuuutttTuk',
  'ktTuTuuTTuuTTTuk',
  'ktTuuuttttuuuTuk',
  'ktTuutttttTuuTuk',
  'ktTuuuuuuuuuuTuk',
  'ktTTTTTTTTTTTTuk',
  'kuuuuuuuuuuuuuuk',
  'kkkkkkkkkkkkkkkk',
];
const BRICK = [
  'kkkkkkkkkkkkkkkk',
  'kwqqqqqqkwqqqqqk',
  'kqqqqqqQkqqqqqQk',
  'kqqqqqqQkqqqqqQk',
  'kQQQQQQQkQQQQQQk',
  'kkkkkkkkkkkkkkkk',
  'kqqqkwqqqqqqkwqk',
  'kqqQkqqqqqqQkqqk',
  'kqqQkqqqqqqQkqqk',
  'kQQQkQQQQQQQkQQk',
  'kkkkkkkkkkkkkkkk',
  'kwqqqqqqkwqqqqqk',
  'kqqqqqqQkqqqqqQk',
  'kqqqqqqQkqqqqqQk',
  'kQQQQQQQkQQQQQQk',
  'kkkkkkkkkkkkkkkk',
];
/** Like Yoann */
const LETTER = ['kkk....kkk', 'kwkk..kkwk', 'kwwkkkkwwk', '.kwwkkwwk.', '..kwwwwk..', '...kwwk...', '...kwwk...', '...kwwk...', '...kkkk...'];
const box = (light: string) => [
  '.kkkkkkkkkkkkkk.',
  'keeeeeeeeeeeeedk',
  ...['', ...LETTER, '', ''].map((row, i) => `ke${i === 0 || i === 11 ? `k${light.repeat(10)}k` : `${light}${row.padEnd(10, '.').replaceAll('.', light)}${light}`}Dk`),
  'kdDDDDDDDDDDDDDk',
  '.kkkkkkkkkkkkkk.',
];
const EMPTY = [
  '.kkkkkkkkkkkkkk.',
  'kttttttttttttTuk',
  ...Array.from({ length: 12 }, (_, i) => (i === 1 || i === 10 ? 'ktTkTTTTTTTTkTuk' : 'ktTTTTTTTTTTTTuk')),
  'kTuuuuuuuuuuuuuk',
  '.kkkkkkkkkkkkkk.',
];

/** Where the screen of the computer is, inside its picture */
export const GLASS = { x: 9, y: 8, width: 26, height: 19 };

/** The translucent blue computer of 1998, whose desktop is the website */
function computer(): Picture {
  const { picture, pen } = canvas(44, 44);
  const slab = (x: number, y: number, width: number, height: number, color: string, round = 0) => {
    pen.fillStyle = color;
    for (let row = 0; row < height; row++) {
      const edge = Math.min(row, height - 1 - row);
      const cut = edge < round ? Math.round(round - Math.sqrt(round ** 2 - (round - edge - 0.5) ** 2)) : 0;
      pen.fillRect(x + cut, y + row, width - cut * 2, 1);
    }
  };
  slab(6, 36, 32, 8, INKS.k, 3);
  slab(8, 38, 28, 4, '#bfe9ef', 1);
  slab(1, 0, 42, 40, INKS.k, 9);
  slab(2, 1, 40, 38, '#17a3bd', 8);
  slab(2, 20, 40, 19, '#0c7d98', 8);
  slab(4, 2, 36, 3, '#8fe9f5', 2);
  slab(4, 5, 36, 30, '#f4fbff', 5);
  pen.fillStyle = '#d3e3ee';
  for (let y = 6; y < 34; y += 2) pen.fillRect(6, y, 32, 1);
  slab(GLASS.x - 2, GLASS.y - 2, GLASS.width + 4, GLASS.height + 4, INKS.k, 2);
  slab(GLASS.x, GLASS.y, GLASS.width, GLASS.height, '#1f8fa8', 0);
  slab(GLASS.x, GLASS.y, GLASS.width, 2, '#dddddd');
  // A slot for the discs, and its light
  slab(13, 31, 18, 1, INKS.k);
  slab(36, 31, 2, 2, '#7dff9a');
  // Its smile
  pen.fillStyle = '#ffffff';
  for (const [x, y, width, height] of [[17, 13, 2, 4], [25, 13, 2, 4], [16, 20, 2, 1], [26, 20, 2, 1], [17, 21, 10, 1]]) pen.fillRect(x, y, width, height);
  return picture;
}

export function createArt() {
  return {
    hero: hero(false),
    giant: hero(true),
    mushroom: sprite(MUSHROOM),
    snail: SNAIL.map(sprite),
    flat: sprite(FLAT),
    coin: [COINS[0], COINS[1], COINS[2], COINS[1]].map(sprite),
    crate: sprite(CRATE),
    brick: sprite(BRICK),
    box: ['d', 'e', 'Y'].map((light) => sprite(box(light))),
    empty: sprite(EMPTY),
    computer: computer(),
  };
}
