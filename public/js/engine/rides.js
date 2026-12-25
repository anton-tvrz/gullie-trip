// Fairground rides. Each one is a single mesh with a skeleton inside it, so it costs one draw call
// however many parts move. The gull can land on any seat and is then carried round, loops included.
import * as THREE from 'three';
import { Mesher, rng } from './mesher.js';

const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;

export class Ride {
  // o: id, name, x, y, z, ry, r (reach from the middle), h (height)
  // cam: how to film a gull on it. yaw: 'in' (from outside, looking at the middle), 'seat' (over its shoulder) or a direction; up and dist: how high and far back
  constructor(o) {
    Object.assign(this, { r: 7, h: 8, ry: 0 }, o); this.root = new THREE.Object3D(); this.root.position.set(o.x, o.y, o.z); this.root.rotation.y = this.ry;
    this.pen = new Mesher(1e6); this.pen.only = 'one'; this.bones = []; this.skin = []; this.seats = []; this.input = null;
  }
  // A moving part. fn draws it round its own pivot; the object that comes back is what you turn and move.
  part(parent, x, y, z, fn) {
    const b = new THREE.Bone(), count = () => { const k = this.pen.buckets.get('one|one'); return k ? k.p.length / 3 : 0; }, was = count();
    b.position.set(x, y, z); (parent || this.root).add(b); fn?.(this.pen); for (let i = was; i < count(); i++) this.skin.push(this.bones.length); this.bones.push(b); return b;
  }
  // Somewhere for a gull to sit. chase: the camera swings round to follow. steer: the stick works the ride instead of turning the gull.
  seat(bone, x, y, z, o = {}) { const s = { ride: this, bone, p: new V(x, y, z), r: 1.5, yaw: 0, ...o }; this.seats.push(s); return s; }
  build(mat) {
    const g = this.pen.meshes({ one: mat })[0].geometry, n = g.attributes.position.count, I = new Uint16Array(n * 4), W = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = this.skin[i]; W[i * 4] = 255; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.deleteAttribute('uv'); this.pen = this.skin = null;
    this.root.updateMatrixWorld(true); const m = this.mesh = new THREE.SkinnedMesh(g, mat); m.bind(new THREE.Skeleton(this.bones, this.bones.map(() => new M4())), new M4()); m.boundingSphere = new THREE.Sphere(new V(this.x, this.y + this.h / 2, this.z), Math.hypot(this.r, this.h / 2) + 1); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  update(dt, t, d) { this.near = d; this.tick(dt, t); this.root.updateMatrixWorld(true); }
}

/* ---------- Track: a closed loop through a list of points ---------- */
// Each point is [x, y, z], or [x, y, z, [ux, uy, uz]] where the riders' heads do not point straight up (loops).
// bank: how far the track leans into its turns.
export class Track {
  constructor(points, n = 480, bank = 0) {
    const P = points.map(p => new V(p[0], p[1], p[2])), U = points.map(p => new V(...(p[3] || [0, 1, 0])).normalize()), c = new THREE.CatmullRomCurve3(P, true, 'centripetal'), N = P.length, K = 16, seg = N * K, raw = []; for (let i = 0; i <= seg; i++) raw.push(c.getPoint(i / seg));
    const L = [0]; for (let i = 1; i <= seg; i++) L.push(L[i - 1] + raw[i].distanceTo(raw[i - 1])); this.len = L[seg]; this.knot = P.map((_, i) => L[i * K]); this.n = n; this.p = []; this.q = []; this.t = []; const ups = []; let k = 0;
    for (let i = 0; i < n; i++) { const s = i / n * this.len; while (L[k + 1] < s) k++; const f = (s - L[k]) / (L[k + 1] - L[k] || 1); this.p.push(raw[k].clone().lerp(raw[k + 1], f)); const u = (k + f) / K, a = Math.floor(u) % N, e = u - Math.floor(u); ups.push(U[a].clone().lerp(U[(a + 1) % N], e * e * (3 - 2 * e))); }
    const at = i => this.p[(i + n) % n], m = new M4(), X = new V(), Y = new V(), ds = this.len / n; for (let i = 0; i < n; i++) this.t.push(at(i + 1).clone().sub(at(i - 1)).normalize());
    this.curve = this.t.map((T, i) => { const A = this.t[(i + 3) % n], B = this.t[(i - 3 + n) % n]; return Math.atan2(B.z * A.x - B.x * A.z, B.x * A.x + B.z * A.z) / (6 * ds); }); // + turns towards the rider's left
    for (let i = 0; i < n; i++) { const T = this.t[i], u = ups[i]; if (bank && u.y > .9) { let k0 = 0; for (let j = -6; j <= 6; j++) k0 += this.curve[(i + j + n) % n] / 13; u.x += T.z * k0 * bank; u.z -= T.x * k0 * bank; } X.crossVectors(u, T).normalize(); Y.crossVectors(T, X); this.q.push(new Q().setFromRotationMatrix(m.makeBasis(X, Y, T))); }
  }
  wrap(s) { return ((s % this.len) + this.len) % this.len; }
  idx(s) { return Math.floor(this.wrap(s) / this.len * this.n) % this.n; }
  at(s, p, q) { const u = this.wrap(s) / this.len * this.n, i = Math.floor(u) % this.n, j = (i + 1) % this.n, f = u - Math.floor(u); p.lerpVectors(this.p[i], this.p[j], f); q?.copy(this.q[i]).slerp(this.q[j], f); return p; }
  climb(s) { return this.t[this.idx(s)].y; }
  turn(s) { return this.curve[this.idx(s)]; }
  // A point beside the track: side to the left, up away from the rails.
  off(i, side, up) { i = (i + this.n) % this.n; return new V(side, up, 0).applyQuaternion(this.q[i]).add(this.p[i]).toArray(); }
  // Rails, sleepers and legs. clear(x, y, z) says whether a leg may stand there.
  draw(m, o) {
    const { gauge = .55, rail = .14, step = 4, colour, tie, leg, floor = 0, every = 6, spine } = o, dn = spine ? -.42 : 0;
    for (let i = 0; i < this.n; i += step) { for (const s of [-1, 1]) { m.beam(this.off(i, s * gauge, 0), this.off(i + step, s * gauge, 0), rail, colour); if (spine) m.beam(this.off(i, s * gauge, 0), this.off(i, 0, dn), rail * .8, tie || colour); } if (spine) m.beam(this.off(i, 0, dn), this.off(i + step, 0, dn), .24, spine); else m.beam(this.off(i, -gauge, 0), this.off(i, gauge, 0), rail * .8, tie || colour); }
    if (leg) for (let i = 0; i < this.n; i += step * every) { const p = this.off(i, 0, dn - .1), up = new V(0, 1, 0).applyQuaternion(this.q[i]); if (up.y > .75 && p[1] > floor + .4 && (!o.clear || o.clear(p[0], p[1], p[2]))) m.beam(p, [p[0], floor, p[2]], .24, leg); }
  }
}

// One lap worked out in advance: gravity, chain lifts, brakes and a stop at the station.
// Everything on the track reads from the same lap, so cars can never catch each other up.
export class Lap {
  constructor(track, o) {
    const { cars = 1, gap = 0, g = 12, drag = .004, min = 4, liftV = 3.2, slow = 2.4, stop = 0, wait = 0 } = o, T = track, dt = this.dt = 1 / 60, S = this.S = [], inside = (s, z) => z && (s = T.wrap(s), z[0] <= z[1] ? s >= z[0] && s <= z[1] : s >= T.wrap(z[0]) || s <= T.wrap(z[1]));
    this.track = T; this.drops = []; this.last = []; this.v = 0; this.lift = z => inside(z, o.lift) || inside(z, o.lift2); let s = stop, v = slow, steep = false; for (let i = 0; i < wait / dt; i++) S.push(s);
    while (s < stop + T.len && S.length < 12000) { let k = 0; for (let i = 0; i < cars; i++) k += T.climb(s - i * gap) / cars; v += (-g * k - drag * v * v) * dt; if (this.lift(s)) v = k > .05 ? liftV : Math.max(v, liftV); else if (inside(s, o.brake)) v += (slow - v) * Math.min(1, dt * 2.6); else v = Math.max(v, min); if (k < -.4 && !steep && !this.lift(s)) { this.drops.push(S.length * dt); steep = true; } else if (k > -.15) steep = false; S.push(s); s += v * dt; }
    this.T = S.length * dt; S.push(stop + T.len);
  }
  phase(t) { return ((t % this.T) + this.T) % this.T; }
  at(t) { const k = Math.min(this.S.length - 1.001, this.phase(t) / this.dt), i = Math.floor(k), a = this.S[i], b = this.S[i + 1]; this.v = (b - a) / this.dt; this.lifting = this.lift(a); return a + (b - a) * (k - i); }
  // True once each time car i goes over the edge.
  dropped(t, i) { const k = this.phase(t), was = this.last[i]; this.last[i] = k; return was !== undefined && k - was < 1 && this.drops.some(d => was < d && k >= d); }
}

/* ---------- People on rides ---------- */
const SKIN = ['#f6cfae', '#e9b48c', '#c98d62', '#9c6442', '#6f4630', '#f3bfa0'], SHIRT = ['#e2574c', '#3f8fc0', '#efb23c', '#59b0a4', '#f07a97', '#fbf4e2', '#7f6fb5', '#8fc36b', '#e8875b'], HAIR = ['#3a2a22', '#6b4630', '#b98146', '#e0c07a', '#d9d6d0', '#1f1d22', '#a8492f'], R = rng(41), pick = a => a[Math.floor(R() * a.length)];
// Someone sitting down, facing +z, hips at y. arms: 'up', 'bar' (holding on) or none. k: size.
export function rider(g, x, y, z, arms = 'up', k = 1, ry = 0) {
  const sk = pick(SKIN), sh = pick(SHIRT), hr = pick(HAIR); g.at(x, y, z, ry, () => {
    g.box(0, 0, 0, .4 * k, .55 * k, .25 * k, sh, { ao: .75 }); g.lathe(0, .74 * k, 0, [[0, -.19 * k], [.15 * k, -.08 * k], [.17 * k, .05 * k], [.11 * k, .16 * k], [0, .2 * k]], 7, (s, i) => i > 2 || (i === 2 && s > 1 && s < 6) ? hr : sk);
    for (const s of [-1, 1]) { g.quad('f', [s * .06 * k - .022, .755 * k, .168 * k], [s * .06 * k + .022, .755 * k, .168 * k], [s * .06 * k + .022, .81 * k, .166 * k], [s * .06 * k - .022, .81 * k, .166 * k], '#16181c'); if (arms === 'up') g.beam([s * .22 * k, .46 * k, 0], [s * .32 * k, 1.02 * k, .06], .1 * k, sk); else if (arms) g.beam([s * .22 * k, .44 * k, .02], [s * .14 * k, .3 * k, .42 * k], .1 * k, sk); }
    g.quad('f', [-.045 * k, .655 * k, .16 * k], [.045 * k, .655 * k, .16 * k], [.04 * k, .715 * k, .168 * k], [-.04 * k, .715 * k, .168 * k], '#6b1f25');
  });
}
