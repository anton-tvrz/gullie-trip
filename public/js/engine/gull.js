// The seagull: how it looks, how it flaps and how it flies.
import * as THREE from 'three';
import { shape } from './mesher.js';
import { Q_STATIC } from './physics.js';

const V = THREE.Vector3, WHITE = '#ffffff', GREY = '#93a3af', TIP = '#22262c', YEL = '#ffc22e', PINK = '#f2a08f';

export function buildGull(mat, o = {}) {
  const back = o.back || GREY, front = o.front || WHITE, tip = o.tip || TIP, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (p, g, x, y, z) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.position.set(x, y, z); p.add(m); return m; };
  // Body: an egg with a grey saddle, pointing along +z
  const egg = new THREE.SphereGeometry(1, 18, 14); { const p = egg.attributes.position, c = [], a = new THREE.Color(front), b = new THREE.Color(back), d = new THREE.Color(o.belly || '#e9eef0'); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (z + 1) / 2, w = .27 + .16 * Math.sin(t * 2.4 + .2); const k = y > .28 && z < .45 ? b : y < -.5 ? d : a; c.push(k.r, k.g, k.b); p.setXYZ(i, x * w * 1.02, y * w * (y < 0 ? 1.08 : .95) + z * z * .05 * Math.sign(z), z * .62); } egg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); egg.computeVertexNormals(); }
  add(body, egg, 0, 0, 0);
  const tail = add(body, shape(g => { for (let i = -2; i <= 2; i++) g.at(0, 0, 0, i * .17, () => { g.quad('f', [-.06, .02, 0], [.06, .02, 0], [.075, .0, -.46], [-.075, .0, -.46], i % 2 ? front : '#eef2f3'); g.quad('f', [.06, .0, 0], [-.06, 0, 0], [-.075, -.02, -.46], [.075, -.02, -.46], front); }); }), 0, .04, -.5);
  const neck = new THREE.Group(); neck.position.set(0, .16, .42); body.add(neck);
  add(neck, shape(g => { g.lathe(0, 0, 0, [[.24, -.16], [.2, .04], [.155, .2], [.15, .3]], 12, front); }), 0, 0, 0).rotation.x = .5;
  const head = new THREE.Group(); head.position.set(0, .33, .17); neck.add(head);
  add(head, shape(g => {
    g.ball(0, 0, 0, .175, front, 14); g.ball(0, -.02, .07, .14, front, 12);
    for (const s of [-1, 1]) { g.ball(s * .125, .04, .09, .05, o.eye || '#ffd83d', 8); g.ball(s * .155, .045, .108, .026, '#111', 7); g.beam([s * .175, .115, .05], [s * .115, .075, .165], .034, o.brow || '#5b6570'); }
  }), 0, 0, 0);
  const tube = (g, S, col) => { for (let i = 0; i < S.length - 1; i++) { const [z0, w0, t0, b0] = S[i], [z1, w1, t1, b1] = S[i + 1]; g.quad('f', [-w0, t0, z0], [-w1, t1, z1], [w1, t1, z1], [w0, t0, z0], col); g.quad('f', [w0, b0, z0], [w1, b1, z1], [-w1, b1, z1], [-w0, b0, z0], col); g.quad('f', [w0, t0, z0], [w1, t1, z1], [w1, b1, z1], [w0, b0, z0], col); g.quad('f', [-w0, b0, z0], [-w1, b1, z1], [-w1, t1, z1], [-w0, t0, z0], col); } };
  const beak = up => shape(g => { if (up) tube(g, [[.1, .06, .065, -.005], [.26, .042, .055, -.005], [.36, .028, .032, -.012], [.41, .012, -.012, -.05], [.405, .002, -.05, -.06]], YEL); else { tube(g, [[.1, .05, -.004, -.055], [.27, .034, -.008, -.052], [.35, .008, -.012, -.022]], YEL); g.ball(0, -.043, .27, .03, '#e23b35', 6); } });
  const top = add(head, beak(true), 0, -.01, .02), low = add(head, beak(false), 0, -.012, .02);
  // Wings in two pieces so they can bend
  const slab = (pts, tipFrom, side) => shape(g => { for (let i = 0; i < pts.length - 1; i++) { const [x0, a0, b0] = pts[i], [x1, a1, b1] = pts[i + 1], c = i >= tipFrom ? tip : back; const A = [side * x0, .025, a0], B = [side * x0, .025, b0], C = [side * x1, .015, b1], D = [side * x1, .015, a1]; g.quad('f', ...(side > 0 ? [A, D, C, B] : [B, C, D, A]), c); const lo = v => [v[0], -.02, v[2]]; g.quad('f', ...(side > 0 ? [lo(B), lo(C), lo(D), lo(A)] : [lo(A), lo(D), lo(C), lo(B)]), i >= tipFrom ? '#3a4048' : front); g.quad('f', ...(side > 0 ? [B, C, lo(C), lo(B)] : [lo(B), lo(C), C, B]), front); g.quad('f', ...(side > 0 ? [lo(A), lo(D), D, A] : [A, D, lo(D), lo(A)]), front); } if (tipFrom < 9) for (const k of [.62, .74]) g.ball(side * k, .02, -.06, .028, '#fff', 5, .5); });
  const wings = [1, -1].map(s => {
    const a = new THREE.Group(); a.position.set(s * .2, .14, .12); body.add(a); add(a, slab([[0, .22, -.26], [.25, .27, -.3], [.62, .28, -.24]], 9, s), 0, 0, 0);
    const b = new THREE.Group(); b.position.set(s * .6, 0, 0); a.add(b); add(b, slab([[0, .28, -.24], [.35, .2, -.24], [.55, .1, -.2], [.85, -.1, -.2]], 2, s), 0, 0, 0); return { a, b, s };
  });
  const folded = [1, -1].map(s => add(body, shape(g => { g.ball(0, 0, 0, .2, back, 10, .95); g.quad('f', [0, .06, -.06], [0, -.06, -.12], [0, 0, -.38], [0, .04, -.38], tip); }), s * .27, .06, -.08)); folded.forEach(f => { f.scale.set(.42, 1, 2.2); });
  const legs = [1, -1].map(s => { const l = new THREE.Group(); l.position.set(s * .13, -.28, -.02); body.add(l); add(l, shape(g => { g.beam([0, .05, 0], [0, -.33, 0], .04, PINK); g.quad('f', [-.02, -.34, -.05], [.02, -.34, -.05], [.11, -.34, .17], [-.11, -.34, .17], PINK); g.quad('f', [.02, -.335, -.05], [-.02, -.335, -.05], [-.11, -.335, .17], [.11, -.335, .17], PINK); }), 0, 0, 0); return l; });
  return { root, body, neck, head, top, low, wings, folded, legs, tail };
}

const tmp = new V(), was = new V(), turn = new THREE.Quaternion(), YUP = new V(0, 1, 0);
const lerp = (a, b, k) => a + (b - a) * k, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Gull {
  constructor(scene, phys, mat, city, world) {
    Object.assign(this, { phys, city, world }); this.m = buildGull(mat); this.m.root.scale.setScalar(1.15); scene.add(this.m.root);
    this.carry = new THREE.Group(); this.carry.position.set(0, -.14, .34); this.m.head.add(this.carry);
    this.pos = new V(); this.vel = new V(); this.yaw = 0; this.speed = 0; this.mode = 'stand'; this.flapT = 0; this.flapAmt = 0; this.bank = 0; this.pitch = 0; this.gape = 0; this.turbo = 0; this.stun = 0; this.t = 0; this.walk = 0; this.diving = false; this.weight = 0; this.wet = 0; this.bonk = 0;
    this.seat = null; this.hop = 0; this.hopT = 0; this.from = new V(); this.rv = new V(); this.q = new THREE.Quaternion(); this.twist = 0; this.chase = null; this.upY = 1; // on a fairground ride
    const R = phys.R; this.body = phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()); this.col = phys.world.createCollider(R.ColliderDesc.ball(.42).setCollisionGroups(phys.pack(2, 0)), this.body);
    this.ctl = phys.world.createCharacterController(.04); this.ctl.setSlideEnabled(true); this.ctl.enableAutostep(.55, .15, false); this.ctl.enableSnapToGround(.35); this.ctl.setMaxSlopeClimbAngle(.95);
  }
  place(x, y, z, yaw) { this.getOff(); this.pos.set(x, y, z); this.yaw = yaw; this.vel.set(0, 0, 0); this.speed = 0; this.soared = 0; this.mode = 'stand'; this.on = null; this.body.setTranslation(this.pos, true); this.phys.world.propagateModifiedBodyPositionsToColliders(); }
  // Out of a tight spot: the nearest place with room to fly and nothing overhead
  free() {
    const P = this.phys, R = P.R, b = new R.Ball(1.25), q = { x: 0, y: 0, z: 0, w: 1 }, from = this.pos.clone(), L = []; for (const r of [0, 1.5, 3, 4.5, 6.5, 9, 12, 16, 21, 28]) for (let i = 0; i < (r ? 12 : 1); i++) for (const h of [.8, 2, 3.5, 5.5, 8, 11, 15, 20, 27, 36, 48]) { const a = this.yaw + i * .5236; L.push([r * 1.3 + h, from.x + Math.sin(a) * r, from.y + h, from.z + Math.cos(a) * r]); }
    L.sort((a, c) => a[0] - c[0]); let to = L[L.length - 1]; for (const c of L) { const p = { x: c[1], y: c[2], z: c[3] }; if (p.y < this.city.groundY(p.x, p.z) + 1.4 || p.y < 1.5) continue; if (P.world.intersectionWithShape(p, q, b, undefined, Q_STATIC) || P.cast(p, { x: 0, y: 1, z: 0 }, 30)) continue; to = c; break; }
    let yaw = this.yaw, far = -1; for (let i = 0; i < 12; i++) { const a = this.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5236, h = P.cast({ x: to[1], y: to[2], z: to[3] }, { x: Math.sin(a), y: 0, z: Math.cos(a) }, 24), d = h ? h.timeOfImpact : 24; if (d > far + .5) { far = d; yaw = a; } }
    this.place(to[1], to[2], to[3], yaw); this.mode = 'fly'; this.speed = 7; this.vel.y = 6; this.hopT = 1.5; this.stun = 0; this.took = true;
  }
  wear(geometry, k) { if (this.hat) this.m.head.remove(this.hat); this.hat = null; if (!geometry) return; const h = this.hat = new THREE.Mesh(geometry, this.m.top.material); h.castShadow = true; h.position.set(0, .125, -.015); h.rotation.x = -.14; h.scale.setScalar(k); this.m.head.add(h); }
  forward(out = new V()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }

  update(dt, inp, camYaw, aim) {
    this.t += dt; this.turbo = Math.max(0, this.turbo - dt); this.stun = Math.max(0, this.stun - dt); this.gape = Math.max(0, this.gape - dt * 2.6); this.wet = Math.max(0, this.wet - dt); this.bonk = Math.max(0, this.bonk - dt); this.took = this.hitWall = this.landed = false; this.hopT = Math.max(0, this.hopT - dt);
    if (this.mode === 'ride') return this.ride(dt, inp);
    const sx = this.stun ? 0 : inp.x, sy = this.stun ? 0 : inp.y, flap = inp.flap && !this.stun, boost = this.turbo > 0 ? 1.55 : 1, heavy = 1 - this.weight * .05;
    this.diving = false;
    if (this.mode !== 'fly') {
      const mag = Math.min(1, Math.hypot(sx, sy)), float = this.mode === 'float';
      if (mag > .12) { const want = camYaw + Math.atan2(-sx, sy); this.yaw += wrap(want - this.yaw) * Math.min(1, dt * 9); }
      this.speed = damp(this.speed, mag > .12 ? mag * (float ? 3 : 5.2) * boost : 0, 10, dt); this.forward(this.vel).multiplyScalar(this.speed); this.vel.y = float ? 0 : -6; this.walk += this.speed * dt;
      if (flap) { this.mode = 'fly'; this.vel.y = 6.5; this.speed = Math.max(this.speed, 6); this.took = true; this.flapT = 0; }
    } else {
      this.yaw -= sx * dt * (inp.dive ? 1.5 : 2.35); this.bank = damp(this.bank, sx * .75, 6, dt);
      if (inp.dive && !this.stun) { this.diving = true; this.speed = damp(this.speed, 31 * (boost > 1 ? 1.15 : 1), 1.9, dt); this.vel.y = damp(this.vel.y, -21, 3.6, dt); }
      else {
        const cruise = (sy < 0 ? lerp(12.5, 5, -sy) : lerp(12.5, 19, sy)) * boost * heavy; this.speed = damp(this.speed, cruise, this.speed > cruise ? .75 : 2.2, dt);
        const lift = flap ? 8.5 * heavy + Math.max(0, this.speed - 18) * .55 : this.speed > 21 ? (this.speed - 21) * .5 : -1.5 - this.weight * .25; this.vel.y = damp(this.vel.y, lift, flap ? 5 : 2.6, dt);
      }
      if (aim && !this.stun) { // a gentle pull towards whatever is about to be nicked
        const dx = aim.x - this.pos.x, dz = aim.z - this.pos.z, d = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) - this.yaw), free = 1 - Math.min(1, Math.abs(sx)) * .75, k = Math.min(1, dt * (inp.dive ? 5.5 : 2.6) * free); this.yaw += e * k;
        if (aim.pace !== undefined) this.speed = damp(this.speed, Math.min(this.speed, Math.max(aim.pace ? 4.5 : 2.4, aim.pace + d * .75)), 6, dt); if (aim.least > this.speed) this.speed = damp(this.speed, aim.least, 5, dt); // slow down to land on it, or keep up with it
        if (!flap) { const need = (aim.y - .1 - this.pos.y) / Math.max(.15, d / Math.max(6, this.speed)); if (inp.dive || d < (aim.reach || 9)) this.vel.y = damp(this.vel.y, THREE.MathUtils.clamp(need, -26, 5), inp.dive ? 9 : 5, dt); }
      }
      if (this.diving && this.vel.y < -2) { // pull out just above the ground and skim along it
        const h = this.phys.cast(this.pos, { x: 0, y: -1, z: 0 }, 6), gap = h ? h.timeOfImpact : this.city.groundY(this.pos.x, this.pos.z) < 0 ? this.pos.y : 99; if (gap < .9 - this.vel.y * .11) this.vel.y = damp(this.vel.y, (1 - gap) * 5, 22, dt);
      }
      // A stream of wind: hurry along it, and drift to its middle unless steering says otherwise
      const s = this.wind && !(this.world.flock?.in > .2) && !this.busy && !this.diving && !this.stun ? this.wind.find(this.pos, this.yaw) : null; this.blown = damp(this.blown || 0, s ? 1 : 0, 3, dt); if (s) { const D = this.wind.dir, M = this.wind.mid, ease = 1 - Math.min(1, Math.abs(sx)) * .85; this.speed = damp(this.speed, s.speed || 42, 1.5, dt); this.yaw += wrap(Math.atan2(M.x + D.x * 26 - this.pos.x, M.z + D.z * 26 - this.pos.z) - this.yaw) * Math.min(1, dt * 1.8 * ease); if (!flap) this.vel.y = damp(this.vel.y, D.y * this.speed + THREE.MathUtils.clamp((M.y - this.pos.y) * .9, -7, 7), 3, dt); }
      // Rising air: it lifts for free, as long as you are not diving
      const up = !this.busy && !this.stun && !(aim && aim.pace !== undefined) && this.lift ? this.lift.at(this.pos) : 0; this.rise = damp(this.rise || 0, up, 3, dt); if (this.rise > .3 && !this.diving) { if (flap) this.vel.y += this.rise * dt * 2.5; else this.vel.y = damp(this.vel.y, this.rise, 2.6, dt); }
      if (up > .5 && !flap && !this.diving) this.soared = (this.soared || 0) + Math.max(0, this.vel.y * dt); else if (flap || this.diving || up <= 0 && this.vel.y < -3) this.soared = 0;
      if (this.stun) this.vel.y -= dt * 14;
      const vy = this.vel.y; this.forward(this.vel).multiplyScalar(this.speed); this.vel.y = vy;
    }
    // Edge of the map: a firm wind
    const b = this.city.bounds; this.edge = this.pos.x < b.x0 ? 'west' : this.pos.x > b.x1 ? 'east' : this.pos.z < b.z0 ? 'north' : this.pos.z > b.z1 ? 'south' : null;
    if (this.edge) { const want = Math.atan2((b.x0 + b.x1) / 2 - this.pos.x, -60 - this.pos.z); this.yaw += wrap(want - this.yaw) * Math.min(1, dt * 3.4); }
    if (this.pos.y > 205) this.vel.y = Math.min(this.vel.y, -1);
    // Ride on whatever is underfoot
    const ride = new V(); if (this.mode !== 'fly' && this.on) { ride.copy(this.on.delta); const w = this.on.turn; if (w) { const o = this.on.obj.position, x = this.pos.x - o.x + this.on.delta.x, z = this.pos.z - o.z + this.on.delta.z, c = Math.cos(w), s = Math.sin(w); ride.x += x * c + z * s - x; ride.z += z * c - x * s - z; this.yaw += w; } } // and turn with it
    const want = { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt };
    this.ctl.computeColliderMovement(this.col, want, undefined, Q_STATIC); let mv = this.ctl.computedMovement(), ground = this.ctl.computedGrounded();
    // Wedged: flapping forwards into a corner cancels the climb. Go straight up instead, or back out and up
    if (flap && this.mode === 'fly' && Math.hypot(mv.x, mv.y, mv.z) < .3 * Math.hypot(want.x, want.y, want.z)) { const up = Math.max(.12, want.y), f = this.forward(tmp), k = .1; let best = Math.max(0, mv.y); for (const [x, z] of [[0, 0], [-f.x * k, -f.z * k], [f.z * k, -f.x * k], [-f.z * k, f.x * k]]) { this.ctl.computeColliderMovement(this.col, { x, y: up, z }, undefined, Q_STATIC); const m = this.ctl.computedMovement(); if (m.y > best + .01) { best = m.y; mv = { x: m.x, y: m.y, z: m.z }; ground = false; } if (best > up * .8) break; } }
    if (this.mode === 'stand' && this.on) { // stick to moving things; the engine sometimes adds their speed as well, so cap it
      if (Math.hypot(mv.x, mv.z) > Math.hypot(want.x, want.z) + .001) { mv.x = want.x; mv.z = want.z; }
      const h = this.phys.cast(this.pos, { x: 0, y: -1, z: 0 }, 1.1); if (h) { mv.y = .46 - h.timeOfImpact; ground = true; }
    }
    const wl = Math.hypot(want.x, want.z), ml = Math.hypot(mv.x, mv.z);
    if (this.mode === 'fly') {
      if (wl > .02 && ml < wl * .55 && !ground) { // hit something: bounce along it
        if (this.speed > 9 && this.bonk <= 0) { this.hitWall = this.speed; this.bonk = .5; }
        const n = this.ctl.numComputedCollisions() ? this.ctl.computedCollision(0)?.normal1 : null;
        if (n && Math.hypot(n.x, n.z) > .4) { const f = this.forward(), side = f.x * n.z - f.z * n.x; const along = Math.atan2(side > 0 ? n.z * -1 : n.z, side > 0 ? n.x : -n.x), a1 = Math.atan2(-n.z, n.x), a2 = Math.atan2(n.z, -n.x), pick = Math.abs(wrap(a1 - this.yaw)) < Math.abs(wrap(a2 - this.yaw)) ? a1 : a2; this.yaw += wrap(pick + Math.sign(wrap(Math.atan2(n.x, n.z) - pick)) * .25 - this.yaw) * Math.min(1, dt * 9); }
        this.speed *= Math.exp(-dt * 3);
      }
      if (ground && this.vel.y < .5) { this.soared = 0; this.mode = 'stand'; this.landed = Math.max(1, -this.vel.y); this.speed *= .5; this.vel.y = 0; }
    } else if (!ground && this.mode === 'stand') { this.air = (this.air || 0) + dt; if (this.air > .18) { this.mode = 'fly'; this.vel.y = -1; this.speed = Math.max(this.speed, 5); } } else this.air = 0;
    this.pos.x += mv.x + ride.x; this.pos.y += mv.y + ride.y; this.pos.z += mv.z + ride.z;
    if (this.pos.y < .42 && this.city.groundY(this.pos.x, this.pos.z) < 0) { if (this.mode === 'fly') { this.splashed = Math.max(1, -this.vel.y); this.mode = 'float'; this.speed *= .3; this.vel.y = 0; } this.pos.y = .42 + Math.sin(this.t * 1.8) * .07; } else if (this.mode === 'float' && this.city.groundY(this.pos.x, this.pos.z) >= -.1) this.mode = 'stand';
    this.body.setNextKinematicTranslation(this.pos);
    if (this.mode !== 'fly') { const h = this.phys.cast(this.pos, { x: 0, y: -1, z: 0 }, 1.2); this.on = null; if (h) { const o = this.phys.owners.get(h.collider.handle); if (o !== undefined) this.on = this.world.movers.find(v => v.body && v.body.handle === o) || null; } } else this.on = null;
    if ((!flap || this.mode === 'fly' && this.vel.y < 4) && !this.stun && !this.hopT && !this.busy && !this.homing && !this.diving) this.board();
    this.animate(dt, flap, sx, sy);
  }

  /* ---------- Fairground rides: land on a seat, hold tight, flap to leave ---------- */
  board() {
    const p = this.pos, fly = this.mode === 'fly' || this.mode === 'float'; let best = null, bd = 9; for (const r of this.world.perches) if (r.mesh.visible && Math.hypot(r.x - p.x, r.z - p.z) < r.r + 4) for (const s of r.seats) { const d = tmp.copy(s.p).applyMatrix4(s.bone.matrixWorld).distanceTo(p); if (d > bd || p.y < tmp.y - 1.8) continue; const to = d < 1.1 ? 1 : ((tmp.x - p.x) * Math.sin(this.yaw) + (tmp.z - p.z) * Math.cos(this.yaw)) / d; if (d < (s.easy || 0) || d < (fly ? (to > 0 ? 3.9 : 2) : this.speed > 1 && to > .6 ? 2.3 : 1.1)) { best = s; bd = d; } } // a generous catch: rides move, and thumbs are clumsy
    if (!best) return; this.seat = best; this.boarded = best; this.mode = 'ride'; this.held = true; this.on = null; this.hop = 1; this.twist = 0; this.chase = null; this.from.copy(p); this.rv.copy(this.vel); this.bank = this.pitch = 0; this.diving = false;
    const c = best.ride.cam?.yaw, e = best.bone.matrixWorld.elements; this.film = c === 'seat' ? Math.atan2(e[8], e[10]) + best.yaw : typeof c === 'number' ? c : null;
  }
  getOff() { if (this.seat) { this.seat.ride.input = null; this.seat = null; } if (this.mode === 'ride') this.mode = 'fly'; }
  ride(dt, inp) {
    const s = this.seat, sx = inp.x, sy = inp.y; if (!(s.steer || s.spin !== undefined)) this.twist -= sx * dt * 3; s.ride.input = { seat: s, x: sx, y: sy };
    was.copy(this.pos); this.hop = Math.max(0, this.hop - dt * 5); this.pos.copy(s.p).applyMatrix4(s.bone.matrixWorld).lerp(this.from, this.hop * this.hop); this.q.setFromRotationMatrix(s.bone.matrixWorld).multiply(turn.setFromAxisAngle(YUP, s.yaw + this.twist));
    if (this.pos.y < s.ride.y - 3) { this.pos.copy(was); this.getOff(); this.speed = 7; this.vel.set(0, 7, 0); this.hopT = 1; this.took = true; this.flapT = 0; this.body.setNextKinematicTranslation(this.pos); return; } // the end of the slide: the mat has gone, the gull stays
    tmp.copy(this.pos).sub(was).divideScalar(Math.max(.004, dt)); if (tmp.lengthSq() < 2500) this.rv.lerp(tmp, Math.min(1, dt * 14)); this.vel.copy(this.rv); this.speed = this.rv.length(); this.upY = tmp.set(0, 1, 0).applyQuaternion(this.q).y; tmp.set(0, 0, 1).applyQuaternion(this.q); if (Math.hypot(tmp.x, tmp.z) > .4) this.yaw = Math.atan2(tmp.x, tmp.z);
    const h = Math.hypot(this.rv.x, this.rv.z); if (s.chase && this.upY > .35 && h > .9) this.chase = Math.atan2(this.rv.x, this.rv.z); if (this.upY < .3 || (this.rv.y < -5 && h > 2)) { this.flare = Math.max(this.flare || 0, .15); this.gape = Math.max(this.gape, .7); }
    if (!inp.flap) this.held = false; // landing with Flap still down does not throw you straight off again
    if (inp.flap && !this.held || this.stun) { const y = this.stun || this.upY < 0 ? -3 : Math.max(6.5, this.rv.y * .6 + 4); if (h > 3) this.yaw = Math.atan2(this.rv.x, this.rv.z); this.getOff(); this.speed = THREE.MathUtils.clamp(h, 7, 24); this.vel.y = y; this.hopT = 1.8; this.took = true; this.flapT = 0; }
    this.body.setNextKinematicTranslation(this.pos); this.animate(dt, false, 0, 0);
  }

  animate(dt, flap, sx, sy) {
    const m = this.m, fly = this.mode === 'fly', held = this.mode === 'ride', mv = held ? 0 : this.speed; m.root.position.copy(this.pos); if (held) m.root.quaternion.copy(this.q); else m.root.rotation.set(0, this.yaw, 0);
    if (!fly) this.bank = damp(this.bank, 0, 10, dt);
    const wantPitch = fly ? THREE.MathUtils.clamp(-this.vel.y / Math.max(8, mv) * .8, -.6, 1.05) : 0; this.pitch = damp(this.pitch, wantPitch, 7, dt);
    m.body.rotation.set(this.pitch, 0, 0); m.body.rotation.z = this.bank + (fly ? 0 : Math.sin(this.walk * 3.2) * .09 * Math.min(1, mv)); m.body.position.y = fly ? 0 : this.mode === 'float' ? .02 : .2 + Math.abs(Math.sin(this.walk * 3.2)) * .05 * Math.min(1, mv);
    this.flapAmt = damp(this.flapAmt, flap ? 1 : fly && mv < 8 ? .75 : 0, 9, dt); if (this.flapAmt > .03) this.flapT += dt * (12.5 + (this.turbo > 0 ? 6 : 0)); const f = Math.sin(this.flapT) * this.flapAmt, dive = this.diving ? 1 : 0; this.tuck = damp(this.tuck || 0, dive, 9, dt);
    this.wingBeat = this.flapAmt > .4 && Math.sin(this.flapT) > 0 !== this.was; this.was = Math.sin(this.flapT) > 0;
    const open = this.open = damp(this.open ?? 0, fly || this.flare > 0 ? 1 : 0, 14, dt); this.flare = Math.max(0, (this.flare || 0) - dt);
    for (const w of m.wings) { w.a.visible = open > .08; w.a.scale.setScalar(Math.max(.05, open)); w.a.rotation.set(0, w.s * this.tuck * .95, w.s * (.16 + f * .85 - this.tuck * .1 + (this.flare > 0 ? Math.sin(this.t * 30) * .5 : 0))); w.b.rotation.set(0, w.s * this.tuck * .75, w.s * (-.2 + Math.sin(this.flapT - .9) * this.flapAmt * .75)); }
    for (const q of m.folded) { q.visible = open < .6; }
    const sw = fly ? 1.35 : 0; m.legs.forEach((l, i) => { l.visible = this.mode !== 'float'; l.rotation.x = fly ? damp(l.rotation.x, sw, 8, dt) : Math.sin(this.walk * 3.2 + i * Math.PI) * .75 * Math.min(1, mv * .5); });
    const bob = fly || this.mode === 'float' ? 0 : Math.sin(this.walk * 6.4) * .09 * Math.min(1, mv), idle = !fly && mv < .3 ? Math.sin(this.t * .9) * Math.sin(this.t * .37) : 0;
    m.neck.rotation.x = damp(m.neck.rotation.x, fly ? .55 - this.pitch * .35 : this.gape > .1 ? -.35 : bob, 10, dt); m.head.rotation.set(fly ? -.5 : -bob, idle * 1.1 + (fly ? -sx * .3 : 0), 0);
    const g = this.gape > 0 ? Math.min(1, this.gape * 2) : this.carry.children.length ? .22 : 0; m.top.rotation.x = -g * .42; m.low.rotation.x = g * .5; m.tail.rotation.x = fly ? -this.pitch * .5 + (sy < 0 ? -sy * .5 : 0) : .1; m.tail.scale.x = fly ? 1.25 + Math.abs(sx) * .4 : .8;
    if (!held) m.root.rotation.z = this.stun > 0 ? Math.sin(this.t * 22) * .4 : 0;
  }
}
