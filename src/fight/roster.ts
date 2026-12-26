import { SIGNALS, YEARS, write } from '../monitor/data';

/**
 * The fighters: one Yoann per report. What they are worth in a fight is computed from the
 * figures of the Activity Monitor, never chosen. The quotes are word for word.
 */

export type Kind =
  | 'plane' | 'run' | 'beers' | 'slam' | 'truck' | 'snowball' | 'coins' | 'sleep' | 'bill' | 'crows' | 'music' | 'anything';

export interface Fighter {
  /** The year, or 0 for the one who has not happened yet */
  year: number;
  label: string;
  nickname: string;
  special: { kind: Kind; name: string; fact: string };
  /** What the reports say when this year wins, and when it loses */
  wins: string;
  loses: string;
}

const YEARLY: Omit<Fighter, 'label'>[] = [
  {
    year: 2015, nickname: 'The Traveller',
    special: { kind: 'plane', name: 'Final boarding call', fact: '47,458 km by plane that year.' },
    wins: 'See you next year for new adventures, and, more rocket launches!',
    loses: 'Don’t know what happened in March :/',
  },
  {
    year: 2016, nickname: 'The Marathon Man',
    special: { kind: 'run', name: 'Loch Ness sprint', fact: 'First marathon, along Loch Ness, in 3 h 53.' },
    wins: 'Wonderful experience for the first 20k!',
    loses: 'After that it got a bit more complicated',
  },
  {
    year: 2017, nickname: 'The Festival Goer',
    special: { kind: 'beers', name: '344 liters', fact: '344 liters of beer. Still the record. It makes the other one drunk.' },
    wins: 'avoid injuries by drinking more!',
    loses: 'that’s quite a lot.',
  },
  {
    year: 2018, nickname: 'The Machine',
    special: { kind: 'slam', name: '100 pull-ups', fact: '100 pull-ups, three times a week: 15,600 in the year.' },
    wins: 'My routine is pretty simple.',
    loses: 'I was not able to reach that goal.',
  },
  {
    year: 2019, nickname: 'The Truck Owner',
    special: { kind: 'truck', name: 'Express delivery', fact: 'Owned two old post office trucks, and rented them out.' },
    wins: 'Regarding my exercise, I did extremely well.',
    loses: 'As you can see, I failed quite hard.',
  },
  {
    year: 2020, nickname: 'The Shut-in',
    special: { kind: 'snowball', name: 'Snowball effect', fact: 'Snowball started that February. It grows on the way.' },
    wins: 'What a ride!',
    loses: 'It was a disaster.',
  },
  {
    year: 2021, nickname: 'The Investor',
    special: { kind: 'coins', name: 'Bull run', fact: 'Net worth times three in a year. Crypto was 59% of it.' },
    wins: 'Not bad this year, but I can do even better!',
    loses: 'A CATASTROPHY!',
  },
  {
    year: 2022, nickname: 'The Sleeper',
    special: { kind: 'sleep', name: 'Good night', fact: '8 hours and 32 minutes of sleep a night. It is contagious.' },
    wins: 'Not bad for once!',
    loses: 'AN EVEN BIGGER CATASTROPHE THAN LAST YEAR!',
  },
  {
    year: 2023, nickname: 'The TV Guest',
    special: { kind: 'bill', name: 'The bill, please', fact: '€5,162 at restaurants. Never spent more.' },
    wins: 'I’m getting old. But I’m still happy to get older.',
    loses: 'Another disaster this year!',
  },
  {
    year: 2024, nickname: 'The Crow Reader',
    special: { kind: 'crows', name: 'The only book', fact: 'Read one book that year. It was about crows.' },
    wins: 'Don’t worry, I’m doing fantastic',
    loses: 'Once again, that’s way too much…',
  },
  {
    year: 2025, nickname: 'The Listener',
    special: { kind: 'music', name: '112,837 minutes', fact: '112,837 minutes of music, at full volume.' },
    wins: 'Sky’s the limit.',
    loses: 'Well, not a good year again haha',
  },
];

export const FIGHTERS: Fighter[] = YEARLY.map((fighter) => ({ ...fighter, label: String(fighter.year) }));

/** Comes after three wins in a row. Nothing is known about this one. */
export const FUTURE: Fighter = {
  year: 0, label: '20??', nickname: 'The Next One',
  special: { kind: 'anything', name: 'Anything can happen', fact: 'No report yet.' },
  wins: '…', loses: '…',
};

export const fighterOf = (year: number) => FIGHTERS.find((fighter) => fighter.year === year) ?? FUTURE;

export const TRAITS = [
  { id: 'life', name: 'Stamina', signal: 'sleep', unit: 'days asleep', none: 'sleep not in the report', what: 'Who sleeps more takes more hits.' },
  { id: 'speed', name: 'Speed', signal: 'running', unit: 'km run', none: 'no reading', what: 'Who runs more moves faster.' },
  { id: 'power', name: 'Power', signal: 'pullups', unit: 'pull-ups', none: 'pull-ups not counted', what: 'Who does more pull-ups hits harder.' },
  { id: 'aim', name: 'Aim', signal: 'beer', unit: 'L of beer', none: 'no reading', what: 'Who drinks more hits crooked.' },
  { id: 'wits', name: 'Wits', signal: 'books', unit: 'books read', none: 'no reading', what: 'Who reads more gets the special move sooner.' },
] as const;

export type Trait = (typeof TRAITS)[number]['id'];

const signalOf = (id: string) => SIGNALS.find((signal) => signal.id === id)!;

/** From 0, the worst of the eleven years, to 1, the best. Without a reading: in the middle. */
export function levelOf(year: number, trait: Trait) {
  const { values } = signalOf(TRAITS.find(({ id }) => id === trait)!.signal);
  const known = values.filter((value): value is number => value != null);
  const value = values[YEARS.indexOf(year)];
  if (value == null) return 0.5;
  const least = Math.min(...known);
  const level = (value - least) / (Math.max(...known) - least);
  return trait === 'aim' ? 1 - level : level;
}

/** The real figure behind a trait */
export function readingOf(year: number, trait: Trait) {
  const { signal: id, unit, none } = TRAITS.find((one) => one.id === trait)!;
  if (!year) return { figure: '?', unit: 'no data yet' };
  const signal = signalOf(id);
  const value = signal.values[YEARS.indexOf(year)];
  return value == null ? { figure: '?', unit: none } : { figure: write(signal, value), unit };
}
