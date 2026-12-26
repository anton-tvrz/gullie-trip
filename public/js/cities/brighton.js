// Brighton, squashed to about a quarter of its real distances but kept in the right order.
// x runs west to east, z runs north to south (the sea is +z), y is up. Units are metres.
// To add another city, copy this file, change the data and list it in js/cities/index.js.
import { shade, rng } from '../engine/mesher.js';
import missions from './brighton-missions.js';
import { pier, pierPaths, pierHead } from './brighton-pier.js';
import { dyke, dykePaths, dykeWinds, downs, height, lifts, gliders, beds as picnics, northMap } from './brighton-dyke.js';
import { house, houseRooms, houseDoors, housePaths } from './brighton-house.js';

const G = 6;                      // height of the town above the beach
const SEA_END = 505;              // the beach stops here and the marina starts
const TURQ = '#3aa79b', HOVE = '#4c8a58', CREAM = '#f6ecd4', STONE = '#ead9b6', RUST = '#6b4636', WHITE = '#fbf8ef', IRON = '#2f6f68';

// West of the King Alfred the land between road and sea gets wider, as it does in real life.
const WIDE = { from: -715, to: -745, by: 30 };
export const shore = x => { const k = Math.min(1, Math.max(0, (WIDE.from - x) / (WIDE.from - WIDE.to))); return k * k * (3 - 2 * k) * WIDE.by; };
const BANK = -432, WEST = -1130;     // grassy bank instead of a sea wall from here westwards; last street

export function groundY(x, z) {
  if (z < -430) return height(x, z);
  if (z <= 0) return G;
  if (x > SEA_END) return z < 16 && x < 650 ? 2 : -4;
  if (x < BANK && z < 7) return G - z * (G - 1.7) / 7;
  const s = shore(x); if (z < 14 + s) return 1.7;
  return Math.max(-4, 1.7 - (z - 14 - s) * 0.07);
}

const onion = (r, h) => [[r * .7, 0], [r * .95, h * .12], [r, h * .27], [r * .9, h * .44], [r * .58, h * .62], [r * .24, h * .78], [r * .08, h * .92], [0, h]];

// Lanes for paddle boarders, past the end of the groynes and clear of both piers
const water = [-1080, -1000, -920, -840, -640, -560, -480, -400, -220, -150, -80, 30, 100, 180, 260, 340].map((x, i) => { const z = 66 + Math.max(shore(x), shore(x + 55)) + (i % 3) * 3; return [[x, z, x + 55, z, 1, .13], 2, 'sup']; });

const lift = { y: 2.95, open: true }; // the i360 pod: where it is, and whether you can walk in

// Everywhere on the beach somebody could lie down: [x, y, z, facing, look, kinds, how they sit]. Filled in as the beach is drawn.
const beds = [], CHAIR = { h: .5, lean: .62, leg: 1.25 }, TOWEL = [{ h: .2, lean: 1.3, leg: 1.57 }, { h: .2, lean: .42, leg: 1.57, bent: .5 }, { h: .2, lean: .95, leg: 1.57 }], BAG = ['shades', 'sunhat', 'headphones', 'phone', 'handbag', 'bottle', 'icecream', 'wallet', 'chips', 'pasty', 'cone', 'camera'];
const bed = (x, z, ry, how) => beds.push([x, groundY(x, z) + .03, z, ry, { swim: true }, BAG, how]);
const towel = (m, x, z, ry, c) => { m.at(x, groundY(x, z), z, ry, () => { m.box(0, 0, .3, .95, .05, 1.9, c); for (const k of [-.55, .95]) m.box(0, .045, k, .95, .012, .14, WHITE); }); bed(x, z, ry, TOWEL[beds.length % 3]); };

// Open-top tour buses: a loop of road, the stops along it (x, z, name, which side the kerb is) and how many buses
const tours = [
  { buses: 5, loop: [[54.6, -11.2], [54.6, -163], [3.4, -163], [3.4, -6.9], [-622.3, -6.9], [-622.3, -80], [-116.2, -80], [-116.2, -58], [-107.7, -46], [-107.7, -11.2]], stops: [[-24, -6.9, 'the pier', 0, 1], [-250, -6.9, 'the i360', 0, 1], [-512, -6.9, 'the beach huts', 0, 1], [-450, -80, 'Hove', 0, -1], [54.6, -50, 'Old Steine', -1, 0], [3.4, -116, 'the Pavilion', 1, 0]] },
  { buses: 2, loop: [[59.4, -11.2], [483, -11.2], [483, -69.7], [59.4, -69.7]], stops: [[200, -11.2, 'the seafront', 0, -1], [440, -11.2, 'the marina', 0, -1], [270, -69.7, 'Kemptown', 0, 1]] }
];

/* ---------- Landmarks ---------- */
const landmarks = [
  {
    id: 'lanes', name: 'The Lanes', x: -14, z: -27, r: 34, home: true,
    quip: 'Tiny alleys, big jewellers. Home sweet chimney.',
    nest: [-14, 20.6, -27], treasure: { model: 'ring', name: 'Someone\'s engagement ring', at: [-64, 7.2, -45.6] },
    build(m) {
      m.at(-14, G, -27, 0, () => {
        m.walls('facade', 0, 0, 0, 12, 13.4, 12, '#f3c9b5', 3, 3.3);
        m.bow('facade', -2.6, 3.2, 6, 4.4, 9.6, 1.1, WHITE, 3.2); m.bow('facade', 3, 3.2, 6, 4.4, 9.6, 1.1, WHITE, 3.2);
        m.box(0, 13.4, 0, 12.6, .5, 12.6, WHITE, { top: '#9b9a94' });
        m.box(-4.6, 13.9, -4, 1.6, 3, 2.6, '#b5654a'); for (const z of [-4.7, -4, -3.3]) m.cyl(-4.6, 16.9, z, .22, .8, '#d98a5e', 6);
        m.solid(0, 0, 0, 12, 13.9, 12); m.solid(-4.6, 13.9, -4, 1.6, 3.6, 2.6);
      });
    }
  },
  {
    id: 'pier', name: 'Palace Pier', x: 0, z: 124, r: 122, view: [-52, 34, 128],
    quip: 'An all-you-can-steal buffet on legs.',
    nest: [-31, 23.5, 144.6], treasure: { model: 'teddy', name: 'Claw-machine teddy', at: [0, 2.6, 104] },
    build: pier
  },
  {
    id: 'pavilion', name: 'Royal Pavilion', x: -26, z: -121, r: 50,
    quip: 'A king\'s beach hut. Lovely domes to sit on.',
    nest: [-26, 35.4, -121], treasure: { model: 'teapot', name: 'The Prince\'s gold teapot', at: [-26, 15.4, -140] },
    build(m) {
      m.at(-26, G, -121, Math.PI / 2, () => {
        m.walls('pav', 0, 0, 0, 64, 8, 16, STONE, 3.2, 8); m.box(0, 8, 0, 65, .6, 17, shade(STONE, 1.08), { top: '#cfc3a4' });
        m.walls('pav', 0, 8.6, 0, 22, 4.6, 13, STONE, 2.8, 4.6); m.box(0, 13.2, 0, 23, .5, 14, shade(STONE, 1.08));
        for (let x = -31; x <= 31; x += 2) m.box(x, 8.6, 8.2, .8, .8, .3, STONE);
        // Bow in the middle, big dome above
        m.lathe(0, 0, 8, [[6, 0], [6, 8], [5.4, 8.6], [0, 8.6]], 14, STONE, { mat: 'flat' });
        m.lathe(0, 13.7, 0, [[5.4, 0], [5.4, 2]], 16, shade(STONE, .95)); m.lathe(0, 15.4, 0, onion(7.4, 15), 20, '#e9e0c9');
        for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; m.at(0, 18.6, 0, a, () => m.quad('flat', [-.9, 0, 7.3], [.9, 0, 7.3], [.35, 3.4, 6.95], [-.35, 3.4, 6.95], '#8d7f69')); }
        m.cyl(0, 28.6, 0, 1.5, .5, '#d8c9a2', 10);
        for (const s of [-1, 1]) {
          m.lathe(s * 12.4, 8.6, 0, [[3, 0], [3, 2.4]], 12, shade(STONE, .95)); m.lathe(s * 12.4, 10.8, 0, onion(4.1, 9.6), 14, '#e9e0c9');
          m.lathe(s * 27, 8.6, 0, [[6.4, 0], [6.2, .8], [3.5, 2.6], [1.8, 5.6], [.7, 9.6], [0, 13]], 12, '#c8d0bf', { smooth: false });
          m.solidBall(s * 12.4, 13, 0, 3.9); m.solidCyl(s * 27, 8.6, 0, 3.4, 4);
        }
        for (const x of [-32, -21.5, -8, 8, 21.5, 32]) for (const z of [-8, 8]) {
          m.cyl(x, 0, z, .6, 17.5, STONE, 8, .5); m.cyl(x, 13, z, .95, .4, STONE, 8); m.cyl(x, 17.5, z, 1, .4, STONE, 8); m.lathe(x, 17.9, z, onion(.95, 2.8), 8, '#e9e0c9');
        }
        m.solid(0, 0, 0, 64, 8.6, 16); m.solid(0, 8.6, 0, 22, 5, 13); m.solidBall(0, 19, 0, 7); m.solidCyl(0, 22, 0, 3.4, 6.6); m.solidCyl(0, 28.6, 0, 1.5, .5);
      });
      for (const [x, z] of [[-60, -98], [-68, -112], [-54, -148], [-72, -90], [-48, -92]]) m.at(x, G, z, 0, () => m.tree(0, 0, 0, 1.3));
      // The concert hall next door
      m.at(-68, G, -140, 0, () => {
        m.lathe(0, 0, 0, [[13, 0], [13, 8], [12, 9]], 16, '#dcb98a', { mat: 'pav', uv: 8, smooth: false }); m.lathe(0, 9, 0, [[12.4, 0], [11.4, 3], [8.4, 6.2], [4, 8], [0, 8.6]], 16, '#a9c0b4'); m.lathe(0, 17.4, 0, onion(1.4, 3), 8, '#e8b84a');
        m.solidCyl(0, 0, 0, 13, 9); m.solidBall(0, 6, 0, 11.5);
      });
    }
  },
  {
    id: 'i360', name: 'i360', x: -262, z: 9, r: 30,
    quip: 'A doughnut on a stick. Not edible. You checked.',
    nest: [4.6, 2.8, 0], nestOn: 'pod', treasure: { model: 'drone', name: 'Lost camera drone', orbit: [-262, 52, 9, 17, .22] },
    build(m, ctx) {
      m.at(-262, 1.7, 9, 0, () => {
        for (const s of [-1, 1]) { m.box(s * 14.4, 0, 0, 6.2, 4.4, 13, '#dfe5e4', { top: '#c7b08c', solid: true }); m.walls('glass', s * 14.4, .3, 0, 6.3, 3.8, 13.1, '#a8ccd2', 3, 3.8); m.cyl(s * 14.4, 4.4, 3, 1.8, 3, WHITE, 8, 1.8, { solid: true }); m.lathe(s * 14.4, 7.4, 3, onion(1.9, 2.8), 8, TURQ); }
        m.lathe(0, 0, 0, [[1.7, 0], [1.6, 64], [1.35, 94], [.5, 98], [0, 99]], 14, '#cfd8da'); m.solidCyl(0, 0, 0, 1.7, 94); m.cyl(0, 0, 0, 8.4, .04, '#59636c', 28); m.box(0, -1.5, 9.75, 8.4, 1.84, 4.1, '#c9a27a', { top: '#d8b48a', solid: true }); for (let i = 0; i < 6; i++) { const z0 = 11.8 + i * .65, y0 = .34 - i * .185, z1 = z0 + .65, y1 = y0 - .185; m.quad('flat2', [-4.2, y0, z0], [-4.2, y1, z1], [4.2, y1, z1], [4.2, y0, z0], i % 2 ? '#d8b48a' : '#cda67c'); } m.solids.push({ t: 'ramp', p: [-262, 2.04, 20.8], a: Math.atan(.185 / .65), len: 4.4, w: 4.2 }); m.box(0, .34, 8.4, 4.4, .03, 1, '#efb23c'); for (const s of [-1, 1]) { m.beam([s * 4.1, .3, 8], [s * 4.1, 1.4, 8], .1, TURQ); m.beam([s * 4.1, .3, 11.6], [s * 4.1, 1.4, 11.6], .1, TURQ); m.beam([s * 4.1, 1.4, 8], [s * 4.1, 1.4, 11.6], .1, TURQ); }
        m.at(14.4, 0, 6.62, 0, () => ctx.board('WALK ON, FLY OFF', 0, 2.3, .02, 5.6, .8, { fg: '#fffaf0', bg: '#27408f', line: '#efb23c' }));
      });
      // The pod. It waits at the bottom with its door open, goes up once you are inside, and comes back down for you.
      const N = 32, W = k => (k - .5) / N * 6.2832, ring = (g, k, L) => { for (let i = 0; i < L.length - 1; i++) { const [r0, y0, c] = L[i], [r1, y1] = L[i + 1], a = W(k), b = W(k + 1); if (c) g.quad('flat2', [Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(b) * r0, y0, Math.cos(b) * r0], [Math.sin(b) * r1, y1, Math.cos(b) * r1], [Math.sin(a) * r1, y1, Math.cos(a) * r1], c); } }, bar = (g, k, c) => g.beam([Math.sin(W(k)) * 8.02, .1, Math.cos(W(k)) * 8.02], [Math.sin(W(k)) * 7.42, 2.15, Math.cos(W(k)) * 7.42], .07, c);
      const isDoor = k => k < 2 || k > N - 2, wall = [[7.4, -1.05, '#dce6e8'], [8.1, -.2, '#dce6e8'], [8.05, .1, '#dce6e8']]; let st = 'dock', T = 0, u = 0, slide = 1;
      ctx.mover({
        id: 'pod', x: -262, y: lift.y, z: 9, make: g => {
          g.lathe(0, 0, 0, [[0, -1.2], [6.4, -1.22], [7.4, -1.05]], 32, '#b9c6ca', { mat: 'flat2' }); g.cyl(0, -.95, 0, 7.6, .05, '#c9a27a', 32); g.cyl(0, -.9, 0, 2.6, .03, '#59636c', 20); g.lathe(0, 0, 0, [[7.3, 2.08], [6.2, 2.5], [1.75, 2.6]], 32, '#f3ecdc', { mat: 'room' }); g.lathe(0, 0, 0, [[5.3, 2.5], [4.9, 2.52]], 32, '#fff3c4', { mat: 'glow' });
          for (let k = 0; k < N; k++) { if (!isDoor(k)) { ring(g, k, wall); if (k % 2) bar(g, k, '#eef4f5'); } ring(g, k, [[7.4, 2.1, '#3f6f80'], [7.45, 2.35, '#e6eced'], [6.4, 2.7, k % 2 ? '#e6eced' : '#dce6e8'], [1.8, 2.8]]); } for (const k of [-1, 2]) bar(g, k, '#efb23c');
          [[3.6, .4, '#f07a97'], [5.9, 1.3, '#59b0a4'], [5.7, 2.2, '#efb23c'], [5.9, 4.4, '#7f6fb5'], [5.6, 5.5, '#e2574c'], [6, 5.8, '#3f8fc0']].forEach(([r, a, c], i) => { a += Math.PI; const x = Math.sin(a) * r, z = Math.cos(a) * r, h = i === 5 ? .7 : 1; g.at(x, -.88, z, a, () => { for (const s of [-1, 1]) g.cyl(s * .1, 0, 0, .08, .7 * h, '#38506b', 5); g.cyl(0, .68 * h, 0, .24, .6 * h, c, 7, .17); g.ball(0, 1.5 * h, 0, .17, i % 2 ? '#f3bfa0' : '#8d5a3c', 8); g.ball(0, 1.56 * h, -.03, .175, ['#5b3526', '#e8c15a', '#2b2320'][i % 3], 7, .8); for (const s of [-1, 1]) g.beam([s * .24, 1.2 * h, 0], [s * .3, .95 * h, .3], .08, c); }); });
        },
        door: g => { for (const k of [-1, 0, 1]) ring(g, k, [[7.3, -.9, '#f6dfa0'], [7.88, -.2, '#f6dfa0'], [7.84, .1, null], [7.3, 2, '#efb23c'], [7.25, 2.1]]); bar(g, .5, '#efb23c'); },
        solid: { parts: [{ r: 7.5, h: .3, y: -1.2 }, { r: 6.9, h: .6, y: 2.15 }, ...[...Array(N).keys()].filter(k => !isDoor(k)).map(k => { const a = k / N * 6.2832; return { x: Math.sin(a) * 7.9, z: Math.cos(a) * 7.9, y: -.9, w: 1.62, h: 3.1, d: .4, ry: a }; }), { name: 'door', x: 0, z: 7.85, y: -.9, w: 4.8, h: 3.1, d: .4 }] },
        tick(o, t, dt, p, me) {
          const d = Math.hypot(p.x + 262, p.z - 9), rel = p.y - o.position.y, aboard = d < 7.1 && rel > -1 && rel < 2.2, waiting = d < 45 && p.y < 30, open = st === 'dock' || st === 'top'; slide = Math.max(0, Math.min(1, slide + (open ? dt : -dt) * 1.4)); T += dt;
          if (st === 'dock') { u = 0; if (!aboard && d < 60) T = Math.min(T, 1); if (aboard ? T > 2.4 : T > 14) { st = 'shut'; T = 0; } }
          else if (st === 'shut') { if (slide <= 0) { st = aboard || !waiting ? 'up' : 'dock'; T = 0; } }
          else if (st === 'up') { u += dt / 15; if (u >= 1) { u = 1; st = 'top'; T = 0; } }
          else if (st === 'top') { if (T > (aboard ? 14 : waiting ? 2 : 9)) { st = 'close'; T = 0; } }
          else if (st === 'close') { if (slide <= 0) st = 'down'; }
          else if (!(d < 8.8 && rel < -1 && rel > -5)) { u -= dt / 11; if (u <= 0) { u = 0; st = 'dock'; T = 0; } } // stops if there is a gull underneath
          lift.y = o.position.y = 2.95 + 77 * u * u * (3 - 2 * u); lift.open = st === 'dock' && slide > .8; me.phase = st; me.aboard = aboard; me.door.rotation.y = slide * .62; me.body.named.door.setEnabled(slide < .45);
        }
      });
    }
  },
  {
    id: 'rampion', name: 'Rampion', x: -680, z: 1040, r: 70, view: [30, 34, -46],
    quip: '116 fans, and still no breeze on the beach.',
    nest: [-685, 24.1, 1040], treasure: { model: 'compass', name: 'Lost ship\'s compass', at: [-690, 25.4, 1046] },
    build() { } // the platform itself is drawn with the wind farm, in world.js
  },
  dyke,
  {
    id: 'westpier', name: 'West Pier ruins', x: -285, z: 108, r: 34,
    quip: 'Fell in the sea. Still the best perch in town.',
    nest: [-285, 13.1, 108], treasure: { model: 'penny', name: 'Giant pier penny', at: [-285, 4.2, 108] },
    build(m) {
      const r = rng(9), W = 14, L = 10, j = () => (r() - .5) * .9;
      m.at(-285, 0, 108, .12, () => {
        const top = {}; for (let x = -W; x <= W; x += 5.6) for (let z = -L; z <= L; z += 5) {
          const h = 9 + r() * 5 * (1 - Math.abs(x) / 22), a = [x + j(), -4, z + j()], b = [x + j(), h, z + j()]; top[x.toFixed(1) + z] = b; m.beam(a, b, .38, RUST);
          m.solidCyl(x, -1, z, .3, h);
        }
        for (let x = -W; x <= W; x += 5.6) for (let z = -L; z <= L; z += 5) {
          const a = top[x.toFixed(1) + z], b = top[(x + 5.6).toFixed(1) + z], c = top[x.toFixed(1) + (z + 5)];
          if (b && r() > .12) m.beam(a, b, .3, RUST); if (c && r() > .12) m.beam(a, c, .3, RUST);
          if (b && r() > .5) m.beam([a[0], 3, a[2]], [b[0], b[1] - 2, b[2]], .2, shade(RUST, .8));
        }
        for (let i = 0; i < 7; i++) { const x = -9 + i * 3; let p = null; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, q = [x, 12 + Math.sin(a) * 6 * (1 - Math.abs(x) / 16), Math.cos(a) * 9]; if (p && r() > .14) m.beam(p, q, .22, RUST); p = q; } }
        m.box(0, 12.2, 0, 4.6, .4, 4.6, '#7a5a45', { under: true, solid: true });
      });
      for (let i = 0; i < 6; i++) for (const s of [-5, 5]) m.at(-285 + s, 0, 18 + i * 9, 0, () => { m.cyl(0, -2, 0, .32, 6.4 - i * .3, RUST, 7); m.cyl(0, 4.2 - i * .3, 0, .55, .4, RUST, 7); m.solidCyl(0, -2, 0, .35, 6.6); });
    }
  },
  {
    id: 'bandstand', name: 'The Bandstand', x: -353, z: 8, r: 22,
    quip: 'Weddings below, you above. Nobody\'s dress is safe.',
    nest: [-353, 16.9, 8], treasure: { model: 'trombone', name: 'Unattended trombone', at: [-353, 7.4, 8] },
    build(m, ctx) {
      m.at(-353, 1.7, 8, Math.PI / 8, () => {
        m.lathe(0, 0, 0, [[6.2, 0], [6.2, 4.3], [6.7, 4.3], [6.7, 4.7], [0, 4.7]], 8, CREAM, { smooth: false }); m.solidCyl(0, 0, 0, 6.4, 4.7);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; m.cyl(Math.sin(a) * 6, 4.7, Math.cos(a) * 6, .17, 4.2, IRON, 6); m.at(0, 0, 0, a + Math.PI / 8, () => { m.quad('flat2', [-2.3, 8.9, 5.55], [-2.3, 7.3, 5.55], [-1, 8.4, 5.55], [0, 8.9, 5.55], TURQ); m.quad('flat2', [2.3, 7.3, 5.55], [2.3, 8.9, 5.55], [0, 8.9, 5.55], [1, 8.4, 5.55], TURQ); m.box(0, 5.6, 5.55, 4.4, .1, .1, IRON); }); }
        m.lathe(0, 8.9, 0, [[7, 0], [6.8, .5], [5, 1.6], [2.8, 2.9], [1.7, 4.4], [1.7, 5.7], [0, 5.9]], 8, (s, i) => i === 0 ? CREAM : s % 2 ? '#79b7ab' : '#8cc6b9', { smooth: false });
        m.solidCyl(0, 8.9, 0, 6.2, 1); m.solidCyl(0, 9.9, 0, 3.6, 1.8); m.solidCyl(0, 11.7, 0, 1.7, 3.1);
      });
      m.box(-353, 5.8, 1.2, 3, .4, 3.4, CREAM, { solid: true });
    }
  },
  {
    id: 'huts', name: 'Hove beach huts', x: -512, z: 16, r: 55,
    quip: 'Costs more than a house. Contains one kettle.',
    nest: [-512, 5.4, 17], treasure: { model: 'flask', name: 'Grandad\'s flask', at: [-548, 2.4, 10] },
    build(m) {
      const C = ['#e2574c', '#3f8fc0', '#efb23c', '#59b0a4', '#f07a97', '#7f6fb5', '#8fc36b', '#f4f0e4'];
      m.solid(-512.5, 1.5, 17, 113.4, 2.3, 2.8); // no squeezing in between them
      for (let i = 0; i < 38; i++) {
        const x = -568 + i * 3, c = C[(i * 5) % 8], big = i === 18 || i === 19; if (i === 19) continue;
        m.at(big ? -512 : x, 1.5, 17, 0, () => {
          const w = big ? 4.6 : 2.4, h = big ? 3 : 2.3;
          m.box(0, 0, 0, w, h, 2.8, c, { ao: .7 }); m.box(0, .15, 1.42, w * .55, h * .82, .08, WHITE); m.box(0, .15, 1.46, .06, h * .82, .06, shade(c, .7));
          m.at(0, h, 0, Math.PI / 2, () => m.gable(0, 0, 0, 3.2, big ? 1 : 1.1, w + .4, big ? '#5a6a70' : '#6b7a80', c)); m.solid(0, 0, 0, w, h + .6, 2.8);
          if (big) m.box(0, h + .6, 0, 1.8, .4, 1.8, '#5a6a70', { solid: true });
        });
      }
    }
  },
  {
    id: 'clock', name: 'Clock Tower', x: -110, z: -78, r: 26,
    quip: 'The gold ball goes up. The gold ball comes down. Riveting.',
    nest: [-110, 27.5, -78], treasure: { model: 'hand', name: 'The minute hand', at: [-110, 8.4, -72.4] },
    build(m, ctx) {
      m.at(-110, G, -78, 0, () => {
        m.lathe(0, 0, 0, [[4.4, 0], [4.4, .4], [3.8, .4], [3.8, .8], [0, .8]], 8, '#d9cdb8', { smooth: false });
        m.box(0, .8, 0, 4, 5, 4, '#cf8f7d', { solid: true }); m.box(0, 5.8, 0, 4.6, .5, 4.6, WHITE);
        for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * Math.PI / 2, () => { m.quad('flat', [-1.6, 6.3, 2.2], [1.6, 6.3, 2.2], [0, 8.2, 2.2], [0, 8.2, 2.2], WHITE); m.quad('clock', [-1.35, 14.6, 1.76], [1.35, 14.6, 1.76], [1.35, 17.3, 1.76], [-1.35, 17.3, 1.76], '#ffffff'); m.box(0, 1.4, 2.02, 1.5, 3, .1, '#7c4f45'); });
        m.box(0, 6.3, 0, 2.8, 8, 2.8, '#ecdcbf'); m.box(0, 14.3, 0, 3.5, 3.4, 3.5, WHITE); m.box(0, 17.7, 0, 4, .4, 4, TURQ);
        m.lathe(0, 18.1, 0, [[1.8, 0], [1.8, .8], [1.5, 1.9], [1, 2.6], [1, 3.1], [0, 3.1]], 12, '#6f9d93'); m.cyl(0, 21, 0, .1, 6.5, WHITE, 5);
        m.solid(0, 5.8, 0, 3.2, 12.3, 3.2); m.solidCyl(0, 18.1, 0, 1.3, 3.1);
      });
      ctx.mover({ make: g => g.ball(0, 0, 0, .55, '#f2c03c', 12), x: -110, y: 32, z: -78, tick(o, t) { const k = (t % 24) / 24; o.position.y = 29.6 + (k < .8 ? k / .8 : (1 - k) / .2) * 3.4; } });
    }
  },
  {
    id: 'laine', name: 'North Laine', x: -54, z: -214, r: 48,
    quip: 'Vintage. Meaning someone else already nicked it.',
    nest: [-51, 19.8, -217], treasure: { model: 'vinyl', name: 'Very rare vinyl', at: [-33.4, 7.3, -196] },
    build(m, ctx) {
      m.at(-54, G, -217, 0, () => {
        m.walls('facade', 0, 0, 0, 14, 13, 12, '#f2b84b', 3.4, 3.3); m.box(0, 13, 0, 14.5, .5, 12.5, '#d6405a', { top: '#8f8d86' }); m.solid(0, 0, 0, 14, 13.5, 12);
        m.quad('shop', [-7, 0, 6.06], [0, 0, 6.06], [0, 3.4, 6.06], [-7, 3.4, 6.06], '#ffffff', [.25, .5, .5, .5, .5, 1, .25, 1]); m.quad('shop', [0, 0, 6.06], [7, 0, 6.06], [7, 3.4, 6.06], [0, 3.4, 6.06], '#ffffff', [0, 0, .25, 0, .25, .5, 0, .5]);
      });
      ctx.mover({ make: g => { g.at(0, 0, 0, 0, () => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, b = (i + 1) / 24 * 6.2832, q = (r, R, c, z) => { g.quad('flat2', [Math.sin(a) * r, Math.cos(a) * r, z], [Math.sin(a) * R, Math.cos(a) * R, z], [Math.sin(b) * R, Math.cos(b) * R, z], [Math.sin(b) * r, Math.cos(b) * r, z], c); }; for (const z of [-.16, .16]) { q(1.3, 3.6, i % 6 < 1 ? '#4a4a52' : '#1f1f26', z); q(0, 1.3, i % 12 < 6 ? '#f07a97' : '#f7d25c', z); } g.quad('flat2', [Math.sin(a) * 3.6, Math.cos(a) * 3.6, -.16], [Math.sin(a) * 3.6, Math.cos(a) * 3.6, .16], [Math.sin(b) * 3.6, Math.cos(b) * 3.6, .16], [Math.sin(b) * 3.6, Math.cos(b) * 3.6, -.16], '#1f1f26'); } }); }, x: -57.6, y: G + 17.4, z: -217, tick(o, t) { o.rotation.set(0, Math.PI / 4, -t * .8); } });
      for (const z of [-184, -198, -232, -246]) for (const x of [-79, -54, -29]) ctx.bunting([x - 5, 13, z], [x + 5, 13, z + 3]);
      const stall = ['#e2574c', '#3f8fc0', '#efb23c', '#59b0a4', '#f07a97'];
      [[-30, -186], [-30, -204], [-30, -240], [-78, -190], [-78, -236], [-30, -250]].forEach(([x, z], i) => m.at(x, G, z, Math.PI / 2, () => {
        m.box(0, 0, 0, 3, .9, 1.4, '#a77b52'); for (const a of [-1.4, 1.4]) for (const b of [-.8, .8]) m.cyl(a, 0, b, .05, 2.4, WHITE, 4);
        for (let k = 0; k < 6; k++) m.quad('flat2', [-1.6 + k * .53, 2.3, 1.1], [-1.07 + k * .53, 2.3, 1.1], [-1.07 + k * .53, 2.8, -1], [-1.6 + k * .53, 2.8, -1], k % 2 ? WHITE : stall[i % 5]); m.solid(0, 0, 0, 3, 2.4, 1.6);
      }));
    }
  },
  {
    id: 'station', name: 'Brighton Station', x: -90, z: -312, r: 50,
    quip: 'Fresh tourists, delivered every fifteen minutes.',
    nest: [-90, 25.3, -298], treasure: { model: 'cap', name: 'Guard\'s cap', at: [-70, 7.4, -286] },
    build(m, ctx) {
      m.at(-90, G, -300, 0, () => {
        m.walls('facade', 0, 0, 0, 54, 10, 14, '#efdcae', 3.4, 3.3); m.box(0, 10, 0, 55, .6, 15, WHITE, { top: '#9a988f' }); m.solid(0, 0, 0, 54, 10.6, 14);
        m.box(0, 3.4, 9.6, 50, .3, 5.4, '#2f7f95', { under: true }); for (let x = -24; x <= 24; x += 6) m.cyl(x, 0, 12, .16, 3.4, '#2f7f95', 6); m.solid(0, 3.4, 9.6, 50, .3, 5.4);
        m.box(0, 10.6, 4, 9, 5, 6, '#efdcae', { solid: true }); m.gable(0, 15.6, 4, 9.6, 1.8, 6.6, '#2f7f95', WHITE); m.box(0, 17.2, 2, 2, 1.4, 2, WHITE, { solid: true }); m.solid(0, 15.6, 4, 9, 1, 6);
        m.quad('clock', [-1.7, 11.2, 7.06], [1.7, 11.2, 7.06], [1.7, 14.6, 7.06], [-1.7, 14.6, 7.06], '#ffffff');
      });
      for (const s of [-1, 0, 1]) m.at(-90 + s * 18, G, -350, 0, () => {
        const n = 8; let p = null; for (let i = 0; i <= n; i++) {
          const a = Math.PI * i / n, q = [-Math.cos(a) * 9, 6 + Math.sin(a) * 7];
          if (p) { m.quad('glass', [p[0], p[1], 43], [q[0], q[1], 43], [q[0], q[1], -43], [p[0], p[1], -43], '#b9d6da', [0, 0, 0, 1, 14, 1, 14, 0]); m.quad('flat', [p[0], p[1], 43.1], [p[0], 0, 43.1], [q[0], 0, 43.1], [q[0], q[1], 43.1], '#e4cf9e'); m.quad('flat', [q[0], 0, -43.1], [p[0], 0, -43.1], [p[0], p[1], -43.1], [q[0], q[1], -43.1], '#e4cf9e'); }
          p = q;
        }
        for (let z = -43; z <= 43; z += 8.6) { let o = null; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, q = [-Math.cos(a) * 9.1, 6 + Math.sin(a) * 7.1, z]; if (o) m.beam(o, q, .3, '#2f7f95'); o = q; } }
        m.solid(0, 0, 0, 18, 9, 86); m.solid(0, 9, 0, 12, 3.4, 86);
      });
      for (const s of [-1, 1]) m.box(-90 + s * 27.4, G, -350, 1, 6.4, 86, '#c98d62');
    }
  },
  {
    id: 'church', name: 'St Peter\'s Church', x: 29, z: -296, r: 34,
    quip: 'You are the only angel up here, and barely.',
    nest: [29, 33.4, -284], treasure: { model: 'cock', name: 'The weathercock', at: [29, 24.6, -308] },
    build(m) {
      const c = '#eee6d2'; m.at(29, G, -284, 0, () => {
        m.walls('pav', 0, 0, 0, 9, 26, 9, c, 3, 8.6); m.box(0, 26, 0, 9.6, 1, 9.6, c, { solid: true }); m.solid(0, 0, 0, 9, 26, 9);
        for (const x of [-1, 1]) for (const z of [-1, 1]) { m.box(x * 4.5, 0, z * 4.5, 1.6, 27, 1.6, shade(c, .96)); m.cyl(x * 4.5, 27, z * 4.5, .9, 4.6, c, 4, 0); }
        m.walls('pav', 0, 0, -22, 14, 11, 34, c, 3.4, 11); m.at(0, 11, -22, Math.PI / 2, () => m.gable(0, 0, 0, 35, 5.6, 15, '#7c8487', c)); m.solid(0, 0, -22, 14, 13, 34); m.solid(0, 13, -22, 5, 2.6, 34);
        for (let z = -38; z < -5; z += 6.6) for (const s of [-1, 1]) { m.box(s * 7.4, 0, z, 1, 11, 1, c); m.cyl(s * 7.4, 11, z, .5, 2.4, c, 4, 0); }
      });
    }
  },
  {
    id: 'grand', name: 'The Grand', x: -182, z: -32, r: 32,
    quip: 'Sea view, breakfast included. Yours, through the window.',
    nest: [-182, 38.4, -31], treasure: { model: 'tophat', name: 'Doorman\'s top hat', at: [-182, 25.6, -16.6] },
    build(m, ctx) {
      m.at(-182, G, -32, 0, () => {
        m.walls('facade', 0, 0, 0, 36, 25.6, 24, '#fffaf0', 3, 3.2); m.solid(0, 0, 0, 36, 26, 24);
        for (const x of [-13, 13]) m.bow('facade', x, 0, 12, 7, 25.6, 2.2, '#fffaf0', 3.2); m.solid(-13, 0, 12.8, 5, 25.6, 1.8); m.solid(13, 0, 12.8, 5, 25.6, 1.8);
        for (let f = 1; f < 8; f++) { m.box(0, f * 3.2, 13, 18, .18, 2, WHITE, { under: true }); for (let x = -8.8; x <= 8.8; x += 1.1) m.box(x, f * 3.2 + .18, 13.9, .1, .8, .1, '#5c6d70'); m.box(0, f * 3.2 + .95, 13.9, 18, .1, .14, '#5c6d70'); }
        m.solid(0, 19.2, 13, 18, .2, 2); m.box(0, 3.2, 13.6, 10, .4, 3.4, '#d6405a', { under: true });
        m.box(0, 25.6, 0, 37.4, .8, 25.4, WHITE);
        const X = 18, Z = 12, q = (a, b) => m.quad('flat', [a[0], 26.4, a[1]], [b[0], 26.4, b[1]], [b[0] * .88, 30, b[1] * .84], [a[0] * .88, 30, a[1] * .84], '#71828a');
        q([-X, Z], [X, Z]); q([X, Z], [X, -Z]); q([X, -Z], [-X, -Z]); q([-X, -Z], [-X, Z]); m.box(0, 29.9, 0, 31.8, .2, 20.3, '#8f979a'); m.solid(0, 26, 0, 32, 4.1, 20.4);
        m.box(0, 30.1, 1, 7, 2, 6, WHITE, { solid: true });
        for (const x of [-13, 13]) { m.lathe(x, 26.4, 11, [[3.4, 0], [3, 2.6], [1.2, 5], [0, 7]], 8, '#71828a', { smooth: false }); m.cyl(x, 33, 11, .07, 3.4, WHITE, 4); m.box(x + .9, 35.2, 11, 1.8, 1.1, .06, x < 0 ? '#3f8fc0' : '#d6405a'); }
        for (let x = -14; x <= 14; x += 7) m.box(x, 26.4, 10.9, 1.8, 2.4, 2, WHITE);
      });
      // Red-brick neighbour
      m.at(-222, G, -32, 0, () => {
        m.walls('facade', 0, 0, 0, 34, 22.4, 24, '#d98866', 3, 3.2); m.box(0, 22.4, 0, 35, .7, 25, '#f1d9b8', { top: '#8f7a70' }); m.solid(0, 0, 0, 34, 23, 24);
        for (const x of [-14, 14]) { m.walls('facade', x, 0, 11, 6, 24, 6, '#d98866', 3, 3.2); m.lathe(x, 24, 11, [[4.2, 0], [1.4, 5], [0, 9]], 8, '#6b8c86', { smooth: false }); m.solid(x, 0, 11, 6, 26, 6); }
      });
    }
  },
  {
    id: 'upside', name: 'Upside Down House', x: -229, z: 10.6, r: 18, view: [15, 9, 25],
    quip: 'Windows are open. Mind the furniture.',
    nest: [-229, 15.55, 10.6], treasure: { model: 'loo', name: 'A loo seat (left it up)', at: [-225.2, 12.75, 14.05] },
    build: house
  },
  {
    id: 'sealife', name: 'Sea Life', x: 36, z: 8, r: 24,
    quip: 'So many fish. So much glass.',
    nest: [36, 14.5, 8], treasure: { model: 'shark', name: 'Escaped rubber shark', at: [46, .9, 62] },
    build(m, ctx) {
      m.at(36, 1.7, 8, 0, () => {
        m.walls('arch', 0, 0, 0, 40, 4.3, 12, '#e6d3ae', 8, 4.3); m.box(0, 4.3, 0, 40.6, .4, 12.6, WHITE, { top: '#c9b48f' }); m.solid(0, 0, 0, 40, 4.7, 12);
        m.box(0, 4.7, 0, 5, 4.4, 5, STONE, { solid: true }); m.box(0, 9.1, 0, 5.8, .4, 5.8, WHITE); m.quad('clock', [-1.3, 5.8, 2.56], [1.3, 5.8, 2.56], [1.3, 8.4, 2.56], [-1.3, 8.4, 2.56], '#fff');
        m.lathe(0, 9.5, 0, [[2.8, 0], [2.6, 1], [1.6, 2.2], [1.2, 2.6], [0, 2.6]], 8, '#4f9aa8', { smooth: false }); m.solidCyl(0, 9.5, 0, 1.7, 2.6);
        for (const x of [-19.4, -10, 10, 19.4]) m.lathe(x, 4.7, 5.4, [[.35, 0], [.35, 1], [.7, 1.3], [.5, 1.9], [0, 2.2]], 8, STONE);
      });
      ctx.rail([16.5, 6.4, 14], [55.5, 6.4, 14], TURQ);
    }
  },
  {
    id: 'volks', name: 'Volk\'s Electric Railway', x: 200, z: 17, r: 60, follow: 'volk',
    quip: 'Running since 1883, at about the same speed.',
    nest: [-3.6, 3.1, 0], nestOn: 'volk', treasure: { model: 'bell', name: 'Brass train bell', at: [452, 5.2, 11] },
    build(m, ctx) {
      for (let x = 60; x < 440; x += 20) m.at(x + 10, 1.35, 18, 0, () => { m.box(0, 0, 0, 20, .35, 2.6, '#9c8f7c', { mat: 'grain' }); m.box(0, .35, -.5, 20, .12, .1, '#5a5f63'); m.box(0, .35, .5, 20, .12, .1, '#5a5f63'); for (let k = -9; k < 10; k += 2) m.box(k, .3, 0, .4, .08, 1.7, '#6b5140'); });
      ctx.rail([60, 1.5, 20], [440, 1.5, 20], WHITE); ctx.rail([66, 1.7, 15.6], [434, 1.7, 15.6], WHITE);
      for (const x of [54, 250, 452]) m.at(x, 1.7, 11, 0, () => { m.box(0, 0, 0, 9, 2.6, 3.2, CREAM, { solid: true }); m.gable(0, 2.6, 0, 10, 1.3, 4.6, '#7c3040', CREAM); m.box(0, 0, 1.65, 1.2, 2, .1, '#7c3040'); m.box(-2.6, .9, 1.65, 1.4, 1, .1, '#9cc4cc'); m.box(2.6, .9, 1.65, 1.4, 1, .1, '#9cc4cc'); });
      ctx.mover({
        id: 'volk', make: g => {
          for (const s of [-1, 1]) g.at(s * 3.7, 0, 0, 0, () => { g.box(0, .3, 0, 6.8, 1, 2, '#7c3040'); g.box(0, 1, 0, 6.84, .12, 2.04, '#e8b84a'); g.box(0, 2.7, 0, 7.2, .2, 2.4, CREAM, { under: true }); for (let x = -3; x <= 3; x += 1.5) for (const z of [-.95, .95]) g.cyl(x, 1.3, z, .05, 1.4, '#e8b84a', 4); for (let x = -2.4; x < 3; x += 1.5) g.box(x, 1.3, 0, .15, .6, 1.8, '#a77b52'); g.box(0, 0, 0, 5, .3, 1.4, '#38444a'); });
        }, x: 80, y: 1.8, z: 18, solid: { w: 14.4, h: 2.9, d: 2.2 },
        tick(o, t) { const T = 110, k = (t % T) / T, u = k < .5 ? k * 2 : 2 - k * 2; o.position.x = 74 + 356 * Math.min(1, Math.max(0, (u - .06) / .88)); }
      });
    }
  },
  {
    id: 'marina', name: 'Brighton Marina', x: 575, z: 80, r: 90,
    quip: 'Yachts. Lots of people who can afford to lose a sandwich.',
    nest: [602, 18.2, 150], treasure: { model: 'captain', name: 'Captain\'s hat', at: [566, 3.4, 70] },
    build(m, ctx) {
      const wall = '#cfc8b8'; m.box(577, -4, 8, 146, 6, 16, '#d8cdb8', { solid: true, mat: 'grain' });
      m.box(510, -4, 82, 7, 6.6, 144, wall, { solid: true }); m.box(556, -4, 152, 99, 6.6, 7, wall, { solid: true }); m.box(650, -4, 62, 7, 6.6, 108, wall, { solid: true });
      const r = rng(4), hull = ['#fbf8ef', '#fbf8ef', '#27465c', '#d6405a', '#3aa79b'];
      for (const z of [38, 70, 102]) {
        m.box(580, .2, z, 110, .4, 2.4, '#b99b74', { solid: true });
        for (let x = 532; x < 634; x += 8.4) for (const s of [-1, 1]) if (r() > .16) m.at(x + r(), 0, z + s * 6, s > 0 ? 0 : Math.PI, () => {
          const c = hull[Math.floor(r() * 5)], L = 3.6 + r() * .8, w = 1.35;
          for (const k of [-1, 1]) { const f = (a, b) => k > 0 ? a : b, A = [k * w, .1, -L], B = [k * w, .1, L * .3], C = [0, .3, L * 1.15], At = [k * w * 1.15, 1.3, -L], Bt = [k * w * 1.15, 1.35, L * .3], Ct = [0, 1.7, L * 1.25]; m.quad('flat2', A, B, Bt, At, c); m.quad('flat2', B, C, Ct, Bt, c); }
          m.quad('flat2', [-w * 1.15, 1.3, -L], [w * 1.15, 1.3, -L], [w * 1.15, 1.35, L * .3], [-w * 1.15, 1.35, L * .3], '#d9b98a'); m.quad('flat2', [-w * 1.15, 1.35, L * .3], [w * 1.15, 1.35, L * .3], [0, 1.7, L * 1.25], [0, 1.7, L * 1.25], '#d9b98a'); m.quad('flat2', [-w, .1, -L], [w, .1, -L], [w * 1.15, 1.3, -L], [-w * 1.15, 1.3, -L], c);
          m.box(0, 1.3, -.4, 1.6, .7, 2.8, WHITE); if (r() > .25) { m.cyl(0, 1.3, .9, .07, 9 + r() * 3, WHITE, 4); m.beam([0, 2.6, .9], [0, 2.5, -2.8], .12, WHITE); m.box(0, 2.6, -1, .28, .3, 3.4, ['#3f8fc0', '#27465c', '#d6405a'][Math.floor(r() * 3)]); }
          m.solid(0, 0, 0, 2.6, 1.5, 7);
        });
      }
      for (let i = 0; i < 6; i++) m.at(532 + i * 20, 2, 6.4, 0, () => { m.walls('facade', 0, 0, 0, 16, 12 + (i % 3) * 3, 9, ['#f7f1e2', '#e9d3b4', '#f7f1e2', '#dfe8e4'][i % 4], 3, 3); m.box(0, 12 + (i % 3) * 3, 0, 16.6, .4, 9.6, WHITE, { top: '#97a0a0' }); m.solid(0, 0, 0, 16, 12.4 + (i % 3) * 3, 9); });
      m.at(602, 2.6, 150, 0, () => { m.lathe(0, 0, 0, [[2, 0], [1.8, 3], [1.65, 6], [1.5, 9], [1.4, 11]], 12, (s, i) => i % 2 ? '#2f8f6b' : WHITE); m.cyl(0, 11, 0, 2.1, .3, WHITE, 12); m.lathe(0, 11.3, 0, [[1.1, 0], [1.1, 2]], 10, '#f7e6a0'); m.lathe(0, 13.3, 0, [[1.7, 0], [1, .9], [1, 1.5], [0, 1.5]], 12, '#2f8f6b', { smooth: false }); m.solidCyl(0, 0, 0, 1.7, 11.3); m.solidCyl(0, 11.3, 0, 1.4, 3.5); });
    }
  },
  {
    id: 'peace', name: 'Peace Statue', x: -421, z: -2.4, r: 16,
    quip: 'The border. Everything west of here is Hove, actually.',
    nest: [-421, 15.5, -2.4], treasure: { model: 'olive', name: 'The olive branch', at: [-409, 7.3, -2.4] },
    build(m) {
      const v = '#5f9c8a', d = '#4b8272';
      m.at(-421, G, -2.4, 0, () => {
        m.box(0, 0, 0, 3.6, .4, 3.6, '#e9dfca'); m.box(0, .4, 0, 3, .4, 3, '#e9dfca'); m.box(0, .8, 0, 2.1, 3.6, 2.1, '#f3ead6'); m.box(0, 4.4, 0, 2.6, .4, 2.6, '#e9dfca');
        for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * Math.PI / 2, () => m.box(0, 1.6, 1.06, 1.1, 1.6, .08, d));
        m.ball(0, 5.1, 0, .62, d, 10); // she stands on a globe
        m.lathe(0, 5.5, 0, [[.75, 0], [.6, .5], [.42, 1.3], [.34, 1.8], [.44, 2.3], [.3, 2.65], [.13, 2.75], [.13, 2.9]], 10, v); m.ball(0, 8.6, 0, .27, v, 9); m.ball(0, 8.68, .08, .2, d, 7);
        m.beam([.36, 7.95, 0], [1.05, 8.5, -.5], .17, v); m.ball(1.12, 8.7, -.55, .23, '#e8b84a', 8); m.beam([-.36, 7.95, 0], [-1.1, 7.7, -.6], .17, v); m.beam([-1.1, 7.7, -.6], [-1.35, 8.3, -.8], .08, d);
        for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i * .24, x = s * (1.1 + i * .32), y = 9.7 - i * .62; m.quad('flat2', [s * .12, 7.9 - i * .12, .25], [s * .12, 7.6 - i * .14, .25], [x, y - .55, .75], [x * .9, y, .7], i % 2 ? d : v); }
        m.solid(0, 0, 0, 3, 4.8, 3); m.solidCyl(0, 4.8, 0, .6, 3.6); m.cyl(0, 8.86, 0, .9, .12, d, 10); m.solidCyl(0, 8.4, 0, .9, .6);
      });
    }
  },
  {
    id: 'crescent', name: 'Adelaide Crescent', x: -571, z: -44, r: 30,
    quip: 'Houses like wedding cakes. You provide the icing.',
    nest: [-571, 23.1, -46], treasure: { model: 'monocle', name: 'The Colonel\'s monocle', at: [-571, 7.3, -62] },
    build(m, ctx) {
      for (const s of [-1, 1]) { let p = null; for (let i = 0; i <= 6; i++) { const t = i / 6, q = [-571 + s * (28 - 15 * t * t * (3 - 2 * t)), -23 - t * 47]; if (p) { const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); ctx.house((p[0] + q[0]) / 2 + s * 4.4, (p[1] + q[1]) / 2, L + .7, 8.8, Math.atan2(-s * Math.abs(dz), -s * dx * Math.sign(-dz) * -1), 'front'); } p = q; } }
      m.at(-571, G, -46, 0, () => { m.tree(0, 0, 0, 2.2, '#6f9b45'); m.solidCyl(0, 0, 0, .75, 7); m.solidBall(0, 11, 0, 4.2); m.cyl(0, 16.3, 0, 1.3, .5, '#7a5638', 8); m.solidCyl(0, 14.6, 0, 1.3, 2.2); });
      m.lathe(-571, G, -28, [[2.6, 0], [2.6, .5], [2.2, .5], [0, .9]], 14, '#c9b48f'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .3 + (i % 5) * .4; m.ball(-571 + Math.sin(a) * r, G + 1 - r * .1, -28 + Math.cos(a) * r, .2, ['#e2574c', '#f7d25c', '#f07a97', '#fffaf0'][i % 4], 5); }
    }
  },
  {
    id: 'alfred', name: 'King Alfred', x: -778, z: 18, r: 34,
    quip: 'A new one\'s coming. The verrucas are staying.',
    nest: [-757, 18.4, 14], treasure: { model: 'goggles', name: 'Lucky goggles', at: [-786, 13.8, 17] },
    build(m, ctx) {
      const B = '#b9694c', C = '#f3e8d0'; m.at(-778, 1.7, 17, 0, () => {
        m.box(-6, 0, 0, 40, 7.4, 20, B, { solid: true }); m.box(-6, 7.4, 0, 40.6, .4, 20.6, C, { top: '#8e8a82' });
        const N = 10; let p = null; for (let i = 0; i <= N; i++) { const t = Math.PI * i / N, q = [-Math.cos(t) * 9.6, 7.8 + Math.sin(t) * 4.2]; if (p) { m.quad('flat', [-25, q[1], q[0]], [-25, p[1], p[0]], [13, p[1], p[0]], [13, q[1], q[0]], i % 2 ? '#9fb3ae' : '#a9bdb8'); for (const x of [-25, 13]) m.quad('flat2', [x, 7.8, p[0]], [x, p[1], p[0]], [x, q[1], q[0]], [x, 7.8, q[0]], C); } p = q; }
        m.solid(-6, 7.4, 0, 38, 3.4, 15); m.solid(-6, 10.8, 0, 38, 1, 8); // curved roof
        for (const s of [-1, 1]) for (let x = -23; x <= 11; x += 4.8) m.at(x, 4.3, s * 10.03, s > 0 ? 0 : Math.PI, () => { for (const [a, b, z, c] of [[1.75, 1.15, .02, C], [1.45, .88, .05, '#6d9fb0']]) for (let i = 0; i < 14; i++) { const t = i * .4488, u = t + .4488; m.quad('flat2', [0, 0, z], [Math.sin(u) * a, Math.cos(u) * b, z], [Math.sin(t) * a, Math.cos(t) * b, z], [Math.sin(t) * a, Math.cos(t) * b, z], c); } });
        m.box(21, 0, -3, 9, 15.6, 9, B, { solid: true }); m.box(21, 15.6, -3, 9.8, .5, 9.8, C, { top: '#8e8a82', solid: true }); for (const z of [-7.56, 1.56]) for (const x of [19, 21, 23]) m.box(x, 4, z, .7, 10, .12, '#6d9fb0'); m.box(21, 0, 3.5, 12, 3.4, 13, C, { solid: true, top: '#8e8a82' });
      });
      ctx.sign('KING ALFRED', -757, 11.4, 18.7, 8.4, 1.3, '#fff6df', '#27465c'); ctx.sign('KING ALFRED', -757, 11.4, 9.3, 8.4, 1.3, '#fff6df', '#27465c');
      for (let i = 0; i < 9; i++) m.at(-744 + i * 2.7, 1.7, 6.4, 0, () => { m.box(0, 0, 0, 1.7, .9, 3.6, ['#d6405a', '#3f8fc0', '#f7f1e2', '#38444a', '#59b0a4'][i % 5], { ao: .7 }); m.box(0, .9, -.2, 1.5, .6, 1.9, '#8fb9c6'); m.solid(0, 0, 0, 1.7, 1.5, 3.6); });
    }
  },
  {
    id: 'park', name: 'Hove Beach Park', x: -890, z: 22, r: 56,
    quip: 'Padel: tennis for people with a second fridge.',
    nest: [-890, 14.3, 22], treasure: { model: 'racket', name: 'Someone\'s posh padel bat', at: [-846, 2.9, 14] },
    build(m) {
      const Y = 1.7, line = (x, z, w, d) => m.flat(x - w / 2, z - d / 2, x + w / 2, z + d / 2, Y + .1, '#ffffff', 'flat');
      m.flat(-965, 8, -822, 38, Y + .04, '#9cc46a', 'grain', 7);
      [[-868, 22, '#3f7fb5'], [-912, 22, '#3f7fb5'], [-930, 22, '#c8674a']].forEach(([x, z, c]) => { // tennis
        m.flat(x - 7, z - 13, x + 7, z + 13, Y + .07, '#5fa37c', 'grain', 6); m.flat(x - 4.4, z - 10, x + 4.4, z + 10, Y + .085, c, 'grain', 6);
        for (const k of [-4.4, 4.4]) line(x + k, z, .14, 20); for (const k of [-10, -5, 5, 10]) line(x, z + k, 8.8, .14); line(x, z, .14, 10); m.box(x, Y, z, 10, .95, .06, '#eef2ee'); m.box(x, Y + .9, z, 10, .08, .1, '#ffffff'); for (const k of [-5, 5]) m.cyl(x + k, Y, z, .06, 1.1, '#38444a', 5);
      });
      for (const [x, z] of [[-846, 14], [-846, 31]]) { // padel boxes, open at the top
        m.flat(x - 9, z - 5, x + 9, z + 5, Y + .08, '#2f6fa3', 'grain', 6); line(x, z, .14, 10); for (const k of [-6, 6]) line(x + k, z, .14, 10); m.box(x, Y, z, .06, .9, 10, '#eef2ee');
        for (const s of [-1, 1]) { m.box(x + s * 9, Y, z, .1, 3, 10, '#cfe6ea', { mat: 'glass' }); m.solid(x + s * 9, Y, z, .2, 3, 10); m.box(x + s * 7, Y, z - 5, 4, 3, .1, '#cfe6ea', { mat: 'glass' }); m.box(x + s * 7, Y, z + 5, 4, 3, .1, '#cfe6ea', { mat: 'glass' }); m.solid(x + s * 7, Y, z - 5, 4, 3, .2); m.solid(x + s * 7, Y, z + 5, 4, 3, .2); for (const k of [-5, 5]) m.cyl(x + s * 9, Y, z + k, .09, 3.6, '#38444a', 5); }
      }
      // Skate and bike bumps, then planting
      for (let i = 0; i < 6; i++) m.lathe(-950 + (i % 3) * 5, Y, 15 + Math.floor(i / 3) * 12, [[2.5, 0], [2, .5], [1, .9], [0, 1]], 12, i % 2 ? '#8f9599' : '#a7adb0');
      const r = rng(61); for (let i = 0; i < 70; i++) { const x = -962 + r() * 138, z = r() > .5 ? 9 + r() * 1.6 : 36 + r() * 1.6; m.cyl(x, Y, z, .5 + r() * .4, .8 + r() * .8, ['#b9a35a', '#7fae4c', '#a78bc9', '#d9c27a', '#f07a97'][Math.floor(r() * 5)], 5, .08); }
      for (const x of [-922, -890, -858]) for (const z of x === -890 ? [22] : [7.6, 37.4]) m.at(x, Y, z, 0, () => { m.cyl(0, 0, 0, .17, 11.6, '#5c6d70', 6, .1); m.box(0, 11.5, 0, 2.4, .3, .7, '#38444a'); m.box(0, 11.35, 0, 2.2, .16, .6, '#fff3c4', { mat: 'glow' }); m.solidCyl(0, 0, 0, .25, 11.4); if (x === -890) { m.cyl(0, 11.8, 0, 1.2, .3, '#5c6d70', 10); m.solidCyl(0, 11.4, 0, 1.2, .7); } });
    }
  },
  {
    id: 'lagoon', name: 'Hove Lagoon', x: -1032, z: 21, r: 50,
    quip: 'Where you learn to windsurf by falling in politely.',
    nest: [0, 2.7, -.2], nestOn: 'pedalo', treasure: { model: 'duck', name: 'The big rubber duck', at: [-1066, 2.6, 26] },
    build(m, ctx) {
      const pool = (x, z, a, b) => { const N = 22, P = (t, k) => { const c = Math.cos(t), s = Math.sin(t); return [x + Math.sign(c) * Math.abs(c) ** .55 * a * k, z + Math.sign(s) * Math.abs(s) ** .55 * b * k]; };
        for (let i = 0; i < N; i++) { const t = i / N * 6.2832, u = (i + 1) / N * 6.2832, A = P(t, 1), B = P(u, 1), C = P(t, 1.05), D = P(u, 1.05); m.quad('flat', [x, 1.8, z], [B[0], 1.8, B[1]], [A[0], 1.8, A[1]], [A[0], 1.8, A[1]], '#5fb9c2'); m.quad('flat', [A[0], 2, A[1]], [B[0], 2, B[1]], [D[0], 2, D[1]], [C[0], 2, C[1]], '#e6d9bd'); m.quad('flat2', [A[0], 1.8, A[1]], [B[0], 1.8, B[1]], [B[0], 2, B[1]], [A[0], 2, A[1]], '#cdbf9f'); } };
      m.flat(-1090, 7, -974, 40, 1.74, '#9cc46a', 'grain', 7); pool(-1042, 23, 36, 12); pool(-988, 24, 11, 9);
      m.at(-1010, 1.7, 8.6, 0, () => { m.box(0, 0, 0, 15, 3, 4, '#f7f1e2', { solid: true }); m.box(0, 3, 0, 16, .3, 5.4, '#3f8fc0', { solid: true }); m.box(-3, .8, 2.04, 5, 1.4, .08, '#6d9fb0'); m.box(4, 0, 2.04, 1.3, 2.2, .08, '#efb23c'); for (let i = 0; i < 6; i++) m.box(8.6 + i * .5, 0, .6, .12, 3, .7, ['#e2574c', '#efb23c', '#59b0a4', '#f07a97', '#3f8fc0', '#8fc36b'][i]); });
      m.at(-988, 1.75, 24, 0, () => { m.ball(0, .2, 0, 1.6, '#7fae4c', 9, .3); m.tree(0, .3, 0, .6, '#6f9b45'); });
      for (let i = 0; i < 3; i++) ctx.mover({
        make: g => { g.box(0, 0, 0, .8, .14, 3.2, ['#f7f1e2', '#efb23c', '#f07a97'][i]); g.cyl(0, .1, .2, .04, 4, '#38444a', 4); g.quad('flat2', [0, .8, .2], [0, 1, -1.9], [0, 2.6, -1.3], [0, 4.1, .2], ['#e2574c', '#3f8fc0', '#59b0a4'][i]); },
        tick(o, t) { const a = t * (.16 + i * .03) + i * 2.1; o.position.set(-1042 + Math.cos(a) * (28 - i * 5), 1.84, 23 + Math.sin(a) * (8 - i * 1.6)); o.rotation.set(0, Math.atan2(-Math.sin(a) * 28, Math.cos(a) * 8), Math.sin(t + i) * .12); }
      });
      ctx.mover({ // a swan pedalo with a nest on the back
        id: 'pedalo', make: g => { g.box(0, 0, 0, 1.9, .7, 3.4, WHITE, { ao: .85 }); g.box(0, .7, -.2, 1.5, .5, 1.7, '#f07a97'); g.box(0, 2.1, -.2, 2.1, .14, 2.3, '#e2574c', { under: true }); for (const x of [-.85, .85]) for (const z of [-1.2, .8]) g.cyl(x, .7, z, .05, 1.4, WHITE, 4); g.beam([0, .5, 1.5], [0, 1.6, 2.1], .4, WHITE); g.beam([0, 1.5, 2.1], [0, 2.5, 1.8], .32, WHITE); g.ball(0, 2.6, 1.9, .3, WHITE, 8); g.beam([0, 2.6, 2.1], [0, 2.5, 2.55], .16, '#efb23c'); for (const s of [-1, 1]) g.ball(s * .2, 2.68, 2.08, .05, '#16181c', 5); },
        x: -1042, y: 1.8, z: 23, solid: { w: 2.1, h: 2.24, d: 3.2 }, tick(o, t) { const a = -t * .11; o.position.set(-1042 + Math.cos(a) * 21, 1.8 + Math.sin(t * 1.3) * .03, 23 + Math.sin(a) * 6); o.rotation.y = Math.atan2(Math.sin(a) * 21, -Math.cos(a) * 6); }
      });
    }
  }
];

/* ---------- Streets ---------- */
const roads = [ // x0, z0, x1, z1, main road?
  [WEST, -13, 560, -5, 1], [WEST, -82, -116, -74, 1], [-627, -330, -613, -13, 1], [-116, -278, -104, -13, 1], [-104, -82, -4, -74], [-104, -170, 6, -162], [-116, -278, 66, -268],
  [-4, -330, 6, -13, 1], [52, -330, 62, -13, 1], [62, -77, 560, -67], [6, -170, 52, -160], [6, -82, 52, -74]
];
const WX = [[-600, -541], [-535, -481], [-475, -426], [-420, -371], [-365, -316], [-310, -243], [-237, -180], [-174, -121]];
const EX = [[66, 120], [126, 180], [186, 240], [246, 300], [306, 360], [366, 420], [426, 480], [486, 548]];
const blocks = [];
for (const [a, b] of WX) { blocks.push([a, -141, b, -87, 'hove'], [a, -201, b, -147, 'hove'], [a, -261, b, -207, 'hove'], [a, -320, b, -267, 'hove']); }
[1, 3, 4].forEach(i => blocks.push([WX[i][0], -70, WX[i][1], -19, 'front']));
blocks.push([-158, -70, -121, -19, 'modern']);
// Hove: big blocks of flats along the front, terraces behind
const HX = [[-692, -640], [-752, -698], [-812, -758], [-872, -818], [-932, -878], [-992, -938], [-1052, -998], [-1112, -1058]];
for (const [a, b] of HX) blocks.push([a, -68, b, -20, 'flats'], [a, -141, b, -87, 'hove'], [a, -201, b, -147, 'hove']);
for (const [a, b] of EX) blocks.push([a, -63, b, -19, 'front'], [a, -134, b, -81, 'kemp'], [a, -198, b, -140, 'kemp'], [a, -262, b, -204, 'kemp'], [a, -320, b, -268, 'kemp']);
blocks.push([-101, -160, -86, -86, 'laine'], [-50, -330, -7, -281, 'laine']);
for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) if (!(c === 4 && r === 2)) blocks.push([-101 + c * 19.6, -70.5 + r * 17.6, -85.4 + c * 19.6, -57 + r * 17.6, 'lanes']);
for (let c = 0; c < 4; c++) for (const [a, b] of [[-260, -224], [-211, -174]]) blocks.push([-101 + c * 24.6, a, -84.5 + c * 24.6, b, 'laine']);

const squares = [ // lawns with terraces round them
  [-300, -66, -256, -19], [-466, -70, -435, -19], [-593, -70, -549, -19]
];

/* ---------- Where people walk: x0, z0, x1, z1, how busy, fixed height ---------- */
const paths = [
  [-1100, -2.4, -425, -2.4, 1.6], [-417, -2.4, 500, -2.4, 4], [-420, 7, -362, 7, 5], [-344, 7, -282, 7, 5], [-221, 7, -30, 7, 6], [-364, 24, -221, 24, 1.4], [60, 8, 430, 8, 3], [-706, 11, -440, 11, 1.8], [-742, 40.5, -708, 13, 1], [-1100, 41, -742, 41, 1.6], [-748, 32, -800, 32, 1], [-880, 8.6, -825, 8.6, 1.4], [-900, 10, -900, 36, 1.4], [-880, 10, -880, 36, 1.4], [-1080, 37.6, -980, 37.6, 2], [-1004, 12.4, -1004, 36, 1.5], [-706, 21, -600, 21, 2], [-420, 22, -24, 23, 4], [24, 26, 420, 26, 3], [-560, 22, -440, 22, 2], ...[...Array(18).keys()].map(i => { const x = -1068 + i * 84, z = 33 + Math.max(shore(x), shore(x + 76)); return [x, z, x + 76, z, 1.6]; }).filter(p => Math.abs((p[0] + p[2]) / 2 + 730) > 50), // the last lot walk along the water's edge, between the groynes
  ...pierPaths, ...housePaths, ...dykePaths,
  [-1100, -16.4, -122, -16.4, 1.2], [66, -16.4, 540, -16.4, 1], [-1100, -84.6, -122, -84.6, 1.4], [-1100, -72, -122, -72, 1], [-631, -200, -631, -22, 1], [-609, -200, -609, -22, 1], [-584, -26, -558, -26, 1],
  [-118.4, -270, -118.4, -90, 1.5], [-102.4, -270, -102.4, -90, 1.5], [-102, -83.6, -8, -83.6, 1.5],
  [-83.4, -70, -83.4, -20, 2.4], [-63.8, -70, -63.8, -20, 2.4], [-44.2, -70, -44.2, -20, 2.4], [-24.6, -70, -24.6, -20, 2.4], [-100, -55, -8, -55, 2.4], [-100, -37.4, -8, -37.4, 2.4],
  [-80, -260, -80, -174, 3], [-55.6, -210, -55.6, -174, 1], [-31.4, -260, -31.4, -174, 3], [-101, -217.5, -66, -217.5, 1.5], [-44, -217.5, -8, -217.5, 1.5],
  [-10.5, -156, -10.5, -86, 3], [-46, -156, -46, -90, 3], [-62, -118, -46, -118, 1.5],
  [-114, -285, -64, -285, 4], [29, -240, 29, -64, 2], [12, -250, 12, -22, 1.2], [46, -250, 46, -22, 1.2],
  [66, -65, 540, -65, 1.4], [66, -79, 540, -79, 1.1], [-296, -45, -260, -45, 1.4], [-460, -44, -440, -44, 1],
  [518, 13.4, 640, 13.4, 2.6, 2], [540, 38, 630, 38, 1, .6], [540, 70, 630, 70, 1, .6]
];

const traffic = [ // x0, z0, x1, z1, cars, buses
  { from: [WEST, -11.2], to: [540, -11.2], cars: 8, buses: 2 }, { from: [540, -6.9], to: [WEST, -6.9], cars: 8, buses: 2 },
  { from: [WEST, -80], to: [-124, -80], cars: 4, buses: 1 }, { from: [-124, -76], to: [WEST, -76], cars: 4, buses: 1 },
  { from: [3.4, -325], to: [3.4, -18], cars: 2, buses: 1 }, { from: [54.6, -18], to: [54.6, -325], cars: 2, buses: 0 }
];

function scenery(m, ctx) {
  const r = rng(77);
  // Ground
  m.flat(-1210, -430, 720, 0, G, '#cfc6b6');
  const grass = '#a3bd72'; m.flat(-1210, -430, -125, -326, G + .03, grass, 'grain', 9); m.flat(-1210, -326, -628, -207, G + .03, grass, 'grain', 9); m.flat(-50, -430, 720, -334, G + .03, grass, 'grain', 9); m.flat(-125, -430, -50, -396, G + .03, grass, 'grain', 9); m.flat(562, -334, 720, -.4, G + .03, grass, 'grain', 9); m.flat(-1210, -207, WEST, -.4, G + .03, grass, 'grain', 9);
  for (let i = 0; i < 90; i++) { const x = -680 + r() * 1380, z = -345 - r() * 75; if (x > -128 && x < -48) continue; m.at(x, G, z, 0, () => m.tree(0, 0, 0, 1 + r() * .8, ['#6f9b45', '#7fae4c', '#5f8f3e'][i % 3])); }
  for (let i = 0; i < 80; i++) { const x = -1190 + r() * 545, z = -216 - r() * 180; m.at(x, G, z, 0, () => m.tree(0, 0, 0, 1.1 + r() * 1, ['#6f9b45', '#7fae4c', '#5f8f3e'][i % 3])); }
  for (let z = -196; z < -24; z += 15) if (Math.abs(z + 78) > 9) for (const x of [-633.6, -606.4]) m.at(x, G, z, 0, () => { m.tree(0, 0, 0, 1.15, '#6f9b45'); m.solidCyl(0, 0, 0, .4, 3.4); m.solidBall(0, 5.8, 0, 2.3); });
  for (const [a, b, c, d, main] of roads) { m.flat(a, b, c, d, G + .05, '#8b9094', 'grain', 6); if (main) { const len = Math.max(c - a, d - b), h = c - a > d - b; for (let i = 6; i < len; i += 12) m.at(h ? a + i : (a + c) / 2, G + .09, h ? (b + d) / 2 : b + i, 0, () => m.quad('flat', ...(h ? [[-1.5, 0, .08], [1.5, 0, .08], [1.5, 0, -.08], [-1.5, 0, -.08]] : [[-.08, 0, 1.5], [.08, 0, 1.5], [.08, 0, -1.5], [-.08, 0, -1.5]]), '#f4efe0')); } }
  const lawn = '#8fbb5c';
  m.flat(8, -262, 50, -172, G + .06, lawn, 'grain', 7); m.flat(8, -158, 50, -84, G + .06, lawn, 'grain', 7); m.flat(8, -72, 50, -20, G + .06, lawn, 'grain', 7);
  m.flat(-82, -158, -44, -86, G + .06, lawn, 'grain', 7); m.flat(-14, -156, -7, -86, G + .06, lawn, 'grain', 7);
  for (const s of squares) m.flat(...s, G + .06, lawn, 'grain', 7);
  // Hove Lawns: a grass bank down from the road, then flat lawn and the promenade
  m.flat(-1210, 0, SEA_END, 14, 1.7, '#d8c8ab'); m.flat(-742, 14, -742 + .01, 14.01, 1.7, '#d8c8ab'); m.flat(-1210, 14, -744, 44, 1.7, '#d8c8ab');
  for (let x = -744; x < -715; x += 4.9) m.at(x, 1.7, 14, 0, () => m.quad('ground', [0, 0, shore(x)], [4.9, 0, shore(x + 4.9)], [4.9, 0, 0], [0, 0, 0], '#d8c8ab', [x / 4, 0, x / 4 + 1.2, 0, x / 4 + 1.2, 2, x / 4, 2]));
  for (let x = -1210; x < BANK; x += 19) { const X = Math.min(BANK, x + 19); m.at(x, 0, 0, 0, () => { m.quad('grain', [0, 1.72, 7], [X - x, 1.72, 7], [X - x, G, 0], [0, G, 0], '#97bf62', [x / 7, 0, X / 7, 0, X / 7, 1.2, x / 7, 1.2]); }); }
  m.quad('flat', [BANK, 1.6, 7], [BANK, 1.6, 0], [BANK, G, 0], [BANK, 1.7, 7], CREAM);
  m.flat(-722, 7, BANK, 13, 1.76, lawn, 'grain', 7);
  // Beyond the lagoon: rough grass, then the coast carries on towards Shoreham
  m.flat(-1210, 7, -1090, 40, 1.75, grass, 'grain', 9); for (let i = 0; i < 16; i++) { const x = -1200 + r() * 100, z = 10 + r() * 26; m.at(x, 1.7, z, 0, () => m.tree(0, 0, 0, .5 + r() * .5, ['#6f9b45', '#7fae4c', '#5f8f3e'][i % 3])); }
  for (let x = -1910; x < -1210; x += 100) m.at(x, 0, 0, 0, () => { m.quad('grain', [0, 1.7, 7], [100, 1.7, 7], [100, G, 0], [0, G, 0], '#97bf62', [0, 0, 14, 0, 14, 1, 0, 1]); m.quad('grain', [0, -4.2, 128], [100, -4.2, 128], [100, 1.7, 7], [0, 1.7, 7], '#dcb98c', [0, 0, 14, 0, 14, 16, 0, 16]); });
  // Pebbles, sloping into the water
  for (let x = -1210; x < SEA_END; x += x >= -750 && x < -710 ? 5 : 35) { const X = Math.min(x + (x >= -750 && x < -710 ? 5 : 35), SEA_END), a = shore(x), b = shore(X); m.at(x, 0, 30, 0, () => { const w = X - x; m.quad('grain', [0, -4.2, 68 + a], [w, -4.2, 68 + b], [w, 1.7, -16 + b], [0, 1.7, -16 + a], '#dcb98c', [x / 7, 0, X / 7, 0, X / 7, 12, x / 7, 12]); }); }
  // Sea wall: arches in town, white cliffs in the east
  for (let x = -432; x < 720; x += 16) m.at(x + 8, 0, 0, 0, () => {
    const cliff = x >= 428, plain = false;
    m.quad(cliff || plain ? 'grain' : 'arch', [-8, cliff ? -2 : 1.4, .02], [8, cliff ? -2 : 1.4, .02], [8, G, .02], [-8, G, .02], cliff ? '#f7f5ec' : plain ? '#d9cdb6' : ['#ffffff', '#f6e3cd', '#e9f0ea'][Math.abs(x / 16) % 3], cliff ? [0, 0, 3, 0, 3, 1, 0, 1] : [0, 0, 1, 0, 1, 1, 0, 1]);
    m.box(0, G - .25, .1, 16, .35, .6, cliff ? '#efece0' : WHITE);
  });
  ctx.rail([-419, G, -.4], [-9.6, G, -.4], TURQ, true); ctx.rail([9.6, G, -.4], [505, G, -.4], TURQ, true);
  ctx.rail([-1110, G, -.4], [-423, G, -.4], HOVE, true); // the railings really do change colour at the border
  // Green iron terrace below Marine Parade
  for (let x = 66; x < 426; x += 6) m.at(x, 1.7, 3.4, 0, () => { m.cyl(0, 0, 0, .16, 3.5, IRON, 6); m.quad('flat2', [0, 2.2, 0], [1, 3.3, 0], [3, 3.9, 0], [0, 3.9, 0], TURQ); m.quad('flat2', [6, 2.2, 0], [6, 3.9, 0], [3, 3.9, 0], [5, 3.3, 0], TURQ); });
  m.box(246, 5.6, 1.9, 360, .35, 3.6, '#d8c8ab', { under: true, solid: true });
  // Street lamps with lights strung between them
  for (let x = -1094; x < 500; x += 24) if (Math.abs(x) > 12 && Math.abs(x + 421) > 5) {
    const TURQ = x < -421 ? HOVE : '#3aa79b'; m.at(x, G, -1, 0, () => { m.cyl(0, 0, 0, .3, .9, TURQ, 6, .2); m.cyl(0, .9, 0, .11, 5.4, TURQ, 6, .08); m.box(0, 5.9, 0, 1.8, .12, .12, TURQ); for (const s of [-.85, .85]) { m.lathe(s, 5.1, 0, [[.12, 0], [.28, .4], [.1, .75], [0, .9]], 6, '#fff3c4', { smooth: false, mat: 'glow' }); } });
    ctx.lamp(x, G + 5.7, -1, G); if (x > -418 && x < 476 && !(x < 12 && x > -24)) ctx.festoon([x, G + 6, -1], [x + 24, G + 6, -1], 1);
  }
  // Plainer lamps along the other roads, and pools of light on the prom and the pier
  const post = (x, z, way) => { m.at(x, G, z, way, () => { m.cyl(0, 0, 0, .1, 5.6, '#38444a', 5, .07); m.beam([0, 5.5, 0], [0, 5.8, 1.5], .09, '#38444a'); m.box(0, 5.62, 1.6, .3, .12, .7, '#fff3c4', { mat: 'glow' }); }); ctx.lamp(x + Math.sin(way) * 1.6, G + 5.5, z + Math.cos(way) * 1.6, G, 15); };
  for (let x = -1090; x < -130; x += 34) if (Math.abs(x + 620) > 12) post(x, -83.2, 0); for (let x = 70; x < 550; x += 34) post(x, -78, 0);
  for (let z = -262; z < -20; z += 30) { if (Math.abs(z + 78) > 12) post(-117, z, Math.PI / 2); post(-5, z, Math.PI / 2); post(63, z, -Math.PI / 2); if (z > -205 && Math.abs(z + 78) > 12) post(-628, z, Math.PI / 2); }
  for (let x = -410; x < 430; x += 22) if (Math.abs(x) > 14 && Math.abs(x + 262) > 20) ctx.lamp(x, null, 5, 1.7, 15); for (let z = 14; z < 112; z += 14) for (const s of [-1, 1]) ctx.lamp(s * 6.5, null, z, 6.4, 12); for (const [x, z] of [[-24, 130], [0, 134], [24, 134], [-26, 158], [0, 158], [26, 158], [-22, 182], [2, 182], [24, 182], [-14, 204], [14, 204]]) ctx.lamp(x, null, z, 6.4, 24);
  for (const [x, z] of [[-83.4, -28], [-63.8, -62], [-44.2, -46], [-24.6, -62], [-63.8, -28]]) ctx.bunting([x - 2.4, 11.5, z], [x + 2.4, 11.5, z + 3]);
  // Trees and a fountain in the gardens
  for (let z = -255; z < -24; z += 13) for (const x of [16, 42]) if (Math.abs(z + 78) > 9 && Math.abs(z + 165) > 9 && r() > .2) m.at(x + r() * 4 - 2, G, z, 0, () => { const s = 1 + r() * .6; m.tree(0, 0, 0, s, ['#6f9b45', '#7fae4c', '#5f8f3e'][Math.floor(r() * 3)]); m.solidCyl(0, 0, 0, .35, 3); m.solidBall(0, 5 * s, 0, 2 * s); });
  for (const s of squares) for (let i = 0; i < 5; i++) m.at(s[0] + 5 + i * (s[2] - s[0] - 10) / 4, G, s[1] + 5, 0, () => m.tree(0, 0, 0, .9 + r() * .3));
  m.at(29, G, -50, 0, () => { m.lathe(0, 0, 0, [[6, 0], [6, .8], [5.5, .8], [5.5, .5], [0, .5]], 16, '#bfae93', { smooth: false }); m.lathe(0, .52, 0, [[5.5, .05], [0, .05]], 16, '#7fc4cf'); m.lathe(0, .5, 0, [[.7, 0], [.4, 2.4], [2.6, 3], [2.8, 3.3], [.4, 3.2], [.3, 4.6], [1.3, 5], [0, 5.2]], 12, '#5f8d86'); m.solidCyl(0, 0, 0, 6, .7); m.solidCyl(0, 0, 0, 1.6, 5); });
  // Terraces round the squares
  const T = (a, b, c, d) => ctx.terrace(a, b, c, d, 'front');
  T(-310, -70, -301, -19); T(-254, -70, -245, -19); T(-300, -70.4, -256, -66); T(-475, -70, -467, -19); T(-434, -70, -426, -19);
  // Beach clutter
  const stripe = ['#e2574c', '#3f8fc0', '#efb23c', '#59b0a4', '#f07a97'];
  m.tag = 'day'; // packed away at night
  for (let i = 0; i < 70; i++) {
    const x = -415 + r() * 385 + (r() > .75 ? 445 : 0), z = 20 + r() * 13; if (Math.abs(x + 285) < 9) continue;
    const ry = r() * .8 - .4, off = (a, b) => [x + Math.cos(ry) * a + Math.sin(ry) * b, z - Math.sin(ry) * a + Math.cos(ry) * b]; m.at(x, groundY(x, z), z, ry, () => {
      const c = stripe[Math.floor(r() * 5)];
      if (r() > .4) { const q = off(0, .02); beds.push([q[0], groundY(x, z), q[1], ry, { swim: true }, BAG, CHAIR]); m.at(0, 0, 0, 0, () => { for (let k = 0; k < 4; k++) m.quad('flat2', [-.5 + k * .25, .3, .5], [-.25 + k * .25, .3, .5], [-.25 + k * .25, 1.15, -.6], [-.5 + k * .25, 1.15, -.6], k % 2 ? WHITE : c); m.beam([-.55, 0, -.4], [-.55, .9, .3], .06, '#a77b52'); m.beam([.55, 0, -.4], [.55, .9, .3], .06, '#a77b52'); m.beam([-.55, 0, .6], [-.55, 1.2, -.65], .06, '#a77b52'); m.beam([.55, 0, .6], [.55, 1.2, -.65], .06, '#a77b52'); }); }
      else { m.cyl(0, 0, 0, .05, 2.6, WHITE, 4); for (let k = 0; k < 8; k++) m.at(0, 2.1, 0, k * Math.PI / 4, () => m.quad('flat2', [-.62, 0, 1.5], [.62, 0, 1.5], [0, .7, 0], [0, .7, 0], k % 2 ? WHITE : c)); m.box(1.2, 0, .3, 1, .04, 1.9, stripe[(i * 3) % 5]); bed(...off(1.2, 0), ry, TOWEL[i % 3]); }
    });
  }
  m.tag = null;
  for (let x = -1072; x < 440; x += 84) if (Math.abs(x + 285) > 14 && Math.abs(x) > 30 && Math.abs(x + 730) > 24) m.at(x, 0, 38 + shore(x), 0, () => { m.box(0, -3, 0, 1.6, 4.2, 40, '#b9ad9c', { mat: 'grain' }); m.solid(0, -3, 0, 1.6, 4.2, 40); });
  m.tag = 'day';
  for (let i = 0; i < 54; i++) { // Hove: fewer deckchairs, more parasols
    const x = -1095 + r() * 640, z = 21 + r() * 11 + shore(x), c = stripe[Math.floor(r() * 5)]; if (Math.abs(x + 730) < 20) continue;
    const ry = r(); bed(x + Math.cos(ry) * 1.2, z - Math.sin(ry) * 1.2, ry, TOWEL[i % 3]); m.at(x, groundY(x, z), z, ry, () => { m.cyl(0, 0, 0, .05, 2.6, WHITE, 4); for (let k = 0; k < 8; k++) m.at(0, 2.1, 0, k * Math.PI / 4, () => m.quad('flat2', [-.62, 0, 1.5], [.62, 0, 1.5], [0, .7, 0], [0, .7, 0], k % 2 ? WHITE : c)); m.box(1.2, 0, .3, 1, .04, 1.9, stripe[(i * 3) % 5]); });
  }
  // Towels, in twos and threes, wherever there is room
  { const q = rng(404); for (let i = 0, n = 0; i < 900 && n < 150; i++) { const x = -1080 + q() * 1530, z = 20 + q() * 11 + shore(x), k = 1 + Math.floor(q() * 2.6); if ([[-285, 12], [0, 16], [-730, 26]].some(([a, d]) => Math.abs(x - a) < d) || [...Array(20).keys()].some(j => Math.abs(x + 1072 - j * 84) < 5) || beds.some(b => Math.hypot(b[0] - x, b[2] - z) < 5)) continue; n++; for (let j = 0; j < k; j++) towel(m, x + j * 1.35, z + q() * .5, q() * .5 - .25, stripe[Math.floor(q() * 5)]); } }
  m.tag = null;
  // Tour bus stops
  for (const t of tours) for (const [x, z, , sx, sz] of t.stops) m.at(x + sx * 3.1, G, z + sz * 3.1, 0, () => { m.cyl(0, 0, 0, .06, 3.1, '#cfd8da', 5); m.solidCyl(0, 0, 0, .1, 3.1); ctx.board('TOUR', 0, 2.8, 0, 1.3, .55, { fg: WHITE, bg: '#ee4f7e' }); });
  // More beach huts, and the old queen at the foot of Grand Avenue
  const HC = ['#59b0a4', '#e2574c', '#f4f0e4', '#efb23c', '#3f8fc0', '#f07a97', '#8fc36b', '#7f6fb5'];
  m.solid(-651.5, 1.5, 17, 107.4, 2.3, 2.8); // no squeezing in between the huts
  for (let i = 0; i < 36; i++) m.at(-704 + i * 3, 1.5, 17, 0, () => { const c = HC[(i * 3) % 8]; m.box(0, 0, 0, 2.4, 2.3, 2.8, c, { ao: .7 }); m.box(0, .15, 1.42, 1.3, 1.9, .08, WHITE); m.box(0, .15, 1.46, .06, 1.9, .06, shade(c, .7)); m.at(0, 2.3, 0, Math.PI / 2, () => m.gable(0, 0, 0, 3.2, 1.1, 2.8, '#6b7a80', c)); m.solid(0, 0, 0, 2.4, 2.9, 2.8); });
  m.at(-620, G, -21, 0, () => { m.cyl(0, 0, 0, 2.6, .4, '#d9cdb8', 10); m.box(0, .4, 0, 1.7, 3, 1.7, '#d9b7a4'); m.lathe(0, 3.4, 0, [[.8, 0], [.62, .8], [.4, 1.5], [.34, 2.1], [.12, 2.35]], 9, '#4f6b5f'); m.ball(0, 5.95, 0, .24, '#4f6b5f', 8); m.cyl(0, 6.12, 0, .16, .16, '#5f7d70', 6); m.solidCyl(0, 0, 0, 1, 6); });
  for (let i = 0; i < 7; i++) m.at(-140 + i * 9, 1.2, 18.6, .3, () => { const c = stripe[i % 5]; m.lathe(0, 0, 0, [[.4, 0], [.95, .5], [1, .8]], 8, c, { mat: 'flat2', smooth: false }); m.box(0, .5, 0, 1.6, .1, .3, '#a77b52'); });
}

export default {
  id: 'brighton', name: 'Brighton & Hove', groundY, shore, seaEnd: SEA_END, extent: [-1210, 720],
  beach: [[-1210, -745, WIDE.by], ...[0, 1, 2, 3, 4, 5].map(i => [-745 + i * 5, -740 + i * 5, shore(-742.5 + i * 5)]), [-715, SEA_END, 0]], widen: WIDE, banks: [[-1210, BANK, 7, G - 1.7]],
  glowAt: [0, 30, 168], // the brightest place in town after dark, and where the fireworks go up
  mob: [ // the rival gang's nests: flat bits of roof
    { id: 'steine', name: 'Old Steine roofs', at: [151, 22.6, -56] }, { id: 'parade', name: 'Marine Parade', at: [393, 19.5, -56] }, { id: 'back', name: 'Kemptown back streets', at: [253, 12.7, -108] }, { id: 'dials', name: 'Seven Dials', at: [-187, 15.8, -108] }, { id: 'flats', name: 'Hove flats', at: [-787, 22, -56] }
  ],
  tours, get beds() { return [...beds, ...picnics]; }, flock: [[-40, 42, 122], [-150, 50, 150], [-285, 38, 116], [-170, 46, 96]], // where the starlings wander
  fleet: [ // kind, middle of its loop, half the loop's width and depth, colour, direction. Kept clear of both piers
    ['yacht', -950, 210, 60, 28, '#f07a97'], ['yacht', -640, 230, 60, 28, '#3f8fc0', -1], ['yacht', -430, 250, 60, 26, '#59b0a4'], ['yacht', 205, 232, 60, 26, '#efb23c', -1], ['yacht', 390, 200, 60, 28, '#e2574c'], ['yacht', -300, 520, 90, 40, '#efb23c'],
    ['fishing', -780, 160, 50, 18, '#3f8fc0'], ['fishing', -160, 224, 58, 11, '#59b0a4', -1], ['fishing', 330, 128, 60, 12, '#c8324f'], ['fishing', -600, 1004, 66, 14, '#efb23c'],
    ['rib', -520, 150, 92, 26, '#f2793c'], ['rib', -180, 176, 72, 24, '#efb23c', -1], ['rib', 200, 158, 100, 24, '#e2574c'], ['steamer', 0, 312, 290, 40, '#c8324f'], ['swan', -92, 112, 22, 8, '#f07a97'], ['swan', 92, 108, 20, 7, '#3f8fc0', -1]
  ],
  downs, lifts, gliders,
  winds: [ ...dykeWinds, // streams of air: points along each one, its radius and speed. Out to Rampion and back, and along the front both ways
    { r: 24, speed: 46, pts: [[-120, 30, 90], [-235, 34, 290], [-420, 38, 600], [-570, 36, 850], [-660, 32, 1000]] }, { r: 24, speed: 46, pts: [[-700, 36, 1000], [-590, 40, 800], [-430, 40, 520], [-290, 36, 280], [-190, 32, 100]] },
    { r: 14, speed: 34, pts: [[430, 34, 62], [100, 36, 58], [-420, 36, 62], [-1000, 34, 96]] }, { r: 14, speed: 34, pts: [[-1000, 36, 124], [-420, 38, 92], [100, 38, 88], [430, 36, 92]] }
  ],
  windfarm: { x0: -1500, x1: 60, z0: 1080, z1: 1640, n: 116 },
  map: {
    north: northMap, // drawn on the small map only: what lies past the top edge
    box: [-1150, -410, 700, 230],
    shapes: [[8, -262, 50, -20, '#9cc46a'], [-82, -158, -44, -86, '#9cc46a'], [-1150, -410, -628, -207, '#b5cf86'], [-722, 1, -432, 13, '#9cc46a'], [-965, 6, -822, 38, '#9cc46a'], [-1090, 6, -974, 40, '#9cc46a'], [-1078, 11, -1006, 35, '#4fa9ad'], [-999, 15, -977, 33, '#4fa9ad'], [-804, 7, -752, 27, '#b8694c'], [-875, 9, -861, 35, '#3f7fb5'], [-937, 9, -905, 35, '#3f7fb5'], [-855, 9, -837, 36, '#2f6fa3']],
    over: [[-8, 0, 8, 116, '#a5643e'], [-299, 98, -271, 118, '#6b4636'], [507, 12, 514, 154, '#8f8672'], [507, 148, 606, 156, '#8f8672'], [646, 12, 654, 116, '#8f8672'], [526, 36, 634, 40, '#8f8672'], [526, 68, 634, 72, '#8f8672'], [526, 100, 634, 104, '#8f8672'], [-117, -330, -63, -307, '#b8694c'], [-117, -393, -63, -330, '#8fb7bd'], [-34, -153, -18, -89, '#b8694c'], [24, -324, 34, -279, '#b8694c'], [-200, -45, -164, -20, '#b8694c']],
    polys: [['#a5643e', pierHead]]
  },
  bounds: { x0: -1125, x1: 690, z0: -1540, z1: 1760, west: 'Shoreham Harbour. Even you have standards.', east: 'That way lies Newhaven. No.', north: 'That\'s the Weald. Nothing but cows till Croydon.', south: 'France is that way. They have their own gulls.' },
  spawn: { x: -9.4, y: 20.9, z: -21.9, yaw: .12 },
  sun: [-.62, .6, .5],
  colours: {
    front: ['#fbf4e2', '#f6e9cc', '#fffaf0', '#f3dfc1', '#f8e6da', '#e8eee6'],
    hove: ['#f6e9cc', '#fbf4e2', '#e9cfa6', '#f3dfc1', '#e6d9c6', '#dcb793'],
    kemp: ['#f7c9c4', '#cfe3e0', '#fbe6a8', '#fbf4e2', '#d5dcec', '#f3d1b0', '#e4ecd0'],
    lanes: ['#f3e6cd', '#d99a78', '#e9cfa6', '#c98468', '#f8f0df', '#b9775c'],
    laine: ['#ec6f5f', '#f2b84b', '#5fb7ab', '#7ea6d8', '#ee93b4', '#fbeed0', '#96c67e', '#a98bc9'],
    flats: ['#f3e8d0', '#c98468', '#fbf4e2', '#d9a583', '#e9d9bd'],
    modern: ['#c9c6bd', '#b9bab6', '#d8d2c4']
  },
  rooms: [...houseRooms, { x: -262, z: 9, w: 14.6, d: 14.6, h: 3.1, ry: 0, get y() { return lift.y - .95; } }], doors: [...houseDoors, [-262, 2.7, 16.9, 0, 1, () => lift.open]], regulars: [...housePaths.map(p => [p, 4]), ...water], // places with an inside, and people who are always there
  roads, blocks, squares, paths, traffic, landmarks, missions, scenery
};
