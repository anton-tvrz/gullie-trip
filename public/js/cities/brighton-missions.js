// Brighton's missions. Each one is plain data; js/engine/missions.js does the work.
//
// Every mission has: id (never rename, saves use it), rank 1 to 5, name, say (the instruction) and pay in pounds.
// Then one of these:
//   on: 'nick' | 'splat' | 'knock' | 'sea' | 'scream' | 'deliver' | 'eat' | 'ridden' | 'bump' | 'surf' | 'flock' | 'soar' | 'rival' | 'raid' | 'saved' | 'boss' | 'bang'   with n (how many) and optional
//       kind, among: [kinds], cop, brolly, hawk, boat, tour, sun, air, dark, min, full   to be choosy about what counts
//   places: [...] or n + anywhere: true      one at each of several sights (on: may also be 'perch' or 'top')
//   each: 'ride' | 'voice' | 'mob' + n               n different ones of something
//   run: [[x, y, z], ...] + time             fly through lifebelts in order (size: smaller belts for tight spaces)
//   rush: [x, y, z] + time + on + n          do something n times against the clock
//   ride: 'volk' | 'bus' | a fairground ride + secs   stay on it
//   total: 'nests' | 'treasure' + n
//   lose: true                               full council alert, then shake it off
//   turbine: true                            land on a wind turbine
// at: [x, y, z] or follow: 'tour' | 'flock' | 'air' | 'mob' | 'mobnest' | 'raid' | 'boss'   where the marker points
// cast: [...] puts particular people on their marks while the mission is being tracked.
// alarm: how much the council alert jumps when you take the thing.
// since: put a number on any mission added to a rank that is already out in the world, so nobody loses a hat they have won.
const guests = (x, z, y, n, r, extra) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + .5; return { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, y, yaw: a + Math.PI, ...extra(i) }; });
const loop = (cx, cz, r, y0, y1, a0, turns, n) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1), a = a0 + k * turns * 6.283; return [cx + Math.sin(a) * r, y0 + (y1 - y0) * k, cz + Math.cos(a) * r]; });

export default [
  /* ---------- Fledgling ---------- */
  { id: 'chips', rank: 1, name: 'Chip tax', say: 'Nick 3 lots of chips. Think of it as VAT.', on: 'nick', kind: 'chips', n: 3, pay: 30 },
  { id: 'splat', rank: 1, name: 'Bombs away', say: 'Splat 3 people from above.', on: 'splat', n: 3, pay: 30 },
  { id: 'floor', rank: 1, name: 'Floor show', say: 'Dive into 3 people hard enough to floor them.', on: 'knock', n: 3, pay: 30 },
  { id: 'scream', rank: 1, name: 'Primal scream', say: 'Make 4 people jump with one scream. Find a crowd.', on: 'scream', min: 4, n: 1, pay: 30 },
  {
    id: 'under', rank: 1, name: 'Pier pressure', say: 'Follow the lifebelts under the pier and out round the end.', pay: 50, time: 52,
    run: [[-44, 10, 40], [-19, 5, 56], [0, 3.2, 59], [24, 5, 66], [36, 7, 88], [22, 4.4, 107], [0, 3.2, 109], [-26, 5, 107], [-47, 9, 124], [-50, 12, 158], [-49, 14, 194], [-34, 15, 226], [-2, 16, 240], [32, 17, 230], [50, 18, 202], [50, 21, 164], [36, 25, 132], [4, 27, 114]]
  },
  {
    id: 'bride', rank: 1, name: 'Something borrowed', say: 'Wedding photos on the prom, outside the Bandstand. Nick the bouquet and get it to a nest.', on: 'deliver', kind: 'bouquet', n: 1, alarm: .1, pay: 50, at: [-353, 3, 18.5],
    cast: [{ x: -353.6, z: 18.2, yaw: 0, kind: 'bouquet', wear: 'bride', shirt: '#fffdf6' }, { x: -352.3, z: 18, yaw: 0, wear: 'groom', shirt: '#fffaf0', legs: '#38424c' }, { x: -353, z: 24, yaw: 3.14, kind: 'camera', shirt: '#38444a' },
      ...[-3.4, -2.2, 2.4, 3.6].map((d, i) => ({ x: -353 + d, z: 17.6 + (i % 2) * .5, yaw: -d * .12, kind: i % 2 ? 'fascinator' : null, wear: i % 2 ? null : 'groom' }))]
  },

  { id: 'fair', rank: 1, since: 3, name: 'All the fun', say: 'Have a go on 5 different rides at the end of the Palace Pier. Just land on them.', on: 'ridden', each: 'ride', n: 5, pay: 50, at: [-8, 12, 150] },

  { id: 'sunny', rank: 1, since: 6, name: 'Beach body', say: 'Nick 3 things off people sunbathing on the beach.', on: 'nick', sun: true, n: 3, pay: 40, at: [-140, 3, 27] },

  /* ---------- Menace ---------- */
  { id: 'wigs', rank: 2, name: 'Wig out', say: 'Nick 3 wigs. We shall never speak of it.', on: 'nick', kind: 'wig', n: 3, pay: 60 },
  { id: 'greedy', rank: 2, name: 'Greedy', say: 'Fill your beak right up and take the lot to one nest. Do it twice.', on: 'deliver', full: true, n: 2, pay: 60 },
  { id: 'volk', rank: 2, name: 'Fare dodger', say: 'Stay on the roof of Volk\'s Railway for 20 seconds.', ride: 'volk', secs: 20, pay: 60 },
  {
    id: 'front', rank: 2, name: 'Hove, actually', say: 'Peace Statue to Hove Lagoon, through every lifebelt.', pay: 80, time: 58,
    run: [[-404, 13, 5], [-470, 8.5, 9], [-540, 9, 26], [-610, 6.5, 30], [-672, 9.5, 14], [-732, 17, 31], [-784, 18.5, 22], [-846, 9, 22], [-904, 6.5, 14], [-965, 7, 21], [-1008, 7.5, 26], [-1052, 5.5, 23]]
  },
  {
    id: 'hen', rank: 2, name: 'Hen don\'t', say: 'There\'s a hen party on the prom by the pier. Nick 3 of their tiaras.', on: 'nick', kind: 'veil', n: 3, pay: 60, at: [-40, 3, 8],
    cast: guests(-40, 8, 1.7, 6, 2.3, i => ({ kind: 'veil', wear: 'hen', shirt: i ? '#ff8fc0' : '#ffffff', legs: '#f3c9a5' }))
  },
  { id: 'views', rank: 2, name: 'Room with a view', say: 'Sit on the helter-skelter, the Pavilion\'s big dome and the i360.', on: 'perch', places: ['pier', 'pavilion', 'i360'], pay: 60 },
  {
    id: 'viral', rank: 2, name: 'Going viral', say: 'Someone\'s filming outside the Upside Down House. Nick the phone and get it to a nest.', on: 'deliver', kind: 'selfie', n: 1, alarm: .4, pay: 70, at: [-228, 3, 21.5],
    cast: [{ x: -228, z: 21.5, yaw: 3.1, kind: 'selfie', shirt: '#c9b6f2', legs: '#fbf4e2', hair: '#f07ab0' }]
  },

  { id: 'creek', rank: 2, since: 4, name: 'Up the creek', say: 'Nick 2 paddles from the paddle boarders, just off the beach.', on: 'nick', kind: 'paddle', n: 2, pay: 60, at: [-140, 3, 66] },
  { id: 'surf', rank: 2, since: 5, name: 'Hang ten', say: 'Tip a paddle boarder in, land on the empty board and surf 80 metres.', on: 'surf', min: 80, n: 1, pay: 70, at: [-140, 3, 66] },
  { id: 'pram', rank: 2, since: 4, name: 'Like taking candy', say: 'Nick 3 things out of prams. Leave the baby.', on: 'nick', among: ['dummy', 'bear', 'bottle'], n: 3, pay: 60 },
  { id: 'tour', rank: 2, since: 6, name: 'Hop on, nick off', say: 'Nick 4 things from the top deck of an open-top tour bus.', on: 'nick', tour: true, n: 4, pay: 70, follow: 'tour' },
  { id: 'mugger', rank: 2, since: 8, name: 'Turf war', say: 'Knock 3 of the Kemptown Mob out of the air. They\'re the dark gulls in purple scarves.', on: 'rival', n: 3, pay: 70, follow: 'mob' },
  { id: 'range', rank: 2, since: 3, name: 'Vocal range', say: 'Get a reaction with 5 different screams. Hold Scream to choose one.', on: 'scream', each: 'voice', n: 5, pay: 60 },
  { id: 'loop', rank: 2, since: 3, name: 'Loop the loop', say: 'Stay on the Turbo Coaster for a whole lap, upside down bit included.', ride: 'turbo', secs: 33, pay: 70 },

  /* ---------- Local nuisance ---------- */
  {
    id: 'room', rank: 3, name: 'Room service', say: 'A guest at the Grand has breakfast on the top balcony. Nick it and get it to a nest.', on: 'deliver', kind: 'fryup', n: 1, pay: 90, at: [-178, 27, -18.8],
    cast: [{ x: -178, z: -18.8, y: 25.4, yaw: 0, kind: 'fryup', wear: 'robe', shirt: '#fffaf0', legs: '#e9b48c' }]
  },
  { id: 'brolly', rank: 3, name: 'Under cover', say: 'Nick 2 things off people with umbrellas. Scream first, or land and stroll up.', on: 'nick', brolly: true, n: 2, pay: 80 },
  { id: 'plank', rank: 3, name: 'Wipeout', say: 'Tip 3 paddle boarders into the sea. They\'ve got lifejackets, and they could do with a swim.', on: 'sea', n: 3, pay: 90, at: [-140, 3, 66] },
  { id: 'bus', rank: 3, name: 'Top deck', say: 'Stay on the roof of a moving bus for 15 seconds.', ride: 'bus', secs: 15, pay: 90 },
  {
    id: 'domes', rank: 3, name: 'Dome run', say: 'Weave through the Pavilion\'s domes and finish over the biggest.', pay: 100, time: 24,
    run: [[14, 17, -74], [-3, 23, -92], [-26, 24.5, -103.3], [-45, 21, -112], [-45, 21, -130], [-26, 24.5, -138.7], [-5, 21, -143], [6, 16, -122], [-3, 24, -104], [-22, 38, -112], [-30, 40, -128]]
  },
  { id: 'hovetour', rank: 3, name: 'The full Hove', say: 'Nick something at Adelaide Crescent, the King Alfred, Hove Beach Park and the Lagoon.', on: 'nick', places: ['crescent', 'alfred', 'park', 'lagoon'], pay: 90 },
  {
    id: 'match', rank: 3, name: 'Unforced error', say: 'There\'s a padel match on at Hove Beach Park. Drop in from above and nick 2 bats.', on: 'nick', kind: 'bat', n: 2, pay: 80, at: [-846, 3, 14],
    cast: [[-851.5, 11.8, 1.57], [-851.5, 16.2, 1.57], [-840.5, 11.8, -1.57], [-840.5, 16.2, -1.57]].map(([x, z, yaw], i) => ({ x, z, y: 1.8, yaw, kind: 'bat', wear: 'sport', shirt: i < 2 ? '#fffaf0' : '#efb23c' }))
  },

  { id: 'call', rank: 3, since: 4, name: 'You\'re breaking up', say: 'Nick 3 phones off people who are still talking on them.', on: 'nick', kind: 'mobile', n: 3, pay: 80 },
  { id: 'pirate', rank: 3, since: 5, name: 'Piracy', say: 'Nick 4 things from people on boats.', on: 'nick', boat: true, n: 4, pay: 90, at: [-180, 3, 160] },
  { id: 'flock', rank: 3, since: 6, name: 'Murmuration', say: 'Fly among the starlings for 15 seconds. Stay with them and they\'ll follow you.', on: 'flock', n: 15, pay: 90, follow: 'flock' },
  { id: 'raid', rank: 3, since: 8, name: 'Smash and grab', say: 'Clean out 3 different Mob nests. They glow purple. Land, fill your beak and run.', on: 'raid', each: 'mob', n: 3, pay: 120, follow: 'mobnest' },
  { id: 'night', rank: 3, since: 8, name: 'Night shift', say: 'Nick 5 things after dark.', on: 'nick', dark: true, n: 5, pay: 90 },
  { id: 'soar', rank: 3, since: 7, name: 'Free lift', say: 'Find rising air at Devil\'s Dyke and climb 50 metres without flapping. Circle inside the white streaks.', on: 'soar', min: 50, n: 1, pay: 90, at: [-330, 125, -1020] },
  { id: 'para', rank: 3, since: 7, name: 'Air mail', say: 'Nick 3 things off the paragliders at Devil\'s Dyke.', on: 'nick', air: true, n: 3, pay: 100, follow: 'air' },
  { id: 'dodgem', rank: 3, since: 3, name: 'Road rage', say: 'Land on a dodgem, drive it, and hit 10 others.', on: 'bump', n: 10, pay: 90, at: [-5.8, 9, 192.5] },
  {
    id: 'house', rank: 3, since: 3, name: 'Breaking and exiting', say: 'In one side of the Upside Down House and out of the other. Then back in by the front window.', pay: 100, time: 32, size: .62,
    run: [[-200, 12, 3.6], [-212, 11.4, 6.6], [-228.8, 10.6, 11.8], [-246, 10.4, 17.4], [-258, 10, 33], [-246, 9.6, 46], [-232, 10, 36], [-231.4, 10.3, 23], [-229.4, 10.5, 11.8], [-212, 11, 6.4], [-196, 13, 3]]
  },

  /* ---------- Most wanted ---------- */
  { id: 'patrol', rank: 4, name: 'Contempt of council', say: 'Splat or floor 3 of the gull patrol. Cause trouble and they\'ll come to you.', on: ['splat', 'knock'], cop: true, n: 3, pay: 120 },
  {
    id: 'mayor', rank: 4, name: 'Chain of office', say: 'The Mayor\'s outside the Pavilion with two minders. Get that gold chain to a nest.', on: 'deliver', kind: 'chain', n: 1, alarm: 2.4, pay: 150, at: [-8.4, 8, -121],
    cast: [{ x: -8.4, z: -121, y: undefined, yaw: 1.57, kind: 'chain', wear: 'mayor', shirt: '#b5202e', legs: '#22262c', hair: '#d9d6d0', wide: 1.12 }, { x: -8.4, z: -117.8, yaw: 1.57, cop: true }, { x: -8.4, z: -124.2, yaw: 1.57, cop: true }]
  },
  { id: 'hawk', rank: 4, name: 'Hawkward', say: 'Make a delivery while the council\'s hawk is after you. It turns up when the alert is nearly full.', on: 'deliver', hawk: true, n: 1, pay: 120 },
  { id: 'rush', rank: 4, name: 'Rush hour', say: 'A train\'s just in. Splat or floor 5 commuters before they get away.', rush: [-109, 14, -246], time: 60, on: ['splat', 'knock'], n: 5, pay: 120, crowd: { path: [-116, -284.5, -62, -284.5, 1], n: 20 } },
  { id: 'wing', rank: 4, since: 7, name: 'Wingman', say: 'Land on top of a paraglider and stay there for 15 seconds.', ride: 'glider', secs: 15, pay: 130 },
  { id: 'guard', rank: 4, since: 8, name: 'Neighbourhood watch', say: 'The Mob\'s about to raid one of your nests. See them off.', on: 'saved', n: 1, pay: 120, follow: 'raid' },
  { id: 'boss', rank: 4, since: 8, name: 'Big Kev', say: 'Raid all 5 Mob nests to flush out Big Kev, then dive into him three times.', on: 'boss', n: 1, pay: 250, follow: 'boss' },
  { id: 'bangs', rank: 4, since: 8, name: 'Bright spark', say: 'Fly through 4 fireworks over the Palace Pier, after dark.', on: 'bang', n: 4, pay: 130, follow: 'bangs' },
  { id: 'cork', rank: 4, name: 'Corkscrew', say: 'Spiral up the i360 and go over the top.', pay: 130, time: 25, run: [...loop(-262, 9, 18, 14, 88, 1.2, 1.75, 11), [-262, 106, 9]] },
  { id: 'choir', rank: 4, name: 'Evensong', say: 'Scream from the top of St Peter\'s, the Clock Tower and the West Pier.', on: 'top', places: ['church', 'clock', 'westpier'], pay: 100 },

  /* ---------- Legend ---------- */
  {
    id: 'dash', rank: 5, name: 'End to end', say: 'Marina to Lagoon, flat out, and under the pier on the way.', pay: 250, time: 118,
    run: [[575, 15, 112], [498, 15, 62], [400, 11, 32], [290, 9, 27], [180, 8.5, 25], [80, 8, 34], [0, 3.2, 49], [-90, 9, 38], [-185, 13, 27], [-268, 13, 31], [-353, 21.5, 10], [-440, 12, 14], [-540, 9, 25], [-640, 8.5, 26], [-746, 23.5, 24], [-840, 11, 22], [-935, 8, 20], [-1046, 6.5, 23]]
  },
  { id: 'bingo', rank: 5, name: 'Splat bingo', say: 'Splat someone at 10 different sights.', on: 'splat', anywhere: true, n: 10, pay: 200 },
  { id: 'magpie', rank: 5, name: 'Magpie', say: 'Get 10 treasures home. They glow pink.', total: 'treasure', n: 10, pay: 250 },
  { id: 'ladder', rank: 5, name: 'Property ladder', say: 'Claim 15 nests.', total: 'nests', n: 15, pay: 250 },
  { id: 'lose', rank: 5, name: 'Lie low', say: 'Fill the council alert right up, then shake it off.', lose: true, pay: 200 },
  { id: 'offshore', rank: 5, since: 5, name: 'Offshore account', say: 'Carry a full beak out to the nest at Rampion. The wind helps.', on: 'deliver', full: true, places: ['rampion'], pay: 300 },
  { id: 'rampion', rank: 5, name: 'The long flight', say: 'Fly all the way out to Rampion and land on a turbine.', turbine: true, pay: 400 }
];
