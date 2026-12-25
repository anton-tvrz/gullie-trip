// The gull's screams. Each has a sound, made from scratch, and does something different to the public.
// sound(s): s is the Sound in audio.js. act(c): c is the parts of the game it may touch (see scream() in main.js); returns how many it got and what to say.
import * as THREE from 'three';
import { LOOT } from './loot.js';

const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a), some = (n, one, many) => n === 1 ? one : many(n), GADGET = ['phone', 'mobile', 'selfie', 'camera', 'headphones'];
const throwUp = (k = 1) => new V(rnd(-2.4, 2.4) * k, rnd(6, 10) * k, rnd(-2.4, 2.4) * k);

export const SCREAMS = [
  {
    id: 'classic', name: 'Classic', does: 'People drop things and run.', cool: 2.6, rings: ['#ffffff'],
    sound(s) { // a herring gull's long call: two grunts, then five yells
      const p = rnd(.94, 1.06), t = s.throat([[1250, 2.2, 1], [2500, 3, .8], [3900, 4, .4]], 2); for (let i = 0; i < 2; i++) s.osc('sawtooth', [[0, 470 * p], [.04, 640 * p], [.1, 420 * p]], .5, .1, .01, t, i * .13);
      let w = .27; for (let i = 0; i < 5; i++) { const k = p * (1.04 - i * .045), d = .3 - i * .02; s.osc('sawtooth', [[0, 760 * k], [.06, 1420 * k], [d, 640 * k]], .7, d, .015, t, w); s.osc('square', [[0, 380 * k], [.06, 710 * k], [d, 320 * k]], .25, d, .015, t, w); s.hiss('bandpass', 2600, 1800, .1, d * .8, 1.5, w); w += .27 - i * .018; }
    },
    act(c) { const n = c.people.scare(c.pos, 15 * c.loud); c.heat(.12 * n); return { n, say: some(n, 'Startled one', n => n > 4 ? `${n} people lost it` : `${n} startled`) }; }
  },
  {
    id: 'cackle', name: 'Cackle', does: 'Sets everyone off laughing. Nobody minds what you nick.', cool: 6, rings: ['#ffc53a'],
    sound(s) { const p = rnd(.95, 1.08), t = s.throat([[1150, 3, 1], [2150, 4, .9], [3300, 5, .4]], 2.2); let w = 0; for (let i = 0; i < 11; i++) { const k = p * (1.16 - i * .036), d = .09; s.osc('sawtooth', [[0, 900 * k], [.03, 1290 * k], [d, 720 * k]], .75, d, .008, t, w); s.hiss('bandpass', 2400, 1500, .09, .05, 1, w + .07); w += .122 + i * .003; } s.osc('sawtooth', [[0, 760 * p], [.12, 1080 * p], [.55, 430 * p]], .7, .58, .02, t, w); },
    act(c) { const L = c.around(18 * c.loud); for (const o of L) c.people.set(o, 'laugh', rnd(5, 7.5)); for (let i = 0; i < Math.min(4, L.length); i++) c.snd.laugh(1.3 + i * .22); c.heat(-.25); return { n: L.length, say: some(L.length, 'One of them gets it', n => `${n} in stitches`) }; }
  },
  {
    id: 'opera', name: 'Opera', does: 'Hats, wigs, shades and umbrellas go flying. So do windows.', cool: 6, rings: ['#f7a8c8', '#ffe0ec'],
    sound(s) {
      const t = s.throat([[820, 5, 1], [1250, 6, .8], [2850, 8, .9], [3700, 9, .5]], 2.2), N = [[0, 523], [.3, 523], [.36, 659], [.6, 659], [.66, 784], [.86, 784], [.94, 1047], [2.3, 1052]]; s.note('sawtooth', N, .42, 2.3, { at: .06, rel: .2, vib: [5.6, .03], dest: t }); s.note('triangle', N.map(([a, f]) => [a, f * .998]), .16, 2.3, { at: .06, rel: .2, vib: [5.6, .03] });
      for (let i = 0; i < 20; i++) { const f = rnd(2300, 8200); s.osc('sine', [[0, f], [.2, f * .985]], rnd(.05, .13), rnd(.12, .55), .002, s.out, 1.45 + Math.random() * .5); } s.hiss('highpass', 4200, 7500, .5, .45, .7, 1.45); s.hiss('bandpass', 5200, 3000, .3, .8, 1, 1.6);
    },
    act(c) {
      const L = c.around(22 * c.loud); let hats = 0; for (const o of L) { if (o.brolly) hats++; c.people.set(o, 'ears', rnd(2.4, 3.4)); if (o.kind && (LOOT[o.kind].head || o.kind === 'shades')) { hats++; c.people.fling(o, throwUp()); } }
      setTimeout(() => { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = { x: Math.sin(a) * .97, y: rnd(-.25, .3), z: Math.cos(a) * .97 }, h = c.phys.cast(c.pos, d, 30); if (h && h.timeOfImpact > 2) { const k = h.timeOfImpact - .3; c.fx.burst(new V(c.pos.x + d.x * k, c.pos.y + d.y * k, c.pos.z + d.z * k), 5, ['#e8fbff', '#bfe6ea', '#ffffff'], 1.6, 1.6, 1, [1.6, .15, 1.2], 11); } } }, 1450);
      c.heat(.08 * L.length); return { n: L.length, say: hats ? some(hats, 'Hat gone', n => `${n} hats and brollies gone`) : some(L.length, 'Bravo', n => `${n} covering their ears`) };
    }
  },
  {
    id: 'foghorn', name: 'Foghorn', does: 'Blows people off their feet. Kicks you backwards too.', cool: 7, rings: ['#cfd8da', '#8fa9b5', '#cfd8da'], big: true,
    sound(s) { const g = s.grit(2.2, s.lowpass(1600, .8, .5)), N = k => [[0, 172 * k], [.07, 186 * k], [1.2, 186 * k], [1.28, 94 * k], [1.75, 90 * k]]; s.note('sawtooth', N(1), .6, 1.75, { at: .05, rel: .3, dest: g }); s.note('sawtooth', N(1.498), .4, 1.75, { at: .05, rel: .3, dest: g }); s.note('square', N(.5), .5, 1.75, { at: .05, rel: .3, dest: g }); s.hiss('lowpass', 900, 300, .4, 1.5, .5); },
    act(c) {
      const g = c.gull, f = g.forward(); let n = 0; for (const o of c.around(17 * c.loud).sort((a, b) => a.pos.distanceTo(c.pos) - b.pos.distanceTo(c.pos))) { const d = new V(o.pos.x - c.pos.x, 0, o.pos.z - c.pos.z), L = d.length() || 1; d.divideScalar(L); if (n < 6 && (L < 5 || d.x * f.x + d.z * f.z > .35) && c.people.knock(o, d, 17 - L * .4)) n++; else c.people.set(o, 'ears', 2); }
      if (g.mode === 'fly') { g.speed *= .25; g.vel.y = Math.max(g.vel.y, 5); } c.G.shake = 1; c.heat(.22 * n); return { n, say: some(n, 'Blew one over', n => `${n} blown over`) };
    }
  },
  {
    id: 'alarm', name: 'Car alarm', does: 'Sets off every car in the street. The patrol goes to look.', cool: 7, rings: ['#ff8a2a'],
    sound(s) { const t = s.throat([[1300, 1.4, 1], [2600, 2, .7]], 1.25); for (let i = 0; i < 3; i++) s.osc('square', [[0, 700], [.13, 1560], [.25, 690]], .3, .25, .01, t, i * .25); for (let i = 0; i < 7; i++) s.osc('sawtooth', [[0, 980], [.05, 1800], [.08, 1750]], .34, .085, .004, t, .8 + i * .09); for (let i = 0; i < 4; i++) s.note('square', [[0, i % 2 ? 930 : 1240], [.17, i % 2 ? 930 : 1240]], .2, .17, { at: .008, rel: .02, when: 1.48 + i * .18, dest: t }); },
    act(c) {
      const cars = c.world.movers.filter(v => v.car && v.obj.position.distanceTo(c.pos) < 62 * c.loud); for (const v of cars) { v.stop = Math.max(v.stop, 5.5); v.alarm = 5.5; } const L = c.around(26 * c.loud, true);
      for (const o of L) { let b = null, bd = 70; for (const v of cars) { const d = v.obj.position.distanceTo(o.pos); if (d < bd) { bd = d; b = v; } } c.people.set(o, 'ears', rnd(3.4, 5), b ? b.obj.position : c.pos); if (o.cop) o.cool = 6; } c.heat(-.5);
      return { n: L.length + cars.length, say: cars.length ? some(cars.length, 'Car alarm!', n => `${n} car alarms`) : 'No cars here. Awkward.' };
    }
  },
  {
    id: 'dialup', name: 'Dial-up', does: 'Phones and cameras leap out of hands. Everyone else freezes.', cool: 6, rings: ['#8fe0a0'],
    sound(s) {
      const R = [697, 770, 852, 941], K = [1209, 1336, 1477]; for (let i = 0; i < 7; i++) { const a = R[Math.random() * 4 | 0], b = K[Math.random() * 3 | 0]; for (const f of [a, b]) s.note('sine', [[0, f], [.07, f]], .2, .07, { at: .004, rel: .008, when: i * .095 }); } let w = .8;
      s.note('sine', [[0, 2100], [.28, 2100]], .24, .28, { when: w, rel: .02 }); w += .32; for (let i = 0; i < 4; i++) s.note('triangle', [[0, i % 2 ? 980 : 1650], [.09, i % 2 ? 1180 : 1850]], .3, .09, { when: w + i * .09, at: .004, rel: .01 }); w += .38; const t = s.throat([[1200, 6, 1], [2400, 7, 1]], 1.6); s.note('sawtooth', [[0, 300], [.24, 300]], .3, .24, { when: w, dest: t });
      for (let i = 0; i < 3; i++) { s.hiss('bandpass', [1700, 2300, 1300][i], [2100, 1500, 2700][i], .75, .26, 1.1, w + .2 + i * .22); s.note('square', [[0, [600, 1200, 450][i]], [.2, [640, 1130, 480][i]]], .09, .22, { when: w + .2 + i * .22 }); }
    },
    act(c) { const L = c.around(25 * c.loud); let g = 0; for (const o of L) if (GADGET.includes(o.kind)) { g++; c.people.fling(o, throwUp(1.1)); c.people.set(o, 'ears', 2.5); } else c.people.set(o, 'freeze', rnd(3.5, 5)); c.heat(.05 * L.length); return { n: L.length, say: g ? some(g, 'Gadget gone haywire', n => `${n} gadgets gone haywire`) : some(L.length, 'Buffering', n => `${n} people buffering`) }; }
  },
  {
    id: 'icecream', name: 'Ice cream', does: 'People come running and crowd round. Then what you do is up to you.', cool: 9, rings: ['#ffd8ea', '#cfeaf2', '#fff1cf'],
    sound(s) { const p = rnd(.99, 1.02), d = s.lowpass(3600, .7, 1), T = .128, M = [[0, 0], [1, 4], [2, 7], [3, 12], [5, 9], [6, 5], [7, 9], [8, 7], [10, 4], [11, 0], [12, 2], [13, 4], [14, 7], [15, 5], [16, 2], [17, 0]]; for (const [b, n] of M) { const f = 1046.5 * p * 2 ** (n / 12) * (1 + Math.sin(b * 1.7) * .006), w = b * T, L = b === 17 ? .9 : .42; s.osc('triangle', [[0, f], [.05, f]], .34, L, .004, d, w); s.osc('sine', [[0, f * 2.76], [.05, f * 2.76]], .1, L * .45, .003, d, w); s.osc('sine', [[0, f * 5.4], [.05, f * 5.4]], .04, L * .22, .002, d, w); if (b % 4 === 0) s.osc('triangle', [[0, f / 4], [.05, f / 4]], .16, .3, .006, d, w); } },
    act(c) { const y = c.city.groundY(c.pos.x, c.pos.z), L = c.around(48 * c.loud); L.forEach((o, i) => { const a = i * 2.4, r = 1.6 + (i % 5) * .7; c.people.set(o, 'lure', rnd(8, 11), new V(c.pos.x + Math.sin(a) * r, y, c.pos.z + Math.cos(a) * r)); }); c.heat(-.15); return { n: L.length, say: some(L.length, 'One customer', n => `${n} people want ice cream`) }; }
  },
  {
    id: 'metal', name: 'Death metal', does: 'Scares off the patrol and the hawk. Some people love it.', cool: 13, rings: ['#e0392b', '#22262c', '#e0392b'], big: true,
    sound(s) {
      const g = s.grit(9, s.throat([[420, 2.2, 1], [950, 2.4, .9], [2500, 3, .55]], .95)); s.note('sawtooth', [[0, 96], [.12, 82], [.9, 74], [1.7, 52]], .55, 1.75, { at: .04, rel: .35, vib: [27, .16], dest: g }); s.note('square', [[0, 61], [1.7, 44]], .3, 1.75, { at: .04, rel: .35, vib: [31, .2], dest: g }); s.hiss('bandpass', 1500, 700, .55, 1.7, .6);
      const a = s.grit(12, s.lowpass(2900, .8, .2)); for (const w of [0, .18, .27, .36, .54, .63, .72, .9, .99, 1.08, 1.26, 1.35]) for (const k of [1, 1.498, 2]) s.osc('sawtooth', [[0, (w > .85 ? 98 : 82.4) * k], [.1, (w > .85 ? 98 : 82.4) * k]], .3, w > 1.3 ? .45 : .13, .003, a, w); for (let i = 0; i < 17; i++) s.osc('sine', [[0, 150], [.05, 48]], .6, .08, .002, s.out, i * .09); for (let i = 0; i < 4; i++) s.hiss('highpass', 1900, 1500, .3, .09, .7, .18 + i * .36);
    },
    act(c) { let cops = 0, fans = 0, n = 0; for (const o of c.around(30 * c.loud, true)) { n++; if (o.cop) { cops++; c.people.set(o, 'flee', rnd(5, 7), c.pos); } else if (Math.random() < .55) { fans++; c.people.set(o, 'mosh', rnd(5, 7)); } else { if (o.kind) c.people.fling(o, throwUp(.8)); c.people.set(o, 'flee', rnd(2.5, 4), c.pos); } } const h = c.G.hawk; if (h) { h.rest = 14; c.heat(-1.5); } c.heat(-1); return { n: n + (h ? 1 : 0), say: h ? 'Even the hawk\'s gone' : cops ? 'The patrol legged it' : some(fans, 'One new fan', n => `${n} in the mosh pit`) }; }
  }
];
