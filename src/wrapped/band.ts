/** Plays tunes: every note is made here, nothing is recorded. */
export interface Tune {
  bpm: number;
  /** Semitones around A2, one chord per bar */
  chords: number[][];
  lead: OscillatorType;
  /** Sixteen steps each: x plays */
  kick?: string;
  snare?: string;
  hat?: string;
  bass?: string;
  /** Notes of the chord, by index, or - for a silence */
  melody: string;
}

const AHEAD = 0.12;

export function createBand() {
  const context = new AudioContext();
  const out = context.createGain();
  const analyser = context.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.72;
  const squeeze = context.createDynamicsCompressor();
  out.connect(squeeze).connect(analyser).connect(context.destination);
  out.gain.value = 0;
  const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
  noise.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));

  let tune: Tune | undefined;
  let step = 0;
  let when = 0;

  function hit(at: number, volume: number, long: number) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    gain.connect(out);
    return gain;
  }
  function note(type: OscillatorType, semitone: number, at: number, volume: number, long: number, cut = 6000) {
    const voice = context.createOscillator();
    voice.type = type;
    voice.frequency.value = 110 * 2 ** (semitone / 12);
    const filter = context.createBiquadFilter();
    filter.frequency.setValueAtTime(cut, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(200, cut / 5), at + long);
    voice.connect(filter).connect(hit(at, volume, long));
    voice.start(at);
    voice.stop(at + long);
    return voice;
  }
  function hiss(at: number, volume: number, long: number, above: number) {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = above;
    source.connect(filter).connect(hit(at, volume, long));
    source.start(at);
    source.stop(at + long);
  }

  function play(at: number, { bpm, chords, lead, kick, snare, hat, bass, melody }: Tune) {
    const beat = step % 16;
    const chord = chords[Math.floor(step / 16) % chords.length];
    const unit = 15 / bpm;
    if (kick?.[beat] === 'x') note('sine', 0, at, 0.9, 0.22).frequency.exponentialRampToValueAtTime(42, at + 0.12);
    if (snare?.[beat] === 'x') hiss(at, 0.32, 0.16, 1400);
    if (hat?.[beat] === 'x') hiss(at, 0.09, 0.05, 7000);
    if (bass?.[beat] === 'x') note('sawtooth', chord[0] - 12, at, 0.34, unit * 2.4, 900);
    if (beat === 0) for (const tone of chord.slice(0, 3)) note('triangle', tone + 12, at, 0.09, unit * 16, 1800);
    const tone = chord[Number(melody[beat])];
    if (tone !== undefined) {
      note(lead, tone + 12, at, lead === 'sine' || lead === 'triangle' ? 0.26 : 0.1, unit * 3.2, 3800);
      // An echo, for the room
      note(lead, tone + 12, at + unit * 3, lead === 'sine' || lead === 'triangle' ? 0.08 : 0.03, unit * 3, 1800);
    }
  }

  setInterval(() => {
    if (!tune || context.state !== 'running') return;
    if (when < context.currentTime) when = context.currentTime + 0.03;
    while (when < context.currentTime + AHEAD) {
      play(when, tune);
      when += 15 / tune.bpm;
      step++;
    }
  }, 40);

  const levels = new Uint8Array(analyser.frequencyBinCount);
  return {
    set(next: Tune | undefined) {
      if (next === tune) return;
      tune = next;
      step = 0;
    },
    async listen(on: boolean) {
      if (on) await context.resume();
      out.gain.setTargetAtTime(on ? 0.5 : 0, context.currentTime, 0.05);
      if (!on) setTimeout(() => out.gain.value < 0.01 && void context.suspend(), 400);
    },
    /** How loud each of the `count` bands is, from 0 to 1 */
    bands(count: number) {
      analyser.getByteFrequencyData(levels);
      return Array.from({ length: count }, (_, i) => levels[Math.floor((i / count) ** 1.5 * 86) + 1] / 255);
    },
  };
}
