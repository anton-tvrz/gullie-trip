// Turns a city file into scenery, collisions, traffic, sea and sky.
import * as THREE from 'three';
import { Mesher, shade, rng, shape } from './mesher.js';
import { Ride } from './rides.js';
export { shape as shapeOf };

/* ---------- Textures, all drawn in code ---------- */
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const R = rng(3);
const noise = (g, w, h, n, a, b, size) => { for (let i = 0; i < n; i++) { const v = a + R() * (b - a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(R() * w, R() * h, size * (.5 + R()), size * (.4 + R() * .7), R() * 3, 0, 7); g.fill(); } };
const TEX = {
  facade: () => canvas(128, 128, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e4ded2'; g.fillRect(0, 122, 128, 6);
    g.fillStyle = '#d8d1c3'; g.fillRect(36, 20, 60, 86); g.fillStyle = '#fff'; g.fillRect(32, 16, 60, 86); g.fillRect(28, 100, 72, 7); g.fillRect(28, 10, 72, 7);
    const s = g.createLinearGradient(0, 20, 0, 98); s.addColorStop(0, '#4d7a90'); s.addColorStop(.5, '#8db6c4'); s.addColorStop(.51, '#3c5f72'); s.addColorStop(1, '#5b8396');
    g.fillStyle = s; g.fillRect(37, 21, 50, 76); g.fillStyle = '#fff'; g.fillRect(60, 21, 4, 76); g.fillRect(37, 56, 50, 5); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(40, 54); g.lineTo(56, 24); g.lineTo(60, 24); g.lineTo(48, 54); g.fill();
    g.fillStyle = 'rgba(247,226,190,.7)'; g.fillRect(37, 21, 8, 34); g.fillRect(79, 21, 8, 34);
  }),
  pav: () => canvas(128, 256, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#d9cfba'; g.fillRect(0, 246, 128, 10); g.fillRect(0, 26, 128, 4); g.fillRect(0, 0, 6, 256); g.fillRect(122, 0, 6, 256);
    const arch = (x, w, y, b) => { g.beginPath(); g.moveTo(x, b); g.lineTo(x, y + 40); g.bezierCurveTo(x, y + 18, x + w * .42, y + 16, x + w / 2, y); g.bezierCurveTo(x + w * .58, y + 16, x + w, y + 18, x + w, y + 40); g.lineTo(x + w, b); g.closePath(); };
    arch(20, 88, 40, 240); g.fillStyle = '#cbbfa5'; g.fill(); arch(28, 72, 54, 240); const s = g.createLinearGradient(0, 50, 0, 240); s.addColorStop(0, '#4c6f7d'); s.addColorStop(1, '#8a7a62'); g.fillStyle = s; g.fill();
    g.strokeStyle = '#f4ecd9'; g.lineWidth = 4; g.save(); g.clip(); for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(28 + i * 14, 50); g.lineTo(28 + i * 14 + 50, 130); g.moveTo(28 + i * 14 + 50, 50); g.lineTo(28 + i * 14, 130); g.stroke(); } g.fillStyle = '#f4ecd9'; g.fillRect(20, 128, 90, 6); g.fillRect(61, 128, 5, 120); g.restore();
  }),
  shop: () => canvas(1024, 512, g => {
    const S = [['CHIPS', '#2f6fa3', '#fff'], ['ROCK SHOP', '#e8557f', '#fff'], ['TEA ROOM', '#6a9f8d', '#fff4d8'], ['TATTOOS', '#23262d', '#f2b84b'], ['VINTAGE', '#d58a2e', '#fff4d8'], ['VINYL', '#6b4a9c', '#ffd8e6'], ['BUCKETS', '#e05643', '#fff'], ['WIGS', '#2b9a90', '#fff']];
    S.forEach(([n, c, t], i) => {
      const x = (i % 4) * 256, y = i < 4 ? 256 : 0; g.fillStyle = c; g.fillRect(x, y, 256, 256); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 222, 256, 34);
      g.fillStyle = t; g.font = '700 44px "Barlow Semi Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + 128, y + 32);
      for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? '#fffaf0' : c; g.fillRect(x + 8 + k * 24, y + 58, 24, 30); g.beginPath(); g.arc(x + 20 + k * 24, y + 88, 12, 0, 3.15); g.fill(); }
      const w = g.createLinearGradient(0, y + 104, 0, y + 214); w.addColorStop(0, '#f7dfa4'); w.addColorStop(1, '#c78f5a'); g.fillStyle = w; g.fillRect(x + 14, y + 108, 150, 106); g.fillStyle = 'rgba(60,40,30,.55)'; for (let k = 0; k < 7; k++) g.fillRect(x + 22 + k * 20, y + 214 - 20 - (k * 37 % 40), 13, 20 + (k * 37 % 40));
      g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x + 20, y + 210); g.lineTo(x + 70, y + 110); g.lineTo(x + 100, y + 110); g.lineTo(x + 50, y + 210); g.fill();
      g.fillStyle = '#fffaf0'; g.fillRect(x + 178, y + 104, 60, 152); g.fillStyle = c; g.fillRect(x + 184, y + 110, 48, 146); g.fillStyle = '#9cc4cc'; g.fillRect(x + 192, y + 118, 32, 76);
    });
  }),
  arch: () => canvas(512, 160, g => {
    g.fillStyle = '#e8d6b8'; g.fillRect(0, 0, 512, 160); g.strokeStyle = 'rgba(120,85,55,.22)'; g.lineWidth = 1.5; for (let y = 0; y < 160; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = (y / 11 % 2) * 14; x < 512; x += 28) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 11); g.stroke(); } }
    ['#3aa79b', '#e2574c', '#3f8fc0', '#efb23c'].forEach((c, i) => { const x = 64 + i * 128, p = (r, b) => { g.beginPath(); g.moveTo(x - r, 160); g.lineTo(x - r, b); g.arc(x, b, r, Math.PI, 0); g.lineTo(x + r, 160); g.closePath(); }; p(50, 72); g.fillStyle = '#fbf6ea'; g.fill(); p(42, 72); g.fillStyle = c; g.fill(); p(42, 72); g.save(); g.clip(); g.fillStyle = '#ffe9b8'; g.fillRect(x - 42, 28, 84, 38); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 2, 66, 4, 94); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 34, 78, 26, 70); g.fillRect(x + 8, 78, 26, 70); g.restore(); });
  }),
  ground: () => canvas(256, 256, g => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 226 + R() * 28; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 64 + 1, 62, 62); if (y % 2 && x === 3) g.fillRect(1, y * 64 + 1, 30, 62); } g.fillStyle = 'rgba(120,110,95,.05)'; for (let i = 0; i < 300; i++) g.fillRect(R() * 256, R() * 256, 3, 3); }),
  grain: () => canvas(256, 256, (g, w, h) => { g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, w, h); noise(g, w, h, 1500, 188, 255, 5); }),
  planks: () => canvas(256, 256, (g, w, h) => { for (let y = 0; y < 16; y++) { const v = 150 + R() * 46; g.fillStyle = `rgb(${v + 40},${v + 4},${v * .68})`; g.fillRect(0, y * 16, w, 16); g.fillStyle = 'rgba(70,45,25,.5)'; g.fillRect(0, y * 16, w, 1.6); const x = R() * w; g.fillRect(x, y * 16, 1.6, 16); for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(90,60,30,${.05 + R() * .1})`; g.fillRect(R() * w, y * 16 + 2 + R() * 12, 30 + R() * 80, 1); } } }),
  glass: () => canvas(64, 64, g => { const s = g.createLinearGradient(0, 0, 64, 64); s.addColorStop(0, '#fff'); s.addColorStop(.5, '#b8ccd2'); s.addColorStop(1, '#e8f2f4'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f8fbfb'; g.fillRect(0, 0, 4, 64); g.fillRect(0, 0, 64, 4); }),
  clock: () => canvas(128, 128, g => { g.fillStyle = '#2b3b40'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.strokeStyle = '#2b3b40'; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); g.stroke(); } g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 64); g.lineTo(42, 44); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(80, 24); g.stroke(); })
};

export function makeMaterials() {
  const L = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), m = {};
  m.flat = L({}); m.flat2 = L({ side: THREE.DoubleSide }); m.glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
  for (const k in TEX) m[k] = L({ map: TEX[k]() });
  m.glass.side = THREE.DoubleSide; m.room = L({ side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .42 }); m.room.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); };
  // Every sign shares this one picture. ctx.board writes on it.
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.sign = L({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .34 }); // signs stay readable in the shade
  m.sign.userData = { g: c.getContext('2d'), rows: [], y: 0 };
  return m;
}

/* ---------- Houses ---------- */
const POT = '#d98a5e';
function house(m, r, city, x, z, w, d, ry, style) {
  const C = city.colours[style], col = C[Math.floor(r() * C.length)], trim = r() > .3 ? '#fffaf0' : shade(col, .85);
  const floors = { front: 4 + Math.floor(r() * 2), hove: 3 + Math.floor(r() * 2), kemp: 2 + Math.floor(r() * 2), lanes: 2 + Math.floor(r() * 1.7), laine: 2 + Math.floor(r() * 1.6), modern: 5 + Math.floor(r() * 3), flats: 5 + Math.floor(r() * 3) }[style];
  const shops = style === 'lanes' || style === 'laine' || (style === 'kemp' && r() > .72) || (style === 'hove' && r() > .84);
  const f = 3.1, h = floors * f + (style === 'front' ? .6 : 0);
  m.at(x, 6, z, ry, () => {
    m.walls('facade', 0, 0, 0, w, h, d, col, w / Math.max(1, Math.round(w / 2.7)), f);
    if (shops) { const i = Math.floor(r() * 8), u = (i % 4) / 4, v = i < 4 ? 0 : .5; m.quad('shop', [-w / 2, 0, d / 2 + .05], [w / 2, 0, d / 2 + .05], [w / 2, 3.2, d / 2 + .05], [-w / 2, 3.2, d / 2 + .05], '#ffffff', [u, v, u + .25, v, u + .25, v + .5, u, v + .5]); }
    else if ((style === 'front' && r() > .25) || (style === 'hove' && r() > .5) || (style === 'kemp' && r() > .6)) { m.bow('facade', w * .16, 0, d / 2, w * .56, h - f * .9, 1, col, f); }
    if (!shops && style !== 'flats') { m.box(-w * .33, 0, d / 2 + .05, 1.1, 2.3, .12, ['#2f6f68', '#27465c', '#c8324f', '#efb23c', '#38444a', '#7f6fb5'][Math.floor(r() * 6)]); if (style === 'front') m.box(0, f, d / 2 + .5, w * .96, .14, 1, trim); }
    if (style === 'flats') { for (let k = 1; k < floors; k++) { m.box(-w * .22, k * f, d / 2 + .6, w * .4, .16, 1.2, trim, { under: true }); m.box(-w * .22, k * f + .16, d / 2 + 1.16, w * .4, .8, .08, '#cfe0e0'); } m.box(w * .3, 0, d / 2 + .3, 2.6, h + 1.4, .7, trim); m.box(0, h, 0, w, .7, d, trim, { top: '#99968d' }); m.box(w * .2, h + .7, -d * .1, 4, 2, 4, col); }
    else if (style === 'modern') m.box(0, h, 0, w, .5, d, col, { top: '#8f8f8a' });
    else if (style === 'front' || r() > .55) { m.box(0, h, 0, w + .15, .7, d + .3, trim, { top: '#99968d' }); }
    else m.gable(0, h, 0, w, 2.3, d + .4, ['#7d6a62', '#8b5a49', '#6b7177'][Math.floor(r() * 3)], shade(col, .95));
    if (style !== 'modern' && style !== 'flats') { const cx = w / 2 - .5, cz = (r() - .5) * d * .4, ch = 2.6 + r(); m.box(cx, h, cz, .9, ch, 2, r() > .5 ? '#b5654a' : shade(col, .9)); for (const k of [-.55, .05, .65]) m.cyl(cx, h + ch, cz + k, .17, .65, POT, 5, .13); }
    m.solid(0, 0, 0, w, h + .5, d);
  });
}
function row(m, r, city, x0, z0, x1, z1, ry, depth, style) { // a line of houses, fronts facing ry
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / (style === 'modern' ? 12 : style === 'flats' ? 15 : style === 'lanes' ? 6.2 : 7.4))), w = len / n;
  for (let i = 0; i < n; i++) { const k = (i + .5) / n; house(m, r, city, x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, w, depth, ry, style); }
}
function block(m, r, city, x0, z0, x1, z1, style) {
  const W = x1 - x0, D = z1 - z0, d = Math.min(style === 'modern' || style === 'flats' ? 14 : 9.5, W / 2, D / 2), h = d / 2;
  row(m, r, city, x0, z1 - h, x1, z1 - h, 0, d, style); row(m, r, city, x0, z0 + h, x1, z0 + h, Math.PI, d, style);
  if (D - 2 * d > 5) { row(m, r, city, x1 - h, z0 + d, x1 - h, z1 - d, Math.PI / 2, d, style); row(m, r, city, x0 + h, z0 + d, x0 + h, z1 - d, -Math.PI / 2, d, style); if (W - 2 * d > 6) m.at((x0 + x1) / 2, 6, (z0 + z1) / 2, 0, () => m.quad('grain', [-W / 2 + d, .05, D / 2 - d], [W / 2 - d, .05, D / 2 - d], [W / 2 - d, .05, -D / 2 + d], [-W / 2 + d, .05, -D / 2 + d], '#8aa860', [0, 0, W / 9, 0, W / 9, D / 9, 0, D / 9])); }
}

/* ---------- The world ---------- */
export function buildWorld(city, scene, phys, mats) {
  const m = new Mesher(), r = rng(1234), movers = [], byId = {}, bulbs = [], wire = [], rides = [], W = { movers, byId, city, rides };
  const ctx = {
    rail(a, b, col, posts) {
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(len / 16)), along = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]), L = len / n;
      for (let i = 0; i < n; i++) { const k = (i + .5) / n; m.at(a[0] + (b[0] - a[0]) * k, a[1], a[2] + (b[2] - a[2]) * k, along ? 0 : Math.PI / 2, () => { for (const y of posts ? [.35, .68, 1.02] : [.5, 1]) m.box(0, y, 0, L, .07, .07, col, { ao: 1 }); for (let x = -L / 2; x < L / 2 - .1; x += posts ? 2.67 : 2) { m.box(x, 0, 0, .1, 1.12, .1, col); if (posts) m.box(x, 1.1, 0, .18, .16, .18, col); } }); }
    },
    festoon(a, b, spans) { for (let s = 0; s < spans; s++) for (let i = 0; i < 10; i++) { const k = (s + i / 10) / spans, q = i / 10, sag = Math.sin(q * Math.PI) * 1.1; const P = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag, a[2] + (b[2] - a[2]) * k]; bulbs.push(P); const k2 = (s + (i + 1) / 10) / spans, g2 = Math.sin((i + 1) / 10 * Math.PI) * 1.1; wire.push(...P, a[0] + (b[0] - a[0]) * k2, a[1] + (b[1] - a[1]) * k2 - g2, a[2] + (b[2] - a[2]) * k2); } },
    bunting(a, b) { const c = ['#e2574c', '#fffaf0', '#3f8fc0', '#efb23c', '#59b0a4', '#f07a97']; m.at(a[0], 0, a[2], 0, () => { for (let i = 0; i < 9; i++) { const k = i / 9, q = (i + .8) / 9, P = t => [(b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * .8, (b[2] - a[2]) * t], A = P(k), B = P(q); m.quad('flat2', A, B, [(A[0] + B[0]) / 2, A[1] - .75, (A[2] + B[2]) / 2], [(A[0] + B[0]) / 2, A[1] - .75, (A[2] + B[2]) / 2], c[i % 6]); } }); },
    // A painted board, readable from both sides. Middle at x, y, z in the mesher's current space. o: fg, bg, line (border), ry
    board(text, x, y, z, w, h, o = {}) {
      const A = mats.sign.userData, g = A.g, key = [text, o.fg, o.bg, o.line, (w / h).toFixed(1)].join(); let u = A[key];
      if (!u) { const ph = h > 1.35 ? 96 : 56, pw = Math.min(1020, Math.round(ph * w / h)); let row = A.rows.find(r => r.h === ph && r.x + pw + 4 <= 1024); if (!row) A.rows.push(row = { h: ph, x: 0, y: A.y }), A.y += ph + 4; const X = row.x, Y = row.y; row.x += pw + 4; if (A.y > 1024) console.warn('Sign sheet is full:', text); g.save(); g.beginPath(); g.rect(X, Y, pw, ph); g.clip(); g.fillStyle = o.bg; g.fillRect(X, Y, pw, ph); if (o.line) { g.strokeStyle = o.line; g.lineWidth = ph * .07; g.strokeRect(X + ph * .07, Y + ph * .07, pw - ph * .14, ph - ph * .14); } g.fillStyle = o.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = ph * .74; g.font = `${f}px Shrikhand,serif`; const m0 = g.measureText(text).width, max = pw - ph * .42; if (m0 > max) { f *= max / m0; g.font = `${f}px Shrikhand,serif`; } g.fillText(text, X + pw / 2, Y + ph * .54); g.restore(); u = A[key] = [X / 1024, 1 - (Y + ph) / 1024, (X + pw) / 1024, 1 - Y / 1024]; }
      m.at(x, y, z, o.ry || 0, () => { const a = w / 2, b = h / 2, d = .06, U = [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]; m.quad('sign', [-a, -b, d], [a, -b, d], [a, b, d], [-a, b, d], '#ffffff', U); m.quad('sign', [a, -b, -d], [-a, -b, -d], [-a, b, -d], [a, b, -d], '#ffffff', U); });
    },
    sign(text, x, y, z, w, h, fg, bg) { ctx.board(text, x, y, z, w, h, { fg, bg }); m.at(x, y, z, 0, () => m.box(0, -h / 2, 0, w, h, .1, bg, { ao: 1 })); },
    bulb(p) { bulbs.push(p); },
    // A fairground ride. fn(ride) draws the moving parts and returns what happens each frame: (dt, t) => {}
    ride(o, fn) { const r = new Ride(o); r.tick = fn(r); scene.add(r.build(mats.flat2)); rides.push(r); return r; },
    mover(o) {
      const g = new Mesher(1e6); o.make(g); const obj = g.group(mats); obj.position.set(o.x || 0, o.y || 0, o.z || 0); scene.add(obj);
      const mv = { obj, tick: o.tick, id: o.id, prev: obj.position.clone(), delta: new THREE.Vector3() };
      if (o.solid) mv.body = phys.kinematic(o.solid, obj.position); if (o.door) { const k = new Mesher(1e6); o.door(k); mv.door = k.group(mats); obj.add(mv.door); }
      movers.push(mv); if (o.id) byId[o.id] = mv; return mv;
    },
    house(x, z, w, d, ry, style) { house(m, r, city, x, z, w, d, ry, style); },
    terrace(x0, z0, x1, z1, style) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, tall = z1 - z0 > x1 - x0; if (tall) { const lawnEast = city.squares.some(s => s[0] >= x1 - 1 && s[0] < x1 + 3); row(m, r, city, cx, z0, cx, z1, lawnEast ? Math.PI / 2 : -Math.PI / 2, x1 - x0, style); } else row(m, r, city, x0, cz, x1, cz, 0, z1 - z0, style); }
  };
  city.scenery(m, ctx);
  for (const b of city.blocks) block(m, r, city, ...b);
  for (const l of city.landmarks) l.build(m, ctx);
  W.music = ctx.music;

  const st = []; for (const me of m.meshes(mats)) {
    me.matrixAutoUpdate = false; const k = me.userData.mat; me.receiveShadow = true; me.castShadow = k !== 'ground' && k !== 'glow' && k !== 'grain'; scene.add(me); st.push(me);
  }
  for (const s of m.solids) phys.solid(s);
  const [E0, E1] = city.extent; phys.solid({ t: 'box', p: [(E0 + E1) / 2, -7, -215], h: [(E1 - E0) / 2 + 40, 13, 215], ry: 0 });
  for (const [x0, x1, s] of city.beach) { const c = (x0 + x1) / 2, w = (x1 - x0) / 2; phys.solid({ t: 'box', p: [c, -8.3, 7 + s / 2], h: [w, 10, 7 + s / 2], ry: 0 }); phys.solid({ t: 'slope', p: [c, 1.7, 14 + s], w, len: 90, a: Math.atan(.07) }); }
  for (const [x0, x1, len, drop] of city.banks) phys.solid({ t: 'slope', p: [(x0 + x1) / 2, 6, 0], w: (x1 - x0) / 2, len: Math.hypot(len, drop), a: Math.atan(drop / len) });

  // Strings of bulbs
  const bm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13), new THREE.MeshBasicMaterial({ color: '#fff' }), bulbs.length), M4 = new THREE.Matrix4(), bc = ['#ffd36b', '#ff8fa8', '#8fe0d5', '#fff3c4'].map(c => new THREE.Color(c));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#4b6a6e' }))); }
  bulbs.forEach((p, i) => { bm.setMatrixAt(i, M4.makeTranslation(...p)); bm.setColorAt(i, bc[i % 4]); }); scene.add(bm);

  sky(scene, city, W); hills(scene, mats, city); sea(scene, city, W); windfarm(scene, city, W, phys); traffic(scene, city, W, phys, mats); boats(scene, W, mats);

  let look = 0; W.update = (dt, t, focus) => {
    if ((look -= dt) < 0) { look = .4; for (const me of st) { const s = me.geometry.boundingSphere; me.visible = Math.hypot(s.center.x - focus.x, s.center.z - focus.z) - s.radius < 880; } for (const v of movers) if (v.car) v.obj.visible = v.obj.position.distanceTo(focus) < 620; }
    W.farm?.(t); for (const q of rides) { const d = Math.hypot(q.x - focus.x, q.z - focus.z) - q.r; q.mesh.visible = d < 430; if (d < 430) q.update(dt, t, d); } // too small to see beyond that
    for (const v of movers) {
      v.prev.copy(v.obj.position); v.tick(v.obj, t, dt, focus, v); v.delta.copy(v.obj.position).sub(v.prev); if (v.delta.lengthSq() > 25) v.delta.set(0, 0, 0);
      if (v.body) phys.moveKinematic(v.body, v.obj.position, v.obj.quaternion);
    }
    W.sea.material.uniforms.t.value = t; W.sea.position.x = Math.round(focus.x / 20) * 20; W.sea.position.z = Math.max(0, Math.round((focus.z - 1000) / 20) * 20);
    W.sky.position.copy(focus); W.clouds.position.x = (t * 1.2) % 500 - 250;
  };
  return W;
}

function sky(scene, city, W) {
  const sun = new THREE.Vector3(...city.sun).normalize();
  const g = new THREE.SphereGeometry(1500, 24, 14), mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: sun } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float h=max(n.y,0.);
      vec3 c=mix(vec3(1.,.86,.72),vec3(.56,.82,.93),smoothstep(0.,.22,h));c=mix(c,vec3(.17,.5,.8),smoothstep(.15,.85,h));
      float s=max(dot(n,sun),0.);c+=vec3(1.,.72,.4)*(pow(s,9.)*.28+pow(s,900.)*2.);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`
  });
  W.sky = new THREE.Mesh(g, mat); W.sky.renderOrder = -1; W.sky.frustumCulled = false; scene.add(W.sky);
  const r = rng(5), P = []; for (let i = 0; i < 13; i++) { const a = r() * 6.28, R0 = 520 + r() * 420, y = 150 + r() * 130, s = 18 + r() * 26; for (let k = 0; k < 6; k++) P.push([Math.cos(a) * R0 + (k - 2.5) * s * .75, y + r() * s * .25, Math.sin(a) * R0 + (r() - .5) * s, s * (.55 + r() * .5) * (1 - Math.abs(k - 2.5) * .16)]); }
  const c = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#c9b8b4', emissiveIntensity: .55, fog: false }), P.length), M = new THREE.Matrix4();
  P.forEach((p, i) => c.setMatrixAt(i, M.makeScale(p[3], p[3] * .55, p[3] * .8).setPosition(p[0], p[1], p[2]))); c.frustumCulled = false; W.clouds = c; scene.add(c);
}

function hills(scene, mats, city) {
  const [E0, E1] = city.extent, g = new THREE.PlaneGeometry(E1 - E0 + 1700, 700, 70, 14); g.rotateX(-Math.PI / 2); g.translate((E0 + E1) / 2, 0, 0); const p = g.attributes.position, c = [], col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 770; p.setZ(i, z); const k = Math.min(1, Math.max(0, (-z - 430) / 330)); const y = 5.6 + k * (58 + Math.sin(x * .008) * 22 + Math.sin(x * .021 + 2) * 10 + Math.sin(z * .02) * 8); p.setY(i, y); col.set(['#94b765', '#a5c06c', '#86ab5a'][Math.floor((Math.sin(x * .013) + Math.sin(z * .03 + x * .005) + 2) * .74)]); c.push(col.r, col.g, col.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, mats.flat));
  for (const s of [-1, 1]) { const e = new THREE.PlaneGeometry(700, 440); e.rotateX(-Math.PI / 2); e.setAttribute('color', new THREE.Float32BufferAttribute(new Array(4).fill([.32, .45, .16]).flat(), 3)); const q = new THREE.Mesh(e, mats.flat); q.position.set(s < 0 ? E0 - 350 : E1 + 350, 5.9, -215); scene.add(q); }
}

function sea(scene, city, W) {
  const g = new THREE.PlaneGeometry(2200, 2200, 140, 140); g.rotateX(-Math.PI / 2); g.translate(0, 0, 1099);
  const sun = new THREE.Vector3(...city.sun).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, sun: { value: sun }, end: { value: city.seaEnd }, wide: { value: new THREE.Vector3(-city.widen.from, -city.widen.to, city.widen.by) }, fogC: { value: scene.fog.color }, fogN: { value: scene.fog.near }, fogF: { value: scene.fog.far } },
    vertexShader: `uniform float t;varying vec3 w;varying float dist;
      void main(){vec4 p=modelMatrix*vec4(position,1.);float k=smoothstep(30.,110.,p.z);
      p.y+=(sin(p.x*.07+t*.8)*.3+sin(p.z*.11-t*1.1)*.35+sin((p.x+p.z)*.19+t*1.5)*.12)*(.25+k*.75)-.05;w=p.xyz;vec4 v=viewMatrix*p;dist=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float t,end,fogN,fogF;uniform vec3 sun,fogC,wide;varying vec3 w;varying float dist;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=w.xz;float sz=w.z-smoothstep(wide.x,wide.y,-w.x)*wide.z;float a=n(p*.35+vec2(t*.5,t*.3)),b=n(p*.8-vec2(t*.6,-t*.4)),c=n(p*.09+t*.1);
      vec3 nn=normalize(vec3((a-.5)*.7+(b-.5)*.5,1.6,(b-.5)*.7+(a-.5)*.4));vec3 v=normalize(cameraPosition-w);
      float f=pow(1.-max(dot(nn,v),0.),3.);float sh=w.x<end?smoothstep(36.,120.,sz):.55;
      vec3 col=mix(vec3(.24,.66,.62),vec3(.045,.3,.4),sh);col=mix(col,vec3(.03,.24,.36),smoothstep(120.,400.,w.z)*.7);col+=(c-.5)*.07;
      col=mix(col,vec3(.68,.85,.9),f*.55);vec3 hv=normalize(sun+v);col+=vec3(1.,.86,.6)*pow(max(dot(nn,hv),0.),140.)*1.4;
      if(w.x<end){float e=sz-38.5-sin(w.x*.05+t*.35)*1.6-sin(t*.7+w.x*.013)*2.2;float fm=smoothstep(2.6,0.,abs(e-1.))*step(.32,a+b*.5)+smoothstep(1.4,0.,abs(e-9.-sin(w.x*.03+t*.2)*2.))*step(.62,a)*.7;col=mix(col,vec3(1.),clamp(fm,0.,.92));}
      col=mix(col,vec3(1.),step(.93,a*b*1.35)*.5);
      col=mix(col,fogC,smoothstep(fogN,fogF,dist));gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`
  });
  W.sea = new THREE.Mesh(g, mat); W.sea.frustumCulled = false; scene.add(W.sea);
}

// Rampion: 116 turbines on the horizon. Drawn nearer and taller than life, or they would be specks on a phone.
// They fade to a hazy silhouette with distance, and you can fly out and land on one.
function windfarm(scene, city, W, phys) {
  const f = city.windfarm; if (!f) return; const r = rng(116), at = [], H = 58, TURN = -.35;
  const mat = new THREE.ShaderMaterial({
    vertexColors: true, side: THREE.DoubleSide, uniforms: { sun: { value: new THREE.Vector3(...city.sun).normalize() } },
    vertexShader: 'varying vec3 c,n,far;varying float d;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);n=mat3(modelMatrix)*mat3(instanceMatrix)*normal;c=color;far=instanceColor;vec4 v=viewMatrix*p;d=length(v.xyz);gl_Position=projectionMatrix*v;}',
    fragmentShader: `varying vec3 c,n,far;varying float d;uniform vec3 sun;void main(){vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;
      vec3 lit=c*(vec3(.5,.58,.66)+vec3(.95,.84,.68)*max(dot(m,sun),0.)*.62);gl_FragColor=vec4(mix(lit,far,smoothstep(150.,780.,d)),1.);
      #include <colorspace_fragment>
      }`
  });
  const haze = k => new THREE.Color('#7f97a6').lerp(new THREE.Color('#d9d6cc'), k);
  const rows = 8, per = Math.ceil(f.n / rows); for (let i = 0; i < f.n; i++) { const row = Math.floor(i / per), k = (i % per + (row % 2) * .5) / per, d = row / (rows - 1); at.push([f.x0 + (f.x1 - f.x0) * k + d * 130 + r() * 14, f.z0 + (f.z1 - f.z0) * d + r() * 20, d * .62, r() * 6.28, .82 + r() * .1]); }
  const mast = shape(g => { g.cyl(0, -3, 0, 1.7, 9, '#ffcf4a', 8); g.cyl(0, 6, 0, 2.3, .5, '#ffcf4a', 8); g.cyl(0, 6.5, 0, 1.35, H - 6.5, '#ffffff', 10, .85); g.box(0, H - 1.4, 1, 2.6, 2.8, 5.4, '#ffffff', { ao: .9 }); g.box(0, H + 1.4, 2, 3.4, .16, 4.6, '#f2efe6', { ao: 1 }); for (const x of [-1.6, 1.6]) g.box(x, H + 1.5, 2, .1, .7, 4.5, '#ff7a2e'); g.box(0, H + 1.5, 4.2, 3.3, .7, .1, '#ff7a2e'); });
  const blades = shape(g => { for (let i = 0; i < 3; i++) { const a = i * 2.0944, s = Math.sin(a), c = Math.cos(a), P = (l, w) => [s * l + c * w, c * l - s * w, 0]; g.quad('f', P(0, -.9), P(0, .9), P(9, 1.5), P(9, -.7), '#ffffff'); g.quad('f', P(9, -.7), P(9, 1.5), P(25, .3), P(25, -.35), '#ffffff'); } g.ball(0, 0, 0, 1.5, '#ffffff', 8); });
  const A = new THREE.InstancedMesh(mast, mat, f.n), B = new THREE.InstancedMesh(blades, mat, f.n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), sn = Math.sin(TURN), cs = Math.cos(TURN);
  at.forEach((t, i) => {
    A.setMatrixAt(i, M.makeRotationY(TURN).setPosition(t[0], 0, t[1])); const c = haze(t[2]); A.setColorAt(i, c); B.setColorAt(i, c);
    phys.solid({ t: 'cyl', p: [t[0], H / 2 - 2, t[1]], r: 1.5, hh: H / 2 + 1 }); phys.solid({ t: 'box', p: [t[0] + sn * 1.6, H, t[1] + cs * 1.6], h: [1.8, 1.52, 3.3], ry: TURN });
  }); A.computeBoundingSphere(); scene.add(A, B);
  const hub = new THREE.InstancedMesh(shape(g => { g.box(0, 9, 0, 26, 15, 18, '#c9d2d6', { ao: .8 }); g.box(0, 14, 0, 26.2, 2, 18.2, '#ffcf4a', { ao: 1 }); for (const x of [-9, 9]) for (const z of [-6, 6]) g.box(x, -3, z, 2, 12, 2, '#ffcf4a', { ao: 1 }); g.beam([8, 24, 0], [8, 36, 0], .8, '#c9d2d6'); }), mat, 1); hub.setMatrixAt(0, M.makeTranslation((f.x0 + f.x1) / 2 + 40, 0, f.z0 - 40)); hub.setColorAt(0, haze(.1)); hub.frustumCulled = false; scene.add(hub);
  phys.solid({ t: 'box', p: [(f.x0 + f.x1) / 2 + 40, 16.5, f.z0 - 40], h: [13, 7.5, 9], ry: 0 });
  W.turbines = at.map(t => ({ x: t[0] + sn * 1.8, y: H + 1.6, z: t[1] + cs * 1.8 }));
  let tick = 0; W.farm = t => { if (tick++ % 2) return; at.forEach((a, i) => { E.set(0, TURN + Math.PI, t * a[4] + a[3]); B.setMatrixAt(i, M.compose(P.set(a[0] - sn * 4, H, a[1] - cs * 4), Q.setFromEuler(E), S)); }); B.instanceMatrix.needsUpdate = true; }; W.farm(0); B.computeBoundingSphere(); B.boundingSphere.radius += 30;
}

function traffic(scene, city, W, phys, mats) {
  const cols = ['#d6405a', '#3f8fc0', '#efb23c', '#f7f1e2', '#59b0a4', '#38444a', '#e8875b'], r = rng(21);
  const car = c => g => {
    g.box(0, .35, 0, 1.8, .75, 4, c, { ao: .7 }); g.box(0, 1.1, -.25, 1.6, .65, 2.1, '#8fb9c6'); g.box(0, 1.7, -.25, 1.62, .1, 2.1, c); for (const x of [-.78, .78]) for (const z of [-1.2, .7]) g.box(x, 1.1, z, .1, .65, .12, c);
    for (const x of [-.85, .85]) for (const z of [-1.3, 1.3]) g.box(x, 0, z, .3, .7, .75, '#24282c'); for (const x of [-.6, .6]) { g.box(x, .65, 2.01, .4, .22, .05, '#fff3c4'); g.box(x, .65, -2.01, .4, .2, .05, '#c8324f'); }
  };
  const bus = g => {
    g.box(0, .4, 0, 2.5, 4.1, 9.6, '#f6e7c4', { ao: .75, top: '#e9dcc0' }); g.box(0, .4, 0, 2.54, .9, 9.64, '#c8324f'); g.box(0, 2.35, 0, 2.54, .35, 9.64, '#c8324f');
    for (const y of [1.45, 3]) { g.box(0, y, 0, 2.56, .75, 8.9, '#5d8798'); g.box(0, y, 0, 2.3, .8, 9.66, '#5d8798'); for (let z = -4; z <= 4; z += 1.35) g.box(0, y, z, 2.6, .75, .14, '#f6e7c4'); }
    for (const x of [-1.15, 1.15]) for (const z of [-3, 3]) g.box(x, 0, z, .35, .95, .95, '#24282c');
  };
  for (const l of city.traffic) {
    const [x0, z0] = l.from, [x1, z1] = l.to, len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len, n = l.cars + l.buses;
    for (let i = 0; i < n; i++) {
      const big = i < l.buses, g = new Mesher(1e6); (big ? bus : car(cols[Math.floor(r() * 7)]))(g); const obj = g.group(mats); scene.add(obj);
      let s = (i + r() * .6) / n * len; const v = 8.5, y = 6.05; obj.rotation.y = Math.atan2(dx, dz); obj.position.set(x0 + dx * s, y, z0 + dz * s);
      const mv = { obj, prev: obj.position.clone(), delta: new THREE.Vector3(), car: true, big, left: len - s, honk: 0, stop: 0, tick(o, t, dt) { mv.stop = Math.max(0, mv.stop - dt); mv.honk = Math.max(0, mv.honk - dt); if (mv.stop > 0) return; s = (s + v * dt) % len; mv.left = len - s; o.position.set(x0 + dx * s, y, z0 + dz * s); } };
      mv.body = phys.kinematic(big ? { w: 2.5, h: 4.5, d: 9.6 } : { w: 1.8, h: 1.75, d: 3.9 }, obj.position, obj.quaternion); W.movers.push(mv);
    }
  }
}

function boats(scene, W, mats) {
  const r = rng(8), c = ['#fffaf0', '#f07a97', '#efb23c', '#59b0a4'];
  for (let i = 0; i < 10; i++) {
    const g = new Mesher(1e6); g.box(0, 0, 0, 1.6, .9, 5.4, '#fbf8ef'); g.cyl(0, .9, .4, .07, 8, '#fbf8ef', 4); g.quad('flat2', [0, 1.6, .2], [0, 1.8, -2.6], [0, 8.6, .3], [0, 8.6, .3], c[i % 4]); g.quad('flat2', [0, 1.6, .7], [0, 1.4, 2.6], [0, 7.6, .5], [0, 7.6, .5], c[(i + 1) % 4]);
    const o = g.group(mats), x0 = -1000 + i * 155 + r() * 60, x = Math.abs(x0) < 90 ? x0 - 110 : x0, z = 140 + r() * 120, p = r() * 9; scene.add(o);
    W.movers.push({ obj: o, prev: o.position.clone(), delta: new THREE.Vector3(), tick(b, t) { const a = t * .05 + p; b.position.set(x + Math.cos(a) * 26, Math.sin(t + p) * .25 - .2, z + Math.sin(a) * 18); b.rotation.set(Math.sin(t * .9 + p) * .05, -a, Math.sin(t * .7 + p) * .1); } });
  }
}

/* ---------- Map picture ---------- */
export function drawMap(city, h) {
  const [x0, z0, x1, z1] = city.map.box, w = Math.round(h * (x1 - x0) / (z1 - z0)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), X = x => (x - x0) / (x1 - x0) * w, Z = z => (z - z0) / (z1 - z0) * h, rect = (a, b, d, e, f) => { g.fillStyle = f; g.fillRect(X(a), Z(b), X(d) - X(a), Z(e) - Z(b)); };
  g.fillStyle = '#4fa9ad'; g.fillRect(0, 0, w, h); rect(x0, z0, x1, 0, '#efe2c6'); rect(city.seaEnd, 0, 650, 16, '#e6d6b4');
  g.fillStyle = '#e6bf8a'; g.beginPath(); g.moveTo(X(x0), Z(0)); g.lineTo(X(city.seaEnd), Z(0)); for (let x = city.seaEnd; x >= x0; x -= 5) g.lineTo(X(x), Z(38 + city.shore(x))); g.lineTo(X(x0), Z(38 + city.shore(x0))); g.fill();
  for (const b of city.blocks) rect(b[0], b[1], b[2], b[3], '#d9b994'); for (const s of city.squares) rect(s[0], s[1], s[2], s[3], '#9cc46a'); for (const s of city.map.shapes) rect(...s);
  for (const q of city.roads) rect(q[0], q[1] - 1, q[2], q[3] + 1, '#fffaf0'); for (const s of city.map.over) rect(...s); for (const [col, pts] of city.map.polys || []) { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.fill(); }
  return { canvas: c, X, Z, w, h };
}
