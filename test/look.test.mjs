// Everything the rules can build must also have a detailed model, a place in the menus, an engine sound and springs. A missing entry falls back quietly in the game.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { UNITS, BUILDINGS, mayHave } from '../src/sim/data.js'; import { setReal, hasReal } from '../src/render/real.js'; import { model } from '../src/render/models.js'; import { SPRING } from '../src/render/sway.js'; import { shareLight } from '../src/render/lights.js'; import { ENG } from '../src/audio/audio.js'; import { TYPES } from '../src/ui/hud.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
const built = Object.values(BUILDINGS).filter((d) => d.tab), all = [...Object.keys(UNITS), ...built.map((d) => d.id)];
test('every unit and building of all eight armies has a detailed model that can be built', () => {
  assert.ok(all.length > 35, 'only ' + all.length); const bad = [], log = console.error; console.error = (...a) => bad.push(a.join(' '));
  try { for (const t of all) for (let f = 0; f < 8; f++) { if (!mayHave(BUILDINGS[t] || UNITS[t], { faction: f & 1, nat: f >> 1 })) continue; if (!hasReal(t, f & 1)) { if (t === 'atgun') continue; /* sandbags and two tubes, written by hand from the start */  bad.push(t + f + ' has only the simple shape'); continue; } const m = model(t, f); if (!m.parts.length) bad.push(t + f + ' is empty'); for (const p of m.parts) { const a = p.geo.attributes.position; if (!a?.count) bad.push(t + f + ' has an empty part'); for (let i = 0; i < a.count * 3; i += 7) if (!Number.isFinite(a.array[i])) { bad.push(t + f + ' has a broken point'); break; } } } } finally { console.error = log; }
  assert.deepEqual(bad, []);
});
test('everything that can be built is in exactly one menu', () => {
  const menu = Object.values(TYPES).flat(); assert.deepEqual([...menu].sort(), all.filter((t) => t !== 'hq' && BUILDINGS[t]?.shop !== 0).sort()); for (const [tab, l] of Object.entries(TYPES)) for (const t of l) assert.equal(BUILDINGS[t] ? BUILDINGS[t].tab : UNITS[t].alt ? 'air' : UNITS[t].cls, tab, t);
});
test('every vehicle has springs and an engine', () => { for (const [t, d] of Object.entries(UNITS)) if (d.cls === 'veh' && !d.alt) { assert.ok(SPRING[t], t + ' springs'); assert.ok(ENG[t], t + ' engine'); } });
test('a field on fire is hardly brighter than three fires', () => { assert.equal(shareLight(1), 1); assert.equal(shareLight(3), 1); for (const n of [4, 10, 40, 200]) assert.ok(n * shareLight(n) < 3.1, n + ' fires'); });
test('the pictures of every simulated blast have the size that the player of them counts on, and no two share a place', async () => {
  const { KINDS, SIDE, LAYERS, timeOf, extOf } = await import('../src/render/sheet.js'), size = (n) => { const b = readFileSync(new URL('../public/fx/' + n, import.meta.url)); let i = 2; while (i < b.length) { const m = b[i + 1], l = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + l; } }, used = [];
  assert.ok(Object.keys(KINDS).length >= 6); for (const [n, k] of Object.entries(KINDS)) {
    assert.deepEqual(size(n + '_a.jpg'), [k.cols * k.px * 2, k.rows * k.px * 2], n); assert.deepEqual(size(n + '_b.jpg'), [k.cols * k.px, k.rows * k.px], n); assert.ok(k.n <= k.cols * k.rows, n); for (let i = 1; i < k.n; i++) assert.ok(timeOf(k, i) > timeOf(k, i - 1) && extOf(k, timeOf(k, i)) >= extOf(k, timeOf(k, i - 1)), n);
    const a = k.at[1] * k.px, b = a + k.rows * k.px; assert.ok(k.at[0] < LAYERS && b <= SIDE && k.cols * k.px <= SIDE, n + ' leaves its sheet'); for (const [l, c, d, m] of used) assert.ok(l !== k.at[0] || b <= c || a >= d, n + ' lies on ' + m); used.push([k.at[0], a, b, n]);
  }
});
test('no two buildings share a model, and every model stands on its own plot', () => { // the city's tenements once took the name of the village terraces, and stood in every village
  const src = readFileSync(new URL('../src/render/real.js', import.meta.url), 'utf8'), names = new Set(Object.keys(J('bld').models)), by = {}; for (const m of src.matchAll(/T\.(\w+) = (kinds\(\[[^\]]*\]|(?:both|\[)[^;]*?\{ n: '\w+' (?:\+ i )?\}|\[[\d., ]+\]\.map\([^;]*?\{ n: '\w+' \+ i \}|five\('\w+')/g)) { const many = /\+ i|^five/.test(m[2]); for (const q of m[2].matchAll(/'(\w+)'/g)) for (const n of many ? [0, 1, 2, 3, 4].map((i) => q[1] + i) : [q[1]]) if (names.has(n)) (by[n] ||= new Set()).add(m[1]); }
  assert.ok(by.farm0?.has('house2') && by.row0?.has('row') && by.shop3?.has('shop'), 'the list is read'); const twice = Object.entries(by).filter(([, s]) => s.size > 1 && ![...s].every((t) => /^pipe/.test(t))).map(([n, s]) => n + ': ' + [...s]); assert.deepEqual(twice, []);
  const wide = []; for (const [t, d] of Object.entries(BUILDINGS)) if (d.neutral && hasReal(t, 0)) for (let f = 0; f < 5; f++) for (const p of hasReal(t, f) ? model(t, f).parts : []) { p.geo?.computeBoundingBox?.(); const b = p.geo?.boundingBox; if (b && !p.mv && (Math.max(b.max.x, -b.min.x) > d.w * 2 + 3.6 || Math.max(b.max.z, -b.min.z) > d.h * 2 + 3.6)) wide.push(`${t}${f} ${b.min.x.toFixed(1)}..${b.max.x.toFixed(1)} on ${d.w * 4}`); } assert.deepEqual([...new Set(wide)], []);
});
