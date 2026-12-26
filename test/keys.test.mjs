import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { PAN } from '../src/ui/input.js';
const src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), P = (...k) => PAN(new Set(k)).map((v) => v + 0);
test('W A S D move the view like the arrows, and not twice as fast together', () => { assert.deepEqual([P('KeyW'), P('KeyA'), P('KeyS'), P('KeyD'), P()], [[0, -1], [-1, 0], [0, 1], [1, 0], [0, 0]]); assert.deepEqual([P('ArrowUp'), P('ArrowLeft'), P('ArrowDown'), P('ArrowRight')], [[0, -1], [-1, 0], [0, 1], [1, 0]]); assert.deepEqual(P('KeyW', 'ArrowUp', 'KeyD'), [1, -1]); assert.deepEqual(P('KeyA', 'KeyD'), [0, 0]); });
test('no command shares a key with the camera or with another command, and the buttons name the right ones', () => {
  const s = src('ui/input.js'), key = s.slice(s.indexOf('  key(e) {'), s.indexOf('  follow(dt)')), used = [...key.matchAll(/case '(\w+)'/g)].map((m) => m[1]).concat([...key.match(/const T = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map((m) => m[1]));
  assert.ok(used.length > 14); assert.equal(new Set(used).size, used.length); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) assert.ok(!used.includes(k), k);
  const h = src('ui/hud.js'), named = [...h.matchAll(/cmd\('[\w-]+', '(\w)'/g)].map((m) => 'Key' + m[1]).concat([...h.match(/const TAB = (.*?);\n/)[1].matchAll(/'(\w+)'\]/g)].map((m) => m[1].length > 1 ? m[1] : 'Key' + m[1])); assert.ok(named.length >= 13, String(named)); for (const k of named) assert.ok(used.includes(k), `${k} is on a button and does nothing`);
});
