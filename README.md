# Gully Raid

You are a Brighton seagull. Nick things, take them to nests, claim all 23 landmarks from Brighton Marina to Hove Lagoon, and out to sea. There are 49 missions in five ranks, 18 working rides on the Palace Pier, open-top tour buses to rob, starlings to fly with, paragliders over Devil's Dyke, a survival mode where people throw things back, eight different screams, an Upside Down House you can fly into, and Rampion wind farm turning on the horizon.

Plain web files, no build step. Everything the game needs is in `public/`. After the first visit it runs with no internet.

## Put it on your phone or tablet

1. Make a new private GitHub repository called `gullie-trip`. From this folder:

   ```
   git init -b main && git add . && git commit -m "Gully Raid"
   git remote add origin https://github.com/YOUR-NAME/gullie-trip.git
   git push -u origin main
   ```

2. In the Cloudflare dashboard, open **Workers & Pages**, create a new application and import that repository.
3. Name it `gullie-trip` (it must match `wrangler.jsonc`). Leave the build command empty and the deploy command as `npx wrangler deploy`. Deploy.
4. Open the `workers.dev` address in Chrome on the phone or tablet. Wait for "Saved on this device" on the title screen.
5. Chrome menu, **Add to Home screen**, **Install**.

Do steps 4 and 5 on each device. Unzipping it on the device is not enough: Chrome will not run the game from local files. Progress is saved on each device separately.

After that, every push to `main` goes live. Each device picks up new files the next time you open the game online. The version number on the start screen shows which one it has.

To run it without GitHub: `npx wrangler deploy` from this folder.
To run it on your computer: `npx wrangler dev`, then open the address it prints.

The Cloudflare address is public to anyone who has it. To lock it to yourself, put Cloudflare Access in front, but check that offline play still works afterwards.

## Controls

| | Phone | Keyboard |
|---|---|---|
| Steer | Left thumb | WASD or arrows |
| Climb, take off | Hold Flap | Space |
| Swoop | Hold Dive | Shift |
| Scream | Tap Scream. Hold it to pick which one | Q, or 1 to 8 to pick (0 for a lucky dip) |
| Splat | Splat | F |
| Eat food you are carrying (speed boost) | Eat | E |
| Ride something on the pier | Land on a seat. Flap to hop off | The same |
| Drive a dodgem, spin a teacup | Left thumb | WASD or arrows |
| Look round | Drag the right side | Mouse drag |
| Map and sights, or jump straight to one | Tap the small map | M |
| Missions | Tap the mission strip | J |

On the installed version, Gull & settings also has "Scream with your own voice" and "Shake phone for earthquakes".

## Screams

| Scream | What it does |
|---|---|
| Classic | People drop things and run |
| Cackle | Sets everyone off laughing. Nobody minds what you nick |
| Opera | Hats, wigs, shades and umbrellas go flying. So do windows |
| Foghorn | Blows people off their feet, and you backwards |
| Car alarm | Sets off every car in the street. The patrol goes to look |
| Dial-up | Phones and cameras leap out of hands. Everyone else freezes |
| Ice cream | People come running and crowd round |
| Death metal | Scares off the patrol and the hawk. Some people love it |

To add one, copy a block in `public/js/engine/screams.js`: a sound and what it does.

## Who to rob

Most people carry something. Some are busier than others:

- **Paddle boarders**, just off the beach. Take the paddle
- **Prams.** Take the dummy, the teddy or the milk. The baby stays, and lets everyone know
- **People on the phone**, mid-call
- **People eating ice cream** or candy floss

## The i360

The pod waits at the bottom with its door open, on the beach side. Walk in up the ramp and it takes you to the top in 15 seconds. The door opens up there too: fly out, or stay for the ride down.

## On the pier

Gallopers, Air Race, Fantasia, Dragon Fly, Cup 'n' Saucer, Helter Skelter, i220, Galaxia, Air Balloons, Horror Hotel, Sky Surge, Pirate Boat, Dodgems, Twister, Turbo Coaster, Wild River, Waltzer, Crazy Mouse.

## Missions

Finish any four in a rank to open the next. Finish them all to win that rank's hat.

| Rank | Missions |
|---|---|
| Fledgling | Chip tax, Bombs away, Floor show, Primal scream, Pier pressure, Something borrowed, All the fun |
| Menace | Wig out, Greedy, Fare dodger, Hove actually, Hen don't, Room with a view, Going viral, Up the creek, Like taking candy, Vocal range, Loop the loop |
| Local nuisance | Room service, Under cover, Walk the plank, Top deck, Dome run, The full Hove, Unforced error, You're breaking up, Road rage, Breaking and exiting |
| Most wanted | Contempt of council, Chain of office, Hawkward, Rush hour, Corkscrew, Evensong |
| Legend | End to end, Splat bingo, Magpie, Property ladder, Lie low, The long flight |

Lifebelt runs can be flown again to beat your best time. To add a mission, copy one in `public/js/cities/brighton-missions.js`. The top of that file explains the options.

## Next

- [ ] Hatchling story: hatch on a roof, get fed, wing exercises, first flight. Unlocks the open city.
- [ ] More cities. Each one is a single file in `public/js/cities/`.
- [ ] Rival gull gang with its own nests to raid.
- [ ] Day to night, with the pier lit up.

## Credits

three.js (MIT), Rapier physics (Apache 2.0). Fonts: Shrikhand and Barlow Semi Condensed (SIL Open Font License). Buildings, characters, sounds and music are all made in code.
