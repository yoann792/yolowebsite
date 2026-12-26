import type { Event } from './rules';

/** Everything is played by the browser itself: no sound file. The voice is the one of the visitor's computer. */

const STEP = 0.105;
/** An own tune: one note number per step, 0 is a silence */
const BASS = [40, 40, 52, 40, 43, 40, 52, 47, 40, 40, 52, 40, 45, 45, 47, 50, 36, 36, 48, 36, 43, 36, 48, 43, 38, 38, 50, 38, 45, 50, 47, 45];
const LEAD = [76, 0, 0, 79, 0, 0, 83, 0, 81, 0, 79, 0, 78, 0, 74, 0, 72, 0, 0, 76, 0, 0, 79, 0, 78, 0, 74, 0, 69, 71, 74, 78];
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

export function createSound() {
  let audio: AudioContext | undefined;
  let hiss: AudioBuffer | undefined;
  let timer = 0;
  let step = 0;
  let next = 0;
  let on = false;

  function note(type: OscillatorType, from: number, to: number, at: number, duration: number, volume: number) {
    const wave = new OscillatorNode(audio!, { type, frequency: from });
    const gain = new GainNode(audio!, { gain: volume });
    wave.frequency.setValueAtTime(from, at);
    if (to !== from) wave.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    wave.connect(gain).connect(audio!.destination);
    wave.start(at);
    wave.stop(at + duration);
  }

  function noise(at: number, duration: number, volume: number, frequency: number) {
    if (!hiss) {
      hiss = audio!.createBuffer(1, audio!.sampleRate / 2, audio!.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = new AudioBufferSourceNode(audio!, { buffer: hiss });
    const filter = new BiquadFilterNode(audio!, { type: 'lowpass', frequency });
    const gain = new GainNode(audio!, { gain: volume });
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter).connect(gain).connect(audio!.destination);
    source.start(at);
    source.stop(at + duration);
  }

  const rest = () => {
    clearInterval(timer);
    timer = 0;
  };

  return {
    get on() {
      return on;
    },
    /** Browsers only allow sound after a click or a key: call this from one. */
    set(wanted: boolean) {
      on = wanted;
      if (on) {
        audio ??= new AudioContext();
        void audio.resume();
      } else {
        rest();
        void audio?.suspend();
        window.speechSynthesis?.cancel();
      }
    },
    music(playing: boolean) {
      if (!playing || !on || !audio) return rest();
      if (timer) return;
      next = audio.currentTime + 0.05;
      const plan = () => {
        next = Math.max(next, audio!.currentTime);
        for (; next < audio!.currentTime + 0.3; next += STEP, step++) {
          const bass = BASS[step % 32];
          // The melody leaves one turn out of two to the bass.
          const lead = Math.floor(step / 32) % 2 ? LEAD[step % 32] : 0;
          note('sawtooth', pitch(bass), pitch(bass), next, 0.11, 0.028);
          if (lead) note('square', pitch(lead), pitch(lead), next, 0.17, 0.016);
          if (step % 8 === 0) note('sine', 130, 40, next, 0.12, 0.13);
          if (step % 8 === 4) noise(next, 0.09, 0.05, 5200);
          if (step % 2 === 0) noise(next, 0.025, 0.018, 9000);
        }
      };
      timer = window.setInterval(plan, 100);
      plan();
    },
    say(words: string) {
      const voice = window.speechSynthesis;
      if (!on || !voice) return;
      voice.cancel();
      const line = new SpeechSynthesisUtterance(words);
      line.lang = 'en-US';
      line.pitch = 0.2;
      line.rate = 1.05;
      voice.speak(line);
    },
    play(event: Event['type'] | 'pick' | 'ready') {
      if (!on || !audio || audio.state !== 'running') return;
      const now = audio.currentTime;
      switch (event) {
        case 'hit':
          noise(now, 0.09, 0.3, 2600);
          note('square', 210, 80, now, 0.09, 0.07);
          break;
        case 'heavy':
          noise(now, 0.2, 0.42, 1500);
          note('square', 150, 45, now, 0.2, 0.11);
          break;
        case 'block':
          note('triangle', 520, 300, now, 0.07, 0.12);
          noise(now, 0.05, 0.12, 5000);
          break;
        case 'swing':
          noise(now, 0.07, 0.05, 1800);
          break;
        case 'jump':
          note('square', 200, 420, now, 0.11, 0.03);
          break;
        case 'land':
          noise(now, 0.1, 0.16, 600);
          break;
        case 'hic':
          note('triangle', 420, 980, now, 0.08, 0.16);
          break;
        case 'special':
          [262, 330, 392, 523, 784].forEach((tone, i) => note('sawtooth', tone, tone * 1.5, now + i * 0.05, 0.22, 0.035));
          break;
        case 'asleep':
          [523, 440, 349].forEach((tone, i) => note('sine', tone, tone, now + i * 0.16, 0.24, 0.09));
          break;
        case 'out':
          noise(now, 0.5, 0.45, 900);
          note('sawtooth', 300, 40, now, 0.7, 0.1);
          break;
        case 'pick':
          note('square', 660, 660, now, 0.05, 0.03);
          break;
        case 'ready':
          note('square', 523, 523, now, 0.07, 0.03);
          note('square', 784, 784, now + 0.07, 0.12, 0.03);
          break;
      }
    },
  };
}
