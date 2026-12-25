/**
 * The windows of the desktop. The page never changes under them: each section opens in
 * a frame of its own, so several can stay open and Winamp keeps playing.
 *
 * A page opened directly comes with its window already drawn. The first link followed in
 * it turns it into a frame, at the same place.
 *
 * Inside a frame, the same page only shows its content: see `framed` in the styles.
 */
import { SECTIONS } from '../sections';
import { createWinamp } from '../winamp/window';
import { onDrag, reachable } from './drag';

interface Win {
  element: HTMLElement;
  slug: string;
  path: string;
  title: string;
  close(): void;
  /** Puts it back within reach, when the desk changes size */
  settle(): void;
  /** The pages it showed before this one, for the Back button */
  trail: string[];
  /** Shows another page in it */
  load?(path: string): void;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const SMALLEST = { width: 280, height: 180 };
const CASCADE = 28;
/** The one section that is not a page in a frame, but Winamp */
const MUSIC = 'my-music';

const framed = document.documentElement.classList.contains('framed');
const phone = matchMedia('(max-width: 640px)');
const desktop = document.querySelector<HTMLElement>('.desktop')!;
const desk = desktop.querySelector<HTMLElement>('main')!;
const nav = desktop.querySelector<HTMLElement>('nav')!;

/** From the back to the front */
let stack: Win[] = [];
let opened = 0;
let frames = 0;

const isAway = ({ element }: Win) => element.classList.contains('away');
const front = () => stack.findLast((win) => !isAway(win));

/** A click that stays on this page, and does not ask for a tab or a window of the browser */
const isPlain = (event: MouseEvent) =>
  event.button === 0 && !event.defaultPrevented && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/** Draws the order of the windows, and gives the address bar the page of the front one. */
function refresh() {
  const active = front();
  stack.forEach((win, index) => {
    win.element.style.zIndex = String(index + 1);
    win.element.classList.toggle('behind', win !== active);
  });
  desktop.classList.toggle('busy', !!active);
  nav.classList.toggle('covered', !!active);
  nav.querySelectorAll<HTMLElement>('[data-icon]').forEach((icon) => {
    if (stack.some(({ slug }) => slug === icon.dataset.icon)) icon.setAttribute('aria-current', 'page');
    else icon.removeAttribute('aria-current');
  });
  history.replaceState({ depth }, '', active?.path ?? '/');
  document.title = active ? `${active.title} · Yoann Lopez` : 'Yoann Lopez';
}

function focus(win: Win) {
  if (win === front()) return;
  win.element.classList.remove('away');
  stack = [...stack.filter((other) => other !== win), win];
  refresh();
}

function remove(win: Win) {
  stack = stack.filter((other) => other !== win);
  refresh();
}

/** Puts every window out of sight, without closing any: the music goes on. */
export function showDesk() {
  stack.forEach(({ element }) => element.classList.add('away'));
  refresh();
}

/** Opens the window of a page, or brings back the one its section already has. */
export function openWindow(path: string) {
  if (open(path)) push();
}

const sectionOf = (path: string) => path.split('/')[1];

/** Shows a page in the window of its own section, whatever that window was showing. */
function visit(path: string) {
  const win = stack.find(({ slug }) => slug === sectionOf(path));
  if (win && win.path !== path) {
    if (!win.load) win.close();
    else {
      win.trail.push(win.path);
      win.path = path;
      win.load(path);
      focus(win);
      push();
      return;
    }
  }
  openWindow(path);
}

/** Tells if there is a new window. */
function open(path: string) {
  const slug = sectionOf(path);
  const section = SECTIONS.find((section) => section.slug === slug);
  if (!section) return false;
  const already = stack.find((win) => win.slug === slug);
  if (already) {
    focus(already);
    return false;
  }

  // The desk takes the height of the screen as soon as a window is on it.
  desktop.classList.add('busy');
  stack.push(slug === MUSIC ? winampWindow() : frameWindow(path, slug, section.name, nextBox()));
  opened++;
  refresh();
  return true;
}

// Geometry

const place = (element: HTMLElement, { x, y, width, height }: Box) => {
  element.classList.add('placed');
  element.style.setProperty('--x', `${x}px`);
  element.style.setProperty('--y', `${y}px`);
  element.style.setProperty('--w', `${width}px`);
  element.style.setProperty('--h', `${height}px`);
};

const boxOf = (element: HTMLElement): Box => ({
  x: element.offsetLeft,
  y: element.offsetTop,
  width: element.offsetWidth,
  height: element.offsetHeight,
});

/** In the middle, each one a little lower than the last. */
function nextBox(): Box {
  const room = desk.clientWidth - (phone.matches ? 0 : nav.offsetWidth);
  const width = Math.min(room - 24, 800);
  const height = Math.min(desk.clientHeight - 48, 600);
  const step = (stack.length ? opened % 4 : 0) * CASCADE;
  return {
    x: Math.max(12, (room - width) / 2 - CASCADE) + step,
    y: Math.max(12, (desk.clientHeight - height) / 2 - CASCADE) + step,
    width,
    height,
  };
}

function setUp(element: HTMLElement) {
  const fixed = () => phone.matches || element.classList.contains('zoomed');
  onDrag(element.querySelector<HTMLElement>('.title-bar')!, () => {
    if (fixed()) return;
    const from = boxOf(element);
    return (dx, dy) => {
      const [x, y] = reachable(from.x + dx, from.y + dy, from.width, desk);
      place(element, { ...from, x, y });
    };
  });
  onDrag(element.querySelector<HTMLElement>('[data-grow]')!, () => {
    if (fixed()) return;
    const from = boxOf(element);
    return (dx, dy) =>
      place(element, {
        ...from,
        width: Math.max(SMALLEST.width, from.width + dx),
        height: Math.max(SMALLEST.height, from.height + dy),
      });
  });
  return () => {
    if (fixed() || !element.classList.contains('placed')) return;
    const box = boxOf(element);
    const [x, y] = reachable(box.x, box.y, box.width, desk);
    place(element, { ...box, x, y });
  };
}

// The kinds of windows

const copy = (name: string) =>
  document.querySelector<HTMLTemplateElement>(`template[data-${name}]`)!.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;

/** A window around a page of the site */
function frameWindow(path: string, slug: string, title: string, box: Box): Win {
  const element = copy('shell');
  const heading = element.querySelector('h1')!;
  const zoom = element.querySelector<HTMLElement>('[data-zoom]')!;
  const pages = element.querySelector<HTMLElement>('[data-pages]')!;
  const inner = () => pages.querySelector('iframe')?.contentDocument?.querySelector<HTMLElement>('.window');

  const win: Win = {
    element,
    slug,
    path,
    title,
    close() {
      element.remove();
      remove(win);
    },
    settle: setUp(element),
    trail: [],
    /**
     * Each page gets a new frame, which takes over once it is ready. If one frame changed
     * page, the Back button would change it too, even with another window in front.
     */
    load(path) {
      const frame = document.createElement('iframe');
      frame.name = `window-${++frames}`;
      frame.allow = 'fullscreen; autoplay';
      frame.src = path;
      frame.addEventListener('ready', () => show(frame));
      frame.addEventListener('go', (event) => follow((event as CustomEvent<string>).detail));
      // One still on its way is not wanted any more.
      while (pages.children.length > 1) pages.lastChild!.remove();
      pages.append(frame);
    },
  };

  const follow = (path: string) => {
    if (path === '/') return win.close();
    if (sectionOf(path) !== slug) return visit(path);
    win.trail.push(win.path);
    win.path = path;
    win.load!(path);
    focus(win);
    push();
  };

  /** Called by the page inside, as soon as it can be used */
  const show = (frame: HTMLIFrameElement) => {
    while (pages.firstChild !== frame) pages.firstChild!.remove();
    const page = frame.contentWindow!;
    const content = inner()!;
    win.title = heading.textContent = frame.title = content.querySelector('h1')!.textContent!;
    zoom.hidden = !content.querySelector('[data-zoom]');

    // A page that fills the screen does it through its window.
    const fill = () => element.classList.toggle('zoomed', content.classList.contains('zoomed'));
    new MutationObserver(fill).observe(content, { attributeFilter: ['class'] });
    fill();

    page.addEventListener('pointerdown', () => focus(win), true);
    page.addEventListener('blur', watchPlayer);
    refresh();
    if (win === front()) page.focus();
  };

  zoom.addEventListener('click', () => inner()?.querySelector<HTMLElement>('[data-zoom]')?.click());
  element.querySelector('.close')!.addEventListener('click', (event) => {
    event.preventDefault();
    // A document leads back to its folder, a folder closes.
    follow(inner()?.querySelector<HTMLAnchorElement>('.close')?.pathname ?? '/');
  });

  heading.textContent = title;
  zoom.hidden = true;
  place(element, box);
  win.load!(path);
  desk.append(element);
  return win;
}

/** The window that came with the page */
function firstWindow(element: HTMLElement, slug: string): Win {
  const win: Win = {
    element,
    slug,
    path: location.pathname + location.hash,
    title: element.querySelector('h1')!.textContent!,
    close() {
      element.remove();
      remove(win);
    },
    settle: setUp(element),
    trail: [],
  };
  element.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (!link || !isPlain(event) || link.origin !== location.origin || link.target) return;
    const { pathname } = link;
    if (pathname === location.pathname) return;
    event.preventDefault();
    if (pathname === '/') return win.close();
    if (sectionOf(pathname) !== slug) return visit(pathname + link.hash);

    const zoomed = element.classList.contains('zoomed');
    const box = zoomed ? nextBox() : boxOf(element);
    const next = frameWindow(pathname, slug, win.title, box);
    next.element.classList.add('instead');
    next.trail.push(win.path);
    element.remove();
    stack = stack.map((other) => (other === win ? next : other));
    push();
  });
  return win;
}

let player: ReturnType<typeof createWinamp> | undefined;

function winampWindow(): Win {
  if (player) player.reopen();
  else {
    player = createWinamp(copy('winamp'), desk, () => (phone.matches ? 0 : nav.offsetWidth), {
      onClose: () => {
        const win = stack.find(({ slug }) => slug === MUSIC);
        if (!win) return;
        win.element.classList.add('away');
        remove(win);
      },
    });
  }
  const { element, close, settle } = player;
  element.classList.remove('away');
  return { element, slug: MUSIC, path: `/${MUSIC}/`, title: 'My music', close, settle, trail: [] };
}

/** A click in Spotify's player only shows by the focus it takes: the page sees nothing else of it. */
function watchPlayer() {
  setTimeout(() => {
    const win = stack.find(({ slug }) => slug === MUSIC);
    if (win && document.activeElement?.tagName === 'IFRAME' && win.element.contains(document.activeElement)) focus(win);
  });
}

// The Back button works on the window in front: its previous page, or closing it.

let depth: number = history.state?.depth ?? 0;

function push() {
  depth++;
  history.pushState({ depth }, '');
  refresh();
}

function travel({ state }: PopStateEvent) {
  // A link to a chapter of the page
  if (!state) {
    const win = front();
    if (win) win.path = location.pathname + location.hash;
    history.replaceState({ depth }, '');
    return;
  }
  const before = depth;
  depth = state.depth;
  const win = front();
  if (depth > before) {
    const path = location.pathname + location.hash;
    const same = stack.find(({ slug }) => slug === sectionOf(path));
    if (same?.load && same.path !== path) {
      same.trail.push(same.path);
      same.path = path;
      same.load(path);
    }
    open(path);
  } else if (win?.trail.length) {
    win.path = win.trail.pop()!;
    win.load!(win.path);
  } else if (win) win.close();
  // Its window is closed already: nothing to go back from here.
  else if (depth) history.back();
  refresh();
}

/** Another site would replace the desktop, or refuse to show in a window: it gets its own tab. */
addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest?.('a');
    if (link && link.origin !== location.origin && link.protocol.startsWith('http')) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
  },
  true,
);

if (framed) {
  const frame = window.frameElement!;
  addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (!link || !isPlain(event) || link.origin !== location.origin || link.target) return;
    event.preventDefault();
    if (link.pathname === location.pathname && link.hash) location.replace(link.hash);
    else frame.dispatchEvent(new CustomEvent('go', { detail: link.pathname + link.hash }));
  });
  frame.dispatchEvent(new Event('ready'));
} else {
  addEventListener('popstate', travel);
  addEventListener('blur', watchPlayer);
  addEventListener('resize', () => stack.forEach((win) => win.settle()));

  desk.addEventListener(
    'pointerdown',
    (event) => {
      const win = stack.find(({ element }) => element.contains(event.target as Node));
      if (win) focus(win);
    },
    true,
  );

  // A frame would keep the moves of a drag that passes over it.
  const press = (pressed: boolean) => () => desktop.classList.toggle('pressed', pressed);
  addEventListener('pointerdown', press(true), true);
  addEventListener('pointerup', press(false), true);
  addEventListener('pointercancel', press(false), true);

  desktop.querySelector('header')!.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (!link || !isPlain(event) || link.search) return;
    event.preventDefault();
    link.closest('details')!.open = false;
    if (link.pathname === '/') showDesk();
    else openWindow(link.pathname);
  });

  const { open } = desktop.dataset;
  const drawn = desk.querySelector<HTMLElement>(':scope > .window');
  if (open && drawn) stack.push(firstWindow(drawn, open));
  else if (open === MUSIC) stack.push(winampWindow());
  if (open) refresh();
}
