import Webamp from 'webamp/butterchurn';
import { months } from './playlists';
import { skins } from './skins';
import { spotifyMedia } from './spotify';

const rig = document.querySelector<HTMLElement>('[data-rig]')!;
const find = <T extends HTMLElement>(name: string) => rig.querySelector<T>(`[data-${name}]`)!;
const say = (text: string) => (find('hint').textContent = text);

const WELCOME = 'Double-clique sur un mois de la playlist pour l’écouter.';
const narrow = matchMedia('(max-width: 860px)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const Media = spotifyMedia(find('spotify'), {
  onSong: (uri, preview) => {
    say(
      preview
        ? 'Extraits de 30 secondes. Connecte-toi à Spotify dans ce navigateur pour les morceaux entiers.'
        : 'Spotify joue la playlist. Pour changer de morceau, utilise les flèches ci-dessus.',
    );
    void nameSong(uri);
  },
  onPaused: () => dispatch({ type: 'PAUSE' }),
  onBlocked: () => {
    dispatch({ type: 'PAUSE' });
    say('Lance la lecture avec le bouton rond de Spotify, juste au-dessus.');
  },
  onVolume: () => say('Le volume se règle sur ton appareil : Spotify ne laisse pas Winamp y toucher.'),
});

/** The sizes follow the frame drawn in src/pages/winamp.astro. */
const windowLayout = narrow
  ? {
      main: { position: { top: 0, left: 0 } },
      playlist: { position: { top: 390, left: 0 }, size: { extraWidth: 0, extraHeight: 2 } },
      milkdrop: { position: { top: 0, left: 0 }, closed: true },
    }
  : {
      main: { position: { top: 0, left: 0 } },
      playlist: { position: { top: 116, left: 0 }, size: { extraWidth: 0, extraHeight: 10 } },
      milkdrop: { position: { top: 0, left: 275 }, size: { extraWidth: 5, extraHeight: 5 }, closed: calm },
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

amp.onClose(() => (location.href = '/'));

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
const leave = () => narrow && isShown() && toggleEffects();
addEventListener('click', (event) => {
  if (!(event.target as Element).closest('.webamp-desktop')) return;
  dispatch({ type: 'SET_MILKDROP_DESKTOP', enabled: false });
  leave();
});
document.addEventListener('fullscreenchange', () => !document.fullscreenElement && leave());

await amp.renderInto(find('amp'));
say(WELCOME);
rig.dataset.ready = '';
