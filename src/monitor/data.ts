/**
 * Every figure of the reports that can be followed from one year to the next.
 *
 * A new report adds one value at the end of each list, and one to LAST. `null` is a year
 * without a reading: it stays a hole in the graph, never a zero.
 */
export const FIRST = 2015;
export const LAST = 2025;
export const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);

export const GROUPS = {
  body: { name: 'Body', color: '#1baf5a', glow: '#5dffa0' },
  life: { name: 'Life', color: '#c98500', glow: '#ffc24a' },
  screens: { name: 'Screens', color: '#22a0c8', glow: '#6fe0ff' },
  money: { name: 'Money', color: '#d55181', glow: '#ff8fb8' },
  snowball: { name: 'Snowball', color: '#9085e9', glow: '#bdb4ff' },
} as const;

export type Group = keyof typeof GROUPS;

export interface Signal {
  id: string;
  name: string;
  /** What the number counts, for the large display */
  unit: string;
  /** The same after a number in the list, when it is short */
  short?: string;
  group: Group;
  values: (number | null)[];
  decimals?: number;
  euros?: boolean;
  /** Changes are told in the unit, when a percentage would say little */
  plain?: boolean;
  /** Bottom and top of the graph. Missing: from zero to a round number. */
  range?: [bottom: number, top: number];
  /** Why there is nothing, for the years without a note of their own */
  missing: string;
  notes: Record<number, string>;
}

export const SIGNALS: Signal[] = [
  {
    id: 'steps', name: 'Steps', unit: 'steps a day', group: 'body',
    values: [9220, null, 12150, 11893, 13080, 9319, 7985, 7821, 7172, 7453, 7213],
    missing: 'Not in the report.',
    notes: {
      2016: 'The report only has the extremes: 10,000 a day in April, 17,500 in September.',
      2017: 'Best day: September 2, with 43,212 steps.',
      2019: 'Best day: the Loch Ness marathon, with 48,890 steps.',
      2020: 'A strict lockdown in April: 4,767 steps a day.',
      2024: 'Best month: February. Two weeks in New York, and barely any subway.',
      2025: 'The goal was 10,000.',
    },
  },
  {
    id: 'foot', name: 'Distance on foot', unit: 'km on foot', short: 'km', group: 'body',
    values: [2921, 4000, 2724, 2634, 2970, 2125, 1849, 2128, 1784, 2302, 2300],
    missing: 'Not in the report.',
    notes: {
      2015: 'Walking only. The other years count the runs too.',
      2016: 'As far as from Paris to Yerevan.',
      2019: 'Almost Paris to Moscow.',
      2020: 'Paris to Tallinn.',
      2022: 'More kilometers than in 2021, with fewer steps. This one is suspicious.',
    },
  },
  {
    id: 'running', name: 'Running', unit: 'km run', short: 'km', group: 'body',
    values: [815, 1334, 1000, 629, 1140, 484, 463, 134, 160, 437, 583],
    missing: 'Not in the report.',
    notes: {
      2015: 'My first half marathon, in 2:08:19.',
      2016: 'My first marathon, along Loch Ness, in 3 h 53.',
      2018: 'The Paris half marathon, in 1:52:03.',
      2019: 'Back to Loch Ness: 4:06:44.',
      2020: '12 half marathons planned. One done.',
      2021: 'The year my heel gave up.',
      2022: 'The heel, again. 36 short runs.',
      2023: 'The injury seems to be over.',
      2025: '133 runs, mostly 5k.',
    },
  },
  {
    id: 'runs', name: 'Runs', unit: 'runs', group: 'body',
    values: [163, 149, 162, 101, 121, 96, 90, 36, 52, 92, 133],
    missing: 'Not in the report.',
    notes: {
      2015: 'All of them 5k.',
      2021: 'The goal was 156.',
      2022: 'The goal was 156, again.',
      2025: '44.5% more than in 2024.',
    },
  },
  {
    id: 'runtime', name: 'Time running', unit: 'hours running', short: 'h', group: 'body',
    values: [null, null, 83, 55, 110, 43, 41.3, 15, 15, 40, 52],
    missing: 'Not in the report.',
    notes: {
      2019: 'June alone: 190 kilometers.',
      2020: '60% less than in 2019.',
      2023: 'As long as in 2022, for more kilometers. I had to walk during those runs.',
    },
  },
  {
    id: 'bestday', name: 'Biggest day', unit: 'steps on the biggest day', group: 'body',
    values: [null, null, 43212, 30953, 48890, 28951, 25400, 25472, 21597, 21455, 23377],
    missing: 'Not in the report.',
    notes: {
      2017: 'September 2, with a 32 km run.',
      2018: 'Monday, July 9.',
      2019: 'October 6, the Loch Ness marathon.',
      2020: 'August 19, on holiday.',
      2021: 'August 2.',
      2022: 'May 9.',
      2023: 'August 10.',
      2024: 'February 7.',
      2025: 'August 23.',
    },
  },
  {
    id: 'sleep', name: 'Sleep', unit: 'days asleep', short: 'days', group: 'body',
    values: [99, null, 95, 92, 98, 98, 103.6, 129.75, 129, 105, 114],
    missing: 'Not in the report.',
    notes: {
      2015: 'Around 6.5 hours a night.',
      2019: 'I moved closer to my job.',
      2022: '8 hours and 32 minutes a night. I did not expect that.',
      2024: 'Not enough.',
      2025: '7 hours and 40 minutes a night. My ring says I need 7 h 51.',
    },
  },
  {
    id: 'weight', name: 'Weight', unit: 'kg at the end of the year', short: 'kg', group: 'body',
    values: [null, 61.2, 59.7, 59.7, 58, 60, 59.1, 62.5, 59.6, null, 63.5],
    decimals: 1, plain: true, range: [56, 66],
    missing: 'Not in the report.',
    notes: {
      2015: 'Between 60.2 and 63.7 kg. No figure for the end of the year.',
      2016: 'This one is the average of the year.',
      2021: 'Last time on the scale: November.',
      2022: 'Weighed in early 2023, the day I wrote the report.',
      2023: 'Weighed on January 2, 2024.',
      2024: 'Between 60 and 64 kg. No figure for the end of the year.',
    },
  },
  {
    id: 'pullups', name: 'Pull-ups', unit: 'pull-ups', group: 'body',
    values: [null, null, null, 15600, 15600, 15600, 15600, 13800, 8640, 8640, 8640],
    missing: 'I started this routine in 2018.',
    notes: {
      2018: 'I quit Freeletics for something simpler: 100, three times a week.',
      2023: '60 at a time, instead of 100.',
    },
  },
  {
    id: 'books', name: 'Books', unit: 'books read', group: 'life',
    values: [19, 16, 14, 11, 12, 10, 1, 0, 0, 1, 1], plain: true,
    missing: 'Not in the report.',
    notes: {
      2016: 'The longest: The Snowball, about Warren Buffett. 929 pages.',
      2020: 'One of them was 1,088 pages of Churchill.',
      2021: 'I started about 15.',
      2022: 'A first since high school.',
      2024: 'It was about crows.',
      2025: 'Another miracle.',
    },
  },
  {
    id: 'music', name: 'Music', unit: 'minutes of music', short: 'min', group: 'life',
    values: [18000, 37000, 22074, 22174, 45442, 60952, 40053, 28463, null, 85717, 112837],
    missing: 'Not in the report.',
    notes: {
      2018: '40% of it on the speaker at home.',
      2020: 'Stuck at home.',
      2021: 'Top 1% of the fans of Lana Del Rey.',
      2023: 'I forgot to save my Spotify Wrapped.',
      2025: 'And Spotify stopped counting in mid-November.',
    },
  },
  {
    id: 'movies', name: 'Movies', unit: 'movies watched', group: 'life',
    values: [null, 17, 36, 25, 21, 35, 26, null, 18, 28, 17],
    missing: 'Missing data.',
    notes: {
      2015: 'Only a favorite, Inside Out. No count.',
      2017: 'Seven in October, none in May.',
      2020: 'Seven of them in March, during the lockdown.',
      2024: 'A tie for the best: The Wild Robot and The Sweet East.',
      2025: 'My favorite: Flow.',
    },
  },
  {
    id: 'beer', name: 'Beer', unit: 'liters of beer', short: 'L', group: 'life',
    values: [149, 279, 344, 234, 238, 218, 229, 301, 300, 320, 325],
    missing: 'Not in the report.',
    notes: {
      2015: '298 pints. I said I was going to quit.',
      2016: 'I did not quit.',
      2017: 'The record so far.',
      2020: 'Lockdowns did not change much.',
      2022: 'Way too much.',
      2024: '45.5 liters in August alone.',
    },
  },
  {
    id: 'goals', name: 'Goals reached', unit: 'of my goals reached', short: '%', group: 'life',
    values: [null, null, null, null, 51.38, 51.06, 32.12, 31.53, 30.2, 45.49, 27.3], plain: true, decimals: 1,
    range: [0, 100],
    missing: 'I started to keep score in 2019.',
    notes: {
      2019: 'Way too ambitious, as usual.',
      2020: 'I have always been too optimistic.',
      2021: 'A disaster.',
      2022: 'Another disaster.',
      2023: 'Another disaster.',
      2024: 'Way better. Still less than half.',
      2025: 'Good for health and money. Very, very poor for the rest.',
    },
  },
  {
    id: 'parents', name: 'Visits to my parents', unit: 'times I saw my parents', short: 'times', group: 'life',
    values: [null, null, null, 3, 2, 3, 3, 3, 4, 4, 3], plain: true,
    missing: 'I was not counting yet.',
    notes: {
      2018: 'A dark year for friends and family.',
      2019: 'They live 3.5 hours away.',
      2023: '4 or 5 times.',
      2024: '4 or 5 times, and longer than usual for Christmas.',
      2025: '3 or 4 times. They even came to Paris.',
    },
  },
  {
    id: 'nails', name: 'Nails cut', unit: 'times I cut my nails', short: 'times', group: 'life',
    values: [null, 39, 42, 35, 33, 35, 35, 35, 35, 35, 38], plain: true,
    missing: 'I was not counting yet.',
    notes: {
      2016: 'Yes, it is weird to count this.',
      2024: 'Fifth year in a row at 35.',
      2025: 'I broke the streak.',
    },
  },
  {
    id: 'hair', name: 'Haircuts', unit: 'haircuts', group: 'life',
    values: [null, null, null, null, null, null, 3, 4, 4, 5, 3], plain: true,
    missing: 'I was not counting yet.',
    notes: {
      2021: 'April, September and November.',
      2022: 'January, May, August and November.',
    },
  },
  {
    id: 'computer', name: 'Computer', unit: 'hours on the computer', short: 'h', group: 'screens',
    values: [null, null, 1884, 1840, 1564, 1897, 2269, 2058, 2195, 2252, 2387],
    missing: 'I was not tracking it yet.',
    notes: {
      2017: 'Slack came first, with 189 hours.',
      2020: 'I left my job in August, and Snowball began.',
      2021: 'Two and a half months were lost. I filled them with the average.',
      2025: '143 of them vibe coding.',
    },
  },
  {
    id: 'phone', name: 'iPhone', unit: 'hours a day on the iPhone', short: 'h/day', group: 'screens',
    values: [null, null, null, null, 4, 4.3, null, 5, 5, 7, 7], decimals: 1, plain: true,
    missing: 'Not in the report.',
    notes: {
      2019: 'My own estimate.',
      2020: '1,590 hours in the year.',
      2024: 'Two more hours a day than in 2023.',
      2025: '106 days in the year.',
    },
  },
  {
    id: 'email', name: 'Email', unit: 'hours in my inbox', short: 'h', group: 'screens',
    values: [null, null, 169, 238, 225, 356, 383, 553, 424, 390, 367],
    missing: 'I was not tracking it yet.',
    notes: {
      2017: 'For once, Slack took more.',
      2021: 'Two and a half months are missing.',
      2022: '23 full days. Snowball was growing.',
      2023: 'I read more of it on the iPhone, which is not counted here.',
    },
  },
  {
    id: 'slack', name: 'Slack', unit: 'hours on Slack', short: 'h', group: 'screens',
    values: [null, null, 189, 291, 195, 71, null, null, 167, 230, 271],
    missing: 'Not in the report.',
    notes: {
      2018: '54% more in a year.',
      2020: 'I left my job in August.',
      2023: 'A team of my own, this time.',
    },
  },
  {
    id: 'linkedin', name: 'LinkedIn', unit: 'hours on LinkedIn', short: 'h', group: 'screens',
    values: [null, null, null, null, 149, 161, 50, 132, 32, null, 16.5], decimals: 1,
    missing: 'Not in the report.',
    notes: {
      2021: 'My estimate: 37 were tracked, with two and a half months missing.',
      2023: 'Almost six months without a single post. Refreshing.',
    },
  },
  {
    id: 'worth', name: 'Net worth', unit: 'net worth, without real estate', group: 'money', euros: true,
    values: [null, null, null, null, 34655, 80325, 245000, 197775, 333291, 611487, 588847],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2020: 'It fell in March. I bought more stocks.',
      2021: 'Crypto was 59% of it.',
      2022: 'Not a great year.',
      2024: 'Up 83% in a year.',
      2025: 'Too much crypto. I am here for the long term.',
    },
  },
  {
    id: 'income', name: 'Money in', unit: 'came in during the year', group: 'money', euros: true,
    values: [null, null, null, null, 38943, 47216, 24027, 49578, 50400, 61042, 58395],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2019: 'My salary, plus two old post office trucks that I rented out.',
      2021: 'My own money only, not my company’s.',
    },
  },
  {
    id: 'saved', name: 'Saved', unit: 'saved or invested', group: 'money', euros: true,
    values: [null, null, null, null, 21235, 15000, 37000, 14000, 19104, 15830, 14060],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2020: 'About 15,000. I had not counted it well.',
      2021: 'With the savings of my company.',
      2024: 'Taxes came at the end of the year.',
    },
  },
  {
    id: 'rent', name: 'Rent', unit: 'of rent', group: 'money', euros: true,
    values: [null, null, null, null, 11802, 9238, 15500, 15950, 15144, 16080, 16608],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2021: '58% more in a year.',
    },
  },
  {
    id: 'bills', name: 'Bills', unit: 'of bills', group: 'money', euros: true,
    values: [null, null, null, null, 7116, 7076, 7959, 6744, 8484, 11843, 6355],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2024: 'Because of taxes.',
      2025: 'No surprise taxes this time.',
    },
  },
  {
    id: 'groceries', name: 'Groceries', unit: 'of groceries', group: 'money', euros: true,
    values: [null, null, null, null, 2396, 2755, 1246, 1050, 2065, 2999, 2805],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2020: 'More than the restaurants, for once.',
      2021: 'My company paid for some of the food.',
    },
  },
  {
    id: 'restaurants', name: 'Restaurants', unit: 'at restaurants', group: 'money', euros: true,
    values: [null, null, null, null, 3194, 2531, 2092, 3334, 5162, 3852, 2381],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2020: 'Deliveries included.',
      2023: 'Way too much: 55% more in a year.',
    },
  },
  {
    id: 'bars', name: 'Bars', unit: 'in bars', group: 'money', euros: true,
    values: [null, null, null, null, 1592, 1202, 812, 887, 1554, 1366, 1862],
    missing: 'The reports talk about money since 2019.',
    notes: {
      2020: 'Thank you, lockdowns.',
      2023: '75% more in a year.',
    },
  },
  {
    id: 'readers', name: 'Snowball readers', unit: 'people read Snowball', group: 'snowball',
    values: [null, null, null, null, null, 7000, 21000, 45000, 54000, 65000, 70000],
    missing: 'Snowball did not exist yet.',
    notes: {
      2020: 'It started as a small side project, in February.',
      2022: 'The book came out, and 1.6 million dollars were raised with the community.',
    },
  },
  {
    id: 'revenue', name: 'Revenue', unit: 'of revenue for Snowball', group: 'snowball', euros: true,
    values: [null, null, null, null, null, 84000, 213000, 400000, 437000, 450000, 500000],
    missing: 'Snowball did not exist yet.',
    notes: {
      2023: 'Subscriptions stood still, advertising grew.',
      2024: 'A little more than that.',
      2025: 'A little more than that.',
    },
  },
  {
    id: 'issues', name: 'Issues sent', unit: 'issues of Snowball', group: 'snowball',
    values: [null, null, null, null, null, 71, 84, 96, 380, 583, 583],
    missing: 'Snowball did not exist yet.',
    notes: {
      2020: '291,881 words.',
      2021: '433,505 words, or 40% of Harry Potter.',
      2022: '512,400 words.',
      2023: 'Not alone any more: 1.6 million words with the team.',
    },
  },
  {
    id: 'writing', name: 'Time on the site', unit: 'hours on the site of Snowball', short: 'h', group: 'snowball',
    values: [null, null, null, null, null, 226, 300, 302, 325, 380, 326],
    missing: 'Snowball did not exist yet.',
    notes: {
      2020: 'Some of November and December is missing.',
      2021: 'My estimate: 216 were tracked, with two and a half months missing.',
    },
  },
  {
    id: 'guest', name: 'Guest on podcasts', unit: 'podcasts invited me', group: 'snowball',
    values: [null, null, null, null, null, null, 19, 22, 3, 10, 5],
    missing: 'Not counted in the report.',
    notes: {
      2015: 'Snowball did not exist yet.',
      2016: 'Snowball did not exist yet.',
      2017: 'Snowball did not exist yet.',
      2018: 'Snowball did not exist yet.',
      2019: 'Snowball did not exist yet.',
      2023: 'And a show on BFM Business, every other Thursday.',
    },
  },
];

const number = (decimals: number) =>
  new Intl.NumberFormat('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: decimals });

export const write = ({ decimals = 0, euros }: Signal, value: number) =>
  (euros ? '€' : '') + number(decimals).format(value);

/** How a year compares with the one before, if both have a reading */
export function change(signal: Signal, index: number) {
  const now = signal.values[index];
  const before = signal.values[index - 1];
  if (now == null || before == null) return undefined;
  const gap = signal.plain ? now - before : before && ((now - before) / before) * 100;
  const text = number(signal.plain ? (signal.decimals ?? 0) : 0).format(Math.abs(gap));
  if (text === '0') return '=';
  return `${gap > 0 ? '+' : '−'}${text}${signal.plain ? '' : '%'}`;
}

/** Bottom and top of the graph */
export function rangeOf({ range, values }: Signal): [number, number] {
  if (range) return range;
  const most = Math.max(...values.map((value) => value ?? 0));
  const unit = 10 ** Math.floor(Math.log10(most));
  const top = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((step) => step * unit >= most * 1.04)! * unit;
  return [0, top];
}

/** Index of the highest year */
export const peakOf = ({ values }: Signal) =>
  values.reduce<number>((best, value, i) => ((value ?? -1) > (values[best] ?? -1) ? i : best), 0);

/** Tells if a year is the highest or the lowest of all, alone at that place. */
export function recordOf({ values }: Signal, index: number) {
  const value = values[index];
  if (value == null) return undefined;
  const others = values.filter((other, i): other is number => i !== index && other != null);
  if (others.every((other) => other < value)) return 'highest';
  if (others.every((other) => other > value)) return 'lowest';
}

/** The years with a reading, cut where one is missing */
export function runs(values: (number | null)[]) {
  const all: number[][] = [];
  values.forEach((value, i) => {
    if (value == null) return;
    if (i && values[i - 1] != null) all.at(-1)!.push(i);
    else all.push([i]);
  });
  return all;
}
