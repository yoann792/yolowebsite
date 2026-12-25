/**
 * What the visual effects dance to. A page cannot read the sound of Spotify's player,
 * so a silent band plays along: it starts, stops and changes with the music, with a
 * tempo and chords of its own for each song.
 */
const BARS = 4;
const ROOTS = [55, 58.27, 61.74, 65.41, 69.3, 73.42, 77.78, 82.41];
const CHORDS = [[0, 3, 7, 10], [0, 4, 7, 11], [0, 5, 7, 12], [0, 3, 8, 12]];

/** Always the same numbers for the same song */
const dice = (seed: string) => {
  let state = 2166136261;
  for (const letter of seed) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 1 | state);
    state ^= state + Math.imul(state ^ (state >>> 7), 61 | state);
    return ((state ^ (state >>> 14)) >>> 0) / 2 ** 32;
  };
};

const compose = (context: AudioContext, seed: string) => {
  const roll = dice(seed);
  const beat = 60 / (92 + roll() * 40);
  const root = ROOTS[Math.floor(roll() * ROOTS.length)];
  const chords = Array.from({ length: BARS }, () => CHORDS[Math.floor(roll() * CHORDS.length)]);
  const shifts = Array.from({ length: BARS }, (_, bar) => (bar ? Math.floor(roll() * 5) * 2 - 4 : 0));
  const riff = Array.from({ length: 16 }, () => (roll() < 0.6 ? Math.floor(roll() * 4) : -1));
  const kicks = Array.from({ length: 16 }, (_, step) => step % 4 === 0 || roll() < 0.12);

  const { sampleRate } = context;
  const buffer = context.createBuffer(2, Math.round(BARS * 4 * beat * sampleRate), sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const sixteenth = beat / 4;
  const wave = (frequency: number, time: number) => Math.sin(2 * Math.PI * frequency * time);

  let sinceKick = 1;
  for (let i = 0, last = -1; i < left.length; i++) {
    const time = i / sampleRate;
    const step = Math.floor(time / sixteenth);
    const inStep = time - step * sixteenth;
    const bar = Math.floor(step / 16) % BARS;
    if (step !== last) {
      if (kicks[step % 16]) sinceKick = 0;
      last = step;
    }
    const tone = root * 2 ** (shifts[bar] / 12);

    const kick = Math.exp(-sinceKick * 14) * wave(48 + 90 * Math.exp(-sinceKick * 40), sinceKick);
    const noise = Math.random() * 2 - 1;
    const snare = step % 8 === 4 ? noise * Math.exp(-inStep * 18) : 0;
    const hat = step % 2 ? noise * Math.exp(-inStep * 70) : 0;
    const bass = wave(tone, time) * (1 - 0.7 * Math.exp(-sinceKick * 9));
    const note = riff[step % 16];
    const lead = note < 0 ? 0 : Math.sign(wave(tone * 8 * 2 ** (chords[bar][note] / 12), time)) * Math.exp(-inStep * 9);
    let pad = 0;
    for (const interval of chords[bar]) pad += wave(tone * 4 * 2 ** (interval / 12), time);

    const middle = kick * 0.55 + snare * 0.22 + bass * 0.2;
    left[i] = middle + pad * 0.045 + lead * 0.05 + hat * 0.12;
    right[i] = middle + pad * 0.03 + lead * 0.09 + hat * 0.07;
    sinceKick += 1 / sampleRate;
  }
  return buffer;
};

export const createBand = () => {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0;
  const mute = context.createGain();
  mute.gain.value = 0;
  analyser.connect(mute).connect(context.destination);

  let source: AudioBufferSourceNode | undefined;
  const wake = () => void context.resume();
  const stop = () => {
    source?.stop();
    source = undefined;
  };

  // The browser starts it after a click on the page. One in Spotify's player does not count.
  addEventListener('pointerdown', wake);

  return {
    analyser,
    wake,
    stop,
    play(song: string) {
      stop();
      wake();
      source = context.createBufferSource();
      source.buffer = compose(context, song);
      source.loop = true;
      source.connect(analyser);
      source.start();
    },
  };
};
