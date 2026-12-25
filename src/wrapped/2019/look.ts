import { clamp, smooth, type Frame, type Look } from '../engine';
import { handshake } from './modem';
import { SERVICES } from './services';
import { Page, Tube } from './videotex';

/** The services of the menu, by their number */
const NUMBERS = ['money', 'friends', 'marathon', 'weather', 'sleep', 'muscles', 'bill', 'tv', 'top', 'curtain'];

/** Pages that follow another one, in the same service */
const FOLLOWS: Record<string, string> = { scale: 'muscles', dna: 'muscles', budget: 'money', stocks: 'money' };

export function createLook(root: HTMLElement, reduced: boolean): Look {
  const machine = root.querySelector<HTMLElement>('[data-machine]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-tube]')!;
  const choice = root.querySelector<HTMLElement>('[data-choice]')!;
  const sections = [...root.querySelectorAll<HTMLElement>('[data-scene]')];
  const names = sections.map(({ dataset }) => dataset.scene!);
  const page = new Page();
  const tube = new Tube(canvas);
  let stale = true;
  void document.fonts.load('32px DotGothic16').then(() => (stale = true));

  const travel = (name: string) => {
    let screens = 0;
    for (const { dataset } of sections) {
      if (dataset.scene === name) break;
      screens += Number(dataset.screens);
    }
    root.scrollTo({ top: (screens + (name === 'cover' ? 0 : 0.02)) * root.clientHeight, behavior: reduced ? 'auto' : 'smooth' });
  };

  let digit = '';
  let audio: AudioContext | undefined;
  const type = (key: string) => {
    digit = key;
    choice.textContent = `Service ${key}: press ENVOI`;
    choice.hidden = false;
  };
  const send = () => {
    if (digit) travel(NUMBERS[Number(digit)]);
    digit = '';
    choice.hidden = true;
  };
  root.addEventListener('click', (event) => {
    const key = (event.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key;
    if (!key) return;
    if (/\d/.test(key)) type(key);
    else if (key === 'envoi') send();
    else if (key === 'menu') travel('menu');
    else if (key === 'back') root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    else if (key === 'call') {
      audio ??= new AudioContext();
      handshake(audio);
      travel(current === 'cover' ? 'menu' : 'cover');
    }
  });
  addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^\d$/.test(event.key)) type(event.key);
    else if (event.key === 'Enter' && digit) {
      event.preventDefault();
      send();
    }
  });

  let current = '';

  return {
    frame({ time, delta, at }: Frame) {
      // The machine comes close for the call, and leaves when it is over.
      const near = smooth(clamp((at('cover') - 0.15) / 0.75)) * (1 - smooth(clamp((at('end') + 0.45) / 0.8)));
      machine.style.setProperty('--near', near.toFixed(4));

      const ratio = Math.min(2, devicePixelRatio);
      const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
      if (w && h) tube.size(w, h);
      if (stale) {
        tube.repaint();
        stale = false;
      }

      const name = names.findLast((scene) => at(scene) >= -0.42) ?? names[0];
      if (name !== current) {
        current = name;
        for (const button of root.querySelectorAll<HTMLElement>('[data-key]')) button.classList.toggle('lit', NUMBERS[Number(button.dataset.key)] === (FOLLOWS[name] ?? name));
      }
      SERVICES[name](page, { at: Math.max(0, at(name)), time: reduced ? 0.2 : time });
      const received = tube.receive(page, reduced ? Infinity : Math.max(4, Math.round(1500 * delta)));
      // The picture shivers a little while a page arrives.
      canvas.style.opacity = reduced ? '1' : (0.94 + (received > 12 ? Math.sin(time * 70) * 0.05 : 0.05)).toFixed(3);
    },
  };
}
