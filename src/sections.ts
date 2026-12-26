import fight from './assets/icons/fight.png';
import life from './assets/icons/my-life.png';
import me from './assets/icons/me.png';
import thoughts from './assets/icons/my-thoughts.png';
import monitor from './assets/icons/monitor.png';
import tools from './assets/icons/my-tools.png';
import trash from './assets/icons/trash.png';
import winamp from './assets/icons/winamp.png';

/** The icons on the desktop. Each one opens the page of the same name in src/pages. */
export const SECTIONS = [
  { slug: 'my-life', name: 'My life', icon: life },
  { slug: 'my-thoughts', name: 'My thoughts', icon: thoughts },
  { slug: 'my-tools', name: 'My tools', icon: tools },
  { slug: 'my-music', name: 'My music', icon: winamp },
  { slug: 'activity-monitor', name: 'Activity Monitor', icon: monitor },
  { slug: 'yoann-vs-yoann', name: 'Yoann vs Yoann', icon: fight },
  { slug: 'me', name: 'Me', icon: me },
  { slug: 'trash', name: 'Trash', icon: trash },
] as const;

export type Slug = (typeof SECTIONS)[number]['slug'];
