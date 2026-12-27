// How soldiers leave a helicopter, and the double click that sends them out.
import test from 'node:test'; import assert from 'node:assert/strict';
import { MAPS } from '../src/sim/map.js'; import { World } from '../src/sim/world.js';
const mk = (id = 'varnholm') => { const w = new World({ map: MAPS.find((m) => m.id === id), seed: 3, credits: 9999, players: [0, 1].map((i) => ({ faction: i, team: i, level: null })) }); for (const p of w.players) p.seen.fill(1); return w; };
const load = (w, type, p, n, alt) => { const s = w.players[p].start, c = w.freeNear(s.x * .7, s.z * .7, 'jeep'), h = w.addUnit(type, p, c.x, c.z, { alt }), men = []; for (let i = 0; i < n; i++) { const u = w.addUnit('rifle', p, c.x + 6, c.z + i); assert.ok(w.board(u, h)); men.push(u); } w.step(); return [h, men]; };
for (const [type, p] of [['lift', 0], ['lift', 1], ['heli', 1]]) test(`${type} of side ${p}: eight soldiers slide down while it hangs low, and it waits for the last one`, () => {
  const w = mk(), [h, men] = load(w, type, p, 8, 13), far = w.freeNear(0, 0, 'jeep'); w.command(p, [h.id], { t: 'unload' }); w.command(p, [h.id], { t: 'move', x: far.x, z: far.z, queue: true });
  const on = new Map(), top = new Map(); let low = 99, left = 0, side = new Set(); const t0 = w.time;
  while (w.time < t0 + 14 && !left) { w.step(); if (h.cargo.length || men.some((u) => u.drop > 0)) low = Math.min(low, h.alt); for (const u of men) if (!u.inside) { if (u.drop > 0) { if (!on.has(u)) { on.set(u, w.time); top.set(u, u.drop); side.add(Math.sign((u.x - h.x) * Math.cos(h.hd) - (u.z - h.z) * Math.sin(h.hd))); } assert.ok(u.roped, 'on a rope'); } else if (typeof on.get(u) === 'number' && !u.lt) { u.lt = w.time - on.get(u); assert.ok(!u.roped); assert.ok(Math.abs(u.y - w.h(u.x, u.z)) < .05, 'stands on the ground'); } } if (h.path) { left = w.time; assert.ok(men.every((u) => !u.inside && !(u.drop > 0)), 'nobody is still on the rope when it leaves'); } }
  assert.ok(left, 'it goes on to its next order'); assert.equal(on.size, 8); assert.ok([...top.values()].every((d) => d > 5), 'from up there: ' + [...top.values()].map((d) => d.toFixed(1))); assert.ok(men.every((u) => u.lt > .8), 'it takes a second: ' + men.map((u) => u.lt?.toFixed(2))); assert.ok(low > 6, 'it never lands: ' + low); assert.equal(side.size, 2, 'both sides'); assert.ok(left - t0 < 8, 'quick enough: ' + (left - t0));
});
test('a helicopter that stands on the ground opens its doors, nobody needs a rope', () => {
  const w = mk(), [h, men] = load(w, 'lift', 0, 8, .25); w.command(0, [h.id], { t: 'unload' }); let roped = 0; const t0 = w.time; while (w.time < t0 + 6) { w.step(); roped += men.some((u) => u.roped || u.drop > 0) ? 1 : 0; } assert.equal(roped, 0); assert.ok(men.every((u) => !u.inside));
});
// the mouse: only what was selected before the first of the two clicks lets its people out
const { Input } = await import('../src/ui/input.js'); const click = (I, t) => { I.press = { x: 0, y: 0, b: 0 }; I.pickd = t; I.up({ shiftKey: false }); };
const desk = () => { const w = mk(), acts = [], I = Object.create(Input.prototype); const [car, men] = load(w, 'apc', 0, 3, 0); Object.assign(I, { ids: new Set(), box: null, box0: null, mode: null, keys: new Set(), marks: [], groups: {}, pick: () => I.pickd, onScreen: () => true, g: { world: w, me: w.players[0], eng: { ground: () => ({ x: 0, z: 0 }) }, audio: { ack() {}, click() {} }, hud: {}, act: (a) => { acts.push(a); return true; } } }); return { w, I, acts, car, men, dbl: (t) => { click(I, t); click(I, t); I.dbl({ clientX: 0, clientY: 0 }); I.clickT = -1e9; } }; };
test('a double click on a selected carrier lets its soldiers out; on one that is not selected it selects all of its kind', () => {
  const { w, I, acts, car, dbl } = desk(), other = w.addUnit('apc', 0, car.x + 9, car.z), empty = w.addUnit('apc', 0, car.x + 18, car.z); dbl(car); assert.equal(acts.length, 0, 'not selected before'); assert.deepEqual([...I.ids].sort(), [car.id, other.id, empty.id].sort());
  assert.ok(I.holds(car)); assert.ok(!I.holds(other), 'nobody inside'); dbl(car); assert.deepEqual(acts, [['order', [car.id], { t: 'unload' }]]); dbl(other); assert.equal(acts.length, 1); w.command(0, [car.id], acts[0][2]); for (let i = 0; i < 60; i++) w.step(); assert.equal(car.cargo.length, 0); assert.ok(!I.holds(car));
});
test('a double click on a selected house with soldiers in it empties it', () => {
  const { w, I, acts, dbl } = desk(), b = w.blds.find((q) => q.d.slots) || w.blds[0]; b.p = 0; b.inside = [77]; dbl(b); assert.equal(acts.length, 0); dbl(b); assert.deepEqual(acts, [['out', b.id]]); b.p = 1; assert.ok(!I.holds(b), 'not somebody else\'s');
});
