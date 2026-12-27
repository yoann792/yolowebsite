/**
 * Lets Winamp drive Spotify's own embedded player, which stays visible on the page:
 * it is the one that streams, and the only thing Spotify lets a site play music with.
 * Its reference: https://developer.spotify.com/documentation/embeds/references/iframe-api
 */
import { createBand } from './band';

interface Update {
  isPaused: boolean;
  isBuffering: boolean;
  /** Both in milliseconds */
  duration: number;
  position: number;
  playingURI: string;
}

interface Controller {
  loadEntity(url: string): void;
  play(): void;
  pause(): void;
  resume(): void;
  seek(seconds: number): void;
  addListener(event: 'ready', callback: () => void): void;
  addListener(event: 'playback_update', callback: (event: { data: Update }) => void): void;
}

interface Hooks {
  /** A new song starts, in the playlist being played */
  onSong(uri: string, preview: boolean): void;
  /** Paused from Spotify's player rather than from Winamp */
  onPaused(): void;
  /** Asked to play, but nothing came: the browser wants a click in Spotify's player */
  onBlocked(): void;
  /** Winamp's volume was moved, which Spotify's player does not listen to */
  onVolume(): void;
}

/** Previews last just under 30 seconds. */
const PREVIEW = 30_000;
const NEAR_END = 1_600;
/** Between two songs, the player can say it is paused for an instant. */
const SETTLE = 2_500;
const PATIENCE = 6_000;

const connect = (host: HTMLElement, url: string) =>
  new Promise<Controller>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.onerror = () => reject(new Error('Spotify is out of reach'));
    (window as any).onSpotifyIframeApiReady = (api: any) =>
      api.createController(host, { url, width: '100%', height: 152 }, resolve);
    document.head.append(script);
  });

/** The media class Winamp plays through, in place of an audio file. */
export const spotifyMedia = (host: HTMLElement, hooks: Hooks) =>
  class {
    band = createBand();
    listeners: Record<string, (() => void)[]> = {};
    controller?: Promise<Controller>;
    url = '';
    song = '';
    position = 0;
    length = 0;
    /** Sound came since the last order to play, so a pause is a real one. */
    heard = false;
    buffering = false;
    /** Changing playlist: until Spotify is ready, what it says is still about the last one. */
    changing = false;
    volume?: number;
    patience = 0;
    settling = 0;

    on(event: string, callback: () => void) {
      (this.listeners[event] ??= []).push(callback);
    }

    emit(event: string) {
      this.listeners[event]?.forEach((callback) => callback());
    }

    order(action: (controller: Controller) => void) {
      this.controller?.then(action, () => {});
    }

    async loadFromUrl(url: string, autoPlay: boolean) {
      const first = !this.controller;
      const changed = url !== this.url;
      this.url = url;
      if (first) {
        this.controller = connect(host, url);
        this.controller.then(
          (controller) => {
            controller.addListener('ready', () => (this.changing = false));
            controller.addListener('playback_update', ({ data }) => this.changing || this.update(data));
          },
          () => hooks.onBlocked(),
        );
      } else if (changed) {
        this.changing = true;
        this.order((controller) => controller.loadEntity(url));
      }
      if (changed) {
        this.song = '';
        this.position = this.length = 0;
        this.emit('timeupdate');
      }
      if (autoPlay) this.start((controller) => controller.play());
    }

    start(action: (controller: Controller) => void) {
      this.heard = false;
      clearTimeout(this.settling);
      clearTimeout(this.patience);
      this.patience = window.setTimeout(() => !this.heard && hooks.onBlocked(), PATIENCE);
      this.band.wake();
      this.order(action);
    }

    async play() {
      this.start((controller) => controller.resume());
    }

    pause() {
      this.heard = false;
      clearTimeout(this.settling);
      clearTimeout(this.patience);
      this.band.stop();
      this.order((controller) => controller.pause());
    }

    stop() {
      this.pause();
      this.seek(0);
    }

    seek(seconds: number) {
      this.position = seconds * 1000;
      this.emit('timeupdate');
      this.order((controller) => controller.seek(Math.round(seconds)));
    }

    /**
     * Spotify's player has no order for the next song, but it goes there by itself at the
     * end of one. After the last song, the next playlist follows: see `update`.
     */
    skip() {
      this.seek(Math.floor(this.duration()));
    }

    seekToPercentComplete(percent: number) {
      this.seek((this.duration() * percent) / 100);
    }

    timeElapsed() {
      return this.position / 1000;
    }

    duration() {
      return this.length / 1000;
    }

    update({ isPaused, isBuffering, duration, position, playingURI }: Update) {
      const before = this.position;
      this.position = position;

      if (duration && (duration !== this.length || playingURI !== this.song)) {
        this.length = duration;
        this.emit('fileLoaded');
      }
      if (playingURI && playingURI !== this.song) {
        this.song = playingURI;
        hooks.onSong(playingURI, duration < PREVIEW);
        if (this.heard) this.band.play(playingURI);
      }
      if (isBuffering !== this.buffering) {
        this.buffering = isBuffering;
        this.emit(isBuffering ? 'waiting' : 'stopWaiting');
      }

      if (!isPaused) {
        clearTimeout(this.settling);
        if (!this.heard) {
          this.heard = true;
          clearTimeout(this.patience);
          this.band.play(this.song);
          this.emit('playing');
        }
      } else if (this.heard) {
        this.heard = false;
        const ended = this.length - Math.max(before, position) < NEAR_END;
        if (!ended) hooks.onPaused();
        // The last song is over: on to the next playlist.
        else this.settle();
      }
      // Without an account, Spotify stops there with an ad for itself, and never says it is paused.
      if (!isPaused && !isBuffering && duration && position >= duration) this.settle();
      this.emit('timeupdate');
    }

    /** The end of a song. With nothing after it, it was the last. */
    settle() {
      clearTimeout(this.settling);
      this.settling = window.setTimeout(() => this.emit('ended'), SETTLE);
    }

    getAnalyser() {
      return this.band.analyser;
    }

    setVolume(volume: number) {
      // Winamp also sets it once as it starts.
      if (this.volume !== undefined && volume !== this.volume) hooks.onVolume();
      this.volume = volume;
    }

    setBalance() {}
    setPreamp() {}
    setEqBand() {}
    disableEq() {}
    enableEq() {}

    dispose() {
      this.pause();
    }
  };
