/**
 * Winamp on the desk: its own windows, drawn by Webamp, and the one of Spotify's player,
 * which sticks to the main one. Together they move as one.
 */
import { onDrag, REACH, TITLE_BAR } from '../desktop/drag';
import type { Player } from './player';

export interface Layout {
  width: number;
  height: number;
  /** Winamp's windows are 275 pixels wide and grow by steps of 25 by 29. */
  playlist: { x: number; y: number; rows: number };
  /** Missing: closed until the full screen is asked for */
  effects?: { x: number; y: number; columns: number; rows: number };
  card: { x: number; y: number; width: number; height: number };
}

const WIDE: Layout = {
  width: 675,
  height: 522,
  playlist: { x: 0, y: 116, rows: 10 },
  effects: { x: 275, y: 0, columns: 5, rows: 3 },
  card: { x: 283, y: 211, width: 392, height: 311 },
};
const NARROW: Layout = {
  width: 275,
  height: 655,
  playlist: { x: 0, y: 481, rows: 2 },
  card: { x: 0, y: 120, width: 275, height: 357 },
};

/** How far Webamp may push its windows out of the desk, as in src/components/Winamp.astro */
const OUTSIDE = 675;

export function createWinamp(
  element: HTMLElement,
  desk: HTMLElement,
  icons: () => number,
  { onClose }: { onClose: () => void },
) {
  const layout = innerWidth > 860 ? WIDE : NARROW;
  // Without the room to move, it stays in the middle and scrolls.
  const fixed = innerWidth <= 640 || desk.clientHeight < layout.height;
  const card = element.querySelector<HTMLElement>('[data-card]')!;
  const origin = fixed ? 0 : OUTSIDE;
  let player: Player | undefined;
  let closed = false;

  const follow = (main: { x: number; y: number }) => {
    card.style.translate = `${main.x + layout.card.x}px ${main.y + layout.card.y}px`;
  };

  element.classList.toggle('fixed', fixed);
  element.style.setProperty('--w', `${layout.width}px`);
  element.style.setProperty('--h', `${layout.height}px`);
  card.style.width = `${layout.card.width}px`;
  card.style.height = `${layout.card.height}px`;
  desk.append(element);

  const start = fixed
    ? { x: 0, y: 0 }
    : {
        x: origin + Math.max(12, Math.round((desk.clientWidth - icons() - layout.width) / 2)),
        y: Math.round((desk.clientHeight - layout.height) / 2),
      };
  follow(start);

  import('./player').then(
    async ({ createPlayer }) => {
      player = await createPlayer(element, layout, start, {
        onMove: follow,
        onClose: () => {
          closed = true;
          onClose();
        },
      });
      if (closed) player.close();
    },
    () => (element.querySelector('[data-hint]')!.textContent = 'Winamp n’a pas pu démarrer. Recharge la page.'),
  );

  /** Keeps a move from taking the whole player where it cannot be caught again. */
  const within = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
  onDrag(card.querySelector<HTMLElement>('.title-bar')!, () => {
    if (fixed || !player) return;
    const windows = player.windows();
    const top = Math.min(...windows.map(({ y }) => y));
    const { main } = Object.fromEntries(windows.map((win) => [win.id, win]));
    const left = main.x - origin + layout.card.x;
    return (dx, dy) => {
      const x = within(dx, REACH - layout.card.width - left, desk.clientWidth - REACH - left);
      const y = within(dy, -top, desk.clientHeight - TITLE_BAR - layout.card.y - main.y);
      player!.move(windows.map((win) => ({ ...win, x: win.x + x, y: win.y + y })));
    };
  });

  const close = () => {
    closed = true;
    // Closing Winamp stops the music and tells the desktop.
    if (player) player.close();
    else onClose();
  };
  card.querySelector('.close')!.addEventListener('click', (event) => {
    event.preventDefault();
    close();
  });

  return {
    element,
    close,
    reopen() {
      closed = false;
      player?.reopen();
    },
    settle() {
      if (fixed || !player) return;
      // All by the same distance: the block must not come apart.
      const windows = player.windows();
      const main = windows.find(({ id }) => id === 'main')!;
      const x = within(main.x, origin + REACH - main.width, origin + desk.clientWidth - REACH) - main.x;
      const y = within(main.y, 0, desk.clientHeight - TITLE_BAR) - main.y;
      if (x || y) player.move(windows.map((win) => ({ ...win, x: win.x + x, y: win.y + y })));
    },
  };
}
