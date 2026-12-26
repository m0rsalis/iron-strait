# Iron Strait 1985

A real-time strategy game for the browser, for one player or several. NATO and Soviet forces fight over four northern islands, one of them in two kinds of weather, Hohenfeld, a wide open harvest plain, Hudson Point, a high-rise city by day and at dusk, and two maps with a sea worth fighting for, the Skerries and Nordsund, in autumn 1985. You play skirmishes against computer opponents, or with and against other people, in teams of your choice with computer players in the free places.

## Play

Double-click `Play.command`. It builds the game the first time, starts a small server on this Mac and opens your browser. Keep the Terminal window open while you play.

Or from a terminal:

```bash
./Play.command
```

You need [Node.js](https://nodejs.org) 20.19 or newer. The first run downloads the build tools; after that the game works offline.

## How a match works

1. Start with a Generator, then a Supply Depot. The depot comes with a truck that collects from supply dumps.
2. Barracks and Vehicle Works produce your army. The Radar Station turns on the minimap.
3. A building needs power. When demand exceeds supply, production slows and defences and radar shut down.
4. The barracks trains whole squads: eight riflemen, three machine guns, four rangers. One click selects the squad. Engineers capture oil pumps for steady income, and enemy buildings outright. Infantry can garrison houses, barns and churches, and ride in the M113, MT-LB and transport helicopters.
5. The Radar Station, Heliport, Division HQ and Missile Site unlock support powers.
6. Minefields stay hidden from the enemy until an engineer or a watchtower finds them; engineers clear them. Dragon's teeth stop vehicles, a Field Hospital heals infantry and a Fuel Depot earns steadily without trucks.
7. In the city, towers stop direct fire. Howitzers shoot over them, helicopters follow the streets, and infantry upstairs shoot over lower roofs. A building that hides your units, or the spot under the pointer, is cut away.
8. Trenches are drawn like walls: pick Trench or Tank Position in the Guns tab and drag. Infantry and tanks inside are hard to hit. Shells and bombs dig craters that stay, give cover and slow vehicles.
9. A Heliport makes helicopters. An Airport makes planes: each has its stand, flies the one task you give it and comes home to reload. The Airport clears the trees on its site.
10. A Shipyard at the water makes boats, frigates, submarines, big gun ships and landing craft, which carry four vehicles or sixteen soldiers. Submarines are unseen until sonar finds them.
11. Units earn rank by kills. The second rank up makes them elite: they hit 1.6 times as hard, take about half the harm, repair themselves and look the part.
12. You win when the enemy has no buildings and no command truck left.

| Key | Action |
| --- | --- |
| Left-click, drag | Select units |
| Right-click | Move, attack, capture, garrison, board, collect |
| A then click | Attack-move |
| S / G / X | Stop, guard, scatter |
| D | Deploy command truck, unload carrier or building |
| Shift+1…9, 1…9 | Assign and recall groups |
| F / Shift+F | Select army on screen, everywhere |
| Q W E R T Y | Build tabs |
| Trench: drag | Dig a line; right-click it to man it |
| K / L | Repair, sell |
| H / Space | Go to HQ, last alert |
| Arrows, screen edge, wheel, two fingers | Move the view |
| + / − | Game speed |

## Playing together

The window that `Play.command` opens is also the server for every match. Choose Multiplayer, host a game and share the address shown there. At first only this Mac can join; `Open to other computers` on the same screen, or `./Play.command --lan`, lets in others on the local network. macOS may then ask whether Node may accept connections. All players need the same version of the game. Someone who drops out can come back into the running match by opening the page again.

## Not in the game

There is no campaign and there are no saved games.

## Development

```bash
npm run dev
```

```bash
npm test
```

- `src/sim` is the game itself: rules, movement, combat and the computer opponent. It runs without graphics, in fixed steps of 1/20 s.
- `src/render` draws it. The landscape and finished buildings are kept as a picture in tiles (`plate.js`) and only redrawn where something changes; whatever moves is drawn over it every frame. Lamps and smoke are drawn at half size (`air.js`, `lights.js`), flames and muzzle flashes over the finished picture (`flame.js`). `src/ui` holds the menus and controls, `src/audio` the sound.
- `server` runs multiplayer matches: it only passes orders on, and every computer plays the same match from them. That is why nothing in `src/sim` may use random numbers, the clock or trigonometry of the browser.
- `tools` holds the scripts that prepared the models, textures and sounds. They are only needed to change those. The model scripts need `npm install` in `tools/models` first.
- `http://localhost:5185/?dev&min=9&map=3` opens a base after nine minutes of play, for looking at graphics. Add `&q=low` or `&q=ultra` for another quality level.

Credits for models, textures and sounds are in [CREDITS.md](CREDITS.md).
