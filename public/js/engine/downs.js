// Hills you can fly over, land on and walk about on, air that rises, and the people who hang about in it.
import * as THREE from 'three';
import { shape } from './mesher.js';

const V = THREE.Vector3, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), v1 = new V(), v2 = new V(), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function hills(scene, mats, city, phys, W) {
  const D = city.downs, { S, X0, Z0, NX, NZ, H } = D, w = NX + 1, h = (i, j) => H[Math.min(NZ, Math.max(0, j)) * w + Math.min(NX, Math.max(0, i))], col = new THREE.Color(), T = 26; W.hills = [];
  for (let a = 0; a < NX; a += T) for (let b = 0; b < NZ; b += 15) {
    const P = [], N = [], C = []; for (let j = b; j < Math.min(NZ, b + 15); j++) for (let i = a; i < Math.min(NX, a + T); i++) for (const tri of [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]) {
      const cx = X0 + (i + (tri[0][0] + tri[1][0] + tri[2][0]) / 3) * S, cz = Z0 - (j + (tri[0][1] + tri[1][1] + tri[2][1]) / 3) * S, hs = tri.map(([m, n]) => h(i + m, j + n)); col.set(D.colour(cx, cz, (Math.max(...hs) - Math.min(...hs)) / S));
      for (const [m, n] of tri) { const I = i + m, J = j + n; P.push(X0 + I * S, h(I, J), Z0 - J * S); v1.set(h(I - 1, J) - h(I + 1, J), 2 * S, h(I, J + 1) - h(I, J - 1)).normalize(); N.push(v1.x, v1.y, v1.z); C.push(col.r, col.g, col.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, mats.flat); m.receiveShadow = true; m.matrixAutoUpdate = false; g.computeBoundingSphere(); scene.add(m); W.hills.push(m);
  }
  // The same triangles for the physics, where the gull can get to
  const i0 = Math.floor((D.solid[0] - X0) / S), i1 = Math.ceil((D.solid[1] - X0) / S), n = i1 - i0 + 1, P = new Float32Array(n * (NZ + 1) * 3), I = new Uint32Array((n - 1) * NZ * 6); let k = 0;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i < n; i++) P.set([X0 + (i + i0) * S, h(i + i0, j), Z0 - j * S], (j * n + i) * 3); for (let j = 0; j < NZ; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.set([a, a + 1, a + n + 1, a, a + n + 1, a + n], k); k += 6; } phys.trimesh(P, I);
  const [E0, E1] = city.extent; for (const s of [-1, 1]) { const e = new THREE.PlaneGeometry(700, 440); e.rotateX(-Math.PI / 2); e.setAttribute('color', new THREE.Float32BufferAttribute(new Array(4).fill([.32, .45, .16]).flat(), 3)); const q = new THREE.Mesh(e, mats.flat); q.position.set(s < 0 ? E0 - 350 : E1 + 350, 5.9, -215); scene.add(q); }
}

/* ---------- Paragliders ---------- */
const N = 14, arc = i => { const a = (i / N - .5) * 2.1; return [Math.sin(a) * 5.4, 5.9 + (Math.cos(a) - 1) * 3.4]; };
const wing = (a, b) => g => {
  for (let i = 0; i < N; i++) { const [x0, y0] = arc(i), [x1, y1] = arc(i + 1), k = q => 1 - Math.abs(q / N - .5) * .7, c0 = 1.35 * k(i), c1 = 1.35 * k(i + 1), c = i % 4 < 2 ? a : b; for (const [d0, d1, f] of [[c0, .15, 1], [.15, -c0 * .95, .97]]) g.quad('f', [x0, y0 + (d0 > .5 ? -.12 : .16), d0], [x1, y1 + (d0 > .5 ? -.12 : .16), d0 > .5 ? c1 : d0], [x1, y1 + (d1 < 0 ? -.05 : .16), d1 < 0 ? -c1 * .95 : d1], [x0, y0 + (d1 < 0 ? -.05 : .16), d1], c); g.quad('f', [x0, y0 - .2, c0], [x0, y0 - .2, -c0 * .8], [x1, y1 - .2, -c1 * .8], [x1, y1 - .2, c1], '#e9e2d0'); }
  for (const s of [-1, 1]) for (const i of [1, 3, 5]) { const [x, y] = arc(s < 0 ? i : N - i); g.beam([s * .28, .95, .1], [x, y, .5], .022, '#e8ecec'); g.beam([s * .28, .95, 0], [x, y, -.6], .022, '#e8ecec'); }
  g.box(0, -.1, -.12, .62, .22, .7, '#38444a'); g.box(0, -.05, -.44, .62, .85, .2, '#38444a');
};
const SIT = { h: .16, lean: .35, leg: 1.2 }, KIT = ['selfie', 'phone', 'camera', 'shades', 'headphones', 'pasty', 'chips', 'wallet', 'sunhat'];
export function paragliders(scene, W, phys, mats, list) {
  W.gliders = []; list.forEach((L, n) => {
    const obj = new THREE.Mesh(shape(wing(L.a, L.b)), mats.flat2); obj.castShadow = true; scene.add(obj); let a = n * 1.7;
    const mv = { obj, id: 'glider', prev: new V(), delta: new V(), turn: 0, yaw: 0, v: 5.6, top: 6.5, spun: 0, air: true, lost: 0, crew: [[0, .02, -.02, 0, { legs: '#38424c' }, KIT, SIT]], tick(o, t, dt) {
      const sn = Math.sin(a), cs = Math.cos(a * 2); a += L.way * mv.v / Math.hypot(L.rx * Math.cos(a), L.rz * 2 * cs) * dt; const was = mv.yaw, dx = Math.cos(a) * L.rx * L.way, dz = 2 * Math.cos(a * 2) * L.rz * L.way; // a figure of eight, always turning out over the drop
      mv.spun = Math.max(0, mv.spun - dt); const e = wrap(Math.atan2(dx, dz) - mv.yaw); mv.yaw += e * Math.min(1, dt * 2.5) + (mv.spun > 0 ? dt * 7 * Math.min(1, mv.spun) : 0); mv.turn = wrap(mv.yaw - was); mv.bank = (mv.bank || 0) + (THREE.MathUtils.clamp(-mv.turn / Math.max(.001, dt) * .7, -.42, .42) - (mv.bank || 0)) * Math.min(1, dt * 2);
      mv.lost += ((mv.spun > 0 ? 9 : 0) - mv.lost) * Math.min(1, dt * .8); o.position.set(L.x + Math.sin(a) * L.rx, L.y - mv.lost + Math.sin(t * .23 + n * 2) * 6, L.z + Math.sin(a * 2) * L.rz); o.rotation.set(0, mv.yaw, mv.bank, 'YXZ'); o.visible = o.position.distanceToSquared(W.focus || o.position) < 810000; } };
    mv.tick(obj, 0, .001); mv.yaw = 0; mv.prev.copy(obj.position); mv.body = phys.kinematic({ parts: [{ y: 5.62, w: 6.4, h: .45, d: 2.4 }, ...[-1, 1].map(s => ({ x: s * 4, y: 4.5, w: 1.7, h: .5, d: 2 }))] }, obj.position, obj.quaternion); W.movers.push(mv); W.gliders.push(mv);
  });
}

/* ---------- Rising air ---------- */
export class Lift {
  constructor(scene, list, ground) {
    this.S = list || []; this.ground = ground; this.near = false; const n = 150; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(.15, 1, .15), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7, fog: false, depthWrite: false }), n); this.m.frustumCulled = false; scene.add(this.m); this.L = Array.from({ length: n }, () => ({ T: 0, s: null }));
  }
  // How fast the air is going up here
  at(p) { let v = 0; this.near = false; for (const s of this.S) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.r + 45 && p.y < s.top + 20) this.near = true; if (d < s.r && p.y < s.top) v = Math.max(v, s.v * Math.min(1, (1 - d / s.r) * 2.5) * Math.min(1, (s.top - p.y) / 12)); } return v; }
  update(dt, eye) {
    const near = this.S.filter(s => Math.hypot(s.x - eye.x, s.z - eye.z) < 300); this.m.visible = near.length > 0; if (!near.length) return;
    this.L.forEach((l, i) => { l.T -= dt; if (l.T <= 0) { const s = l.s = near[Math.floor(Math.random() * near.length)]; l.a = rnd(0, 6.28); l.r = Math.sqrt(Math.random()) * s.r * .9; const x = s.x + Math.cos(l.a) * l.r, z = s.z + Math.sin(l.a) * l.r, g = this.ground(x, z) + 3; l.y = g + Math.random() * Math.max(5, s.top - g - 16); l.T = l.T0 = rnd(1.2, 2.6); l.l = rnd(3, 8); }
      const s = l.s; l.y += dt * 9; l.a += dt * .25; const f = Math.sin(Math.max(0, l.T / l.T0) * Math.PI); this.m.setMatrixAt(i, M.compose(v1.set(s.x + Math.cos(l.a) * l.r, l.y, s.z + Math.sin(l.a) * l.r), Q.identity(), v2.set(f + .01, l.l * f + .01, f + .01))); }); this.m.instanceMatrix.needsUpdate = true;
  }
}
