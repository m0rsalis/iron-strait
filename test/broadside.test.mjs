// How ships fight and how they lie in the water: a side to the target, missiles out of the Kirov, and the heavier the hull, the less the sea moves it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { UNITS, seenAs } from '../src/sim/data.js'; import { calm } from '../src/render/swell.js';
const DEG = 180 / Math.PI, turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * DEG;
const sea = () => { const w = new World({ map: MAPS[0], seed: 5, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, team: i, level: null, name: 'p' + i, start: i })) }); return { w, put: (t, p, x, z, hd) => { const u = w.addUnit(t, p, x - 242, z - 242); u.hd = u.phd = hd; u.hp = u.mhp = 1e6; return u; } }; };
const run = (w, s) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; } };
test('a big ship that lies still turns its nearer side to what it shoots at', () => {
  for (const side of [-1, 1]) { const { w, put } = sea(), t = put('cruiser', 1, 16, -8, 0), a = put('cruiser', 0, -40, 26, 0), at = Math.atan2(t.x - a.x, t.z - a.z); a.hd = a.phd = at + side * .3; run(w, 14); const off = Math.atan2(Math.sin(a.hd - at), Math.cos(a.hd - at)) * DEG;
    assert.ok(Math.abs(off) > 60 && Math.abs(off) < 95, `${off.toFixed(0)} degrees off the target`); assert.equal(Math.sign(off), side, 'the nearer side'); }
});
test('it does not turn while it has nothing to shoot at, and small boats never do', () => {
  const { w, put } = sea(), a = put('cruiser', 0, -40, 26, .4); run(w, 8); assert.ok(turn(a.hd, .4) < 3); for (const [t, d] of Object.entries(UNITS)) if (d.cls === 'ship') assert.equal(!!d.broad, t === 'cruiser' || t === 'frigate', t);
});
test('the cruisers of all four eastern armies send missiles, the battleships shells', () => {
  for (let army = 0; army < 8; army++) { assert.equal(seenAs('navy', army), army & 1 ? 'granit' : 'navy', 'army ' + army); assert.equal(seenAs('gun76', army), 'gun76'); }
});
test('the sea throws a boat about and hardly moves a battleship', () => { assert.equal(calm(5), 1); assert.ok(calm(21.5) < .2, calm(21.5)); for (let h = 5, l = 2; h < 26; h++) { assert.ok(calm(h) <= l); l = calm(h); } });
