// Every vehicle and aircraft of every army must show whose it is: the owner's colour on some of its pieces, and the badge of its army.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { BUILDINGS, UNITS, mayHave } from '../src/sim/data.js'; import { setReal } from '../src/render/real.js'; import { model } from '../src/render/models.js'; import { placed, INKS } from '../src/render/livery.js'; import { Relief } from '../src/render/fit.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
const ALL = []; for (let f = 0; f < 8; f++) for (const t in UNITS) if (UNITS[t].cls !== 'inf' && mayHave(UNITS[t], { faction: f & 1, nat: f >> 1 })) ALL.push([t, f]);
// square metres of a model in the owner's colour, seen from above and from the side, and of the whole model
const area = (m) => { let own = 0, all = 0; for (const p of m.parts) { if (p.load || p.spin === 'rotor' || p.spin === 'tail') continue; const g = p.geo, a = g.attributes, I = g.index?.array, [i0, n] = g.userData.draw?.[0] || [0, I ? I.length : a.position.count]; for (let i = i0; i < i0 + n; i += 3) { const q = [0, 1, 2].map((k) => (I ? I[i + k] : i + k)), v = q.map((k) => [0, 1, 2].map((e) => a.position.array[k * 3 + e])), u = [0, 1, 2].map((e) => v[1][e] - v[0][e]), w = [0, 1, 2].map((e) => v[2][e] - v[0][e]), up = (u[2] * w[0] - u[0] * w[2]) / 2; if (up <= 0) continue; all += up; if (Math.round(a.aMat.array[q[0] * 4 + 3]) === 2) own += up; } } return [own, all]; };
test('the owner of a vehicle can be told from above, and it does not wear a coat of it', () => {
  assert.ok(ALL.length > 80, 'found ' + ALL.length); const bad = [], say = [];
  for (const [t, f] of ALL) { const [own, all] = area(model(t, f)), s = own / all; say.push(`${t}${f} ${own.toFixed(1)}/${all.toFixed(0)}`); if (own < (t === 'jeep' ? .7 : 1.1) || s > .22) bad.push(say.at(-1)); } if (process.env.SAY) console.log(say.join('  ')); assert.deepEqual(bad, []);
});
test('the owner of every defence can be told from above, the straight run of a trench included', () => {
  const D = Object.keys(BUILDINGS).filter((t) => { const d = BUILDINGS[t]; return d.tab === 'd' && !d.hidden && !d.sea && (d.wp?.length || d.dig) && t !== 'border'; /* a tower shows it on its roof, by the paint of all roofs, and on an upright board */ }), bad = [], say = []; assert.ok(D.length >= 9, 'found ' + D);
  for (const t of D) for (const f of [0, 1]) { if ((BUILDINGS[t].fac ?? f) !== f) continue; const m = model(t, f), [own, all] = area(t === 'trench' ? { parts: m.parts.filter((p) => p.shape === 2) } : m), s = own / all; say.push(`${t}${f} ${own.toFixed(1)}/${all.toFixed(0)}`); if (own < .5 || s > .30) bad.push(say.at(-1)); } if (process.env.SAY) console.log(say.join('  ')); assert.deepEqual(bad, []);
});
// the paint of the badges, and whether any of it faces the sky with nothing right above it
const seen = (m) => { let up = 0, all = 0; for (const p of m.parts) { if (p.load || !p.geo.index) continue; const a = p.geo.attributes, I = p.geo.index.array, [i0, n] = p.geo.userData.draw[0], c = a.aCol.array; for (let i = i0; i < i0 + n; i += 3) { const k = I[i] * 3; if (!INKS.some(([r, g]) => Math.abs(c[k] - r) < 1e-4 && Math.abs(c[k + 1] - g) < 1e-4)) continue; all++; if (a.normal.array[k + 1] > .5) up++; } } return [up, all]; };
test('every vehicle carries the badge of its army, and it faces up', () => { const none = []; for (const [t, f] of ALL) { model(t, f); const [up, all] = seen(model(t, f)); if (!placed[t + f]?.badge || !all || up < all) none.push(`${t}${f} ${up}/${all}`); } if (process.env.SAY) console.log(JSON.stringify(placed).replace(/"/g, '')); assert.deepEqual(none, []); });
// the badges of aircraft have fixed places on their wings: there must be a wing, and it must be right below
test('the badges of aircraft lie on their skin, neither in the air nor inside the wing', () => {
  const bad = []; let n = 0; for (const [t, f] of ALL) { if (!UNITS[t].alt) continue; n++; const g = model(t, f).parts.find((p) => !p.spin && !p.load).geo, a = g.attributes, I = g.index.array, [i0, c] = g.userData.draw[0], C = a.aCol.array, P = a.position.array, ink = [], skin = []; for (let i = i0; i < i0 + c; i += 3) { const k = I[i] * 3; (INKS.some(([r, g]) => Math.abs(C[k] - r) < 1e-4 && Math.abs(C[k + 1] - g) < 1e-4) ? ink : skin).push([0, 1, 2].map((e) => { const j = I[i + e] * 3; return [P[j], P[j + 1], P[j + 2]]; })); }
    const under = (x, z) => { let y = -99; for (const [A, B, D] of skin) { if (Math.max(A[0], B[0], D[0]) < x || Math.min(A[0], B[0], D[0]) > x || Math.max(A[2], B[2], D[2]) < z || Math.min(A[2], B[2], D[2]) > z) continue; const d = (B[0] - A[0]) * (D[2] - A[2]) - (D[0] - A[0]) * (B[2] - A[2]); if (Math.abs(d) < 1e-9) continue; const u = ((x - A[0]) * (D[2] - A[2]) - (D[0] - A[0]) * (z - A[2])) / d, v = ((B[0] - A[0]) * (z - A[2]) - (x - A[0]) * (B[2] - A[2])) / d; if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v); } return y; };
    let off = 0; for (const q of ink) { const [x, y, z] = [0, 1, 2].map((e) => (q[0][e] + q[1][e] + q[2][e]) / 3), gap = y - under(x, z); if (gap < 0 || gap > .35) off++; } if (!ink.length || off) bad.push(`${t}${f} ${off}/${ink.length}`); } assert.ok(n > 40, 'looked at ' + n); assert.deepEqual(bad, []);
});
// one missing number in a hand-built body makes its corners NaN. The card then draws nothing at all, and every other test here compares with NaN and is content
test('every corner of every model is a number', () => {
  const bad = []; let n = 0; for (const [t, f] of ALL) model(t, f).parts.forEach((p, i) => { const a = p.geo?.attributes; if (!a) return; n++; for (const q of ['position', 'normal', 'aCol', 'aMat']) if (a[q] && !a[q].array.every(Number.isFinite)) bad.push(`${t}${f} part ${i} ${q}`); }); assert.ok(n > 100, 'looked at ' + n); assert.deepEqual(bad, []);
});
// the game draws only the front of each face: a body wound the wrong way shows the far wall of its inside. The volume a closed body encloses is negative then
import { loft } from '../src/render/forge.js'; import { Kit } from '../src/render/kit.js'; import { lib } from '../src/render/models.js';
test('smooth bodies are drawn from the outside, whichever end is listed first', () => {
  for (const s of [1, -1]) { const k = new Kit(); loft(k, [[s, .5, 1, 2], [0, .6, .9, 2.1, 3], [-s, .5, 1, 2]], lib.M.white); const g = k.geo(), P = g.attributes.position, N = g.attributes.normal, v = (a, i) => new Vector3().fromBufferAttribute(a, i); let vol = 0, off = 0, n = 0; for (let i = 0; i < P.count; i += 3) { const a = v(P, i), b = v(P, i + 1), c = v(P, i + 2), w = b.clone().sub(a).cross(c.clone().sub(a)); vol += a.dot(w) / 6; n++; if (v(N, i).dot(w) < 0) off++; }
    assert.ok(n > 100 && vol > 1.4 && vol < 3, `encloses ${vol}`); assert.equal(off, 0, 'light falls on the side that is drawn'); }
});
// the scans come in any position. The middle of the body, step by step from tail to nose, must run straight ahead, or the thing drives and flies sideways
test('every vehicle, ship and aircraft points where it goes', () => {
  const bad = []; let n = 0; for (const [t, f] of ALL) { const g = model(t, f).parts.find((p) => !p.spin && !p.load)?.geo; if (!g?.index) continue; n++; const r = new Relief(g, 1, 1, .1), A = []; for (let v = r.v0 + .1; v < r.v1; v += .1) { let a = 1e9, b = -1e9; for (let u = r.u0; u < r.u1; u += .1) if (r.at(u, v) > -1e8) { a = Math.min(a, u); b = Math.max(b, u); } if (b > a) A.push([v, (a + b) / 2]); }
    const mx = A.reduce((q, e) => q + e[0], 0) / A.length, my = A.reduce((q, e) => q + e[1], 0) / A.length, deg = Math.atan(A.reduce((q, e) => q + (e[0] - mx) * (e[1] - my), 0) / A.reduce((q, e) => q + (e[0] - mx) ** 2, 0)) * 57.3; if (Math.abs(deg) > 2.5) bad.push(`${t}${f} ${deg.toFixed(1)}`); } assert.ok(n > 60, 'looked at ' + n); assert.deepEqual(bad, []);
});
// ---- what the crew hangs on it (stowage.js), and the Shilka that is built by hand
import { stowed } from '../src/render/stowage.js'; import { BAYS } from '../src/sim/data.js'; import { M109, GVOZDIKA } from '../src/render/howitzers.js'; import * as SHILKA from '../src/render/shilka.js'; import { Entities } from '../src/render/entities.js'; import * as T80 from '../src/render/t80.js'; import * as GEPARD from '../src/render/gepard.js'; import { Matrix4, Vector3 } from 'three';
test('every fighting vehicle carries things of its crew', () => {
  const H = ['tank', 'heavy', 'ifv', 'apc', 'td', 'spaa', 'arty', 'mlrs'], few = [];
  for (const [t, f] of ALL.filter(([t, f]) => H.includes(t))) { model(t, f); const p = stowed[t + f] || {}, n = ['grille', 'links', 'cans', 'crate', 'roll'].reduce((a, k) => a + (p[k] || 0), 0); if (n < 3 || (t === 'tank' || t === 'heavy') && !(p.gun > 2)) few.push(t + f + ' ' + JSON.stringify(p)); }
  assert.deepEqual(few, []);
});
test('the shells of a hand-built vehicle leave from the mouths of its guns', () => {
  for (const [t, f, S] of [['spaa', 0, GEPARD], ['spaa', 1, SHILKA], ['heavy', 1, T80], ['arty', 0, M109], ['arty', 1, GVOZDIKA]]) { const who = t + f, m = model(t, f), tur = m.parts.find((p) => p.spin === 'tur'), g = m.parts.find((p) => p.spin === 'guns'), P = (g || tur).geo.attributes.position.array, z = g ? g.mouth : m.muzzle; let tip = -1e9, near = 1e9;
    for (let i = 0; i < P.length; i += 3) { tip = Math.max(tip, P[i + 2]); near = Math.min(near, Math.hypot(P[i] - z[0], P[i + 1] - z[1], P[i + 2] - z[2])); } assert.ok(Math.abs(z[2] - tip) < .1, `${who}: mouth ${z[2]} guns ${tip}`); assert.ok(near < .35, who + ' ' + near);
    assert.deepEqual(m.muzzle.map((v, i) => +(v + tur.pivot[i]).toFixed(4)), S.MUZZLE.map((v) => +v.toFixed(4)), who); assert.deepEqual(tur.pivot, S.TUR, who);
    if (g) { const [, y, l] = g.mouth, c = Math.cos(g.rest), n = Math.sin(g.rest); assert.ok(Math.hypot(g.pivot[1] + y * c + l * n - m.muzzle[1], g.pivot[2] + l * c - y * n - m.muzzle[2]) < 1e-6, who + ': at rest the guns look elsewhere than the rules say'); assert.equal(m.mouth, g.mouth); } }
});
test('the radar of the Shilka looks around, then holds on to its target, and the guns rise to what flies', () => {
  const m = model('spaa', 1), [g, r] = ['guns', 'radar'].map((n) => m.parts.find((p) => p.spin === n)), ents = new Map(), E = Object.assign(Object.create(Entities.prototype), { w: { ents } }), e = { id: 3, x: 0, y: 0, z: 0, tgt: 0 }, s = {}, run = (p, t) => { let v; for (let i = 0; i < t * 60; i++) v = E.aim(e, s, p, 1 / 60); return v; };
  const a = run(r, .1), b = run(r, 1); assert.ok(Math.abs(b - a) > .5, 'it stands still'); assert.equal(run(g, 1), g.rest); ents.set(9, { x: 0, y: 24, z: 30, d: { alt: 20 } }); e.tgt = 9; assert.ok(Math.abs(Math.sin(run(r, 2))) < .02 && Math.cos(s.scan) > .9, 'not on the target: ' + s.scan); assert.ok(run(g, 2) > .5, 'guns stay down'); ents.set(9, { x: 0, y: 0, z: 30, d: {} }); assert.ok(Math.abs(run(g, 2) - g.rest) < 1e-6, 'guns stay up');
});
test('the two guns of the Gepard fire in turn, each from its own mouth, and nothing stands where their pods swing', () => {
  const m = model('spaa', 0), s = { eM: new Matrix4() }, E = Object.assign(Object.create(Entities.prototype), { state: () => s, facOf: () => 0, w: { ents: new Map() } }), shot = () => E.muzzle({ type: 'spaa', d: {} }, new Vector3(), 'flak').toArray();
  const [a, b, c] = [shot(), shot(), shot()], x = GEPARD.GUNS.x; assert.deepEqual([a, b, c].map((v) => +Math.abs(v[0]).toFixed(3)), [x, x, x]); assert.ok(a[0] === -b[0] && a[0] === c[0], 'always the same gun'); assert.equal(a[2], GEPARD.GUNS.reach);
  const g = m.parts.find((p) => p.spin === 'tur').geo, P = g.attributes.position.array, R = []; for (const q of g.index.array) { const i = q * 3; const d = Math.hypot(P[i + 1] - GEPARD.GUNS.y, P[i + 2] - GEPARD.GUNS.z); if (Math.abs(P[i]) > .80 && Math.abs(P[i]) < 1.40 && d > .46 && d < .90 && P[i + 1] > 2.12) R.push([P[i], P[i + 1], P[i + 2]].map((v) => +v.toFixed(2))); } assert.deepEqual(R.slice(0, 5), []);
});
test('every aeroplane fits between the walls of its hangar', () => {
  const S = .8, tight = []; // VEH in entities.js: vehicles are drawn a little smaller than buildings
  for (const f of [0, 1]) { const box = (g) => { g.computeBoundingBox(); return g.boundingBox; }, wall = box(model('hangar', f).parts[0].geo).max.x; assert.ok(wall > 10, 'no hangar'); for (const t of ['fighter', 'cas', 'bomber']) { const half = box(model(t, f).parts[0].geo).max.x * S; assert.ok(half > 3, 'no wings'); if (Math.max(...BAYS) + half > wall - .1) tight.push(`${t}${f}: ${(Math.max(...BAYS) + half - wall).toFixed(2)} m through the wall`); } }
  assert.deepEqual(tight, []);
});
