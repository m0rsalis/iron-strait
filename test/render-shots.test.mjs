// A shot is drawn from where the unit is, whatever its turret remembers.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/render/entities.js', import.meta.url), 'utf8'), line = src.split('\n').find((l) => l.startsWith('  muzzle(e, out, wid, to)')), muzzle = new Function('return {' + line.trim() + '}.muzzle')();
const V = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } }), at = (e, from, ents = new Map()) => { const v = muzzle.call({ w: { ents }, barrel: () => V(...from) }, e, V(0, 0, 0), 'gun', null); return Math.hypot(v.x - e.x, v.z - e.z); };
test('the barrel of a tank that drove on out of sight, or of a post nobody has seen, is not where it was last drawn', () => {
  const tank = { kind: 'u', x: 100, y: 0, z: 40, tur: 1, inside: 0, d: { r: 2.5 } }; assert.ok(at(tank, [102, 2, 44]) > 4 && at(tank, [102, 2, 44]) < 5, 'a true barrel is left alone'); assert.ok(at(tank, [10, 2, 10]) < 4, 'it shoots from across the map');
  const post = { kind: 'b', x: 40, y: 0, z: 60, tur: 0, inside: [], d: { w: 2, h: 2 } }; assert.ok(at(post, [0, 0, 0]) < 4); const house = { kind: 'b', id: 7, x: 200, y: 0, z: 0, inside: [3], d: { w: 3, h: 2 } }, man = { kind: 'u', x: 0, y: 0, z: 0, inside: 7, tur: 0, d: { r: .7 } }; assert.ok(Math.abs(at(man, [204, 2, 0], new Map([[7, house]])) - 204) < 1, 'from the window of the house he is in');
});
