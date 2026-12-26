// Survival mode. People throw things, hits cost life, food puts it back. At nothing the gull is knocked out: it loses what it was carrying and wakes where it fell.
import * as THREE from 'three';
import { shape } from './mesher.js';

const V = THREE.Vector3, v1 = new V(), v2 = new V(), rnd = (a, b) => a + Math.random() * (b - a), lerp = THREE.MathUtils.lerp;
const THROWN = [ // what it is, how much it hurts, how big it is drawn
  ['Pebble', 7, g => g.ball(0, 0, 0, .13, '#a9a59a', 7, .8)],
  ['Flip-flop', 8, g => { g.box(0, -.03, 0, .16, .05, .44, '#ee4f7e'); g.beam([0, .02, .12], [-.07, .1, -.04], .035, '#ffc53a'); g.beam([0, .02, .12], [.07, .1, -.04], .035, '#ffc53a'); }],
  ['Drinks can', 10, g => { g.cyl(0, -.14, 0, .1, .28, '#3f8fc0', 9); g.cyl(0, .13, 0, .085, .03, '#dfe5e4', 9); g.cyl(0, -.04, 0, .103, .07, '#fffaf0', 9); }],
  ['Trainer', 11, g => { g.box(0, -.1, 0, .18, .06, .46, '#fffaf0'); g.box(0, -.04, -.08, .16, .16, .28, '#e2574c'); g.box(0, -.04, .14, .15, .08, .18, '#e2574c'); }],
  ['Bucket', 12, g => g.lathe(0, 0, 0, [[0, -.16], [.13, -.16], [.19, .14], [.2, .16], [.16, .14], [.11, -.12]], 9, '#ffc53a')]
];
const CALM = new Set(['laugh', 'freeze', 'mosh', 'flee', 'ears', 'lure', 'up', 'rag', 'sat', 'swim']); // busy with something else: another reason to scream

export class Survival {
  // d: the parts of the game this needs. See the call in main.js.
  constructor(d) { Object.assign(this, d); this.on = false; this.life = 100; this.shield = 0; this.ko = 0; this.alive = 0; this.wait = 4; this.air = []; this.wind = []; this.hits = 0; this.geo = THROWN.map(t => shape(t[2])); }
  start(on) { if (this.ko > 0) this.gull.stun = 0; this.on = on; this.life = 100; this.ko = 0; this.alive = 0; this.shield = 4; this.wait = 4; for (const s of this.air) this.scene.remove(s.m); this.air = []; this.wind = []; this.show(); }
  show() { this.hud(this); }
  // Somebody has been robbed, floored or splatted: they and anyone close by want a word
  anger(o) { if (!this.on) return; o.grudge = this.G.t + 14; for (const q of this.people.list) if (q !== o && q.alive && q.pos.distanceTo(o.pos) < 11) q.grudge = Math.max(q.grudge || 0, this.G.t + 8); this.wait = Math.min(this.wait, .9); }
  hurt(n, what) {
    if (!this.on || this.shield > 0 || this.ko > 0) return false; this.life = Math.max(0, this.life - n); this.shield = .8; this.hits++; this.ouch(); this.snd.thud(.9); this.buzz(70); this.G.shake = .4; this.fx.feathers(this.gull.pos, 6); this.gull.gape = 1;
    if (this.life <= 0) this.out(what); else this.toast(`${what}! Life ${Math.ceil(this.life)}`); this.show(); return true;
  }
  eat(v) { if (!this.on) return 0; const was = this.life; this.life = Math.min(100, this.life + 14 + v * 3); this.show(); return Math.round(this.life - was); }
  out(what) {
    const g = this.gull, s = this.save, secs = Math.round(this.alive), best = secs > (s.lasted || 0), say = t => t < 60 ? `${t} seconds` : `${Math.floor(t / 60)} min ${t % 60} s`, had = this.G.carry.length; if (best) s.lasted = secs; s.outs = (s.outs || 0) + 1; this.ko = 2.8; this.wind = [];
    g.getOff(); g.stun = 2.8; this.lose(); this.snd.fail(); this.buzz([90, 60, 160]); this.card('Knocked out', `${what} did it. You lasted ${say(secs)}${best && s.outs > 1 ? ', your best yet' : s.outs > 1 ? `. Best: ${say(s.lasted)}` : ''}.${had ? ' The haul\'s gone.' : ''}`); this.store();
  }
  update(dt, safe) {
    if (!this.on) return; const { G, gull, people } = this, g = gull.pos; this.shield = Math.max(0, this.shield - dt);
    if (this.ko > 0) { this.ko -= dt; if (this.ko <= 0) { this.life = 60; this.shield = 5; this.alive = 0; this.wait = 5; gull.stun = 0; this.toast('Back on your feet', true); this.show(); } }
    else { this.alive += dt; if (this.rest() && this.life < 100) { this.life = Math.min(100, this.life + dt * 5); this.show(); } }
    // Arm back, then let go: half a second's warning
    for (const w of [...this.wind]) { const o = w.o; w.t -= dt; if (!o.alive || o.rag || CALM.has(o.state)) { this.wind.splice(this.wind.indexOf(w), 1); continue; } o.fist = .8; if (o.state !== 'cross' && !o.deck) o.yaw = Math.atan2(g.x - o.pos.x, g.z - o.pos.z); if (w.t <= 0) { this.wind.splice(this.wind.indexOf(w), 1); if (o.state !== 'cross') o.fist = 0; this.throw(o); } }
    if (!safe && !this.ko && (this.wait -= dt) <= 0) {
      let best = null, bs = 1e9; for (const o of people.list) { if (!o.alive || o.rag || o.cop || o.k < 0 || CALM.has(o.state) || o.role === 'pram' || o.role === 'sup' && !(o.grudge > G.t) || this.wind.some(w => w.o === o)) continue; const d = o.pos.distanceTo(g), mad = o.grudge > G.t; if (d < 4 || d > (mad ? 34 : 22) || g.y - o.pos.y > 24) continue; const k = d * rnd(.6, 1.4) - (mad ? 26 : 0); if (k < bs) { bs = k; best = o; } }
      const mad = best?.grudge > G.t; this.wait = mad ? lerp(2, .75, Math.min(1, G.heat / 5)) * rnd(.8, 1.3) : rnd(3.2, 5.5) / (1 + G.heat * .35); if (best && people.sees(best.pos.x, best.pos.y + 1.7, best.pos.z, g)) this.wind.push({ o: best, t: .5 }); else this.wait = Math.min(this.wait, .5);
    }
    for (const s of [...this.air]) {
      s.l -= dt; s.v.y -= 9 * dt; const p = s.m.position; p.addScaledVector(s.v, dt); s.m.rotation.x += dt * 11; s.m.rotation.z += dt * 7; let gone = s.l <= 0; const d = p.distanceTo(g);
      if (d < 1 && this.hurt(s.hurt, s.name)) { gone = true; if (gull.mode === 'fly') { gull.stun = Math.max(gull.stun, .22); gull.speed *= .75; } } else if (d < 2.6 && !s.near && this.shield <= 0) { s.near = true; this.snd.hiss('bandpass', 900, 2200, .12, .18); } if (p.y < Math.max(-.2, this.city.groundY(p.x, p.z))) gone = true;
      if (gone) { this.scene.remove(s.m); this.air.splice(this.air.indexOf(s), 1); }
    }
  }
  throw(o) {
    const i = Math.floor(Math.random() * THROWN.length), [name, hurt] = THROWN[i], g = this.gull, m = new THREE.Mesh(this.geo[i], this.mat); m.scale.setScalar(1.5); m.castShadow = true; m.position.set(o.pos.x + Math.sin(o.yaw) * .4, o.pos.y + 2, o.pos.z + Math.cos(o.yaw) * .4); const sp = 22, d = m.position.distanceTo(g.pos), t = d / sp;
    const aim = v1.copy(g.pos).addScaledVector(g.vel, t * rnd(.6, 1.05)); aim.y += 4.5 * t * t; aim.x += rnd(-.7, .7); aim.y += rnd(-.5, .5); aim.z += rnd(-.7, .7); const v = v2.subVectors(aim, m.position).normalize().multiplyScalar(sp).clone(); this.scene.add(m); this.air.push({ m, v, l: 3, name, hurt }); this.snd.hiss('bandpass', 700, 300, .09, .14); if (Math.random() < .35) this.snd.oi(1 + Math.random() * .4);
  }
}
