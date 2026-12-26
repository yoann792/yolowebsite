import { ITEMS, type Item } from '../trash/items';

/**
 * The program of the Home Flopping Network: what lies in the Trash, sold on television.
 * The two hosts are made up. What they say about the goods is not: it comes from
 * src/trash/items.ts, and the only customer ever heard is Yoann, word for word.
 */

/** R: Rick, who sells. B: Barb, who has read the reports. Y: the customer. */
export type Who = 'R' | 'B' | 'Y';
export type Shot = 'wide' | 'rick' | 'barb' | 'product' | 'extra' | 'more' | 'customer' | 'phone' | 'sold';

export interface Line {
  who: Who;
  text: string;
  shot: Shot;
  /** When the customer said it */
  year?: string;
}

export interface Lot {
  /** An item of the Trash */
  main: Item;
  /** The one that comes free with it */
  extra?: Item;
  /** On the screen, next to each of them */
  points: [string, string, string];
  extraPoints?: [string, string];
  /** The price before, which is what it really cost */
  was: string;
  print: string;
  lines: Line[];
  /** What Barb says to a caller */
  thanks: string;
  /** Yoann says it is still alive: the line stays on hold */
  notForSale?: true;
}

const item = (id: string) => ITEMS.find((item) => item.id === id)!;

const rick = (text: string, shot: Shot = 'rick'): Line => ({ who: 'R', text, shot });
const barb = (text: string, shot: Shot = 'barb'): Line => ({ who: 'B', text, shot });
const customer = (id: string, year: string): Line => ({ who: 'Y', text: `“${item(id).quote}”`, shot: 'customer', year });
const more = (text = 'But WAIT! Order now, and get a SECOND failure, for the same price!') => rick(text, 'more');

export const LOTS: Lot[] = [
  {
    main: item('indb'),
    extra: item('twelve-topics'),
    points: ['An IMDb of newsletters', '4 good reasons to exist', 'No-code tool included'],
    extraPoints: ['1 topic a month', 'Chestnuts included'],
    was: '4 good reasons',
    print: 'Launch date not included.',
    lines: [
      rick('Barb, do you love newsletters?', 'wide'),
      barb('No.'),
      rick('Then you need INDb! The Internet Newsletter Database!', 'product'),
      barb('Is it finished?'),
      rick('It has FOUR good reasons to exist!', 'product'),
      barb('So it is not finished.'),
      customer('indb', '2019'),
      barb('That was in 2019. We are still tuned.'),
      more(),
      rick('The 12 TOPICS of 2016! LSD! Black holes! Pyrotechnics! A new obsession every month!', 'extra'),
      barb('What is in October?', 'extra'),
      customer('twelve-topics', '2016'),
      rick('Two big dreams, one tiny price! CALL NOW!', 'wide'),
    ],
    thanks: 'One database with nothing in it. Excellent mistake.',
  },
  {
    main: item('typyc'),
    extra: item('tattoos'),
    points: ['Genuine streetwear', 'Pre-orders, no stock', 'Funded in one month'],
    extraPoints: ['Five planned', 'One delivered in 2019'],
    was: '€400',
    print: 'Second collection not included.',
    lines: [
      rick('Barb, when did you last feel STYLISH?', 'wide'),
      barb('1994. So, today.'),
      rick('Then meet TYPYC! Streetwear! The crowdfunding reached its goal in ONE month!', 'product'),
      barb('This hoodie says 2022.'),
      rick('That is how FRESH it is!', 'product'),
      barb('And the second collection?'),
      rick('So exclusive that nobody has ever seen it!'),
      customer('typyc', '2022'),
      more('But WAIT! We will throw in FIVE NEW TATTOOS!'),
      barb('One was made that year, Rick.', 'extra'),
      customer('tattoos', '2019'),
      barb('Finally, a customer who reads the small print.'),
      rick('Style fades! Failure is FOREVER! Call now!', 'wide'),
    ],
    thanks: 'One hoodie. It lost €400 before it reached you. Wear it with pride.',
  },
  {
    main: item('gym'),
    extra: item('half-marathons'),
    points: ['About 10 visits in 2020', 'Subscribe online', 'Unsubscribe never'],
    extraPoints: ['One a month, all of 2020', '1 of 12 completed'],
    was: 'A year of fees',
    print: 'To cancel, please visit the gym.',
    lines: [
      rick('Barb, do you want the body of a CHAMPION?', 'wide'),
      barb('Whose?'),
      rick('The GYM MEMBERSHIP! Feel the burn, every month, right in your bank account!', 'product'),
      barb('How many visits?'),
      rick('About TEN! In 2020!', 'product'),
      barb('Then more than a year of payments. For nothing.'),
      customer('gym', '2022'),
      rick('We call that LOYALTY!'),
      more(),
      rick('12 HALF-MARATHONS! One a month, for the whole of 2020!', 'extra'),
      barb('What could possibly happen in 2020.'),
      customer('half-marathons', '2020'),
      rick('That is one twelfth of a SUCCESS! Call now!', 'wide'),
    ],
    thanks: 'One membership. You can order by phone, but you cannot cancel by phone.',
  },
  {
    main: item('fighter-pilot'),
    extra: item('pyrotechnics'),
    points: ['The first career plan', 'Wings and missiles', 'Lightly dreamed'],
    extraPoints: ['Fireworks, maybe rockets', 'Mathematics required'],
    was: '1 childhood',
    print: 'Conscience sold separately.',
    lines: [
      rick('Parents! Is your child dreaming too BIG?', 'wide'),
      barb('They grow out of it. It is called school.'),
      rick('FIGHTER PILOT! The original career plan, still in its box!', 'product'),
      barb('What went wrong?'),
      rick('Sports! The Army! And a conscience!', 'product'),
      barb('The conscience is sold separately.'),
      customer('fighter-pilot', '2019'),
      more('But WAIT! There is a SECOND career plan!'),
      rick('PYROTECHNIC ENGINEER! Fireworks! Maybe even ROCKETS!', 'extra'),
      barb('Batteries included?', 'extra'),
      rick('Batteries yes! Mathematics NO!', 'extra'),
      customer('pyrotechnics', '2019'),
      barb('Keep away from children. This one, especially.', 'wide'),
    ],
    thanks: 'One childhood dream. We will need a note from your parents.',
  },
  {
    main: item('thirty-books'),
    extra: item('masterclasses'),
    points: ['30 books a year, in theory', '12 read in 2019', '0 read in 2022'],
    extraPoints: ['3 classes finished', '26 as good as new'],
    was: '30 books',
    print: 'Arrives unread.',
    lines: [
      rick('Barb, do you want to look SMART?', 'wide'),
      barb('I am wearing glasses, Rick.'),
      rick('30 BOOKS A YEAR! The wisdom of the ages, right on your nightstand!', 'product'),
      barb('How many were read?'),
      rick('In 2019, TWELVE! In 2020, TEN! In 2021, ONE!', 'product'),
      barb('And in 2022?'),
      rick('ZERO! It gets LIGHTER every year!', 'product'),
      customer('thirty-books', '2021'),
      more(),
      rick('29 MASTERCLASSES! Three finished, and twenty-six as good as NEW!', 'extra'),
      customer('masterclasses', '2019'),
      barb('Classes take time. Who knew.'),
      rick('Knowledge is power! This is NEITHER! Call now!', 'wide'),
    ],
    thanks: 'Thirty books. Please do not ask us how they end.',
  },
  {
    main: item('kitchen-factory'),
    extra: item('postcards'),
    points: ['A factory in Montpellier', 'Two friends included', 'Closing any day now'],
    extraPoints: ['Strangers by snail mail', 'Lived for two sentences'],
    was: '1 factory',
    print: 'Please allow a million years for delivery.',
    lines: [
      rick('Do you get things too FAST?', 'wide'),
      barb('This show is quite long.'),
      rick('Then you want the KITCHEN FACTORY! In sunny Montpellier! Two friends INCLUDED!', 'product'),
      barb('When does the deal close?'),
      rick('Early 2021!', 'product'),
      barb('And at the end of 2021?'),
      rick('ANY day now!', 'product'),
      barb('And in 2022?'),
      rick('…Cancelled.'),
      customer('kitchen-factory', '2022'),
      more('But WAIT! There is something even SLOWER!'),
      rick('The POSTCARD SERVICE! Complete strangers, connected by SNAIL MAIL!', 'extra'),
      customer('postcards', '2016'),
      barb('It lived for two sentences. That was the second one.', 'wide'),
    ],
    thanks: 'One factory. It ships as soon as somebody buys it.',
  },
  {
    main: item('rental-fleet'),
    extra: item('third-marathon'),
    points: ['Two old La Poste trucks', 'A Clio and two Peugeots', 'Free emergencies'],
    extraPoints: ['Loch Ness? New York?', 'Heel not included'],
    was: 'A loan at 0.95%',
    print: 'Weight on the brain included.',
    lines: [
      rick('Barb, do you sleep too WELL at night?', 'wide'),
      barb('I work in television.'),
      rick('Try the RENTAL FLEET! It all began with two old trucks from La Poste!', 'product'),
      barb('The trucks made good money, actually.'),
      rick('Barb! That is NOT how we sell a failure!'),
      barb('Sorry. The emergencies came free.'),
      customer('rental-fleet', '2022'),
      more('But WAIT! When the last truck is gone, you can RUN!'),
      rick('The THIRD MARATHON! Loch Ness! New York! Or any marathon at ALL!', 'extra'),
      barb('The heel said no to all three.', 'extra'),
      customer('third-marathon', '2022'),
      rick('It has never been used, NOT ONCE! Call now!', 'wide'),
    ],
    thanks: 'One fleet. If it breaks down on a Sunday night, you are the emergency line.',
  },
  {
    main: item('tarot'),
    extra: item('web-archaeologist'),
    points: ['One book, 8.80% read', 'Readings to do', 'Cards never bought'],
    extraPoints: ['Digs up old websites', 'Last seen in 2016'],
    was: '3 years of hope',
    print: 'Ships when the stars align.',
    lines: [
      rick('Barb! What does the future hold?', 'wide'),
      barb('Another item.'),
      rick('LEARN TAROT! See your destiny in the cards!', 'product'),
      barb('Which cards? They were never bought. Three years in a row.', 'product'),
      rick('There is also a BOOK!', 'product'),
      barb('It stopped at 8.80%.'),
      rick('Nobody saw that coming!'),
      customer('tarot', '2021'),
      more('But WAIT! If the future is closed, dig up the PAST!'),
      rick('The WEB ARCHAEOLOGIST! It uncovers the HISTORY of famous websites!', 'extra'),
      customer('web-archaeologist', '2016'),
      barb('Where?', 'wide'),
      rick('It is now a job for a web archaeologist! Call now!', 'wide'),
    ],
    thanks: 'One tarot. I knew you would call. I did not need the cards.',
  },
  {
    main: item('fifty-things'),
    extra: item('unused-apps'),
    points: ['Simplifies your life', '0% completed', 'Never attempted'],
    extraPoints: ['One month, and it goes', 'Nothing went'],
    was: 'Everything you own',
    print: 'Please make room first.',
    lines: [
      rick('Is your home FULL of things you never use?', 'wide'),
      barb('It is full of things we sold them.'),
      rick('Then buy THIS! OWNING ONLY 50 THINGS!', 'product'),
      barb('Buy something, to own less.'),
      rick('EXACTLY!'),
      barb('In 2022, three Barbies, five LEGO sets and two Hot Wheels moved in.', 'product'),
      rick('That leaves room for FORTY more!', 'product'),
      customer('fifty-things', '2019'),
      more(),
      rick('DELETING UNUSED APPS! One month without opening it, and it is GONE!', 'extra'),
      barb('One folder still had 49 of them. It was called Money.', 'extra'),
      customer('unused-apps', '2018'),
      rick('Own LESS! Buy MORE! Call now!', 'wide'),
    ],
    thanks: 'One simple life. It comes in a very large box.',
  },
  {
    main: item('drawing'),
    points: ['2 books and 1 iPad course', '24 drawings', 'Book two: 4.11% read'],
    was: '4 years of trying',
    print: 'No bonus. There was no time at all.',
    lines: [
      rick('Barb, have you always wanted to DRAW?', 'wide'),
      barb('Only the curtains.'),
      rick('LEARNING HOW TO DRAW! Two books! One iPad course! Twenty-four drawings!', 'product'),
      barb('The second book stopped at 4.11%.'),
      rick('And one year later?', 'product'),
      barb('4.11%.'),
      rick('And the year after THAT?', 'product'),
      barb('4.11%.'),
      rick('That is what I call CONSISTENCY!'),
      customer('drawing', '2022'),
      more('But WAIT! There is…'),
      barb('There is nothing, Rick.', 'extra'),
      rick('No bonus?', 'extra'),
      barb('No time at all.', 'wide'),
    ],
    thanks: 'One drawing course. Do you want us to draw you a receipt?',
  },
  {
    main: item('happenstance'),
    extra: item('unmakr'),
    points: ['Meet a stranger by email', '5,000 people waiting', 'On hold since 2016'],
    extraPoints: ['Takes objects apart', 'Guts on display'],
    was: 'Not for sale',
    print: 'Yoann says it is still alive.',
    lines: [
      rick('Our LAST item, and it is a big one!', 'wide'),
      rick('HAPPENSTANCE! One email a month, to meet a perfect stranger! 5,000 people are WAITING!', 'product'),
      barb('Rick. It is not for sale.'),
      rick('Why not?'),
      barb('Yoann says it is still alive.'),
      rick('Since when is it on hold?', 'product'),
      barb('2016.'),
      customer('happenstance', '2025'),
      more('But WAIT! What about UNMAKR?'),
      barb('Also alive. Last seen with a screwdriver, in 2018.', 'extra'),
      customer('unmakr', '2025'),
      rick('So what do we do?', 'wide'),
      barb('We wait. We are very good at it.', 'wide'),
      rick('This was the HOME FLOPPING NETWORK! Everything must GO!', 'wide'),
    ],
    thanks: 'Please hold. This line has been on hold since 2016.',
    notForSale: true,
  },
];

export const FOR_SALE = LOTS.filter(({ notForSale }) => !notForSale).length;

export const SPEAKERS: Record<Who, string> = { R: 'Rick', B: 'Barb', Y: 'Yoann, actual customer' };

/** What crawls at the bottom of the screen */
export const TICKER = [
  'All sales are final, like the end of TYPYC',
  'Your call is important to us. So was the kitchen factory',
  'Satisfaction not guaranteed since 2015',
  'No refunds. No returns. No second collection',
  'Operators are standing by. They have nothing else planned',
  'As seen in the Trash',
];
