// The wheels of everything on tyres: where the scan had them, round, on the ground, and none of the old rubber left. See src/render/tyres.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { setReal, fuse } from '../src/render/real.js'; import { model } from '../src/render/models.js'; import { UNITS, mayHave } from '../src/sim/data.js'; import { WHEELS, places } from '../src/render/tyres.js'; import { wheels } from '../src/render/trim.js'; import { WHEEL_GL } from '../src/render/kit.js'; import { wrongWheels } from './roundwheels.mjs';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
const ON = { jeep: [0, 1], truck: [0, 1], mcv: [0, 1], mlrs: [1], td: [1], dana: [3], scud: [1], ambu: [0, 1], fixer: [0, 1] }, ALL = Object.entries(ON).flatMap(([t, l]) => l.map((f) => [t, f, t === 'dana' ? 'dana' : t + f]));
const NORTH = ['sba111', 'sbaplough', 'ffv', 'sbat', 'rm70', 'tgb11']; // looked at in nordic.test.mjs, they need another address
test('every vehicle on tyres has all its wheels, round and on the ground', () => {
  assert.deepEqual([...ALL.map((q) => q[2]), ...NORTH].sort(), Object.keys(WHEELS).sort());
  assert.deepEqual(ALL.flatMap(([t, f, n]) => wrongWheels(n, model(t, f).parts[0].geo, places(n), WHEELS[n].front.length * 2)), []);
});
test('the new wheels stand where those of the scan stood', () => {
  const D = J('hero').models, H = B('hero'), bad = []; for (const [, , n] of ALL) { if (n === 'truck1') continue; /* stands askew in its file */ const m = [new Map(), new Map()]; for (const e of D[n].parts.hull) { const q = new Uint16Array(H, e.p, e.nv * 3), k = new Uint8Array(H, e.k, e.nv); for (let i = 0; i < e.nv; i++) if (k[i] === 2) { const [x, y, z] = [0, 1, 2].map((a) => q[i * 3 + a] * e.sc[a] + e.lo[a]); for (const [, Z, s, , w] of places(n).filter((q) => q[2] * x > .3).sort((a, b) => Math.abs(z - a[1]) - Math.abs(z - b[1])).slice(0, 1)) if (Math.hypot(z - Z, y - w.r) < w.r * 1.25) { const o = m[s > 0 ? 1 : 0], c = o.get(Z) || [9, -9, 9, -9]; c[0] = Math.min(c[0], z); c[1] = Math.max(c[1], z); c[2] = Math.min(c[2], y); c[3] = Math.max(c[3], y); o.set(Z, c); } } }
    for (const [, Z, s, , w] of places(n)) { const c = m[s > 0 ? 1 : 0].get(Z); if (!c || Math.abs((c[0] + c[1]) / 2 - Z) > .06 || Math.abs((c[1] - c[0]) / 2 - w.r) > .06) bad.push(`${n} ${s} ${Z}: ${c?.map((v) => v.toFixed(2))}`); } } assert.deepEqual(bad, []);
});
test('a wheel that rolls does not slide: where it touches the ground it stands still', () => {
  // the lines of the shader, read as they are written there
  const roll = WHEEL_GL.match(/p = vec3\(p\.x, ([^,]+), ([^)]+)\); if/), y = (c, s, p) => Function('c', 's', 'p', 'return ' + roll[1])(c, s, p), z = (c, s, p) => Function('c', 's', 'p', 'return ' + roll[2])(c, s, p), r = .6, d = .01, a = d / r, p = { y: -r, z: 0 }; assert.match(WHEEL_GL, /aData\.y \/ \(r \* \.8\)/);
  assert.ok(Math.abs(z(Math.cos(a), Math.sin(a), p) + d) < 1e-4, 'the lowest point goes back as fast as the lorry goes ahead'); assert.ok(Math.abs(y(Math.cos(a), Math.sin(a), p) + r) < 1e-3);
});
test('what is left out because no camera sees it does not leave a hole that comes round when the wheel turns', () => {
  const g = model('mlrs', 1).parts[0].geo, I = g.index.array, n = g.userData.draw[0][1] / 3, P = g.attributes.position, U = g.attributes.aUv, s = new Uint8Array(n), on = (t) => U.getZ(I[t * 3]) < -1.5; let all = 0;
  for (let t = 0; t < n; t++) { const v = I[t * 3], r = -U.getZ(v) - (U.getZ(v) < -3.5 ? 4 : 2); if (on(t)) { all++; if (P.getY(v) > r) s[t] = 1; } } // as if only the upper half of each could be seen
  const half = s.reduce((a, b) => a + b, 0), body = [...s].filter((q, t) => q && !on(t)).length; wheels(g, I, s); assert.ok(half < all * .7); assert.equal(s.reduce((a, b) => a + b, 0), all); assert.equal(body, 0, 'the hull is none of its business');
});
test("no piece in the owner's colour hangs over a wheel", () => {
  const bad = []; let seen = 0; for (const [t, f0, n] of ALL) for (let f = f0; f < 8; f += 2) { if (!mayHave(UNITS[t], { faction: f & 1, nat: f >> 1 })) continue; const g = model(t, f).parts[0].geo, a = g.attributes, I = g.index.array, P = a.position.array, L = places(n); let hit = 0;
    for (let i = 0; i < g.userData.draw[0][1]; i += 3) { const v = [0, 1, 2].map((k) => I[i + k]); if (Math.round(a.aMat.array[v[0] * 4 + 3]) !== 2 && !(Math.round(a.aMat.array[v[0] * 4 + 3]) === 9 && Math.floor(a.aEdge.array[v[0]] + .001) === 7)) continue; seen++; for (let k = 0; k < 24; k++) { const e = v[k >> 3], h = v[((k >> 3) + 1) % 3], q = [0, 1, 2].map((c) => P[e * 3 + c] + (P[h * 3 + c] - P[e * 3 + c]) * (k & 7) / 8); if (L.some(([X, Z, s, , w]) => q[0] * s > Math.abs(X) - .1 && Math.hypot(q[1] - w.r, q[2] - Z) < w.r * .97)) { hit = 1; break; } } } if (hit) bad.push(t + f); }
  assert.ok(seen > 1000, 'pieces found: ' + seen); assert.deepEqual(bad, []);
});
