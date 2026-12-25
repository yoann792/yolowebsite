import type { Sound } from './engine';

// [frequency, start, duration] in Hz and seconds
const NOTES: Record<Sound, [number, number, number][]> = {
  jump: [[330, 0, 0.05], [440, 0.04, 0.05], [587, 0.08, 0.1]],
  coin: [[988, 0, 0.06], [1319, 0.06, 0.18]],
  stomp: [[300, 0, 0.05], [180, 0.05, 0.09]],
  hurt: [[260, 0, 0.09], [196, 0.09, 0.14]],
  block: [[220, 0, 0.05], [523, 0.08, 0.06], [659, 0.14, 0.06], [784, 0.2, 0.12]],
  grow: [[392, 0, 0.07], [494, 0.07, 0.07], [587, 0.14, 0.07], [784, 0.21, 0.07], [988, 0.28, 0.07], [1175, 0.35, 0.25]],
  win: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.12], [1319, 0.42, 0.4]],
};

/** An own little tune, one note number per step */
const LEAD = [72, 0, 76, 79, 0, 76, 81, 79, 0, 76, 74, 0, 72, 74, 76, 0, 69, 0, 72, 76, 0, 72, 77, 76, 0, 74, 71, 0, 74, 77, 79, 0];
const BASS = [48, 0, 55, 0, 48, 0, 55, 0, 50, 0, 57, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 53, 0, 50, 0, 55, 0, 43, 0, 55, 0];
const STEP = 0.125;
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Browsers only allow sound after a click or a key press: turn it on from one. */
export function createSound() {
  let audio: AudioContext | undefined;
  let timer = 0;
  let step = 0;
  let next = 0;

  function note(type: OscillatorType, frequency: number, at: number, duration: number, volume: number) {
    const wave = new OscillatorNode(audio!, { type, frequency });
    const gain = new GainNode(audio!, { gain: volume });
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    wave.connect(gain).connect(audio!.destination);
    wave.start(at);
    wave.stop(at + duration);
  }

  const stop = () => {
    clearInterval(timer);
    timer = 0;
  };

  return {
    on() {
      audio ??= new AudioContext();
      void audio.resume();
      next = audio.currentTime + 0.05;
      const plan = () => {
        // Hidden tabs wake up late: catch up without a pile of notes
        next = Math.max(next, audio!.currentTime);
        for (; next < audio!.currentTime + 0.3; next += STEP, step++) {
          const lead = LEAD[step % LEAD.length];
          const bass = BASS[step % BASS.length];
          if (lead) note('square', pitch(lead), next, 0.16, 0.022);
          if (bass) note('triangle', pitch(bass), next, 0.18, 0.06);
        }
      };
      stop();
      timer = window.setInterval(plan, 100);
      plan();
    },
    off() {
      stop();
      void audio?.suspend();
    },
    /** The music ends, the last sounds still ring. */
    hush: stop,
    play(sound: Sound) {
      if (!audio || audio.state !== 'running') return;
      for (const [frequency, start, duration] of NOTES[sound]) note('square', frequency, audio.currentTime + start, duration, 0.04);
    },
  };
}
