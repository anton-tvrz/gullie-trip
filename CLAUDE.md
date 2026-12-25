# Gull Trip: notes for Claude Code

Browser game for one phone: a Pixel 10, Chrome, installed to the home screen, offline. No build step and no npm packages. Keep it that way unless Anton asks.

## Layout

- `public/js/main.js`: rules, controls, camera, HUD, map, saving
- `public/js/engine/`: reusable parts. `mesher` (draws low-poly shapes), `world` (houses, sea, sky, traffic, textures), `physics` (Rapier), `gull` (look and flight), `people` (crowd, patrol, ragdolls), `loot`, `effects`, `audio`, `rides` (fairground rides, tracks, seats), `screams` (what each scream sounds like and does)
- `public/js/engine/missions.js`: runs the missions. It knows nothing about Brighton
- `public/js/cities/`: one file per city, listed in `index.js`, plus that city's missions (`brighton-missions.js`). Brighton also has `brighton-pier.js` (the pier and its rides) and `brighton-house.js` (the Upside Down House)
- `public/sw.js`: offline copy. **A new file must be added to `FILES` here.** Change `CACHE` when anything in `vendor`, `fonts` or `icons` changes.

## Rules

- Raise `VERSION` (and `DATE`) at the top of `main.js` with every push. It is on the start screen, so Anton can see whether a phone or tablet has updated.
- Renderer is WebGL2 (`WebGLRenderer`). Do not switch to WebGPU: it was unreliable on the Pixel 10's PowerVR graphics chip when last checked.
- Static scenery goes through `Mesher`, so it is merged. Stay under about 330 draw calls and 400,000 triangles in the worst view. Scenery more than 880 m away is hidden, so keep `fog` far at about 1000.
- x runs west to east, z north to south (sea is +z), y is up, metres.
- Moving platforms: the gull is stuck to them by hand in `gull.js`. Rapier's character controller adds platform speed only some of the time.
- `groundY` (what people walk on), `beach` and `banks` (what the physics uses) and the drawn ground in `scenery` must agree. Change all of them together.
- Never rename landmark or mission `id`s. Saves use them.
- No real shop names, brands or logos. Place names are fine.

## Rides

`ctx.ride({ id, name, x, y, z, r, h, cam }, ride => { ... return (dt, t) => { ... } })` in a landmark's `build`. Inside, `ride.part(parent, x, y, z, draw)` makes a moving part and `ride.seat(part, x, y, z, options)` gives the gull somewhere to land. One ride is one skinned mesh, so it is one draw call however many parts it has. Everything still goes through `m` as scenery. `Track` and `Lap` do coasters: a lap is worked out once at load, then every car reads its place from it.

Seat options: `chase` (camera follows the direction of travel), `steer` (the stick works the ride), `spin` (the stick spins this car). `cam.yaw: 'in'` films from outside looking at the middle.

## Upside down

`m.turnOver(x, y, z, fn)` draws whatever fn draws the wrong way up. `city.rooms` lists places with an inside; `flip: true` rolls the camera over while the gull is in there and swaps left and right so the thumb still matches the screen. `city.doors` lists openings the game helps you line up with.

## People with a job to do

`people.equip(o, role)` sets up `pram`, `sup` (paddle boarder), `call` or `lick` (ice cream). The first two get a `prop` that `haul` moves with them. Paddle boarders come from `regulars` with a role as the third entry; the rest are picked at random in `spawn`.

## Missions

Each mission is plain data. The comment at the top of `brighton-missions.js` lists every option. The game reports what happens with `jobs.emit(type, details)` in `main.js`, so a new kind of mission usually needs a new `emit` and nothing else. People needed for a mission go in `cast`; costumes are in `WARDROBE` in `people.js`.

A mission added to a rank that people may have finished needs `since: <number>`. Hats already won are kept in `save.hats`.

After changing lifebelts or clocks, fly the run. The current limits are 1.3 to 2 times what a clumsy test player needed.

## Adding a city

Copy `brighton.js`. It exports `groundY`, `rooms`, `doors`, `regulars` (paths that always have people on them), `shore`, `extent`, `beach`, `banks`, `widen`, `windfarm` (leave out if there is none), `map`, `bounds`, `spawn`, `roads`, `blocks`, `squares`, `paths`, `traffic`, `landmarks` and `scenery`. Each landmark has a nest, a treasure, a one-line joke and a `build` function. The engine expects the sea to the south (+z). Then add a city picker to the title screen.

## Testing

The main loop survives a fault: after three failed frames in a row it drops the mission and puts the gull back on its first perch, with the error in the console. `tick()` itself still throws, so tests see everything.

`window.__g` exposes the game. Set `__g.G.manual = true`, then call `__g.tick(0.03)` and `__g.draw(0.03)` to step it without waiting for real time.
