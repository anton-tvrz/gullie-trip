// Builds low-poly scenery. Everything static is packed into a few big meshes per
// map square, which keeps the phone's draw calls low.
import * as THREE from 'three';

const tmp = new THREE.Color(), cache = new Map();
export function rgb(hex) {
  let c = cache.get(hex);
  if (!c) { tmp.set(hex); c = [tmp.r, tmp.g, tmp.b]; cache.set(hex, c); }
  return c;
}
export function shade(hex, k) {
  const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString();
}

export class Mesher {
  constructor(cell = 160) {
    this.cell = cell; this.buckets = new Map(); this.solids = [];
    this.tx = this.ty = this.tz = 0; this.ry = 0; this.c = 1; this.s = 0;
  }
  // Run fn with a local origin at x,y,z turned by ry.
  at(x, y, z, ry, fn) {
    const o = [this.tx, this.ty, this.tz, this.ry];
    const p = this.pt([x, y, z]);
    this.set(p[0], p[1], p[2], this.ry + (this.over ? -ry : ry)); fn(this); this.set(...o); return this;
  }
  set(x, y, z, ry) { this.tx = x; this.ty = y; this.tz = z; this.ry = ry; this.c = Math.cos(ry); this.s = Math.sin(ry); }
  // Everything fn draws at x, y, z comes out upside down, turned over like a page.
  turnOver(x, y, z, fn) { return this.at(x, y, z, 0, () => { this.over = !this.over; fn(this); this.over = !this.over; }); }
  pt(p) { const k = this.over ? -1 : 1, x = p[0] * k; return [this.tx + x * this.c + p[2] * this.s, this.ty + p[1] * k, this.tz - x * this.s + p[2] * this.c]; }
  bucket(mat, x, z) {
    if (this.only) mat = this.only; else if (this.swap) mat = this.swap[mat] || mat;
    const k = mat + '|' + (this.tag || '') + '|' + (this.pin || (this.cell > 1e5 ? 'one' : Math.floor(x / this.cell) + '|' + Math.floor(z / this.cell)));
    let b = this.buckets.get(k);
    if (!b) this.buckets.set(k, b = { mat, tag: this.tag, p: [], n: [], c: [], u: [] });
    return b;
  }
  // Indoors: the same colours, lit as if the lamps were on.
  indoors(fn) { this.swap = { flat: 'room', flat2: 'room' }; fn(this); this.swap = null; }
  // Things that are only out by day, such as towels: kept apart so they can be hidden
  byDay(fn) { this.tag = 'day'; fn(this); this.tag = null; return this; }
  // Keep everything fn draws in one batch per material, however many map squares it crosses.
  zone(name, fn) { const o = this.pin; this.pin = name; fn(this); this.pin = o; return this; }
  // a b c d run anticlockwise seen from the front. cols: one colour or one per corner.
  quad(mat, a, b, c, d, col, uv, dark = 1, norms) {
    a = this.pt(a); b = this.pt(b); c = this.pt(c); d = this.pt(d);
    const bk = this.bucket(mat, this.tx, this.tz);
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    let l = Math.hypot(...n);
    if (l < 1e-9) {
      const e3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      n = X(e1, e3); l = Math.hypot(...n); if (l < 1e-9) { n = X(e3, e2); l = Math.hypot(...n) || 1; }
    }
    n = [n[0] / l, n[1] / l, n[2] / l];
    const k = rgb(col), lo = [k[0] * dark, k[1] * dark, k[2] * dark];
    const P = [a, b, c, a, c, d], K = [lo, lo, k, lo, k, k], I = [0, 1, 2, 0, 2, 3];
    const U = uv || [0, 0, 1, 0, 1, 1, 0, 1], same = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-6;
    const from = same(a, b) || same(b, c) ? 3 : 0, to = same(c, d) || same(d, a) ? 3 : 6; // a corner used twice means half of it is empty
    for (let i = from; i < to; i++) {
      bk.p.push(...P[i]); bk.c.push(...K[i]); bk.u.push(U[I[i] * 2], U[I[i] * 2 + 1]);
      if (norms) { const m = norms[I[i]], k = this.over ? -1 : 1; bk.n.push(m[0] * k * this.c + m[2] * this.s, m[1] * k, -m[0] * k * this.s + m[2] * this.c); }
      else bk.n.push(...n);
    }
  }
  // y is the bottom of the box.
  box(x, y, z, w, h, d, col, o = {}) {
    if (o.ry) { const ry = o.ry; return this.at(x, y, z, ry, () => this.box(0, 0, 0, w, h, d, col, { ...o, ry: 0 })); }
    const X = w / 2, Z = d / 2, x0 = x - X, x1 = x + X, y1 = y + h, z0 = z - Z, z1 = z + Z, k = o.ao ?? 0.8, m = o.mat || 'flat';
    this.quad(m, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, null, k);
    this.quad(m, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col, null, k);
    this.quad(m, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col, null, k);
    this.quad(m, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col, null, k);
    this.quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.top || col);
    if (o.under) this.quad(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], shade(col, 0.6));
    if (o.solid) this.solid(x, y, z, w, h, d);
    return this;
  }
  // Four textured walls. bay and floor are the size of one window tile in metres.
  walls(mat, x, y, z, w, h, d, col, bay = 3, floor = 3, dark = 0.85) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    const u = Math.max(1, Math.round(w / bay)), v = Math.max(1, Math.round(h / floor)), t = Math.max(1, Math.round(d / bay));
    const o = mat === 'facade' ? Math.floor(Math.abs(Math.sin(this.tx * 12.9 + this.tz * 78.2 + x) * 997)) : 0, f = n => { const k = o + n, j = o % 31; return [o, j, k, j, k, v + j, o, v + j]; }; // start the pattern somewhere different on each wall: it looks the same by day, and lights different windows at night
    this.quad(mat, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, f(u), dark);
    this.quad(mat, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col, f(u), dark);
    this.quad(mat, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col, f(t), dark);
    this.quad(mat, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col, f(t), dark);
  }
  // Curved window front, bulging towards +z.
  bow(mat, x, y, z, w, h, depth, col, floor = 3) {
    const n = 5, v = Math.max(1, Math.round(h / floor)), P = [], q = mat === 'facade' ? Math.floor(Math.abs(Math.sin(this.tx * 7.7 + this.tz * 31.3 + x) * 997)) : 0;
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; P.push([x - Math.cos(a) * w / 2, z + Math.sin(a) * depth]); }
    for (let i = 0; i < n; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], win = i > 0 && i < n - 1;
      this.quad(win ? mat : 'flat', [ax, y, az], [bx, y, bz], [bx, y + h, bz], [ax, y + h, az], col, [q + i, 0, q + i + 1, 0, q + i + 1, v, q + i, v], 0.85);
      this.quad('flat', [ax, y + h, az], [bx, y + h, bz], [x, y + h, z], [x, y + h, z], shade(col, 0.9));
    }
  }
  // Spin a [radius, height] outline. sides also works as a polygon count.
  lathe(x, y, z, prof, seg, col, o = {}) {
    const smooth = o.smooth ?? seg > 9, off = o.turn || 0;
    const N = prof.map((p, i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
      const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l];
    });
    for (let s = 0; s < seg; s++) {
      const a0 = off + s / seg * Math.PI * 2, a1 = off + (s + 1) / seg * Math.PI * 2;
      const s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1);
      for (let i = 0; i < prof.length - 1; i++) {
        const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
        const cc = typeof col === 'function' ? col(s, i) : col;
        const nn = smooth && [[s0 * N[i][0], N[i][1], c0 * N[i][0]], [s1 * N[i][0], N[i][1], c1 * N[i][0]], [s1 * N[i + 1][0], N[i + 1][1], c1 * N[i + 1][0]], [s0 * N[i + 1][0], N[i + 1][1], c0 * N[i + 1][0]]];
        this.quad(o.mat || 'flat', [x + s0 * r0, y + y0, z + c0 * r0], [x + s1 * r0, y + y0, z + c1 * r0], [x + s1 * r1, y + y1, z + c1 * r1], [x + s0 * r1, y + y1, z + c0 * r1], cc, o.uv && [s, y0 / o.uv, s + 1, y0 / o.uv, s + 1, y1 / o.uv, s, y1 / o.uv], o.dark ?? 1, nn || null);
      }
    }
    return this;
  }
  cyl(x, y, z, r, h, col, seg = 8, r2 = r, o = {}) {
    this.lathe(x, y, z, r2 > 0.001 ? [[r, 0], [r2, h], [0, h]] : [[r, 0], [0, h]], seg, col, { smooth: false, ...o });
    if (o.solid) this.solidCyl(x, y, z, Math.max(r, r2), h);
    return this;
  }
  ball(x, y, z, r, col, seg = 10, sy = 1) {
    const p = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + Math.PI * i / 6; p.push([Math.cos(a) * r, Math.sin(a) * r * sy]); }
    return this.lathe(x, y, z, p, seg, col, { smooth: true });
  }
  // A small round thing with very few triangles: eyes, bulbs, knobs.
  bead(x, y, z, r, col, seg = 5) { return this.lathe(x, y, z, [[0, -r], [r, 0], [0, r]], seg, col, { smooth: true }); }
  beam(a, b, t, col) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d.forEach((v, i) => d[i] = v / l);
    const up = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let u = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]];
    const ul = Math.hypot(...u); u = u.map(v => v / ul * t / 2);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const K = [[1, 1], [-1, 1], [-1, -1], [1, -1]], P = (o, i) => o.map((c, j) => c + u[j] * K[i][0] + v[j] * K[i][1]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad('flat', P(a, i), P(a, j), P(b, j), P(b, i), col); }
  }
  // Pitched roof with the ridge along local x.
  gable(x, y, z, w, h, d, col, wall) {
    const X = w / 2, Z = d / 2;
    this.quad('flat', [x - X, y, z + Z], [x + X, y, z + Z], [x + X, y + h, z], [x - X, y + h, z], col);
    this.quad('flat', [x + X, y, z - Z], [x - X, y, z - Z], [x - X, y + h, z], [x + X, y + h, z], col);
    this.quad('flat', [x + X, y, z + Z], [x + X, y, z - Z], [x + X, y + h, z], [x + X, y + h, z], wall || col);
    this.quad('flat', [x - X, y, z - Z], [x - X, y, z + Z], [x - X, y + h, z], [x - X, y + h, z], wall || col);
  }
  flat(x0, z0, x1, z1, y, col, mat = 'ground', tile = 4) {
    // Split so that each piece lands in its own map square.
    const step = this.cell; for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
      const X = Math.min(x + step, x1), Z = Math.min(z + step, z1), cx = (x + X) / 2, cz = (z + Z) / 2;
      this.at(cx, y, cz, 0, () => this.quad(mat, [x - cx, 0, Z - cz], [X - cx, 0, Z - cz], [X - cx, 0, z - cz], [x - cx, 0, z - cz], col, [x / tile, -Z / tile, X / tile, -Z / tile, X / tile, -z / tile, x / tile, -z / tile]));
    }
  }
  tree(x, y, z, s, col = '#5f8f3e') {
    this.cyl(x, y, z, 0.35 * s, 3 * s, '#6d5442', 5, 0.22 * s);
    [[0, 5, 0, 2.6], [1.4, 4, 0.8, 1.9], [-1.3, 4.3, -0.7, 2], [0.2, 4, -1.6, 1.7]].forEach(([a, b, c, r], i) =>
      this.lathe(x + a * s, y + b * s, z + c * s, [[0, -r * s], [r * 0.8 * s, -r * 0.55 * s], [r * s, 0.1 * s], [r * 0.7 * s, r * 0.65 * s], [0, r * s]], 6, i % 2 ? col : shade(col, 1.18), { smooth: false, turn: i }));
  }
  // Invisible walls for the physics engine, in the same local space.
  solid(x, y, z, w, h, d, ry = 0) { const p = this.pt([x, y + h / 2, z]); this.solids.push({ t: 'box', p, h: [w / 2, h / 2, d / 2], ry: this.ry + (this.over ? -ry : ry) }); return this; }
  solidCyl(x, y, z, r, h) { const p = this.pt([x, y + h / 2, z]); this.solids.push({ t: 'cyl', p, r, hh: h / 2 }); return this; }
  solidBall(x, y, z, r) { this.solids.push({ t: 'ball', p: this.pt([x, y, z]), r }); return this; }

  meshes(materials) {
    const out = [];
    for (const b of this.buckets.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, materials[b.mat]); m.userData.mat = b.mat; m.userData.tag = b.tag; out.push(m);
    }
    this.buckets.clear(); return out;
  }
  group(materials) { const g = new THREE.Group(); this.meshes(materials).forEach(m => { m.castShadow = true; g.add(m); }); return g; }
}

// One geometry from a drawing function, for things that move or repeat.
export function shape(fn) {
  const m = new Mesher(1e6); m.only = 'one'; fn(m); return m.meshes({ one: null })[0].geometry;
}

export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
