// The Kemptown Mob: rival gulls. They rob the same people, mug you for what you are carrying, and keep nests you can raid.
// Clean out all their nests and the boss turns up. Beat him and they work for you, until you raid them again.
import * as THREE from 'three';
import { shape } from './mesher.js';
import { randomKind, LOOT } from './loot.js';

const V = THREE.Vector3, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new V(), v1 = new V(), v2 = new V(), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const N = 6, BOSS = N, DARK = '#4a4f5c', TIP = '#1d1f26', HEAD = '#d9d4cb', RED = '#8a3fd1';

// One gull in one piece, wings spread. `wing` marks how far along a wing each corner is; the shader folds and flaps from that.
function model() {
  const body = shape(g => {
    g.lathe(0, 0, 0, [[0, -.36], [.2, -.3], [.31, -.08], [.3, .1], [.17, .28], [0, .34]], 9, i => i % 9 < 5 ? DARK : HEAD); g.ball(0, .02, .02, .34, HEAD, 10, .86); g.ball(0, .1, -.1, .33, DARK, 10, .8); g.ball(0, .03, -.38, .22, DARK, 8, .8);
    for (let i = -1; i <= 1; i++) g.quad('f', [i * .08 - .07, .06, -.5], [i * .08 + .07, .06, -.5], [i * .15 + .08, .03, -.95], [i * .15 - .08, .03, -.95], i ? HEAD : '#eee9df');
    g.beam([0, .1, .26], [0, .46, .52], .27, HEAD); g.ball(0, .5, .56, .19, HEAD, 10); g.beam([0, .47, .7], [0, .44, 1.02], .085, '#e8a21c'); g.beam([0, .44, 1], [0, .37, 1.05], .06, '#e23b35');
    for (const s of [-1, 1]) { g.ball(s * .13, .54, .66, .05, '#ff5a3a', 7); g.beam([s * .19, .64, .6], [s * .06, .57, .75], .045, TIP); g.beam([s * .12, -.2, -.04], [s * .12, -.42, -.12], .04, '#c98a6a'); }
    for (let i = 0; i < 9; i++) { const a = i * .698, b = a + .698, P = t => [Math.cos(t) * .2, .27 + Math.sin(t) * .1, .4 - Math.sin(t) * .14]; g.beam(P(a), P(b), .1, RED); } g.quad('f', [-.02, .3, .22], [.16, .34, .2], [.2, .2, .02], [.04, .16, .02], RED); // the Mob wears purple
  });
  const wings = shape(g => { for (const s of [-1, 1]) { const P = [[.2, .3, -.28], [.75, .38, -.3], [1.2, .28, -.3], [1.75, -.05, -.24]]; for (let i = 0; i < 3; i++) { const [x0, a0, b0] = P[i], [x1, a1, b1] = P[i + 1], c = i > 1 ? TIP : DARK, A = [s * x0, .16, a0], B = [s * x0, .16, b0], C = [s * x1, .16, b1], D = [s * x1, .16, a1], q = s > 0 ? [A, D, C, B] : [B, C, D, A]; g.quad('f', ...q, c); g.quad('f', ...q.slice().reverse().map(p => [p[0], .13, p[2]]), i > 1 ? '#3a3f4a' : HEAD); } } });
  const n1 = body.attributes.position.count, n2 = wings.attributes.position.count, g = new THREE.BufferGeometry(), wing = new Float32Array(n1 + n2); for (let i = 0; i < n2; i++) { const x = wings.attributes.position.getX(i); wing[n1 + i] = x - Math.sign(x) * .2; }
  for (const k of ['position', 'normal', 'color']) { const a = body.attributes[k].array, b = wings.attributes[k].array, o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); g.setAttribute(k, new THREE.BufferAttribute(o, 3)); } g.setAttribute('wing', new THREE.BufferAttribute(wing, 1)); return g;
}

export class Gang {
  // d: the parts of the game this needs. See the call in main.js.
  constructor(d) {
    Object.assign(this, d); this.st = this.save.mob ||= { raided: {}, truce: false, won: 0 }; this.war = 0; this.cool = 12; this.raid = null; this.raidT = 150; this.kev = null;
    const g = model(); this.flapA = new THREE.InstancedBufferAttribute(new Float32Array((N + 1) * 2), 2); g.setAttribute('flap', this.flapA);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.vertexShader = 'attribute float wing; attribute vec2 flap;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if (wing != 0.) { float w = abs(wing) * flap.y, a = flap.x * (.6 + .5 * abs(wing)); transformed.x = sign(wing) * (.2 + w * cos(a)); transformed.y += w * sin(a); }'); };
    this.m = new THREE.InstancedMesh(g, mat, N + 1); this.m.frustumCulled = false; this.m.castShadow = true; this.scene.add(this.m);
    this.list = Array.from({ length: N + 1 }, (_, i) => ({ i, boss: i === BOSS, size: i === BOSS ? 2.1 : 1.12, alive: false, pos: new V(), vel: new V(), yaw: 0, st: 'roam', t: 0, item: null, to: new V(), ph: Math.random() * 6, open: 1, cool: 0, climb: 0, look: 0, wait: i * .7 })); for (const r of this.list) this.m.setMatrixAt(r.i, M.makeScale(0, 0, 0));
    this.nests = this.city.mob.map(n => { const o = new THREE.Group(); o.position.set(...n.at); const t = new THREE.Mesh(this.twig, this.mat); t.castShadow = true; o.add(t); const b = this.beam('#a45cff'); b.scale.set(.8, .8, .8); o.add(b); const pile = new THREE.Group(); o.add(pile); this.scene.add(o); const q = { ...n, o, b, t, pile, w: o.position, stock: [], wait: 0, took: 0, T: 0 }; this.fillUp(q); return q; });
  }
  fillUp(n) { while (n.stock.length < Math.min(4, Math.max(3, this.cap()))) n.stock.push(randomKind()); this.heap(n); }
  heap(n) { n.pile.clear(); n.stock.forEach((k, i) => { const m = this.loot.mesh(k), a = i * 2.2; m.position.set(Math.sin(a) * .4, .14 + i * .05, Math.cos(a) * .4); m.rotation.set(.3, a, .2); n.pile.add(m); }); }
  get raided() { return Object.keys(this.st.raided).length; }
  // Nests with something worth taking, for the pull that helps you land on them
  open() { return this.nests.filter(n => n.stock.length && !n.wait); }
  hot(r) { return r.alive && r.st !== 'out' && (r.boss || r.item || r.st === 'mug' || r.st === 'loot' || this.jobs().wants('rival')); }

  hold(r, kind) { this.free(r); r.kind = kind; r.item = this.loot.mesh(kind); this.scene.add(r.item); }
  free(r, drop) { if (!r.item) return; this.scene.remove(r.item); if (drop) this.loot.drop(r.kind, v1.copy(r.pos).setY(r.pos.y - .3).clone(), new V(r.vel.x * .3, 2, r.vel.z * .3)); r.item = null; r.kind = null; }
  gone(r) { this.free(r); r.alive = false; r.wait = rnd(3, 8); this.m.setMatrixAt(r.i, M.makeScale(0, 0, 0)); }
  put(r, x, y, z) { r.alive = true; r.pos.set(x, y, z); r.vel.set(0, 0, 0); r.yaw = rnd(0, 6.28); r.st = 'roam'; r.t = 0; r.cool = rnd(3, 9); r.hp = 3; }
  // Knocked out of the air: whatever it had falls out of its beak
  floor(r, dir) {
    const { snd, fx, G } = this; this.free(r, true); fx.feathers(r.pos, r.boss ? 26 : 16); snd.thud(1); this.squawk(.7); this.buzz(60); G.shake = .4; if (this.st.truce) { this.st.truce = false; this.st.raided = {}; this.toast('Truce over!', true); } if (r.st === 'loot' && this.raid) this.saved(r);
    if (r.boss) { r.hp--; if (r.hp <= 0) return this.beaten(r); r.st = 'out'; r.t = 2; this.toast(`Big Kev: ${r.hp} more`, true); } else { r.st = 'out'; r.t = 3.4; this.save.cash += 15; this.toast(['Beak off! +£15', 'Mob gull down +£15', 'Not today, sunshine +£15'][Math.floor(Math.random() * 3)]); } r.vel.set(dir.x * 9, 4, dir.z * 9); this.jobs().emit('rival', { boss: r.boss }); this.hud();
  }
  beaten(r) { this.gone(r); this.kev = null; Object.assign(this.st, { truce: true, raided: {}, won: this.st.won + 1 }); this.war = 0; this.save.cash += 300; this.snd.claim(); this.fx.feathers(this.gull.pos, 30); this.card('Big Kev\'s beaten', 'The Mob works for you now. +£300, and a cut of whatever they nick. Raid them and it all kicks off again.'); this.jobs().emit('boss'); this.store(); this.hud(); }
  squawk(k = 1) { if (!this.snd.a) return; const p = .62 * k; this.snd.osc('sawtooth', [[0, 820 * p], [.05, 1480 * p], [.22, 640 * p]], .2, .24, .015); }
  // Screaming scatters them. Not Kev.
  scream(pos) { let n = 0; for (const r of this.list) if (r.alive && !r.boss && r.st !== 'out' && r.pos.distanceTo(pos) < 17) { n++; if (r.st === 'loot' && this.raid) this.saved(r); this.free(r, true); r.st = 'flee'; r.t = 4; r.cool = 10; r.to.copy(r.pos).sub(pos).setY(0).normalize().multiplyScalar(70).add(r.pos).setY(r.pos.y + 14); } if (n) this.toast(n === 1 ? 'A Mob gull legs it' : `${n} Mob gulls leg it`); return n; }

  /* ---------- Raids, theirs and yours ---------- */
  saved(r) { const R = this.raid; R.left--; r.st = 'roam'; if (R.left > 0) { this.toast('One more to see off'); return; } this.raid = null; this.raidT = rnd(200, 320); this.save.cash += 60; this.snd.claim(); this.toast('Nest saved! +£60', true); if (this.G.course === R.n.l.id) this.G.course = null; this.jobs().emit('saved', {}); this.hud(); this.store(); }
  startRaid() {
    const g = this.gull.pos, L = this.mine().filter(n => { const d = n.w.distanceTo(g); return d > 45 && d < 330 && n.w.z > -420 && n.w.z < 200 && n.w.y < 60; }), n = L[Math.floor(Math.random() * L.length)]; if (!n) return false;
    const crew = this.list.filter(r => !r.boss && r.st !== 'mug').sort((a, b) => a.alive - b.alive).slice(0, 2); if (crew.length < 2) return false; crew.forEach((r, i) => { this.gone(r); this.put(r, n.w.x + (i ? 22 : -20), n.w.y + 12, n.w.z + 14); r.st = 'loot'; r.a = i * 3.1; }); this.raid = { n, t: 55, left: 2 }; this.toast(`The Mob's raiding ${n.l.name}!`, true); this.squawk(); if (!this.G.course && !this.G.carry.length) this.G.course = n.l.id; return true;
  }
  lostRaid() { const { n } = this.raid; this.raid = null; this.raidT = rnd(200, 320); if (this.G.course === n.l.id) this.G.course = null; const s = this.save.nests[n.l.id], fee = Math.min(this.save.cash, 25); s.stuff = s.stuff.slice(0, -3); for (let i = 0; i < 3 && n.pile.children.length; i++) n.pile.remove(n.pile.children[n.pile.children.length - 1]); this.save.cash -= fee; for (const r of this.list) if (r.st === 'loot') { this.hold(r, randomKind()); r.st = 'haul'; } this.toast(`Too late. They've had £${fee} of your stuff.`); this.hud(); this.store(); }
  cleaned(n) { n.stock = []; n.took = 0; n.wait = 110; this.heap(n); this.war = 22; this.cool = 0; this.save.cash += 40; const first = !this.st.raided[n.id]; this.st.raided[n.id] = 1; this.snd.claim(); this.jobs().emit('raid', { mob: n.id }); this.toast(`${n.name} cleaned out! +£40`, true); setTimeout(() => this.toast(this.raided >= this.nests.length ? 'Now you\'ve done it. Here comes Big Kev.' : first ? `${this.raided} of ${this.nests.length} Mob nests raided. Run!` : 'They saw that. Run!'), 1500); this.squawk(1.1); this.hud(); this.store(); }

  /* ---------- Every frame ---------- */
  update(dt, safe) { // safe: not a fair moment to be mugged
    const { gull, G } = this, g = gull.pos, st = this.st; this.war = Math.max(0, this.war - dt); this.cool = Math.max(0, this.cool - dt); safe ||= gull.stun > 0;
    for (const n of this.nests) {
      const d = n.w.distanceTo(g); n.b.visible = !!n.stock.length && !n.wait && d < 700; n.b.material.opacity = .3 + Math.sin(G.t * 3) * .1; n.pile.visible = d < 130; n.t.visible = d < 300; if (n.wait > 0 && (n.wait -= dt) <= 0) { n.wait = 0; this.fillUp(n); }
      if (n.stock.length && !n.wait && Math.hypot(n.w.x - g.x, n.w.z - g.z) < 3.4 && Math.abs(n.w.y - g.y) < 3.4) { if ((n.T -= dt) <= 0) { n.T = .24; const k = n.stock[n.stock.length - 1]; if (this.room()) { if (st.truce) { st.truce = false; st.raided = {}; this.toast('Truce over!', true); } if (this.pocket(k)) { n.stock.pop(); n.took++; this.heap(n); this.jobs().emit('nick', { kind: k, mob: true, place: null }); } } if (n.took && (!n.stock.length || !this.room())) this.cleaned(n); else if (!n.took && !this.room()) this.pocket(k); } } else if (d > 14) n.took = 0;
    }
    // Who is about: plenty of them on their own turf, a couple anywhere else in town
    const town = g.z > -400 && g.z < 230, near = Math.min(...this.nests.map(n => Math.hypot(n.w.x - g.x, n.w.z - g.z))), want = !town || this.quiet() ? 0 : g.x > 70 || near < 120 ? 5 : 2; let n = 0; for (const r of this.list) if (r.alive && !r.boss) n++;
    for (const r of this.list) { if (r.boss) continue; if (!r.alive) { r.wait -= dt; if (n < want && r.wait <= 0) { n++; const a = gull.yaw + rnd(-1.6, 1.6), d = rnd(95, 135); this.put(r, g.x + Math.sin(a) * d, 34, Math.min(150, Math.max(-380, g.z + Math.cos(a) * d))); } } else if (r.pos.distanceTo(g) > 230 && r.st !== 'loot') { if (r.item && r.st === 'haul') { const q = this.nests[r.i % 5]; if (!q.wait && q.stock.length < 6) { q.stock.push(r.kind); this.heap(q); } } this.gone(r); } }
    const K = this.list[BOSS], due = this.raided >= this.nests.length && !st.truce; if (due && !K.alive && !safe && town && (near < 170 || this.jobs().wants('boss')) && (K.wait -= dt) <= 0) { const a = gull.yaw + rnd(-.6, .6); this.put(K, g.x + Math.sin(a) * 60, g.y + 22, g.z + Math.cos(a) * 60); K.st = 'mug'; K.cool = 0; this.kev = K; this.card('Big Kev', 'He runs the Mob. Dive into him three times, and don\'t let him catch you from behind.'); this.squawk(.55); } else if (K.alive && (!due || K.pos.distanceTo(g) > 260)) { this.gone(K); K.wait = 4; this.kev = null; }
    // Every few minutes they have a go at one of yours
    if (this.raid) { if ((this.raid.t -= dt) <= 0) this.lostRaid(); else if (this.raid.n.w.distanceTo(g) > 420) { for (const r of this.list) if (r.st === 'loot') this.gone(r); this.raid = null; } } else { const hurry = this.jobs().cur?.on === 'saved'; if (hurry) this.raidT = Math.min(this.raidT, 6); if (!safe && !st.truce && !K.alive && !this.quiet() && (hurry || this.mine().length > 2) && (this.raidT -= dt) <= 0) if (!this.startRaid()) this.raidT = 8; }
    let mugs = this.list.filter(r => r.alive && r.st === 'mug' && !r.boss).length; const job = this.jobs().cur, loaded = G.carry.some(c => !c.gem && !(job?.cast && c.kind === job.kind)); // not for something a mission needs: they cannot have it
    for (const r of this.list) {
      if (!r.alive) continue; r.t -= dt; r.cool = Math.max(0, r.cool - dt); const d = r.pos.distanceTo(g); let speed = 11, perch = false;
      if (r.st === 'out') { r.vel.y -= 15 * dt; r.pos.addScaledVector(r.vel, dt); const h = this.phys.cast(v1.copy(r.pos).setY(r.pos.y + 1.5), { x: 0, y: -1, z: 0 }, 2.3), y = h ? r.pos.y + 1.5 - h.timeOfImpact + .45 : this.city.groundY(r.pos.x, r.pos.z) < 0 ? .4 : -99; if (r.pos.y < y) { r.pos.y = y; r.vel.set(r.vel.x * .8, 0, r.vel.z * .8); } r.yaw += dt * 9 * Math.min(1, Math.max(0, r.t - 1)); if (r.t <= 0) { r.st = r.boss ? 'mug' : 'flee'; r.t = 5; r.cool = r.boss ? 0 : 14; r.to.set(r.pos.x + rnd(-50, 50), 34, r.pos.z + rnd(-50, 50)); } this.draw(r, dt); continue; }
      if (!safe && gull.mode === 'fly' && d < (r.boss ? 2.7 : 1.9) && gull.speed > 14) { const f = gull.forward(v1), dx = r.pos.x - g.x, dz = r.pos.z - g.z, l = Math.hypot(dx, dz) || 1; if (gull.diving || (dx * f.x + dz * f.z) / l > .35) { const dir = f.clone(); gull.speed *= .8; gull.vel.y = Math.max(gull.vel.y, 3); this.floor(r, dir); continue; } }
      if (r.st === 'mug') {
        speed = r.boss ? 17.5 : 16.6; r.orbit = d < 13 ? (r.orbit || 0) + dt : 0; if (r.orbit > (r.boss ? 2.6 : 4)) { r.orbit = 0; r.st = r.boss ? 'back' : 'flee'; r.t = r.boss ? 2 : 3; r.cool = r.boss ? 0 : 6; r.to.set(g.x + rnd(-40, 40), g.y + 14, g.z + rnd(-40, 40)); } r.to.copy(g).addScaledVector(gull.vel, Math.min(.5, d / 40)); r.to.y += .2; if (!r.boss && (safe || st.truce || (!loaded && !this.war) || r.t < 0 || d > 95)) { r.st = 'roam'; r.cool = 9; r.t = 0; }
        else if (r.jink > 0) { r.jink -= dt; speed = 21; r.to.copy(r.pos).addScaledVector(r.side, 20); }
        else if (r.boss && !safe && d < 15 && d > 5 && r.cool <= 0 && (r.duck = (r.duck || 0) - dt) < 0 && gull.speed > 15 && v2.subVectors(r.pos, g).dot(gull.vel) / d / gull.speed > .8) { r.duck = rnd(1.4, 2.6); if (Math.random() < .62) { const k = Math.random() < .5 ? 1 : -1, f = gull.forward(v1); r.jink = .55; (r.side ||= new V()).set(f.z * k, rnd(-.3, .5), -f.x * k); this.squawk(.5); } } // Kev sees a head-on dive coming, most of the time
        else if (safe) { r.to.set(g.x + Math.cos(G.t * .7) * 22, g.y + 13, g.z + Math.sin(G.t * .7) * 22); } else if (d < (r.boss ? 2.2 : 1.8) && r.cool <= 0) { const n = this.mug(r); r.cool = r.boss ? 4.5 : 20; this.cool = 16; if (r.boss) { r.st = 'back'; r.t = 3.4; } else r.st = n ? 'haul' : 'flee', r.t = 5, r.to.set(g.x + rnd(-60, 60), g.y + 25, g.z + rnd(-60, 60)); }
      } else if (r.st === 'back') { speed = 15; r.to.set(g.x + Math.cos(G.t * .8) * 24, g.y + 12, g.z + Math.sin(G.t * .8) * 24); if (r.t <= 0) { r.st = 'mug'; this.squawk(.55); } }
      else if (r.st === 'flee') { speed = 14; if (r.t <= 0) r.st = 'roam'; }
      else if (r.st === 'swoop') { const o = r.who; speed = 12.5; if (!o.alive || !o.kind || o.rag || r.t <= 0) { r.st = 'roam'; r.t = 0; } else { this.people.itemPos(o, r.to); if (r.pos.distanceTo(r.to) < 1.5) { const k = this.people.take(o); this.hold(r, k); r.st = 'haul'; if (d < 45) { this.snd.yelp(.3); this.squawk(1); } } else if (Math.hypot(r.to.x - r.pos.x, r.to.z - r.pos.z) > 16) r.to.y += 9; } }
      else if (r.st === 'haul') { const q = r.nest = this.nests.reduce((a, b) => !a || b.w.distanceTo(r.pos) < a.w.distanceTo(r.pos) ? b : a, null), e = Math.hypot(q.w.x - r.pos.x, q.w.z - r.pos.z); speed = r.item ? 11.5 : 12; r.to.copy(q.w); r.to.y += e > 18 ? 12 : .6; if (r.pos.distanceTo(q.w) < 2.2) { if (r.item) { if (!q.wait && q.stock.length < 6) { q.stock.push(r.kind); this.heap(q); } this.free(r); if (st.truce) { this.save.cash += 6; if (d < 160) this.toast('Your cut from the Mob: +£6'); this.hud(); } } r.st = 'sit'; r.t = rnd(4, 9); } }
      else if (r.st === 'sit') { perch = true; const q = r.nest || this.nests[0]; r.pos.lerp(v1.set(q.w.x + Math.sin(r.i * 2.1) * 1.3, q.w.y + .55, q.w.z + Math.cos(r.i * 2.1) * 1.3), Math.min(1, dt * 5)); r.vel.set(0, 0, 0); if (d < 30) r.yaw += wrap(Math.atan2(g.x - r.pos.x, g.z - r.pos.z) - r.yaw) * Math.min(1, dt * 3); if (r.t <= 0 || this.war > 0) { r.st = 'roam'; r.t = 0; } }
      else if (r.st === 'loot') { const w = this.raid?.n.w; if (!w) { r.st = 'roam'; } else { r.a += dt * .8; r.to.set(w.x + Math.sin(r.a) * 6, w.y + 2.4 + Math.sin(r.a * 2), w.z + Math.cos(r.a) * 6); speed = 8; } }
      if (r.st === 'roam' || !r.item && (r.st === 'swoop' || r.st === 'sit' && r.t < 6)) {
        if (!st.truce && !safe && r.cool <= 0 && d < 62 && (this.war > 0 ? mugs < 3 : loaded && this.cool <= 0 && mugs < 1)) { mugs++; this.tries = (this.tries || 0) + 1; r.st = 'mug'; r.t = this.war > 0 ? 14 : 10; if (this.cool <= 0 || this.war > 0) { this.squawk(); if (!this.said || G.t - this.said > 25) { this.said = G.t; this.toast(loaded ? 'Mob gull after your haul!' : 'The Mob\'s after you!'); } } }
        else if (r.st === 'roam' && r.t <= 0) { r.t = rnd(3, 6); const L = this.people.list.filter(o => o.alive && o.kind && !o.rag && !o.deck && !o.tag && !o.brolly && !o.cop && o.pos.distanceTo(r.pos) < 80), o = L[Math.floor(Math.random() * L.length)]; if (o && Math.random() < .6) { r.st = 'swoop'; r.who = o; r.t = 12; } else { const c = this.nests[r.i % 5].w, a = rnd(0, 6.28), base = Math.hypot(c.x - g.x, c.z - g.z) < 140 ? c : g; r.to.set(base.x + Math.sin(a) * rnd(15, 55), rnd(24, 36), base.z + Math.cos(a) * rnd(15, 45)); } }
      }
      if (!perch) this.fly(r, speed, dt); this.draw(r, dt, perch);
    }
    this.m.instanceMatrix.needsUpdate = true; this.flapA.needsUpdate = true;
  }
  mug(r) {
    const { G, gull } = this, take = r.boss ? 2 : 1; let got = 0; for (let i = 0; i < take; i++) { const cur = this.jobs().cur, j = G.carry.findLastIndex(c => !c.gem && !(cur?.cast && c.kind === cur.kind)); if (j < 0) break; const [c] = G.carry.splice(j, 1); gull.carry.remove(c.mesh); if (!got) this.hold(r, c.kind); else this.loot.drop(c.kind, gull.pos.clone(), new V(0, 4, 0), { mine: true }); got++; this.last = LOOT[c.kind]?.name || c.name; }
    gull.stun = r.boss ? .5 : .3; gull.speed *= .7; this.G.shake = .4; this.fx.feathers(gull.pos, 12); this.snd.squawk(); this.buzz(90); this.surv.hurt(r.boss ? 16 : 8, r.boss ? 'Big Kev' : 'Mob gull'); this.toast(got ? `Mugged! There goes your ${this.last}` : r.boss ? 'Kev got you' : 'Pecked!', true); if (got) setTimeout(() => { if (r.alive && r.item) this.toast('Dive into him to get it back'); }, 1300); this.hud(); return got;
  }
  fly(r, speed, dt) {
    const d = v1.copy(r.to).sub(r.pos), l = d.length() || 1; if ((r.look -= dt) < 0) { r.look = .14; const f = v2.copy(r.vel).normalize(); if (r.vel.lengthSq() > 4 && l > 5) { const h = this.phys.cast(r.pos, f, 8); if (h && h.timeOfImpact < l - 2 && !(r.st === 'haul' && l < 16)) r.climb = .7; } } r.climb = Math.max(0, r.climb - dt); d.multiplyScalar(Math.min(speed, l * 2.2) / l); if (r.climb > 0) { d.multiplyScalar(.45); d.y = 10; }
    r.vel.lerp(d, 1 - Math.exp(-dt * (r.st === 'mug' ? 2.6 : 2))); r.pos.addScaledVector(r.vel, dt); const y = this.city.groundY(r.pos.x, r.pos.z); r.pos.y = Math.max(r.pos.y, Math.max(0, y) + .5); const sp = Math.hypot(r.vel.x, r.vel.z); if (sp > 1) { const was = r.yaw; r.yaw += wrap(Math.atan2(r.vel.x, r.vel.z) - r.yaw) * Math.min(1, dt * 6); r.bank = damp(r.bank || 0, THREE.MathUtils.clamp(-wrap(r.yaw - was) / dt * .28, -.8, .8), 5, dt); }
  }
  draw(r, dt, perch) {
    const out = r.st === 'out', up = r.vel.y > 1 || r.boss; r.ph += dt * (out ? 26 : up ? 13 : 9) * (r.boss ? .62 : 1); r.open = damp(r.open, perch ? .16 : 1, 8, dt); this.flapA.setXY(r.i, perch ? -.9 : Math.sin(r.ph) * (out || up ? .75 : .32) + .12, r.open);
    E.set(out ? Math.sin(r.ph * .4) * .8 : perch ? 0 : THREE.MathUtils.clamp(-r.vel.y * .05, -.5, .8), r.yaw, perch ? 0 : r.bank || 0, 'YXZ'); this.m.setMatrixAt(r.i, M.compose(r.pos, Q.setFromEuler(E), S.setScalar(r.size)));
    if (r.item) { r.item.position.set(0, .16, 1.12).multiplyScalar(r.size).applyQuaternion(Q).add(r.pos); r.item.quaternion.copy(Q); }
  }
}
