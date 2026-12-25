/** The song of a modem picking up, made on the spot. */
export function handshake(context: AudioContext) {
  const out = context.createGain();
  out.gain.value = 0.05;
  out.connect(context.destination);
  const start = context.currentTime + 0.05;
  const tone = (pitch: number, at: number, length: number, type: OscillatorType = 'sine') => {
    const wave = context.createOscillator();
    const level = context.createGain();
    wave.type = type;
    wave.frequency.value = pitch;
    level.gain.setValueAtTime(0, start + at);
    level.gain.linearRampToValueAtTime(1, start + at + 0.01);
    level.gain.setValueAtTime(1, start + at + length - 0.02);
    level.gain.linearRampToValueAtTime(0, start + at + length);
    wave.connect(level).connect(out);
    wave.start(start + at);
    wave.stop(start + at + length);
    return wave;
  };
  // 3 6 1 5, each key made of its two tones
  [[697, 1477], [770, 1477], [697, 1209], [770, 1336]].forEach((pair, i) => pair.forEach((pitch) => tone(pitch, i * 0.16, 0.1)));
  tone(1300, 0.85, 0.5);
  tone(2100, 1.4, 0.35);
  // The two ends talk at once.
  const talk = tone(1300, 1.8, 0.9, 'square');
  for (let i = 0; i < 90; i++) talk.frequency.setValueAtTime(Math.random() < 0.5 ? 1300 : 2100, start + 1.8 + i * 0.01);
  tone(390, 1.8, 0.9, 'triangle');
}
