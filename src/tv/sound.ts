/** The sound of the channel, all made here: elevator music, mumbled voices, a cash register. */
import type { Who } from './shows';

export type Effect = 'snow' | 'cut' | 'more' | 'ring' | 'hold' | 'sold' | 'clap' | 'pop' | 'off';

const STEP = 0.17;
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);
/** Four chords, two bars each: the music of every hotel lobby */
const CHORDS = [[53, 57, 60, 64], [50, 57, 60, 65], [55, 58, 62, 65], [48, 58, 62, 64]];
const TUNE = [76, 0, 0, 72, 0, 74, 72, 0, 69, 0, 0, 0, 0, 0, 67, 69, 70, 0, 0, 74, 0, 72, 70, 0, 67, 0, 0, 64, 0, 0, 0, 0];

const VOICES: Record<Who, { pitch: number; swing: number; pace: number; tones: [number, number] }> = {
  R: { pitch: 165, swing: 1, pace: 0.115, tones: [650, 1500] },
  B: { pitch: 196, swing: 0.12, pace: 0.145, tones: [480, 1750] },
  // Altered, to protect the innocent
  Y: { pitch: 68, swing: 0.2, pace: 0.16, tones: [360, 900] },
};

/** Browsers only allow sound after a click or a key press: turn it on from one. */
export function createSound() {
  let audio: AudioContext | undefined;
  let master: GainNode;
  let voices: GainNode;
  let hiss: AudioBuffer;
  let timer = 0;
  let step = 0;
  let next = 0;
  let on = false;

  function start() {
    audio = new AudioContext();
    master = new GainNode(audio, { gain: 0.55 });
    master.connect(new DynamicsCompressorNode(audio)).connect(audio.destination);
    voices = new GainNode(audio);
    voices.connect(master);
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  function note(type: OscillatorType, frequency: number, at: number, length: number, volume: number) {
    const wave = new OscillatorNode(audio!, { type, frequency });
    const gain = new GainNode(audio!, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    wave.connect(gain).connect(master);
    wave.start(at);
    wave.stop(at + length + 0.02);
    return wave;
  }

  function noise(at: number, length: number, volume: number, frequency: number, type: BiquadFilterType = 'bandpass') {
    const source = new AudioBufferSourceNode(audio!, { buffer: hiss, loop: true });
    const gain = new GainNode(audio!, { gain: volume });
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(new BiquadFilterNode(audio!, { type, frequency, Q: 0.7 })).connect(gain).connect(master);
    source.start(at, Math.random());
    source.stop(at + length + 0.02);
  }

  function plan() {
    // Hidden tabs wake up late: catch up without a pile of notes.
    next = Math.max(next, audio!.currentTime);
    for (; next < audio!.currentTime + 0.35; next += STEP * (step % 2 ? 1.15 : 0.85), step++) {
      const chord = CHORDS[Math.floor(step / 8) % 4];
      const beat = step % 8;
      if (beat === 0 || beat === 3 || beat === 6) chord.slice(1).forEach((key) => note('sine', pitch(key), next, 0.5, 0.035));
      if (beat === 0 || beat === 5) note('triangle', pitch(chord[0] - 12), next, 0.4, 0.14);
      const tune = TUNE[step % 32];
      if (tune) {
        note('sine', pitch(tune), next, 0.6, 0.05);
        note('sine', pitch(tune + 12), next, 0.2, 0.014);
      }
      noise(next, 0.05, beat % 4 === 2 ? 0.05 : 0.02, 7000, 'highpass');
    }
  }

  const clap = (at: number, count: number) => {
    for (let i = 0; i < count; i++) noise(at + Math.random() * count * 0.014, 0.05, 0.12, 900 + Math.random() * 1400);
  };

  return {
    get on() {
      return on;
    },
    turnOn() {
      if (!audio) start();
      void audio!.resume();
      on = true;
      next = audio!.currentTime + 0.05;
      clearInterval(timer);
      timer = window.setInterval(plan, 100);
    },
    turnOff() {
      on = false;
      clearInterval(timer);
      void audio?.suspend();
    },
    /** Says something for that long, in no known language */
    say(who: Who, seconds: number, loud: number) {
      if (!on) return;
      this.hush();
      const voice = VOICES[who];
      const from = audio!.currentTime + 0.05;
      for (let t = 0; t < seconds - 0.08; t += voice.pace * (0.8 + Math.random() * 0.5)) {
        if (Math.random() < 0.12) continue;
        const at = from + t;
        const high = 1 + voice.swing * ((Math.random() - 0.35) * 0.5 + loud * 0.25);
        const wave = new OscillatorNode(audio!, { type: 'sawtooth', frequency: voice.pitch * high });
        wave.frequency.linearRampToValueAtTime(voice.pitch * high * (who === 'R' ? 1.12 : 0.94), at + voice.pace);
        const gain = new GainNode(audio!, { gain: 0 });
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(who === 'Y' ? 0.5 : 0.3, at + 0.02);
        gain.gain.linearRampToValueAtTime(0, at + voice.pace * 0.92);
        const vowel = 0.7 + Math.random() * 0.7;
        for (const tone of voice.tones) wave.connect(new BiquadFilterNode(audio!, { type: 'bandpass', frequency: tone * vowel, Q: 5 })).connect(gain);
        gain.connect(voices);
        wave.start(at);
        wave.stop(at + voice.pace);
      }
    },
    /** Cuts the one who speaks */
    hush() {
      if (!audio) return;
      voices.disconnect();
      voices = new GainNode(audio);
      voices.connect(master);
    },
    play(effect: Effect) {
      if (!on) return;
      const at = audio!.currentTime + 0.01;
      if (effect === 'snow') noise(at, 0.42, 0.22, 3000, 'highpass');
      else if (effect === 'pop') note('sine', 660, at, 0.09, 0.12).frequency.exponentialRampToValueAtTime(1300, at + 0.06);
      else if (effect === 'cut') [1319, 1568, 2093].forEach((tone, i) => note('triangle', tone, at + i * 0.07, 0.3, 0.12));
      else if (effect === 'more') {
        [392, 523, 659, 784, 1047].forEach((tone, i) => note('sawtooth', tone, at + i * 0.06, i === 4 ? 0.7 : 0.12, 0.07));
        clap(at + 0.3, 40);
      } else if (effect === 'ring') {
        for (const start of [0, 0.5]) for (let i = 0; i < 9; i++) note('square', i % 2 ? 1050 : 850, at + start + i * 0.04, 0.05, 0.05);
      } else if (effect === 'hold') [72, 76, 79, 76, 74, 77, 81, 77].forEach((key, i) => note('square', pitch(key), at + i * 0.22, 0.2, 0.04));
      else if (effect === 'sold') {
        noise(at, 0.09, 0.3, 2500);
        [2093, 2637].forEach((tone, i) => note('triangle', tone, at + 0.09 + i * 0.05, 0.9, 0.14));
        clap(at + 0.2, 110);
      } else if (effect === 'clap') clap(at, 70);
      else if (effect === 'off') note('sine', 900, at, 0.25, 0.1).frequency.exponentialRampToValueAtTime(60, at + 0.22);
    },
  };
}
