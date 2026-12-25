import { STEP, TUNE } from './games';

const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Two square waves, like the consoles of the time. Only a press starts them. */
export function createTune() {
  let audio: AudioContext | undefined;
  let timer = 0;
  let step = 0;
  let next = 0;

  function note(frequency: number, length: number, volume: number, type: OscillatorType) {
    const wave = audio!.createOscillator();
    const gain = audio!.createGain();
    wave.type = type;
    wave.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, next);
    gain.gain.exponentialRampToValueAtTime(0.0008, next + length);
    wave.connect(gain).connect(audio!.destination);
    wave.start(next);
    wave.stop(next + length);
  }

  return {
    get playing() {
      return timer !== 0;
    },
    start() {
      audio ??= new AudioContext();
      void audio.resume();
      step = 0;
      next = audio.currentTime + 0.06;
      const plan = () => {
        // Hidden tabs wake up late: catch up without a pile of notes
        next = Math.max(next, audio!.currentTime);
        while (next < audio!.currentTime + 0.3) {
          const lead = TUNE.lead[step % 32];
          const bass = TUNE.bass[step % 32];
          if (lead) note(pitch(lead), 0.24, 0.05, 'square');
          if (bass) note(pitch(bass - 12), 0.2, 0.09, 'triangle');
          next += STEP;
          step += 1;
        }
      };
      plan();
      timer = window.setInterval(plan, 100);
    },
    stop() {
      clearInterval(timer);
      timer = 0;
      void audio?.suspend();
    },
  };
}
