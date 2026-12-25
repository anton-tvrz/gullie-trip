// The Palace Pier and everything you can ride on it. Rides stand in their real order, squeezed to fit.
// Still parts go through m (the scenery mesher). Moving parts go in ctx.ride, see js/engine/rides.js.
import { rng, shade } from '../engine/mesher.js';
import { Track, Lap, rider } from '../engine/rides.js';
import * as THREE from 'three';

const D = 6.4, TAU = Math.PI * 2, S = Math.sin, C = Math.cos;
const WHITE = '#fbf8ef', GOLD = '#e8b84a', RED = '#d8443c', BLUE = '#2f74b5', YEL = '#f7c62f', TURQ = '#3aa79b', DARK = '#2b3138', STEEL = '#c9d2d6', WOOD = '#b98f62', CREAM = '#fff1cf', PLUM = '#6b4a9c', PINK = '#f07a97', GREEN = '#59a86b', ORANGE = '#ee8434';
const BRIGHT = [RED, '#3f8fc0', '#efb23c', '#59b0a4', PINK, '#8fc36b', '#7f6fb5'];
const onion = (r, h) => [[r * .7, 0], [r * .95, h * .12], [r, h * .27], [r * .9, h * .44], [r * .58, h * .62], [r * .24, h * .78], [r * .08, h * .92], [0, h]];
const Z3 = new THREE.Vector3(), Q3 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3();

/* ---------- Bits and pieces ---------- */
const poly = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * TAU; return [S(a) * r, C(a) * r]; });
// White picket fence through a list of [x, z] points.
function fence(m, pts, closed = true, col = WHITE, y = 0) {
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / .52));
    m.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.atan2(-dz, dx), () => { for (const h of [.3, .68]) m.quad('flat2', [-L / 2, h, 0], [L / 2, h, 0], [L / 2, h + .09, 0], [-L / 2, h + .09, 0], shade(col, .86)); for (let k = 0; k < n; k++) { const x = -L / 2 + (k + .5) * L / n; m.quad('flat2', [x - .1, .06, .03], [x + .1, .06, .03], [x + .1, .84, .03], [x - .1, .84, .03], col); m.quad('flat2', [x - .1, .84, .03], [x + .1, .84, .03], [x, 1, .03], [x, 1, .03], col); } });
  }
}
// Striped pointed roof with a scalloped edge.
function tent(m, y, r, h, n, a, b, lip = .5) {
  const w = Math.tan(Math.PI / n) * r; for (let i = 0; i < n; i++) m.at(0, y, 0, i / n * TAU, () => { const c = i % 2 ? a : b; m.quad('flat2', [-w, 0, r], [w, 0, r], [0, h, 0], [0, h, 0], c); if (lip) { m.quad('flat2', [-w, -lip, r], [w, -lip, r], [w, 0, r], [-w, 0, r], c, null, .9); m.quad('flat2', [-w * .9, -lip, r], [0, -lip - w * .45, r], [w * .9, -lip, r], [w * .9, -lip, r], c); } });
}
const posts = (m, n, r, h, col, turn = 0) => { for (const [x, z] of poly(n, r, turn)) m.cyl(x, 0, z, .12, h, col, 6); };
const lamps = (m, ctx, pts) => { for (const p of pts) ctx.bulb(m.pt(p)); };
const circle = (n, r, y) => poly(n, r).map(([x, z]) => [x, y, z]);
// A rounded body along z. Each ring is [z, y, half width, half height].
function loft(g, rings, col, seg = 7, cap = true) {
  const P = (t, [z, y, w, h]) => [S(t) * w, y + C(t) * h, z]; for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) { const a = s / seg * TAU, b = (s + 1) / seg * TAU; g.quad('flat2', P(a, rings[i]), P(a, rings[i + 1]), P(b, rings[i + 1]), P(b, rings[i]), typeof col === 'function' ? col(i, s) : col); }
  if (cap) for (const [r, f] of [[rings[0], 0], [rings[rings.length - 1], 1]]) if (r[2] > .02) for (let s = 0; s < seg; s++) { const a = P(s / seg * TAU, r), b = P((s + 1) / seg * TAU, r), o = [0, r[1], r[0]]; g.quad('flat2', o, f ? b : a, f ? a : b, o, typeof col === 'function' ? col(f ? rings.length - 2 : 0, s) : col); }
}
const disc = (m, y, r, n, col) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; m.quad('flat', [0, y, 0], [S(a) * r, y, C(a) * r], [S(b) * r, y, C(b) * r], [0, y, 0], typeof col === 'function' ? col(i) : col); } };
// A flat round shape standing up, facing +z.
const spot = (m, x, y, z, r, col, n = 10, ry = 1) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; m.quad('flat2', [x, y, z], [x + S(b) * r, y + C(b) * r * ry, z], [x + S(a) * r, y + C(a) * r * ry, z], [x, y, z], col); } };

/* ---------- Deck, legs and the long bit you walk down ---------- */
const HEAD = [[-22, 114], [-8, 114], [8, 114], [22, 114], [37, 129], [37, 211], [22, 226], [-22, 226], [-37, 211], [-37, 129]];
function deck(m, ctx) {
  const top = (x0, z0, x1, z1) => { m.quad('planks', [x0, D, z1], [x1, D, z1], [x1, D, z0], [x0, D, z0], '#ffffff', [x0 / 5, -z1 / 5, x1 / 5, -z1 / 5, x1 / 5, -z0 / 5, x0 / 5, -z0 / 5]); m.quad('flat', [x0, 5.9, z0], [x1, 5.9, z0], [x1, 5.9, z1], [x0, 5.9, z1], '#6d5238'); };
  top(-8, 0, 8, 114); top(-22, 114, 22, 226); top(-37, 129, -22, 211); top(22, 129, 37, 211);
  for (const [a, b, c] of [[[-37, 129], [-22, 129], [-22, 114]], [[22, 114], [22, 129], [37, 129]], [[-37, 211], [-22, 226], [-22, 211]], [[37, 211], [22, 211], [22, 226]]]) { const f = p => [p[0], D, p[1]], g = p => [p[0], 5.9, p[1]], u = p => [p[0] / 5, -p[1] / 5]; m.quad('planks', f(a), f(b), f(c), f(c), '#ffffff', [...u(a), ...u(b), ...u(c), ...u(c)]); m.quad('flat', g(c), g(b), g(a), g(a), '#6d5238'); }
  m.solid(0, 5.9, 57, 16, .5, 114); m.solid(0, 5.9, 170, 44, .5, 112); for (const s of [-1, 1]) { m.solid(s * 29.5, 5.9, 170, 15, .5, 82); for (const [cx, cz, t] of [[29.5, 121.5, 1], [29.5, 218.5, -1]]) m.solid(s * (cx - 3.5), 5.9, cz + t * 3.5, 21.2, .5, 9.9, s * t * -Math.PI / 4); }
  const edge = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); m.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-dz, dx), () => { // fascia, then railings
    m.quad('flat2', [-L / 2, 5.55, 0], [L / 2, 5.55, 0], [L / 2, D, 0], [-L / 2, D, 0], '#e9e4d3'); for (const h of [.36, .7, 1.05]) m.box(0, D + h, 0, L, .07, .07, WHITE, { ao: 1 }); const n = Math.round(L / 2.4); for (let i = 0; i <= n; i++) m.box(-L / 2 + i * L / n, D, 0, .11, 1.18, .11, WHITE); }); };
  edge([-8, 4], [-8, 114]); edge([8, 114], [8, 4]); for (let i = 0; i < HEAD.length; i++) if (i !== 1) edge(HEAD[(i + 1) % HEAD.length], HEAD[i]);
  // Iron legs with cross-bracing
  const iron = '#48707a', half = z => z < 114 ? 7 : z < 129 ? 21 + (z - 114) : z > 211 ? 36 - (z - 211) : 36; for (let z = 34; z < 226; z += z < 114 ? 10 : 11) {
    const h = half(z), n = z < 114 ? 2 : 6, xs = Array.from({ length: n + 1 }, (_, i) => -h + i * 2 * h / n); for (const x of xs) m.cyl(x, -4, z, .24, 9.9, iron, 6); for (let i = 0; i < n; i++) { m.beam([xs[i], .6, z], [xs[i + 1], 5.6, z], .15, iron); m.beam([xs[i], 5.6, z], [xs[i + 1], .6, z], .15, iron); } }
  ctx.festoon([-8, D + 3.4, 6], [-8, D + 3.4, 112], 7); ctx.festoon([8, D + 3.4, 6], [8, D + 3.4, 112], 7);
}
function neck(m, ctx) {
  // Way in
  for (const s of [-1, 1]) m.at(s * 9, 6, 2, 0, () => { m.box(0, 0, 0, 3, 4, 3, WHITE, { solid: true }); m.box(0, 4, 0, 3.4, .4, 3.4, TURQ); m.lathe(0, 4.4, 0, onion(1.5, 3.4), 10, GOLD); });
  ctx.sign('PALACE PIER', 0, 12.2, 2, 15, 1.9, '#fff6df', '#c8324f'); m.at(0, 6, 2, 0, () => { m.box(0, 5, 0, 15.4, .35, .5, TURQ); m.box(0, 7.2, 0, 15.4, .3, .5, TURQ); });
  [[-4.1, 20, '#e2574c', 'DOUGHNUTS'], [4.1, 32, '#3f8fc0', 'CHIPS'], [-4.1, 44, '#efb23c', 'ROCK']].forEach(([x, z, c, t]) => kiosk(m, ctx, x, z, c, t));
  // The big white arcade, with its two towers and keyhole windows
  m.at(0, D, 78, 0, () => {
    m.walls('pav', 0, 0, 0, 10.4, 5.6, 36, WHITE, 3, 5.6); m.solid(0, 0, 0, 10.4, 5.8, 36); m.box(0, 5.6, 0, 11, .4, 36.6, '#e6e9e2'); const N = 9; let p = null; for (let i = 0; i <= N; i++) { const a = Math.PI * i / N, q = [-C(a) * 5.2, 6 + S(a) * 2.7]; if (p) { m.quad('flat', [p[0], p[1], 17], [q[0], q[1], 17], [q[0], q[1], -17], [p[0], p[1], -17], i % 2 ? '#c9d2cf' : '#dbe1dd'); for (const s of [-1, 1]) m.quad('flat2', [p[0], 6, s * 17], [q[0], 6, s * 17], [q[0], q[1], s * 17], [p[0], p[1], s * 17], WHITE); } p = q; } m.solid(0, 6, 0, 8.6, 1.7, 34); m.solid(0, 7.7, 0, 5, .9, 34);
    for (const z of [-12, -4, 4, 12]) { m.cyl(0, 8.4, z, .9, .9, WHITE, 8); m.lathe(0, 9.3, z, onion(1, 2), 8, STEEL); }
    m.at(0, 0, -18.3, Math.PI, () => { // front, facing the shore
      m.box(0, 0, 0, 11.4, 7.4, .5, WHITE, { ao: .9, solid: true }); for (const x of [-3.7, 0, 3.7]) { spot(m, x, 5.1, .27, 1.25, '#e4e2d6', 14); m.quad('flat', [x - .8, 2.6, .27], [x + .8, 2.6, .27], [x + .8, 4.6, .27], [x - .8, 4.6, .27], '#e4e2d6'); spot(m, x, 5.2, .3, .72, '#4b5a60', 12); m.box(x, 0, .3, 2.7, 2.3, .06, '#38444a'); m.box(x, 2.3, .34, 3.1, .5, .1, [RED, GREEN, ORANGE][(x + 3.7) / 3.7 | 0]); }
      for (const s of [-1, 1]) m.at(s * 5.1, 0, 0, 0, () => { m.box(0, 0, 0, 1.7, 9, 1.7, WHITE, { solid: true }); for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * Math.PI / 2, () => { for (let k = 0; k < 5; k++) m.box(0, .9 + k * 1.15, .86, 1.1, .8, .05, '#e4e2d6'); m.box(0, 7, .86, .8, 1.5, .06, '#4b5a60'); }); m.box(0, 9, 0, 2.4, .35, 2.4, WHITE); m.lathe(0, 9.35, 0, [[1, 0], [.9, .4], [.4, .9], [0, 1.1]], 10, '#dfe3e0'); m.cyl(0, 10.3, 0, .06, 3.4, WHITE, 4); m.quad('flat2', [0, 12.6, 0], [1.6, 12.5, .2], [1.6, 13.5, .2], [0, 13.6, 0], s < 0 ? RED : '#3f8fc0'); });
    });
    ctx.board('BRIGHTON PALACE PIER', 0, 8.2, -18.3, 8.3, 1.4, { fg: YEL, bg: '#a5232b', line: '#fff1cf', ry: Math.PI });
  });
}
function kiosk(m, ctx, x, z, c, text, ry = 0) {
  m.at(x, D, z, ry, () => { m.box(0, 0, 0, 3.2, 2.5, 3.2, WHITE, { solid: true }); for (let i = 0; i < 8; i++) m.at(0, 2.5, 0, i * Math.PI / 4, () => { m.quad('flat', [-1.1, 0, 2.65], [1.1, 0, 2.65], [0, 1.6, 0], [0, 1.6, 0], i % 2 ? WHITE : c); m.quad('flat2', [-1.1, -.32, 2.65], [1.1, -.32, 2.65], [1.1, 0, 2.65], [-1.1, 0, 2.65], i % 2 ? c : WHITE); }); m.box(0, 1, 1.62, 2.5, .95, .08, '#38444a'); m.box(0, .92, 1.85, 2.7, .08, .5, WOOD); ctx.board(text, 0, 2.55, 2.72, 2.9, .55, { fg: '#fffaf0', bg: c }); });
}
function dome(m, ctx) {
  m.at(8, D, 167, 0, () => {
    m.lathe(0, 0, 0, [[11.6, 0], [11.6, 4]], 24, (s) => s % 2 ? WHITE : '#d3e7dd', { smooth: false }); m.lathe(0, 4, 0, [[12.3, -.35], [12.3, .15], [11.7, .4]], 24, WHITE, { smooth: false }); m.lathe(0, 4.3, 0, [[11.7, 0], [10.9, 1.6], [9, 3.6], [6.3, 5.2], [3.4, 6.2], [1.3, 6.5], [1.3, 7.5], [1.5, 7.6], [0, 8.8]], 24, (s, i) => i > 4 ? WHITE : s % 2 ? '#c3cbc9' : '#d9dfdc');
    m.cyl(0, 13, 0, .07, 3.2, WHITE, 4); m.quad('flat2', [0, 15, 0], [2, 14.9, .2], [2, 16.1, .2], [0, 16.2, 0], RED); for (const [r, y, h] of [[11.7, 0, 4.9], [10.4, 4.9, 1.6], [8.4, 6.5, 1.5], [5.6, 8, 1.5], [1.6, 9.5, 2.6]]) m.solidCyl(0, y, 0, r, h);
    for (let i = 0; i < 4; i++) m.at(0, 0, 0, Math.PI / 4 + i * Math.PI / 2, () => { m.cyl(0, 0, 11.9, 1.5, 5.2, WHITE, 8); m.cyl(0, 5.2, 11.9, 1.8, .25, WHITE, 8); m.lathe(0, 5.4, 11.9, onion(1.6, 2.7), 10, '#b9c2c6'); m.solidCyl(0, 0, 11.9, 1.5, 7); });
    for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * Math.PI / 2, () => { m.box(0, 0, 11.75, 4.6, 3, .4, '#38444a'); m.box(0, .1, 11.8, 4.2, 2.6, .4, '#f7dfa4'); for (const x of [-1.4, 0, 1.4]) m.box(x, .1, 11.95, .14, 2.6, .3, WHITE); m.box(0, 3, 12, 5.4, 1, .3, PLUM); ctx.board('AMUSEMENTS', 0, 3.5, 12.18, 5, .8, { fg: YEL, bg: PLUM }); });
  });
}

/* ---------- Round and round ---------- */
function carousel(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.cyl(0, 0, 0, 6, .35, '#a83a3f', 24); m.cyl(0, .35, 0, 5.75, .1, GOLD, 24); fence(m, poly(16, 7)); m.solidCyl(0, 0, 0, 5.9, .47); m.solidCyl(0, 0, 0, 1.2, 4.4); m.solidCyl(0, 4.3, 0, 6, 1); m.solidCyl(0, 5.3, 0, 4, .8); m.solidCyl(0, 6.1, 0, 2, .8); lamps(m, ctx, circle(24, 6.25, 4.18)); });
  ctx.ride({ id: 'carousel', cam: { yaw: 'in', up: .1, dist: 5.6 }, name: 'Gallopers', x, y: D, z, r: 7, h: 9 }, R => {
    const top = R.part(null, 0, 0, 0, g => {
      const N = 24; for (let i = 0; i < N; i++) g.at(0, 0, 0, i / N * TAU, () => { const w = Math.tan(Math.PI / N) * 6.2, k = i % 3; g.quad('f', [-w, 4.1, 6.05], [w, 4.1, 6.05], [w, 5, 6.2], [-w, 5, 6.2], CREAM); g.quad('f', [-w, 5, 6.2], [w, 5, 6.2], [w * .5, 5.35, 6.22], [-w * .5, 5.35, 6.22], k ? GOLD : '#2f6f68'); g.quad('f', [-w, 4, 6.03], [w, 4, 6.03], [w, 4.14, 6.06], [-w, 4.14, 6.06], RED); g.quad('f', [-w * .72, 4.28, 6.1], [w * .72, 4.28, 6.1], [w * .72, 4.86, 6.2], [-w * .72, 4.86, 6.2], [RED, '#2f6f68', '#3f6fb0'][k]); g.quad('f', [-w * .4, 4.4, 6.13], [w * .4, 4.4, 6.13], [w * .4, 4.74, 6.2], [-w * .4, 4.74, 6.2], YEL); g.quad('f', [-w, 5, 6.15], [w, 5, 6.15], [w * .15, 6.8, .9], [-w * .15, 6.8, .9], i % 2 ? RED : CREAM); g.quad('f', [w, 4.05, 6], [-w, 4.05, 6], [0, 4.05, 0], [0, 4.05, 0], '#f3d9a4'); });
      g.lathe(0, 6.7, 0, [[1, 0], [1.05, .3], [.5, .7], [.25, 1.1], [.3, 1.35], [0, 1.6]], 10, GOLD); g.cyl(0, 8.2, 0, .04, 1.3, WHITE, 4); g.quad('f', [0, 8.9, 0], [1, 8.8, 0], [1, 9.4, 0], [0, 9.45, 0], RED);
      g.lathe(0, .46, 0, [[1.35, 0], [1.35, 3.6]], 12, i => i % 2 ? '#bfe0e6' : GOLD, { smooth: false }); disc(g, .5, 5.7, 24, i => i % 2 ? '#c39a6b' : '#b58a5c');
    });
    const coat = ['#fbf8ef', '#e9e2d2', '#4b3a34', '#8a5a3c', '#c9c4bb', '#f3ead6'], H = []; let k = 0;
    for (const [n, r, off] of [[10, 4.75, 0], [8, 3.1, .3]]) for (let i = 0; i < n; i++, k++) {
      const a = off + i / n * TAU, c = coat[k % 6], s = BRIGHT[k % 7], full = k % 3 !== 1, b = R.part(top, S(a) * r, 1.05, C(a) * r, g => { horse(g, c, s); if (full) rider(g, 0, .62, -.12, 'bar', .82); }); b.rotation.y = a + Math.PI / 2; H.push([b, k * 2.1]); if (!full) R.seat(b, 0, .95, 0, { yaw: 0 });
    }
    R.seat(top, 0, 8.6, 0, { r: 3.4 }); return (dt, t) => { top.rotation.y = t * .55; for (const [b, p] of H) b.position.y = 1.2 + S(t * 2.4 + p) * .28; };
  });
}
function horse(g, c, s) { // facing +z, hips at the pole
  g.cyl(0, -.75, 0, .04, 3.75, GOLD, 5); loft(g, [[-.62, .32, .1, .12], [-.45, .34, .24, .27], [0, .3, .25, .27], [.4, .34, .24, .3], [.62, .42, .12, .16]], c, 7); g.beam([0, .46, .5], [0, 1.02, .8], .24, c); g.beam([0, 1.08, .72], [0, .86, 1.16], .2, c); for (const x of [-.06, .06]) g.cyl(x, 1.12, .74, .04, .14, c, 3, 0);
  g.beam([0, .62, .42], [0, 1.16, .68], .13, s); g.beam([0, .42, -.6], [0, .02, -.95], .13, s); for (const [x, z0, z1, y1] of [[-.14, .42, .95, -.28], [.14, .42, .72, -.42], [-.14, -.42, -.86, -.4], [.14, -.42, -.7, -.46]]) g.beam([x, .2, z0], [x, y1, z1], .1, c);
  g.box(0, .52, -.04, .4, .12, .5, s); g.box(0, .5, -.04, .54, .06, .32, GOLD); g.box(0, .3, .5, .5, .1, .12, GOLD);
}
function waltzer(m, ctx, x, z) {
  const wave = a => .5 + S(a * 3) * .3, RR = 4.55;
  m.at(x, D, z, 0, () => {
    m.cyl(0, 0, 0, 6.5, .3, '#5a4a7d', 24); const N = 48; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, P = (t, r) => [S(t) * r, wave(t) - .06, C(t) * r]; m.quad('flat', P(a, 6), P(b, 6), P(b, 3), P(a, 3), i % 2 ? '#8a6f4d' : '#9d8058'); m.quad('flat', [S(a) * 6, .2, C(a) * 6], [S(b) * 6, .2, C(b) * 6], P(b, 6), P(a, 6), '#3b2f5c'); }
    m.cyl(0, 0, 0, 2.7, 1.1, PLUM, 14); m.lathe(0, 1.1, 0, [[1.1, 0], [1.1, 3.4]], 10, i => [YEL, PINK][i % 2], { smooth: false }); posts(m, 12, 6.7, 4.3, GOLD); tent(m, 4.6, 7, 2.6, 24, '#27356e', CREAM, .3);
    m.lathe(0, 4.1, 0, [[7.05, 0], [7.2, .9]], 24, i => [RED, YEL, PINK, '#3f8fc0'][i % 4], { smooth: false, mat: 'flat2' }); m.solidCyl(0, 4.3, 0, 7, .8); m.solidCyl(0, 5.1, 0, 4.4, .9); m.solidCyl(0, 6, 0, 2, .9); m.solidCyl(0, 0, 0, 1.1, 4.5); lamps(m, ctx, circle(28, 7.28, 4.95)); lamps(m, ctx, circle(20, 6.9, 4.05));
    m.at(0, 0, 0, 2.5, () => { // sunburst over the way in
      for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; m.quad('flat2', [S(a - .07) * .6, 5 + C(a - .07) * .6, 7.3], [S(a + .07) * .6, 5 + C(a + .07) * .6, 7.3], [S(a + .1) * 2.7, 5 + C(a + .1) * 2.3, 7.3], [S(a - .1) * 2.7, 5 + C(a - .1) * 2.3, 7.3], i % 2 ? YEL : ORANGE); } spot(m, 0, 5, 7.32, 1, RED, 12); ctx.board('WALTZER', 0, 5.9, 7.42, 6, 1.1, { fg: YEL, bg: '#7a1f4d', line: '#fff1cf' }); });
  });
  ctx.ride({ id: 'waltzer', cam: { yaw: 'in', up: .1, dist: 5.4 }, name: 'Waltzer', x, y: D, z, r: 7, h: 6 }, R => {
    const cars = Array.from({ length: 9 }, (_, i) => { const c = [ORANGE, PLUM, '#2f9fb0'][i % 3], b = R.part(null, 0, 0, 0, g => { g.cyl(0, 0, 0, 1.02, .12, DARK, 10); const N = 9; for (let k = 0; k < N; k++) { const a = 1.05 + k / N * 4.18, e = 1.05 + (k + 1) / N * 4.18, h = t => .72 + .75 * Math.max(0, -C(t)); const P = (t, r, y) => [S(t) * r, y, C(t) * r]; g.quad('f', P(a, .98, .1), P(e, .98, .1), P(e, 1.1, h(e)), P(a, 1.1, h(a)), k % 2 ? c : shade(c, 1.2)); g.quad('f', P(a, 1.1, h(a)), P(e, 1.1, h(e)), P(e, .9, h(e)), P(a, .9, h(a)), YEL); } g.box(0, .12, -.35, 1.35, .32, .6, '#7a1f33'); g.beam([-.75, .72, .32], [.75, .72, .32], .07, STEEL); rider(g, -.32, .4, -.3, 'bar', .85); rider(g, .34, .4, -.3, i % 2 ? 'up' : 'bar', .85); }); R.seat(b, 0, 1.75, -.95, { yaw: 0, spin: i }); return { b, spin: i, w: 1 }; });
    return (dt, t) => cars.forEach((c, i) => { const a = i / 9 * TAU + t * .8, st = R.input?.seat.spin === i ? R.input.x * 9 : 0; c.w += (S(a * 3) * 5 + st - c.w * .55) * dt; c.spin += c.w * dt; c.b.position.set(S(a) * RR, wave(a), C(a) * RR); const slope = Math.atan(C(a * 3) * .9 / RR); c.b.quaternion.setFromAxisAngle(AX.set(S(a), 0, C(a)), slope).multiply(Q3.setFromAxisAngle(UP, c.spin)); });
  });
}
function cups(m, ctx, x, z) {
  m.at(x, D, z, 0, () => {
    m.cyl(0, 0, 0, 4.7, .4, RED, 20); fence(m, poly(12, 5.1)); posts(m, 8, 4.75, 3.7, '#e8552e', Math.PI / 8); m.at(0, 0, 0, Math.PI / 8, () => tent(m, 4.6, 5.3, 1.5, 16, YEL, '#27408f', 0));
    for (let i = 0; i < 8; i++) m.at(0, 0, 0, Math.PI / 8 + (i + .5) * Math.PI / 4, () => { const w = Math.tan(Math.PI / 8) * 5; m.box(0, 3.7, 5, w * 2, 1, .12, CREAM); m.quad('flat', [-w, 3.7, 5.08], [w, 3.7, 5.08], [w, 3.82, 5.08], [-w, 3.82, 5.08], RED); if (i % 2) ctx.board('CUP \u2018N\u2019 SAUCER', 0, 4.2, 5.09, w * 1.8, .7, { fg: '#27408f', bg: '#fff1cf' }); else for (const s of [-1, 1]) spot(m, s * 1.1, 4.22, 5.09, .26, [PINK, '#3f8fc0'][(s + 1) / 2], 8); });
    m.solidCyl(0, 0, 0, 4.6, .45); m.solidCyl(0, 3.8, 0, 5.1, .9); m.solidCyl(0, 4.7, 0, 3, .8);
  });
  ctx.ride({ id: 'cups', cam: { yaw: 'in', up: .16, dist: 4.8 }, name: 'Cup ‘n’ Saucer', x, y: D, z, r: 5.5, h: 6 }, R => {
    const plat = R.part(null, 0, .4, 0, g => { disc(g, .06, 4.5, 20, i => i % 2 ? '#2f6fa3' : '#3a80b8'); g.lathe(0, .06, 0, [[.95, 0], [1.05, .5], [.75, 1.5], [.55, 2.3], [.75, 2.5], [.6, 2.8], [.16, 3], [.2, 3.25], [0, 3.3]], 12, (s, i) => i > 3 ? '#27408f' : (s + i) % 2 ? '#fffaf0' : '#e8455a'); g.beam([.7, 1, 0], [1.35, 1.9, 0], .22, '#27408f'); g.beam([1.35, 1.85, 0], [1.55, 2.3, 0], .16, '#27408f'); for (const [a, b] of [[[-.8, 2.1, 0], [-1.35, 2, 0]], [[-1.35, 2.05, 0], [-1.4, 1.1, 0]], [[-1.4, 1.15, 0], [-.95, .8, 0]]]) g.beam(a, b, .15, '#27408f'); });
    const L = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU, b = R.part(plat, S(a) * 3.15, .08, C(a) * 3.15, g => { const col = i % 2 ? '#3f6fc0' : '#d8443c'; g.lathe(0, 0, 0, [[1.2, 0], [1.24, .08], [.6, .14]], 14, '#f3ead6'); g.lathe(0, .1, 0, [[.55, 0], [.85, .3], [.98, .78], [.92, .78], [.78, .32], [0, .28]], 14, (s, k) => k > 1 ? '#3f8fc0' : s % 7 < 2 ? col : '#fffaf0'); for (const [p, q] of [[[-.92, .7, 0], [-1.25, .62, 0]], [[-1.24, .66, 0], [-1.2, .32, 0]], [[-1.22, .34, 0], [-.84, .3, 0]]]) g.beam(p, q, .1, '#3f6fc0'); g.cyl(0, .35, 0, .04, .4, STEEL, 5); g.cyl(0, .72, 0, .24, .05, GOLD, 9); for (const k of [1.2, 3.9]) if ((i + (k > 2)) % 3) g.at(S(k) * .5, .3, C(k) * .5, k + Math.PI, () => rider(g, 0, 0, 0, 'bar', .74)); }); R.seat(b, 0, .85, .92, { yaw: 0, r: 1.3, spin: i }); return { b, w: 0, a: i }; });
    return (dt, t) => { plat.rotation.y = -t * .6; L.forEach((c, i) => { const st = R.input?.seat.spin === i ? R.input.x * 7 : S(t * .4 + i * 1.7) * 2.6; c.w += (st - c.w) * dt * 1.2; c.a += c.w * dt; c.b.rotation.y = c.a; }); };
  });
}
function twister(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.cyl(0, 0, 0, 7, .22, '#4b5a60', 24); disc(m, .24, 6.9, 24, i => i % 2 ? '#8f9aa0' : '#a5afb4'); posts(m, 12, 6.9, 5, '#fffaf0'); tent(m, 5, 7.2, 3, 24, '#8a4a9c', YEL, .7); fence(m, poly(16, 7.15).filter((_, i) => i !== 8), false); m.solidCyl(0, 4.7, 0, 7, .9); m.solidCyl(0, 5.6, 0, 4.6, 1); m.solidCyl(0, 6.6, 0, 2.2, 1.2); lamps(m, ctx, circle(24, 7.3, 4.35)); m.at(0, 0, 0, Math.PI, () => ctx.board('TWISTER', 0, 5.2, 7.35, 5, 1, { fg: '#fff1cf', bg: '#4b1f63', line: YEL })); });
  ctx.ride({ id: 'twister', cam: { up: .07, dist: 5.6 }, name: 'Twister', x, y: D, z, r: 7, h: 6 }, R => {
    const hub = R.part(null, 0, 0, 0, g => { g.cyl(0, .24, 0, .75, 4.2, PLUM, 10, .5); for (let i = 0; i < 3; i++) g.at(0, 4, 0, i / 3 * TAU, () => { for (let k = 0; k < 8; k++) { const z0 = .3 + k * .42; for (const s of [-1, 1]) g.box(s * .24, 0, z0 + .2, .1, .5, .38, [RED, YEL, '#2f74b5', '#3fb8a0'][(k + i) % 4], { ao: 1 }); } g.box(0, .1, 2, .4, .3, 3.6, DARK); }); });
    const arms = Array.from({ length: 3 }, (_, i) => { const a = i / 3 * TAU; return R.part(hub, S(a) * 3.65, 0, C(a) * 3.65, g => { g.cyl(0, .9, 0, .2, 3.2, YEL, 8); g.cyl(0, .8, 0, .5, .3, BLUE, 10); for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * Math.PI / 2, () => { g.beam([0, 1, .2], [0, .75, 1.3], .16, k % 2 ? BLUE : YEL); g.at(0, .35, 1.95, Math.PI / 2, () => { const c = [RED, '#222831', '#3f8fc0', '#59a86b'][k]; g.box(0, 0, 0, 1.35, .3, 1.05, c); g.box(0, .3, -.45, 1.35, .85, .14, c); for (const s of [-1, 1]) g.box(s * .64, .3, -.05, .08, .5, .9, YEL); g.beam([-.62, .78, .36], [.62, .78, .36], .07, RED); if ((k + i) % 4) rider(g, -.3, .28, -.2, 'bar', .82); if ((k + i) % 3) rider(g, .32, .28, -.2, 'up', .82); }); }); }); });
    arms.forEach((b, i) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; R.seat(b, S(a) * 1.95 - C(a) * .48, 1.6, C(a) * 1.95 + S(a) * .48, { yaw: a + Math.PI / 2, r: 1.3 }); } });
    return (dt, t) => { hub.rotation.y = t * .95; arms.forEach(b => b.rotation.y = -t * 2.7); };
  });
}
function airrace(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.cyl(0, 0, 0, 6.6, .3, '#27408f', 24); disc(m, .32, 6.4, 24, i => i % 2 ? '#9aa5aa' : '#aeb8bc'); fence(m, poly(16, 6.9).filter((_, i) => i !== 4), false, '#dfe6ea'); m.solidCyl(0, 0, 0, 6.5, .3); m.solidCyl(0, 0, 0, 1.2, 7.6); m.lathe(0, .3, 0, [[1.7, 0], [1.3, 3.6]], 12, YEL); m.at(0, 0, 0, Math.PI / 2, () => ctx.board('AIR RACE', 0, 1.3, 7.05, 4.6, .95, { fg: YEL, bg: '#1b2a63', line: RED })); });
  ctx.ride({ id: 'airrace', cam: { yaw: 'in', up: .2, dist: 7.6 }, name: 'Air Race', x, y: D, z, r: 7.2, h: 9 }, R => {
    const hub = R.part(null, 0, 0, 0, g => { g.lathe(0, 3.9, 0, [[1.35, 0], [1.35, .8], [1.05, 1], [.72, 3.6], [.5, 3.9], [0, 4]], 12, YEL); for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + k * .3, r = 1.02 - k * .065; g.bead(S(a) * r, 5.1 + k * .55, C(a) * r, .07, '#c98f1f', 4); } for (let i = 0; i < 6; i++) g.at(0, 4.1, 0, i / 6 * TAU, () => { g.box(0, 0, 2.7, .42, .5, 3.9, '#2447a8'); g.box(0, .5, 2.7, .2, .06, 3.8, '#3f6fd0'); }); });
    const cols = [ORANGE, '#3f8fc0', YEL, STEEL, GREEN, RED], arms = cols.map((c, i) => { const a = i / 6 * TAU, b = R.part(hub, S(a) * 4.7, 4.35, C(a) * 4.7, g => { g.at(0, 0, 0, Math.PI / 2, () => g.cyl(0, -.2, 0, .3, .4, '#c98f1f', 8)); g.box(0, -3, 0, .3, 4.5, .24, YEL); g.box(0, 1.5, 0, .6, .9, .5, '#d9a51f'); g.at(0, -3.15, 0, Math.PI / 2, () => plane(g, c, i)); }); b.rotation.order = 'YXZ'; b.rotation.y = a; R.seat(b, .95, -2.42, 0, { yaw: Math.PI / 2, r: 1.6 }); return b; });
    return (dt, t) => { hub.rotation.y = t * .75; arms.forEach((b, i) => { const w = t * 1.35 + i * 1.05; b.rotation.z = (i % 2 ? 1 : -1) * (w + S(w) * .75); }); };
  });
}
function plane(g, c, i) { // a little racing plane, nose towards +z
  loft(g, [[-1.25, .12, .08, .1], [-.7, .04, .3, .3], [.2, 0, .42, .4], [.85, 0, .36, .36], [1.15, 0, .16, .16]], (k) => k === 3 ? shade(c, .75) : c, 8); g.box(0, -.12, .3, 2.5, .1, .62, c, { under: true }); g.box(0, -.11, .3, .5, .12, .64, WHITE); for (const s of [-1, 1]) spot(g, s * .95, -.01, .62, .16, WHITE, 6); g.box(0, .1, -1.1, 1, .07, .32, c, { under: true }); g.box(0, .14, -1.12, .07, .5, .34, c);
  g.bead(0, 0, 1.24, .13, '#c98f1f'); for (const a of [.4, 2.5, 4.6]) g.beam([0, 0, 1.2], [S(a) * .62, C(a) * .62, 1.2], .1, DARK); rider(g, 0, .12, .18, 'up', .8); rider(g, 0, .12, -.45, i % 2 ? 'up' : 'bar', .8);
}
function galaxia(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.lathe(0, 0, 0, [[6.3, 0], [6.3, .75], [6, .85], [0, .85]], 28, (s, i) => i ? '#8f9aa0' : s % 2 ? ORANGE : '#f29a3f', { smooth: false }); for (let i = 0; i < 28; i++) m.at(0, 0, 0, (i + .5) / 28 * TAU, () => spot(m, 0, .4, 6.36, .2, '#2f74b5', 8)); m.solidCyl(0, 0, 0, 6.2, .85); m.at(0, 0, 0, 1.1, () => { m.box(0, .85, 5.9, 3.4, .1, .1, STEEL); ctx.board('GALAXIA', 0, 1.7, 6.1, 4.2, 1, { fg: YEL, bg: '#2447a8', line: ORANGE }); }); lamps(m, ctx, circle(20, 6.1, .95)); });
  ctx.ride({ id: 'galaxia', cam: { yaw: 'in', up: .26, dist: 6.6 }, name: 'Galaxia', x, y: D + .85, z, r: 6.6, h: 6 }, R => {
    const hub = R.part(null, 0, 0, 0, g => { g.cyl(0, 0, 0, 1.4, .5, BLUE, 12); g.lathe(0, .5, 0, [[1, 0], [.8, 1.5], [1.5, 1.9], [1.65, 2.3], [1.3, 2.8], [.6, 3.1], [.35, 3.5], [.5, 3.8], [0, 4.2]], 12, (s, i) => i > 5 ? YEL : (s + i) % 2 ? '#3fb8a0' : '#2f9a86'); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.bead(S(a) * 1.68, 2.7, C(a) * 1.68, .13, i % 2 ? YEL : PINK, 5); } });
    const arms = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU, c = [ORANGE, YEL, '#3fa8d8'][i % 3], b = R.part(hub, S(a) * .8, .55, C(a) * .8, g => { g.box(0, -.12, 1.7, .5, .3, 3.2, c); g.box(0, .18, 1.7, .22, .06, 3, YEL); g.at(0, -.1, 4.1, Math.PI / 2, () => { g.box(0, 0, 0, 2.1, .25, .8, '#27356e'); for (const s of [-.68, 0, .68]) { g.box(s, .25, -.3, .56, .95, .18, s ? '#3f6fd0' : ORANGE); g.cyl(s, 1.2, -.3, .28, .3, YEL, 5, 0); if ((i + s * 3 | 0) % 4) rider(g, s, .22, -.08, s ? 'up' : 'bar', .78); } g.beam([-.95, .62, .3], [.95, .62, .3], .06, STEEL); }); }); b.rotation.order = 'YXZ'; b.rotation.y = a; R.seat(b, -.3, 1.55, 4.1, { yaw: Math.PI / 2, r: 1.5 }); return b; });
    return (dt, t) => { hub.rotation.y = t * .95; arms.forEach((b, i) => { const k = Math.max(0, S(t * 2.3 + (Math.floor(t / 7) % 2 ? i * Math.PI : i * TAU / 7))); b.rotation.x = -.08 - k ** .6 * .62; }); };
  });
}
function dragonfly(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.cyl(0, 0, 0, 5.1, .22, '#7a6fae', 20); disc(m, .24, 5, 20, i => i % 2 ? '#8f86bd' : '#a097cb'); fence(m, poly(14, 5.4)); m.solidCyl(0, 0, 0, 1.1, 6.4); });
  ctx.ride({ id: 'dragonfly', cam: { yaw: 'in', up: .22, dist: 6 }, name: 'Dragon Fly', x, y: D, z, r: 6, h: 8 }, R => {
    const hub = R.part(null, 0, 0, 0, g => { const p = '#8f7fd0'; g.lathe(0, .24, 0, [[1.25, 0], [.85, 2.2], [1.05, 3.1], [1, 3.2]], 8, (s, i) => s % 2 ? p : shade(p, .88), { smooth: false }); g.box(0, 3.4, 0, 1.6, 1.5, 1.6, p, { ry: .2 }); for (let i = 0; i < 4; i++) g.at(0, 0, 0, .2 + i * Math.PI / 2, () => { spot(g, 0, 4.2, .82, .34, '#fff3c4', 8); g.quad('f', [-.35, .3, 1.2], [.35, .3, 1.2], [.25, 1.3, 1.04], [-.25, 1.3, 1.04], '#5b3a2a'); g.quad('f', [-1.15, 4.85, 1.15], [1.15, 4.85, 1.15], [0, 6.9, 0], [0, 6.9, 0], i % 2 ? '#4fa85a' : '#5fbd6a'); g.cyl(1, 4.8, 1, .1, .9, '#5fbd6a', 4, 0); }); g.cyl(0, 6.8, 0, .12, .9, '#5fbd6a', 5, 0); for (let i = 0; i < 6; i++) g.at(0, 3.5, 0, i / 6 * TAU, () => { g.beam([0, 0, .8], [0, .45, 2.2], .26, '#a8643a'); g.beam([0, .45, 2.2], [0, .2, 3.8], .22, '#a8643a'); for (let k = 0; k < 6; k++) g.bead(0, .4 + S(k * .5) * .2, 1.2 + k * .45, .1, '#d8443c', 4); g.bead(0, .2, 3.8, .28, '#c8324f', 7); }); });
    const L = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU, b = R.part(hub, S(a) * 3.8, 1.4, C(a) * 3.8, g => { g.cyl(0, .5, 0, .07, 2.6, i % 2 ? '#5fbd6a' : '#8f7fd0', 5); dragon(g, i % 2 ? '#5fc46a' : '#b48fe0', i % 2 ? '#e8f7a0' : '#ffd8ea', i); }); b.rotation.y = a + Math.PI / 2; R.seat(b, 0, 1.45, .95, { r: 1.3 }); return b; });
    return (dt, t) => { hub.rotation.y = t * .6; L.forEach((b, i) => b.position.y = 1.5 + S(t * 1.1 + i * 1.05) * .75); };
  });
}
function dragon(g, c, belly, i) { // a plump baby dragon you can sit in
  loft(g, [[-1.2, .5, .06, .06], [-.8, .25, .28, .26], [-.2, .12, .56, .46], [.35, .14, .52, .46], [.7, .4, .3, .32]], c, 8); g.box(0, .3, -.12, .8, .26, .8, '#4b3a5c'); g.beam([0, .4, .62], [0, 1, .92], .36, c); loft(g, [[.7, 1.16, .2, .2], [.95, 1.2, .3, .28], [1.25, 1.1, .24, .2], [1.45, 1.06, .16, .13]], c, 7); for (const s of [-1, 1]) { g.bead(s * .2, 1.4, 1, .1, WHITE, 6); g.bead(s * .22, 1.42, 1.07, .05, DARK, 5); g.bead(s * .09, 1.16, 1.45, .035, DARK, 4); g.cyl(s * .14, 1.42, .82, .06, .26, belly, 4, 0); g.quad('f', [s * .45, .4, .1], [s * 1.15, 1, -.25], [s * 1, .55, -.55], [s * .45, .35, -.35], belly); g.beam([s * .4, 0, .3], [s * .44, -.42, .45], .2, c); g.beam([s * .4, 0, -.35], [s * .44, -.42, -.3], .2, c); }
  for (let k = 0; k < 4; k++) g.cyl(0, .46 + (k === 0 ? .1 : 0) - k * .02, -.62 - k * .17, .09, .2, belly, 4, 0); rider(g, i % 2 ? .18 : -.18, .42, -.16, i % 3 ? 'up' : 'bar', .62);
}
function balloons(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.cyl(0, 0, 0, 4.6, .22, '#59b0a4', 20); disc(m, .24, 4.5, 20, i => i % 2 ? '#cfe6ea' : '#bfdde2'); fence(m, poly(12, 4.9)); m.cyl(0, .2, 0, .5, 7.6, WHITE, 10, .34); m.solidCyl(0, 0, 0, .7, 8.4); m.lathe(0, 7.8, 0, onion(.8, 1.6), 9, PINK); });
  ctx.ride({ id: 'balloons', cam: { yaw: 'in', up: .16, dist: 7 }, name: 'Air Balloons', x, y: D, z, r: 5.4, h: 10 }, R => {
    const ring = R.part(null, 0, 0, 0, g => { g.cyl(0, 4, 0, .8, .7, YEL, 10); for (let i = 0; i < 6; i++) g.at(0, 4.3, 0, i / 6 * TAU, () => { g.beam([0, 0, .6], [0, .7, 3.3], .16, i % 2 ? RED : YEL); }); });
    const L = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU, c = BRIGHT[i % 7], b = R.part(ring, S(a) * 3.3, 5, C(a) * 3.3, g => { g.lathe(0, -1.9, 0, [[.16, 0], [.5, .5], [.95, 1.25], [1.02, 1.75], [.8, 2.35], [.4, 2.65], [0, 2.75]], 12, s => s % 2 ? WHITE : c); for (const [px, pz] of poly(4, .36, .8)) g.beam([px * .5, -1.85, pz * .5], [px, -2.9, pz], .04, '#7a5638'); g.lathe(0, -3.6, 0, [[.4, 0], [.52, .62], [.5, .7], [.42, .62], [.3, .1], [0, .1]], 9, '#b9824b'); g.lathe(0, -2.92, 0, [[.55, -.06], [.55, .06]], 9, '#8a5f33'); rider(g, 0, -3.4, 0, i % 2 ? 'up' : 'bar', .66); }); R.seat(b, 0, 1, 0, { r: 1.5 }); return b; });
    return (dt, t) => { ring.rotation.y = t * .55; const k = .5 - .5 * C(t * .33); ring.position.y = -.05 + k * 2.6; L.forEach((b, i) => { const a = i / 6 * TAU; b.quaternion.setFromAxisAngle(AX.set(C(a), 0, -S(a)), -.1 - .08 * k + S(t * 1.6 + i) * .04); }); };
  });
}

/* ---------- Up, down and side to side ---------- */
function submarine(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.box(0, 0, 0, 5, .55, 5, STEEL, { solid: true }); fence(m, [[-2.8, -2.8], [2.8, -2.8], [2.8, 2.8], [-2.8, 2.8]]); m.box(0, .55, 0, 1.1, 9, 1.1, '#2f8fc8', { solid: true }); for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * Math.PI / 2, () => { for (let k = 0; k < 7; k++) spot(m, (k * 37 % 7 - 3) * .11, 1.3 + k * 1.12, .57, .1 + (k % 3) * .05, '#bfe6f2', 7); }); m.box(0, 9.5, 0, 1.5, .3, 1.5, YEL); m.lathe(0, 9.8, 0, [[.6, 0], [.75, .4], [.5, .9], [0, 1.1]], 10, '#2f8fc8'); ctx.board('i220', 0, 10.5, .8, 1.8, 1, { fg: '#1b4a7a', bg: YEL }); });
  ctx.ride({ id: 'i220', cam: { yaw: 'in', up: .16, dist: 7 }, name: 'i220', x, y: D, z, r: 3.4, h: 11 }, R => {
    const sub = R.part(null, 0, 0, 0, g => { for (const s of [-1, 1]) g.at(0, 0, s * .95, s > 0 ? 0 : Math.PI, () => { g.at(0, .95, 0, Math.PI / 2, () => loft(g, [[-2.2, 0, .12, .16], [-1.6, 0, .32, .55], [-.6, 0, .4, .78], [.7, 0, .4, .78], [1.6, 0, .34, .62], [2.15, 0, .16, .3]], (k) => k > 3 ? YEL : k === 0 ? ORANGE : '#2f8fc8', 8)); for (const px of [-.9, 0, .9]) { spot(g, px, 1.15, .42, .27, YEL, 10); spot(g, px, 1.15, .44, .19, '#cfeaf2', 9); } g.box(0, .05, .5, 3.4, .22, .7, RED); for (const px of [-1.1, -.35, .4, 1.15]) rider(g, px, .28, .55, px > 0 ? 'up' : 'bar', .62); g.beam([-1.6, .72, .95], [1.6, .72, .95], .06, STEEL); }); g.box(0, 1.7, 0, 1.6, .7, 1.4, ORANGE); g.box(0, 2.4, 0, 1.1, .4, 1, YEL); g.beam([.5, 2.7, 0], [.5, 3.4, 0], .12, STEEL); g.beam([.5, 3.35, 0], [.85, 3.35, 0], .12, STEEL); g.at(-2.35, .95, 0, 0, () => { for (const a of [0, 1.57, 3.14, 4.71]) g.beam([0, 0, 0], [0, S(a) * .6, C(a) * .6], .16, RED); }); });
    R.seat(sub, 1.35, 1.75, .95, { yaw: 0, r: 1.4 }); R.seat(sub, -1.35, 1.75, -.95, { yaw: Math.PI, r: 1.4 });
    return (dt, t) => { const k = t % 18; sub.position.y = .7 + (k < 6 ? k / 6 : k < 8 ? 1 : k < 9 ? 1 - (k - 8) * .45 : k < 10.5 ? .55 + S((k - 9) / 1.5 * 1.57) * .25 : k < 11.6 ? .8 - (k - 10.5) * .5 : k < 13 ? .25 + S((k - 11.6) / 1.4 * 3.14) * .2 : Math.max(0, .25 - (k - 13) * .12)) * 5.4; };
  });
}
function skysurge(m, ctx, x, z) {
  m.at(x, D, z, 0, () => {
    m.box(0, 0, 0, 13.4, .3, 6.6, '#27356e', { solid: true }); fence(m, [[-6.9, 3.7], [6.9, 3.7]], false); m.solid(0, 0, -2.9, 13, 9, .7);
    m.at(0, 0, -2.6, 0, () => { // painted sunset behind
      const sky = ['#ff8a4c', '#ff9f5c', '#ffb86b', '#ff7f8f', '#c05fb0', '#6a4bb0', '#3a3a94']; sky.forEach((c, i) => m.box(0, 2 + i, -.1, 13, 1, .3, c, { ao: 1 })); m.box(0, .3, -.1, 13, 1.7, .3, '#1f8fa8'); for (const s of [0, 1, 2]) for (let k = -6; k < 7; k++) m.quad('flat2', [k - .5, .7 + s * .4, .08], [k + .5, .7 + s * .4, .08], [k, .95 + s * .4, .08], [k, .95 + s * .4, .08], '#8fe0e0'); spot(m, 0, 2, .07, 2.3, YEL, 18); m.box(0, .3, .02, 6, 1.68, .1, '#1f8fa8');
      for (const [px, h, l] of [[-5.2, 6, 1], [5.3, 6.6, -1], [4.1, 4.6, 1]]) { m.beam([px, .4, .14], [px + l * .7, h, .14], .24, '#4b2f3a'); for (let k = 0; k < 7; k++) { const a = -1.7 + k * .57; m.quad('flat2', [px + l * .7, h, .18], [px + l * .7 + S(a) * .9 - .2, h + C(a) * .9 + .1, .2], [px + l * .7 + S(a) * 1.8, h + C(a) * 1.5 - .4, .2], [px + l * .7 + S(a) * .8 + .1, h + C(a) * .7 - .1, .2], k % 2 ? '#1f5a4a' : '#2a7560'); } }
      ctx.board('SKY SURGE', 0, 9.7, 0, 8, 1.5, { fg: '#fff1cf', bg: '#d8386a', line: YEL });
    }); lamps(m, ctx, Array.from({ length: 13 }, (_, i) => [-6.3 + i * 1.05, 9.05, -2.35]));
  });
  ctx.ride({ id: 'skysurge', cam: { yaw: Math.PI, up: .06, dist: 8.4 }, name: 'Sky Surge', x, y: D, z, r: 7.6, h: 10 }, R => {
    const L = 2.7, arm = [-1.6, 1.6].map(px => R.part(null, px, 4.9, -1.7, g => { g.box(0, -L - .3, 0, .6, L * 2 + .1, .4, YEL); g.box(0, L - .5, 0, 1.4, 1.1, .5, '#b5202e'); g.at(0, 0, 0, 0, () => spot(g, 0, 0, .24, .5, RED, 10)); }));
    const row = R.part(null, 0, 0, 0, g => { g.box(0, -.2, -.55, 7.6, 1.5, .2, '#2f9fd0'); g.box(0, 1.3, -.55, 7.6, .22, .24, YEL); g.box(0, -.35, 0, 7.6, .2, 1.2, '#1b2a63'); for (let i = 0; i < 9; i++) { const px = -3.36 + i * .84; g.box(px, -.15, -.28, .7, .5, .5, i % 2 ? RED : ORANGE); if (i % 4 !== 1) rider(g, px, .3, -.2, i % 3 ? 'up' : 'bar', .84); } g.beam([-3.7, .75, .38], [3.7, .75, .38], .09, STEEL); });
    R.seat(row, -2.52, 1.95, -.5, { r: 1.7 }); R.seat(row, .84, 1.95, -.5, { r: 1.7 }); R.seat(row, 2.6, 1.95, -.5, { r: 1.7 });
    return (dt, t) => { const f = 1.15 * t + 1.3 * S(t * .45), px = S(f) * L, py = 4.9 - C(f) * L; arm.forEach(b => b.rotation.z = f); row.position.set(px, py - .5, -.75); };
  });
}
function pirate(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.box(0, 0, 0, 4.6, .3, 10.6, '#8a6a4c', { solid: true }); fence(m, [[-2.5, -5.6], [2.5, -5.6], [2.5, 5.6], [-2.5, 5.6]]); for (const s of [-1, 1]) { for (const e of [-1, 1]) m.beam([s * 1.9, .2, e * 3.4], [s * 1.55, 7.6, 0], .34, '#7a2f28'); m.beam([s * 1.75, 3.4, -1.9], [s * 1.75, 3.4, 1.9], .2, '#7a2f28'); m.bead(s * 1.55, 7.7, 0, .42, GOLD, 8); } m.beam([-1.6, 7.6, 0], [1.6, 7.6, 0], .3, GOLD); m.at(-1.5, 0, 0, -Math.PI / 2, () => ctx.board('PIRATE BOAT', 0, 1.6, 1.2, 4, .8, { fg: YEL, bg: '#4b1f1a', line: '#c98f1f' })); });
  ctx.ride({ id: 'pirate', cam: { yaw: 'seat', up: .3, dist: 7.4 }, name: 'Pirate Boat', x, y: D, z, r: 7, h: 9 }, R => {
    const boat = R.part(null, 0, 7.6, 0, g => { for (const s of [-1, 1]) { g.beam([s * .5, 0, 0], [s * .72, -5, -1.9], .13, STEEL); g.beam([s * .5, 0, 0], [s * .72, -5, 1.9], .13, STEEL); }
      const H = [[-4.2, -4.2, .1], [-3.4, -5.1, .62], [-1.8, -5.7, .95], [0, -5.85, 1.02], [1.8, -5.7, .95], [3.4, -5.1, .62], [4.2, -4.2, .1]]; for (let i = 0; i < 6; i++) { const [z0, y0, w0] = H[i], [z1, y1, w1] = H[i + 1], t0 = -4.75 + Math.abs(z0) ** 2 * .055, t1 = -4.75 + Math.abs(z1) ** 2 * .055; for (const s of [-1, 1]) { g.quad('f', [s * w0 * .45, y0 - .35, z0], [s * w1 * .45, y1 - .35, z1], [s * w1, t1, z1], [s * w0, t0, z0], i % 2 ? '#8a4f2c' : '#9c5c34'); g.quad('f', [s * w0 * 1.03, t0 - .3, z0], [s * w1 * 1.03, t1 - .3, z1], [s * w1 * 1.05, t1, z1], [s * w0 * 1.05, t0, z0], GOLD); } g.quad('f', [-w0 * .45, y0 - .35, z0], [w0 * .45, y0 - .35, z0], [w1 * .45, y1 - .35, z1], [-w1 * .45, y1 - .35, z1], '#6d3d22'); }
      for (const [rz, f] of [[-2.7, 0], [-1.7, 0], [-.7, 0], [.7, 1], [1.7, 1], [2.7, 1]]) g.at(0, -5.35 + Math.abs(rz) * .16, rz, f ? Math.PI : 0, () => { g.box(0, 0, -.3, 1.4, .8, .12, RED); g.box(0, 0, 0, 1.4, .25, .5, '#7a2f28'); for (const px of [-.4, .4]) if (g.quad && (rz * 7 + px * 5 | 0) % 3) rider(g, px, .25, -.02, 'up', .8); });
      g.beam([0, -4.3, 4.1], [0, -3.2, 4.7], .3, GOLD); g.bead(0, -3, 4.85, .34, GOLD, 7); g.beam([0, -3.05, 5], [0, -3.15, 5.4], .14, '#c98f1f'); g.beam([0, -4.3, -4.1], [0, -3.3, -4.6], .26, GOLD); g.quad('f', [0, -3.3, -4.6], [0, -3.4, -5.3], [0, -2.5, -5.4], [0, -2.5, -4.6], DARK); });
    R.seat(boat, 0, -2.3, 4.75, { r: 1.7 }); R.seat(boat, 0, -2.6, -4.5, { yaw: Math.PI, r: 1.7 }); let was = 0;
    return (dt, t) => { const k = 1.02 * (.72 + .28 * S(t * .12)), a = S(t * 1.35) * k; boat.rotation.x = a; const v = C(t * 1.35); if (was <= 0 && v > 0 || was >= 0 && v < 0) R.cry?.(k); was = v; };
  });
}
function helter(m, ctx, x, z) {
  const rad = y => 4 - y * .125, slide = i => { const a = .9 + i * .36, y = 11.7 - i * .218, r = rad(y) + .15; return { a, y, r }; };
  m.at(x, D, z, 0, () => {
    const N = 15, K = 9, H = 12.2; for (let k = 0; k < K; k++) for (let s = 0; s < N; s++) { const A = (j, l) => { const y = l / K * H, a = j / N * TAU + S(l * .9) * .09; return [S(a) * rad(y), y, C(a) * rad(y)]; }; m.quad('flat', A(s, k), A(s + 1, k), A(s + 1, k + 1), A(s, k + 1), s % 5 === 0 ? RED : s % 5 === 2 ? '#27408f' : '#fffaf0'); }
    m.cyl(0, H, 0, 3, .25, '#2b3138', 14); for (const [px, pz] of poly(8, 2.2)) m.cyl(px, H + .2, pz, .11, 2.2, WHITE, 5); m.cyl(0, H + .2, 0, .9, 2.2, RED, 8); m.lathe(0, H + 2.4, 0, [[2.75, -.15], [2.75, .1], [2.3, 1], [1.4, 1.8], [1.2, 2.1]], 15, (s, i) => i === 0 ? GOLD : s % 5 === 0 ? RED : s % 5 === 2 ? '#27408f' : '#fffaf0'); m.cyl(0, H + 4.4, 0, 1.3, .4, RED, 12);
    for (let i = 0; i < 10; i++) { const a = -.4 + i * .1, b = a + .1; m.quad('flat2', [S(a) * 3.2, H + .2, C(a) * 3.2], [S(b) * 3.2, H + .2, C(b) * 3.2], [S(b) * 3.2, H + 1.1, C(b) * 3.2], [S(a) * 3.2, H + 1.1, C(a) * 3.2], i % 2 ? YEL : RED); }
    let p = null; for (let i = 0; i <= 53; i++) { const { a, y, r } = slide(i), q = [[S(a) * r, y, C(a) * r], [S(a) * (r + 1.15), y - .05, C(a) * (r + 1.15)], [S(a) * (r + 1.22), y + .5, C(a) * (r + 1.22)]]; if (p) { m.quad('flat2', p[0], p[1], q[1], q[0], '#d9a24a'); m.quad('flat2', p[1], q[1], q[2], p[2], '#3b3f4a'); if (i % 4 === 0) m.beam(q[1], [S(a) * (rad(y - 1) - .1), y - 1.1, C(a) * (rad(y - 1) - .1)], .1, '#3b3f4a'); } p = q; }
    for (let i = 0; i < 6; i++) m.box(0, 0, 4.9 - i * .36, 2, .3 + i * .3, .36, i % 2 ? '#c39a6b' : '#b58a5c'); for (const s of [-1, 1]) m.beam([s * 1.05, 1, 5.1], [s * 1.05, 2.9, 3.4], .12, RED); m.box(0, 1.8, 3.55, 1.6, 2.2, .3, '#27408f'); ctx.board('HELTER SKELTER', 0, 4.6, 4.05, 4.2, .95, { fg: '#fff1cf', bg: '#c23a78', line: YEL });
    lamps(m, ctx, Array.from({ length: 5 }, (_, s) => Array.from({ length: 8 }, (_, k) => { const y = 1 + k * 1.45, a = (s * 3 + .1) / N * TAU + S(y / H * K * .9) * .09; return [S(a) * (rad(y) + .08), y, C(a) * (rad(y) + .08)]; })).flat()); m.solidCyl(0, 0, 0, 3.7, 12.4); m.solidCyl(0, 12.4, 0, 2.6, 3.4); m.solidCyl(0, 15.8, 0, 1.4, 1.2);
  });
  ctx.ride({ id: 'helter', cam: { up: .34, dist: 6 }, name: 'Helter Skelter', x, y: D, z, r: 6, h: 14 }, R => {
    const L = [0, 1, 2].map(i => { const b = R.part(null, 0, -9, 0, g => { g.box(0, 0, .15, .8, .1, 1.5, ['#8a5a3c', '#a83a3f', '#59a86b'][i]); g.beam([-.14, .16, .1], [-.16, .2, .85], .17, '#3b4d66'); g.beam([.14, .16, .1], [.16, .2, .85], .17, '#3b4d66'); rider(g, 0, .08, -.1, 'up', .8); }); R.seat(b, 0, .45, .75, { chase: true, r: 1.3 }); return b; });
    return (dt, t) => L.forEach((b, i) => { const k = ((t + i * 5.2) % 15.6) / 7.2; b.visible = k < 1; if (k > 1.06) { b.position.set(0, -30, 0); return; } const u = Math.min(52.9, k * k * 30 + k * 23), j = slide(u), n = slide(Math.min(53, u + .5)); b.position.set(S(j.a) * (j.r + .58), j.y + .02, C(j.a) * (j.r + .58)); b.lookAt(Z3.set(S(n.a) * (n.r + .58), n.y + .02, C(n.a) * (n.r + .58)).applyMatrix4(R.root.matrixWorld)); if (u >= 52.9) b.quaternion.setFromAxisAngle(UP, j.a + Math.PI / 2); });
  });
}

/* ---------- Bumps and frights ---------- */
function dodgems(m, ctx, x, z) {
  const W = 7.6, H = 5.4;
  m.at(x, D, z, 0, () => { m.box(0, 0, 0, W * 2 + .8, .35, H * 2 + .8, '#38404a', { top: '#6b737c', solid: true }); for (const s of [-1, 1]) { m.box(0, .35, s * (H + .2), W * 2 + .8, .4, .3, YEL); m.box(s * (W + .2), .35, 0, .3, .4, H * 2 + .8, YEL); } for (const s of [-1, 0, 1]) for (const e of [-1, 1]) { m.box(s * (W + .1), .35, e * (H + .1), .4, 4.2, .4, WHITE); m.box(s * (W + .1), 1, e * (H + .32), .16, 3, .02, RED); } m.box(0, 4.4, 0, W * 2 + 1.8, .9, H * 2 + 1.8, '#27408f', { top: '#8d9498', under: true, solid: true }); m.box(0, 4.55, 0, W * 2 + 1.86, .1, H * 2 + 1.86, YEL, { ao: 1 }); m.box(0, 5.12, 0, W * 2 + 1.86, .1, H * 2 + 1.86, RED, { ao: 1 }); for (const e of [0, Math.PI]) m.at(0, 0, 0, e, () => ctx.board('DODGEMS', 0, 4.86, H + .95, 6.4, .8, { fg: '#fffaf0', bg: '#27408f', line: RED })); lamps(m, ctx, [...Array(16)].flatMap((_, i) => [[-W + i, 4.35, H + .92], [-W + i, 4.35, -H - .92]])); for (let i = 0; i < 8; i++) m.quad('flat2', [-W + i * 2, 4.32, -H], [-W + i * 2 + .1, 4.32, -H], [-W + i * 2 + .1, 4.32, H], [-W + i * 2, 4.32, H], STEEL); });
  ctx.ride({ id: 'dodgems', cam: { up: .2, dist: 5 }, name: 'Dodgems', x, y: D + .35, z, r: 9.4, h: 5 }, R => {
    const r = rng(17), wrap = a => Math.atan2(S(a), C(a)), cars = Array.from({ length: 9 }, (_, i) => { const c = BRIGHT[i % 7], b = R.part(null, 0, 0, 0, g => { g.lathe(0, .06, 0, [[.86, 0], [.95, .12], [.86, .26]], 12, DARK); loft(g, [[-.8, .4, .5, .3], [-.3, .42, .62, .36], [.4, .4, .6, .3], [.82, .3, .36, .16]], c, 8); g.box(0, .56, -.55, .9, .5, .14, '#2b2320'); g.box(0, .52, -.12, .82, .12, .66, '#2b2320'); for (const s of [-1, 1]) g.bead(s * .3, .42, .76, .1, '#fff3c4', 5); g.quad('f', [-.12, .74, .3], [.12, .74, .3], [.1, .52, .84], [-.1, .52, .84], WHITE); g.cyl(0, .5, -.68, .035, 3.35, '#2b3138', 4); g.bead(0, 3.86, -.68, .09, YEL, 4); if (i % 4 !== 3) rider(g, -.2, .5, -.2, 'bar', .78); if (i % 3 !== 1) rider(g, .24, .5, -.2, i % 2 ? 'up' : 'bar', .74); }); R.seat(b, 0, 1.08, .5, { chase: true, steer: true, car: i, r: 1.5 }); return { b, x: -5 + (i % 3) * 5, z: -3 + Math.floor(i / 3) * 3, a: r() * 6, v: 0, kx: 0, kz: 0, turn: 0, tt: 0 }; });
    return (dt, t) => {
      cars.forEach((c, i) => { const I = R.input?.seat.car === i ? R.input : null; let go = 1; if (I) { c.turn = -I.x; go = I.y || .25; } else if ((c.tt -= dt) < 0) { c.tt = .4 + r() * 1.3; const out = Math.max(Math.abs(c.x) / W, Math.abs(c.z) / H); c.turn = out > .72 ? Math.max(-1, Math.min(1, wrap(Math.atan2(-c.x, -c.z) - c.a) * 1.4)) : (r() - .5) * 1.8; }
        c.a += c.turn * dt * 2.6; c.v += (go * (I ? 5.6 : 3.8) - c.v) * dt * 1.8; c.x += (S(c.a) * c.v + c.kx) * dt; c.z += (C(c.a) * c.v + c.kz) * dt; const e = Math.exp(-dt * 4); c.kx *= e; c.kz *= e;
        for (const [k, l] of [['x', W - 1], ['z', H - 1]]) if (Math.abs(c[k]) > l) { const s = Math.sign(c[k]); c[k] = s * l; if (Math.abs(c.v) > 2) { c['k' + k] = -s * 3; c.v *= .25; if (I) R.bump?.(c.b, false); } } });
      for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) { const a = cars[i], b = cars[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1.86 && d > .01) { const nx = dx / d, nz = dz / d, o = (1.86 - d) / 2, hit = Math.abs((S(a.a) * a.v - S(b.a) * b.v) * nx + (C(a.a) * a.v - C(b.a) * b.v) * nz); a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; if (hit > 1.6) { a.kx -= nx * 2.6; a.kz -= nz * 2.6; b.kx += nx * 2.6; b.kz += nz * 2.6; a.v *= .4; b.v *= .4; const me = R.input && (R.input.seat.car === i || R.input.seat.car === j); R.bump?.(a.b, !!me); } } }
      for (const c of cars) { c.b.position.set(c.x, 0, c.z); c.b.rotation.set(Math.min(.2, Math.hypot(c.kx, c.kz) * .05), c.a, 0); }
    };
  });
}
function hotel(m, ctx, x, z) {
  const P = '#e8a77e', P2 = '#d9906a', DK = '#3b2f33', SLATE = '#8f4a38', GLOW = '#f7d25c'; // front faces +z here; turned to face the walkway below
  const win = (px, py, pz, w = .9, h = 1.3, tilt = 0) => { m.at(px, py, pz, 0, () => { const q = (a, b, c, z0) => m.quad('flat2', [-a + tilt * .1, -b, z0], [a, -b - tilt * .12, z0], [a, b, z0], [-a - tilt * .12, b + tilt * .1, z0], c); q(w * .62, h * .6, '#4b3a36', .03); q(w * .45, h * .46, (px * 7 + py * 3 | 0) % 2 ? GLOW : '#3f5f9c', .06); m.box(0, -h * .46, .08, .07, h * .92, .03, '#4b3a36'); m.box(0, -.04, .08, w * .9, .07, .03, '#4b3a36'); }); };
  const turret = (px, w, h, c) => { m.box(px, 0, 0, w, h, 9.6, c, { ao: .7, solid: true }); m.box(px, 0, 0, w + .1, 1.7, 9.7, '#c9bfa8'); m.box(px, h, 0, w + .5, .3, 10.1, '#5b3a30'); for (const s of [-1, 1]) m.at(px, h + .3, s * 2.4, 0, () => { m.lathe(0, 0, 0, [[w * .74, 0], [w * .12, 2.1], [0, 2.3]], 4, SLATE, { smooth: false, turn: Math.PI / 4 }); m.cyl(0, 2, 0, .16, 1.4, '#c9bfa8', 5, 0); }); for (let y = 2.9; y < h - .7; y += 1.75) { const o = (y * 10 | 0) % 3 - 1; win(px - w * .22, y, 4.82, .8, 1.15, o); if (w > 2.8) win(px + w * .24, y + .2, 4.82, .8, 1.15, -o); } };
  m.at(x, D, z, Math.PI / 2, () => {
    turret(-9.2, 3.8, 10.4, P2); turret(-6, 2.6, 8.8, P); turret(9.3, 3.2, 9, P);
    m.box(1.5, 0, -1.6, 12.6, 6.6, 6.4, DK, { solid: true, ao: .8 }); m.box(1.5, 3.2, 3.2, 12.5, .3, 3.3, '#5b4a44', { under: true, solid: true }); m.box(1.5, 6.4, 1.6, 12.7, .35, 6.6, '#5b3a30', { under: true, solid: true }); for (const px of [-4.4, -.4, 3.6, 7.4]) m.box(px, 0, 4.7, .6, 6.5, .5, '#c4b58e');
    for (let k = 0; k < 26; k++) m.box(-4.4 + k * .47, 3.5, 4.75, .05, .85, .05, '#2b2320'); m.box(1.5, 4.35, 4.75, 12, .07, .09, '#2b2320');
    m.quad('flat', [-4.9, 6.75, 5.1], [7.9, 6.75, 5.1], [7.9, 9.4, 2.2], [-4.9, 9.4, 2.2], SLATE); m.quad('flat', [7.9, 6.75, -4.9], [-4.9, 6.75, -4.9], [-4.9, 9.4, -2.2], [7.9, 9.4, -2.2], SLATE); m.box(1.5, 9.2, 0, 12.8, .3, 4.6, '#7a3f30', { solid: true }); m.solid(1.5, 6.7, 0, 12.6, 1.4, 8.4); for (let k = 0; k < 4; k++) m.quad('flat', [-4.9, 7.2 + k * .6, 4.68 - k * .656], [7.9, 7.2 + k * .6, 4.68 - k * .656], [7.9, 7.28 + k * .6, 4.6 - k * .656], [-4.9, 7.28 + k * .6, 4.6 - k * .656], '#6d3527');
    ctx.board('HORROR', -1.4, 7.75, 5, 5.2, 1.35, { fg: '#e23b35', bg: '#3b1a1a', line: '#e23b35' }); ctx.board('HOTEL', 4.6, 7.75, 5, 4.3, 1.35, { fg: '#e23b35', bg: '#3b1a1a', line: '#e23b35' });
    for (const [px, py] of [[-2.4, .2], [1.6, .2], [5.5, .2], [-2.4, 3.7], [1.6, 3.7], [5.5, 3.7]]) { spot(m, px, py + 1.5, 1.66, .75, '#5b4a6a', 10); m.quad('flat', [px - .75, py, 1.66], [px + .75, py, 1.66], [px + .75, py + 1.5, 1.66], [px - .75, py + 1.5, 1.66], '#5b4a6a'); for (const s of [-1, 1]) spot(m, px + s * .2, py + 1.6, 1.7, .1, '#9ff08f', 6); }
    for (const py of [.33, 3.53]) for (const e of [2.75, 3.65]) m.box(1.5, py - .02, e, 12.4, .08, .1, '#9aa5aa'); // rails for the ghost train
    m.box(-9.2, 0, 4.9, 1.8, 2.7, .1, '#2b2320'); fence(m, [[-3.6, 6.4], [6.6, 6.4]], false, '#5b4a44');
  });
  ctx.ride({ id: 'hotel', cam: { yaw: -Math.PI / 2, up: .08, dist: 8.6 }, name: 'Horror Hotel', x, y: D, z, ry: Math.PI / 2, r: 11, h: 12 }, R => {
    const T = new Track([[-7, 3.6, 3.2], [-3, 3.6, 3.2], [1.5, 3.6, 3.2], [6, 3.6, 3.2], [9.6, 3.4, 2.6], [10, 2.4, -1], [6, 1.4, -2.6], [9, .6, 0], [9.4, .4, 2.8], [6, .36, 3.2], [1.5, .36, 3.2], [-3, .36, 3.2], [-7.4, .5, 2.6], [-8.6, 1.4, -1], [-6, 2.4, -2.8], [-8.6, 3.3, 0]], 240);
    const cars = [0, 1, 2].map(i => { const b = R.part(null, 0, -9, 0, g => { const c = [PLUM, '#3b6f4a', '#7a2f28'][i]; g.box(0, .1, 0, 1.25, .5, 1.9, c); g.box(0, .6, -.8, 1.25, .85, .2, c); for (const s of [-1, 1]) g.box(s * .58, .6, -.1, .1, .3, 1.5, shade(c, .7)); g.lathe(0, .62, 1, [[0, -.36], [.24, -.2], [.36, .1], [.3, .34], [0, .46]], 9, '#efe9d6'); for (const s of [-1, 1]) g.bead(s * .14, .7, 1.31, .09, DARK, 6); g.box(0, .36, 1.22, .3, .12, .1, DARK); rider(g, -.3, .55, -.3, 'up', .82); rider(g, .3, .55, -.3, 'bar', .82); }); R.seat(b, 0, 1.25, .95, { r: 1.4 }); return b; });
    const ghost = R.part(null, 1.6, 8, -1.6, g => { g.lathe(0, 0, 0, [[1, 0], [.8, 1], [.85, 1.7], [.7, 2.4], [.35, 2.8], [0, 2.9]], 10, '#f4fbff', { smooth: true }); for (const s of [-1, 1]) { g.bead(s * .28, 2.05, .74, .17, '#16181c', 7); g.beam([s * .7, 1.5, .2], [s * 1.25, 1.9, .75], .3, '#f4fbff'); } g.bead(0, 1.55, .84, .2, '#16181c', 7); }); let up = 0;
    return (dt, t) => { cars.forEach((b, i) => T.at(t * 2.1 + i * T.len / 3, b.position, b.quaternion)); const k = (t % 13) / 13, u = k > .7 && k < .95 ? S((k - .7) / .25 * Math.PI) : 0; if (u > 0 && !up) R.boo?.(); up = u > 0; ghost.position.y = 6.4 + Math.min(1, u * 1.6) * 3; ghost.rotation.y = S(t * 5) * .25; };
  });
}
function fantasia(m, ctx, x, z) {
  m.at(x, D, z, 0, () => { m.box(0, 0, 0, 12, .3, 8.6, '#7a4a9c', { top: '#c9a5dd', solid: true }); for (const s of [-1, 1]) for (const e of [-1, 1]) m.cyl(s * 5.7, .3, e * 4, .16, 3.4, YEL, 6); m.box(0, 3.6, 0, 12.6, .3, 9.2, '#c23a78', { top: '#a5afb4', under: true, solid: true });
    for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * Math.PI / 2, () => { const w = i % 2 ? 4.6 : 6.3, d = i % 2 ? 6.3 : 4.6; m.box(0, 3.7, d, w * 2, 1.5, .14, '#27408f'); m.box(0, 3.6, d + .02, w * 2, .14, .16, YEL); m.box(0, 5.14, d + .02, w * 2, .14, .16, PINK); for (let k = 0; k < (i % 2 ? 5 : 7); k++) { const px = -w + .9 + k * (w * 2 - 1.8) / (i % 2 ? 4 : 6); if (i % 2 || k < 1 || k > 5) star(m, px, 4.45, d + .1, .42, [YEL, PINK, '#8fe0d5', WHITE][k % 4]); } if (!(i % 2)) ctx.board('FANTASIA', 0, 4.45, d + .12, 6.6, 1.1, { fg: YEL, bg: '#c23a78', line: '#fff1cf' }); }); lamps(m, ctx, Array.from({ length: 13 }, (_, i) => [-6 + i, 3.55, 4.72])); });
  ctx.ride({ id: 'fantasia', cam: { up: .22, dist: 4.4 }, name: 'Fantasia', x, y: D + .3, z, r: 7, h: 5 }, R => {
    const base = R.part(null, 0, 0, 0, g => { const n = 28, P = (i, r) => { const a = i / n * TAU; return [S(a) * (4.2 + r), .5 + S(a * 2) * .25, C(a) * (2.5 + r)]; }; for (let i = 0; i < n; i++) { g.quad('f', P(i, -.55), P(i, .55), P(i + 1, .55), P(i + 1, -.55), '#4b5a60'); const a = P(i, .6), b = P(i + 1, .6); g.quad('f', [a[0], 0, a[2]], [b[0], 0, b[2]], b, a, i % 2 ? YEL : '#59b0a4'); } g.lathe(0, 0, 0, [[1.6, 0], [1.2, .9], [.5, 1.6], [.6, 2.2], [0, 2.8]], 9, (s, i) => [PINK, YEL, '#8fe0d5'][(s + i) % 3], { smooth: false }); });
    const L = Array.from({ length: 6 }, (_, i) => { const c = BRIGHT[i], b = R.part(null, 0, 0, 0, g => { g.box(0, .16, 0, .8, .4, 1.7, c); if (i % 3 === 0) { g.box(0, .56, .5, .76, .4, .5, '#9cc4cc'); g.beam([-.25, .75, .2], [-.25, .95, -.8], .08, WHITE); g.beam([.25, .75, .2], [.25, .95, -.8], .08, WHITE); } else if (i % 3 === 1) { g.box(0, .56, .62, .7, .16, .4, WHITE); g.box(0, .56, -.75, 1, .3, .12, WHITE); } else { g.at(0, .72, .55, 0, () => g.cyl(0, 0, 0, .14, .5, DARK, 7, .2)); g.box(0, .56, .4, .6, .2, .8, shade(c, .75)); } for (const s of [-1, 1]) for (const e of [-.5, .5]) g.bead(s * .42, .16, e, .18, DARK, 6); rider(g, 0, .5, -.3, i % 2 ? 'up' : 'bar', .6); }); R.seat(b, 0, 1, .55, { chase: true, r: 1.2 }); return b; });
    return (dt, t) => L.forEach((b, i) => { const a = t * .5 + i / 6 * TAU, n = a + .1, y = q => .5 + S(q * 2) * .25; b.position.set(S(a) * 4.2, y(a), C(a) * 2.5); b.lookAt(Z3.set(S(n) * 4.2, y(n), C(n) * 2.5).applyMatrix4(R.root.matrixWorld)); });
  });
}
const star = (m, x, y, z, r, c) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = a + TAU / 10, d = a - TAU / 10; m.quad('flat2', [x, y, z], [x + S(b) * r * .42, y + C(b) * r * .42, z], [x + S(a) * r, y + C(a) * r, z], [x + S(d) * r * .42, y + C(d) * r * .42, z], c); } };

/* ---------- Tracks ---------- */
function turbo(m, ctx, x, z) {
  const r = 4.1, zc = -3.6, yb = 1.3, loop = Array.from({ length: 11 }, (_, i) => { const f = (i + .5) / 11 * TAU; return [2.8 - 2.2 * (f / TAU), yb + r * (1 - C(f)), zc - r * S(f), [0, C(f), S(f)]]; });
  const T = new Track([[7, 1.3, 7], [7, 1.3, 2], [7, 1.3, -4], [6.6, 1.3, -9], [4.4, 1.3, -12.8], [.4, 1.3, -14.2], [-4, 1.4, -13.6], [-6.8, 1.7, -10.6], [-7.2, 2.7, -7], [-7.2, 6.7, 1], [-7.2, 10.1, 8], [-6.6, 10.8, 11.2], [-3.6, 10.7, 13.4], [.4, 10.3, 13], [2.7, 9.3, 9.8], [2.8, 5.7, 6.2], [2.8, 2.1, 3], [2.8, 1.3, .2], ...loop, [.6, 1.4, -7.6], [.2, 2.9, -10.8], [-1.4, 4.3, -12.2], [-3, 4.5, -9.6], [-3.2, 3.1, -4], [-3.2, 3.9, 2], [-3, 2.7, 7.4], [-.8, 2.3, 11.6], [3.2, 1.8, 12.6], [6.3, 1.4, 10.6]], 560, 1.9);
  const lap = new Lap(T, { cars: 5, gap: 1.75, lift: [T.knot[8] - 1, T.knot[11]], brake: [T.knot[T.knot.length - 3], T.knot[1]], stop: T.knot[2] + 3, wait: 3 });
  m.at(x, D, z, 0, () => {
    T.draw(m, { colour: '#2f74b5', gauge: .48, rail: .13, step: 5, every: 4, leg: YEL, spine: '#255f98', clear: (a, b, c) => !(a > 5.5 && b < 2 && c < 8 && c > -9) && !(b > 8 && Math.abs(a - 1.7) < 2 && c < 1) });
    for (let i = 0; i <= 20; i++) { const a = Math.PI * 1.13 * (i / 20 - .5), b = Math.PI * 1.13 * ((i + 1) / 20 - .5), q = (t, k) => [k, Math.max(0, 5.4 + C(t) * 5.7), zc + S(t) * 5.1]; if (i < 20) for (const k of [1, 2.4]) m.beam(q(a, k), q(b, k), .42, YEL); if (i % 2 === 0) { m.beam(q(a, 1), q(a, 2.4), .16, '#d9a51f'); ctx.bulb(m.pt([1.7, q(a, 0)[1] * 1.02 + .2, q(a, 0)[2]])); } } // the big yellow arch
    for (let k = 0; k < 6; k++) m.beam([-7.75, 2.9 + k * 1.2, -6.4 + k * 2.4], [-6.65, 2.9 + k * 1.2, -6.4 + k * 2.4], .12, YEL); for (const [a, b] of [[[-7.2, 0, -2], [-7.2, 4.6, 0]], [[-7.2, 0, 4], [-7.2, 7.6, 6]], [[-3.6, 0, 13], [-7.2, 6, 9]], [[2.7, 0, 12], [2.7, 8, 9]]]) m.beam(a, b, .22, YEL);
    m.box(6.9, 0, -1, 4.4, 1, 15, '#27408f', { top: '#8a939a' }); m.solid(8.4, 0, -1, 1.6, 1, 15); for (const px of [5, 8.8]) for (const pz of [-7.6, -1, 5.6]) m.cyl(px, 1, pz, .13, 3.4, YEL, 6); m.box(6.9, 4.4, -1, 5.4, .8, 15.6, STEEL, { top: '#9aa5aa', under: true, solid: true }); for (const y of [4.55, 4.85]) m.box(6.9, y, -1, 5.46, .1, 15.66, '#2f74b5', { ao: 1 }); m.at(0, 0, 0, Math.PI / 2, () => ctx.board('TURBO COASTER', 1, 5.6, 9.7, 8.4, 1.3, { fg: YEL, bg: '#1b2a63', line: YEL }));
    m.at(1.7, 0, zc, Math.PI, () => { m.beam([0, 10.6, 0], [0, 11.6, 0], .2, YEL); }); m.at(1.7, 12.2, zc, Math.PI / 2, () => ctx.board('TURBO', 0, 0, 0, 4.4, 1.2, { fg: '#fffaf0', bg: '#1b2a63', line: '#8fc0ff' })); fence(m, [[8.9, 8], [8.9, 14.6], [-8, 14.6]], false); fence(m, [[-8, -15], [8.9, -15], [8.9, -9]], false);
  });
  ctx.ride({ id: 'turbo', cam: { up: .3, dist: 6.4 }, name: 'Turbo Coaster', x, y: D, z, r: 16, h: 13, lap }, R => {
    const cars = Array.from({ length: 5 }, (_, i) => { const c = i % 2 ? '#2f74b5' : YEL, b = R.part(null, 0, 0, 0, g => { g.box(0, .08, 0, .9, .16, 1.5, DARK); loft(g, i ? [[-.78, .5, .52, .36], [0, .46, .56, .34], [.7, .42, .5, .28]] : [[-.78, .5, .52, .36], [0, .46, .56, .34], [.7, .4, .48, .26], [1.25, .3, .2, .12]], c, 8); g.box(0, .62, -.62, .9, .62, .14, '#222831'); g.box(0, .5, .74, 1.02, .1, .1, i % 2 ? YEL : '#2f74b5'); for (const s of [-1, 1]) g.beam([s * .5, .8, -.6], [s * .5, .74, .5], .07, i % 2 ? YEL : '#2f74b5'); g.beam([-.42, .92, .16], [.42, .92, .16], .07, STEEL); rider(g, -.24, .5, -.32, i % 3 ? 'up' : 'bar', .78); rider(g, .24, .5, -.32, i % 2 ? 'up' : 'bar', .78); }); R.seat(b, 0, i ? 1.62 : 1, i ? -.62 : .75, { chase: true, r: 1.7 }); return b; });
    return (dt, t) => { const s = lap.at(t); for (let i = 0; i < 5; i++) T.at(s - i * 1.75, cars[i].position, cars[i].quaternion); R.speed = lap.v; const u = T.wrap(s); R.swing = u > T.knot[15] - 1 && u < T.knot[29] + 5 ? -1.2 : 0; if (lap.dropped(t, 0)) R.cry?.(1.2, cars[1]); };
  });
}
function mouse(m, ctx, x, z) {
  const T = new Track([[8, 1, -7], [0, 1, -7], [-7, 1, -7], [-11.5, 1.1, -5.5], [-13.4, 1.2, -1], [-13.2, 1.3, 4], [-11, 1.6, 7.3], [-7, 2.8, 7.6], [0, 5.6, 7.6], [7, 8.4, 7.6], [10.8, 9.2, 7.4], [13, 9.2, 6.4], [12.6, 9.1, 4.9], [10, 9, 4.4], [0, 8.9, 4.4], [-9, 8.8, 4.4], [-11.6, 8.8, 3.6], [-11.6, 8.7, 2.2], [-9, 8.6, 1.4], [0, 8.5, 1.4], [9, 8.4, 1.4], [11.6, 8.4, .6], [11.6, 8.3, -.8], [9, 8.2, -1.6], [0, 8, -1.6], [-9, 7.9, -1.6], [-11.6, 7.9, -2.4], [-11.6, 7.8, -3.8], [-9, 7.6, -4.6], [-4, 6.4, -4.6], [1, 3.6, -4.6], [6, 4.4, -4.6], [10, 4.6, -4.4], [12.4, 4.5, -3.4], [12.4, 4.4, -1.8], [9.6, 4.2, -.8], [2, 2.8, -.4], [-5, 4, -.2], [-10, 3.9, .2], [-11.6, 3.8, 1.2], [-11.4, 3.6, 2.8], [-8.6, 3.4, 3.6], [0, 2.2, 3.8], [7, 3, 3.8], [11, 2.6, 3], [13.4, 2.1, 0], [13.4, 1.6, -4], [11.6, 1.2, -6.6]], 620, .15);
  const lap = new Lap(T, { cars: 1, lift: [T.knot[6], T.knot[10]], brake: [T.knot[T.knot.length - 2], T.knot[2]], stop: T.knot[1], wait: 2, min: 3.4, drag: .012, liftV: 3 });
  m.at(x, D, z, 0, () => {
    T.draw(m, { colour: '#c9a24a', gauge: .42, rail: .12, step: 5, tie: '#a8843a' }); // cream steel frame underneath
    for (const px of [-10, -3.4, 3.4, 10]) { for (const pz of [6, 3, 0, -3.1, -5.8]) m.cyl(px, 0, pz, .14, pz > 5 ? Math.max(1, (px + 14) * .4) : pz < -5 ? (px < -5 ? 7.4 : 3.2) : 8, '#e9e4d3', 5); m.beam([px, 7.6, 6], [px, 7.6, -5.8], .15, '#e9e4d3'); if (px !== 10) for (const pz of [6, -5.8]) m.beam([px, 1, pz], [px + 6.6, pz > 0 ? 5 : 3, pz], .1, '#e9e4d3'); m.beam([px, 1, -3.1], [px, 7.6, 3], .1, '#e9e4d3'); m.beam([px, 7.6, -3.1], [px, 1, 3], .1, '#e9e4d3'); }
    m.box(1, 0, -7.2, 12, .8, 2.6, '#7a4a9c', { top: '#8a939a' }); for (const px of [-4.4, 1, 6.4]) m.cyl(px, .8, -8.2, .12, 3, YEL, 6); m.box(1, 3.7, -7.4, 12.6, .3, 3, PLUM, { top: '#b39cc9', under: true, solid: true }); m.at(1, 0, -9, Math.PI, () => { ctx.board('CRAZY MOUSE', 0, 4.7, 0, 7.4, 1.4, { fg: YEL, bg: '#c23a78', line: '#fff1cf' }); mouseFace(m, -4.9, 4.9, .1, 1); mouseFace(m, 4.9, 4.9, .1, 1); }); fence(m, [[-5.4, -9.2], [-14.4, -9.2], [-14.4, 9]], false); fence(m, [[7.6, -9.2], [14.6, -9.2], [14.6, 9]], false);
    [[-13, 8.6, RED], [-4, 8.6, YEL], [5, 8.6, '#3f8fc0'], [13.4, 8.6, PINK]].forEach(([px, pz, c]) => { m.cyl(px, 0, pz, .07, 11, WHITE, 4); m.quad('flat2', [px, 8, pz], [px + 1.1, 8.2, pz], [px + 1.1, 10.6, pz], [px, 10.9, pz], c); });
  });
  ctx.ride({ id: 'mouse', cam: { up: .34, dist: 6 }, name: 'Crazy Mouse', x, y: D, z, r: 17, h: 11, lap }, R => {
    const n = 5, cars = Array.from({ length: n }, (_, i) => { const c = ['#3f8fc0', PINK, '#59b0a4', ORANGE, '#7f6fb5'][i], b = R.part(null, 0, 0, 0, g => { g.box(0, .06, 0, .7, .2, .9, DARK); g.lathe(0, .24, 0, [[.6, 0], [.98, .22], [1, .5], [.88, .52], [.8, .3], [0, .22]], 14, (s, k) => k > 1 ? '#3b3140' : c); mouseFace(g, 0, .82, .82, .62, c); g.beam([0, .4, -.95], [0, .7, -1.35], .09, PINK); g.beam([0, .7, -1.33], [.2, 1.05, -1.5], .08, PINK); rider(g, -.3, .45, -.3, 'up', .76); rider(g, .32, .45, -.3, i % 2 ? 'bar' : 'up', .76); }); R.seat(b, 0, 1.55, .6, { r: 1.6, spin: i, chase: true }); return { b, a: 0, w: 0 }; });
    return (dt, t) => cars.forEach((c, i) => { const T0 = t + i * lap.T / n, s = lap.at(T0), st = R.input?.seat.spin === i ? R.input.x * 8 : 0; T.at(s, c.b.position, Q3); const u = T.wrap(s), free = u > T.knot[11] && u < T.knot[T.knot.length - 2]; if (free) c.w += (T.turn(s) * lap.v * 1.6 + st - c.w * .5) * dt; else { c.w *= 1 - dt * 3; c.a += Math.atan2(S(-c.a), C(-c.a)) * dt * 3; } c.a += c.w * dt; c.b.quaternion.copy(Q3).multiply(AXQ.setFromAxisAngle(UP, c.a)); c.b.position.y += .05; if (lap.dropped(T0, i)) R.cry?.(.9, c.b); });
  });
}
const AXQ = new THREE.Quaternion();
function mouseFace(g, x, y, z, k, c = '#b9b4ab') { // our own daft mouse
  spot(g, x, y, z + .01, .5 * k, c, 12, .9); for (const s of [-1, 1]) { spot(g, x + s * .46 * k, y + .46 * k, z, .3 * k, c, 9); spot(g, x + s * .46 * k, y + .46 * k, z + .02, .18 * k, '#f7b9c9', 8); spot(g, x + s * .17 * k, y + .12 * k, z + .04, .15 * k, WHITE, 8); spot(g, x + s * .12 * k, y + .1 * k, z + .06, .07 * k, DARK, 6); g.quad('flat2', [x + s * .1 * k, y - .12 * k, z + .05], [x + s * .62 * k, y - .02 * k, z + .05], [x + s * .62 * k, y + .01 * k, z + .05], [x + s * .1 * k, y - .09 * k, z + .05], DARK); } spot(g, x, y - .08 * k, z + .06, .1 * k, '#e8557f', 7); g.quad('flat2', [x - .1 * k, y - .4 * k, z + .05], [x + .1 * k, y - .4 * k, z + .05], [x + .1 * k, y - .22 * k, z + .05], [x - .1 * k, y - .22 * k, z + .05], WHITE);
}
function flume(m, ctx, x, z) {
  const T = new Track([[-4.8, 1, 9], [-4.8, 1, 2], [-4.8, 1, -6], [-4.6, 1, -10.5], [-2.6, 1, -14], [.2, 1, -15.2], [3, 1, -13.8], [4.7, 1, -10], [4.8, 1.4, -6], [4.8, 3.4, 1], [4.8, 5.2, 7.6], [4.6, 5.6, 10.6], [3.2, 5.6, 12.6], [1.5, 5.5, 11], [1.3, 5.7, 7], [1.3, 7.6, 0], [1.3, 9.3, -6], [1.1, 9.6, -9], [-.2, 9.6, -11], [-1.7, 9.5, -9.4], [-1.8, 8.8, -6.4], [-1.8, 4.6, -1], [-1.8, 1.1, 3.6], [-1.8, .95, 7], [-2.4, .95, 11.2], [-3.5, 1, 12.6], [-4.6, 1, 11.4]], 420, .2);
  const K = T.knot, lap = new Lap(T, { cars: 1, lift: [K[8], K[10]], lift2: [K[14], K[16]], liftV: 2.2, min: 2.3, brake: [K[22] + .5, K[7]], slow: 2.4, drag: .01, stop: K[1], wait: 2.5 }), lifts = s => (s > K[8] - .5 && s < K[10] + .5) || (s > K[14] - .5 && s < K[16] + .5);
  m.at(x, D, z, 0, () => {
    const st = 4, foam = i => { const s = i / T.n * T.len; return s > K[22] - 1 && s < K[23] + 1; }; for (let i = 0; i < T.n; i += st) { const O = (k, a, b) => T.off(i + k, a, b), s = i / T.n * T.len, water = lifts(s) ? '#3b4148' : foam(i) ? '#eafcff' : i % 8 ? '#4fb8d8' : '#6fcbe6'; m.quad('flat', O(0, .72, .22), O(st, .72, .22), O(st, -.72, .22), O(0, -.72, .22), water); for (const e of [-1, 1]) { const o = e * .75, c = i % 8 ? '#dfe8ec' : '#cfdce2'; m.quad('flat2', O(0, o, -.3), O(st, o, -.3), O(st, o * 1.1, .62), O(0, o * 1.1, .62), c); m.quad('flat2', O(0, o * 1.1, .62), O(st, o * 1.1, .62), O(st, o * 1.24, .62), O(0, o * 1.24, .62), '#2f8fc8'); } m.quad('flat2', O(0, -.75, -.3), O(st, -.75, -.3), O(st, .75, -.3), O(0, .75, -.3), '#a9bcc4'); }
    for (let i = 0; i < T.n; i += 16) { const p = T.off(i, 0, -.35); if (p[1] > 1.6 && Math.abs(T.t[i].y) < .8) for (const e of [-1, 1]) { const q = T.off(i, e * .8, -.3); m.beam(q, [q[0] + e * .15, 0, q[2]], .17, '#8fa9b5'); if (p[1] > 4) m.beam([q[0], p[1] - .3, q[2]], [2 * p[0] - q[0], p[1] - 3, 2 * p[2] - q[2]], .1, '#8fa9b5'); } }
    m.box(-1.8, .02, 6, 4.4, .5, 7.4, '#2f8fc8', { top: '#7fd3ea' }); // splash pool
    m.box(-6.1, 0, -1.5, 1.2, .9, 10, '#8a6a4c'); for (const pz of [-6, -1.5, 3]) { m.cyl(-6.3, .9, pz, .12, 3, '#2f74b5', 6); m.cyl(-3.4, .4, pz, .12, 3.4, '#2f74b5', 6); } for (let k = 0; k < 8; k++) m.quad('flat2', [-6.9, 3.75, -6.8 + k * 1.35], [-2.9, 4.2, -6.8 + k * 1.35], [-2.9, 4.2, -5.45 + k * 1.35], [-6.9, 3.75, -5.45 + k * 1.35], k % 2 ? WHITE : '#2f74b5'); m.solid(-4.9, 3.6, -1.4, 4, .5, 10.6);
    m.at(-6.95, 0, -1.4, -Math.PI / 2, () => ctx.board('WILD RIVER', 0, 4.9, 0, 6.6, 1.3, { fg: '#fffaf0', bg: '#1f6a4a', line: '#8fe0a0' })); for (const [px, pz, s] of [[5.9, -14, .55], [-5.8, 14.6, .5], [5.9, 14.4, .6]]) m.at(px, 0, pz, 0, () => { m.cyl(0, 0, 0, .2, 1, '#6d5442', 5); for (let k = 0; k < 3; k++) m.cyl(0, .8 + k * 1.1, 0, 1.3 - k * .32, 1.6, k % 2 ? '#3f8f5a' : '#4b9c63', 7, 0); });
    fence(m, [[-7, 4], [-7, 15.6], [6.6, 15.6]], false, '#c9a878'); fence(m, [[-7, -7], [-7, -16.6], [6.6, -16.6]], false, '#c9a878');
  });
  ctx.ride({ id: 'flume', cam: { up: .32, dist: 6.4 }, name: 'Wild River', x, y: D, z, r: 16, h: 12, lap }, R => {
    const n = 5, logs = Array.from({ length: n }, (_, i) => { const b = R.part(null, 0, 0, 0, g => { const bark = (k, s) => s % 2 ? '#5b3f2c' : '#6d4c34'; loft(g, [[-1.45, .5, .5, .34], [-.8, .42, .6, .36], [.7, .42, .6, .36], [1.4, .46, .52, .36]], bark, 9, false); for (const [zz, f] of [[1.42, 1], [-1.47, -1]]) { spot(g, 0, .47, zz, .5, '#e3bd6a', 10, .7); spot(g, 0, .47, zz + f * .02, .28, '#cda04a', 9, .7); } g.box(0, .5, -.1, .8, .3, 2.1, '#33251c'); for (const pz of [-.75, .02, .75]) { g.box(0, .8, pz - .32, .7, .3, .1, '#2b2320'); if ((i + pz * 4 | 0) % 3 !== 2) rider(g, 0, .62, pz - .08, pz < 0 ? 'bar' : 'up', .8); } }); R.seat(b, 0, 1.15, 1.3, { chase: true, r: 1.7 }); return b; }), wet = [];
    return (dt, t) => logs.forEach((b, i) => { const T0 = t + i * lap.T / n, s = lap.at(T0); T.at(s, b.position, b.quaternion); const u = T.wrap(s); b.position.y += .16 + (lifts(u) ? 0 : S(t * 2.4 + i) * .03); if (lap.dropped(T0, i)) R.cry?.(1, b); const w = u > K[22] - .6 && u < K[23]; if (w && !wet[i]) R.soak?.(b); wet[i] = w; });
  });
}

/* ---------- Put it all together ---------- */
export function pier(m, ctx) {
  m.zone('pier', () => {
    deck(m, ctx); neck(m, ctx); dome(m, ctx);
    airrace(m, ctx, -9, 124.6); carousel(m, ctx, -25.2, 130.6); fantasia(m, ctx, 15.4, 125); dragonfly(m, ctx, 29.4, 136.6); cups(m, ctx, -8.4, 139.4); helter(m, ctx, -31, 144.6); submarine(m, ctx, 18.6, 141.2); galaxia(m, ctx, -14.6, 152.8); balloons(m, ctx, 30.6, 149);
    hotel(m, ctx, -31, 162.8); skysurge(m, ctx, -14, 169.2); pirate(m, ctx, 31.6, 164); dodgems(m, ctx, -5.8, 192.5); twister(m, ctx, 13.2, 192.4); turbo(m, ctx, -27.4, 191.4); flume(m, ctx, 29.8, 193.4); waltzer(m, ctx, -22.6, 214.4); mouse(m, ctx, 2.4, 212.6);
    kiosk(m, ctx, 9.2, 151.2, PINK, 'CANDY FLOSS', Math.PI); kiosk(m, ctx, -11.4, 180.4, '#59b0a4', 'ICES'); kiosk(m, ctx, 24.5, 175.6, ORANGE, 'HOT DOGS', -Math.PI / 2);
    for (const [bx, bz, ry] of [[6.6, 133, -1.57], [6.6, 137, -1.57], [22.2, 153, 1.57], [22.2, 158, 1.57], [-17, 176.4, Math.PI], [-2, 184.9, Math.PI], [8, 184.9, Math.PI]]) m.at(bx, D, bz, ry, () => { m.box(0, .4, 0, 1.9, .08, .5, '#c39a6b', { ao: 1 }); m.box(0, .55, -.26, 1.9, .5, .07, '#c39a6b'); for (const s of [-1, 1]) m.box(s * .8, 0, 0, .1, .42, .5, '#2f6f68'); });
    for (const [lx, lz] of [[-2.2, 146.4], [5.4, 146.4], [-22.6, 176], [23.6, 183], [-17, 200.8], [21.4, 202], [-2, 203]]) m.at(lx, D, lz, 0, () => { m.cyl(0, 0, 0, .22, .8, TURQ, 6, .14); m.cyl(0, .8, 0, .09, 4, TURQ, 5, .07); m.box(0, 4.6, 0, 1.5, .1, .1, TURQ); for (const s of [-.7, .7]) m.lathe(s, 3.95, 0, [[.1, 0], [.24, .35], [.08, .65], [0, .75]], 6, '#fff3c4', { smooth: false, mat: 'glow' }); });
  });
  ctx.music = [-25, 8, 130.6];
}
// Where people stroll on the wide end: between the rides, never through them.
export const pierPaths = [
  [-6.95, 6, -6.95, 110, 3, D], [6.95, 6, 6.95, 110, 3, D], [0, 8, 0, 54, 2, D], [3, 104, 3, 148, 4, D], [-17.4, 118, -17.4, 145, 2, D], [-22.4, 152, -22.4, 174, 2.4, D], [-5.6, 152, -5.6, 179, 1.6, D],
  [-17, 183, 21, 183, 4, D], [23.9, 146, 23.9, 172, 1.8, D], [5, 148.2, 21, 148.2, 2, D], [21.4, 185, 21.4, 200, 1, D], [-13, 201.4, 19, 201.4, 1.6, D], [3.9, 186, 3.9, 199, 1, D], [-10, 223.9, 17, 223.9, 1.2, D], [-16.4, 186, -16.4, 204, 1.2, D]
];
export const pierHead = HEAD;
