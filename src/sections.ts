import fight from './assets/icons/fight.png';
import flop from './assets/icons/flop-tv.png';
import life from './assets/icons/my-life.png';
import me from './assets/icons/me.png';
import wrapped from './assets/icons/snowball-wrapped.png';
import thoughts from './assets/icons/my-thoughts.png';
import monitor from './assets/icons/monitor.png';
import reviews from './assets/icons/reviews.png';
import tools from './assets/icons/my-tools.png';
import trash from './assets/icons/trash.png';
import winamp from './assets/icons/winamp.png';

/**
 * The icons on the desktop. Each one opens the page of the same name in src/pages.
 * A name too long to fit under its icon has a label on two lines.
 */
export const SECTIONS = [
  { slug: 'my-life', name: 'The reports of my life', label: 'The reports\nof my life', icon: life },
  { slug: 'my-thoughts', name: 'My thoughts', icon: thoughts },
  { slug: 'my-tools', name: 'My tools', icon: tools },
  { slug: 'my-music', name: 'My music', icon: winamp },
  { slug: 'activity-monitor', name: 'Activity Monitor', icon: monitor },
  { slug: 'yoann-vs-yoann', name: 'Yoann vs Yoann', icon: fight },
  { slug: 'me', name: 'Me', icon: me },
  { slug: 'reviews', name: 'Reviews', icon: reviews },
  { slug: 'flop-tv', name: 'Flop TV', icon: flop },
  { slug: 'snowball-wrapped', name: 'Snowball Wrapped', label: 'Snowball\nWrapped', icon: wrapped },
  { slug: 'trash', name: 'Trash', icon: trash },
] as const;

export type Slug = (typeof SECTIONS)[number]['slug'];

/** Where the pop-up and the icon of Snowball lead. `origin` tells Snowball where the visit comes from. */
export const SNOWBALL = 'https://snowball.xyz/money-buddy?origin=yoann.co';
