// Things that move about over land: cars and buses, open-top tour buses, and the starlings.
import * as THREE from 'three';
import { Mesher, shape, rng } from './mesher.js';

const V = THREE.Vector3, v1 = new V(), v2 = new V(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = THREE.MathUtils.clamp, W = '#fffaf0', DK = '#24282c', GLASS = '#5d8798';

/* ---------- Traffic ---------- */
const car = c => g => {
  g.box(0, .35, 0, 1.8, .75, 4, c, { ao: .7 }); g.box(0, 1.1, -.25, 1.6, .65, 2.1, '#8fb9c6'); g.box(0, 1.7, -.25, 1.62, .1, 2.1, c); for (const x of [-.78, .78]) for (const z of [-1.2, .7]) g.box(x, 1.1, z, .1, .65, .12, c);
  for (const x of [-.85, .85]) for (const z of [-1.3, 1.3]) g.box(x, 0, z, .3, .7, .75, DK); for (const x of [-.6, .6]) { g.box(x, .65, 2.01, .4, .22, .05, '#fff3c4'); g.box(x, .65, -2.01, .4, .2, .05, '#c8324f'); }
};
const bus = g => {
  g.box(0, .4, 0, 2.5, 4.1, 9.6, '#f6e7c4', { ao: .75, top: '#e9dcc0' }); g.box(0, .4, 0, 2.54, .9, 9.64, '#c8324f'); g.box(0, 2.35, 0, 2.54, .35, 9.64, '#c8324f');
  for (const y of [1.45, 3]) { g.box(0, y, 0, 2.56, .75, 8.9, GLASS); g.box(0, y, 0, 2.3, .8, 9.66, GLASS); for (let z = -4; z <= 4; z += 1.35) g.box(0, y, z, 2.6, .75, .14, '#f6e7c4'); }
  for (const x of [-1.15, 1.15]) for (const z of [-3, 3]) g.box(x, 0, z, .35, .95, .95, DK);
};
// The tour bus. Its top deck has no roof: rows of seats, low sides, and a guide at the front.
const DECK = 2.6, ROWS = [2.35, 1.05, -.25, -1.55, -2.85], TEAL = '#2f9d93', PINK = '#ee4f7e', SUN = '#ffc53a';
const tour = g => {
  g.box(0, .4, 0, 2.5, DECK - .4, 9.6, TEAL, { ao: .75, top: '#b98d63' }); g.box(0, .4, 0, 2.54, .5, 9.64, SUN); g.box(0, 1.35, -.2, 2.56, .85, 8.6, GLASS); g.box(0, 1.35, 0, 2.2, 1, 9.66, GLASS); for (let z = -4; z <= 4; z += 1.6) g.box(0, 1.35, z, 2.6, .85, .12, TEAL);
  for (const x of [-1.15, 1.15]) for (const z of [-3, 3]) { g.box(x, 0, z, .35, .95, .95, DK); g.box(x * 1.13, .28, z, .06, .4, .4, '#cfd8da'); } for (const x of [-.85, .85]) { g.box(x, .75, 4.83, .4, .26, .05, '#fff3c4'); g.box(x, .75, -4.83, .34, .26, .05, '#c8324f'); }
  for (const s of [-1, 1]) { g.box(s * 1.21, DECK, 0, .1, .72, 9.6, TEAL); g.box(s * 1.21, DECK + .72, -.4, .13, .07, 8.8, SUN); } g.box(0, DECK, -4.75, 2.5, .72, .1, TEAL); g.box(0, DECK, 4.75, 2.5, .6, .1, TEAL); g.quad('f', [-1.2, DECK + .6, 4.8], [1.2, DECK + .6, 4.8], [1.1, DECK + 1.25, 4.5], [-1.1, DECK + 1.25, 4.5], '#a8d3da'); g.beam([-1.12, DECK + 1.27, 4.5], [1.12, DECK + 1.27, 4.5], .07, SUN);
  ROWS.forEach((z, i) => { for (const s of [-1, 1]) { const c = i % 2 ? PINK : SUN; g.box(s * .66, DECK, z, .92, .42, .44, c); g.box(s * .66, DECK + .4, z - .27, .92, .55, .09, c); g.beam([s * .24, DECK + .98, z - .27], [s * 1.08, DECK + .98, z - .27], .045, '#cfd8da'); } });
  g.box(-.65, DECK, -4.1, 1, .85, .9, TEAL); g.beam([1, DECK + .7, 4.2], [1, DECK + 2.7, 4.2], .05, '#cfd8da'); g.quad('f', [1, DECK + 2.65, 4.2], [1, DECK + 2.65, 3.2], [1, DECK + 2, 3.2], [1, DECK + 2, 4.2], PINK); // a flag, so it can be seen over the roofs
};
const SIT = { h: .5, lean: .08, leg: .95 }, TRIP = ['camera', 'phone', 'shades', 'sunhat', 'headphones', 'selfie', 'icecream', 'chips', 'handbag', 'doughnut', 'mobile', 'wig'];
const riders = [...ROWS.flatMap((z, i) => [-1, 1].map(s => [s * (i % 2 ? .82 : .5), DECK, z - .02, s * .25, {}, TRIP, SIT])), [0, DECK, 3.7, Math.PI, { shirt: PINK, legs: '#38424c' }, ['phone', 'rock', 'camera']]];
const HOLLOW = { parts: [{ y: .4, w: 2.5, h: DECK - .4, d: 9.6 }, ...[-1, 1].map(s => ({ x: s * 1.21, y: DECK, w: .12, h: .76, d: 9.6 })), { y: DECK, z: -4.75, w: 2.5, h: .72, d: .12 }, { y: DECK, z: 4.72, w: 2.5, h: 1.1, d: .16 }] };

// A closed loop of road with its corners rounded off, as a point every metre.
export function circuit(pts, R = 7.5) {
  const out = [], n = pts.length; pts.forEach((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), t = Math.min(R, la * .48, lb * .48), A = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t], B = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t]; for (let k = 0; k <= 10; k++) { const u = k / 10, w = 1 - u; out.push([w * w * A[0] + 2 * u * w * p[0] + u * u * B[0], w * w * A[1] + 2 * u * w * p[1] + u * u * B[1]]); } });
  const P = [], m = out.length; let left = 0; for (let i = 0; i < m; i++) { const a = out[i], b = out[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (left < l) { P.push([a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l]); left++; } left -= l; } return P;
}
function plate(text, w, h, fg, bg) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = c.height * .8; do { g.font = `400 ${s}px Shrikhand,serif`; s *= .94; } while (g.measureText(text).width > c.width * .94); g.fillText(text, c.width / 2, c.height * .54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export function traffic(scene, city, world, phys, mats) {
  const cols = ['#d6405a', '#3f8fc0', '#efb23c', '#f7f1e2', '#59b0a4', '#38444a', '#e8875b'], r = rng(21), all = [], Y = 6.05;
  // How far to whatever is in front. Everyone gives way to a tour bus coming across; a tour bus only waits for what is ahead of it.
  const room = me => { const p = me.obj.position, fx = Math.sin(me.yaw), fz = Math.cos(me.yaw); let best = 99; for (const o of all) { if (o === me) continue; const q = o.obj.position, dx = q.x - p.x, dz = q.z - p.z, f = dx * fx + dz * fz; if (f <= 0 || f > 34) continue; const same = Math.sin(o.yaw) * fx + Math.cos(o.yaw) * fz > .6, lat = Math.abs(dx * fz - dz * fx); if (!(same ? lat < 1.9 : o.tour && !me.tour && lat < 5.5)) continue; best = Math.min(best, f - me.len / 2 - (same ? o.len / 2 : 3)); } return best; };
  const drive = (mv, dt, v) => { mv.stop = Math.max(0, mv.stop - dt); mv.honk = Math.max(0, mv.honk - dt); const to = mv.stop > 0 || mv.wait > 0 ? 0 : v * clamp((room(mv) - 1.6) / 9, 0, 1); mv.v += clamp(to - mv.v, -14 * dt, 5 * dt); if (to === 0 && mv.v < .4 || mv.stop > 0) mv.v = 0; return mv.v * dt; };
  for (const l of city.traffic) {
    const [x0, z0] = l.from, [x1, z1] = l.to, len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len, n = l.cars + l.buses, yaw = Math.atan2(dx, dz);
    for (let i = 0; i < n; i++) {
      const big = i < l.buses, g = new Mesher(1e6); (big ? bus : car(cols[Math.floor(r() * 7)]))(g); const obj = g.group(mats); scene.add(obj);
      let s = (i + r() * .6) / n * len; obj.rotation.y = yaw; obj.position.set(x0 + dx * s, Y, z0 + dz * s);
      const mv = { obj, prev: obj.position.clone(), delta: new V(), car: true, big, yaw, len: big ? 9.6 : 4, v: 8.5, left: len - s, honk: 0, stop: 0, tick(o, t, dt) {
        s += drive(mv, dt, 8.5); if (s >= len) { if (all.some(q => q !== mv && Math.cos(q.yaw - yaw) > .5 && Math.hypot(q.obj.position.x - x0, q.obj.position.z - z0) < 13)) s = len - .01; else s = 0; } mv.left = len - s; o.position.set(x0 + dx * s, Y, z0 + dz * s); } }; // waits out of sight for a gap at the other end
      mv.body = phys.kinematic(big ? { w: 2.5, h: 4.5, d: 9.6 } : { w: 1.8, h: 1.75, d: 3.9 }, obj.position, obj.quaternion); world.movers.push(mv); all.push(mv);
    }
  }
  world.tours = []; if (!city.tours) return; const geo = shape(tour), tex = plate('HOP ON, HOP OFF, HOLD ON', 7.6, .56, W, PINK), side = new THREE.BufferGeometry(), P = [], U = [], N = [], back = -.3, L = 3.8, y0 = DECK + .08, y1 = DECK + .64;
  for (const s of [-1, 1]) { const x = s * 1.275, A = [x, y0, back + s * L], B = [x, y0, back - s * L], C = [x, y1, back - s * L], D = [x, y1, back + s * L]; for (const [p, u] of [[A, [0, 0]], [B, [1, 0]], [C, [1, 1]], [A, [0, 0]], [C, [1, 1]], [D, [0, 1]]]) { P.push(...p); U.push(...u); N.push(s, 0, 0); } }
  side.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); side.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); side.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const signs = new THREE.MeshLambertMaterial({ map: tex });
  for (const q of city.tours) {
    const R = circuit(q.loop), n = R.length, at = s => { const i = Math.floor(s), k = s - i, a = R[((i % n) + n) % n], b = R[(((i + 1) % n) + n) % n]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    const stops = q.stops.map(([x, z, name]) => ({ name, s: R.reduce((b, p, i) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(R[b][0] - x, R[b][1] - z) ? i : b, 0) })).sort((a, b) => a.s - b.s);
    for (let i = 0; i < q.buses; i++) {
      const obj = new THREE.Mesh(geo, mats.flat2); obj.castShadow = true; obj.add(new THREE.Mesh(side, signs)); scene.add(obj); let s = (i + .35) / q.buses * n, next = Math.max(0, stops.findIndex(e => e.s > s));
      const pose = o => { const [x, z] = at(s), [ax, az] = at(s + 3), [bx, bz] = at(s - 3); mv.yaw = Math.atan2(ax - bx, az - bz); o.position.set((ax + bx) / 2, Y, (az + bz) / 2); o.rotation.y = mv.yaw; }, bend = () => { const a = at(s + 2), b = at(s + 5), c = at(s + 10), d = at(s + 13); return Math.abs(wrap(Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.atan2(d[0] - c[0], d[1] - c[1]))); };
      const mv = { obj, prev: new V(), delta: new V(), turn: 0, yaw: 0, car: true, big: true, tour: true, top: DECK + .6, crew: riders, len: 9.6, v: 7, left: 1e9, honk: 0, stop: 0, wait: 0, next: stops[next].name, tick(o, t, dt) {
        mv.wait = Math.max(0, mv.wait - dt); let gap = stops[next].s - s; if (gap < 0) gap += n; if (gap < .6 && !mv.wait) { mv.wait = 6; next = (next + 1) % stops.length; mv.at = mv.next; mv.next = stops[next].name; gap = 99; }
        const was = mv.yaw, turn = bend() > .25; let hold = false; if (turn) { const [x, z] = at(s + 9); hold = all.some(q => q !== mv && !q.tour && q.v > 1.5 && Math.cos(q.yaw - mv.yaw) < .6 && Math.hypot(q.obj.position.x - x, q.obj.position.z - z) < 11); } // let them pass, or pull up, before cutting across
        s = (s + drive(mv, dt, hold ? 0 : Math.min(8, turn ? 4.5 : 8, 1.2 + gap * .7))) % n; pose(o); mv.turn = wrap(mv.yaw - was); } };
      pose(obj); mv.prev.copy(obj.position); mv.body = phys.kinematic(HOLLOW, obj.position, obj.quaternion); world.movers.push(mv); world.tours.push(mv); all.push(mv);
    }
  }
}

/* ---------- Starlings ---------- */
// Thirteen hundred birds in one draw call. Each has a fixed place in a ball; the shader twists, stretches and ripples the ball, so they turn together.
const PATH = `
  uniform float t; uniform vec3 c, cv, gull, fog;
  vec3 place(vec4 s, float T) {
    float r = length(s.xyz), a = T * (.5 + .3 * (1. - r)) + s.y * 1.4, k = cos(a), n = sin(a); vec3 p = vec3(s.x * k - s.z * n, s.y, s.x * n + s.z * k);
    p *= vec3(23. + 9. * sin(T * .31), 8. + 4. * sin(T * .43 + 1.), 23. + 9. * cos(T * .27)); p.y += 4. * sin(p.x * .13 + T * 1.1) + 2.4 * sin(p.z * .17 - T * 1.4); p.x += 5. * sin(p.y * .3 + T * .7 + p.z * .05); return p + .7 * sin(T * vec3(2.1, 2.7, 1.9) + s.w * vec3(1., 1.7, 2.3));
  }`;
export class Starlings {
  constructor(scene, home) {
    this.home = home; this.c = new V(...home[0]); this.v = new V(); this.in = 0; this.with = 0; this.leg = 1; this.t = 0; const N = 1300, r = rng(8), g = new THREE.InstancedBufferGeometry(), P = [], Q = (...a) => a.forEach(p => P.push(...p));
    Q([0, 0, .5], [-.1, .03, -.1], [.1, .03, -.1], [-.1, .03, -.1], [0, 0, -.52], [.1, .03, -.1]); for (const s of [-1, 1]) Q([s * .06, .03, .16], [s * .62, .03, -.12], [s * .06, .03, -.16]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const S = []; while (S.length < N * 4) { const a = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]; if (Math.hypot(...a) < 1) S.push(...a, r() * 6.283); } g.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(S), 4)); g.instanceCount = N;
    this.u = { t: { value: 0 }, c: { value: this.c }, cv: { value: this.v }, gull: { value: new V() }, fog: { value: new THREE.Color('#9fc7cc') } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: `attribute vec4 s; varying vec3 col; ${PATH}
      void main() {
        vec3 p = place(s, t), q = place(s, t + .07), f = normalize((q - p) / .07 + cv + vec3(.001)), rt = normalize(cross(vec3(0., 1., 0.), f)), up = cross(f, rt), w = c + p, d = w - gull; float l = length(d); w += d / max(l, .01) * max(0., 2.8 - l);
        vec3 b = position; b.y += abs(b.x) * sin(t * 21. + s.w * 9.) * (.55 + .45 * sin(t * 1.3 + s.w)) * 1.1; w += rt * b.x + up * b.y + f * b.z; vec4 e = viewMatrix * vec4(w, 1.);
        col = mix(mix(vec3(.018, .016, .028), vec3(.05, .09, .085), fract(s.w * 3.7)), fog, smoothstep(150., 900., -e.z) * .8); gl_Position = projectionMatrix * e; }`,
      fragmentShader: 'varying vec3 col; void main() { gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; scene.add(this.m);
  }
  // in: 0 to 1, how much the gull is among them. with: seconds they will go on following it.
  update(dt, t, gull) {
    this.t = t; const g = gull.pos, d = v1.copy(g).sub(this.c), k = Math.hypot(d.x / 27, d.y / 13, d.z / 27), fly = gull.mode === 'fly', inside = fly && k < 1.05; this.d = d.length(); this.in = clamp(this.in + (inside ? dt * 1.6 : -dt * 1.2), 0, 1); this.time = inside ? (this.time || 0) + dt : 0;
    if (this.time > 2.5) this.with = 9; else this.with = fly && g.y > 13 ? Math.max(0, this.with - dt) : Math.min(this.with, .5) - dt; if (this.with < 0) this.with = 0;
    const H = this.home, a = v2; if (this.with > 0) a.copy(g).addScaledVector(gull.vel, 1); else { a.set(...H[this.leg]); if (a.distanceTo(this.c) < 9) this.leg = (this.leg + 1) % H.length; } a.y = Math.max(a.y, 25); a.sub(this.c); const L = a.length(), sp = this.with > 0 ? Math.min(27, L * 1.5) : 6.5; a.multiplyScalar(sp / Math.max(L, .01)); this.v.lerp(a, 1 - Math.exp(-dt * (this.with > 0 ? 1.8 : .5))); this.c.addScaledVector(this.v, dt); this.c.y = Math.max(this.c.y, 23);
    this.u.t.value = t; this.u.gull.value.copy(g); this.m.visible = this.d < 1000;
  }
}
