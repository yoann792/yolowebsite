import type { Tune } from '../band';

/** The tracks of the album. `tune` is how the machine plays them, see ../band.ts. */
export interface Track {
  scene: string;
  title: string;
  colors: [main: string, second: string, light: string];
  tune?: Tune;
}

const minor = (root: number) => [root, root + 3, root + 7, root + 12, root + 15, root + 19];
const major = (root: number) => [root, root + 4, root + 7, root + 12, root + 16, root + 19];

export const album: Track[] = [
  { scene: 'cover', title: 'Intro', colors: ['#7b5cff', '#ff4fa3', '#d8f3ff'], tune: { bpm: 96, chords: [minor(0), major(-4), major(3), major(-2)], lead: 'triangle', hat: '--x---x---x---x-', bass: 'x-------x-------', melody: '0-2-3-2-4-3-2---' } },
  { scene: 'back', title: 'The Return', colors: ['#ff3d5a', '#ffb02e', '#ffe9d6'], tune: { bpm: 88, chords: [minor(0), minor(0), major(-4), major(-5)], lead: 'square', kick: 'x--x--x---x-----', snare: '----x-------x--x', hat: 'x-x-x-x-x-x-x-x-', bass: 'x--x--x---x---x-', melody: '3---3-2-0---2-3-' } },
  { scene: 'salary', title: 'First Paycheck', colors: ['#24d67a', '#c8ff3d', '#eafff0'], tune: { bpm: 112, chords: [major(3), major(-2), minor(0), major(-4)], lead: 'square', kick: 'x---x---x---x---', snare: '----x-------x---', hat: '--x---x---x---x-', bass: 'x-x---x-x-x---x-', melody: '0-2-3-5-4-3-2-3-' } },
  { scene: 'crowd', title: '488 Owners', colors: ['#2ea8ff', '#8f7bff', '#e4f5ff'], tune: { bpm: 120, chords: [major(-4), major(-2), minor(0), minor(0)], lead: 'sawtooth', kick: 'x---x---x---x---', snare: '----x-------x---', hat: '-xx--xx--xx--xx-', bass: '--x---x---x---x-', melody: '3-3-4-3-5-3-4-2-' } },
  { scene: 'heel', title: 'My Heel (Again)', colors: ['#ff5a2e', '#ff2e78', '#ffe6d9'], tune: { bpm: 84, chords: [minor(0), minor(-1), minor(0), minor(-1)], lead: 'sawtooth', kick: 'x-----x---------', snare: '----------x-----', bass: 'x-----x---------', melody: '0---1-----0-----' } },
  { scene: 'kyiv', title: 'Walk to Kyiv', colors: ['#ffd23d', '#3da8ff', '#fff8dd'], tune: { bpm: 104, chords: [minor(0), major(3), major(-2), major(-5)], lead: 'triangle', kick: 'x-------x-------', snare: '----x-------x---', hat: 'x-x-x-x-x-x-x-x-', bass: 'x---x---x---x---', melody: '0-1-2-3-4-3-2-1-' } },
  { scene: 'body', title: 'Sixty-Two Five', colors: ['#3dffd2', '#ff5a6e', '#e6fffa'], tune: { bpm: 116, chords: [minor(0), major(-2), major(-4), major(-2)], lead: 'square', kick: 'x---x---x---x---', snare: '----x-------x---', hat: 'x-xxx-xxx-xxx-xx', bass: 'x-x---x-x-x---x-', melody: '0-0-3-3-4-4-3---' } },
  { scene: 'sleep', title: 'Lullaby', colors: ['#5d6bff', '#a48bff', '#f1efff'], tune: { bpm: 60, chords: [major(3), minor(0), major(-4), major(-2)], lead: 'sine', melody: '0---2---4---3---' } },
  { scene: 'inbox', title: 'You Got Mail', colors: ['#ff4fd8', '#33e0ff', '#ffe9fb'], tune: { bpm: 148, chords: [minor(0), minor(0), minor(-2), minor(-4)], lead: 'square', kick: 'x---x---x---x---', snare: '----x-------x-xx', hat: 'xxxxxxxxxxxxxxxx', bass: 'x-xx--x-x-xx--x-', melody: '3530353035303530' } },
  { scene: 'silence', title: 'Books I Read', colors: ['#8a94a6', '#5b6474', '#eef1f6'] },
  { scene: 'screen', title: 'Jibaro', colors: ['#ffc233', '#ff3d6e', '#fff3d2'], tune: { bpm: 126, chords: [minor(0), minor(1), minor(0), minor(-2)], lead: 'sawtooth', kick: 'x--x--x-x--x--x-', snare: '----x--x----x--x', hat: 'x-xxx-xxx-xxx-xx', bass: 'x--x--x-x--x--x-', melody: '0-1-0---2-1-0---' } },
  { scene: 'lana', title: '28,463 Minutes', colors: ['#ff5f9e', '#6fd0ff', '#fff0f6'], tune: { bpm: 72, chords: [minor(0), major(-4), major(3), major(-5)], lead: 'triangle', kick: 'x-------x-------', snare: '--------x-------', bass: 'x-------x-------', melody: '4-----3-2-----3-' } },
  { scene: 'toys', title: 'Toy Box', colors: ['#ff4b3e', '#ffd93d', '#fff6d6'], tune: { bpm: 138, chords: [major(3), major(8), major(10), major(3)], lead: 'square', kick: 'x---x---x---x---', snare: '----x-------x---', hat: '--x---x---x---x-', bass: 'x---x---x---x---', melody: '3-4-5-4-3-2-3---' } },
  { scene: 'guests', title: 'Featuring', colors: ['#3dffc0', '#3d8bff', '#e2fff6'], tune: { bpm: 100, chords: [minor(0), minor(5), major(3), major(-2)], lead: 'square', kick: 'x--x----x-x-----', snare: '----x-------x---', hat: 'x-x-x-x-x-x-x-x-', bass: 'x--x----x-x---x-', melody: '--3---2---3-4---' } },
  { scene: 'budget', title: 'The Mix', colors: ['#c8ff3d', '#24d6c8', '#f7ffe2'], tune: { bpm: 122, chords: [minor(0), minor(0), major(3), major(-2)], lead: 'sawtooth', kick: 'x---x---x---x---', snare: '----x-------x---', hat: '--x---x---x---x-', bass: 'x-xx--x-x-xx--x-', melody: '0-3-4-3-5-4-3-0-' } },
  { scene: 'drop', title: 'The Drop', colors: ['#ff3355', '#6a5cff', '#ffe6ec'], tune: { bpm: 70, chords: [minor(0), minor(-2), minor(-4), minor(-5)], lead: 'sawtooth', kick: 'x-----x---x-----', snare: '--------x-------', hat: 'x-xxx-xxx-xxxxxx', bass: 'x---x-x---x-x---', melody: '5---4---3---0---' } },
  { scene: 'end', title: 'Outro', colors: ['#7b5cff', '#ffcf3d', '#fff7dc'], tune: { bpm: 96, chords: [minor(0), major(-4), major(3), major(-2)], lead: 'triangle', kick: 'x-------x-------', snare: '----x-------x---', hat: '--x---x---x---x-', bass: 'x-------x-------', melody: '0-2-3-2-4-3-2---' } },
];
