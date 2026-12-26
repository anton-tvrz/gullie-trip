// Missions: what counts towards what, lifebelt runs, timers, the people a mission needs, ranks and hats.
import * as THREE from 'three';
import { LOOT } from './loot.js';
import { SCREAMS } from './screams.js';

const V = THREE.Vector3, NEED = 4; // finish this many in a rank to open the next
export const RANKS = [
  { name: 'Fledgling', hat: 'sunhat', hatName: 'Straw hat', k: .64 }, { name: 'Menace', hat: 'veil', hatName: 'Tiara', k: .74 },
  { name: 'Local nuisance', hat: 'cap', hatName: 'Guard\'s cap', k: .41 }, { name: 'Most wanted', hat: 'tophat', hatName: 'Top hat', k: .42 }, { name: 'Legend', hat: 'crown', hatName: 'Crown', k: .68 }
];

function lifebelt() { // red and white, like the ones on the prom
  const g = new THREE.TorusGeometry(3.5, .46, 8, 32).toNonIndexed(), p = g.attributes.position, c = [], red = new THREE.Color('#e0392b'), white = new THREE.Color('#fffaf0');
  for (let i = 0; i < p.count; i += 3) { const a = Math.atan2((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3), k = Math.floor((a + Math.PI) / (Math.PI / 4)) % 2 ? red : white; for (let j = 0; j < 3; j++) c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}

export class Missions {
  // g holds the parts of the game a mission needs to see or use. See the call in main.js.
  constructor(g) {
    Object.assign(this, g); this.list = this.city.missions || []; this.save.m ||= {}; this.mem = {};
    if (!this.save.hats) { this.save.hats = {}; RANKS.forEach((r, i) => { const L = this.inRank(i + 1).filter(m => !m.since); if (L.length && L.every(m => this.done(m))) this.save.hats[r.hat] = 1; }); } // a hat, once won, is kept even if a later version adds missions to that rank
    this.busy = false; this.belts = 0; this.clock = null; this.people2 = []; this.slowT = 0;
    const geo = lifebelt(), M = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#5a2a22', side: THREE.DoubleSide, ...o });
    this.belt = new THREE.Mesh(geo, M()); this.belt2 = new THREE.Mesh(geo, M({ transparent: true, opacity: .38, depthWrite: false })); this.belt.visible = this.belt2.visible = false; this.scene.add(this.belt, this.belt2);
    this.post = this.beam('#ffffff'); this.post.visible = false; this.scene.add(this.post); this.spot = new V(); this.spotOn = false;
    const cur = this.byId(this.save.track); this.cur = cur && this.open(cur.rank) && !this.done(cur) ? cur : this.next();
  }
  byId(id) { return this.list.find(m => m.id === id); }
  st(m) { return this.save.m[m.id] ||= { n: 0 }; }
  done(m) { return !!this.save.m[m.id]?.done; }
  inRank(r) { return this.list.filter(m => m.rank === r); }
  doneIn(r) { return this.inRank(r).filter(m => this.done(m)).length; }
  open(r) { return r <= 1 || (this.open(r - 1) && this.doneIn(r - 1) >= Math.min(NEED, this.inRank(r - 1).length)); }
  toOpen(r) { return Math.min(NEED, this.inRank(r - 1).length) - this.doneIn(r - 1); }
  topRank() { let r = 1; while (r < RANKS.length && this.open(r + 1)) r++; return r; }
  hasHat(i) { return !!this.save.hats[RANKS[i].hat]; }
  need(m) { return m.places ? m.places.length : m.n || 1; }
  live() { return this.list.filter(m => !this.done(m) && this.open(m.rank)); }
  next() { const l = this.live(), r = this.cur?.rank; return l.find(m => m.rank === r) || l[0] || null; }

  track(m, quiet) {
    if (this.cur && this.cur !== m) this.release(); this.stop(); this.vehicle = null; this.spotOn = false; this.cur = m; this.save.track = m?.id; this.fresh = 9; if (m && !quiet) this.toast(`On it: ${m.name}`); this.store();
  }
  aboard(m) { const g = this.gull; return g.mode === 'ride' ? g.seat.ride.id === m.ride : g.mode === 'stand' && !!g.on && (m.ride === 'bus' ? g.on.big : g.on.id === m.ride); }
  release() { for (const o of this.people.list) if (o.tag) { o.tag = null; o.state = 'walk'; o.timer = 3; } this.people.want = null; }
  stop() { this.busy = false; this.belts = 0; this.clock = null; this.belt.visible = this.belt2.visible = false; }

  wants(type) { const m = this.cur; return !!m && !this.done(m) && (!m.rush || this.busy) && (Array.isArray(m.on) ? m.on.includes(type) : m.on === type); }

  /* ---------- Something happened ---------- */
  emit(type, e = {}) {
    e.dark = !!this.isDark?.();
    const c = this.cur; if (type === 'nick' && c?.cast && e.kind === c.kind) { if (c.alarm) this.heat(c.alarm); for (const o of this.mine || []) if (o.alive && !o.rag) { o.state = 'cross'; o.timer = 5; o.fist = 1; } if (c.alarm > 1) this.toast('The minders are after you!', true); }
    for (const m of this.live()) {
      if (!m.on || !(Array.isArray(m.on) ? m.on.includes(type) : m.on === type)) continue;
      if (m.among && !m.among.includes(e.kind)) continue;
      if (m.kind && !(e.kinds ? e.kinds.includes(m.kind) : e.kind === m.kind)) continue;
      if ((m.cop && !e.cop) || (m.brolly && !e.brolly) || (m.hawk && !e.hawk) || (m.boat && !e.boat) || (m.tour && !e.tour) || (m.sun && !e.sun) || (m.air && !e.air) || (m.dark && !e.dark) || (m.full && !e.full) || (m.min && !(e.n >= m.min))) continue;
      if (m.rush && !(this.busy && this.cur === m)) continue;
      const s = this.st(m);
      if (m.places || m.anywhere || m.each) { const at = m.each ? e[m.each] : e.place; if (!at || (m.places && !m.places.includes(at))) continue; s.set ||= []; if (s.set.includes(at)) continue; s.set.push(at); s.n = s.set.length; } else s.n++;
      if (s.n >= this.need(m)) this.finish(m); else if (m === this.cur) { if (!e.hush) this.toast(`${m.name}: ${s.n} of ${this.need(m)}`); this.fresh = Math.max(this.fresh || 0, m.places ? 6 : 0); }
    }
    this.store();
  }
  finish(m) {
    const s = this.st(m); if (s.done) return; const was = this.topRank(); s.done = true; s.n = this.need(m); this.save.cash += m.pay; this.snd.claim(); this.fx.feathers(this.gull.pos, 14); this.G.shake = .3; this.buzz([30, 40, 30, 40, 90]);
    this.card(m.name, `Mission done. +£${m.pay}` + (m.turbine ? ' Now you\'ve got to get back.' : '')); const now = this.topRank(), left = this.list.filter(q => !this.done(q)).length;
    if (!this.hasHat(m.rank - 1) && this.inRank(m.rank).every(q => this.done(q))) { const h = RANKS[m.rank - 1]; this.save.hats[h.hat] = 1; this.save.hat = h.hat; this.dress(); this.card(`New hat: ${h.hatName}`, `Every ${h.name} mission done. Swap hats in the menu.`); }
    if (now > was) this.card(RANKS[now - 1].name, `You've gone up a rank. ${this.inRank(now).length} new missions.`); if (!left) this.card('The complete gull', 'Every mission done. There is nothing left to teach you.');
    if (m === this.cur) { this.release(); this.stop(); this.cur = null; const n = this.live().find(q => q.rank === m.rank) || this.live()[0] || null; this.track(n, true); } this.store(); this.hud();
  }

  /* ---------- Every frame ---------- */
  update(dt) {
    const { gull, G } = this, p = gull.pos; this.fresh = Math.max(0, (this.fresh || 0) - dt);
    // Sitting on a nest site
    let sat = null; if (gull.mode === 'stand') for (const n of this.nests) if (n.w.distanceTo(p) < 1.9) sat = n.l.id; if (sat && sat !== this.sat) this.emit('perch', { place: sat }); this.sat = sat;
    // Riding, lying low, long flights and running totals count even when another mission is on screen
    for (const m of this.live()) {
      const k = this.mem[m.id] ||= {};
      if (m.ride) { const on = this.aboard(m); if (on) { k.t = (k.t || 0) + dt; k.off = 0; if (k.t >= m.secs) this.finish(m); } else if (k.t && (k.off = (k.off || 0) + dt) > 1.4) { if (m === this.cur && k.t > 3) this.toast('Fell off. Start again.'); k.t = 0; } }
      else if (m.lose) { if (G.heat > 4.4 && !k.hot) { k.hot = true; if (m === this.cur) this.toast('Full alert. Now shake them off.', true); } if (k.hot && G.heat <= 1.4) this.finish(m); }
      else if (m.turbine) { if (gull.mode === 'stand' && p.y > 50 && p.z > 900) this.finish(m); }
      else if (m.total) { const n = m.total === 'nests' ? this.claimed() : Object.keys(this.save.treasure).length; this.st(m).n = Math.min(n, m.n); if (n >= m.n) this.finish(m); }
    }
    const m = this.cur; this.spotOn = false; this.post.visible = false; if (!m) return this.stop();
    this.people.want = m.on === 'nick' && !m.cast ? m.kind || m.among?.[0] || null : null;
    if (m.brolly) { this.people.wary = Math.max(this.people.wary, .42); if (this.people.list.filter(o => o.alive && o.brolly).length < 7) { const o = this.people.list[Math.floor(Math.random() * this.people.list.length)]; if (o.alive && o.kind && !o.cop && !o.tag && !o.rag && !LOOT[o.kind].head && o.pos.distanceTo(p) > 14) o.brolly = true; } }
    if (m.cast) this.casting(m, dt); if (m.run) this.running(m, dt); else if (m.rush) this.rushing(m, dt); else { this.belt.visible = this.belt2.visible = false; this.aimSpot(m); }
    if (this.spotOn && !m.run && !m.rush) { this.post.visible = true; this.post.position.copy(this.spot); this.post.position.y += 1.6; }
  }
  casting(m, dt) { // keep the mission's people on their marks, with something to nick
    const g = this.gull.pos, A = m.at, d = Math.hypot(A[0] - g.x, A[2] - g.z), mine = this.people.list.filter(o => o.alive && o.tag?.startsWith(m.id + ':')); this.mine = mine;
    if (d < 135) m.cast.forEach((c, i) => { const tag = m.id + ':' + i; if (!mine.some(o => o.tag === tag)) { const o = this.people.cast(tag, c, g); if (o) mine.push(o); } });
    if (!m.kind) return; const about = mine.some(o => o.kind === m.kind) || this.G.carry.some(c => c.kind === m.kind) || this.loot.loose.some(l => l.kind === m.kind); this.gone = about || !mine.length ? 0 : (this.gone || 0) + dt;
    if (this.gone > 4) { this.gone = 0; mine.forEach((o, i) => { const c = m.cast[+o.tag.split(':')[1]]; if (c.kind === m.kind && !o.kind && !o.rag) this.people.give(o, c.kind); }); }
  }
  place(mesh, R, i, size = 1) { mesh.scale.setScalar(size); const c = R[i], n = R[Math.min(i + 1, R.length - 1)], b = R[Math.max(0, i - 1)]; mesh.position.set(...c); const t = i < R.length - 1 ? n : [c[0] * 2 - b[0], c[1] * 2 - b[1], c[2] * 2 - b[2]]; mesh.lookAt(t[0], t[1], t[2]); mesh.rotateZ(this.G.t * .5); mesh.visible = true; }
  running(m, dt) {
    const R = m.run, p = this.gull.pos, i = this.belts; this.place(this.belt, R, i, (m.size || 1) * (1 + Math.sin(this.G.t * 6) * .05)); if (i + 1 < R.length) this.place(this.belt2, R, i + 1, m.size); else this.belt2.visible = false;
    this.spot.set(...R[i]); this.spotOn = true;
    if (this.busy) { const c = this.clock; c.t += dt; const left = m.time - c.t; if (left < 5 && Math.ceil(left) !== c.pip) { c.pip = Math.ceil(left); this.snd.pip(); } if (left <= 0) { this.snd.fail(); this.toast('Out of time. Back to the first lifebelt.', true); this.stop(); return; } if (p.distanceTo(this.spot) > 190) { this.toast('Wandered off. Back to the first lifebelt.'); this.stop(); return; } }
    if (p.distanceTo(this.spot) < 4.2 * (m.size ? .8 : 1)) {
      if (!this.busy) { this.busy = true; this.clock = { t: 0, of: m.time }; this.toast(`Go! ${m.time} seconds`, true); }
      this.snd.belt(i); this.buzz(15); this.fx.burst(this.spot, 10, ['#fffaf0', '#e0392b'], 4, 3, .6); this.belts++;
      if (this.belts >= R.length) { const t = Math.round(this.clock.t * 10) / 10, s = this.st(m), first = !s.done; const better = !s.best || t < s.best; if (better) s.best = t; this.stop(); if (first) this.finish(m); else { this.snd.claim(); this.card(m.name, better ? `New best: ${t} seconds` : `${t} seconds. Your best is ${s.best}.`); this.track(this.next(), true); } }
    }
  }
  rushing(m, dt) {
    const p = this.gull.pos, s = this.st(m); this.spot.set(...m.rush); this.spotOn = !this.busy; this.belt2.visible = false;
    if (!this.busy) { this.place(this.belt, [m.rush, [(m.crowd.path[0] + m.crowd.path[2]) / 2, m.rush[1], m.crowd.path[1]]], 0); if (p.distanceTo(this.spot) < 4.4) { this.busy = true; this.clock = { t: 0, of: m.time }; s.n = 0; this.belt.visible = false; this.people.crowd(m.crowd.path, m.crowd.n, p); this.toast(`Go! ${m.time} seconds`, true); this.snd.belt(4); } return; }
    const c = this.clock; c.t += dt; const left = m.time - c.t; if (left < 5 && Math.ceil(left) !== c.pip) { c.pip = Math.ceil(left); this.snd.pip(); } if (left <= 0) { this.snd.fail(); this.toast(`Time's up. ${s.n} of ${m.n}.`, true); s.n = 0; this.stop(); }
  }
  // Where the red marker points, for missions that happen somewhere in particular.
  aimSpot(m) {
    const p = this.gull.pos, set = (x, y, z) => { this.spot.set(x, y, z); this.spotOn = true; };
    if (m.cast) { if (m.on === 'deliver' && this.G.carry.some(c => c.kind === m.kind)) return; const o = (this.mine || []).filter(o => o.alive && o.kind === m.kind).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0], l = this.loot.loose.find(l => l.kind === m.kind); if (l) set(l.mesh.position.x, l.mesh.position.y, l.mesh.position.z); else if (o) set(o.pos.x, o.pos.y + 1, o.pos.z); else set(...m.at); return; }
    const fair = m.ride && this.world.rides.find(r => r.id === m.ride); if (fair) { if (!this.aboard(m)) { const s = fair.seats[0]; this.spot.copy(s.p).applyMatrix4(s.bone.matrixWorld); this.spotOn = true; } return; }
    if (m.ride) { const was = this.vehicle, keep = m.ride === 'bus' && was?.big && was.left > m.secs * 14 && was.obj.position.distanceTo(p) < 170, L = keep ? [was] : this.world.movers.filter(v => m.ride === 'bus' ? v.big && v.left > m.secs * 21 : v.id === m.ride), v = L.reduce((a, b) => !a || b.obj.position.distanceTo(p) < a.obj.position.distanceTo(p) ? b : a, null), q = v?.obj.position; this.vehicle = v; if (q && !(this.gull.mode === 'stand' && this.gull.on && (this.gull.on.big || this.gull.on.id === m.ride))) set(q.x, q.y + (v.top || (m.ride === 'bus' ? 4.6 : 3)), q.z); return; }
    if (m.turbine) { const T = this.world.turbines?.reduce((a, b) => !a || Math.hypot(b.x + 285, b.z - 1080) < Math.hypot(a.x + 285, a.z - 1080) ? b : a, null); if (T) set(T.x, T.y, T.z); return; }
    if (m.places) { const got = this.st(m).set || [], L = m.places.filter(k => !got.includes(k)).map(k => this.nests.find(n => n.l.id === k)); let b = null; for (const n of L) if (!b || n.w.distanceTo(p) < b.w.distanceTo(p)) b = n; if (b) { if (m.on === 'nick') { const l = b.l; if (Math.hypot(l.x - p.x, l.z - p.z) > l.r * .7) set(l.x, this.city.groundY(l.x, l.z) + 5, l.z); } else set(b.w.x, b.w.y, b.w.z); } return; }
    const at = this.where?.[m.follow]?.(); if (at) { if (at.distanceTo(p) > 9) set(at.x, at.y, at.z); return; }
    const mob = m.follow === 'flock' ? this.world.flock.c : m.follow === 'tour' ? this.world.tours.reduce((a, b) => !a || b.obj.position.distanceTo(p) < a.obj.position.distanceTo(p) ? b : a, null)?.obj.position : m.follow === 'air' ? this.world.gliders.reduce((a, b) => !a || b.obj.position.distanceTo(p) < a.obj.position.distanceTo(p) ? b : a, null)?.obj.position : null; if (mob) { if (mob.distanceTo(p) > 20) set(mob.x, mob.y + (m.follow === 'tour' ? 5 : 0), mob.z); return; }
    if (m.at && Math.hypot(m.at[0] - p.x, m.at[2] - p.z) > 28) set(...m.at);
  }
  // During a run the lifebelt pulls gently instead of the loot. The same pull, plus matching speed, helps you land on roofs and turbines.
  aim() {
    const m = this.cur, g = this.gull; if (!m || g.mode !== 'fly' || !this.spotOn || this.done(m) && !m.run) return null; const land = m.turbine || (m.ride && !this.world.rides.some(r => r.id === m.ride)) || m.on === 'perch'; if (!land && !(m.run && this.busy)) return null;
    const q = this.pull ||= new V(); q.copy(this.spot); q.pace = q.reach = q.least = undefined; let far = 30; if (land) { far = m.turbine ? 42 : 24; if (g.pos.y < q.y - .6) return null; if (m.ride) { const v = this.vehicle; if (!v) return null; q.addScaledVector(v.delta, 14); q.pace = m.ride === 'bus' ? 8.5 : v.air ? v.v : 6.6; if (v.delta.lengthSq() < 1e-6) q.pace = 0; } else { q.pace = 0; if (Math.hypot(q.x - g.pos.x, q.z - g.pos.z) < 2.6) q.y -= 1.4; else if (!m.turbine) q.y += .3; } } // over the spot: settle onto it
    const dx = q.x - g.pos.x, dz = q.z - g.pos.z, h = Math.hypot(dx, dz), f = g.forward(); if (h > far || (h > 1.5 && (dx * f.x + dz * f.z) / h < (land ? .3 : .55))) return null; q.reach = far; if (q.pace > 3) q.least = q.pace + Math.min(5, h * .4); return q;
  }

  /* ---------- Words for the screen ---------- */
  label() {
    const m = this.cur; if (!m) return null; const s = this.st(m), N = this.need(m), k = this.mem[m.id] || {}; let right = N > 1 ? `${s.n} of ${N}` : '', frac = s.n / N, say = m.say, clock = false;
    if (m.run) { if (this.busy) { clock = true; right = Math.max(0, m.time - this.clock.t).toFixed(1); frac = this.belts / m.run.length; say = `${m.run.length - this.belts} to go`; } else { right = s.best ? `Best ${s.best} s` : `${m.time} s`; frac = 0; say += ' Start at the first lifebelt.'; } }
    else if (m.rush) { if (this.busy) { clock = true; right = Math.max(0, m.time - this.clock.t).toFixed(1); say = `${s.n} of ${m.n}`; } else { right = `${m.time} s`; frac = 0; say += ' Fly through the lifebelt to start.'; } }
    else if (m.ride) { right = `${Math.floor(k.t || 0)} of ${m.secs} s`; frac = (k.t || 0) / m.secs; }
    else if (m.lose) { right = k.hot ? 'Hide!' : ''; frac = k.hot ? .5 + (4.4 - this.G.heat) / 6 : this.G.heat / 8.8; if (k.hot) say = 'Now shake them off. Each delivery helps.'; }
    else if (m.on === 'deliver' && m.cast && this.G.carry.some(c => c.kind === m.kind)) { right = 'Got it'; frac = .5; say = 'Got it. Now get it to a nest.'; }
    else if (m.each) { const got = s.set || [], name = k => (m.each === 'mob' ? this.city.mob.find(r => r.id === k) : m.each === 'ride' ? this.world.rides.find(r => r.id === k) : SCREAMS.find(v => v.id === k))?.name; if (got.length) say = 'So far: ' + got.map(name).join(', ') + '.'; }
    else if (m.places) { const got = s.set || []; if (got.length) say = 'Still to do: ' + m.places.filter(p => !got.includes(p)).map(p => this.nests.find(n => n.l.id === p).l.name).join(', ') + '.'; }
    say = this.words?.[m.id]?.() || say; return { name: m.name, say, right, frac: Math.min(1, Math.max(0, frac)), clock, open: this.fresh > 0 || (this.busy && !!m.rush) || right === 'Got it' };
  }
}
