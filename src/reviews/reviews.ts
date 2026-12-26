import type { ImageMetadata } from 'astro';

/**
 * The customer reviews of Yoann's life. The reviewers are made up, what they complain about
 * is not: every figure comes from the YOLO Reports, and the owner only answers with
 * sentences of the reports, word for word.
 */
export interface Review {
  /** Name of its picture in src/assets/reviews */
  id: string;
  name: string;
  /** Under the name, where a review site shows who is talking */
  badge: string;
  topic: Topic;
  /** Year of the facts */
  year: number;
  title: string;
  text: string;
  /** Who found it helpful */
  helpful: string;
  /** The owner's own words, and where they were written */
  reply: { quote: string; year: number; chapter: string };
}

export type Topic = 'Body' | 'Home' | 'Free time' | 'Promises';
export const TOPICS: Topic[] = ['Body', 'Home', 'Free time', 'Promises'];

export const hrefOf = ({ year, chapter }: Review['reply']) => `/my-life/yolo-report-${year}/#${chapter}`;

/** From the most bitter to the least */
export const REVIEWS: Review[] = [
  {
    id: 'liver',
    name: 'The Liver',
    badge: 'Verified organ',
    topic: 'Body',
    year: 2024,
    title: 'Not one day off since 2015',
    text: 'It started with 149 liters of beer in a year, and a written promise to quit. The year after, it was 279. I have now handled more than 2,500 liters, and every December I am told that next year will be different. I would leave, but I am attached.',
    helpful: 'The kidneys and the stomach',
    reply: {
      quote: 'I should focus on decreasing my alcohol consumption next year (same story each year).',
      year: 2024,
      chapter: 'my-2024-objectives-',
    },
  },
  {
    id: 'gym',
    name: 'The Gym',
    badge: 'Paid every month',
    topic: 'Promises',
    year: 2022,
    title: 'Never comes. Always pays.',
    text: 'About ten visits in 2020, then nothing. The membership went on for more than a year without anybody attached to it. Best customer we have ever had. One star, because the treadmill had started to get its hopes up.',
    helpful: 'The treadmill and 14 dumbbells',
    reply: {
      quote:
        'I’ve been paying the membership for more than a year for nothing. In my defense, in order to unsubscribe you have to go there!',
      year: 2022,
      chapter: 'my-2022-objectives-',
    },
  },
  {
    id: 'bed',
    name: 'The Bed',
    badge: 'Sleeping partner',
    topic: 'Home',
    year: 2025,
    title: 'There is somebody else, and it has a screen',
    text: 'I only ask for a third of the year. In 2025 I got 114 days. The screens got 206. Turns up around midnight, looks at the ceiling for 18 minutes, and leaves before we have had a chance to talk.',
    helpful: 'Both pillows',
    reply: {
      quote:
        'it’s hard to go to bed early as you want to spend that free time on other stuff than sleeping',
      year: 2018,
      chapter: 'sleep-',
    },
  },
  {
    id: 'banker',
    name: 'The Banker',
    badge: 'Watching from afar',
    topic: 'Promises',
    year: 2022,
    title: 'I asked about the savings. I was shown Barbies.',
    text: 'The year started with about €245,000 and ended with €197,775. When I asked where we stood, I was introduced to three Barbies, five LEGO sets and two Deadpool Hot Wheels. Apparently this is called diversification.',
    helpful: 'The credit card, in tears,',
    reply: {
      quote: 'you might think I’m a bit crazy, which could be a bit true',
      year: 2022,
      chapter: 'my-personal-finance-',
    },
  },
  {
    id: 'heel',
    name: 'The Heel',
    badge: 'Supports the whole project',
    topic: 'Body',
    year: 2022,
    title: 'Three marathons booked without asking me',
    text: 'Two in 2021, one in 2022. I cancelled all three. I then read that I was “an injury that didn’t want to get away”. Of course I didn’t. I live here.',
    helpful: 'The other heel',
    reply: {
      quote: 'No comment… Injuries killed this objective once again',
      year: 2022,
      chapter: 'my-2022-objectives-',
    },
  },
  {
    id: 'phone',
    name: 'The iPhone',
    badge: 'Always in hand',
    topic: 'Free time',
    year: 2025,
    title: 'Seven hours a day together, and not one call',
    text: 'That makes 106 days in a year. My Phone app was thrown off the home screen in 2016, invited back in 2018, and thrown off again in 2019. Strangers go straight to voicemail. I have a feeling that the word “phone” is the problem.',
    helpful: 'The charger',
    reply: {
      quote: 'I consider my iPhone more like a computer than a phone.',
      year: 2018,
      chapter: 'my-iphone-home-screen-at-the-end-of-the-year-',
    },
  },
  {
    id: 'fridge',
    name: 'The Fridge',
    badge: 'Open all night',
    topic: 'Home',
    year: 2023,
    title: 'Opens me, sighs, orders food',
    text: '€5,162 for the restaurants. €2,065 for the groceries, and I have to share that with the cupboards. I keep the light on for nothing. At this point I am a lamp.',
    helpful: 'The cupboards and one yogurt',
    reply: {
      quote: 'I spent a bit more on groceries, but still very little (I eat outside or order food too often).',
      year: 2023,
      chapter: 'my-personal-finance-',
    },
  },
  {
    id: 'bookmark',
    name: 'The Bookmark',
    badge: 'Stuck since 2019',
    topic: 'Free time',
    year: 2021,
    title: 'Lovely page. I would like to see another one.',
    text: 'I was put at 4.11% of a book about drawing in 2019. I was at 4.11% in 2020. I was at 4.11% in 2021. I know this page by heart. Please, somebody, tell me how it ends.',
    helpful: '15 other books, all started,',
    reply: {
      quote: 'No time at all… I’ll just delete it this year.',
      year: 2022,
      chapter: 'my-2022-objectives-',
    },
  },
  {
    id: 'scale',
    name: 'The Scale',
    badge: 'Tells the truth',
    topic: 'Body',
    year: 2022,
    title: 'One visit. In a year.',
    text: 'I cost €100 and I come with an app that costs €60 a year. For a long time we saw each other every day. In 2022, I was stepped on once. I did not even say anything unpleasant.',
    helpful: 'The bathroom mirror',
    reply: {
      quote:
        'I remained quite stable but weighed myself only once! I think it’s the first time this ever happened in my life',
      year: 2022,
      chapter: 'sports-physical-activities--health-️️',
    },
  },
  {
    id: 'television',
    name: 'The Television',
    badge: 'On pause',
    topic: 'Free time',
    year: 2025,
    title: 'We are still on the same show',
    text: 'Succession was started in 2023. It was going to be finished by the end of 2024. It is now the end of 2025, and Logan Roy is still waiting on my screen for somebody to press play. The remote has lost hope.',
    helpful: 'The sofa',
    reply: {
      quote: 'I’m still not done with Succession, my favorite TV show of 2023…',
      year: 2025,
      chapter: 'tv-shows-',
    },
  },
  {
    id: 'alarm',
    name: 'The Alarm Clock',
    badge: 'Early adopter',
    topic: 'Home',
    year: 2015,
    title: 'Sixty-eight alarms, zero respect',
    text: 'That is how many were set in 2015. The earliest was at 4:43 in the morning. The latest was at 8:30 in the evening, and I still think about that one. Who was asleep? Why? Nobody ever told me.',
    helpful: 'The snooze button, nine times,',
    reply: {
      quote: 'if I go out, I don’t force myself to wake up and I sleep more.',
      year: 2019,
      chapter: 'sleep-',
    },
  },
  {
    id: 'wardrobe',
    name: 'The Wardrobe',
    badge: 'Mostly hangers',
    topic: 'Home',
    year: 2023,
    title: 'Budget for the year: €0',
    text: 'Zero. Not a sock. We have three pairs of jeans, three pullovers and about ten t-shirts in here, and they are starting to finish each other’s sentences. Even the moths moved out.',
    helpful: 'One lonely sock',
    reply: {
      quote: 'for the first time in a while, I bought a few nice clothes at the end of the year.',
      year: 2025,
      chapter: 'my-finance-',
    },
  },
  {
    id: 'nail-clipper',
    name: 'The Nail Clipper',
    badge: 'Loyal since 2016',
    topic: 'Body',
    year: 2025,
    title: 'We had something. Then came 2025.',
    text: '35 times in 2020. 35 in 2021. 35 in 2022, in 2023 and in 2024. That is not a habit, that is a marriage. Then, in 2025, 38. No warning, no explanation. I do not know who I live with any more.',
    helpful: 'All ten fingers',
    reply: { quote: 'I broke the streak.', year: 2025, chapter: 'random-stuff-' },
  },
  {
    id: 'resolution',
    name: 'The New Year’s Resolution',
    badge: 'Member since every January',
    topic: 'Promises',
    year: 2024,
    title: 'Only ever sees me in January',
    text: 'I am “four days a week without alcohol”. In January I believed in us: 20 liters, the lowest month of the year. By August it was 45.5. We will meet again in a few days, and we will both pretend it is the first time.',
    helpful: 'Every other resolution',
    reply: {
      quote: 'Those objectives are not set in stone.',
      year: 2025,
      chapter: 'my-2026-objectives-',
    },
  },
];

/** The one good review, which does not count */
export const SUSPECT: Omit<Review, 'topic' | 'helpful'> & { why: string } = {
  id: 'bar',
  name: 'The Bar Downstairs',
  badge: 'Close friend of the owner',
  year: 2025,
  title: 'Wonderful human being. Changed our lives.',
  text: 'Friendly, loyal, thirsty. Never misses a summer. We do not understand the other reviews at all, and we would like the liver to calm down.',
  why: 'Not counted in the rating. The author received €1,862 from the owner in 2025, and may not be neutral.',
  reply: { quote: 'Beginning of summer, the sun, the terrasses…', year: 2022, chapter: 'random-stuff-' },
};

const pictures = Object.fromEntries(
  Object.entries(import.meta.glob<ImageMetadata>('../assets/reviews/*.png', { eager: true, import: 'default' })).map(
    ([path, picture]) => [path.split('/').pop()!.replace('.png', ''), picture],
  ),
);
export const pictureOf = (id: string) => pictures[id];
