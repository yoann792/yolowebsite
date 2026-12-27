/* Toutes les scènes, sauf la frise (game.js) et le moteur 3D (console3d.js). */
(() => {
  const { $, $$, clamp, lerp, map, smooth, outBack, RM, fr, scene, play, fit } = App;
  const G3 = window.G3, { P, SP } = window.SPRITES;
  const set = (el, s) => Object.assign(el.style, s);
  const bitmap = (g, rows, x, y, s) => rows.forEach((l, j) => [...l].forEach((c, i) => { if (P[c]) { g.fillStyle = P[c]; g.fillRect(x + i * s, y + j * s, s, s); } }));

  /* ---------- 1. Ouverture ---------- */
  const heroPin = $('#hero .pin'), card = $('.herocard'), caps = $$('.herocap');
  scene('hero', { update(p, dt, t) {
    G3.watch(dt); G3.render(heroPin, 'hero', p, t, dt);
    const a = 1 - map(p, 0.05, 0.11); set(card, { opacity: a, transform: `translateY(${(1 - a) * 60}px)`, visibility: a > 0.01 ? 'visible' : 'hidden' });
    caps.forEach((e, i) => { const at = 0.13 + i * 0.16, c = map(p, at, at + 0.035) * (1 - map(p, at + 0.125, at + 0.155)); set(e, { opacity: c, transform: `translateY(${(1 - c) * 24}px)`, visibility: c > 0.01 ? 'visible' : 'hidden' }); });
  } });
  const on = $('#on');
  on.addEventListener('click', () => { App.setSound(true, 'boot'); G3.boot(true); App.buzz([12, 60, 24]); on.textContent = 'Console allumée, scrollez'; });
  heroPin.addEventListener('click', (e) => { if (!e.target.closest('.herocard') && G3.hit(e.clientX, e.clientY)) on.click(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { G3.mx = (e.clientX / innerWidth) * 2 - 1; G3.my = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });

  /* ---------- Son ---------- */
  const snd = $('#snd');
  snd.addEventListener('click', () => { App.setSound(!App.isOn(), 'coin'); });
  App.onSound((v) => snd.setAttribute('aria-pressed', v));

  /* ---------- 2. Première édition : l'image se dépixelise ---------- */
  const pix = $('#pix'), pg = pix.getContext('2d'), img = new Image(); let lastN = 0; img.src = 'img/premiere-edition.webp'; img.onload = () => (lastN = 0);
  const tiny = document.createElement('canvas'), tg = tiny.getContext('2d'), cnt = $('#cnt'), cnty = $('#cnty'), mail = $('.mailtxt'); pix.width = 866; pix.height = 418;
  scene('first', { update(p) {
    const n = Math.round(10 * Math.pow(86, smooth(map(p, 0.04, 0.5)))); if (n !== lastN && img.complete && img.naturalWidth) { lastN = n; tiny.width = n; tiny.height = Math.max(1, Math.round((n * 418) / 866)); tg.imageSmoothingEnabled = true; tg.drawImage(img, 0, 0, tiny.width, tiny.height); pg.imageSmoothingEnabled = false; pg.drawImage(tiny, 0, 0, 866, 418); play('tick', 45); }
    mail.style.opacity = map(p, 0.3, 0.45); const k = smooth(map(p, 0.52, 0.88)); cnt.textContent = fr(k >= 1 ? 70000 : lerp(750, 70000, k)); cnty.textContent = k <= 0 ? '3 mars 2020' : k >= 1 ? 'environ, aujourd’hui' : '…'; if (k > 0 && k < 1) play('tick', 55);
  } });

  /* ---------- 3. Goodvest : boîtier CD ---------- */
  const lid = $('.lid'), disc = $('.disc'), jewel = $('.jewel');
  scene('cd', { update(p, dt, t, s) {
    const o = smooth(map(p, 0.08, 0.48)), out = smooth(map(p, 0.42, 0.72)); lid.style.transform = `translateZ(14px) rotateY(${-158 * o}deg)`;
    jewel.style.transform = `rotateX(${lerp(20, 8, o)}deg) rotateY(${lerp(-24, 12, o) + (RM ? 0 : Math.sin(t) * 2)}deg) translateX(${o * 12}%) scale(${lerp(0.94, 0.86, o)})`;
    disc.style.transform = `translateZ(${8 + out * 90}px) rotate(${(1 - smooth(map(p, 0.3, 0.86))) * -560}deg) scale(${1 + out * 0.06})`;
    if (o > 0.02 && !s.a) { s.a = 1; play('clunk'); } if (o <= 0.02) s.a = 0; if (out > 0.05 && !s.b) { s.b = 1; play('spin'); } if (out <= 0.05) s.b = 0;
  } });

  /* ---------- 4. Gros chiffres ---------- */
  const cartsPin = $('#carts .pin'), bigs = $$('.bigs .card');
  scene('carts', { update(p, dt, t, s) {
    const i = p < 0.36 ? 0 : p < 0.64 ? 1 : 2; const vals = [['70 000', 'MEMBRES'], ['750 000E', 'REVENUS'], ['8 000 000', 'VUES']]; G3.lcd && Object.assign(G3.lcd, { kind: p < 0.1 ? 'boot' : 'num', big: vals[i][0], small: vals[i][1], clear: 0, k: map(p, 0.1 + i * 0.28, 0.24 + i * 0.28) }); G3.booted = true;
    G3.watch(dt); G3.render(cartsPin, 'carts', p, t, dt);
    bigs.forEach((b, j) => { const a = 0.1 + j * 0.28, k = map(p, a + 0.02, a + 0.1) * (j < 2 ? 1 - map(p, a + 0.25, a + 0.28) : 1), n = $('.wide', b); set(b, { opacity: k, visibility: k > 0.01 ? 'visible' : 'hidden', marginTop: (1 - k) * 30 + 'px' }); const q = smooth(map(p, a + 0.03, a + 0.14)); n.textContent = fr(+n.dataset.n * q) + (n.dataset.s ? '\u00a0€' : ''); if (k > 0 && q > 0 && q < 1) play('tick', 60); });
    const slot = p < 0.23 ? 0 : p < 0.51 ? 1 : p < 0.79 ? 2 : 3; if (s.slot !== undefined && slot > s.slot) { play('clunk'); App.buzz(20); } s.slot = slot;
  } });

  /* ---------- 6. Pennylane : la calculatrice imprime ---------- */
  const ticket = $('.ticket'), cout = $('.calc output'), keys = $$('.keys i'); let kh = -1;
  scene('calc', { resize() { this.H = ticket.offsetHeight; }, update(p, dt, t, s) {
    const k = map(p, 0.06, 0.82), H = s.H; ticket.style.transform = `translateY(${(1 - k) * H}px)`; ticket.style.clipPath = `inset(0 -4px ${(1 - k) * 100}% -4px)`;
    const ask = 'BANQUE PRO ?'; cout.textContent = k <= 0 ? '0' : ask.slice(0, Math.ceil(k * 1.5 * ask.length)); const q = k > 0 && k < 1 ? Math.floor(k * 40) : -1; if (q !== kh) { keys.forEach((e) => e.classList.remove('hit')); if (q >= 0) { keys[(q * 7) % 16].classList.add('hit'); play('print', 70); } kh = q; }
  } });

  /* ---------- 7. Console éclatée ---------- */
  const explPin = $('#expl .pin'), tags = $$('.tags li'), wires = $('.wires');
  const anchors = { screen: [-0.6, 0.2, 0.05], front: [1.0, -0.6, 0.2], pcb: [-0.6, -1.0, 0], batt: [0.6, 0.35, -0.28], back: [-0.9, -1.0, -0.2] };
  wires.innerHTML = tags.map(() => '<path/><circle r="5"/>').join('');
  const wp = $$('path', wires), wc = $$('circle', wires);
  scene('expl', { resize() { this.box = tags.map((e) => [e.offsetWidth, e.offsetHeight]); this.W = explPin.clientWidth; this.H = explPin.clientHeight; }, update(p, dt, t, s) {
    G3.booted = true; G3.watch(dt); G3.render(explPin, 'explode', p, t, dt); if (!G3.ready) { tags.forEach((e, i) => set(e, { opacity: 1, transform: `translate(${i % 2 ? 46 : 6}vw,${16 + i * 15}vh)` })); return; }
    const { W, H } = s, wide = W > 900;
    let n = 0; const ys = { screen: 0.13, front: 0.31, pcb: 0.5, batt: 0.67, back: 0.85 };
    tags.forEach((e, i) => { const k = map(p, 0.34 + i * 0.075, 0.4 + i * 0.075) * (1 - map(p, 0.86, 0.91)); if (k > 0.5) n++; const key = e.dataset.p, q = G3.project(key, ...anchors[key]), L = i % 2 === 0, w = s.box[i][0], h = s.box[i][1]; const x = L ? (wide ? W * 0.5 - 330 - w : 10) : (wide ? W * 0.5 + 330 : W - w - 10), y = clamp(ys[key] * H - h / 2, 54, H - h - 10); set(e, { opacity: k, transform: `translate(${x}px,${y}px) scale(${0.6 + 0.4 * outBack(k)})` }); const ex = L ? x + w : x; wp[i].setAttribute('d', `M${ex} ${y + h / 2}L${lerp(ex, q[0], 0.35)} ${y + h / 2}L${q[0]} ${q[1]}`); wp[i].style.opacity = k; wc[i].setAttribute('cx', q[0]); wc[i].setAttribute('cy', q[1]); wc[i].style.opacity = k; });
    if (s.n !== undefined && n > s.n) { play('pop'); App.buzz(10); } s.n = n;
  } });

  /* ---------- 8. Icônes des vignettes et album ---------- */
  const IC = {
    house: ['................', '.......kk.......', '......krrk......', '.....krrrrk.kk..', '....krrrrrrkkk..', '...krrrrrrrrkk..', '..krrrrrrrrrrk..', '.kkkkkkkkkkkkkk.', '..kccccccccccck.', '..kcbbkcckbbcck.', '..kcbbkcckbbcck.', '..kcccckkkkccck.', '..kcccckppkccck.', '..kcccckpykccck.', '..kcccckppkccck.', '..kkkkkkkkkkkkk.'],
    chart: ['................', '.k..............', '.k...........kk.', '.k..........kggk', '.k..........kggk', '.k......kk..kggk', '.k.....kyyk.kggk', '.k.....kyyk.kggk', '.k.kk..kyyk.kggk', '.k.kppkkyyk.kggk', '.k.kppk.kyykkggk', '.k.kppk.kyykkggk', '.k.kppk.kyykkggk', '.k.kppk.kyykkggk', '.kkkkkkkkkkkkkkk', '................'],
    gem: ['................', '................', '...kkkkkkkkkk...', '..kwbbbbbbbbbk..', '.kwbbkbbbbkbbbk.', 'kwbbkbbbbbbkbbbk', 'kkkkkkkkkkkkkkkk', '.kbbbkbbbbkBBBk.', '..kbbbkbbkBBBk..', '...kbbkbbkBBk...', '....kbbkkBBk....', '.....kbkkBk.....', '......kkkk......', '.......kk.......', '................', '................'],
    coin: ['................', '.....kkkkkk.....', '...kkyyyyyykk...', '..kywwyyyyyyyk..', '..kwyykkkkyyok..', '.kywykyyyykyyok.', '.kyykyyyyyyyyok.', '.kykkkkkyyyyyok.', '.kyykyyyyyyyyok.', '.kykkkkkyyyyyok.', '.kyyykyyyykyook.', '..kyyykkkkyyok..', '..kyyyyyyyyook..', '...kkoooooookk..', '.....kkkkkk.....', '................'],
    heart: ['................', '................', '..kkkk....kkkk..', '.kppppk..kppppk.', 'kpwwpppkkppppppk', 'kpwpppppppppppPk', 'kppppppppppppPPk', 'kppppppppppppPPk', '.kppppppppppPPk.', '..kppppppppPPk..', '...kppppppPPk...', '....kppppPPk....', '.....kppPPk.....', '......kPPk......', '.......kk.......', '................'],
    mail: ['................', '................', '.kkkkkkkkkkkkkk.', 'kwwwwwwwwwwwwwwk', 'kpwwwwwwwwwwwwpk', 'kwpwwwwwwwwwwpwk', 'kwwpwwwwwwwwpwwk', 'kwwwpwwwwwwpwwwk', 'kwwwwpwwwwpwwwwk', 'kwwwpwppppwpwwwk', 'kwwpwwwwwwwwpwwk', 'kwpwwwwwwwwwwpwk', 'kpwwwwwwwwwwwwpk', '.kkkkkkkkkkkkkk.', '................', '................'],
    shield: ['................', '..kkkkkkkkkkkk..', '..kggggggGGGGk..', '..kgwwgggGGGGk..', '..kgwggggGGGGk..', '..kggggwwGGGGk..', '..kgggwwwwGGGk..', '..kggggwwGGGGk..', '..kgggwwwwGGGk..', '..kggggwwGGGGk..', '...kggggGGGGk...', '...kggggGGGGk...', '....kgggGGGk....', '.....kkgGkk.....', '.......kk.......', '................'],
  };
  const hue = ['#FF8ACD', '#8AF1FF', '#FFE959', '#76F7AE', '#B37DFF', '#FF9F69'];
  $$('.ico').forEach((c) => { const g = c.getContext('2d'), v = +c.dataset.v, map2 = { ...P }; if (!/heart|mail/.test(c.dataset.ico)) { map2.r = hue[v % 6]; map2.p = hue[(v + 2) % 6]; map2.b = hue[(v + 1) % 6]; map2.g = hue[(v + 3) % 6]; } if (c.dataset.ico === 'gem') map2.B = 'rgba(0,0,0,.28)'; IC[c.dataset.ico].forEach((l, y) => [...l].forEach((ch, x) => { if (map2[ch]) { if (ch === 'B' && c.dataset.ico === 'gem') { g.fillStyle = map2.b; g.fillRect(x, y, 1, 1); } g.fillStyle = map2[ch]; g.fillRect(x, y, 1, 1); } })); });
  const alb = $('.album'), stks = $$('.stk'); /* le reflet est en CSS pur (scenes.css), sans calcul par image */
  new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && play('slap', 70)), { threshold: 0.4 }).observe(alb); const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { play('slap', 75); so.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px' }); stks.forEach((e) => so.observe(e));

  /* ---------- 9. Défragmentation ---------- */
  const dcv = $('#dcv'), dbar = $('#dbar'), dst = $('#dst'), leg = $$('.leg li'); let blocks = [], cols = 0, rows = 0;
  const DC = ['#FF8ACD', '#8AF1FF', '#FFE959', '#B37DFF', '#fff'], DS = [76, 14, 6, 3, 1];
  const mkBlocks = () => { const r = dcv.getBoundingClientRect(), cell = r.width > 500 ? 15 : 12; cols = Math.floor(r.width / cell); rows = Math.max(4, Math.floor(r.height / cell)); const n = cols * rows, arr = []; let acc = 0; for (let k = 0; k < 5; k++) { const to = Math.round((acc += DS[k]) / 100 * n); while (arr.length < to) arr.push(k); } const src = arr.map((_, i) => i); let sd = 11; for (let i = n - 1; i > 0; i--) { sd = (sd * 16807) % 2147483647; const j = sd % (i + 1); [src[i], src[j]] = [src[j], src[i]]; } blocks = arr.map((k, i) => ({ k, to: i, from: src[i] })); };
  scene('defrag', { resize() { mkBlocks(); this.lp = -1; }, update(p, dt, t, s) {
    const k = map(p, 0.08, 0.7); if (Math.abs(k - (s.lp ?? -1)) < 0.0008 && k !== 1) return; s.lp = k; const { w, h, d } = fit(dcv), g = dcv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const cw = w / cols, ch = h / rows, n = blocks.length, head = k * n; let hot = -1;
    const taken = new Uint8Array(n); for (const b of blocks) { const done = b.to < head, mv = !done && b.to < head + 5 && k > 0 && k < 1; const at = done ? b.to : b.from; if (!done && b.from < head) continue; taken[at] = 1; const x = (at % cols) * cw, y = Math.floor(at / cols) * ch; g.fillStyle = mv ? '#FF5454' : DC[b.k]; g.fillRect(x + 1, y + 1, cw - 2, ch - 2); if (done && b.to > head - 6) hot = b.k; }
    if (k > 0 && k < 1) { let i = 0; for (const b of blocks) { if (b.to >= head && b.from < head) { while (i < n && (taken[i] || i < head)) i++; if (i >= n) break; taken[i] = 1; g.fillStyle = DC[b.k]; g.fillRect((i % cols) * cw + 1, Math.floor(i / cols) * ch + 1, cw - 2, ch - 2); } } const x = (Math.floor(head) % cols) * cw, y = Math.floor(head / cols) * ch; g.fillStyle = '#000'; g.fillRect(x, y, cw, ch); play('hdd', 90); }
    dbar.style.width = k * 100 + '%'; dst.textContent = k <= 0 ? 'Analyse du disque…' : k < 1 ? `Regroupement des dépenses… ${Math.round(k * 100)}\u00a0%` : 'Terminé. Parts approximatives, arrondies.'; leg.forEach((l, i) => l.classList.toggle('on', k >= 1 ? false : i === hot)); if (k >= 1 && !s.d) { s.d = 1; play('done'); } if (k < 1) s.d = 0;
  } });

  /* ---------- 10. Compagnons ---------- */
  const pets = $$('.pets li'), when = $('.when');
  pets.forEach((l) => { l.feed = 0; const b = $('button', l); b.addEventListener('click', () => { l.feed = 1; play('coin'); }); App.tapify(b); });
  scene('pets', { update(p, dt, t, s) {
    const k = smooth(map(p, 0.12, 0.78)); when.textContent = k <= 0.02 ? 'Fin 2025' : k >= 0.99 ? '23 décembre 2026' : '▸'.repeat(1 + Math.floor(k * 12));
    pets.forEach((l, i) => { const a = +l.dataset.a, b = +l.dataset.b, o = $('output', l); o.textContent = k <= 0 ? a : k >= 1 ? b : Math.round(lerp(a, b, k)); $('em', l).classList.toggle('in', k > 0.96); l.feed = Math.max(0, l.feed - dt * 0.9);
      const c = $('canvas', l), g = c.getContext('2d'); g.fillStyle = '#D6FAFF'; g.fillRect(0, 0, 48, 40); g.fillStyle = 'rgba(11,42,51,.18)'; g.fillRect(4, 34, 40, 1);
      const beat = RM ? 0 : Math.floor(t * 2.4 + i) % 2, hop = l.feed > 0 ? Math.round(Math.abs(Math.sin(l.feed * 9)) * 6) : 0; let r = i === 0 ? lerp(13, 9, k) : i === 1 ? lerp(5, 7, k) : 5;
      if (i === 2) { const st = k < 0.3 ? 0 : k < 0.62 ? 1 : 2; r = [5, 9, 13][st]; const edge = Math.min(Math.abs(k - 0.3), Math.abs(k - 0.62)); if (edge < 0.05 && k > 0.2 && !RM && Math.floor(t * 14) % 2) { r = Math.min(13, r + 4); g.fillStyle = '#0B2A33'; g.fillRect(0, 0, 48, 40); } if (s.st !== undefined && st > s.st) { play('evolve'); App.buzz([20, 40, 20, 40, 40]); } s.st = st; }
      r = Math.round(r); App.pixBall(g, 24, 34 - r - hop - beat, r, 0, i === 0 && k > 0.4 && !l.feed ? 'sad' : 'ok');
      if (i === 2 && k >= 0.62) { const y = 34 - r * 2 - hop - beat - 4; g.fillStyle = '#000'; g.fillRect(17, y, 15, 5); g.fillStyle = '#FFE959'; g.fillRect(18, y + 1, 13, 3); [18, 23, 28].forEach((x) => { g.fillStyle = '#000'; g.fillRect(x, y - 2, 3, 3); g.fillStyle = '#FFE959'; g.fillRect(x + 1, y - 1, 1, 2); }); if (!RM) for (let q = 0; q < 5; q++) { const a = t * 2 + q * 1.26; g.fillStyle = '#FF8ACD'; g.fillRect(Math.round(24 + Math.cos(a) * 20), Math.round(20 + Math.sin(a) * 15), 2, 2); } }
      if (i === 0 && k > 0.4 && !l.feed && beat) { g.fillStyle = '#000'; g.fillRect(35, 5, 9, 9); g.fillStyle = '#fff'; g.fillRect(36, 6, 7, 7); g.fillStyle = '#FF5454'; g.fillRect(39, 7, 1, 3); g.fillRect(39, 11, 1, 1); }
      if (l.feed > 0) { g.fillStyle = '#FFE959'; g.fillRect(38, 6 + Math.round((1 - l.feed) * 14), 4, 4); } });
  } });

  /* ---------- 11. Équipe : des boules de neige avec accessoire, pas des portraits ---------- */
  const mates = $$('.sel li a');
  const drawMate = (c, kind, hop = 0) => { const g = c.getContext('2d'), S = c.width / 32; g.setTransform(S, 0, 0, S, 0, 0); g.clearRect(0, 0, 32, 32); g.imageSmoothingEnabled = false; const y = 20 - hop; g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(7, 30, 18, 1); App.pixBall(g, 16, y, 10, 0); const R = (col, a, b, w, h) => { g.fillStyle = col; g.fillRect(a, b - hop, w, h); };
    if (kind === 'crown') { R('#000', 9, 5, 14, 7); R('#FFE959', 10, 8, 12, 3); [10, 15, 20].forEach((x) => R('#FFE959', x, 6, 2, 3)); R('#FF8ACD', 15, 9, 2, 1); }
    if (kind === 'pencil') { R('#000', 8, 7, 14, 4); R('#FF5454', 9, 6, 12, 4); R('#000', 14, 4, 2, 2); R('#000', 25, 12, 4, 15); R('#FFE959', 26, 13, 2, 10); R('#FFFBF4', 26, 23, 2, 2); R('#FF8ACD', 26, 12, 2, 2); }
    if (kind === 'screen') { R('#000', 7, 16, 8, 6); R('#8AF1FF', 8, 17, 6, 4); R('#000', 17, 16, 8, 6); R('#8AF1FF', 18, 17, 6, 4); R('#000', 15, 18, 2, 1); R('#000', 12, 6, 2, 5); R('#000', 18, 6, 2, 5); R('#76F7AE', 11, 5, 3, 2); R('#76F7AE', 18, 5, 3, 2); }
    if (kind === 'phone') { R('#000', 5, 9, 2, 10); R('#000', 25, 9, 2, 10); R('#000', 7, 7, 18, 2); R('#FF8ACD', 4, 16, 3, 6); R('#FF8ACD', 25, 16, 3, 6); R('#000', 8, 26, 6, 1); R('#000', 6, 22, 2, 4); }
    if (kind === 'map') { R('#000', 6, 8, 20, 3); R('#B37DFF', 7, 9, 18, 1); R('#000', 9, 3, 14, 6); R('#B37DFF', 10, 4, 12, 4); R('#FFE959', 10, 7, 12, 1); R('#000', 23, 20, 8, 7); R('#fff', 24, 21, 6, 5); R('#FF5454', 27, 22, 2, 2); }
    if (kind === 'book') { R('#000', 8, 6, 16, 5); R('#FF8ACD', 9, 7, 14, 3); R('#000', 22, 10, 7, 2); R('#000', 1, 19, 9, 9); R('#FF8ACD', 2, 20, 7, 7); R('#fff', 4, 22, 3, 3); } };
  mates.forEach((m) => drawMate($('canvas', m), m.dataset.k)); const tcv = $('#tcv'), tn = $('#tn'), tr = $('#tr');
  scene('team', { update(p, dt, t, s) { const i = Math.min(5, Math.floor(map(p, 0.06, 0.94) * 6)); if (i !== s.i) { mates.forEach((m, j) => m.parentNode.classList.toggle('on', j === i)); tn.textContent = $('b', mates[i]).textContent; tr.textContent = mates[i].dataset.role; if (s.i !== undefined) { play('fader'); App.buzz(8); } s.i = i; } drawMate(tcv, mates[i].dataset.k, RM ? 0 : Math.round(Math.abs(Math.sin(t * 4)) * 3)); } });
  const flies = $$('.fly'), fbox = $('.files'), ibar = $('#ibar'), ist = $('#ist'), chk = $$('.chk li');
  scene('inst', { update(p, dt, t, s) { const k = map(p, 0.05, 0.86); ibar.style.width = k * 100 + '%'; ist.textContent = k >= 1 ? 'Prêt pour 2027.' : `Copie des fichiers… ${Math.round(k * 100)}\u00a0%`; const n = Math.floor(k * (chk.length + 0.01)); chk.forEach((c, i) => c.classList.toggle('on', i < n)); if (s.n !== undefined && n > s.n) { play(n === chk.length ? 'done' : 'click'); App.buzz(10); } s.n = n; const W = fbox.clientWidth - 70; flies.forEach((f, i) => { const u = RM ? 0.5 : (k >= 1 ? 1 : (t * 0.55 + i / 3) % 1); set(f, { transform: `translate(${26 + u * (W - 30)}px,${34 - Math.sin(u * Math.PI) * 34}px) rotate(${u * 20 - 10}deg)`, opacity: k >= 1 ? 0 : 1 }); }); } });

  /* ---------- 12. Écriture ---------- */
  const paper = $('#paper'), wcount = $('#wc'), w1 = $('#w1'), w2 = $('#w2'); let words = '';
  scene('write', { init() { words = $$('#s5 .card p:not(.px), #s7 .col p, #s11 .col p, #s12 .col p').map((e) => e.textContent).join(' ').replace(/\s+/g, ' ').slice(0, 9000); }, update(p, dt, t, s) { const k = map(p, 0.05, 0.8), n = Math.floor(k * words.length); if (n !== s.n) { paper.textContent = words.slice(0, n) + (Math.floor(t * 2) % 2 ? '▌' : ''); if (n > (s.n || 0)) play('tick', 48); s.n = n; } wcount.textContent = fr(k * 1060000); w1.style.width = k * (1060000 / 1084170) * 100 + '%'; w2.style.width = '100%'; } });

  /* ---------- 13. Messagerie ---------- */
  const im = $('#im'), wz = $('#wz'), wb = $('#wizz'); let wn = 0;
  const shake = () => { im.classList.remove('shake'); void im.offsetWidth; im.classList.add('shake'); play('wizz', 300); App.buzz([30, 30, 30, 30, 60]); };
  wb.addEventListener('click', () => { wn++; wz.textContent = wn === 1 ? 'Vous avez envoyé un wizz.' : wn < 6 ? `Vous avez envoyé ${wn} wizz.` : `${wn} wizz. On a bien reçu le message.`; shake(); });
  const mo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { play('msg', 200); mo.unobserve(e.target); } }), { threshold: 0.3 }); $$('.msg').forEach((m) => mo.observe(m));

  /* ---------- 14. Égaliseur ---------- */
  const lanes = $$('.eqs li').map((l) => ({ v: l.dataset.v.split(',').map(Number), cur: 0, fill: $('.fill', l), knob: $('.knob', l), em: $('em', l) })), spec = $('#spec'), eqt = $('#eqt'), gb = $$('.ampb button'); const EQL = ['2025, année complète (%)', '2026, au 26 décembre (%)', '2026 en euros, environ (%)']; let labels = null, eqs;
  const txt = (v) => (v > 0 ? '+' : '') + String(v).replace('.', ',');
  eqs = scene('eq', { update(p, dt, t, s) { const m = p < 0.36 ? 0 : p < 0.7 ? 1 : 2; if (m !== s.m) { gb.forEach((b, i) => { b.classList.toggle('on', i === m); b.setAttribute('aria-pressed', i === m); }); eqt.textContent = EQL[m]; lanes.forEach((l) => { l.em.textContent = txt(l.v[m]); const u = document.createElement('i'); u.textContent = '\u00a0%'; l.em.append(u); }); if (s.m !== undefined) { play('fader'); App.buzz(12); } s.m = m; }
    const H = lanes[0].fill.parentNode.clientHeight, intro = map(p, 0, 0.1); let moving = false; lanes.forEach((l, i) => { const to = l.v[m] * (m === 0 ? intro : 1); l.cur += (to - l.cur) * (RM ? 1 : 1 - Math.pow(0.002 + i * 0.0015, dt)); if (Math.abs(to - l.cur) > 0.6) moving = true; const px = (l.cur / 60) * (H / 2) * 0.94; const jig = RM ? 0 : Math.sin(t * 9 + i * 1.7) * 1.4; l.fill.classList.toggle('dn', px < 0); set(l.fill, { height: Math.abs(px + jig) + 'px', transform: px > 0 ? 'translateY(-100%)' : 'none' }); l.knob.style.transform = `translateY(${-px - jig}px)`; }); if (moving) play('fader', 110);
    const w = 90, h = 16, g = spec.getContext('2d'); if (spec.width !== w) { spec.width = w; spec.height = h; } g.clearRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const e = RM ? 0.5 : Math.abs(Math.sin(t * 5 + i * 0.7) * Math.cos(t * 3.1 + i * 1.3)); const q = Math.round(e * h * (0.35 + 0.65 * Math.abs(lanes[i % 9].cur) / 60)); for (let j = 0; j < q; j += 2) { g.fillStyle = j > 11 ? '#FF5454' : j > 7 ? '#FFE959' : '#1c9a62'; g.fillRect(i * 3, h - j - 1, 2, 1); } } } });
  gb.forEach((b, i) => { b.addEventListener('click', () => scrollTo({ top: eqs.top + (eqs.h - innerHeight) * [0.22, 0.53, 0.86][i], behavior: RM ? 'auto' : 'smooth' })); App.tapify(b); });

  /* ---------- 14 bis. Télétexte : 12 pages, mosaïques dessinées ---------- */
  const tts = $$('.tt');
  const TV = { r: '#f00', g: '#0f0', y: '#ff0', b: '#00f', m: '#f0f', c: '#0ff', w: '#fff', k: '#000' };
  const M = {
    oil: (R) => { R('b', 0, 14, 40, 4); R('c', 0, 13, 40, 1); [[4, 6], [15, 4], [26, 6]].forEach(([x, y]) => { R('r', x, y, 8, 10); R('y', x, y + 2, 8, 1); R('y', x, y + 7, 8, 1); R('w', x + 3, y + 4, 2, 2); }); R('g', 36, 2, 2, 8); R('g', 35, 3, 4, 1); R('g', 34, 4, 6, 1); },
    rate: (R) => { R('w', 1, 17, 38, 1); for (let i = 0; i < 9; i++) R(['c', 'c', 'g', 'g', 'y', 'y', 'm', 'r', 'r'][i], 2 + i * 4, 15 - i * 1.6, 3, 2 + i * 1.6); R('w', 32, 0, 6, 1); R('w', 37, 0, 1, 4); },
    france: (R) => { R('b', 3, 2, 8, 12); R('w', 11, 2, 8, 12); R('r', 19, 2, 8, 12); R('y', 30, 10, 3, 6); R('y', 34, 5, 3, 11); R('r', 34, 2, 3, 2); },
    vote: (R) => { R('w', 8, 11, 24, 6); R('b', 10, 12, 20, 4); R('w', 12, 8, 16, 3); R('w', 15, 4, 10, 4); R('w', 18, 2, 4, 2); R('r', 19, 0, 3, 1); for (let i = 0; i < 6; i++) R('k', 10 + i * 3.6, 12, 1, 4); },
    robot: (R) => { R('c', 13, 3, 14, 11); R('k', 16, 6, 3, 3); R('k', 21, 6, 3, 3); R('r', 17, 7, 1, 1); R('r', 22, 7, 1, 1); R('k', 16, 11, 8, 1); R('y', 19, 0, 2, 3); R('c', 10, 6, 2, 5); R('c', 28, 6, 2, 5); [[2, 3], [5, 6], [33, 9], [36, 13]].forEach(([x, y]) => R('m', x, y, 2, 2)); R('g', 2, 14, 7, 1); R('r', 31, 16, 8, 1); },
    rocket: (R) => { [[8, 'w'], [26, 'm']].forEach(([x, c]) => { R('r', x + 2, 0, 2, 2); R(c, x + 1, 2, 4, 9); R('c', x + 2, 4, 2, 2); R('r', x - 1, 8, 2, 4); R('r', x + 5, 8, 2, 4); R('y', x + 1, 11, 4, 3); R('r', x + 2, 14, 2, 3); }); [[2, 3], [18, 6], [21, 1], [36, 9]].forEach(([x, y]) => R('w', x, y, 1, 1)); },
    bag: (R) => { for (let i = 0; i < 5; i++) { const s = 2 + i * 1.5; R('g', 1 + i * 7.4, 16 - s * 1.8, s + 2, s * 1.8); R('y', 2 + i * 7.4, 16 - s * 0.9, s, 1); } R('w', 0, 16, 40, 1); },
    gold: (R) => { [[4, 12], [14, 12], [9, 7]].forEach(([x, y]) => { R('y', x, y, 9, 4); R('w', x + 1, y, 6, 1); }); R('g', 25, 9, 2, 2); R('g', 27, 5, 2, 4); R('g', 29, 1, 2, 4); R('r', 31, 3, 2, 5); R('r', 33, 8, 2, 5); R('r', 35, 13, 3, 3); },
    btc: (R) => { R('y', 5, 2, 12, 13); R('k', 9, 4, 2, 9); R('k', 11, 4, 3, 1); R('k', 11, 8, 3, 1); R('k', 11, 12, 3, 1); R('k', 13, 5, 1, 3); R('k', 13, 9, 1, 3); [3, 5, 4, 8, 7, 12, 14].forEach((y, i) => R(i > 3 ? 'r' : 'g', 22 + i * 2.4, y, 2, 2)); },
    hat: (R) => { R('w', 12, 1, 16, 9); R('m', 12, 7, 16, 2); R('w', 7, 10, 26, 2); R('c', 4, 15, 32, 1); R('y', 34, 3, 2, 2); R('y', 5, 4, 2, 2); },
    euro: (R) => { R('b', 1, 1, 17, 15); R('y', 6, 4, 8, 2); R('y', 6, 12, 8, 2); R('y', 5, 5, 2, 8); R('y', 3, 7, 7, 1); R('y', 3, 10, 7, 1); R('g', 22, 1, 17, 15); R('w', 27, 4, 7, 2); R('w', 27, 8, 7, 2); R('w', 27, 12, 7, 2); R('w', 26, 5, 2, 4); R('w', 33, 9, 2, 4); R('w', 30, 2, 1, 13); },
    down: (R) => { R('w', 1, 0, 1, 17); R('w', 1, 16, 38, 1); [2, 3, 3, 5, 8, 10, 13].forEach((y, i) => { R(['b', 'w', 'r'][i % 3], 4 + i * 5, y, 4, 16 - y); }); },
  };
  tts.forEach((a) => { const g = $('canvas', a).getContext('2d'); M[a.dataset.ic]((c, x, y, w, h) => { g.fillStyle = TV[c]; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }); });
  scene('tele', { update(p, dt, t, s) { const i = Math.min(tts.length - 1, Math.floor(p * tts.length * 0.9999)); if (i !== s.i) { tts.forEach((a, j) => a.classList.toggle('on', j === i)); if (s.i !== undefined) { play('beep'); App.buzz(6); } s.i = i; s.t0 = t; } const n = $('.tthead span:last-child', tts[i]); const k = t - s.t0; n.textContent = !RM && k < 0.45 ? 100 + Math.floor((k * 97) % 99) : 101 + i; const c = $('canvas', tts[i]); c.style.clipPath = RM ? 'none' : `inset(0 0 ${100 - Math.min(1, k / 0.35) * 100}% 0)`; } });

  /* ---------- 15. VHS ---------- */
  const vhs = (id, rew) => { const root = $('#' + id), items = $$('.vs', root), nz = $('.noise', root), mode = $('.mode', root), tc = $('.tc', root), tv = $('.tv', root);
    scene(id, { update(p, dt, t, s) { const N = items.length, f = clamp(p * N, 0, N - 0.0001), i = Math.floor(f), u = f - i, spd = clamp(Math.abs(s.raw - p) * 26), tr = Math.max(u < 0.12 ? 1 - u / 0.12 : 0, u > 0.93 && i < N - 1 ? (u - 0.93) / 0.07 : 0, spd * 0.6);
      if (i !== s.i) { items.forEach((a, j) => a.classList.toggle('on', j === i)); if (s.i !== undefined) play('rewind', 200); s.i = i; s.hit = false; }
      const res = $('.res', items[i]); if (items[i].matches('.ok,.ko,.wait')) { const k = map(u, 0.32, 0.44); res.style.transform = `scale(${k <= 0 ? 0 : outBack(k)})`; if (k > 0.5 && !s.hit) { s.hit = true; play(items[i].matches('.ok') ? 'flag' : items[i].matches('.ko') ? 'wizz' : 'beep'); App.buzz(16); } if (k <= 0) s.hit = false; }
      mode.textContent = tr > 0.15 ? (rew ? '◀◀ REW' : '▶▶ FF') : '▶ PLAY'; const q = Math.floor((rew ? 1 - p : p) * 5400); tc.textContent = `${Math.floor(q / 3600)}:${String(Math.floor(q / 60) % 60).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`; items[i].style.transform = RM ? 'none' : `translate(${Math.sin(t * 60) * tr * 7}px,${tr * (rew ? 26 : -26)}px) skewX(${tr * 5}deg)`;
      const W = 120, H = 90, g = nz.getContext('2d'); if (nz.width !== W) { nz.width = W; nz.height = H; } g.clearRect(0, 0, W, H); if (!RM) { const bars = 1 + Math.round(tr * 7); for (let b = 0; b < bars; b++) { const y = (t * (rew ? -46 : 46) * (1 + tr) + b * 29) % H, yy = Math.floor((y + H) % H); for (let x = 0; x < W; x += 1) { const r = Math.random(); if (r > 0.55 - tr * 0.2) { g.fillStyle = `rgba(255,255,255,${0.12 + tr * r * 0.85})`; g.fillRect(x, yy + Math.floor(Math.random() * (1 + tr * 7)), 1 + Math.random() * 3 * (1 + tr), 1); } } } } } }); };
  vhs('vhs1', true); vhs('vhs2', false);

  /* ---------- 16. Fin ---------- */
  const endPin = $('#end .pin'), endc = $('.endcard'), tube = $('.tube'), off = $('.off');
  scene('end', { update(p, dt, t) { G3.watch(dt); G3.render(endPin, 'ball', p, t, dt); const k = map(p, 0.56, 0.7); set(endc, { opacity: k, visibility: k > 0.01 ? 'visible' : 'hidden', marginTop: (1 - k) * 40 + 'px' }); } });
  scene('crt', { update(p, dt, t, s) { const a = map(p, 0.12, 0.42), b = map(p, 0.42, 0.6); tube.style.transform = `scale(${b > 0 ? 1 - smooth(b) : 1},${Math.max(0.004, 1 - smooth(a))})`; tube.style.background = a > 0.2 ? '#fff' : '#FF8ACD'; tube.style.opacity = b >= 1 ? 0 : 1; off.style.opacity = map(p, 0.7, 0.85); if (a > 0.05 && !s.o) { s.o = 1; play('off'); App.buzz(30); } if (a <= 0.05) s.o = 0; } });

  /* ---------- Barre du haut : la boule roule et grossit ---------- */
  const hb = $('#hball'), hg = hb.getContext('2d'), chap = $('#chap'), secs = $$('main > section'), toc = $('#toc'); let cur = '';
  toc.innerHTML = secs.map((s, i) => `<a href="#${s.id}"><span>${String(i + 1).padStart(2, '0')}</span></a>`).join(''); const tl = $$('a', toc); tl.forEach((a, i) => a.append(secs[i].dataset.chap));
  const openToc = (v) => { toc.hidden = !v; chap.setAttribute('aria-expanded', v); };
  chap.addEventListener('click', () => { openToc(toc.hidden); play('click'); }); toc.addEventListener('click', (e) => { if (e.target.closest('a')) openToc(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !toc.hidden) { openToc(false); chap.focus(); } }); addEventListener('pointerdown', (e) => { if (!toc.hidden && !e.target.closest('#toc,#chap')) openToc(false); });
  let right = innerWidth - 120, tops = []; App.onMeasure.push(() => { right = snd.getBoundingClientRect().left - 34; tops = secs.map((s) => s.offsetTop); });
  App.onFrame.push((p) => { const r = Math.round(lerp(4, 12, p)), x = lerp(4, right, p); hb.style.transform = `translateX(${x}px)`; hg.clearRect(0, 0, 28, 28); App.pixBall(hg, 14, 20 - r + 7 - 0, r, (x / Math.max(4, r)) % 6.283);
    const m = scrollY + innerHeight * 0.45; let name = secs[0].dataset.chap; for (let i = 0; i < secs.length; i++) if (tops[i] <= m) name = secs[i].dataset.chap; if (name !== cur) { cur = name; const k = secs.findIndex((s) => s.dataset.chap === name); chap.textContent = `${k + 1}/16 ${name}`; tl.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); } });

  /* ---------- Partage ---------- */
  const copy = $('#copy'), lnk = $('#lnk'), link = lnk.textContent;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(link); copy.textContent = 'Lien copié'; play('done'); }
    catch (e) { const r = document.createRange(); r.selectNodeContents(lnk); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); copy.textContent = 'Lien sélectionné, copiez-le'; }
    setTimeout(() => (copy.textContent = 'Copier le lien'), 2600);
  });

  [on, snd, wb, copy].forEach(App.tapify);
  App.start();
  G3.load(heroPin);
  addEventListener('resize', () => G3.resize());
})();
