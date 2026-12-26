# Blast simulator

Makes the pictures behind the explosions (`public/fx/<kind>_a.jpg`, `<kind>_b.jpg`), which `src/render/shell.js` plays in the game. The kinds: `how` (a heavy shell), `bomb`, `fuelA` and `fuelB` (burning fuel: vehicles, aircraft, ships), `fall` (dust of a collapsing building), `water`.

- `sim.js` moves air on a grid in three dimensions and throws 16 million grains of earth, soot and dust through it, then lights and draws them.
- `shells.js` says what is thrown where: jets of earth, the hot cloud, dust off the ground, small bursts around it.
- `src/render/sheet.js` holds the layout of the pictures and is shared with the game.

It needs a browser with WebGPU. Serve the root of the repository, then open:

- `tools/blast/index.html?kind=bomb&name=look&ts=.05,.2,.6,2&n=2000000` for a quick look at a few moments,
- `tools/blast/index.html?bake=bomb` for the whole set of one kind (about a minute on an Apple M3).

The page sends its pictures by `POST` to `http://127.0.0.1:5199/<name>`; anything that stores the body under that name will do.
