const rows = [
  '.....#.....',
  '....###....',
  '....###....',
  '###########',
  '.#########.',
  '..#######..',
  '..#######..',
  '.####.####.',
  '.###...###.',
  '.#.......#.',
];

/** Outline of a star made of pixels, 11 wide and 10 high */
export const STAR = rows
  .flatMap((row, y) => [...row.matchAll(/#+/g)].map(({ 0: { length }, index }) => `M${index} ${y}h${length}v1h-${length}z`))
  .join('');
