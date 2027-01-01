# Model tools

How a downloaded original becomes a game model that keeps its detail. `ORIG` is a folder with the originals (`obja/<id>.glb`, `fg/<name>.glb`), `HI` and `OUT` are working folders outside the project.

1. `HI=1 node --max-old-space-size=7000 cook.mjs ORIG HI tank0` lines the original up, cuts it into moving parts and writes it out in full detail. The recipe for each model is in `recipes.mjs`. The M113 and M901 have no download: `Blender -b --factory-startup -noaudio -P m113.py -- ORIG/obja` writes them. The DANA, the TOS-1, the Bergepanzer and the two guns in the howitzer pits have none either: `Blender -b --factory-startup -noaudio -P special.py -- HI [name ...]` writes them ready for step 3. Both scripts share the shapes and paints in `mkit.py`.
2. `node low.mjs HI tank0` thins it out without moving any surface more than a few millimetres.
3. `Blender -b --factory-startup -noaudio -P hero.py -- HI OUT tank0` removes what is never seen and bakes colour, relief, shading in gaps, worn edges and roughness.
   Aeroplanes take one step more here: `node skin.mjs OUT f16 mig29 ...` paints the baked skin with the scheme of 1985, wear, soot and the places that take the owner's colour (in magenta). Run it again after every bake. A plane that is packed already and has no source at hand is painted with `node respray.mjs ../../public/models WORK plane0`; the mesh stays as it is.
4. `node packhero.mjs OUT ../../public/models` packs every finished model into `hero.json`, `hero.bin` and `skins/h*.webp`. The camera stays at one distance, so a packed model holds only the version made for it (at most 3.5 cm off, under a pixel) and a lighter one for shadows. The full detail is not kept: to change what is dropped, pack again from step 3. Models that are not in OUT stay as they are in the pack; `DROP=name,name` takes some out. `here: 1` in a recipe keeps the model's own origin, for guns and turrets that turn on a mount.

Turret pivots, muzzle positions and stowage are in `src/render/real.js`, table `T`. Models without a `hero` entry in their recipe still use the older route (`cook.mjs` without `HI=1`, `bake.mjs`, `pack.mjs`).

5. `node prune.mjs ../../public/models` takes the older versions of converted models, and the skins only they used, out of `real.json` and `real.bin`.

## Nordic models

`src/render/nordic.js` puts the third side together from two kinds of models. Scans take the steps above. The hand-built vehicles, planes and ships are in `nordic/`: `node nordic/export.mjs HI [name ...]` writes the vehicles, planes and guns in the form of step 1, and notes in `src/render/nordicmarks.js` where the owner's colour, flags and aerials go; go on with step 2. The hand-built ships are in `nordic/ships.mjs` and take the steps for buildings below, with `NORDIC=1` set for `bld.mjs`.

- `clean` in `skin.mjs` takes foreign numbers, stars and museum paint off a scan and leaves the rest of its skin alone.
- What a plane shows of the owner's colour is magenta in its skin. The game replaces it only where the recipe gives the paint the kind `raw`; with any other kind the magenta stays, or nothing shows at all.
- `gain` in a recipe works in step 1, so a change needs a new bake.
- Everything of this side is in files of its own, `hero_n.*`, `bld_n.*`, `skins/hn*` and `skins/bn*`, which the game loads only for a match in which it takes part. Set `SET=_n` for `packhero.mjs` and `packbld.mjs`, or the models end up with the others and everybody waits for them.
- Its buildings are in `north.mjs`. 2 is the number of the side: `node bld.mjs BLD hq2 dome`.

## Buildings

Buildings are written as code, not downloaded. Their surfaces are tiled photographs chosen at run time, so walls and roofs stay sharp. Only the shading in corners and the worn edges are baked.

1. `node bld.mjs BLD hq0 factory1` writes the named buildings (all of them without names). 0 is NATO, 1 is Soviet.
2. `Blender -b --factory-startup -noaudio -P bldbake.py -- BLD hq0 factory1` removes what is never seen and bakes the shading. A change of colour or surface alone does not need this step.
3. `node packbld.mjs BLD ../../public/models` packs them into `bld.json`, `bld.bin` and `skins/b*.webp`. Buildings that are already packed and not in `BLD` stay as they are. Step 1 also notes where fans, vents and chimneys are, so that the game can turn them and let them smoke; for a change of those alone, steps 1 and 3 are enough.
4. `node tex.mjs DOWNLOADS ../../public/tex 512 name...` prepares a new surface from Poly Haven. Ground surfaces use 1536 in place of 512. `concrete_floor_damaged_01` is used for both, so keep it at 1536.

Trenches, pits and strongpoints are in `dug.mjs`; ships, submarines and planes in `ships.mjs`; what each side builds in its own way, the shipyards included, in `sides.mjs`; the decks, stairs, vessels and pipes of the generator, fuel depot, vehicle works and supply depot in `plant.mjs`; the control tower, runway and hangars in `field.mjs`. All are part of `bld.mjs` and take the same steps. `DROP=name node packbld.mjs …` leaves a packed model out. Do not lay one large sheet closely over another: what is underneath bakes black, also around the edges. `bases.mjs` does the same for the military buildings (headquarters, barracks, radar, workshops, hospital, airport, shipyard): stairs in towers, lattice masts, nets, generators. What people and the war leave on the houses of the maps (sheds, washing lines, holed and patched roofs, aerials, signs, scaffolding) is in `lived.mjs`.

To drop old models that a building replaces, name them: `node prune.mjs ../../public/models hq depot`.

`more.py` holds shapes drawn by hand like those in `special.py`: the missile trucks, the missile defence, and one sheet per side with the repair vehicle, the ambulance and the mine layer standing side by side. Several vehicles on one sheet share its pictures, which saves graphics memory; `split` in `recipes.mjs` says where one ends and the next begins.
