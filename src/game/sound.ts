import type { Sound } from './engine';

// [frequency, start, duration] in Hz and seconds
const NOTES: Record<Sound, [number, number, number][]> = {
  dot: [[420, 0, 0.04]],
  power: [[220, 0, 0.09], [330, 0.09, 0.12]],
  ghost: [[520, 0, 0.06], [780, 0.06, 0.06], [1040, 0.12, 0.1]],
  death: [[440, 0, 0.14], [330, 0.14, 0.14], [220, 0.28, 0.14], [110, 0.42, 0.3]],
  win: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.35]],
};

let audio: AudioContext | undefined;

/** Browsers only allow sound after a click or a key press: call this from one. */
export function unlockSound() {
  audio ??= new AudioContext();
  void audio.resume();
}

export function play(sound: Sound) {
  if (!audio) return;
  for (const [frequency, start, duration] of NOTES[sound]) {
    const at = audio.currentTime + start;
    const oscillator = new OscillatorNode(audio, { type: 'square', frequency });
    const gain = new GainNode(audio, { gain: 0.03 });
    gain.gain.setValueAtTime(0.03, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(at);
    oscillator.stop(at + duration);
  }
}
