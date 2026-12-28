// Everything that can be destroyed leaves a wreck. An error here is swallowed in a match (game.js, events) and all one sees is a vehicle that is suddenly gone; behind the menu it stopped the camera.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { Entities } from '../src/render/entities.js'; import { model } from '../src/render/models.js'; import { setReal } from '../src/render/real.js'; import { UNITS, mayHave } from '../src/sim/data.js'; import { readFileSync } from 'node:fs';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
test('every vehicle, ship and aircraft of every army leaves a wreck with a place for each of its parts', () => {
  let n = 0; const loose = new Set();
  for (const [type, d] of Object.entries(UNITS)) for (let f = 0; f < 8; f++) {
    if (d.cls === 'inf' || !mayHave(d, { faction: f & 1, nat: f >> 1 })) continue; const m = model(type, f), M = new THREE.Matrix4().makeRotationY(1).setPosition(7, 2, 9), s = { M, tM: M.clone(), hd: 1, x: 7, y: 2, z: 9 }, me = Object.assign(Object.create(Entities.prototype), { st: new Map([[1, s]]), facOf: () => f, color: () => new THREE.Color(1, 1, 1), wrecks: [], corpses: [], ruins: [] });
    const wr = me.die({ id: 1, type, d, kind: 'u', shown: true, x: 7, px: 7, z: 9, pz: 9, y: 2, r: d.r }); assert.ok(wr, `${type} of army ${f} is simply gone`); assert.equal(wr.parts.length, m.parts.length); n++; for (const [i, p] of m.parts.entries()) { if (p.spin && !p.pivot) loose.add(p.spin); assert.ok(wr.parts[i].M.elements.every(Number.isFinite), `${type} ${f} part ${i}`); assert.notEqual(wr.parts[i].M, s.M, 'a wreck flies apart: every part needs a place of its own'); }
  }
  assert.ok(n > 100, n + ' kinds'); assert.ok(loose.has('bay') && loose.has('scope'), 'and among them those with parts that turn about nothing: ' + [...loose]);
});
