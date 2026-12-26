// The South Downs behind the town, and Devil's Dyke: a steep dry valley cut into the top of the ridge.
// Real distances are squashed, like the rest of the map: it is about a minute's flight from the pier.
import { rng, shade } from '../engine/mesher.js';

const TOWN = -430, clamp01 = k => Math.min(1, Math.max(0, k)), ease = k => { k = clamp01(k); return k * k * (3 - 2 * k); }, WHITE = '#fbf8ef';
export const PUB = [-352, -938]; const HEAD = [-655, -745], MOUTH = [-425, -1035], len = Math.hypot(MOUTH[0] - HEAD[0], MOUTH[1] - HEAD[1]), ux = (MOUTH[0] - HEAD[0]) / len, uz = (MOUTH[1] - HEAD[1]) / len;
export const edge = x => -992 + Math.sin(x * .006) * 20; // where the ridge drops away to the north
const roll = (x, z) => 6 + ease((TOWN - z) / 330) * (54 + Math.sin(x * .008) * 13 + Math.sin(x * .021 + 2) * 7 + Math.sin(z * .02) * 6) + 13 * Math.exp(-(((z - edge(x) - 34) / 62) ** 2));
const raw = (x, z) => {
  let h = roll(x, z); const p = Math.hypot(x - PUB[0], z - PUB[1]), a = (x - HEAD[0]) * ux + (z - HEAD[1]) * uz, b = Math.abs((x - HEAD[0]) * uz - (z - HEAD[1]) * ux);
  h += (roll(...PUB) - h) * (1 - ease((p - 34) / 44)); // level ground round the pub
  const low = 13 + Math.sin(x * .013) * 2.5 + Math.sin(z * .017 + 1) * 2.5, k = ease((edge(x) - z) / 118); h += (low - h) * k;
  const u = clamp01(a / len), floor = h + (Math.max(15, h - 9 - 58 * ease(u * 1.25)) - h) * ease((a + 40) / 70); return b < 62 && floor < h ? h + (floor - h) * (1 - ease((b - 7) / 55)) : h;
};
// Heights on a 20 m grid. The drawing, the physics and groundY all read this one grid, so they agree.
const S = 20, X0 = -2060, NX = 182, NZ = 74, H = new Float32Array((NX + 1) * (NZ + 1)); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[j * (NX + 1) + i] = j ? raw(X0 + i * S, TOWN - j * S) : 5.98;
export function height(x, z) { const u = Math.min(NX - .001, Math.max(0, (x - X0) / S)), v = Math.min(NZ - .001, Math.max(0, (TOWN - z) / S)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => H[(j + n) * (NX + 1) + i + m]; return a > b ? q(0, 0) + (q(1, 0) - q(0, 0)) * a + (q(1, 1) - q(1, 0)) * b : q(0, 0) + (q(1, 1) - q(0, 1)) * a + (q(0, 1) - q(0, 0)) * b; }
const FIELD = ['#a9c26a', '#c9c06c', '#8fb45c', '#d8c884', '#7fa653', '#b7b765'], TURF = ['#94b765', '#a5c06c', '#86ab5a'];
export const downs = {
  S, X0, Z0: TOWN, NX, NZ, H, solid: [-1230, 780],
  colour(x, z, steep) { if (edge(x) - z > 112) { const a = Math.floor((x + z * .22) / 105), b = Math.floor((z - x * .12) / 82), q = Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758) % 1; return FIELD[Math.floor(q * 6)]; } const t = TURF[Math.floor((Math.sin(x * .013) + Math.sin(z * .03 + x * .005) + 2) * .74)]; return steep > .5 ? shade(t, .86) : t; }
};
// Air that rises: x, z, radius, how fast, and how high it goes. One line of it along the ridge, one over the valley, two on the way there.
export const lifts = [...[-745, -650, -330, -245, -160].map((x, i) => ({ x, z: edge(x) - 26, r: 34, v: 6.5, top: 158 + (i % 2) * 14 })), { x: -475, z: -972, r: 40, v: 7.5, top: 185 }, { x: -240, z: -560, r: 26, v: 6, top: 150 }, { x: -430, z: -640, r: 26, v: 6, top: 155 }];
// middle of the loop, half its length along the ridge, height, colours, direction
export const gliders = [[-690, 74, 122, '#ee4f7e', '#fffaf0', 1], [-560, 70, 138, '#ffc53a', '#e2574c', -1], [-450, 66, 118, '#3f8fc0', '#fffaf0', 1], [-330, 72, 132, '#59b0a4', '#ffc53a', -1], [-235, 66, 116, '#7f6fb5', '#f07a97', 1], [-395, 92, 152, '#f2793c', '#fffaf0', 1], [-600, 88, 156, '#8fc36b', '#3f8fc0', -1], [-170, 60, 142, '#e2574c', '#ffc53a', -1]].map(([x, rx, y, a, b, way]) => ({ x, z: edge(x) - 34, rx, rz: 20, y, a, b, way }));
const ROAD = [[-620, -331], [-616, -470], [-570, -560], [-500, -640], [-455, -730], [-405, -815], [-340, -860], [-306, -905]], TRACK = [[-376, -902], [-430, -880], [-500, -800], [-560, -760], [-655, -745], [-590, -827], [-525, -909], [-478, -968]];
export const northMap = [['#c9c884', 420, [[-1500, -1310], [1100, -1310]]], ['#86a855', 62, [HEAD, MOUTH]], ['#6f9148', 24, [HEAD, MOUTH]], ['#fffaf0', 8, ROAD], ['#efe2c6', 4, TRACK], ['#b8694c', 16, [[PUB[0] - 5, PUB[1]], [PUB[0] + 5, PUB[1]]]]];
const along = (P, w) => P.slice(1).map((q, i) => [...P[i], ...q, w, undefined, 3.2]);
export const dykePaths = [...along([[-300, -962], [-352, -966], [-410, -958]], 2), ...along([[-300, -962], [-230, -966], [-160, -962]], 2), ...along([[-376, -916], [-328, -916]], 2), ...along([[-376, -902], [-430, -880], [-500, -800], [-560, -760]], 2), ...along([[-655, -745], [-590, -827], [-525, -909]], 2), ...along([[-590, -960], [-660, -955], [-740, -960]], 1)];
export const dykeWinds = [{ r: 24, speed: 44, pts: [[-120, 44, -300], [-190, 72, -470], [-280, 104, -690], [-345, 116, -890]] }, { r: 24, speed: 44, pts: [[-440, 118, -880], [-400, 106, -690], [-330, 78, -470], [-262, 46, -290]] }];
export const beds = [];
export const dyke = {
  id: 'dyke', name: 'Devil\'s Dyke', x: -430, z: -930, r: 150, view: [70, 34, 74],
  quip: 'The Devil dug it, they say. Now it does picnics.',
  nest: [PUB[0] + 6.4, 0, PUB[1]], treasure: { model: 'shovel', name: 'The Devil\'s shovel', at: [-560, 0, -865] },
  build(m, ctx) {
    const y = height(...PUB), r = rng(66);
    m.at(PUB[0], y, PUB[1], 0, () => { // the pub on the top
      m.box(0, -1, 0, 17, 5.2, 9, '#f6ecd4', { ao: .85 }); m.gable(0, 4.2, 0, 17.8, 3.6, 10, '#7c5a49', '#f6ecd4'); m.solid(0, -1, 0, 17, 6.4, 9.4); m.solid(0, 5.4, 0, 17, 1.8, 3.4); m.box(6.4, 4.4, 0, 1.8, 4.4, 1.8, '#b5654a', { solid: true }); m.box(6.4, 8.8, 0, 2.5, .3, 2.5, '#d9b7a4', { solid: true }); m.box(-6, 4.4, 0, 1.4, 4, 1.4, '#b5654a', { solid: true });
      for (const x of [-6, -3, 3, 6]) { m.box(x, 1, 4.52, 1.6, 1.5, .08, '#5d8798'); m.box(x, .88, 4.56, 1.9, .14, .16, WHITE); m.box(x, 1, -4.52, 1.6, 1.5, .08, '#5d8798'); } m.box(0, 0, 4.54, 1.4, 2.5, .12, '#2f6f68'); m.box(0, 2.7, 5, 2.6, .18, 1.4, '#7c5a49'); ctx.board('CHIPS, VIEWS, WIND', 0, 3.4, 4.56, 8.4, .8, { fg: '#fffaf0', bg: '#2f6f68', line: '#efb23c' });
      for (let i = 0; i < 8; i++) { const x = -13 + (i % 4) * 8.6, z = 11 + Math.floor(i / 4) * 5; m.at(x, height(PUB[0] + x, PUB[1] + z) - y, z, r() - .5, () => { m.box(0, .72, 0, 2.2, .1, .9, '#a77b52'); for (const s of [-1, 1]) { m.box(0, .42, s * .85, 2.2, .08, .32, '#a77b52'); m.beam([s * .8, 0, -.8], [s * .8, .72, .3], .1, '#8a6242'); m.beam([s * .8, 0, .8], [s * .8, .72, -.3], .1, '#8a6242'); } if (i % 2) { m.cyl(0, .8, 0, .04, 1.9, WHITE, 4); for (let k = 0; k < 8; k++) m.at(0, 2.5, 0, k * Math.PI / 4, () => m.quad('flat2', [-.6, 0, 1.4], [.6, 0, 1.4], [0, .55, 0], [0, .55, 0], k % 2 ? WHITE : '#59b0a4')); } }); }
    });
    // The road up from Hove, laid over the ground, and a car park
    const strip = (P, w, c, up) => { let o = null; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 7), nx = (bz - az) / L * w / 2, nz = -(bx - ax) / L * w / 2; for (let k = i ? 1 : 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, q = [[x - nx, height(x - nx, z - nz) + up, z - nz], [x + nx, height(x + nx, z + nz) + up, z + nz]]; if (o) m.at(x, 0, z, 0, () => { const T = p => [p[0] - x, p[1], p[2] - z]; m.quad('flat2', T(o[0]), T(o[1]), T(q[1]), T(q[0]), c); }); o = q; } } };
    strip(ROAD, 6.5, '#8b9094', .42); strip(TRACK, 2.2, '#e2d6b4', .3);
    m.at(-300, height(-300, -922) + .22, -922, 0, () => { m.box(0, -1.4, 0, 26, 1.5, 34, '#9a9d9c'); ['#d6405a', '#3f8fc0', '#efb23c', '#f7f1e2', '#59b0a4', '#38444a'].forEach((c, i) => m.at(i % 2 ? 8 : -8, .1, -12 + Math.floor(i / 2) * 9, Math.PI / 2, () => { m.box(0, .35, 0, 1.8, .75, 4, c, { ao: .7 }); m.box(0, 1.1, -.25, 1.6, .65, 2.1, '#8fb9c6'); m.box(0, 1.7, -.25, 1.62, .1, 2.1, c); for (const x of [-.85, .85]) for (const z of [-1.3, 1.3]) m.box(x, 0, z, .3, .7, .75, '#24282c'); m.solid(0, 0, 0, 1.8, 1.8, 4); })); });
    // Launch: a windsock, and wings laid out on the grass
    m.at(-268, height(-268, -968), -968, 0, () => { m.cyl(0, 0, 0, .09, 6, WHITE, 6); m.solidCyl(0, 0, 0, .12, 6); for (let i = 0; i < 4; i++) m.beam([.1 + i * .7, 5.7 - i * .1, i * .1], [.8 + i * .7, 5.6 - i * .1, .1 + i * .1], .62 - i * .11, i % 2 ? WHITE : '#f2793c'); });
    [[-318, -968, '#ee4f7e'], [-222, -962, '#ffc53a'], [-196, -970, '#3f8fc0']].forEach(([x, z, c]) => m.at(x, height(x, z) + .14, z, .3, () => { for (let i = -4; i < 4; i++) m.quad('flat2', [i * 1.1, Math.abs(i) * .04, 1 - Math.abs(i) * .12], [i * 1.1 + 1.1, Math.abs(i + 1) * .04, 1 - Math.abs(i + 1) * .12], [i * 1.1 + 1.1, .1, -1 + Math.abs(i + 1) * .1], [i * 1.1, .1, -1 + Math.abs(i) * .1], i % 2 ? WHITE : c); }));
    // Picnics
    m.tag = 'day'; for (let i = 0; i < 15; i++) { const x = PUB[0] - 62 + (i % 5) * 26 + r() * 9, z = PUB[1] + [-20, 30, 46][i % 3] + r() * 7, a = r() * 6.28, Y = height(x, z); if (x > -322 && z > -920) continue; m.at(x, Y, z, a, () => { m.box(0, -.1, .3, 2.1, .16, 1.9, ['#e2574c', '#3f8fc0', '#59b0a4'][i % 3]); for (const k of [-.6, 0, .6]) m.box(k, .062, .3, .16, .01, 1.9, WHITE); m.box(.72, .06, .9, .5, .34, .36, '#a77b52'); }); for (const s of [-1, 1].slice(0, 1 + i % 2)) beds.push([x + Math.cos(a) * s * .5, Y + .08, z - Math.sin(a) * s * .5, a - s * .3, {}, ['pasty', 'doughnut', 'bottle', 'sunhat', 'camera', 'phone', 'chips', 'handbag'], [{ h: .2, lean: .42, leg: 1.57 }, { h: .2, lean: .95, leg: 1.57 }][i % 2]]); }
    m.tag = null;
    // Sheep, gorse and trees
    for (let i = 0, n = 0; i < 300 && n < 34; i++) { const x = -760 + r() * 600, z = -640 - r() * 310, Y = height(x, z); if (Math.hypot(x - PUB[0], z - PUB[1]) < 60 || Math.abs(height(x + 6, z) - Y) + Math.abs(height(x, z + 6) - Y) > 3.4) continue; n++; m.at(x, Y, z, r() * 6.28, () => { m.ball(0, .78, 0, .56, '#f4f0e4', 8, .85); m.ball(0, .82, -.42, .46, '#f4f0e4', 7, .85); m.ball(0, 1, .66, .24, '#3a3a40', 7, 1.15); for (const a of [-.24, .24]) for (const b of [-.5, .3]) m.cyl(a, 0, b, .06, .5, '#3a3a40', 4); }); }
    for (let i = 0; i < 70; i++) { const x = -1000 + r() * 1300, z = -470 - r() * 440, Y = height(x, z); if (Math.hypot(x - PUB[0], z - PUB[1]) < 70 || Math.abs((x - HEAD[0]) * uz - (z - HEAD[1]) * ux) < 40) continue; m.at(x, Y - .3, z, 0, () => { m.ball(0, .4, 0, 1.5 + r() * 1.2, r() > .5 ? '#5f8f3e' : '#d9b93c', 7, .6); }); }
    for (let i = 0; i < 110; i++) { const x = -1080 + r() * 1500, z = edge(x) - 135 - r() * 330; m.at(x, height(x, z), z, 0, () => m.tree(0, 0, 0, 1 + r() * 1.1, ['#6f9b45', '#7fae4c', '#5f8f3e'][i % 3])); }
    for (const [x, z, a] of [[-900, -1190, 0], [-620, -1230, .6], [-300, -1180, 1.2], [-60, -1240, .2], [150, -1190, .9]]) m.at(x, height(x, z), z, a, () => { m.box(0, -1, 0, 12, 5, 7, '#c98468'); m.gable(0, 4, 0, 12.6, 3, 7.8, '#7c5a49', '#c98468'); m.solid(0, -1, 0, 12, 7, 7); m.box(11, -1, 4, 7, 4.4, 12, '#9a6a4c', { top: '#7b8387' }); m.solid(11, -1, 4, 7, 4.4, 12); });
  }
};
dyke.nest[1] = height(...PUB) + 9.1; dyke.treasure.at[1] = height(-560, -865) + .5;
