// Tourists, locals and the council's gull patrol. They walk about holding things,
// react to the gull, and turn into ragdolls when dive-bombed.
import * as THREE from 'three';
import { shape } from './mesher.js';
import { LOOT, randomKind } from './loot.js';
import { GROUP } from './physics.js';

const MAX = 46, V = THREE.Vector3, Q = THREE.Quaternion, M = new THREE.Matrix4(), ONE = new V(1, 1, 1), E = new THREE.Euler(), v1 = new V(), v2 = new V(), q1 = new Q(), q2 = new Q(), qy = new Q();
const SKIN = ['#f6cfae', '#e9b48c', '#c98d62', '#9c6442', '#6f4630', '#f3bfa0'], SHIRT = ['#e2574c', '#3f8fc0', '#efb23c', '#59b0a4', '#f07a97', '#fbf4e2', '#7f6fb5', '#8fc36b', '#e8875b', '#38506b'], LEGS = ['#3b4d66', '#5a6a70', '#d8c39a', '#2d343c', '#8f5a48', '#6d8fa8'], HAIR = ['#3a2a22', '#6b4630', '#b98146', '#e0c07a', '#d9d6d0', '#1f1d22', '#a8492f', '#f07ab0'];
const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), c = new THREE.Color();
// Things worn over the top of the ordinary body, for people a mission needs. Drawn round the middle of the chest.
const skirt = (g, top, hem, len, col) => g.lathe(0, 0, 0, [[hem, -len], [hem * .8, -len * .62], [top, -.2], [top * .92, -.02]], 12, col);
const WARDROBE = {
  bride: g => { skirt(g, .25, .62, 1.08, '#fffdf6'); g.lathe(0, 0, 0, [[.25, -.06], [.255, .12], [.2, .2]], 12, '#fffdf6'); g.quad('f', [-.16, .72, -.12], [.16, .72, -.12], [.4, -.5, -.42], [-.4, -.5, -.42], '#ffffff'); for (let i = 0; i < 5; i++) { const a = -1 + i * .5; g.ball(Math.sin(a) * .18, .7, Math.cos(a) * .16, .05, i % 2 ? '#f7a8c0' : '#ffffff', 6); } },
  groom: g => { g.lathe(0, 0, 0, [[.27, -.42], [.255, -.1], [.25, .15], [.18, .28]], 11, '#38424c'); g.quad('f', [-.07, .02, .262], [.07, .02, .262], [.1, .26, .2], [-.1, .26, .2], '#fffaf0'); g.ball(.14, .14, .24, .045, '#f07a97', 6); },
  mayor: g => { g.lathe(0, 0, 0, [[.52, -1.04], [.44, -.6], [.31, -.05], [.29, .16], [.2, .3]], 13, '#b5202e'); for (const s of [-1, 1]) g.beam([s * .07, .28, .2], [s * .12, -1, .5], .11, '#fffaf0'); g.lathe(0, 0, 0, [[.54, -1.06], [.53, -.96]], 13, '#fffaf0'); g.lathe(0, .66, 0, [[.36, 0], [.2, .03], [.18, .2], [0, .26]], 12, '#22262c'); g.beam([-.36, .7, 0], [.36, .7, 0], .05, '#f2c03c'); },
  robe: g => { g.lathe(0, 0, 0, [[.4, -.82], [.34, -.5], [.27, -.18], [.3, .1], [.19, .29]], 12, '#fffaf0'); g.lathe(0, 0, 0, [[.285, -.22], [.285, -.14]], 12, '#cfd8da'); g.beam([.06, -.18, .28], [.09, -.5, .34], .05, '#cfd8da'); },
  hen: g => { skirt(g, .25, .4, .62, '#ff8fc0'); g.beam([-.22, .24, .14], [.2, -.22, .22], .1, '#ffffff'); g.beam([-.22, .24, -.14], [.2, -.22, -.22], .1, '#ffffff'); },
  sport: g => { g.lathe(0, 0, 0, [[.27, -.5], [.25, -.2], [.24, -.18]], 11, '#27465c'); g.lathe(0, .02, 0, [[.246, -.03], [.246, .05]], 11, '#efb23c'); }
};
// Too busy laughing, frozen or headbanging to mind being robbed
export const EASY = new Set(['laugh', 'freeze', 'mosh']);
const PART = { torso: 0, head: 1, armL: 2, armR: 3, legL: 4, legR: 5 };

export class People {
  constructor(scene, phys, mat, city, loot, fx) {
    Object.assign(this, { scene, phys, city, loot, fx }); this.list = []; this.costumes = {}; this.want = null; this.wary = 0; this.heat = 0;
    const im = (g, n = MAX) => { const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.castShadow = true; m.count = n; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); scene.add(m); return m; };
    this.torso = im(shape(g => { g.lathe(0, 0, 0, [[.15, -.32], [.22, -.26], [.235, -.05], [.23, .14], [.16, .27], [.08, .32], [0, .33]], 10, '#fff'); for (const s of [-1, 1]) g.ball(s * .22, .17, 0, .095, '#eee', 7); }));
    this.head = im(shape(g => { g.ball(0, .02, 0, .185, '#fff', 12, 1.08); g.cyl(0, -.26, 0, .075, .14, '#eee', 7); for (const s of [-1, 1]) { g.lathe(s * .066, .045, .165, [[0, -.042], [.032, 0], [0, .042]], 7, '#16181c'); g.bead(s * .185, .01, 0, .048, '#ddd', 6); } g.bead(0, -.005, .19, .038, '#eee', 6); }));
    this.mouth = im(shape(g => g.lathe(0, 0, 0, [[0, -.075], [.045, -.045], [.06, 0], [.045, .045], [0, .075]], 8, '#6b1f25'))); this.mouth.castShadow = false;
    this.hair = im(shape(g => { g.lathe(0, 0, 0, [[.17, -.1], [.205, -.02], [.205, .08], [.15, .19], [0, .24]], 11, '#fff'); g.ball(0, -.02, -.07, .185, '#eee', 9); }));
    this.arm = im(shape(g => { g.lathe(0, 0, 0, [[0, -.32], [.06, -.29], [.05, -.2], [.055, .18], [.075, .27], [0, .31]], 7, '#fff'); }), MAX * 2);
    this.leg = im(shape(g => { g.lathe(0, 0, 0, [[.075, -.36], [.08, 0], [.105, .3], [0, .36]], 7, '#fff'); g.box(0, -.44, .05, .14, .12, .28, '#3a3a3a'); }), MAX * 2);
    this.brolly = im(shape(g => { g.cyl(0, 0, 0, .018, 1.05, '#444', 5); for (let i = 0; i < 8; i++) g.at(0, .72, 0, i * Math.PI / 4, () => { g.quad('f', [-.34, 0, .82], [.34, 0, .82], [0, .34, 0], [0, .34, 0], i % 2 ? '#fff' : '#ddd'); g.quad('f', [.34, 0, .82], [-.34, 0, .82], [0, .33, 0], [0, .33, 0], '#777'); }); }));
    this.splat = im(shape(g => { g.lathe(0, 0, 0, [[.2, -.04], [.19, .05], [.12, .13], [0, .16]], 9, '#fff'); g.ball(.14, -.09, .1, .05, '#fff', 6, 1.6); g.ball(-.1, -.12, .13, .045, '#f3f6ee', 6, 1.8); }));
    this.gun = im(shape(g => { g.box(0, 0, .15, .08, .12, .5, '#efb23c'); g.box(0, -.12, 0, .07, .14, .1, '#38444a'); g.box(0, .12, .1, .1, .12, .22, '#7fd0ea'); }), 6);
    this.vest = im(shape(g => { g.lathe(0, 0, 0, [[.235, -.26], [.25, -.05], [.245, .14], [.18, .26]], 10, '#d9f22e'); g.lathe(0, -.02, 0, [[.256, -.05], [.256, .02]], 10, '#eef2f2'); }), 6);
    // Points people can appear at
    this.spots = []; for (const p of city.paths) { const len = Math.hypot(p[2] - p[0], p[3] - p[1]), n = Math.max(1, Math.round(len / 7)); for (let i = 0; i <= n; i++) for (let k = 0; k < Math.max(1, Math.round(p[4])); k++) this.spots.push({ x: p[0] + (p[2] - p[0]) * i / n, z: p[1] + (p[3] - p[1]) * i / n, p }); }
    for (let i = 0; i < MAX; i++) { const o = { i, alive: false, parts: [...Array(6)].map(() => ({ p: new V(), q: new Q(), fp: new V(), fq: new Q() })), pos: new V(), yaw: 0 }; this.list.push(o); }
  }
  y(o) { return o.path[5] ?? this.city.groundY(o.pos.x, o.pos.z); }

  spawn(o, near, first) {
    let s = null; for (let k = 0; k < 110; k++) { const t = pick(this.spots), d = Math.hypot(t.x - near.x, t.z - near.z); if (d < 125 && (first ? d > 6 : d > 55)) { s = t; break; } }
    if (!s) return false; this.fill(o, s.p, s.x, s.z);
    if (Math.random() < .82) this.give(o, this.want && Math.random() < .28 ? this.want : randomKind());
    o.brolly = (!o.kind || !LOOT[o.kind].head) && Math.random() < this.wary;
    this.paint(o); return true;
  }
  // Put a fresh person on a path, starting near x, z.
  fill(o, p, x, z) {
    this.retire(o); const len = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1;
    Object.assign(o, { alive: true, path: p, len, dx: (p[2] - p[0]) / len, dz: (p[3] - p[1]) / len, dir: Math.random() > .5 ? 1 : -1, off: rnd(-1.1, 1.1) * (p[5] === undefined ? 1 : .78), state: 'walk', timer: rnd(2, 14), speed: rnd(.9, 1.7), phase: rnd(0, 6), cool: 0, splatted: 0, under: 0, goal: null, item: null, kind: null, hold: 0, cop: false, bald: false, brolly: false, fist: 0, startled: 0, size: rnd(.92, 1.1), wide: rnd(.92, 1.25), swim: 0, tag: null, home: null });
    o.pos.set(x - o.dz * o.off, 0, z + o.dx * o.off); o.along = (o.pos.x - p[0]) * o.dx + (o.pos.z - p[1]) * o.dz; o.pos.y = this.y(o); o.yaw = Math.atan2(o.dx * o.dir, o.dz * o.dir);
  }
  // Clear someone away along with everything they were holding or wearing.
  retire(o) { this.clearRag(o); if (o.item) this.scene.remove(o.item); if (o.extra) this.scene.remove(o.extra); o.item = o.extra = o.kind = null; o.tag = null; o.alive = false; }
  slot(g) { let best = this.list.find(o => !o.alive); if (best) return best; let bd = 0; for (const o of this.list) { if (o.tag || o.rag) continue; const d = Math.hypot(o.pos.x - g.x, o.pos.z - g.z); if (d > bd) { bd = d; best = o; } } return best; }
  // A particular person for a mission, standing on their mark.
  cast(tag, c, g) {
    const o = this.slot(g); if (!o) return null; this.fill(o, [c.x, c.z, c.x + .01, c.z, 1, c.y], c.x, c.z);
    Object.assign(o, { tag, home: c, off: 0, along: 0, len: .01, dx: 1, dz: 0, dir: 1, speed: .8, state: 'stand', timer: 1e9, yaw: c.yaw ?? rnd(0, 6), cop: !!c.cop, size: c.size || rnd(.96, 1.08), wide: c.wide || rnd(.95, 1.12) }); o.pos.set(c.x, this.y(o), c.z);
    if (c.kind) this.give(o, c.kind); this.paint(o, c); if (c.wear) { o.extra = new THREE.Mesh(this.costumes[c.wear] ||= shape(WARDROBE[c.wear]), this.torso.material); o.extra.castShadow = true; this.scene.add(o.extra); } return o;
  }
  sees(x, y, z, g) { const d = Math.hypot(g.x - x, g.y - y, g.z - z) || 1, h = this.phys.cast({ x, y, z }, { x: (g.x - x) / d, y: (g.y - y) / d, z: (g.z - z) / d }, d); return !h || h.timeOfImpact > d - 1; }
  // Send one of the gull patrol to a street that has a clear view of the gull, behind its back if possible.
  patrol(g, fx, fz) {
    let best = null, bs = -1e9; for (let k = 0; k < 70; k++) { const t = pick(this.spots), dx = t.x - g.x, dz = t.z - g.z, d = Math.hypot(dx, dz); if (d < 28 || d > 78) continue; const y = t.p[5] ?? this.city.groundY(t.x, t.z), s = -(dx * fx + dz * fz) / d * 20 - Math.abs(d - 42) * .3 - (t.p[5] ? 12 : 0); if (s > bs && this.sees(t.x, y + 1.6, t.z, g)) { bs = s; best = t; } }
    if (!best) return false; const o = this.slot(g); if (!o) return false; this.fill(o, best.p, best.x, best.z); o.cop = true; o.lost = 0; o.cool = 1.5; this.paint(o); return true;
  }
  // A burst of extra people along a path.
  crowd(path, n, g) { const len = Math.hypot(path[2] - path[0], path[3] - path[1]); for (let i = 0; i < n; i++) { const o = this.slot(g); if (!o) return; const k = Math.random(); this.fill(o, path, path[0] + (path[2] - path[0]) * k, path[1] + (path[3] - path[1]) * k); o.off = rnd(-2.6, 2.6); o.speed = rnd(1.5, 2.4); if (Math.random() < .7) this.give(o, randomKind()); this.paint(o); } }
  give(o, kind) { o.kind = kind; o.item = this.loot.mesh(kind); this.scene.add(o.item); }
  paint(o, look = {}) {
    const i = o.i, set = (m, k, h) => m.setColorAt(k, c.set(h)), sk = look.skin || pick(SKIN); set(this.torso, i, o.cop ? '#38506b' : look.shirt || pick(SHIRT)); set(this.head, i, sk); set(this.mouth, i, '#fff'); set(this.hair, i, look.hair || pick(HAIR)); set(this.arm, i * 2, sk); set(this.arm, i * 2 + 1, sk); const l = o.cop ? '#27323d' : look.legs || pick(LEGS); set(this.leg, i * 2, l); set(this.leg, i * 2 + 1, l); set(this.brolly, i, pick(SHIRT));
    for (const m of [this.torso, this.head, this.hair, this.arm, this.leg, this.brolly, this.mouth]) m.instanceColor.needsUpdate = true;
  }
  // The gull takes whatever this person has.
  take(o) { const k = o.kind; if (o.item) this.scene.remove(o.item); o.item = null; o.kind = null; if (k === 'wig') o.bald = true; if (EASY.has(o.state)) return k; o.state = 'cross'; o.timer = rnd(3, 5); o.fist = 1; o.hold = 0; return k; }
  itemPos(o, out = new V()) { return o.item ? out.copy(o.item.position) : out.copy(o.pos).setY(o.pos.y + 1.2); }

  // Everybody within r of a point (up to 6 above or below that). cops: include the patrol.
  around(pos, r, cops) { return this.list.filter(o => o.alive && !o.rag && o.state !== 'up' && (cops || !o.cop) && Math.hypot(o.pos.x - pos.x, o.pos.z - pos.z) < r && Math.abs(o.pos.y - pos.y) < r + 6); }
  // Put someone in a state for a while: laugh, freeze, ears, mosh, lure (runs to the point) or flee (runs from it). Umbrellas come down.
  set(o, state, secs, at) { if (o.brolly) { o.brolly = false; o.under = 14; } o.state = state; o.timer = secs; o.fist = 0; o.startled = state === 'flee' || state === 'ears' ? .5 : 0; o.goal = at || null; if (state === 'flee' && at) o.fleeYaw = Math.atan2(o.pos.x - at.x, o.pos.z - at.z) + rnd(-.4, .4); }
  // Whatever they are holding or wearing leaves them, upwards.
  fling(o, vel) { if (!o.kind) return; const p = this.itemPos(o), k = o.kind, under = o.brolly || o.under > 0; this.scene.remove(o.item); o.item = null; o.kind = null; if (k === 'wig') o.bald = true; this.loot.drop(k, p.setY(p.y + .4), vel, { brolly: under }); }
  scare(pos, r) { // a scream: drop everything
    let n = 0; for (const o of this.list) if (o.alive && !o.rag && o.pos.distanceTo(pos) < r + 6 && Math.hypot(o.pos.x - pos.x, o.pos.z - pos.z) < r) {
      n++; if (o.cop) { o.startled = .7; o.state = 'cross'; o.timer = 1.5; continue; } this.set(o, 'flee', rnd(2.5, 4), pos); o.startled = .7; this.fling(o, new V(rnd(-2, 2), rnd(5, 8), rnd(-2, 2)));
    } return n;
  }

  knock(o, dir, power) {
    if (o.rag || !o.alive) return false; const live = this.list.filter(p => p.rag); if (live.length > 6) { live.sort((a, b) => b.ragT - a.ragT); this.clearRag(live[0]); live[0].state = 'walk'; }
    if (o.kind) { const p = this.itemPos(o), k = o.kind; this.scene.remove(o.item); o.item = null; o.kind = null; if (k === 'wig') o.bald = true; o.dropped = this.loot.drop(k, p, new V(dir.x * power * .3 + rnd(-1, 1), rnd(4, 7), dir.z * power * .3 + rnd(-1, 1))); }
    const R = this.phys.R, w = this.phys.world, gr = this.phys.pack(GROUP.RAG, GROUP.STATIC), C = R.ColliderDesc, B = [];
    const shapes = [C.capsule(.14, .2), C.ball(.19), C.capsule(.2, .07), C.capsule(.2, .07), C.capsule(.28, .09), C.capsule(.28, .09)];
    o.parts.forEach((p, i) => { const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.p.x, p.p.y + .05, p.p.z).setRotation(p.q).setLinearDamping(.15).setAngularDamping(1.4)); w.createCollider(shapes[i].setDensity(i ? .7 : 1.3).setFriction(.9).setRestitution(.25).setCollisionGroups(gr), b); B.push(b); });
    const J = (a, b, A, D) => w.createImpulseJoint(R.JointData.spherical({ x: A[0], y: A[1], z: A[2] }, { x: D[0], y: D[1], z: D[2] }), B[a], B[b], true), s = o.size;
    J(0, 1, [0, .32 * s, 0], [0, -.2 * s, 0]); J(0, 2, [-.25 * s, .2 * s, 0], [0, .27 * s, 0]); J(0, 3, [.25 * s, .2 * s, 0], [0, .27 * s, 0]); J(0, 4, [-.1 * s, -.28 * s, 0], [0, .36 * s, 0]); J(0, 5, [.1 * s, -.28 * s, 0], [0, .36 * s, 0]);
    const k = power * .62; B.forEach((b, i) => b.setLinvel({ x: dir.x * k * (i < 2 ? 1.15 : .8), y: 3.4 + power * .13 + Math.random(), z: dir.z * k * (i < 2 ? 1.15 : .8) }, true)); B[0].setAngvel({ x: dir.z * 9, y: rnd(-5, 5), z: -dir.x * 9 }, true);
    o.rag = B; o.ragT = 0; o.brolly = false; o.state = 'rag'; o.fist = 0; return true;
  }
  clearRag(o) { if (o.rag) { o.rag.forEach(b => this.phys.world.removeRigidBody(b)); o.rag = null; } }

  update(dt, t, gull, game) {
    const g = gull.pos; let spawned = 0;
    if ((this.look = (this.look || 0) - dt) < 0) { this.look = .7; for (const [p, n] of this.city.regulars || []) { const d = Math.hypot(p[0] - g.x, p[1] - g.z); if (d < 16 || d > 110 || this.list.filter(o => o.alive && o.path === p).length >= n) continue; const o = this.slot(g), k = Math.random(); if (o) { this.fill(o, p, p[0] + (p[2] - p[0]) * k, p[1] + (p[3] - p[1]) * k); this.give(o, randomKind()); this.paint(o); } } } // places that always have somebody in them
    for (const o of this.list) {
      if (!o.alive) { if (spawned < 2) { spawned++; this.spawn(o, g, game.fresh); } continue; }
      const dx = g.x - o.pos.x, dz = g.z - o.pos.z, far = Math.hypot(dx, dz); if (far > 150 || (o.cop && !o.tag && this.heat < 1 && far > 45)) { this.retire(o); continue; }
      o.cool = Math.max(0, o.cool - dt); o.startled = Math.max(0, o.startled - dt); o.splatted = Math.max(0, o.splatted - dt); o.under = Math.max(0, o.under - dt); o.timer -= dt;
      if (o.rag) { this.ragdoll(o, dt, game); continue; }
      let move = 0; const near = far < 26 && g.y - o.pos.y < 18;
      if (o.state === 'up') { o.upT += dt; if (o.upT > .7) { o.state = 'cross'; o.timer = 3; o.fist = 1; } }
      else if (o.state === 'flee') { o.yaw = o.fleeYaw; move = 3.6; if (o.timer < 0) { o.state = 'walk'; o.timer = 6; } }
      else if (o.state === 'laugh' || o.state === 'freeze' || o.state === 'mosh') { if (o.timer < 0) { o.state = 'walk'; o.timer = 8; } }
      else if (o.state === 'ears') { if (o.goal) o.yaw += Math.atan2(Math.sin(Math.atan2(o.goal.x - o.pos.x, o.goal.z - o.pos.z) - o.yaw), Math.cos(Math.atan2(o.goal.x - o.pos.x, o.goal.z - o.pos.z) - o.yaw)) * Math.min(1, dt * 7); if (o.timer < 0) { o.state = 'walk'; o.timer = 7; } }
      else if (o.state === 'lure') { const ex = o.goal.x - o.pos.x, ez = o.goal.z - o.pos.z; if (Math.hypot(ex, ez) > .6) { o.yaw = Math.atan2(ex, ez); move = 4.4; } else o.yaw = Math.atan2(dx, dz); if (o.timer < 0) { o.state = 'walk'; o.timer = 9; } }
      else if (o.state === 'cross') { o.yaw = Math.atan2(dx, dz); o.fist = 1; if (o.timer < 0) { o.state = 'walk'; o.fist = 0; o.timer = 9; } }
      else if (o.cop) {
        if (!o.tag && (o.look = (o.look || 0) - dt) < 0) { o.look = .6; o.lost = this.sees(o.pos.x, o.pos.y + 1.6, o.pos.z, g) ? 0 : (o.lost || 0) + .6; if (o.lost > 4) { this.retire(o); continue; } } // lost sight of the gull: stand down
        o.yaw = Math.atan2(dx, dz); const calm = o.tag && this.heat < 1; if (calm) { if (Math.hypot(o.home.x - o.pos.x, o.home.z - o.pos.z) > 1.5) { o.yaw = Math.atan2(o.home.x - o.pos.x, o.home.z - o.pos.z); move = 2; } } else if (o.path[5]) o.fist = .6; else if (far > 14 && far < 70) { const a = o.i * 2.1; o.yaw = Math.atan2(dx + Math.cos(a) * 8, dz + Math.sin(a) * 8); move = 3.3; } else if (far < 9) move = -2.2; else o.fist = .6; // fan out, and step back to get a shot
        if (far < 34 && o.cool <= 0 && this.heat >= 1) { o.cool = rnd(1.4, 2.6); const from = v1.set(o.pos.x + Math.sin(o.yaw) * .6, o.pos.y + 1.4, o.pos.z + Math.cos(o.yaw) * .6), sp = 25, tt = from.distanceTo(g) / sp, aim = v2.copy(g).addScaledVector(gull.vel, tt * rnd(.55, .95)); aim.y += 3.5 * tt * tt; game.squirt(from, aim.sub(from).normalize().multiplyScalar(sp)); }
      } else if (o.state === 'stand') { if (near && o.kind) o.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - o.yaw), Math.cos(Math.atan2(dx, dz) - o.yaw)) * dt * 3; if (o.timer < 0) { o.state = 'walk'; o.timer = rnd(6, 18); } }
      else {
        move = o.speed; o.along += o.dir * move * dt; if (o.along < 0 || o.along > o.len) { o.dir *= -1; o.along = Math.min(o.len, Math.max(0, o.along)); } if (o.timer < 0) { o.state = 'stand'; o.timer = rnd(2, 7); }
        const tx = o.path[0] + o.dx * o.along - o.dz * o.off, tz = o.path[1] + o.dz * o.along + o.dx * o.off, ex = tx - o.pos.x, ez = tz - o.pos.z, el = Math.hypot(ex, ez), want = el > 1.2 ? Math.atan2(ex, ez) : Math.atan2(o.dx * o.dir, o.dz * o.dir);
        o.yaw += Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw)) * Math.min(1, dt * 6); if (el <= 1.2) { o.pos.x += ex * Math.min(1, dt * 4); o.pos.z += ez * Math.min(1, dt * 4); }
      }
      if (move && !(o.state === 'walk' && !o.cop)) { const nx = o.pos.x + Math.sin(o.yaw) * move * dt, nz = o.pos.z + Math.cos(o.yaw) * move * dt; if (this.free(o, nx, nz, move)) { o.pos.x = nx; o.pos.z = nz; } } else if (move) { o.pos.x += Math.sin(o.yaw) * move * dt; o.pos.z += Math.cos(o.yaw) * move * dt; }
      o.pos.y = this.y(o); o.phase += dt * (move ? 2.6 + Math.abs(move) * 1.9 : 0) * (move < 0 ? -1 : 1); o.moving = Math.abs(move); if (o.state === 'freeze' && far < 45 && (o.spin = (o.spin || 0) - dt) < 0) { o.spin = .11; const a = t * 6; this.fx.add(v1.set(o.pos.x + Math.sin(a) * .3, o.pos.y + 2.35, o.pos.z + Math.cos(a) * .3), v2.set(0, 0, 0), '#ffffff', .75, [.7, .7, .7], 0); } this.pose(o, t, near); this.draw(o, t);
    }
    for (const m of [this.torso, this.head, this.mouth, this.hair, this.arm, this.leg, this.brolly, this.splat, this.gun, this.vest]) m.instanceMatrix.needsUpdate = true;
  }
  free(o, x, z, move = 1) { // keep runners off the sea, the edge and out of walls
    if (o.path[5] !== undefined) { const p = o.path, a = (x - p[0]) * o.dx + (z - p[1]) * o.dz, b = -(x - p[0]) * o.dz + (z - p[1]) * o.dx; return a > -1 && a < o.len + 1 && Math.abs(b) < 1.4; }
    const y = this.city.groundY(x, z); if (Math.abs(y - o.pos.y) > .7 || y < .1) return false; return !this.phys.cast({ x: o.pos.x, y: o.pos.y + .9, z: o.pos.z }, { x: Math.sin(o.yaw) * Math.sign(move), y: 0, z: Math.cos(o.yaw) * Math.sign(move) }, .7);
  }
  pose(o, t, near) {
    const s = o.size, sw = Math.sin(o.phase), run = o.moving > 3 ? 1.35 : o.moving ? .62 : 0, P = o.parts, bob = Math.abs(Math.cos(o.phase)) * .04 * (o.moving ? 1 : 0); qy.setFromAxisAngle(v1.set(0, 1, 0), o.yaw);
    const put = (k, x, y, z, rx, rz, L) => { q1.setFromEuler(E.set(rx, 0, rz)); v2.set(0, -L, 0).applyQuaternion(q1); v2.x += x; v2.y += y + bob; v2.z += z; v2.multiplyScalar(s).applyQuaternion(qy).add(o.pos); P[k].p.copy(v2); P[k].q.copy(qy).multiply(q1); };
    const st = o.state, lean = st === 'flee' ? .25 : st === 'laugh' ? .42 + Math.sin(t * 13 + o.i) * .1 : st === 'mosh' ? .15 + Math.abs(Math.sin(t * 8.5 + o.i * .1)) * .6 : 0; put(0, 0, 1.12, 0, lean, Math.sin(t * 1.3 + o.i) * .02, 0); if (st === 'laugh' || st === 'mosh') put(1, 0, 1.63 - lean * .16, lean * .42, st === 'laugh' ? -.3 + Math.sin(t * 13 + o.i) * .2 : lean * 1.2, Math.sin(o.i) * .2, 0); else put(1, 0, 1.63, lean * .3, st === 'freeze' ? .1 : (near ? -.25 : 0) + (o.fist ? -.2 : 0), st === 'freeze' ? .5 : 0, 0);
    let aR = -sw * run, aL = sw * run, zR = .12, zL = -.12; if (o.kind && !LOOT[o.kind].head && !LOOT[o.kind].chest) { aR = -1.25; zR = .02; } if (o.brolly) { aL = -2.2; zL = .1; } if (o.fist) { aR = -2.7 + Math.sin(t * 16 + o.i) * .35; zR = .1; } if (o.state === 'flee' || o.startled > 0) { aR = -2.8 + Math.sin(t * 19) * .3; aL = -2.8 - Math.sin(t * 19) * .3; zR = -.35; zL = .35; } if (st === 'laugh') { aR = aL = -.95 + Math.sin(t * 13 + o.i) * .12; zR = -.6; zL = .6; } else if (st === 'freeze') { aR = -1.5; aL = .5; } else if (st === 'mosh') { aR = -2.9 + Math.sin(t * 8.5) * .2; aL = o.i % 2 ? -2.9 : -.4; } else if (st === 'lure') { aR = -1.9 + Math.sin(o.phase) * .3; aL = -1.9 - Math.sin(o.phase) * .3; } else if (st === 'ears') { aR = aL = -2.5; zR = -.62; zL = .62; } else if (o.cop && st !== 'flee') { aR = -1.5; aL = -1.35; zL = .35; }
    put(PART.armL, -.26, 1.34, 0, aL, zL, .27); put(PART.armR, .26, 1.34, 0, aR, zR, .27); put(PART.legL, -.1, .82, 0, -sw * run, 0, .36); put(PART.legR, .1, .82, 0, sw * run, 0, .36);
    if (o.state === 'up') { const k = Math.min(1, o.upT / .7), e = k * k * (3 - 2 * k); for (const p of P) { p.p.lerpVectors(p.fp, v1.copy(p.p), e); p.q.copy(q2.copy(p.fq).slerp(p.q, e)); } }
  }
  ragdoll(o, dt, game) {
    o.ragT += dt; let wet = 0, sp = 0; o.rag.forEach((b, i) => { const p = b.translation(), q = b.rotation(); o.parts[i].p.set(p.x, p.y, p.z); o.parts[i].q.set(q.x, q.y, q.z, q.w); if (p.y < .1 && this.city.groundY(p.x, p.z) < 0) { wet++; const v = b.linvel(); b.setLinvel({ x: v.x * .95, y: v.y * .84 + (.02 - p.y) * (i < 2 ? 2.2 : 1.2), z: v.z * .95 }, true); } if (!i) { const v = b.linvel(); sp = Math.hypot(v.x, v.y, v.z); } });
    const p = o.parts[0].p; o.pos.set(p.x, o.pos.y, p.z); if (wet > 2 && !o.swim) { o.swim = 1; game.splash(p, o); } this.draw(o, o.ragT * 3);
    if (p.y < -12) { this.retire(o); return; }
    if (o.swim) { if (o.ragT > 12) this.retire(o); return; }
    if ((o.ragT > 3.2 && sp < .6) || o.ragT > 8) { this.clearRag(o); for (const q of o.parts) { q.fp.copy(q.p); q.fq.copy(q.q); } const gy = this.y(o); if (Math.abs(p.y - gy) > 2.4 || gy < .1) { this.retire(o); return; } o.pos.set(p.x, gy, p.z); o.state = 'up'; o.upT = 0; o.moving = 0; o.along = (o.pos.x - o.path[0]) * o.dx + (o.pos.z - o.path[1]) * o.dz; }
  }
  draw(o, t) {
    const veil = this.eye && v2.set(o.pos.x, o.pos.y + 1.2, o.pos.z).distanceToSquared(this.eye) < 2.6, i = o.i, s = veil ? .0001 : o.size, P = o.parts, // whoever is right in front of the camera steps out of shot
      S = v1.set(s, s, s), hide = m => M.makeScale(0, 0, 0), W = v2.set(s * o.wide, s, s * o.wide), T = P[0], H = P[1];
    M.compose(T.p, T.q, W); this.torso.setMatrixAt(i, M); M.compose(H.p, H.q, S); this.head.setMatrixAt(i, M);
    const on = (m, k, x, y, z, sc = s) => { q1.copy(H.q); m.setMatrixAt(k, M.compose(new V(x, y, z).multiplyScalar(s).applyQuaternion(H.q).add(H.p), H.q, new V(sc, sc, sc))); }, off = (m, k) => m.setMatrixAt(k, hide());
    if (o.startled > 0 || o.rag || o.state === 'flee' || o.state === 'laugh' || o.state === 'mosh' || o.fist === 1) on(this.mouth, i, 0, -.095, .155); else on(this.mouth, i, 0, -.085, .152, s * .42);
    if (o.bald || (o.kind === 'wig')) off(this.hair, i); else on(this.hair, i, 0, .045, -.012); if (o.splatted > 0) on(this.splat, i, 0, .17, .02, s * 1.15); else off(this.splat, i);
    this.arm.setMatrixAt(i * 2, M.compose(P[2].p, P[2].q, S)); this.arm.setMatrixAt(i * 2 + 1, M.compose(P[3].p, P[3].q, S)); this.leg.setMatrixAt(i * 2, M.compose(P[4].p, P[4].q, S)); this.leg.setMatrixAt(i * 2 + 1, M.compose(P[5].p, P[5].q, S));
    if (o.brolly) { const hand = new V(0, -.3, 0).multiplyScalar(s).applyQuaternion(P[2].q).add(P[2].p); q1.setFromAxisAngle(new V(0, 1, 0), o.yaw); this.brolly.setMatrixAt(i, M.compose(hand, q1, S)); } else off(this.brolly, i);
    if (i < 6) { off(this.gun, i); off(this.vest, i); } if (o.cop) { const k = this.copSlot(o); if (k >= 0) { this.vest.setMatrixAt(k, M.compose(T.p, T.q, W)); const hand = new V(0, -.3, .06).multiplyScalar(s).applyQuaternion(P[3].q).add(P[3].p); q1.setFromAxisAngle(new V(0, 1, 0), o.yaw); this.gun.setMatrixAt(k, M.compose(hand, q1, S)); } }
    if (o.extra) { o.extra.position.copy(T.p); o.extra.quaternion.copy(T.q); o.extra.scale.set(s * o.wide, s, s * o.wide); }
    if (o.item) { o.item.visible = !veil; const hd = LOOT[o.kind].head; if (LOOT[o.kind].chest) { o.item.position.copy(new V(0, -.02, .02).multiplyScalar(s).applyQuaternion(T.q).add(T.p)); o.item.quaternion.copy(T.q); } else if (hd) { o.item.position.copy(new V(0, .14, 0).multiplyScalar(s).applyQuaternion(H.q).add(H.p)); o.item.quaternion.copy(H.q); } else { o.item.position.copy(new V(0, -.3, .02).multiplyScalar(s).applyQuaternion(P[3].q).add(P[3].p)); q1.setFromAxisAngle(new V(0, 1, 0), o.yaw); o.item.quaternion.copy(q1); } }
  }
  copSlot(o) { let k = 0; for (const q of this.list) { if (q === o) return k < 6 ? k : -1; if (q.alive && q.cop) k++; } return -1; }
}
