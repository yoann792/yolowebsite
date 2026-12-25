/** The sound of falling flaps: short knocks of noise, more of them when more flaps fall. */
export function createClatter() {
  let audio: AudioContext | undefined;
  let knock: AudioBuffer;
  let on = false;

  return {
    toggle() {
      on = !on;
      if (!audio) {
        audio = new AudioContext();
        knock = audio.createBuffer(1, audio.sampleRate * 0.03, audio.sampleRate);
        const wave = knock.getChannelData(0);
        for (let i = 0; i < wave.length; i++) wave[i] = (Math.random() * 2 - 1) * (1 - i / wave.length) ** 6;
      }
      if (on) void audio.resume();
      return on;
    },
    play(flaps: number) {
      if (!on || !audio || !flaps) return;
      const knocks = Math.min(5, Math.ceil(flaps / 6));
      for (let i = 0; i < knocks; i++) {
        const source = audio.createBufferSource();
        const tone = audio.createBiquadFilter();
        const gain = audio.createGain();
        source.buffer = knock;
        source.playbackRate.value = 0.7 + Math.random() * 0.7;
        tone.type = 'bandpass';
        tone.frequency.value = 1500 + Math.random() * 1700;
        gain.gain.value = 0.12 + Math.random() * 0.1;
        source.connect(tone).connect(gain).connect(audio.destination);
        source.start(audio.currentTime + Math.random() * 0.016);
      }
    },
  };
}
