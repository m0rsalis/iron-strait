// What was reported on 29 December: the arrival that was gone at the touch of a key, buildings that were put down by turning them, towers that swayed, grey nights, the name of the music
import test from 'node:test'; import assert from 'node:assert/strict';
import { Input, skips } from '../src/ui/input.js'; import { playing } from '../src/ui/jukebox.js'; import { Music } from '../src/audio/music.js';
import { blank } from '../src/render/terrain.js'; import { LOOK, otherLook } from '../src/render/engine.js';
globalThis.document ??= { activeElement: null };
const at = (x, y) => ({ clientX: x, clientY: y, button: 0, target: null, preventDefault() {} });
const mouse = (type, free = true) => { const did = [], i = Object.create(Input.prototype); Object.assign(i, { ids: new Set(), marks: [], m: { x: 0, y: 0 }, keys: new Set(), mode: { k: 'place', type }, press: null, g: { paused: false, me: { id: 0 }, act: (c) => { did.push(c); return true; }, audio: { start() {}, ack() {}, say() {}, click() {} }, hud: { msg() {} }, eng: { ground: (x, y) => ({ x, z: y }), flat: (x, y) => ({ x, z: y }), showGhost() {} }, world: { players: [{}], canPlace: () => free, cellOk: () => free, blds: [], units: [] } } }); return { i, did }; };

test('a key that means something else does not end the arrival', () => {
  const k = (code, o) => skips({ type: 'keydown', code, ...o }); for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'Digit1', 'ShiftLeft', 'KeyP']) assert.ok(!k(c), c); for (const c of ['Escape', 'Enter', 'Space']) assert.ok(k(c), c); assert.ok(!k('Space', { repeat: true }), 'held since the menu'); assert.ok(skips({ type: 'click' }), 'the button');
});
test('turning a building does not put it down, the next click does, where it was shown', () => {
  const { i, did } = mouse('runway'); i.down(at(0, 0)); i.move(at(40, 4)); const c = i.spot(i.mode); assert.equal(c.f, 1); i.up(at(40, 4)); assert.deepEqual(did, []); assert.equal(i.mode.k, 'place'); assert.deepEqual(i.spot(i.mode), c, 'it waits where it was turned');
  i.move(at(41, 5)); assert.deepEqual(i.spot(i.mode), c, 'a hand that trembles changes nothing'); i.down(at(41, 5)); i.up(at(41, 5)); assert.deepEqual(did, [['place', 'runway', c.cx, c.cz, 1]]); assert.equal(i.mode, null);
});
test('after turning it can be turned again, or taken somewhere else', () => {
  const { i, did } = mouse('runway'); i.down(at(0, 0)); i.move(at(40, 4)); const c = i.spot(i.mode); i.up(at(40, 4)); i.down(at(40, 4)); i.move(at(2, -50)); assert.equal(i.spot(i.mode).f, 2); i.up(at(2, -50)); assert.deepEqual(did, []);
  i.move(at(90, 60)); const d = i.spot(i.mode); assert.equal(d.f, 2, 'it keeps its side'); assert.notDeepEqual([d.cx, d.cz], [c.cx, c.cz]); i.down(at(90, 60)); i.up(at(90, 60)); assert.deepEqual(did, [['place', 'runway', d.cx, d.cz, 2]]);
});
test('a plain click still builds at once, also when the mouse slips a little', () => { for (const [x, y] of [[0, 0], [2, 1]]) { const { i, did } = mouse('power'); i.down(at(0, 0)); i.move(at(x, y)); i.up(at(x, y)); assert.equal(did.length, 1); assert.equal(did[0][4], 0); } });
test('nothing sways where a building stands, and the wood beside it still does', () => {
  const n = 512, d = new Uint8Array(n * n).fill(255), size = 300, b = { x: 20, z: -30, d: { w: 4, h: 3 } }, v = (x, z) => d[Math.floor((z + size / 2) * n / size) * n + Math.floor((x + size / 2) * n / size)]; blank(d, n, b, size);
  for (const [x, z] of [[20, -30], [27.8, -30], [12.2, -30], [20, -24.2], [20, -35.8], [27.8, -24.2]]) assert.equal(v(x, z), 0, `${x} ${z}`); for (const [x, z] of [[31, -30], [9, -30], [20, -21], [20, -39]]) assert.equal(v(x, z), 255, `${x} ${z}`); blank(d, n, { ...b, x: 149, z: 149 }, size); assert.equal(d.length, n * n);
});
test('pale ground gets less of the moon, or the night there is grey', () => {
  const N = (t) => otherLook(t, LOOK[t], false), g = N('summer'); for (const t of ['desert', 'dust', 'steppe', 'winter', 'firstsnow']) { assert.ok(N(t).int < g.int * .75, t); assert.ok(N(t).env < g.env * .7, t); } for (const t of ['desert', 'dust', 'steppe', 'winter', 'firstsnow']) assert.ok(N(t).int < 1.95 && N(t).env < .42, `${t} turns grey: ${N(t).int} ${N(t).env}`); assert.ok(g.int < 3.2 && g.env < .9); /* raised on 29 Dec: below this, water and soldiers were lost in the dark */
});
test('the menu says what is playing, and what was on before', () => {
  assert.equal(playing(null), 'No music is playing'); const s = Object.create(Music.prototype); assert.equal(s.sleeve(), null); Object.assign(s, { held: null, c: { currentTime: 71 }, index: { tracks: { a: { title: 'Able Archer', sec: 85 } } }, deck: { n: 'a', T: { sec: 85 }, t0: 10 }, before: 'Dead Hand' });
  assert.equal(playing(s.sleeve()), 'Now playing: Able Archer, 1:01 of 1:25. Before it: Dead Hand'); s.before = ''; assert.equal(playing(s.sleeve()), 'Now playing: Able Archer, 1:01 of 1:25');
});
