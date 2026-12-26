// Everything that happens on the water: how high the waves are, boats and who is on them, surfing, and wind you can catch.
import * as THREE from 'three';
import { shape } from './mesher.js';

const V = THREE.Vector3, v1 = new V(), v2 = new V(), q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = new V(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// How high the sea is at a spot. The same sums as the sea's vertex shader in world.js, on the same 15.7 m grid, so things float on it.
const wave = (x, z, t) => { const k = THREE.MathUtils.smoothstep(z, 30, 110); return (Math.sin(x * .07 + t * .8) * .3 + Math.sin(z * .11 - t * 1.1) * .35 + Math.sin((x + z) * .19 + t * 1.5) * .12) * (.25 + k * .75) - .05; };
export const swell = (x, z, t, at) => { const S = 2200 / 140, X = at.x - 1100, Z = at.z - 1, i = Math.floor((x - X) / S), j = Math.floor((z - Z) / S), u = (x - X) / S - i, v = (z - Z) / S - j, h = (a, b) => wave(a * S + X, b * S + Z, t); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };

/* ---------- Boats ---------- */
const W = '#fffaf0', WOOD = '#c39a6b', DK = '#2a3239', GLASS = '#5d8798';
// A hull: flat stern, pointed bow at +z, a band of colour, and a deck sunk below the rim.
function hull(g, L, w, rim, deck, col, band = W, floor = WOOD, sheer = .35) {
  const N = 9, st = i => { const k = i / N, f = k < .45 ? 1 - (.45 - k) * .22 : Math.cos((k - .45) / .55 * 1.5) ** .75, z = -L / 2 + L * k; return { z, a: w / 2 * f, b: w / 2 * f * .62, y: rim + sheer * Math.max(0, k - .4) ** 1.6 * 2.4 }; };
  for (let i = 0; i < N; i++) { const p = st(i), q = st(i + 1); for (const s of [-1, 1]) { const A = r => [s * r.a, r.y, r.z], B = r => [s * r.a * .97, r.y * .55, r.z], C = r => [s * r.b, -.7, r.z * .95]; g.quad('f', A(p), A(q), B(q), B(p), band); g.quad('f', B(p), B(q), C(q), C(p), col); g.quad('f', [s * (p.a - .12), p.y, p.z], [s * Math.max(0, q.a - .12), q.y, q.z], A(q), A(p), WOOD); g.quad('f', [s * (p.a - .12), p.y, p.z], [s * Math.max(0, q.a - .12), q.y, q.z], [s * Math.max(0, q.a - .14), deck, q.z], [s * (p.a - .14), deck, p.z], '#e9e2d0'); } g.quad('f', [-p.a, deck, p.z], [p.a, deck, p.z], [q.a, deck, q.z], [-q.a, deck, q.z], floor); }
  const p = st(0); g.quad('f', [-p.a, p.y, p.z], [p.a, p.y, p.z], [p.b, -.7, p.z * .95], [-p.b, -.7, p.z * .95], col); g.quad('f', [-p.a, p.y, p.z + .1], [p.a, p.y, p.z + .1], [p.a, deck, p.z + .1], [-p.a, deck, p.z + .1], '#e9e2d0');
}
const rails = (g, x, y, z0, z1, col = W, h = .9) => { for (const s of [-1, 1]) { g.beam([s * x, y + h, z0], [s * x, y + h, z1], .05, col); g.beam([s * x, y + h * .5, z0], [s * x, y + h * .5, z1], .035, col); for (let z = z0; z <= z1 + .01; z += (z1 - z0) / Math.max(1, Math.round((z1 - z0) / 1.6))) g.beam([s * x, y, z], [s * x, y + h, z], .05, col); } };
const OIL = { shirt: '#efb23c', legs: '#d99a2b' };
// deck: where people stand, [x, y, z, facing, look, kinds]. solid: boxes the gull can land on.
const KINDS = {
  yacht: { v: 3.6, roll: .09, make: (g, c) => {
    hull(g, 9.4, 3, 1.05, .62, W, c); g.box(0, .62, .9, 1.7, .62, 2.9, W, { ao: .9 }); for (const s of [-1, 1]) for (const z of [.1, 1, 1.8]) g.box(s * .86, .85, z, .04, .22, .55, GLASS); g.cyl(0, .6, 1.3, .08, 11, '#dfe5e4', 6, .05); g.beam([0, 2.75, 1.25], [0, 2.65, -3.5], .1, '#dfe5e4');
    const sail = (P, a, b) => { for (let i = 0; i < 6; i++) { const k = i / 6, n = (i + 1) / 6, E = t => { const x = Math.sin(t * Math.PI) * .45; return [[P[0][0] + (P[2][0] - P[0][0]) * t, P[0][1] + (P[2][1] - P[0][1]) * t, P[0][2] + (P[2][2] - P[0][2]) * t], [x + P[1][0] + (P[2][0] - P[1][0]) * t, P[1][1] + (P[2][1] - P[1][1]) * t, P[1][2] + (P[2][2] - P[1][2]) * t]]; }, [A, B] = E(k), [C, D] = E(n); g.quad('f', A, B, D, C, i % 3 === 1 ? b : a); } };
    sail([[0, 2.9, 1.2], [.1, 2.8, -3.4], [0, 11.3, 1.25]], W, c); sail([[0, 1.5, 4.5], [.35, 1.9, 1.5], [0, 10.4, 1.4]], c, W); g.beam([0, 11.4, 1.3], [0, 1.35, 4.65], .03, '#8d9498'); g.box(0, .62, -4.1, 1.2, .5, .25, WOOD); g.beam([0, 1.1, -4.1], [0, 1.15, -3], .06, WOOD); },
    solid: [{ y: -.6, w: 2.7, h: 1.22, d: 7.4, z: -.9 }, { y: .6, w: 1.7, h: .64, d: 2.9, z: .9 }], crew: [[.55, .62, -2.9, 0, { shirt: '#38506b' }], [-.75, .62, -1.6, 1.2, {}]] },
  fishing: { v: 2.6, roll: .06, make: (g, c) => {
    hull(g, 10.5, 3.9, 1.3, .7, c, W, '#8a6f55', .7); g.box(0, .7, 2.1, 2.3, 2.3, 2.3, W, { ao: .85 }); g.box(0, 1.95, 2.1, 2.36, .7, 1.9, GLASS); g.box(0, 1.95, 2.1, 1.9, .7, 2.36, GLASS); g.box(0, 3, 2.1, 2.6, .16, 2.6, c); g.cyl(.7, 3.1, 1.6, .09, 2.6, DK, 5); g.cyl(-.6, 3.1, 1.4, .22, .9, '#c8324f', 7);
    for (const s of [-1, 1]) g.beam([s * 1.35, .7, -4.2], [s * .9, 4.2, -4.4], .14, '#efb23c'); g.beam([-.95, 4.2, -4.4], [.95, 4.2, -4.4], .14, '#efb23c'); g.beam([0, 4.2, -4.4], [0, 4.9, 1.1], .08, '#efb23c'); for (let i = 0; i < 6; i++) g.beam([-.8 + i * .32, 4.15, -4.4], [-1.1 + i * .44, 1, -3.9], .035, '#59b0a4');
    for (const [x, z, k] of [[-1.1, -.2, '#3f8fc0'], [-1.1, -.9, '#e2574c'], [1.15, -.3, '#3f8fc0']]) { g.box(x, .7, z, .75, .4, .55, k); g.box(x, 1.05, z, .62, .08, .42, '#cfd8da'); } for (const s of [-1, 1]) for (const z of [-2.4, -.8, .8]) g.ball(s * 1.98, .75, z, .24, '#f2793c', 7); },
    solid: [{ y: -.6, w: 3.6, h: 1.3, d: 8.4, z: -.9 }, { y: .7, w: 2.4, h: 2.46, d: 2.4, z: 2.1 }], crew: [[.9, .7, -1.9, 1.5, OIL, ['fish']], [-.7, .7, -3, -1.2, OIL, ['fish', 'fish', 'pasty']]] },
  rib: { v: 12, roll: .05, wake: true, make: (g, c) => {
    for (const s of [-1, 1]) { const P = [[1.05, .42, -3.1], [1.12, .42, -.4], [1.05, .5, 1.2], [.62, .66, 2.6], [0, .82, 3.3]]; for (let i = 0; i < 4; i++) g.beam([s * P[i][0], P[i][1], P[i][2]], [s * P[i + 1][0], P[i + 1][1], P[i + 1][2]], .62, i % 2 ? '#38444a' : c); } g.box(0, -.35, -.5, 1.8, .7, 5, '#e9e2d0'); g.quad('f', [-.8, -.3, 2], [.8, -.3, 2], [0, .6, 3.2], [0, .6, 3.2], '#e9e2d0');
    g.box(0, .35, .35, .9, .85, .6, W); g.quad('f', [-.45, 1.2, .5], [.45, 1.2, .5], [.4, 1.65, .25], [-.4, 1.65, .25], GLASS); g.box(0, .35, -1.4, .7, .45, 1.3, DK); g.box(0, .1, -3.2, .5, 1.15, .5, DK); for (const s of [-1, 1]) g.beam([s * .8, .5, -2.7], [s * .7, 2.1, -2.8], .07, '#cfd8da'); g.beam([-.7, 2.1, -2.8], [.7, 2.1, -2.8], .07, '#cfd8da'); },
    solid: [{ y: -.3, w: 2.5, h: .68, d: 6, z: -.2 }], crew: [[0, .35, -.35, 0, { shirt: '#e2574c' }], [.45, .35, -2.1, .2, {}]] },
  steamer: { v: 5, roll: .02, make: (g, c) => { // the pleasure boat: two decks and a funnel
    hull(g, 25, 6.6, 2, 1.3, c, W, WOOD, .8); g.box(0, 1.3, -1.6, 5.1, 2.5, 15, W, { ao: .9 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) g.box(s * 2.57, 2.2, -8 + i * 1.6, .05, .95, 1.05, GLASS); g.box(0, 3.8, -1.6, 5.9, .16, 16, WOOD); g.box(0, 3.7, -1.6, 6, .14, 16.1, c); rails(g, 2.85, 3.95, -9.4, 6.2); g.beam([-2.85, 4.85, -9.4], [2.85, 4.85, -9.4], .05, W);
    g.box(0, 3.95, 4.2, 2.6, 2.2, 2.2, W); g.box(0, 5.1, 4.2, 2.66, .7, 1.8, GLASS); g.box(0, 5.1, 4.2, 2.2, .7, 2.26, GLASS); g.box(0, 6.15, 4.2, 3, .14, 2.6, c); g.cyl(0, 3.95, .9, .75, 3, c, 10, .68); g.cyl(0, 5.9, .9, .74, .5, W, 10); g.cyl(0, 6.9, .9, .72, .25, DK, 10);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.box(s * 1.5, 3.95, -7.6 + i * 1.7, 1.6, .42, .45, '#3f8fc0'); g.box(s * 1.5, 4.3, -7.85 + i * 1.7, 1.6, .5, .08, '#3f8fc0'); } g.beam([0, 2, 11.4], [0, 6, 10.6], .1, W); const F = ['#e2574c', '#fffaf0', '#3f8fc0', '#efb23c', '#59b0a4']; for (let i = 0; i < 12; i++) { const k = i / 12, z = 10.6 - k * 9.6, y = 6 + k * 1.1 - Math.sin(k * Math.PI) * .5; g.quad('f', [0, y, z], [0, y + .07, z - .6], [0, y - .5, z - .3], [0, y - .5, z - .3], F[i % 5]); } for (const s of [-1, 1]) for (const z of [-6, 0, 5]) { g.at(s * 3.2, 1.7, z, 0, () => { for (let i = 0; i < 8; i++) { const a = i * .785, b = a + .785; g.beam([0, Math.cos(a) * .36, Math.sin(a) * .36], [0, Math.cos(b) * .36, Math.sin(b) * .36], .14, i % 2 ? W : '#e0392b'); } }); } },
    solid: [{ y: -.6, w: 6.2, h: 1.9, d: 20, z: -2 }, { y: 1.3, w: 5.9, h: 2.66, d: 16, z: -1.6 }, { y: 3.95, w: 2.6, h: 2.3, d: 2.2, z: 4.2 }, { y: 3.95, w: 1.4, h: 3.1, d: 1.4, z: .9 }], crew: [[2.3, 3.96, -8.4, 1.6, {}], [-2.3, 3.96, -6, -1.6, {}], [2.4, 3.96, -3.4, 1.4, {}], [-2.4, 3.96, -1.6, -1.5, {}], [2.3, 3.96, 1.6, 1.8, {}], [0, 3.96, -8.8, 3.1, {}]] },
  swan: { v: 1.3, roll: .04, make: (g, c) => { // a pedalo. The gull does not approve
    g.ball(0, .25, 0, 1.25, W, 14, .62); g.box(0, .5, -.05, 1.5, .5, 1.3, c); g.box(0, .95, -.75, 1.5, .55, .14, c); for (const s of [-1, 1]) { g.quad('f', [s * 1.2, .35, .7], [s * 1.3, 1, -.4], [s * 1.05, 1.25, -1.6], [s * 1.1, .3, -1.2], '#eef0ea'); g.quad('f', [s * 1.28, .3, .3], [s * 1.36, .7, -.5], [s * 1.15, .9, -1.35], [s * 1.18, .2, -1], W); }
    const P = [[0, .7, 1], [0, 1.5, 1.35], [0, 2.2, 1.2], [0, 2.75, 1.05], [0, 3, 1.25]]; for (let i = 0; i < 4; i++) g.beam(P[i], P[i + 1], .42 - i * .04, W); g.ball(0, 3.05, 1.35, .3, W, 9, .85); g.beam([0, 3, 1.55], [0, 2.86, 2], .17, '#f2793c'); for (const s of [-1, 1]) g.ball(s * .2, 3.12, 1.52, .06, DK, 6); },
    solid: [{ y: -.4, w: 2, h: 1, d: 2.3 }], crew: [[.38, .18, -.15, .15, {}], [-.38, .18, -.15, -.15, {}]] }
};
// kind, middle of its loop, how wide and deep the loop is, colour
export function boats(scene, world, phys, mats, fleet) {
  const geo = {}; world.fleet = [];
  fleet.forEach(([kind, cx, cz, rx, rz, col, way = 1], n) => {
    const K = KINDS[kind], g = geo[kind + col] ||= shape(q => K.make(q, col)), obj = new THREE.Mesh(g, mats.flat2); obj.castShadow = true; scene.add(obj);
    let a = n * 2.4; const mv = { obj, prev: obj.position.clone(), delta: new V(), turn: 0, boat: kind, id: null, crew: K.crew, yaw: 0, tick(o, t, dt, p) {
      const sn = Math.sin(a), cs = Math.cos(a); a += way * K.v / Math.hypot(rx * sn, rz * cs) * dt; const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz, was = mv.yaw, y = swell(x, z, t, world.sea.position);
      mv.yaw = Math.atan2(-Math.sin(a) * rx * way, Math.cos(a) * rz * way); mv.turn = wrap(mv.yaw - was); o.position.set(x, kind === 'steamer' ? y * .4 : y * .85, z); o.rotation.set(Math.sin(t * .9 + n) * K.roll * .5 - (K.wake ? .07 : 0), mv.yaw, Math.sin(t * .7 + n * 2) * K.roll, 'YXZ');
      const d = Math.hypot(x - p.x, z - p.z); o.visible = d < 900; if (K.wake && d < 130 && world.fx && (mv.w = (mv.w || 0) - dt) < 0) { mv.w = .045; for (const s of [-1, 1]) world.fx.add(v1.set(s * .7, .15, -3.3).applyQuaternion(o.quaternion).add(o.position), v2.set(s * rnd(.6, 1.6), rnd(1, 2.2), 0).applyAxisAngle(UP, mv.yaw), '#ffffff', .8, [1.5, 1, 1.5], 6); }
    } };
    mv.tick(obj, 0, .001, { x: 0, z: 0 }); mv.prev.copy(obj.position); mv.body = phys.kinematic({ parts: K.solid }, obj.position, obj.quaternion); world.movers.push(mv); world.fleet.push(mv);
  });
}

/* ---------- Surfing ---------- */
// A board somebody has just left. Land on it and it paddles out, turns, and catches a wave along the beach. To the rest of the game it is a fairground ride with one seat.
const TOP = 2.7, FACE = 6.2, LIFE = 45;
const face = u => TOP * (.06 + .94 * u * u * (3 - 2 * u)); // height up the front of the wave, from the bottom (0) to the lip (1)
export class Surf {
  constructor(scene, city, world, fx, on) { // on: { wave, metres, over } callbacks for the words and sounds
    Object.assign(this, { scene, city, world, fx, on }); this.boards = []; this.wave = new THREE.Mesh(this.curl(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .96, emissive: '#0c3a40' })); this.wave.visible = false; this.wave.frustumCulled = false; scene.add(this.wave); this.rise = 0;
  }
  // One long wave. The beach is towards -z, and it breaks from -x towards +x.
  curl() {
    const X = 46, P = [], C = [], c = new THREE.Color(), rows = [[-9, 0], [-FACE, .06], [-4.6, .16], [-3.1, .38], [-1.7, .68], [-.7, .92], [-.35, 1.06], [-1.15, 1.12], [-.5, 1.17], [.9, 1.03], [3.4, .62], [7, .24], [12, 0]];
    const at = (i, j) => { const x = -70 + 125 * i / X, k = Math.min(1, Math.max(0, (55 - x) / 38)) * Math.min(1, (x + 70) / 26), broke = clamp((-3 - x) / 9, 0, 1), [z, h] = rows[j], n = Math.sin(x * 1.7 + j * 2.3) * .5 + Math.sin(x * .9 + j) * .5; return { p: [x, h * TOP * k * (1 - broke * .42) + broke * n * .16, z * (1 + broke * .12) - broke * (j > 4 && j < 9 ? 1.6 : 0)], broke, j }; };
    const col = q => q.broke > .35 || q.j === 7 || q.j === 8 ? '#f7fcfb' : ['#4fa9ad', '#46a3a6', '#3c9a9f', '#48b0ac', '#68c7bd', '#93dccf', '#d9f3ee', '', '', '#5db3b3', '#3f979d', '#3a8f97', '#3a8f97'][q.j];
    for (let i = 0; i < X; i++) for (let j = 0; j < rows.length - 1; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); for (const T of [[a, b, e], [a, e, d]]) for (const q of T) { P.push(...q.p); c.set(col(q)); C.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  }
  adopt(o) { // take the board from under someone who has gone in
    if (!o.prop) return; const m = o.prop; o.prop = null; while (this.boards.length > 3) { const i = this.boards.findIndex(b => b !== this.live); this.drop(this.boards[i < 0 ? 0 : i]); }
    const b = { id: 'surf', name: 'Surfing', mesh: m, x: m.position.x, y: -6, z: m.position.z, r: 2, h: 2, cam: { up: .24, dist: 8.2 }, input: null, seats: [], age: 0, yaw: m.rotation.y, st: 'free', near: 0, boat: false }; b.seats.push({ ride: b, bone: m, p: new V(0, .43, -.1), r: 2.4, yaw: 0, chase: true, easy: 4 }); this.boards.push(b); this.world.perches.push(b); m.updateMatrixWorld();
  }
  drop(b) { this.scene.remove(b.mesh); this.boards.splice(this.boards.indexOf(b), 1); this.world.perches.splice(this.world.perches.indexOf(b), 1); if (this.live === b) this.live = null; }
  shore(x) { return 40.5 + this.city.shore(x); }
  update(dt, t, gull) {
    const sea = this.world.sea.position;
    for (const b of [...this.boards]) {
      const m = b.mesh, p = m.position, on = gull.seat?.ride === b; b.age = on ? 0 : b.age + dt;
      if (on && b.st === 'free') { // paddle out first. Towards whichever side has more room
        this.live = b; b.st = 'out'; b.T = 0; b.m = 0; b.said = 0; const x = p.x; b.way = Math.abs(gull.vel.x) > 5 ? Math.sign(gull.vel.x) : x > 0 ? -1 : 1; if (x + b.way * 170 > this.city.seaEnd - 30) b.way = -1; if (x + b.way * 170 < this.city.extent[0] + 60) b.way = 1; b.out = Math.max(this.shore(x) + 30, Math.min(p.z + 26, this.shore(x) + (Math.abs(x + 285) < 160 ? 32 : 50))); b.u = .45; b.du = 0; b.sp = 12; this.on.wave();
      }
      if (!on && b.st !== 'free') { this.end(b); }
      if (b.st === 'out') {
        b.T += dt; p.z += Math.min(13 * dt, Math.max(-13 * dt, b.out - p.z)); p.x += b.way * 5 * dt; b.yaw += wrap(b.way * 1.1 - b.yaw) * Math.min(1, dt * 4); this.rise = Math.min(1, b.T / 1.7); b.crest = p.z + FACE * (1 - b.u) + 15 * (1 - this.rise); p.y = swell(p.x, p.z, t, sea) + .13 + face(b.u) * this.rise ** 3; m.rotation.set(0, b.yaw, 0, 'YXZ'); if (b.T > 1.7 && Math.abs(p.z - b.out) < 1) b.st = 'ride';
      } else if (b.st === 'ride') { // u: how far up the face. Steering up slows you towards the lip, steering down speeds you up
        const I = b.input || { x: 0, y: 0 }, up = I.x * b.way; b.du += ((up * 1.15 + Math.sin(t * 1.9) * .1 + (.42 - b.u) * .35) - b.du) * Math.min(1, dt * 4); b.u = clamp(b.u + b.du * dt, 0, 1.04); const want = 11.5 + (1 - b.u) * 8.5 + I.y * 2; b.sp += (want - b.sp) * Math.min(1, dt * 1.6);
        b.crest -= dt * 3.1; p.x += b.way * b.sp * dt; p.z = b.crest - FACE * (1 - b.u); p.y = Math.max(0, swell(p.x, p.z, t, sea) * .4) + .1 + face(b.u) * this.rise; b.m += b.sp * dt; const hd = Math.atan2(b.way * b.sp, b.du * FACE - 3.1); b.yaw += wrap(hd - b.yaw) * Math.min(1, dt * 8); m.rotation.set(-b.du * .35, b.yaw, -b.way * (.22 + .3 * b.u) - I.x * .22, 'YXZ');
        if ((b.sprayT = (b.sprayT || 0) - dt) < 0) { b.sprayT = .035; this.fx.add(v1.set(p.x - b.way * 1.3, p.y + .1, p.z + .3), v2.set(-b.way * rnd(1, 3), rnd(1.4, 3.4), rnd(0, 2)), '#ffffff', .6, [1.1, 1.1, 1.1], 9); this.fx.add(v1.set(p.x - b.way * rnd(3, 26), face(1) * rnd(.8, 1.1), b.crest - rnd(0, 2.5)), v2.set(b.way * rnd(0, 2), rnd(.5, 2.5), rnd(-3, -1)), '#ffffff', .8, [1.8, 1.5, 1.8], 7); }
        if (b.m > b.said + 50) { b.said += 50; this.on.metres(b.said); }
        const land = p.z < this.shore(p.x) + 1, wall = p.x > this.city.seaEnd - 14 || p.x < this.city.extent[0] + 30; if (b.u > 1.02 || land || wall) { const how = land ? 'beach' : wall ? 'end' : 'lip'; gull.getOff(); gull.speed = land ? 9 : 11; gull.vel.y = 7; gull.hopT = 1.8; gull.took = true; gull.yaw = b.yaw; this.end(b, how); }
      } else { // floating about
        const y = swell(p.x, p.z, t, sea) + .13; p.y += (y - p.y) * Math.min(1, dt * 6); b.yaw += dt * .05; m.rotation.set(0, b.yaw, Math.sin(t * 1.4) * .04, 'YXZ'); if (p.z < this.shore(p.x) + 6) p.z += dt * 1.5; if (b.age > LIFE || Math.hypot(p.x - gull.pos.x, p.z - gull.pos.z) > 190) { this.drop(b); continue; }
      }
      b.x = p.x; b.z = p.z; m.updateMatrixWorld();
    }
    const b = this.live; if (!b || b.st === 'free') { this.rise = Math.max(0, this.rise - dt * .9); if (this.live) this.wave.position.z -= dt * 3; } else { this.wave.scale.x = b.way; this.wave.position.set(b.mesh.position.x + b.way * 2, swell(b.mesh.position.x, b.crest, t, sea) * .4, b.crest); }
    this.wave.visible = this.rise > .02; this.wave.scale.y = Math.max(.02, this.rise);
  }
  end(b, how = 'hop') { const m = Math.round(b.m || 0), rode = b.st === 'ride'; b.st = 'free'; b.age = 0; b.input = null; if (rode) this.on.over(m, how); }
}

/* ---------- Wind ---------- */
// Streams of air marked by white streaks. Fly into one roughly the way it is going and it carries you, fast.
export class Wind {
  constructor(scene, list) {
    this.S = (list || []).map(w => { const c = new THREE.CatmullRomCurve3(w.pts.map(p => new V(...p))), n = Math.ceil(c.getLength() / 10); return { ...w, P: c.getSpacedPoints(n), n }; });
    this.S.forEach(s => { s.D = s.P.map((p, i) => new V().subVectors(s.P[Math.min(s.n, i + 1)], s.P[Math.max(0, i - 1)]).normalize()); });
    const g = new THREE.BoxGeometry(.17, .17, 1), N = 220; this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, fog: false, depthWrite: false }), N); this.m.frustumCulled = false; scene.add(this.m); this.L = Array.from({ length: N }, () => ({ s: null, k: 0, a: 0, r: 0, l: 0, T: 0 })); this.dir = new V(); this.mid = new V(); this.k = 0; this.near = false;
  }
  // Which stream is the gull in, if any? Sets dir (which way it blows) and mid (its centre line).
  find(p, yaw) {
    let best = null, bd = 1e9; this.near = false; const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const s of this.S) for (let i = 0; i <= s.n; i++) { const q = s.P[i], d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + (q.y - p.y) ** 2; if (d < 4900) this.near = true; const al = s.D[i].x * fx + s.D[i].z * fz, sc = d / Math.max(.05, al - .5) ** 2; if (d < (s.r || 13) ** 2 && sc < bd && i < s.n && al > .6) { bd = sc; best = [s, i]; } }
    if (!best) return null; const [s, i] = best, q = s.P[i], D = s.D[i], k = v1.subVectors(p, q).dot(D); this.dir.copy(D); this.mid.copy(q).addScaledVector(D, k + 6); return s;
  }
  update(dt, eye) {
    const near = []; for (const s of this.S) for (let i = 0; i < s.n; i++) if (s.P[i].distanceToSquared(eye) < 62500) near.push([s, i]);
    this.L.forEach((l, n) => {
      l.T -= dt; if (l.T <= 0) { l.s = null; if (near.length) { const [s, i] = near[Math.floor(Math.random() * near.length)]; l.s = s; l.k = i; l.a = rnd(0, 6.28); l.r = Math.sqrt(Math.random()) * (s.r || 13) * .75; l.l = rnd(6, 15); l.T = l.T0 = rnd(1, 2.2); } }
      if (!l.s) { this.m.setMatrixAt(n, M.makeScale(0, 0, 0)); return; } l.k += dt * 4.2; const i = Math.floor(l.k); if (i >= l.s.n) { l.T = 0; this.m.setMatrixAt(n, M.makeScale(0, 0, 0)); return; }
      const f = Math.sin(Math.min(1, l.T / l.T0) * Math.PI); l.a += dt * .7; v1.lerpVectors(l.s.P[i], l.s.P[i + 1], l.k - i); const D = l.s.D[i]; v1.x += -D.z * Math.cos(l.a) * l.r; v1.z += D.x * Math.cos(l.a) * l.r; v1.y += Math.sin(l.a) * l.r * .7; q1.setFromUnitVectors(v2.set(0, 0, 1), D); this.m.setMatrixAt(n, M.compose(v1, q1, v2.set(f + .01, f + .01, l.l * f + .01)));
    }); this.m.instanceMatrix.needsUpdate = true;
  }
}
