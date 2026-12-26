// What shells and flame do to a forest, in the bare rules.
import test from 'node:test'; import assert from 'node:assert/strict';
import { MAPS, N } from '../src/sim/map.js'; import { World } from '../src/sim/world.js';
const mk = (id, seed = 3) => new World({ map: MAPS.find((m) => m.id === id), seed, credits: 0, players: [0, 1].map((i) => ({ faction: i, team: i, level: null })) });
const thick = (w) => { let best = -1, K = 0; for (let j = 12; j < N - 12; j += 2) for (let i = 12; i < N - 12; i += 2) { let n = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) n += w.block[(j + b) * N + i + a] === 2; if (n > best) { best = n; K = j * N + i; } } return { x: (K % N) * 4 - N * 2 + 2, z: ((K / N) | 0) * 4 - N * 2 + 2, k: K }; };
const count = (w, v) => (w.burnt ? w.burnt.reduce((a, b) => a + (b === v), 0) : 0);
const shell = (w, c, n, r = 6.5) => { for (let i = 0; i < n; i++) { w.blast(c.x + (w.rnd() - .5) * 30, c.z + (w.rnd() - .5) * 30, r, 60, 'he', 0, 'how', null, null); for (let t = 0; t < 16; t++) w.step(); } };
const out = (w, T = 600) => { const e = w.time + T; while (w.time < e && w.blaze.length) w.step(); return w.blaze.length === 0; };

test('a shelled wood burns, goes out by itself and stays black; cover gets thinner', () => {
  const w = mk('varnholm'), c = thick(w); shell(w, c, 18); assert.ok(w.blaze.length > 5, 'burning: ' + w.blaze.length); assert.ok(out(w), 'still burning'); const n = count(w, 2); assert.ok(n > 25, 'burnt ' + n); assert.equal(count(w, 1), 0); for (let i = 0; i < 400; i++) w.step(); assert.equal(count(w, 2), n);
  const at = (v) => { for (let k = 0; k < N * N; k++) if (w.block[k] === 2 && w.burnt[k] === v) return k; }, hurt = (k) => { const u = w.addUnit('rifle', 0, (k % N) * 4 - N * 2 + 2, ((k / N) | 0) * 4 - N * 2 + 2), h = u.hp; w.damage(u, 10, null, 'bullet'); return h - u.hp; }; const green = hurt(at(0)), black = hurt(at(2)); assert.ok(black > green * 1.2, green + ' ' + black);
});
test('no fire runs through a whole map, however dry it is', () => {
  for (const m of MAPS.filter((q, i, l) => !q.city && l.findIndex((o) => o.theme === q.theme && !o.city) === i)) { let worst = 0; for (let s = 1; s < 9; s++) { const w = mk(m.id, s), c = thick(w); w.kindle(c.k); assert.ok(out(w), m.id + ' burns on'); worst = Math.max(worst, count(w, 2)); } assert.ok(worst < 220, m.id + ' lost ' + worst); }
});
test('three heavy shells on one spot still open a way through the trees', () => {
  const w = mk('varnholm'), c = thick(w); assert.equal(w.block[c.k], 2); for (let i = 0; i < 3; i++) w.blast(c.x, c.z, 6.5, 60, 'he', 0, 'how', null, null); assert.equal(w.block[c.k], 0); w.blast(c.x, c.z, 2, 60, 'he', 0, 'gun', null, null);
});
test('soldiers do not stay in a burning wood', () => {
  const w = mk('varnholm'), c = thick(w), u = w.addUnit('rifle', 0, c.x, c.z); w.kindle(c.k); for (let i = 0; i < 160; i++) w.step(); assert.ok(u.dead || Math.hypot(u.x - c.x, u.z - c.z) > 2.6, 'still there'); assert.ok(!u.dead);
});
test('two computers see the same fire', () => { const f = () => { const w = mk('varnholm', 7), c = thick(w); shell(w, c, 10); out(w); return [...(w.burnt || [])].join('') + [...w.block].join(''); }; assert.equal(f(), f()); });
