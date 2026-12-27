/* Frise 2026 : un petit monde en pixel art. La boule de neige avance avec le scroll et grossit à chaque niveau. */
(() => {
  const { $, $$, clamp, lerp, map, RM, play } = App;
  const P = { k: '#000', w: '#fff', p: '#FF8ACD', P: '#d9559f', b: '#8AF1FF', B: '#2f8fd8', g: '#76F7AE', G: '#1c9a62', y: '#FFE959', o: '#FF9F69', r: '#FF5454', v: '#B37DFF', V: '#6a3fc0', c: '#FFFBF4', n: '#8a5a3c', N: '#5b3a26', s: '#c9c3ce', S: '#7E7C78' };
  /* Sprites : une lettre = une couleur, un point = vide */
  const SP = {
    phone: ['..kkkkkkkk......', '..kssssssk......', '..kwwwwwwkkkkkkk', '..kwggggwkgggggk', '..kwgkkgwkgkgkgk', '..kwggggwkgggggk', '..kwwwwwwkkgkkkk', '..kwpppwwk.kk...', '..kwpkpwwk......', '..kwpppwwk......', '..kwwwgggk......', '..kwwwgkgk......', '..kwwwgggk......', '..kssssssk......', '..ksskkssk......', '..kkkkkkkk......'],
    gift: ['....kk....kk....', '...kppk..kppk...', '...kpkppkpkpk...', '....kkpppkkk....', '.kkkkkkppkkkkkk.', '.kyyyyyppyyyyyk.', '.kyyyyyppyyyyyk.', '.kkkkkkppkkkkkk.', '..kbbbbppbbbbk..', '..kbbbbppbbbbk..', '..kbbbbppbbbbk..', '..kppppppppppk..', '..kbbbbppbbbbk..', '..kbbbbppbbbbk..', '..kbbbbppbbbbk..', '..kkkkkkkkkkkk..'],
    cake: ['..o..o..o..o..o.', '..y..y..y..y..y.', '..w..w..w..w..w.', '..p..b..y..g..p.', '..p..b..y..g..p.', '.kkkkkkkkkkkkkk.', '.kwwwwwwwwwwwwk.', '.kwpwwpwwpwwpwk.', '.kppppppppppppk.', '.kkkkkkkkkkkkkk.', '.kyyyyyyyyyyyyk.', '.kywyywyywyywyk.', '.kyyyyyyyyyyyyk.', '.kkkkkkkkkkkkkk.', 'kssssssssssssssk', '.kkkkkkkkkkkkkk.'],
    form: ['...kkkkkkkkkk...', '...kwwwwwwwwkk..', '...kwbbbbbwwwk..', '...kwwwwwwwwwk..', '...kwkkkwsssgk..', '...kwkwkwwwggk..', '...kwkkkwgggwk..', '...kwwwwwwgwwk..', '...kwkkkwsssgk..', '...kwkwkwwwggk..', '...kwkkkwgggwk..', '...kwwwwwwgwwk..', '...kwpppppppwk..', '...kwpwwwwwpwk..', '...kwpppppppwk..', '...kkkkkkkkkkk..'],
    book: ['..kkkkkkkkkkkk..', '.kPpppppppppppk.', '.kPpppkkkkppppk.', '.kPppkwwwwkpppk.', '.kPpkwwwwwwkppk.', '.kPpkwkwwkwkppk.', '.kPpkwwwwwwkppk.', '.kPppkwwwwkpppk.', '.kPpppkkkkppppk.', '.kPpppppppppppk.', '.kPpkkkkkkkkppk.', '.kPpppppppppppk.', '.kPkkkkkkkkkkkk.', '.kPwwwwwwwwwwwk.', '.kPPPPPPPPPPPPk.', '..kkkkkkkkkkkk..'],
    beach: ['......kkkk......', '...kkkrrwwkkk...', '..krrwwrrwwrrk..', '.krrwwwrrwwwrrk.', 'kkkkkkkkkkkkkkkk', '.......kk.......', '.......kk.......', '.......kk.......', '.......kk..kkkk.', '.......kk.kwryyk', '.......kk.kryywk', '.......kk.kbywwk', '..kkkkkkkkkkkkk.', '..kbbbbbbbbbbbk.', '..kwwwwwwwwwwwk.', '..kkkkkkkkkkkkk.'],
    bus: ['................', '.kkkkkkkkkkkkkk.', 'kyyyyyyyyyyyyyyk', 'kykkkykkkykkkyyk', 'kykbkykbkykwkyyk', 'kykbkykbkykkkyyk', 'kykkkykkkyyyyyyk', 'kyyyyyyyyyyyyyyk', 'kppppppppppppppk', 'kyyyyyyyyyyyyyyk', 'kyyyyyyyyyyyyrrk', 'kkkkkkkkkkkkkkkk', '..kkkk....kkkk..', '..kssk....kssk..', '..kkkk....kkkk..', '................'],
    mic: ['.....kkkkkk.....', '....ksskkssk....', '...kskksskksk...', '...ksskkkkssk...', '...kskksskksk...', '...ksskkkkssk...', '...kppppppppk...', '.k.kssssssssk.k.', '.k.kssssssssk.k.', '.k..kssssssk..k.', '.kk..kkkkkk..kk.', '..kkk..kk..kkk..', '....kkkkkkkk....', '.......kk.......', '.......kk.......', '....kkkkkkkk....'],
    sign: ['.......kk.......', '.kkkkkkkkkkkkk..', '.kgggggggggggkk.', '.kgkkgkkgkggggk.', '.kgggggggggggkk.', '.kkkkkkkkkkkkk..', '.......kk.......', '..kkkkkkkkkkkkk.', '.kkpppppppppppk.', '.kpppkkpkkpkkpk.', '.kkpppppppppppk.', '..kkkkkkkkkkkkk.', '......knnk......', '......knnk......', '......knnk......', '.....kkkkkk.....'],
    chart: ['kkkkkkkkkkkkkkkk', 'kssssssssssssssk', 'kskkkkkkkkkkkksk', 'kskbbbbbbbbbbksk', 'kskbbbbbbbbgbksk', 'kskbbbbbbbggbksk', 'kskbbbbgbggbbksk', 'kskbbbgbgbgbbksk', 'kskbggbbgbbbbksk', 'kskgbbbbbbbbbksk', 'kskkkkkkkkkkkksk', 'kssssssssssspssk', 'kkkkkkkkkkkkkkkk', '......kssk......', '....kkkkkkkk....', '....kssssssk....'],
    rocket: ['.......kk.......', '......kppk......', '.....kppppk.....', '.....kwwwwk.....', '....kwwwwwwk....', '....kwkkkkwk....', '....kwkbbkwk....', '....kwkbbkwk....', '....kwkkkkwk....', '....kwwwwwwk....', '...kkwwwwwwkk...', '..kpkwwwwwwkpk..', '.kppkwwwwwwkppk.', '.kppkkkkkkkkppk.', '.kkk..kssk..kkk.', '......kkkk......'],
    castle: ['.......kppp.....', '.......kpppp....', '.......kppp.....', '.......k........', 'kk.kk.kkkk.kk.kk', 'kskskkkssskkskks', 'kssssksssksssssk', 'kssssksssksssssk', 'ksbssssssssssbsk', 'ksbssskkkksssbsk', 'ksssskyyyykssssk', 'kssskyyyyyyksssk', 'kssskyyyyyyksssk', 'kssskyyykyyksssk', 'kssskyyyyyyksssk', 'kkkkkkkkkkkkkkkk'],
  };
  window.SPRITES = { P, SP };
  const cache = {};
  const spr = (name) => { if (cache[name]) return cache[name]; const r = SP[name], c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d'); r.forEach((l, y) => [...l].forEach((ch, x) => { if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(x, y, 1, 1); } })); return (cache[name] = c); };
  /* Une ambiance par mois : ciel, collines lointaines, collines proches, dessus du sol, terre */
  const B = [['#D6FAFF', '#b5e6f2', '#fff', '#fff', '#9fc6d6', 'phone'], ['#D9BEFF', '#c39cff', '#fff', '#fff', '#8d6fc0', 'gift'], ['#FFC6E7', '#ff9fd7', '#CFFCE3', '#76F7AE', '#b8744f', 'cake'], ['#B3F6FF', '#8ad4e6', '#76F7AE', '#3CD39D', '#a4663f', 'form'], ['#CFFCE3', '#93efb9', '#3CD39D', '#1c9a62', '#8a5a3c', 'book'], ['#8AF1FF', '#55d3ef', '#FFF29B', '#FFE959', '#e0b04a', 'beach'], ['#FFE959', '#ffd23f', '#FF9F69', '#FFE959', '#d08a3e', 'bus'], ['#FF9F69', '#ff7f5c', '#B37DFF', '#76F7AE', '#7a4a86', 'mic'], ['#8AF1FF', '#9adcff', '#76F7AE', '#3CD39D', '#8a5a3c', 'sign'], ['#FFEAD1', '#ffc28f', '#FF9F69', '#ff7f3f', '#7b4527', 'chart'], ['#4b3a8f', '#392c70', '#6a55b8', '#cfc6ff', '#2a2052', 'castle'], ['#1b1640', '#2b2360', '#4b3a8f', '#fff', '#2a2052', 'rocket']];
  const Z = 230, N = 12;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.length === 4 ? h[(i + 1) / 2] + h[(i + 1) / 2] : h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join()})`; };
  let cv, g, w = 160, h = 240, stops = [], coins = [], lastLvl = -1, bx = 0, trail = [], jumping = false;
  const X = (i) => 150 + i * Z;
  const obst = [...Array(N)].map((_, i) => X(i) - 118);

  App.scene('game', {
    init(s) {
      App.onSound((v) => v && s.live && App.music(true));
      cv = $('#gcv'); g = cv.getContext('2d');
      for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) coins.push({ x: obst[i] - 28 + k * 14, h: 26 + Math.sin((k / 4) * Math.PI) * 18, got: false });
    },
    resize(vw, vh) {
      const wide = vw >= 900, px = wide ? Math.max(4, Math.round(vh / 170)) : Math.max(3, Math.round(vw / 128));
      const r = $('.gpin').getBoundingClientRect(); w = Math.ceil(r.width / px); h = Math.ceil(r.height / px); cv.width = w; cv.height = h; g.imageSmoothingEnabled = false;
      stops = $$('.lvl .card').map((c) => { const q = c.getBoundingClientRect(), y = q.top + scrollY; return wide ? [y - vh * 0.62, y + q.height - vh * 0.42] : [y - vh * 0.85, y + q.height - vh * 0.5]; });
    },
    enter() { App.music(true); }, leave() { App.music(false); lastLvl = -1; },
    update(p, dt, t) {
      const y = scrollY; let tx = 20;
      const T = [30, ...[...Array(N)].map((_, i) => X(i) - 30)];
      if (y <= stops[0][1]) tx = lerp(-14, 30, clamp((y - stops[0][0]) / (stops[0][1] - stops[0][0])));
      else if (y >= stops[N][0]) tx = T[N] + (y - stops[N][0]) * 0.02;
      else for (let i = 0; i < N; i++) { if (y <= stops[i + 1][0]) { tx = lerp(T[i] + (i ? 14 : 0), T[i + 1], clamp((y - stops[i][1]) / (stops[i + 1][0] - stops[i][1]))); break; } if (y <= stops[i + 1][1]) { tx = T[i + 1] + 14 * clamp((y - stops[i + 1][0]) / (stops[i + 1][1] - stops[i + 1][0])); break; } }
      const old = bx; bx += (tx - bx) * (RM ? 1 : 1 - Math.pow(0.0005, dt));
      const lvlF = clamp((bx + 30 - 150) / Z + 0.5, 0, N - 1), i0 = Math.floor(lvlF), i1 = Math.min(N - 1, i0 + 1), f = map(lvlF - i0, 0.62, 1), A = B[i0], C = B[i1];
      const sky = mix(A[0], C[0], f), far = mix(A[1], C[1], f), near = mix(A[2], C[2], f);
      const ground = Math.round(h * (w > h ? 0.8 : 0.86)), ball = Math.round(lerp(6, 15, clamp(bx / X(N - 1))));
      const cam = Math.round(bx - w * (w > h ? 0.5 : 0.34)); const night = map(lvlF, 9.4, 10.4);
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      if (night > 0) for (let i = 0; i < 50; i++) { const sx = (i * 97 - cam * 0.05) % w, sy = (i * 53) % (ground * 0.7); if ((i + Math.floor(t * 2)) % 7) { g.fillStyle = `rgba(255,255,255,${night})`; g.fillRect(Math.round((sx + w) % w), Math.round(sy), 1, 1); } }
      /* soleil / lune */
      const sy0 = Math.round(h * 0.2); g.fillStyle = night > 0.5 ? '#fff' : '#FFE959'; disc(g, Math.round(w * 0.78), sy0, 11); if (night > 0.5) { g.fillStyle = sky; disc(g, Math.round(w * 0.78) + 5, sy0 - 3, 9); }
      /* nuages */
      for (let i = 0; i < 9; i++) { const cx = ((i * 131 - cam * 0.18 - (RM ? 0 : t * 2)) % (w + 160) + w + 160) % (w + 160) - 60, cy = Math.round(h * 0.12 + ((i * 37) % 60)); g.fillStyle = night > 0.5 ? 'rgba(255,255,255,.18)' : '#fff'; const q = Math.round(cx); g.fillRect(q, cy, 30, 5); g.fillRect(q + 5, cy - 4, 16, 4); g.fillRect(q + 9, cy - 7, 8, 3); }
      /* collines en forme de courbe de marché */
      hills(far, 0.25, 46, ground, 9, cam); hills(near, 0.5, 24, ground, 7, cam);
      /* sol */
      for (let x = -(((cam % 8) + 8) % 8); x < w; x += 8) { const wx = cam + x, z = clamp(Math.floor((wx - 150 + Z / 2) / Z), 0, N - 1); g.fillStyle = B[z][4]; g.fillRect(x, ground, 8, h - ground); g.fillStyle = 'rgba(0,0,0,.16)'; const r = Math.abs((wx / 8) | 0); for (let yy = ground + 10; yy < h; yy += 8) if ((r * 7 + yy) % 3 === 0) g.fillRect(x + 2, yy, 4, 3); g.fillStyle = B[z][3]; g.fillRect(x, ground, 8, 4); g.fillRect(x + (r % 2) * 4, ground + 4, 3, 2); }
      g.fillStyle = '#000'; g.fillRect(0, ground - 1, w, 1);
      /* obstacles */
      obst.forEach((ox, i) => { const x = ox - cam; if (x < -30 || x > w + 30) return; const hh = 12 + (i % 3) * 4; g.fillStyle = '#000'; g.fillRect(x - 10, ground - hh, 20, hh); g.fillStyle = B[i][3] === '#fff' ? '#D9BEFF' : '#FF8ACD'; g.fillRect(x - 9, ground - hh + 1, 18, hh - 1); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 9, ground - hh + 1, 18, 2); g.fillRect(x - 9, ground - hh + 1, 2, hh - 1); g.fillStyle = '#000'; g.fillRect(x - 10, ground - hh + 7, 20, 1); g.fillRect(x, ground - hh, 1, 7); });
      /* bornes de niveau */
      for (let i = 0; i < N; i++) { const x = X(i) - cam; if (x < -60 || x > w + 60) continue; const up = Math.round(lerp(0, 1, map(bx, X(i) - 60, X(i) - 30)) * 10); const hop = up && !RM ? Math.round(Math.abs(Math.sin(t * 3)) * 3) : 0; g.drawImage(spr(B[i][5]), x - 2, ground - 32 - hop, 32, 32);
        const fx = x + 40; g.fillStyle = '#000'; g.fillRect(fx, ground - 46, 2, 46); const m = $$m[i]; g.font = '8px PressStart'; const tw = Math.ceil(g.measureText(m).width) + 8, fy = ground - 46 + (10 - up) * 2; g.fillStyle = '#000'; g.fillRect(fx + 2, fy, tw + 2, 15); g.fillStyle = up ? '#FF8ACD' : '#fff'; g.fillRect(fx + 2, fy + 1, tw + 1, 13); g.fillStyle = '#000'; g.fillText(m, fx + 6, fy + 12); }
      /* saut */
      let jy = 0; for (const ox of obst) { const u = (bx - ox + 34) / 68; if (u > 0 && u < 1) jy = Math.sin(u * Math.PI) * (32 + ball * 0.6); }
      if (jy > 2 && !jumping) { jumping = true; play('jump', 200); } else if (jy <= 0) jumping = false;
      /* pièces */
      for (const c of coins) { const x = Math.round(c.x - cam); c.got = bx > c.x - 3 ? (c.got || (Math.abs(bx - old) > 0.02 && play('coin', 90), true)) : false; if (c.got || x < -8 || x > w + 8) continue; const k = RM ? 1 : Math.abs(Math.cos(t * 3 + c.x)); const cw = Math.max(2, Math.round(8 * k)); g.fillStyle = '#000'; g.fillRect(x - (cw >> 1) - 1, ground - 9 - c.h, cw + 2, 10); g.fillStyle = '#FFE959'; g.fillRect(x - (cw >> 1), ground - 8 - c.h, cw, 8); if (cw > 5) { g.fillStyle = '#000'; g.fillRect(x - 1, ground - 6 - c.h, 2, 4); } }
      /* boule */
      const X0 = Math.round(bx - cam), Y0 = Math.round(ground - ball - jy);
      if (Math.abs(bx - old) > 0.15 && jy < 1 && !RM) trail.push({ x: bx - ball, y: ground - 1, vx: -8 - Math.random() * 12, vy: -14 - Math.random() * 20, l: 0.6 });
      trail = trail.filter((q) => (q.l -= dt) > 0); for (const q of trail) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 70 * dt; g.fillStyle = '#fff'; g.fillRect(Math.round(q.x - cam), Math.round(q.y), 2, 2); }
      App.pixBall(g, X0, Y0, ball, (bx / ball) % (Math.PI * 2));
      const lvl = clamp(Math.round((bx + 30 - 150) / Z), 0, N - 1); if (lvl !== lastLvl) { if (lastLvl !== -1 && bx > 60) { play('flag', 300); App.buzz(18); } lastLvl = lvl; }
    },
  });
  const $$m = $$('.lvl[data-m]').map((e) => e.dataset.m);
  function disc(g, x, y, r) { for (let j = -r; j <= r; j++) { const k = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - k, y + j, k * 2 + 1, 1); } }
  function hills(col, sp, amp, ground, stepW, cam) { g.fillStyle = col; for (let x = 0; x < w; x += 2) { const wx = Math.floor((x + cam * sp) / stepW) * stepW; const v = Math.sin(wx * 0.021) * 0.5 + Math.sin(wx * 0.053 + 2) * 0.3 + Math.sin(wx * 0.13 + 1) * 0.2; const hh = Math.round((v * 0.5 + 0.62) * amp * (h / 170) / 3) * 3; g.fillRect(x, ground - hh, 2, hh); } }
  /* Boule de neige en pixels : le personnage fil rouge */
  App.pixBall = (g, x, y, r, rot = 0, mood = 'ok') => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d > r * r + r * 0.5) continue; g.fillStyle = d > (r - 1) * (r - 1) + r * 0.2 ? '#000' : i - j < -r * 0.75 ? '#c4dbe8' : '#fff'; g.fillRect(x + i, y + j, 1, 1); }
    const put = (px, py, a, b, col) => { const c = Math.cos(rot), s = Math.sin(rot); g.fillStyle = col; g.fillRect(Math.round(x + px * c - py * s - a / 2), Math.round(y + px * s + py * c - b / 2), a, b); };
    const e = Math.max(1, Math.round(r / 5)); put(-r * 0.36, -r * 0.15, e, e + 1, '#000'); put(r * 0.36, -r * 0.15, e, e + 1, '#000');
    if (r > 6) { put(-r * 0.62, r * 0.22, e + 1, e, '#FF8ACD'); put(r * 0.62, r * 0.22, e + 1, e, '#FF8ACD'); if (mood === 'ok') { put(0, r * 0.32, e + 1, 1, '#000'); put(-e, r * 0.24, 1, 1, '#000'); put(e, r * 0.24, 1, 1, '#000'); } else { put(0, r * 0.3, e + 1, 1, '#000'); put(-e, r * 0.42, 1, 1, '#000'); put(e, r * 0.42, 1, 1, '#000'); } }
  };
})();
