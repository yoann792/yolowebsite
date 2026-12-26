/** The faces, looking to the right. Letters are colors: see `inks` in wear.ts. */
export const INK = '#1a1026';
export type Mood = 'calm' | 'shout' | 'hurt' | 'shut';

const TOP = [
  '.....kkkkkkkk......',
  '...kkjjjjjjjjkk....',
  '..kjjjhhhhhhhjjk...',
  '.khjhhhhhhhhhhjjk..',
  '.khhhhhhhhhhhhhhjk.',
  'khhhhhhhhhhhhhhhhk.',
  'khhhhhhhhHHhhHHhhk.',
  'khhhhhHHslllllllk..',
  'khhhhHsllllllllllk.',
];
const JAW = ['.kHbbbsssssssbbbk..', '..kbbbbbbbbbbbbbk..', '..kbbbbbMMMMbbbbk..', '...kbbbbbbbbbbbk...', '....kBBBBBBBBBk....', '.....kkkkkkkkk.....'];
const OPEN = ['.kHbbbsssssssbbbk..', '..kbbbbkkkkkkbbbk..', '..kbbbbkwwwwkbbbk..', '..kbbbbkMMMMkbbbk..', '...kbbbbkkkkbbbk...', '....kBBBBBBBBBk....', '.....kkkkkkkkk.....'];
const eyes = (...rows: string[]) => rows;

export const FACES: Record<Mood, string[]> = {
  calm: [
    ...TOP,
    ...eyes('khhhHsskkksssskkk..', 'khSshssssssssssssk.', 'kHslHsswwkssswwksk.', '.kSlsssswkssslwkssk', '..kSsssssssssSssssk', '..kHSssssssssSSSkk.'),
    ...JAW,
  ],
  shout: [
    ...TOP,
    ...eyes('khhhHskkssssssskk..', 'khSshssskksskkssk..', 'kHslHsswwkssswwksk.', '.kSlsssswkssslwkssk', '..kSsssssssssSssssk', '..kHSssssssssSSSkk.'),
    ...OPEN,
  ],
  hurt: [
    ...TOP,
    ...eyes('khhhHsssskksskksk..', 'khSshsskksssssskkk.', 'kHslHsskksssskkssk.', '.kSlsssskkssskkkssk', '..kSsssssssssSssssk', '..kHSssssssssSSSkk.'),
    ...OPEN,
  ],
  shut: [
    ...TOP,
    ...eyes('khhhHsssssssssssk..', 'khSshssssssssssssk.', 'kHslHssssssssssssk.', '.kSlsskkkkssskkkssk', '..kSsssssssssSssssk', '..kHSssssssssSSSkk.'),
    ...JAW,
  ],
};

interface Hat {
  rows: string[];
  /** Place of its corner on the face */
  x: number;
  y: number;
}

export const HATS: Record<string, Hat> = {
  headband: {
    x: -5, y: 5,
    rows: ['...kkkkkkkkkkkkkkkkkkk..', 'k.kcdccccccccccccccccck.', 'kckccdccccccccccccccck..', 'kcckkkkkkkkkkkkkkkkkk...', '.kcdk...................', '..kcck..................', '...kk...................'],
  },
  shades: {
    x: 4, y: 9,
    rows: ['kkkkkkkkkkkkkkk', 'kkkaakkkkkaakkk', '..kakkkk.kakkk.', '...kkkk...kkk..'],
  },
  flower: { x: -1, y: 3, rows: ['..kkk...', '.kcckkk.', 'kcckccck', 'kckyykck', '.kkyykck', 'kccckcck', 'kcckkkk.', '.kkk....'] },
  cap: {
    x: -1, y: -2,
    rows: [
      '......kkkkkkkk........',
      '....kkeecccccckk......',
      '...keeccccccccddk.....',
      '..keccccccwwwccddk....',
      '..kccccccwwwwwccdk....',
      '.kcccccccwwwwwccddk...',
      '.kcccccccccwcccccdkkkk',
      '.kddddddddddddddkeeeek',
      '.kddddddddddddkcccccdk',
      '..kkkkkkkkkkkkkkkkkkk.',
    ],
  },
  mask: {
    x: 3, y: 13,
    rows: ['cccc...........kk', '..kccckkkkkkkkkck', '...kkcccccccccccek', '....kceeeeeeeeeeck', '....kccccccccccck.', '....kdeeeeeeeeedk.', '.....kccccccccck..', '......kdddddddk...', '.......kkkkkkk....'],
  },
  beanie: {
    x: -1, y: -6,
    rows: [
      '.......kkkk.........',
      '......kwwwwk........',
      '......kwwwwk........',
      '....kkkkwwkkkk......',
      '...keeccccccddkk....',
      '..kecccccccccccdk...',
      '..kccccccccccccddk..',
      '.kcccccccccccccccdk.',
      '.kcccccccccccccccdk.',
      '.kkkkkkkkkkkkkkkkkk.',
      'kwwqwwqwwqwwqwwqwwqk',
      'kwwqwwqwwqwwqwwqwwqk',
      '.kkkkkkkkkkkkkkkkkk.',
    ],
  },
  nightcap: {
    x: -13, y: -9,
    rows: [
      '...............kkkkk............',
      '............kkkeecccckk.........',
      '..........kkeeccccwwwcddk.......',
      '........kkeccwwwccccccccddk.....',
      '.......kecccccccccwwwwccccdk....',
      '......kccwwwccccccccccccccddk...',
      '.....kcckkkccccwwwwcccccccccdk..',
      '....kcdk..kcccccccccccwwwwccdk..',
      '...kcdk...kccccccccccccccccccdk.',
      '..kkkk....kkkkkkkkkkkkkkkkkkkkk.',
      '.kwwwwk....kwwwwwwwwwwwwwwwwwqk.',
      '.kwwwqk....kwqwwqwwqwwqwwqwwqqk.',
      '.kwwqqk.....kkkkkkkkkkkkkkkkkk..',
      '..kkkk..........................',
    ],
  },
  scarfhat: {
    x: -1, y: -2,
    rows: [
      '......kkkkkkkk......',
      '....kkeecccccckk....',
      '...keccccccccccdk...',
      '..kecccccccccccddk..',
      '.kccccccccccccccddk.',
      '.kcccccccccccccccdk.',
      '.kdcdcdcdcdcdcdcddk.',
      '.kcdcdcdcdcdcdcdcdk.',
      '.kkkkkkkkkkkkkkkkkk.',
    ],
  },
  headphones: {
    x: -2, y: -3,
    rows: [
      '......kkkkkkkkk......',
      '....kkeeeecccccdk....',
      '...keckkkkkkkkkkdk...',
      '...kck..........k....',
      '..kck................',
      '..kck................',
      '..kck................',
      '..kck................',
      '..kckkk..............',
      '.kkcwwwkk............',
      '.kwwccccwk...........',
      '.kwcceeccwk..........',
      '.kwceeccdwk..........',
      '.kwcccccdwk..........',
      '.kqwccddwqk..........',
      '..kkqwwqkk...........',
      '....kkkk.............',
    ],
  },
  question: {
    x: 4, y: 5,
    rows: ['..aaaaaa..', '.aaaaaaaa.', '.aaa..aaa.', '......aaa.', '.....aaa..', '....aaa...', '....aa....', '..........', '....aa....', '....aa....'],
  },
};
