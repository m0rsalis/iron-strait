// The console of each army: flag, sign, name and plate. Twelve armies, twelve different ones, and read-outs that show the right number.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { NATIONS } from '../src/sim/data.js'; import { flag, sign, plates, tubes, NAME, STAMP } from '../src/ui/army.js';
const all = NATIONS.flatMap((l, f) => l.map((_, i) => (f < 2 ? f : 8) + 2 * i));

test('every army has a flag, a sign, a name and a plate that no other army has', () => {
  assert.equal(all.length, 12); for (const [n, f] of [['flag', flag], ['sign', sign], ['name', (a) => NAME[a].join()], ['stamp', (a) => STAMP[a].join()]]) { const got = all.map(f); assert.equal(new Set(got).size, 12, n); for (const s of got) assert.ok(s && !/undefined|NaN/.test(s), n + ': ' + s); }
  for (const a of all) { const h = plates(a); assert.ok(h.includes(flag(a)) && h.includes(sign(a)) && NAME[a].every((s) => h.includes(s)), 'army ' + a); assert.ok(!/undefined|NaN/.test(h)); }
});

test('each side has its own shape of console, and each army its own shade of paint', () => {
  const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8'), paint = [/:root \{ --paint: (#\w+)/, /\.ussr \{ --paint: (#\w+)/, /\.nord \{ --paint: (#\w+)/, ...[2, 3, 4, 5, 6, 7, 10, 12, 14].map((i) => new RegExp(`\\.army${i} \\{ --paint: (#\\w+)`))].map((r) => r.exec(css)?.[1]);
  assert.ok(paint.every(Boolean), paint.join()); assert.equal(new Set(paint).size, 12, paint.join()); assert.match(css, /\.ussr \.plate::before \{[^}]*radial-gradient/, 'the round tube');
});

test('the glowing tubes show the number: right bars for each digit, readable without seeing them', () => {
  const lit = (s) => (/<\/g><g>(.*)<\/g>/.exec(tubes(s))[1].match(/M/g) || []).length; assert.deepEqual([...'0123456789'].map(lit), [6, 2, 5, 5, 4, 5, 6, 3, 7, 6]); assert.equal(new Set([...'0123456789'].map((d) => tubes(d).replace(/aria-label="\d"/, ''))).size, 10);
  const on = (d) => new Set(/<\/g><g>.*? d="([^"]*)"/.exec(tubes(d))[1].match(/M[^M]*/g)); for (const [x, y] of ['17', '73', '39', '49', '59', '56', '68', '28', '08', '14']) assert.ok([...on(x)].every((q) => on(y).has(q)), `every bar of ${x} is in ${y}`);
  assert.match(tubes('8 640'), /aria-label="8 640"/); assert.equal(lit('8 640'), 7 + 6 + 4 + 6); assert.equal(lit('140/150'), 2 + 4 + 6 + 1 + 2 + 5 + 6); assert.ok(!/undefined|NaN/.test(tubes('-1')));
});
