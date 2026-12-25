# Iron Strait 1985

A single-player real-time strategy game for the browser. NATO and Soviet forces fight over four northern islands, one of them in two kinds of weather, Hohenfeld, a wide open harvest plain, and Hudson Point, a high-rise city by day and at dusk, in autumn 1985. You play skirmishes against one to three computer opponents.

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
4. Engineers capture oil pumps for steady income, and enemy buildings outright. Infantry can garrison houses, barns and churches, and ride in the M113, MT-LB and transport helicopters.
5. The Radar Station, Airbase, Division HQ and Missile Site unlock support powers.
6. Minefields stay hidden from the enemy until an engineer or a watchtower finds them; engineers clear them. Dragon's teeth stop vehicles, a Field Hospital heals infantry and a Fuel Depot earns steadily without trucks.
7. In the city, towers stop direct fire. Howitzers shoot over them, helicopters follow the streets, and infantry upstairs shoot over lower roofs. A building that hides your units, or the spot under the pointer, is cut away.
8. You win when the enemy has no buildings and no command truck left.

| Key | Action |
| --- | --- |
| Left-click, drag | Select units |
| Right-click | Move, attack, capture, garrison, board, collect |
| A then click | Attack-move |
| S / G / X | Stop, guard, scatter |
| D | Deploy command truck, unload carrier or building |
| Shift+1…9, 1…9 | Assign and recall groups |
| F / Shift+F | Select army on screen, everywhere |
| Q W E R T | Build tabs |
| K / L | Repair, sell |
| H / Space | Go to HQ, last alert |
| Arrows, screen edge, two fingers | Move the view |
| Wheel, pinch | Zoom |
| + / − | Game speed |

## Not in the game

There is no campaign, multiplayer, saved games, walls or navy.

## Development

```bash
npm run dev
```

```bash
npm test
```

- `src/sim` is the game itself: rules, movement, combat and the computer opponent. It runs without graphics, in fixed steps of 1/20 s.
- `src/render` draws it. `src/ui` holds the menus and controls, `src/audio` the sound.
- `tools` holds the scripts that prepared the models, textures and sounds. They are only needed to change those. The model scripts need `npm install` in `tools/models` first.
- `http://localhost:5185/?dev&min=9&map=3` opens a base after nine minutes of play, for looking at graphics. Add `&q=low` or `&q=ultra` for another quality level.

Credits for models, textures and sounds are in [CREDITS.md](CREDITS.md).
