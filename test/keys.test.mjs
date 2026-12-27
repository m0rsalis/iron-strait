import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { PAN } from '../src/ui/input.js';
const src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), P = (...k) => PAN(new Set(k)).map((v) => v + 0);
test('W A S D move the view like the arrows, and not twice as fast together', () => { assert.deepEqual([P('KeyW'), P('KeyA'), P('KeyS'), P('KeyD'), P()], [[0, -1], [-1, 0], [0, 1], [1, 0], [0, 0]]); assert.deepEqual([P('ArrowUp'), P('ArrowLeft'), P('ArrowDown'), P('ArrowRight')], [[0, -1], [-1, 0], [0, 1], [1, 0]]); assert.deepEqual(P('KeyW', 'ArrowUp', 'KeyD'), [1, -1]); assert.deepEqual(P('KeyA', 'KeyD'), [0, 0]); });
test('no command shares a key with the camera or with another command, and the buttons name the right ones', () => {
  const s = src('ui/input.js'), key = s.slice(s.indexOf('  key(e) {'), s.indexOf('  follow(dt)')), used = [...key.matchAll(/case '(\w+)'/g)].map((m) => m[1]).concat([...key.match(/const T = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map((m) => m[1]));
  assert.ok(used.length > 14); assert.equal(new Set(used).size, used.length); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) assert.ok(!used.includes(k), k);
  const h = src('ui/hud.js'), named = [...h.matchAll(/cmd\('[\w-]+', '(\w)'/g)].map((m) => 'Key' + m[1]).concat([...h.match(/const TAB = (.*?);\n/)[1].matchAll(/'(\w+)'\]/g)].map((m) => m[1].length > 1 ? m[1] : 'Key' + m[1])); assert.ok(named.length >= 13, String(named)); for (const k of named) assert.ok(used.includes(k), `${k} is on a button and does nothing`);
});
import { Input } from '../src/ui/input.js';
// the mouse without a page: only what the methods below look at
const mouse = (us = [], extra = {}) => { const did = [], g = { x: 0, z: 0 }, i = Object.create(Input.prototype); Object.assign(i, { ids: new Set(), marks: [], m: { x: 0, y: 0 }, keys: new Set(), mode: null, press: null, g: { paused: false, me: { id: 0 }, act: (c) => { did.push(c); return true; }, audio: { start() {}, ack() {}, say() {}, click() {} }, hud: { msg() {} }, eng: { ground: (x, y) => ({ x, z: y }), flat: (x, y) => ({ x, z: y }), showGhost() {} }, world: { players: [{}], ground: (u) => u.gun || null, canPlace: () => false, cellOk: () => false, blds: [], units: [] } }, ...extra }); i.mine = () => us; i.pick = () => null; return { i, did, g }; };
const at = (x, y, q = {}) => ({ clientX: x, clientY: y, button: 0, target: null, preventDefault() {}, ...q });
globalThis.document ??= { activeElement: null };
test('a building that was turned and could not stand there keeps its side for the next try', () => {
  const { i } = mouse(); i.mode = { k: 'place', type: 'runway' }; i.down(at(0, 0)); i.move(at(40, 4)); const f = i.spot(i.mode).f; assert.equal(f, 1); i.up(at(40, 4)); assert.equal(i.mode?.k, 'place'); i.move(at(90, 60)); assert.equal(i.spot(i.mode).f, 1, 'while it follows the mouse'); i.down(at(90, 60)); assert.equal(i.spot(i.mode).f, 1, 'at the next click'); i.up(at(90, 60)); i.down(at(0, 0)); i.move(at(2, -50)); assert.equal(i.spot(i.mode).f, 2, 'and it can still be turned');
});
test('Command or Alt and a click fires at that spot, with those who can', () => {
  for (const k of ['metaKey', 'altKey']) for (const button of [0, 2]) { const { i, did } = mouse([{ id: 4, gun: {}, d: {} }, { id: 5, d: {} }]); i.down(at(30, 20, { [k]: true, button })); i.up(at(30, 20, { [k]: true, button })); assert.deepEqual(did, [['order', [4], { t: 'fire', x: 30, z: 20, queue: false }]], k + button); }
  const { i, did } = mouse([{ id: 5, d: {} }]); i.clear = () => {}; i.down(at(30, 20, { metaKey: true })); i.up(at(30, 20, { metaKey: true })); assert.deepEqual(did, [], 'nobody can shoot: an ordinary click');
});
test('the minimap brings a place to the middle of what the side panel leaves free', () => {
  const e = src('render/engine.js'); assert.match(e, /show\(x, z\) \{ const d = \(this\.side \|\| 0\) \/ 2 \* TALL \/ this\.h;/); assert.match(src('ui/hud.js'), /mc\.onpointerdown = .*game\.eng\.show\(p\.x, p\.z\)/);
});
