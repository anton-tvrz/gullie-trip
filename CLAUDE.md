# Gully Raid: notes for Claude Code

Browser game for one phone: a Pixel 10, Chrome, installed to the home screen, offline. No build step and no npm packages. Keep it that way unless Anton asks.

## Layout

- `public/js/main.js`: rules, controls, camera, HUD, map, saving
- `public/js/engine/`: reusable parts. `mesher` (draws low-poly shapes), `world` (houses, sea, sky, traffic, textures), `physics` (Rapier), `gull` (look and flight), `people` (crowd, patrol, ragdolls), `loot`, `effects`, `audio`, `sea` (boats, surfing, wind streams), `town` (traffic, tour buses, starlings), `downs` (hills, paragliders, rising air), `survival` (life, throwing, being knocked out), `gang` (rival gulls, their nests, the boss), `night` (time of day, lights, fireworks), `rides` (fairground rides, tracks, seats), `screams` (what each scream sounds like and does)
- `public/js/engine/missions.js`: runs the missions. It knows nothing about Brighton
- `public/js/cities/`: one file per city, listed in `index.js`, plus that city's missions (`brighton-missions.js`). Brighton also has `brighton-pier.js` (the pier and its rides), `brighton-dyke.js` (the Downs and Devil's Dyke) and `brighton-house.js` (the Upside Down House)
- `public/sw.js`: offline copy. **A new file must be added to `FILES` here.** Change `CACHE` when anything in `vendor`, `fonts` or `icons` changes.

## Sign-in for testers

The site may sit behind Cloudflare Access. `sw.js` serves the saved copy whenever the network answers with anything but a page, so a signed-out phone never sees the sign-in page and gets no updates. `main.js` asks for `./?signin` (which `sw.js` leaves alone, along with Cloudflare's own `/cdn-cgi/` addresses); if that is redirected, the start screen shows "Sign in to get updates". Keep `crossorigin="use-credentials"` on the manifest link, or the game cannot be installed from behind the sign-in.

## What is planned (agreed with Anton, 26 December 2026)

1. Done in 1.6: walk-on i360, easier ride landings, a pull towards nests.
2. Done in 1.7: five kinds of boat with people on them, surfing on a stolen paddle board, a nest at Rampion, wind streams to get there faster.
3. Done in 1.8: open-top tour buses with tourists to rob on the top deck, a starling flock you can fly in, about four times as many people around you, sunbathers.
4. Done in 1.9: survival mode, chosen on the start screen, and Devil's Dyke with paragliders and rising air.

All four parts are done. Then in 2.0: the rival gull gang, and day to night. Ideas for later: the hatchling story, other cities.

Later: make it run well on old tablets, when the code is reworked for different platforms. It runs well on the Pixel 10, so build for that.

## Rules

- The game was called Gull Trip until 1.6.1. Keep the save key (`gulltrip.`), the cache name (`gull-trip-1`) and the Cloudflare project and repo name (`gullie-trip`) as they are: changing them loses people's progress or the web address.
- Raise `VERSION` (and `DATE`) at the top of `main.js` with every push. It is on the start screen, so Anton can see whether a phone or tablet has updated.
- Renderer is WebGL2 (`WebGLRenderer`). Do not switch to WebGPU: it was unreliable on the Pixel 10's PowerVR graphics chip when last checked.
- Static scenery goes through `Mesher`, so it is merged. Stay under about 330 draw calls and 400,000 triangles in the worst view. Scenery more than 880 m away is hidden, so keep `fog` far at about 1000.
- x runs west to east, z north to south (sea is +z), y is up, metres.
- Moving platforms: the gull is stuck to them by hand in `gull.js`. Rapier's character controller adds platform speed only some of the time.
- Leave gaps of at least 2 m between solid things, or none at all: the gull is a ball 0.84 m across and wedges in anything narrower. `gull.free()` is the way out: it runs by itself after 1.4 seconds of flapping and going nowhere, from the button that appears when walking gets nowhere, and from settings.
- `groundY` (what people walk on), `beach` and `banks` (what the physics uses) and the drawn ground in `scenery` must agree. Change all of them together.
- Never rename landmark or mission `id`s. Saves use them.
- **Nobody dies, drowns or falls from a height.** Anton wants this to be popular with everyone, so keep it slapstick. `people.knock` checks `high`: on the pier, a boat, a bus, a balcony or near an edge people sit down hard and see stars (`sat`) and do not tumble. Only paddle boarders go in the sea; they wear lifejackets and swim back (`swim`). Keep the wording just as harmless.
- No real shop names, brands or logos. Place names are fine.

## Rides

`ctx.ride({ id, name, x, y, z, r, h, cam }, ride => { ... return (dt, t) => { ... } })` in a landmark's `build`. Inside, `ride.part(parent, x, y, z, draw)` makes a moving part and `ride.seat(part, x, y, z, options)` gives the gull somewhere to land. One ride is one skinned mesh, so it is one draw call however many parts it has. Everything still goes through `m` as scenery. `Track` and `Lap` do coasters: a lap is worked out once at load, then every car reads its place from it.

Seat options: `chase` (camera follows the direction of travel), `steer` (the stick works the ride), `spin` (the stick spins this car). `cam.yaw: 'in'` films from outside looking at the middle.

## Sea

- Ripples: `ripples()` in `world.js` makes a small repeating tile of wave slopes, and the sea shader slides two turned copies over each other. They fade out by 200 m, or the repeat shows as a grid from the air.
- `city.fleet` lists the boats. Each kind in `KINDS` (`sea.js`) has its shape, solid parts, speed and crew spots. Crew are ordinary people with role `crew` who stand on a moving boat; a robbed spot refills after 25 seconds.
- Knock a paddle boarder in and `Surf` adopts the loose board. It works like a fairground ride with the id `surf`, but does not count towards the rides. The wave builds, carries the gull along the shore and ends at the beach.
- `city.winds` lists the wind streams: points, radius, speed. A gull only catches one that blows roughly the way it is facing, and where two overlap the one it points along wins. Keep them at 30 to 40 m, where people actually fly.
- `world.perches` is everything the gull can land on and ride: fairground rides plus loose boards.

## Town

- `city.tours` lists the tour buses: a closed loop of road (corners get rounded), stops with the side the kerb is on, and how many buses. They drive on the left. Vehicles keep their distance from whatever is ahead; ordinary traffic gives way to a tour bus crossing, and a tour bus waits before cutting across anything still moving. Check a changed route for walls and overlaps by simulating ten minutes of it.
- `Starlings`: 1,300 birds in one draw call, moved by the shader. `city.flock` lists where the flock wanders. `in` (0 to 1) is how much the gull is among them, `with` how long they will go on following. Inside, the council alert falls faster, the hawk cannot see you and the wind does not catch you.
- `city.beds` lists the towels and deckchairs. They are filled in while `scenery` runs.

## Crowd

- `MAX` people exist, but only the nearest `FULL` get the detailed body (about 1,500 triangles with shadow). The rest are drawn by `blob` as a few plain blocks with nothing in hand. `o.i` is the person, `o.k` is their detailed slot (-1 for none). `share` hands the slots out.
- `people.crews` is everything with places for people: boats, tour buses and the beach in 50 m lots. A place is `[x, y, z, facing, look, kinds, sit]`; `sit` is `{ h, lean, leg }` for hips height, how far back they lean and how far out their legs go. Somebody chased off a towel joins the ordinary crowd (`leave`).

## The Downs

- `brighton-dyke.js` works out heights on one 20 m grid (`downs.H`). The drawing, the physics (`phys.trimesh`) and `groundY` (north of z -430) all read it, so change the shape in `raw` and nothing else.
- `lifts` are columns of rising air: x, z, radius, speed, top. `gull.soared` counts metres climbed in one go without flapping. Lift is ignored while the game is helping with a landing.
- Paragliders are movers with one seated pilot as crew and a solid wing. A pilot cannot be knocked off: the glider spins instead (`spun`).
- `people.quota` keeps the crowd in proportion to how many path points are nearby.

## Survival mode

- `Survival` in `survival.js`. Same nests, missions and money as the ordinary game; only `save.lasted` (best time, seconds) and `save.outs` belong to it. Deliveries pay half as much again. No pull towards nests.
- `anger(o)` gives someone and those near them a grudge, so they throw more. Nobody throws during a timed run, on a ride, indoors, in the i360 or among the starlings. People who are laughing, frozen or running from a scream do not throw.
- Balance, measured with a clumsy test player: about 2 to 7 minutes of non-stop robbing without eating; behaving yourself costs almost nothing. Check it again after changing damage or timing.

## The Kemptown Mob

- `Gang` in `gang.js`: six rival gulls and a boss, all one instanced mesh (the shader flaps the wings). `city.mob` lists their nests, which must be flat bits of roof.
- States: `roam`, `swoop` (robbing someone), `haul` (taking it home), `sit`, `mug` (after the player), `flee`, `loot` (raiding one of the player's nests), `back` (the boss regrouping), `out` (knocked down).
- `update(dt, safe)`: while `safe` is true nobody mugs the player (timed runs, rides, indoors, i360, starlings). They never take treasure, or the thing a mission needs.
- `save.mob` holds `raided`, `truce` and `won`. All nests raided brings the boss; beating him makes a truce, and raiding or hitting them ends it.
- `jobs.where[name]` gives the marker for a mission's `follow`, and `jobs.words[id]` can replace its instruction while it runs.

- `chase()` in `main.js` shows who is after the player: an arrow at the edge of the screen, or over the chaser's head if it is in view. Yellow, then orange within 30 m, then red within 14 m. Anything new that hunts the player belongs in its list.

## Day and night

- `Day` in `night.js`. `p` is seconds into the round: 480 day, 75 dusk, 210 night, 75 dawn. `n` is how dark it is (0 to 1), `warm` how much sunset. `look()` sets every colour from `TONE`. Tracking a night mission by day winds the clock on to dusk.
- The sun and the moon rise in the east (+x), cross over the sea to the south and set in the west: `arc` in `night.js`. The light never drops below a set height, so shadows stay sensible.
- `m.byDay(fn)` or `m.tag = 'day'` marks scenery that is packed away at night (towels, deckchairs, parasols). Sunbathers go home at dusk. A mission with `sun: true` brings the daylight back.
- Paddle boarders are tipped by any swoop close to the board, even with a full beak. If the beak has room and the paddle is within reach, it is nicked.
- Lit windows come from the `facade` material's emissive map; the shader switches each pane on or off by its number, and `Mesher.walls` starts the numbering somewhere different on each wall.
- `ctx.lamp(x, y, z, ground, width)` adds a pool of light and a glow (y null for the pool alone). They are drawn, not real lights. There are only two real extra lights, on the pier and by the gull, and they stay in the scene by day at zero: adding or removing a light rebuilds every shader.
- The glow is sprites (`haze`, `bloom`, `flash` in `night.js`), not a bloom pass, which would draw the screen again. `wide()` caps their size on screen, and each needs its own `customProgramCacheKey` or three.js shares one cap between them all. `day.soft` turns them off when the picture quality has dropped to the bottom two levels.
- A new shader or basic material needs its own night colours, or it will glow in the dark.

## Upside down

`m.turnOver(x, y, z, fn)` draws whatever fn draws the wrong way up. `city.rooms` lists places with an inside; `flip: true` rolls the camera over while the gull is in there and swaps left and right so the thumb still matches the screen. `city.doors` lists openings the game helps you line up with; a sixth entry can be a function that says whether the door is open. The i360 pod is a mover with a hollow `solid: { parts }`, and its `tick` runs the doors and the lift.

## People with a job to do

`people.equip(o, role)` sets up `pram`, `sup` (paddle boarder), `call` or `lick` (ice cream). The first two get a `prop` that `haul` moves with them. Paddle boarders come from `regulars` with a role as the third entry; the rest are picked at random in `spawn`.

## Missions

Each mission is plain data. The comment at the top of `brighton-missions.js` lists every option. The game reports what happens with `jobs.emit(type, details)` in `main.js`, so a new kind of mission usually needs a new `emit` and nothing else. People needed for a mission go in `cast`; costumes are in `WARDROBE` in `people.js`.

A mission added to a rank that people may have finished needs `since: <number>`. Hats already won are kept in `save.hats`.

After changing lifebelts or clocks, fly the run. The current limits are 1.3 to 2 times what a clumsy test player needed.

## Adding a city

Copy `brighton.js`. It exports `groundY`, `rooms`, `doors`, `regulars` (paths that always have people on them), `shore`, `extent`, `beach`, `banks`, `widen`, `windfarm` (leave out if there is none), `fleet`, `winds`, `tours`, `beds`, `flock`, `downs`, `lifts`, `gliders`, `mob`, `glowAt`, `map`, `bounds`, `spawn`, `roads`, `blocks`, `squares`, `paths`, `traffic`, `landmarks` and `scenery`. Each landmark has a nest, a treasure, a one-line joke and a `build` function. The engine expects the sea to the south (+z). Then add a city picker to the title screen.

## Testing

The main loop survives a fault: after three failed frames in a row it drops the mission and puts the gull back on its first perch, with the error in the console. `tick()` itself still throws, so tests see everything.

`window.__g` exposes the game. Set `__g.G.manual = true`, then call `__g.tick(0.03)` and `__g.draw(0.03)` to step it without waiting for real time.
