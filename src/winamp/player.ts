import Webamp from 'webamp/butterchurn';
import { months } from './playlists';
import { skins } from './skins';
import { spotifyMedia } from './spotify';
import type { Layout } from './window';

interface Place {
  id: string;
  x: number;
  y: number;
}

interface Hooks {
  /** The main window moved */
  onMove(main: { x: number; y: number }): void;
  onClose(): void;
}

export interface Player {
  windows(): (Place & { width: number })[];
  move(places: Place[]): void;
  close(): void;
  reopen(): void;
}

const WELCOME = 'Double-click a month in the playlist to hear it.';

export async function createPlayer(
  rig: HTMLElement,
  layout: Layout,
  start: { x: number; y: number },
  { onMove, onClose }: Hooks,
): Promise<Player> {
  const find = <T extends HTMLElement>(name: string) => rig.querySelector<T>(`[data-${name}]`)!;
  const say = (text: string) => (find('hint').textContent = text);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const Media = spotifyMedia(find('spotify'), {
    onSong: (uri, preview) => {
      say(
        preview
          ? '30-second previews. Sign in to Spotify in this browser to hear full songs.'
          : 'Spotify is playing the playlist. For an earlier song, use the arrows above.',
      );
      void nameSong(uri);
    },
    onPaused: () => dispatch({ type: 'PAUSE' }),
    onBlocked: () => {
      dispatch({ type: 'PAUSE' });
      say('Start the music with Spotify’s round button, just above.');
    },
    onVolume: () => say('Set the volume on your device: Spotify does not let Winamp change it.'),
  });

  const { playlist, effects } = layout;
  const at = ({ x, y }: { x: number; y: number }) => ({ left: start.x + x, top: start.y + y });
  const windowLayout = {
    main: { position: at({ x: 0, y: 0 }) },
    playlist: { position: at(playlist), size: { extraWidth: 0, extraHeight: playlist.rows } },
    milkdrop: effects
      ? { position: at(effects), size: { extraWidth: effects.columns, extraHeight: effects.rows }, closed: calm }
      : { position: at({ x: 0, y: 0 }), closed: true },
  };

  const amp: any = new Webamp({
    initialTracks: months.map(({ name, url }) => ({ url, duration: 0, metaData: { artist: '', title: name } })),
    availableSkins: skins,
    windowLayout,
    __customMediaClass: Media,
  } as any);
  const dispatch = (action: object) => amp.store.dispatch(action);
  const state = () => amp.store.getState();

  // The length of a playlist is not known: better none than 0:00.
  const ids: number[] = state().playlist.trackOrder;
  ids.forEach((id) => dispatch({ type: 'SET_MEDIA_DURATION', id, duration: null }));

  const nameTrack = (id: number, title: string, artist = '') => dispatch({ type: 'SET_MEDIA_TAGS', id, title, artist });

  /** Writes the song next to its month, on Winamp's screen and in the playlist. */
  const titles = new Map<string, string>();
  const nameSong = async (uri: string) => {
    const id: number = state().playlist.currentTrack;
    if (!titles.has(uri)) {
      try {
        const track = `https://open.spotify.com/track/${uri.split(':').pop()}`;
        const answer = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(track)}`);
        titles.set(uri, (await answer.json()).title);
      } catch {
        return;
      }
    }
    if (state().playlist.currentTrack === id && amp.media.song === uri) {
      nameTrack(id, titles.get(uri)!, months[ids.indexOf(id)].name);
    }
  };

  // A month left behind takes its plain name back.
  let current: number | null = state().playlist.currentTrack;
  amp.store.subscribe(() => {
    const next: number | null = state().playlist.currentTrack;
    if (next === current) return;
    const left = ids.indexOf(current!);
    current = next;
    if (left >= 0 && state().tracks[ids[left]]) {
      nameTrack(ids[left], months[left].name);
      dispatch({ type: 'SET_MEDIA_DURATION', id: ids[left], duration: null });
    }
  });

  // Where the windows are
  const places = (): Place[] =>
    Object.entries<any>(state().windows.genWindows).map(([id, { position }]) => ({ id, ...position }));
  const move = (next: Place[]) =>
    dispatch({
      type: 'UPDATE_WINDOW_POSITIONS',
      positions: Object.fromEntries(next.map(({ id, x, y }) => [id, { x, y }])),
      absolute: true,
    });
  // Winamp would center them itself otherwise.
  move(places());
  let main = state().windows.genWindows.main.position;
  amp.store.subscribe(() => {
    const { position } = state().windows.genWindows.main;
    if (position === main) return;
    main = position;
    onMove(main);
  });

  // Winamp's next and previous buttons go from song to song, not from month to month.
  rig.addEventListener(
    'click',
    (event) => {
      const button = (event.target as Element).closest('#next, #previous, .playlist-next-button, .playlist-previous-button');
      if (!button) return;
      event.stopPropagation();
      if (button.matches('#next, .playlist-next-button')) amp.media.skip();
      // Spotify's player cannot be sent to an earlier song: back to the start of this one.
      else amp.media.seek(0);
      if (amp.getMediaStatus() !== 'PLAYING') amp.play();
    },
    true,
  );

  amp.onClose(onClose);

  // Skins
  const picker = find<HTMLSelectElement>('skins');
  const file = find<HTMLInputElement>('skin-file');
  const remember = (name: string) => {
    try {
      localStorage.setItem('skin', name);
    } catch {}
  };
  const wear = (name: string) => {
    const skin = skins.find((skin) => skin.name === name);
    if (skin) amp.setSkinFromUrl(skin.url);
    else dispatch({ type: 'LOAD_DEFAULT_SKIN' });
    picker.value = skin ? name : '';
  };
  let worn = '';
  try {
    worn = localStorage.getItem('skin') ?? '';
  } catch {}
  if (worn) wear(worn);

  picker.addEventListener('change', () => {
    if (picker.value === 'file') {
      picker.value = worn;
      file.click();
      return;
    }
    worn = picker.value;
    remember(worn);
    wear(worn);
  });
  file.addEventListener('change', () => {
    const [skin] = file.files ?? [];
    if (!skin) return;
    amp.setSkinFromUrl(URL.createObjectURL(skin));
    file.value = '';
  });

  // Visual effects
  const isShown = () => state().windows.genWindows.milkdrop.open;
  const toggleEffects = () => dispatch({ type: 'TOGGLE_WINDOW', windowId: 'milkdrop' });

  find('fullscreen').addEventListener('click', () => {
    // They only move with the music.
    if (amp.getMediaStatus() !== 'PLAYING') amp.play();
    if (!isShown()) toggleEffects();
    // An iPhone has no full screen for a page: there, the effects cover it, until the next tap.
    if (document.fullscreenEnabled) dispatch({ type: 'SET_MILKDROP_FULLSCREEN', enabled: true });
    else dispatch({ type: 'SET_MILKDROP_DESKTOP', enabled: true });
  });

  // On a small screen, their window would stay over the player.
  const leave = () => !effects && isShown() && toggleEffects();
  addEventListener('click', (event) => {
    if (!(event.target as Element).closest('.webamp-desktop')) return;
    dispatch({ type: 'SET_MILKDROP_DESKTOP', enabled: false });
    leave();
  });
  document.addEventListener('fullscreenchange', () => !document.fullscreenElement && leave());

  await amp.renderInto(find('amp'));
  say(WELCOME);
  rig.dataset.ready = '';

  return {
    windows: () =>
      places()
        .filter(({ id }) => state().windows.genWindows[id].open)
        .map((place) => ({ ...place, width: 275 + 25 * state().windows.genWindows[place.id].size[0] })),
    move,
    close: () => amp.close(),
    reopen() {
      amp.reopen();
      say(WELCOME);
    },
  };
}
