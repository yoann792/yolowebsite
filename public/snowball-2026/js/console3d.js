/* Console translucide originale + boule de neige finale (Three.js). Un seul moteur de rendu pour toutes les scènes 3D. */
(() => {
  const { clamp, lerp, map, smooth, outBack, RM, fr } = App;
  const URLS = ['./three.module.min.js', 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', 'https://unpkg.com/three@0.170.0/build/three.module.min.js'];
  const LOGO = 'M55.947 59.837c10.583-19.427-3.774-43.375-25.9-43.171-6.441.023-12.838 2.275-17.887 6.276a29.378 29.378 0 0 0-9.445 13.14C-5.173 58.437 15.431 80.468 38.24 74.027c7.491-2.096 14.023-7.337 17.708-14.19Zm-4.122-.463a25.099 25.099 0 0 1-3.72 4.64l-.002.001.003.003c-11.493 11.343-30.547 9.199-39.247-4.39a25.378 25.378 0 0 1-2.433-4.856c-.256-.723.677-1.26 1.173-.665a20.945 20.945 0 0 0 10.264 6.689c2.431.583 3.413-2.872 1.022-3.656C7.781 54.112 2.684 40.016 9.792 30.8a25.447 25.447 0 0 1 2.616-3.01l.001-.001-.003-.003c11.502-11.346 30.554-9.191 39.246 4.39a25.372 25.372 0 0 1 2.434 4.856c.256.723-.677 1.26-1.173.665a20.945 20.945 0 0 0-10.264-6.689c-1.071-.308-2.17.396-2.371 1.492-.174.96.41 1.896 1.348 2.164 10.343 2.815 15.648 15.405 10.2 24.71z';
  const C = { pink: '#FF8ACD', yellow: '#FFE959', blue: '#8AF1FF', green: '#76F7AE', purple: '#B37DFF', cream: '#FFFBF4', lcd: '#D6FAFF', ink: '#0B2A33' };

  const G3 = { ready: false, booted: false, bootT: 0, mode: '', failed: false };
  window.G3 = G3;
  let T, R, scene, cam, cv, W = 1, H = 1, portrait = true, high = true;
  let con, parts = {}, carts = [], ball, flakes, bgText, lcd, lcdCtx, lcdTex, raycaster, lights;
  const v3 = (x, y, z) => new T.Vector3(x, y, z);

  /* ----- Textures dessinées ----- */
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const flat = (c) => { const t = tex(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.anisotropy = 1; return t; };
  const envTexture = () => {
    const c = canvas(1024, 512, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h);
      s.addColorStop(0, '#ffffff'); s.addColorStop(0.45, '#e9e3ee'); s.addColorStop(0.55, '#b9aebf'); s.addColorStop(1, '#6f6177');
      g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.filter = 'blur(5px)';
      g.fillStyle = '#fff';
      g.fillRect(120, 50, 230, 120); g.fillRect(640, 30, 90, 220); g.fillRect(820, 90, 150, 60);
      g.fillStyle = '#2b1f33'; g.fillRect(420, 90, 120, 150); g.fillRect(0, 260, 1024, 14);
      g.fillStyle = '#8af1ff'; g.fillRect(560, 210, 60, 60);
      g.fillStyle = '#ffe959'; g.fillRect(360, 220, 50, 40);
    });
    const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace;
    const pm = new T.PMREMGenerator(R); const e = pm.fromEquirectangular(t).texture; pm.dispose(); return e;
  };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pcbCanvas = () => canvas(1024, 1536, (g, w, h) => {
    g.fillStyle = '#2fae82'; g.fillRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 90; i++) {
      let x = Math.round(rnd() * 32) * 32, y = Math.round(rnd() * 48) * 32;
      g.strokeStyle = i % 4 ? '#57cfa4' : '#CFFCE3'; g.lineWidth = 6 + rnd() * 5; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { const L = 32 * (1 + Math.floor(rnd() * 5)), d = Math.floor(rnd() * 8) * Math.PI / 4; x += Math.cos(d) * L; y += Math.sin(d) * L; g.lineTo(x, y); }
      g.stroke(); g.fillStyle = '#ffd86b'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.fillStyle = '#0c4a37'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill();
    }
    g.fillStyle = '#ffd86b'; for (let i = 0; i < 18; i++) g.fillRect(230 + i * 32, 30, 20, 60);
    g.fillStyle = '#fff'; g.font = '800 40px PolySans, Arial'; g.fillText('SNOWBALL', 80, 1440);
    g.font = '600 26px PolySans, Arial'; g.fillText('TRANSPARENCE RADICALE', 80, 1480); g.fillText('REV. 2026', 760, 1480);
  });
  const chipCanvas = (a, b) => canvas(256, 256, (g) => { g.fillStyle = '#17141a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#3a343f'; g.beginPath(); g.arc(34, 34, 12, 0, 7); g.fill(); g.fillStyle = '#e8e2ea'; g.font = '800 44px PolySans, Arial'; g.textAlign = 'center'; g.fillText(a, 128, 128); g.font = '600 28px PolySans, Arial'; g.fillText(b, 128, 172); });
  const battCanvas = () => canvas(512, 256, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 512, 256); g.fillStyle = C.pink; g.fillRect(0, 0, 150, 256); g.fillStyle = C.yellow; g.fillRect(150, 0, 26, 256); g.fillStyle = '#fff'; g.font = '800 54px PolySans, Arial'; g.fillText('CASH', 215, 100); g.fillText('CASH', 215, 228); g.font = '800 60px PolySans, Arial'; g.fillText('+', 52, 100); g.fillText('+', 52, 228); });
  const labelCanvas = (big, small, bg) => canvas(512, 640, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(28, 28, w - 56, h - 56);
    g.strokeStyle = '#000'; g.lineWidth = 12; g.strokeRect(28, 28, w - 56, h - 56);
    g.fillStyle = '#000'; g.fillRect(28, 28, w - 56, 96); g.fillStyle = '#fff'; g.font = '800 46px PolySans, Arial'; g.textAlign = 'center'; g.fillText('SNOWBALL', w / 2, 94);
    g.fillStyle = '#000'; g.font = '800 118px PolySansWide, Arial Black'; let s = 118; while (g.measureText(big).width > w - 110 && s > 40) { s -= 4; g.font = `800 ${s}px PolySansWide, Arial Black`; } g.fillText(big, w / 2, 330);
    g.font = '600 50px PolySans, Arial'; g.fillText(small, w / 2, 420);
    g.fillStyle = bg; for (let i = 0; i < 6; i++) g.fillRect(64 + i * 66, 500, 44, 44);
  });

  /* ----- Formes ----- */
  const pebble = (a, b, n = 4.2, taper = 0.05, steps = 120) => {
    const s = new T.Shape();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t);
      const y = b * Math.sign(q) * Math.pow(Math.abs(q), 2 / n), x = a * (1 - (y / b) * taper) * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
      i ? s.lineTo(x, y) : s.moveTo(x, y);
    }
    return s;
  };
  const rrect = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const extr = (shape, depth, bevel = 0.04, seg = 4) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 20 }); return g; };
  const flatUV = (g, w, h) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
  const plastic = (color, o = {}) => high
    ? new T.MeshPhysicalMaterial(Object.assign({ color: new T.Color(color).lerp(new T.Color('#ffffff'), 0.42), transmission: 1, thickness: 0.35, ior: 1.2, roughness: 0.07, attenuationColor: new T.Color(color), attenuationDistance: 1.5, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.05, specularIntensity: 0.9 }, o))
    : new T.MeshPhysicalMaterial(Object.assign({ color, transparent: true, opacity: 0.5, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2, depthWrite: false }, o));
  const gloss = (color, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 }, o));
  const mesh = (g, m, p) => { const x = new T.Mesh(g, m); if (p) x.position.set(...p); return x; };

  /* ----- Écran LCD ----- */
  let lcdSig = '';
  const lcdState = { kind: 'off', big: '', small: '', t: 0 };
  G3.lcd = lcdState;
  const pixBall = (g, x, y, r, rot = 0, eyes = true) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d <= r * r + r * 0.6) { g.fillStyle = d > (r - 1) * (r - 1) + r * 0.3 ? C.ink : (i - j > r * 0.75 ? '#9fdbe8' : '#fff'); g.fillRect(Math.round(x + i), Math.round(y + j), 1, 1); } }
    if (eyes) { const e = Math.max(1, Math.round(r / 5)); g.fillStyle = C.ink; g.fillRect(Math.round(x - r * 0.35), Math.round(y - r * 0.2), e, e + 1); g.fillRect(Math.round(x + r * 0.3), Math.round(y - r * 0.2), e, e + 1); }
  };
  const WM = new Path2D(document.querySelector('#wm path').getAttribute('d'));
  /* le logotype, centré en (x, y), sur w pixels de large */
  const wordmark = (g, x, y, w, col) => { const k = w / 457; g.save(); g.translate(x, y); g.scale(k, k); g.translate(-257.5, -114.5); g.fillStyle = g.strokeStyle = col; g.lineWidth = 2.4; g.fill(WM, 'evenodd'); g.stroke(WM); g.restore(); };
  const small = document.createElement('canvas'); small.width = 136; small.height = 104;
  const drawLcd = (t) => {
    const g = small.getContext('2d'), w = 136, h = 104; g.imageSmoothingEnabled = false;
    const S = lcdState;
    if (S.kind === 'off') { g.fillStyle = '#26343a'; g.fillRect(0, 0, w, h); }
    else {
      g.fillStyle = C.lcd; g.fillRect(0, 0, w, h);
      g.textAlign = 'center'; g.fillStyle = C.ink;
      if (S.kind === 'boot') {
        const k = clamp((t - G3.bootT) / 1.1), y = lerp(-20, 27, outBounce(k));
        pixBall(g, 68, Math.round(y), 15);
        g.fillStyle = C.ink; g.fillRect(20, 44, 96, 1);
        if (k >= 1) { g.font = '8px PressStart'; if (Math.floor(t * 2.4) % 2) g.fillText('2026', 69, 98); }
      } else if (S.kind === 'num') {
        g.font = '8px PressStart'; g.fillText(S.small, 69, 26); let s = 18; g.font = s + 'px PressStart'; while (g.measureText(S.big).width > 126) { s--; g.font = s + 'px PressStart'; } g.fillText(S.big, 69, 60);
        const n = 14, k = S.k || 0; for (let i = 0; i < n; i++) { g.fillStyle = i / n < k ? C.ink : '#b3e4ec'; g.fillRect(12 + i * 8, 78, 6, 10); }
      } else if (S.kind === 'sad') {
        pixBall(g, 68, 44 + Math.round(Math.sin(t * 2) * 2), 17); g.fillStyle = C.ink; g.font = '7px PressStart'; g.fillText('-350 000 E', 69, 84);
      }
    }
    const G = lcdCtx; G.imageSmoothingEnabled = false; G.drawImage(small, 0, 0, 816, 624);
    if (S.kind !== 'off') { G.fillStyle = 'rgba(11,42,51,.07)'; for (let x = 0; x < 816; x += 6) G.fillRect(x, 0, 1, 624); for (let y = 0; y < 624; y += 6) G.fillRect(0, y, 816, 1); }
    if (S.kind === 'boot' && t - G3.bootT >= 1.1) wordmark(G, 408, 402, 520, C.ink); /* en pleine définition, pas en pixels */
    if (S.clear) { G.globalAlpha = S.clear; G.fillStyle = C.lcd; G.fillRect(0, 0, 816, 624); G.globalAlpha = 1; }
    lcdTex.needsUpdate = true;
  };
  const outBounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };

  /* ----- Construction de la console ----- */
  const build = () => {
    con = new T.Group(); scene.add(con);
    const body = pebble(1.16, 1.72);
    const gBack = extr(body, 0.12, 0.17, 10), gFront = extr(body, 0.1, 0.17, 10);
    parts.back = new T.Group(); parts.back.add(mesh(gBack, plastic(C.pink), [0, 0, -0.36])); parts.back.children[0].material.side = T.FrontSide;
    parts.front = new T.Group(); parts.front.add(mesh(gFront, plastic(C.pink), [0, 0, 0.06]));
    /* carte mère */
    parts.pcb = new T.Group();
    const pg = flatUV(extr(pebble(1.0, 1.55), 0.035, 0.004, 1), 2.02, 3.12);
    parts.pcb.add(mesh(pg, new T.MeshStandardMaterial({ map: tex(pcbCanvas()), roughness: 0.55, metalness: 0.1 }), [0, 0, -0.1]));
    const chip = (x, y, w, h, a, b) => { const g = new T.Group(); const top = new T.MeshStandardMaterial({ map: tex(chipCanvas(a, b)), roughness: 0.5 }), side = new T.MeshStandardMaterial({ color: '#17141a', roughness: 0.5 }); g.add(mesh(new T.BoxGeometry(w, h, 0.09), [side, side, side, side, top, side])); const leg = new T.MeshStandardMaterial({ color: '#d9d4dd', metalness: 0.9, roughness: 0.3 }), lg = new T.BoxGeometry(0.03, 0.05, 0.03); const n = 6; const im = new T.InstancedMesh(lg, leg, n * 2), m = new T.Matrix4(); for (let i = 0; i < n; i++) { const xx = lerp(-w / 2 + 0.05, w / 2 - 0.05, i / (n - 1)); m.setPosition(xx, h / 2 + 0.02, -0.03); im.setMatrixAt(i, m); m.setPosition(xx, -h / 2 - 0.02, -0.03); im.setMatrixAt(n + i, m); } g.add(im); g.position.set(x, y, -0.01); parts.pcb.add(g); };
    chip(-0.55, -0.42, 0.46, 0.46, 'MÉDIA', '2020'); chip(0.62, -1.02, 0.4, 0.4, 'BUDDY', '89 €'); chip(0.0, 1.42, 0.5, 0.17, 'SNOW', '26');
    const capG = new T.CylinderGeometry(0.075, 0.075, 0.17, 20), capC = ['#2f6bff', C.yellow, C.purple, '#2f6bff', C.green];
    [[0.36, -0.36], [0.56, -0.36], [0.76, -0.36], [-0.9, -0.95], [-0.72, -1.1]].forEach((p, i) => { const c = mesh(capG, gloss(capC[i]), [p[0], p[1], 0.03]); c.rotation.x = Math.PI / 2; parts.pcb.add(c); });
    const wire = (pts, col) => parts.pcb.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => v3(...p))), 30, 0.021, 8), gloss(col)));
    wire([[-0.75, -0.7, 0], [-0.95, -0.6, 0.06], [-0.93, -0.1, 0.05], [-0.8, 0.0, 0.02]], '#ff3b3b'); wire([[-0.68, -0.72, 0], [-0.88, -0.5, 0.1], [-0.99, 0.2, 0.05], [-0.9, 0.5, 0.0]], '#15121a'); wire([[0.3, -1.3, 0], [0.1, -1.45, 0.08], [-0.2, -1.4, 0.06], [-0.35, -1.3, 0]], C.yellow);
    /* haut-parleur */
    parts.spk = new T.Group();
    const sp = mesh(new T.CylinderGeometry(0.3, 0.26, 0.12, 40), new T.MeshStandardMaterial({ color: '#d9d4dd', metalness: 0.85, roughness: 0.28 })); sp.rotation.x = Math.PI / 2; parts.spk.add(sp);
    const cone = mesh(new T.CylinderGeometry(0.24, 0.1, 0.06, 40), new T.MeshStandardMaterial({ color: '#242029', roughness: 0.8 }), [0, 0, 0.05]); cone.rotation.x = Math.PI / 2; parts.spk.add(cone);
    parts.spk.add(mesh(new T.TorusGeometry(0.17, 0.025, 10, 40), new T.MeshStandardMaterial({ color: '#c96f2e', metalness: 0.9, roughness: 0.3 }), [0, 0, 0.09])); parts.spk.position.set(0, -1.18, 0);
    /* piles */
    parts.batt = new T.Group(); const bt = tex(battCanvas()); bt.wrapS = T.RepeatWrapping;
    [-0.17, 0.17].forEach((y, i) => { const b = new T.Group(); b.add(mesh(new T.CylinderGeometry(0.145, 0.145, 1.35, 36), [new T.MeshPhysicalMaterial({ map: bt, roughness: 0.3, clearcoat: 1 }), gloss('#c9c3ce', { metalness: 0.9 }), gloss('#c9c3ce', { metalness: 0.9 })])); b.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.06, 20), gloss('#f0d27a', { metalness: 1, roughness: 0.25 }), [0, 0.7, 0])); b.rotation.z = (i ? 1 : -1) * Math.PI / 2; b.position.set(0, y + 0.35, -0.28); parts.batt.add(b); });
    /* écran */
    parts.screen = new T.Group();
    parts.screen.add(mesh(extr(rrect(1.86, 1.5, 0.2), 0.05, 0.03, 4), gloss('#0d0b10', { roughness: 0.16 }), [0, 0, 0]));
    lcd = canvas(816, 624, () => {}); lcdCtx = lcd.getContext('2d'); lcdTex = tex(lcd); lcdTex.anisotropy = 8; lcdTex.generateMipmaps = false; lcdTex.minFilter = T.LinearFilter;
    parts.lcd = mesh(new T.PlaneGeometry(1.56, 1.193), new T.MeshBasicMaterial({ map: lcdTex, toneMapped: false }), [0, 0.03, 0.084]); parts.screen.add(parts.lcd);
    const led = mesh(new T.SphereGeometry(0.028, 16, 12), new T.MeshBasicMaterial({ color: '#5a2a44' }), [-0.84, 0.03, 0.084]); parts.led = led; parts.screen.add(led);
    const wt = tex(canvas(512, 194, (g) => { g.clearRect(0, 0, 512, 194); wordmark(g, 256, 97, 500, '#fff'); })); wt.anisotropy = 8;
    parts.screen.add(mesh(new T.PlaneGeometry(0.37, 0.14), new T.MeshBasicMaterial({ map: wt, transparent: true, toneMapped: false }), [0, -0.66, 0.084]));
    parts.screen.position.set(0, 0.66, 0.33);
    /* boutons */
    parts.btn = new T.Group();
    const big = new T.Group(); const bg = new T.LatheGeometry([[0.37, 0], [0.36, 0.11], [0.33, 0.145], [0.27, 0.16], [0, 0.16]].map((p) => new T.Vector2(...p)), 48); const bm = mesh(bg, gloss('#000000', { roughness: 0.22 })); bm.rotation.x = Math.PI / 2; big.add(bm);
    const lg = canvas(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.save(); g.translate(35, -12); g.scale(3.1, 3.1); g.fillStyle = C.pink; g.fill(new Path2D(LOGO)); g.restore(); });
    big.add(mesh(new T.CircleGeometry(0.26, 40), new T.MeshBasicMaterial({ map: tex(lg), transparent: true, toneMapped: false }), [0, 0, 0.165]));
    big.position.set(0, -0.58, 0); parts.big = big; parts.btn.add(big);
    const pill = (x, col, r) => { const p = mesh(extr(rrect(0.4, 0.17, 0.084), 0.07, 0.03, 4), gloss(col)); p.position.set(x, -0.58, 0); p.rotation.z = r; parts.btn.add(p); }; pill(-0.72, C.yellow, 0.35); pill(0.72, C.blue, -0.35);
    parts.btn.position.z = 0.33;
    /* grille en flocon */
    const holes = []; for (let k = 0; k < 6; k++) for (let i = 1; i <= 3; i++) { const a = k * Math.PI / 3 + Math.PI / 6; holes.push([Math.cos(a) * i * 0.075, Math.sin(a) * i * 0.075]); if (i === 2) [0.45, -0.45].forEach((d) => holes.push([Math.cos(a + d) * 0.17, Math.sin(a + d) * 0.17])); } holes.push([0, 0]);
    const im = new T.InstancedMesh(new T.CircleGeometry(0.021, 14), new T.MeshBasicMaterial({ color: '#4a0f31' }), holes.length), m = new T.Matrix4(); holes.forEach((p, i) => { m.setPosition(p[0], p[1] - 1.18, 0.335); im.setMatrixAt(i, m); }); parts.front.add(im);
    /* vis */
    const sc = new T.CylinderGeometry(0.05, 0.05, 0.4, 16), sm = new T.MeshStandardMaterial({ color: '#cfc9d4', metalness: 1, roughness: 0.25 }); [[-0.86, 1.36], [0.86, 1.36], [-0.93, -1.36], [0.93, -1.36]].forEach((p) => { const s = mesh(sc, sm, [p[0], p[1], -0.05]); s.rotation.x = Math.PI / 2; parts.back.add(s); });
    for (const k of ['back', 'batt', 'pcb', 'spk', 'front', 'screen', 'btn']) con.add(parts[k]);
    for (const k in parts) if (parts[k].isObject3D) parts[k].userData.z = parts[k].position.z;
    /* cartouches */
    [['70 000', 'membres', C.blue], ['750 000 €', 'de revenus', C.green], ['8 000 000', 'de vues', C.yellow]].forEach(([b, s, col], i) => {
      const g = new T.Group(); g.add(mesh(extr(rrect(0.66, 0.92, 0.07), 0.1, 0.03, 3), plastic(col, high ? { attenuationDistance: 0.4 } : { opacity: 0.6 }), [0, 0, -0.05]));
      g.add(mesh(new T.PlaneGeometry(0.54, 0.675), new T.MeshStandardMaterial({ map: tex(labelCanvas(b, s, col)), roughness: 0.45 }), [0, 0.05, 0.087]));
      const p = mesh(new T.BoxGeometry(0.5, 0.2, 0.03), new T.MeshStandardMaterial({ color: '#12805c' }), [0, -0.36, 0]); g.add(p);
      g.position.set((i - 1) * 0.74, 4, -0.18); g.visible = false; con.add(g); carts.push(g);
    });
  };
  const buildBall = () => {
    ball = new T.Group(); scene.add(ball);
    const g = new T.IcosahedronGeometry(1.35, high ? 40 : 24), p = g.attributes.position, v = new T.Vector3();
    const n = (x, y, z) => Math.sin(x * 3.1 + y * 1.7) * Math.cos(y * 2.9 - z * 2.1) * 0.5 + Math.sin(z * 6.3 + x * 5.1) * Math.cos(y * 7.2) * 0.25 + Math.sin(x * 17 + y * 13 + z * 11) * 0.09;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const d = 1.35 + n(v.x * 1.6, v.y * 1.6, v.z * 1.6) * 0.055; p.setXYZ(i, v.x * d, v.y * d, v.z * d); }
    g.computeVertexNormals();
    ball.userData.roll = mesh(g, new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.82, sheen: 1, sheenColor: new T.Color('#ffd6ee'), sheenRoughness: 0.5, envMapIntensity: 0.75 })); ball.add(ball.userData.roll);
    const eye = new T.SphereGeometry(0.115, 24, 18), blk = gloss('#0b0b0b', { roughness: 0.1 }); const face = new T.Group(); ball.userData.face = face; ball.add(face);
    [-0.36, 0.36].forEach((x) => { const e = mesh(eye, blk, [x, 0.14, 1.3]); e.scale.y = 1.35; face.add(e); face.add(mesh(new T.SphereGeometry(0.034, 12, 10), new T.MeshBasicMaterial({ color: '#fff' }), [x + 0.035, 0.215, 1.405])); const c = mesh(new T.CircleGeometry(0.13, 24), new T.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0.75 }), [x * 1.85, -0.12, 1.24]); c.rotation.y = x * 1.6; face.add(c); });
    const smile = mesh(new T.TorusGeometry(0.13, 0.025, 10, 24, Math.PI), blk, [0, -0.02, 1.38]); smile.rotation.z = Math.PI; face.add(smile);
    ball.visible = false;
    const N = high ? 260 : 130; flakes = new T.InstancedMesh(new T.CircleGeometry(0.035, 8), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.95 }), N); flakes.userData.d = [...Array(N)].map(() => ({ x: (rnd() - 0.5) * 11, y: (rnd() - 0.5) * 9, z: (rnd() - 0.5) * 6 - 0.6, s: 0.5 + rnd() * 1.4, w: rnd() * 6 })); flakes.visible = false; flakes.frustumCulled = false; scene.add(flakes);
  };
  const bgMat = {};
  const BG = { hero: ['hero', [Array(7).fill('2026'), ['2026']], '#FFC6E7', '#000'], carts: ['carts', [['70K', '750K', '8M'], ['2026']], '#D9BEFF', '#E9D9FF'], explode: ['exp', [Array(9).fill('TRANSPARENCE'), Array(3).fill('TRANSPARENCE')], C.cream, '#F3E9DC'], ball: ['ball', [Array(7).fill('2027'), ['2027']], C.pink, '#FFA6DA'] };
  const setBg = (key, lines, bg, ink, wide = true) => {
    const k = key + (portrait ? 'p' : 'l');
    if (!bgMat[k]) { const L = lines[portrait ? 0 : 1], w = portrait ? 1280 : 2048, h = portrait ? 2560 : 900; bgMat[k] = { t: flat(canvas(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const lh = h / L.length; L.forEach((s, i) => { let z = Math.min(lh * 1.32, 1200); /* corps de départ, réduit jusqu'à tenir en largeur */ const f = () => (g.font = `800 ${z}px ${wide ? 'PolySansWide' : 'PolySans'}, Arial Black`); f(); while (g.measureText(s).width > w * 0.97) { z *= 0.97; f(); } g.fillText(s, w / 2, lh * (i + 0.5) + z * 0.35); }); })), r: w / h }; }
    bgText.material.map = bgMat[k].t; bgText.material.needsUpdate = true; bgText.userData.r = bgMat[k].r; scene.background = new T.Color(bg);
  };

  /* ----- Boucle ----- */
  const place = (o, x, y, z, rx, ry, rz) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); };
  const explode = (e) => {
    const L = { back: -2.0, batt: -1.35, pcb: -0.62, spk: -0.05, front: 0.72, screen: 1.55, btn: 2.15 };
    for (const k in L) parts[k].position.z = parts[k].userData.z + L[k] * e;
  };
  const viewH = (d) => 2 * d * Math.tan((cam.fov * Math.PI) / 360);
  const render = (host, mode, p, t, dt) => {
    if (!G3.ready) return;
    if (cv.parentNode !== host) { host.prepend(cv); resize(); }
    if (mode !== G3.mode) { G3.mode = mode; con.visible = mode !== 'ball'; ball.visible = flakes.visible = mode === 'ball'; carts.forEach((c) => (c.visible = mode === 'carts')); explode(0);
      setBg(...BG[mode]); }
    const idle = RM ? 0 : 1, mx = G3.mx || 0, my = G3.my || 0;
    const d0 = portrait ? 11.4 : 8.6; let d = d0; let cx = 0, cy = 0;
    con.scale.setScalar(1);
    if (mode === 'hero') {
      const spin = smooth(map(p, 0.02, 0.56)), dive = smooth(map(p, 0.64, 0.97));
      const ry = lerp(-0.38, -0.38 + Math.PI * 2, spin) + 0.38 * smooth(map(p, 0.5, 0.68)) + Math.sin(t * 0.7) * 0.07 * idle * (1 - dive) + mx * 0.25 * (1 - dive);
      place(con, 0, portrait ? 0.12 : 0.05, 0, (0.1 + Math.sin(t * 0.9) * 0.04 * idle + my * 0.15) * (1 - dive), ry, (0.09 + Math.sin(t * 0.5) * 0.02) * (1 - map(p, 0.48, 0.66)));
      con.position.y += Math.sin(t * 1.2) * 0.05 * idle * (1 - dive) + (portrait ? 0.62 : 0) * (1 - smooth(map(p, 0.04, 0.22)));
      const press = G3.booted ? Math.max(0, 1 - (t - G3.bootT) * 5) : 0; parts.big.position.z = -0.07 * press;
      const asp = W / H, near = Math.min(1.15 / 0.63, 1.5 / (0.63 * asp)) * 0.82;
      d = lerp(d0, near + 0.42, dive); cy = lerp(0, con.position.y + 0.69, dive); cx = 0;
      lcdState.kind = G3.booted ? 'boot' : 'off'; lcdState.clear = map(p, 0.86, 0.95);
      if (!G3.booted && p > 0.16) G3.boot(false);
      parts.led.material.color.set(G3.booted ? '#ff3b8d' : '#5a2a44');
    } else if (mode === 'carts') {
      place(con, 0, portrait ? 0.55 : -0.35, 0, 0.3 + my * 0.1, -0.35 + Math.sin(t * 0.6) * 0.08 * idle + p * 0.7 + mx * 0.2, 0.03); if (portrait) con.scale.setScalar(0.86); else con.position.x = -1.7;
      carts.forEach((c, i) => { const a = 0.1 + i * 0.28, k = map(p, a, a + 0.13), e = k < 1 ? smooth(k) : 1; c.position.y = lerp(4.4, 1.78, e) - (k >= 1 ? Math.sin(clamp((p - a - 0.13) * 18) * Math.PI) * 0.05 : 0); c.rotation.z = (1 - e) * 0.5 * (i - 1 || 0.6); c.rotation.y = (1 - e) * 2.2; });
      parts.led.material.color.set('#ff3b8d');
    } else if (mode === 'explode') {
      const e = smooth(map(p, 0.05, 0.4)) * (1 - smooth(map(p, 0.86, 1))); explode(e);
      const tilt = smooth(map(p, 0, 0.35)) * (1 - smooth(map(p, 0.86, 1)));
      place(con, 0, portrait ? 0 : 0, 0, lerp(0.05, -1.12, tilt), 0, lerp(0.02, 0.42, tilt) + Math.sin(t * 0.4) * 0.04 * idle + mx * 0.12); con.scale.setScalar(portrait ? 0.92 : 0.8); d = portrait ? 12.6 : 9.6; lcdState.kind = 'sad'; lcdState.clear = 0; parts.led.material.color.set('#ff3b8d');
    } else if (mode === 'ball') {
      const k = smooth(map(p, 0, 0.6)); const s = lerp(0.25, portrait ? 0.92 : 1.18, k) * (1 + Math.sin(t * 2) * 0.012 * idle); place(ball, lerp(portrait ? -2.2 : -5, portrait ? 0 : -1.5, k), lerp(1.6, portrait ? 1.35 : 0.1, k) + Math.abs(Math.sin(k * 9)) * (1 - k) * 0.7, 0, 0, 0, 0); ball.scale.setScalar(s); ball.userData.roll.rotation.z = -k * 9; ball.userData.face.rotation.set(-my * 0.2, mx * 0.4 + Math.sin(t * 0.6) * 0.14 * idle, lerp(-6.28 * 1.5, 0, k));
      const m = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), po = new T.Vector3(); flakes.userData.d.forEach((f, i) => { if (!RM) { f.y -= dt * f.s * 0.6; if (f.y < -4.6) f.y = 4.6; } po.set(f.x + Math.sin(t * 0.8 + f.w) * 0.25, f.y, f.z); sc.setScalar(f.s); m.compose(po, q, sc); flakes.setMatrixAt(i, m); }); flakes.instanceMatrix.needsUpdate = true;
    }
    cam.position.set(cx, cy, d); cam.lookAt(cx, cy, 0); cam.updateMatrixWorld();
    const bz = -3.4, vh = viewH(d - bz), vw = vh * (W / H), r = bgText.userData.r; let w = vw * 0.98, h = w / r; if (portrait) { w = vw; h = w / r; if (h < vh) { h = vh; w = h * r; } w = Math.min(w, vw * 1.12); } bgText.scale.set(w, h, 1); bgText.position.set(cx, cy, bz); bgText.visible = !(mode === 'hero' && p > 0.93);
    if (mode !== 'ball') { const sig = lcdState.kind + lcdState.big + (lcdState.clear || 0).toFixed(2) + (lcdState.k || 0).toFixed(2) + (lcdState.kind === 'off' ? '' : Math.floor(t * 15)); if (sig !== lcdSig) { lcdSig = sig; drawLcd(t); } }
    R.render(scene, cam);
  };
  G3.render = render;
  G3.project = (key, ox, oy, oz) => { const v = v3(ox, oy, oz); parts[key].localToWorld(v); v.project(cam); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  G3.boot = (user) => { if (G3.booted && !user) return; G3.booted = true; G3.bootT = performance.now() / 1000; if (!user) App.play('boot'); };
  G3.hit = (x, y) => { if (!G3.ready || G3.mode !== 'hero') return false; const r = cv.getBoundingClientRect(); raycaster.setFromCamera(new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), cam); return raycaster.intersectObject(con, true).length > 0; };
  let scale = 1;
  const resize = (force) => {
    const r = (cv.parentNode || document.body).getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (!force && w === W && h === H) return;
    W = w; H = h; portrait = W / H < 1;
    /* au plus 2,6 millions de pixels : au-delà, l'œil ne voit plus la différence mais la carte graphique, si */
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (W * H))) * scale);
    R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); G3.mode = '';
  };
  G3.resize = () => G3.ready && resize();

  /* Qualité : la réfraction coûte cher, on bascule en version légère si l'appareil peine */
  const swap = () => { high = false; [con, ball, flakes].forEach((o) => { scene.remove(o); o.traverse((x) => { x.geometry && x.geometry.dispose(); }); }); parts = {}; carts = []; lcdSig = ''; build(); buildBall(); scale = 1; resize(true); G3.low = true; };
  /* Mesure la cadence réelle. Si elle baisse, on réduit d'abord la finesse, et la matière en dernier recours.
     Si réduire n'apporte rien, c'est le navigateur qui limite (mode économie d'énergie) : on rend la finesse et on n'y touche plus. */
  const win = []; let lastT = 0, sum = 0, before = 0, done = false;
  G3.watch = () => {
    const n = performance.now(), d = n - lastT; lastT = n;
    if (!G3.ready || done || document.hidden || d < 2) return;
    if (d > 900) { win.length = 0; sum = 0; return; } /* onglet en pause, pas une lenteur */
    win.push(d); sum += d; if (sum < 900 || win.length < 8) return;
    const m = win.sort((a, b) => a - b)[win.length >> 1]; win.length = 0; sum = 0; /* médiane : un accroc isolé ne compte pas */
    if (before) { const gain = m < before * 0.92; before = 0; if (!gain) { if (m > 45 && high) { swap(); return; } scale = Math.min(1, scale / 0.78); done = true; resize(true); return; } }
    if (m < 20) return;
    if (scale > 0.5) { before = m; scale *= 0.78; resize(true); } else if (high) swap(); else done = true;
  };
  /* Prépare les autres scènes 3D pendant les temps morts, pour ne pas bloquer quand on y arrive */
  const warm = () => {
    const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 120); const todo = ['carts', 'explode', 'ball'];
    const rt = new T.WebGLRenderTarget(64, 64);
    const next = () => { const m = todo.shift(); if (!m) { rt.dispose(); return; }
      const keep = [con.visible, ball.visible, flakes.visible, bgText.material.map, bgText.userData.r, scene.background];
      con.visible = m !== 'ball'; ball.visible = flakes.visible = m === 'ball'; carts.forEach((c) => (c.visible = m === 'carts')); setBg(...BG[m]); R.initTexture(bgText.material.map); R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null);
      [con.visible, ball.visible, flakes.visible] = keep; bgText.material.map = keep[3]; bgText.userData.r = keep[4]; scene.background = keep[5]; carts.forEach((c) => (c.visible = false)); G3.mode = ''; idle(next); };
    idle(next);
  };

  G3.load = async (host) => {
    for (const u of URLS) { try { T = await import(u); break; } catch (e) { T = null; } }
    if (!T) { G3.failed = true; return; }
    try {
      await Promise.all(['800 40px PolySans', '800 40px PolySansWide', '8px PressStart', '600 20px PolySans'].map((f) => document.fonts.load(f, 'SNOWBALL 2026 €').catch(() => null)));
      R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); cv = R.domElement; cv.className = 'gl'; cv.setAttribute('aria-hidden', 'true');
      R.toneMapping = T.NoToneMapping; if ('transmissionResolutionScale' in R) R.transmissionResolutionScale = 0.6;
      high = !(/[?&]low/.test(location.search)) && !((navigator.hardwareConcurrency || 8) <= 3); if (G3.force) high = G3.force === 'high';
      scene = new T.Scene(); cam = new T.PerspectiveCamera(35, 1, 0.05, 60); raycaster = new T.Raycaster();
      scene.environment = envTexture(); const key = new T.DirectionalLight('#fff', 1.6); key.position.set(3, 5, 6); const rim = new T.DirectionalLight('#8AF1FF', 1.0); rim.position.set(-5, 2, 3); scene.add(key, rim);
      bgText = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ toneMapped: false })); scene.add(bgText);
      build(); buildBall(); host.prepend(cv); G3.ready = true; W = H = 0; resize(true); document.documentElement.classList.add('gl-ok'); setTimeout(warm, 900);
    } catch (e) { console.warn('3D indisponible', e); G3.failed = true; }
  };
  G3.C = C;
})();
