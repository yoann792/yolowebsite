/* Moteur commun : scroll, sons (synthétisés, aucun fichier audio), vibrations, utilitaires. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const map = (v, a, b, c = 0, d = 1) => lerp(c, d, clamp((v - a) / (b - a)));
  const smooth = (t) => t * t * (3 - 2 * t);
  const outBack = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fr = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  document.documentElement.classList.add('js');

  /* ---------- Scroll : chaque [data-scene] reçoit sa progression 0 → 1 ---------- */
  const scenes = [];
  let vh = innerHeight, vw = innerWidth, docH = 1;
  const measure = () => {
    vh = innerHeight; vw = innerWidth;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect();
      s.top = r.top + scrollY; s.h = r.height;
    }
    docH = document.documentElement.scrollHeight - vh;
    for (const s of scenes) s.resize && s.resize(vw, vh);
    for (const f of onMeasure) f();
  };
  const scene = (id, def) => {
    const el = document.getElementById(id);
    if (!el) return;
    const s = Object.assign({ id, el, p: 0, raw: 0, live: false, top: 0, h: 1 }, def);
    scenes.push(s);
    s.init && s.init(s);
    return s;
  };
  const onFrame = [], onMeasure = [];
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const y = scrollY;
    for (const s of scenes) {
      const live = y + vh > s.top - 40 && y < s.top + s.h + 40;
      if (live !== s.live) {
        s.live = live;
        if (live) { s.p = clamp((y - s.top) / Math.max(1, s.h - vh)); s.enter && s.enter(s); }
        else s.leave && s.leave(s);
      }
      if (!live) continue;
      s.raw = clamp((y - s.top) / Math.max(1, s.h - vh));
      const k = RM ? 1 : 1 - Math.pow(0.0008, dt);
      s.p += (s.raw - s.p) * k;
      if (Math.abs(s.raw - s.p) < 0.0002) s.p = s.raw;
      s.v = (y + vh - s.top) / (s.h + vh);
      s.update && s.update(s.p, dt, now / 1000, s);
    }
    for (const f of onFrame) f(y / Math.max(1, docH), dt, now / 1000);
    App.raf = requestAnimationFrame(frame);
  };
  const start = () => {
    measure();
    new ResizeObserver(() => measure()).observe(document.body);
    addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
    App.raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    $$('.rise').forEach((e) => io.observe(e));
  };

  /* ---------- Sons ---------- */
  let ctx = null, master = null, on = false, noiseBuf = null;
  const lastPlay = {};
  const ensure = () => {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = matchMedia('(pointer: coarse)').matches ? 1.25 : 0.55; /* les haut-parleurs de téléphone rendent peu */
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  };
  /* iPhone : en mode silencieux, le son du web est coupé. Une session « lecture » et une boucle muette
     le font passer par le canal des médias, comme une vidéo. */
  let keep = null;
  const silence = () => {
    const n = 4000, b = new Uint8Array(44 + n).fill(128, 44), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    let s = ''; b.forEach((x) => (s += String.fromCharCode(x)));
    const a = document.createElement('audio'); a.src = 'data:audio/wav;base64,' + btoa(s); a.loop = true; a.preload = 'auto'; a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny'); a.disableRemotePlayback = true; return a;
  };
  const unlock = () => {
    if (!on || !ensure()) return Promise.resolve();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* non géré */ }
    if (matchMedia('(pointer: coarse)').matches && !('vibrate' in navigator)) { keep = keep || silence(); if (keep.paused) { const q = keep.play(); q && q.catch(() => {}); } }
    if (ctx.state === 'running') return Promise.resolve();
    try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { /* sans effet */ }
    return Promise.resolve(ctx.resume()).catch(() => {});
  };
  /* Un appel, un verrouillage ou un changement d'app suspend le son : le toucher suivant le relance */
  for (const ev of ['touchend', 'click']) addEventListener(ev, (e) => { if (on && e.isTrusted && ctx && (ctx.state !== 'running' || (keep && keep.paused))) unlock(); }, { capture: true, passive: true });

  const tone = (f, at, dur, type = 'square', vol = 0.12, to = 0) => {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  };
  const hiss = (at, dur, vol = 0.1, freq = 2000, type = 'bandpass', to = 0, q = 0.8) => {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  };
  const bank = {
    boot() { [392, 523.25, 659.25, 987.77].forEach((f, i) => tone(f, i * 0.09, 0.22, 'square', 0.09)); tone(1318.5, 0.38, 0.9, 'triangle', 0.16); tone(659.25, 0.38, 0.9, 'sine', 0.1); hiss(0, 0.5, 0.03, 5000, 'highpass'); },
    click() { hiss(0, 0.03, 0.22, 2600); tone(190, 0, 0.05, 'triangle', 0.16); },
    tick() { hiss(0, 0.014, 0.1, 4200); },
    clunk() { hiss(0, 0.07, 0.3, 900); tone(120, 0, 0.12, 'sine', 0.3, 60); hiss(0.05, 0.04, 0.16, 3000); },
    coin() { tone(987.77, 0, 0.08, 'square', 0.07); tone(1318.5, 0.075, 0.3, 'square', 0.07); },
    jump() { tone(280, 0, 0.17, 'square', 0.05, 720); },
    flag() { [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.07, 0.16, 'square', 0.06)); },
    hdd() { for (let i = 0; i < 3; i++) hiss(i * 0.035 + Math.random() * 0.02, 0.018, 0.1, 1300 + Math.random() * 1800); },
    print() { for (let i = 0; i < 4; i++) hiss(i * 0.03, 0.02, 0.09, 3200 + (i % 2) * 900); },
    wizz() { for (let i = 0; i < 7; i++) { tone(i % 2 ? 233 : 185, i * 0.055, 0.06, 'sawtooth', 0.12); } hiss(0, 0.4, 0.05, 700); },
    msg() { tone(783.99, 0, 0.1, 'sine', 0.16); tone(1174.7, 0.09, 0.22, 'sine', 0.16); },
    beep() { tone(1000, 0, 0.05, 'sine', 0.08); },
    fader() { tone(320 + Math.random() * 240, 0, 0.06, 'triangle', 0.09); },
    rewind() { tone(420, 0, 0.5, 'sawtooth', 0.025, 1500); hiss(0, 0.5, 0.07, 1500, 'bandpass', 4200); },
    pop() { tone(420, 0, 0.09, 'sine', 0.18, 880); },
    evolve() { for (let i = 0; i < 9; i++) tone(330 * Math.pow(1.122, i), i * 0.06, 0.09, 'square', 0.055); tone(1318.5, 0.56, 0.5, 'triangle', 0.13); },
    spin() { hiss(0, 0.6, 0.05, 500, 'bandpass', 2600); },
    slap() { hiss(0, 0.04, 0.14, 1700); },
    done() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.1, 0.35, 'triangle', 0.13)); },
    off() { tone(1400, 0, 0.35, 'sine', 0.14, 60); hiss(0, 0.2, 0.08, 6000, 'highpass'); },
  };
  const play = (name, gap = 60) => {
    if (!on || !ctx || !bank[name]) return;
    const n = performance.now();
    if (n - (lastPlay[name] || 0) < gap) return;
    lastPlay[name] = n;
    try { bank[name](); } catch (e) { /* le son ne doit jamais bloquer la lecture */ }
  };

  /* Petite boucle chiptune originale pour la frise */
  const lead = [0, 4, 7, 12, 7, 4, 9, 7, 5, 9, 12, 17, 12, 9, 7, 4, 2, 5, 9, 14, 9, 5, 11, 9, 7, 11, 14, 19, 14, 11, 7, 2];
  const bass = [0, 0, -3, -3, 5, 5, 0, 0, 2, 2, -3, -3, 7, 7, -5, -5];
  let loop = null, step = 0, nextT = 0;
  const music = (go) => {
    if (go && on && ctx && !loop && !RM) {
      nextT = ctx.currentTime + 0.05;
      loop = setInterval(() => {
        while (nextT < ctx.currentTime + 0.2) {
          const at = nextT - ctx.currentTime, i = step % 32;
          if (i % 2 === 0 || step % 64 > 32) tone(523.25 * Math.pow(2, lead[i] / 12), Math.max(0, at), 0.11, 'square', 0.022);
          if (i % 2 === 0) tone(130.81 * Math.pow(2, bass[i >> 1] / 12), Math.max(0, at), 0.16, 'triangle', 0.09);
          if (i % 4 === 2) hiss(Math.max(0, at), 0.03, 0.025, 7000, 'highpass');
          step++; nextT += 0.135;
        }
      }, 60);
    } else if (!go && loop) { clearInterval(loop); loop = null; }
  };

  const listeners = [];
  const setSound = (v, first) => {
    if (v && !ensure()) return;
    on = v;
    if (v) unlock().then(() => first && setTimeout(() => play(first, 0), 60));
    else { music(false); keep && keep.pause(); }
    document.documentElement.classList.toggle('sound', v);
    listeners.forEach((f) => f(v));
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { music(false); keep && keep.pause(); } });

  /* ---------- Vibrations ----------
     Android : navigator.vibrate. iPhone : seul un vrai toucher sur un interrupteur natif
     déclenche le « tic », d'où l'interrupteur invisible posé sur chaque bouton. */
  const coarse = matchMedia('(pointer: coarse)').matches;
  const canVibrate = typeof navigator.vibrate === 'function';
  const probe = document.createElement('input'); probe.type = 'checkbox';
  const hasSwitch = 'switch' in probe;
  const buzz = (pat = 12) => { if (canVibrate && coarse) { try { navigator.vibrate(pat); } catch (e) { /* refusé */ } } };
  const tapify = (btn) => {
    btn.addEventListener('click', () => buzz(12));
    if (canVibrate || !hasSwitch || !coarse) return;
    const wrap = document.createElement('span'); wrap.className = 'hap';
    btn.replaceWith(wrap); wrap.append(btn);
    const sw = document.createElement('input');
    sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.className = 'hap-sw';
    sw.tabIndex = -1; sw.setAttribute('aria-hidden', 'true');
    sw.addEventListener('click', (e) => { e.stopPropagation(); btn.click(); });
    wrap.append(sw);
  };

  /* Canevas nets quel que soit l'écran */
  const fit = (cv, max = 2) => {
    const r = cv.getBoundingClientRect(), d = Math.min(max, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { w: r.width, h: r.height, d };
  };

  window.App = { $, $$, clamp, lerp, map, smooth, outBack, RM, fr, scenes, scene, onFrame, onMeasure, start, measure, play, music, setSound, buzz, tapify, fit,
    isOn: () => on, onSound: (f) => listeners.push(f), size: () => ({ vw, vh }) };
})();
