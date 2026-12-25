import type { ImageMetadata } from 'astro';

/**
 * What lies in the Trash. Everything here comes from the YOLO Reports and the articles:
 * the quotes are word for word, and a cause of death that was never written down stays unknown.
 */
export interface Item {
  /** Name of its icon in src/assets/trash */
  id: string;
  name: string;
  kind: 'Project' | 'Resolution' | 'Childhood dream';
  /** What it was, in one line */
  what: string;
  born: string;
  died: string;
  cause: string;
  notes: string;
  /** Yoann's own words */
  quote: string;
  survivedBy?: string;
  /** How far it got, year after year */
  vitals?: { label: string; max: number; unit: string; years: [year: number, value: number][] };
  sources: { label: string; href: string }[];
  /** Cannot be deleted: Yoann says it is still alive */
  inUse?: true;
}

const report = (year: number, chapter = '') => ({
  label: `YOLO Report ${year}`,
  href: `/my-life/yolo-report-${year}/${chapter && `#${chapter}`}`,
});
const article = (label: string, id: string) => ({ label, href: `https://medium.com/p/${id}` });

const completion = (...years: [number, number][]) => ({ label: 'Completion', max: 100, unit: '%', years });

export const ITEMS: Item[] = [
  {
    id: 'typyc',
    name: 'TYPYC',
    kind: 'Project',
    what: 'A streetwear brand, first called 1984',
    born: '2020',
    died: '2022',
    cause: 'Nobody was 200% on it',
    notes:
      'Hoodies on pre-order, no stock. The crowdfunding reached its goal in a month, the hoodies shipped in February 2022, and a second collection was on its way. It never arrived. €400 went down with it.',
    quote: 'Building a clothing brand is extremely hard and time-consuming.',
    survivedBy: 'One TYPYC hoodie',
    sources: [report(2020, '1984-'), report(2021, 'typyc-'), report(2022, 'typyc-')],
  },
  {
    id: 'kitchen-factory',
    name: 'Kitchen Factory',
    kind: 'Project',
    what: 'Buying a small kitchen factory in Montpellier, with two friends',
    born: '2020',
    died: '2022',
    cause: 'Old age, before it was even bought',
    notes:
      'The deal was due to close in early 2021. At the end of 2021, it was still about to close. In 2022, it was cancelled.',
    quote: 'everything took like a million years!',
    sources: [report(2020, 'kitchen-factory'), report(2021, 'kitchen-factory-'), report(2022, 'kitchen-factory-')],
  },
  {
    id: 'rental-fleet',
    name: 'The rental fleet',
    kind: 'Project',
    what: 'Trucks and cars, rented out on Getaround',
    born: '2017',
    died: '2022',
    cause: 'Weight on the brain',
    notes:
      'It started with a bank loan at 0.95% and two old trucks from La Poste. Then came a Clio, a Peugeot 208 and a Peugeot Partner. The trucks made good money. The emergencies came free of charge.',
    quote: 'renting cars always creates some kind of weight somewhere in your brain.',
    sources: [report(2019, 'cars-and-trucks'), report(2021, 'my-personal-finance-'), report(2022, 'my-personal-finance-')],
  },
  {
    id: 'indb',
    name: 'INDb',
    kind: 'Project',
    what: 'The Internet Newsletter Database, an IMDb of newsletters',
    born: '2019',
    died: 'Never declared',
    cause: 'Unknown',
    notes:
      'It had four good reasons to exist and a no-code tool to build it with. None of the reports that followed says a word about it.',
    quote: 'Stay tuned.',
    sources: [report(2019, 'indb')],
  },
  {
    id: 'postcards',
    name: 'The postcard service',
    kind: 'Project',
    what: 'Connecting strangers by snail mail',
    born: 'Around the end of 2015',
    died: 'Soon after',
    cause: 'Architecture and privacy',
    notes: 'It lived for about two sentences of an article. The next idea was to do the same thing by email.',
    quote: 'kind of a burden so I dropped the idea.',
    survivedBy: 'Happenstance, somewhere in this pile',
    sources: [article('The Birth of Happenstance', '32f2f233e659')],
  },
  {
    id: 'web-archaeologist',
    name: 'The web archaeologist',
    kind: 'Project',
    what: 'A Twitter account digging up the history of famous websites',
    born: '2016',
    died: 'Never declared',
    cause: 'Unknown',
    notes: 'It appears in the 2016 report, and in none of the next nine. It is now a job for a web archaeologist.',
    quote: 'You can follow me here',
    sources: [report(2016, 'the-web-archaeologist')],
  },
  {
    id: 'twelve-topics',
    name: 'The 12 topics of 2016',
    kind: 'Resolution',
    what: 'One subject to dig into every month, for a year',
    born: 'January 2016',
    died: 'Never declared',
    cause: 'Unknown',
    notes:
      'LSD, time, consciousness, black holes, pyrotechnics… January left a trace: the shortest book of 2016 is about LSD. Nobody knows how far the list got after that, or what became of October.',
    quote: 'October: Chestnuts (yes chestnuts!)',
    sources: [article('Master of None', 'a77a3769e91d'), report(2016, 'books-')],
  },
  {
    id: 'fighter-pilot',
    name: 'Fighter pilot',
    kind: 'Childhood dream',
    what: 'The first career plan',
    born: 'Childhood',
    died: 'School years',
    cause: 'Sports, the Army, and a conscience',
    notes:
      'Three things stood in the way: not being good enough at sports, the way the Army works, and the thought of potentially killing people.',
    quote: 'I just liked fighter jets…',
    sources: [article('Connecting the Dots', 'f66680400dbc')],
  },
  {
    id: 'pyrotechnics',
    name: 'Pyrotechnic engineer',
    kind: 'Childhood dream',
    what: 'The second career plan: fireworks, or maybe rockets',
    born: 'School years',
    died: 'End of high school',
    cause: 'Mathematics',
    notes: 'A real fascination for fire, stopped by numbers. Economics came next.',
    quote: 'mathematics was not something I was good at',
    survivedBy: 'The model rockets launched in 2015 and 2016',
    sources: [article('Connecting the Dots', 'f66680400dbc'), report(2015), report(2016, 'random-stuff')],
  },
  {
    id: 'drawing',
    name: 'Learning how to draw',
    kind: 'Resolution',
    what: 'Two books, one iPad course and 24 drawings',
    born: '2019',
    died: '2022',
    cause: 'No time at all',
    notes:
      'The first book was finished. The second one, “Drawing on the right side of the brain”, stopped at 4.11% in 2019, and was still at 4.11% in 2020 and in 2021.',
    quote: 'No time at all… I’ll just delete it this year.',
    vitals: completion([2019, 40.61], [2020, 6.93], [2021, 1.37], [2022, 0]),
    sources: [report(2019, 'my-2019-objectives-'), report(2022, 'my-2022-objectives-')],
  },
  {
    id: 'tarot',
    name: 'Learning tarot',
    kind: 'Resolution',
    what: 'One book to read, some readings to do, one deck to buy',
    born: '2019',
    died: '2021',
    cause: 'Very little time',
    notes: 'The book stopped at 8.80%. The real Tarot de Marseille was on the list three years in a row, and never bought.',
    quote: 'I’m still really curious about this, but I guess I’ll just delete this objective next year',
    survivedBy: 'A tattoo of The Star, the only card that stayed',
    vitals: completion([2019, 19.19], [2020, 12.93], [2021, 6.27]),
    sources: [report(2019, 'my-2019-objectives-'), report(2021, 'my-2021-objectives-')],
  },
  {
    id: 'tattoos',
    name: 'Five new tattoos',
    kind: 'Resolution',
    what: 'Filed under “Enhance style”',
    born: '2019',
    died: '2021',
    cause: 'Found stupid by its own author',
    notes:
      'Five were planned for 2019, and one was made. Two more came in 2020. The one on the left forearm was still marked as unfinished when the objective was deleted.',
    quote: 'Haha, 5 new tattoos?! What did I think about when I wrote that?!',
    survivedBy: 'Three tattoos',
    vitals: completion([2019, 30], [2020, 35.56], [2021, 0]),
    sources: [report(2019, 'my-2019-objectives-'), report(2021, 'my-2021-objectives-')],
  },
  {
    id: 'masterclasses',
    name: '29 masterclasses',
    kind: 'Resolution',
    what: 'Every online class already enrolled in, in one year',
    born: '2019',
    died: '2019',
    cause: 'Too long, and sometimes too shallow',
    notes: 'Three were finished. The other 26 are still waiting for their student.',
    quote: 'the classes are nice but quite time-consuming.',
    vitals: { label: 'Classes finished', max: 29, unit: '', years: [[2019, 3]] },
    sources: [report(2019, 'my-2019-objectives-')],
  },
  {
    id: 'fifty-things',
    name: 'Owning only 50 things',
    kind: 'Resolution',
    what: 'Part of a plan called “Simplify my life”',
    born: '2019',
    died: '2019',
    cause: 'Never attempted',
    notes:
      'It ended the year at 0% and did not come back. In 2022 alone, three Barbies, five LEGO sets and two Deadpool Hot Wheels moved in.',
    quote: 'I did not try to get rid of some possessions that I do not really use in my daily life.',
    vitals: completion([2019, 0]),
    sources: [report(2019, 'my-2019-objectives-'), report(2022, 'my-personal-finance-')],
  },
  {
    id: 'thirty-books',
    name: '30 books a year',
    kind: 'Resolution',
    what: 'Lowered to 20 for 2022, which did not help',
    born: '2019',
    died: '2022',
    cause: 'No time was allocated to it',
    notes:
      'It was replaced in 2025 by something more reasonable, 20 minutes of reading a day. That one reached 5.48%, or about 20 days.',
    quote: 'But I started like 15 books…',
    vitals: { label: 'Books read', max: 30, unit: '', years: [[2019, 12], [2020, 10], [2021, 1], [2022, 0]] },
    sources: [report(2021, 'books-'), report(2022, 'books-'), report(2025, 'my-2025-objectives-')],
  },
  {
    id: 'half-marathons',
    name: '12 half-marathons',
    kind: 'Resolution',
    what: 'One a month, for the whole of 2020',
    born: 'January 2020',
    died: 'December 2020',
    cause: 'Covid',
    notes: 'One was run, in Marseille, at the very end of the year. The other eleven were locked down.',
    quote: 'FAIL!!! I planned to run 12 half-marathon but managed to run only one at the end of the year.',
    vitals: { label: 'Half-marathons run', max: 12, unit: '', years: [[2020, 1]] },
    sources: [report(2020, 'my-2020-objectives-')],
  },
  {
    id: 'third-marathon',
    name: 'The third marathon',
    kind: 'Resolution',
    what: 'After Loch Ness in 2016, and Loch Ness again in 2019',
    born: '2021',
    died: '2022',
    cause: 'A heel',
    notes:
      'The plan for 2021 was Loch Ness and New York. The plan for 2022 was any marathon at all. The heel said no to all three.',
    quote: 'No comment… Injuries killed this objective once again',
    vitals: { label: 'Marathons run', max: 2, unit: '', years: [[2021, 0], [2022, 0]] },
    sources: [report(2021, 'my-2021-objectives-'), report(2022, 'my-2022-objectives-')],
  },
  {
    id: 'gym',
    name: 'Going to the gym',
    kind: 'Resolution',
    what: 'A membership, mostly',
    born: '2020',
    died: 'Never declared',
    cause: 'Covid, then a dark pattern',
    notes:
      'About ten visits in 2020, before the gyms closed. By the end of 2022, the membership had been paid for more than a year, for nothing: to cancel it, you have to go to the gym.',
    quote: 'You can subscribe online, but can’t unsubscribe online…',
    sources: [report(2020, 'workouts-'), report(2022, 'my-2022-objectives-')],
  },
  {
    id: 'unused-apps',
    name: 'Deleting unused apps',
    kind: 'Resolution',
    what: 'One month without opening it, and the app goes',
    born: '2018',
    died: '2018',
    cause: 'Fear of needing them one day',
    notes: 'The apps won. At the end of 2022, the folder called “Money” had 49 of them all by itself.',
    quote: 'I always have the fear of maybe having to use an app in the near future so I keep them',
    sources: [
      report(2018, 'my-iphone-home-screen-at-the-end-of-the-year-'),
      report(2022, 'my-iphone-home-screen-at-the-end-of-the-year-'),
    ],
  },
  {
    id: 'happenstance',
    name: 'Happenstance',
    kind: 'Project',
    what: 'Once a month, an email that introduces you to a stranger',
    born: '2016',
    died: 'Not yet',
    cause: 'None. It is on hold',
    notes:
      'More than 5,000 people are on the waiting list. Two people came to revive it at the end of 2022. It has been “on hold” in every report since 2016.',
    quote: 'I’m sure it could be an excellent service.',
    sources: [report(2016, 'happenstance'), report(2022, 'happenstance'), report(2025, 'happenstance')],
    inUse: true,
  },
  {
    id: 'unmakr',
    name: 'Unmakr',
    kind: 'Project',
    what: 'Taking iconic objects apart to look at their guts',
    born: '2016',
    died: 'Not yet',
    cause: 'None. It is “still alive”',
    notes:
      'An iMac, a Tamagotchi and a Walkman went under the screwdriver, then a pair of speakers in 2018. Nothing has been taken apart since, and every report since says it is still alive.',
    quote: 'It might be something to work on when I retire…',
    sources: [report(2017, 'unmakr'), report(2018, 'unmakr'), report(2025, 'unmakr')],
    inUse: true,
  },
];

const icons = import.meta.glob<ImageMetadata>('../assets/trash/*.png', { eager: true, import: 'default' });
export const iconOf = (id: string) => icons[`../assets/trash/${id}.png`];
