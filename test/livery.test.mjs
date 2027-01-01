// Every vehicle and aircraft of every army must show whose it is: the owner's colour on some of its pieces, and the badge of its army.
import { allModels } from './models.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { BUILDINGS, UNITS, mayHave } from '../src/sim/data.js'; import { model } from '../src/render/models.js'; import { placed, INKS } from '../src/render/livery.js'; import { Relief } from '../src/render/fit.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
allModels();
const ALL = []; for (let f = 0; f < 8; f++) for (const t in UNITS) if (UNITS[t].cls !== 'inf' && mayHave(UNITS[t], { faction: f & 1, nat: f >> 1 })) ALL.push([t, f]);
const NORTH = []; for (let f = 8; f < 16; f += 2) for (const t in UNITS) if (UNITS[t].cls === 'veh' && mayHave(UNITS[t], { faction: 2, nat: f - 8 >> 1 })) NORTH.push([t, f]);
// painted straight onto the skin of a baked model, see coat.js
const dyed = (a, i) => Math.round(a.aMat.array[i * 4 + 3]) === 9 && Math.floor(a.aEdge.array[i] + .001) === 7;
// square metres of a model in the owner's colour, seen from above and from the side, and of the whole model. On an aeroplane it is painted into the skin; packhero.mjs measured it there
const area = (m) => { let own = 0, all = 0; for (const p of m.parts) { if (p.load || p.spin === 'rotor' || p.spin === 'tail') continue; const g = p.geo, a = g.attributes, I = g.index?.array, [i0, n] = g.userData.draw?.[0] || [0, I ? I.length : a.position.count]; for (let i = i0; i < i0 + n; i += 3) { const q = [0, 1, 2].map((k) => (I ? I[i + k] : i + k)), v = q.map((k) => [0, 1, 2].map((e) => a.position.array[k * 3 + e])), u = [0, 1, 2].map((e) => v[1][e] - v[0][e]), w = [0, 1, 2].map((e) => v[2][e] - v[0][e]), up = (u[2] * w[0] - u[0] * w[2]) / 2; if (up <= 0) continue; all += up; if (Math.round(a.aMat.array[q[0] * 4 + 3]) === 2 || dyed(a, q[0])) own += up; } } return [own + (m.skin ? J('hero').models[m.skin].own || 0 : 0), all]; };
test('the owner of a vehicle can be told from above, and it does not wear a coat of it', () => {
  assert.ok(ALL.length > 80, 'found ' + ALL.length); const bad = [], say = [];
  for (const [t, f] of ALL) { const [own, all] = area(model(t, f)), s = own / all; say.push(`${t}${f} ${own.toFixed(1)}/${all.toFixed(0)}`); if (own < (t === 'jeep' ? .7 : 1.1) || s > .22) bad.push(say.at(-1)); } if (process.env.SAY) console.log(say.join('  ')); assert.deepEqual(bad, []);
});
test('the owner of every defence can be told from above, the straight run of a trench included', () => {
  const D = Object.keys(BUILDINGS).filter((t) => { const d = BUILDINGS[t]; return d.tab === 'd' && !d.hidden && !d.sea && (d.wp?.length || d.dig) && t !== 'border'; /* a tower shows it on its roof, by the paint of all roofs, and on an upright board */ }), bad = [], say = []; assert.ok(D.length >= 9, 'found ' + D);
  for (const t of D) for (const f of [0, 1]) { if ((BUILDINGS[t].fac ?? f) !== f) continue; const m = model(t, f), [own, all] = area(t === 'trench' ? { parts: m.parts.filter((p) => p.shape === 2) } : m), s = own / all; say.push(`${t}${f} ${own.toFixed(1)}/${all.toFixed(0)}`); if (own < .5 || s > .30) bad.push(say.at(-1)); } if (process.env.SAY) console.log(say.join('  ')); assert.deepEqual(bad, []);
});
// square metres of the paint of the badges, seen from above, and how much of it lies on faces that look at the sky. fin: what stands upright, which only the fins of an aeroplane carry
const seen = (m) => { let up = 0, all = 0, fin = 0; for (const p of m.parts) { if (p.load || !p.geo.index) continue; const a = p.geo.attributes, I = p.geo.index.array, [i0, n] = p.geo.userData.draw[0], c = a.aCol.array, P = a.position.array; for (let i = i0; i < i0 + n; i += 3) { const k = I[i] * 3; if (!INKS.some(([r, g]) => Math.abs(c[k] - r) < 1e-4 && Math.abs(c[k + 1] - g) < 1e-4)) continue; const v = [0, 1, 2].map((e) => new Vector3().fromArray(P, I[i + e] * 3)), N = v[1].sub(v[0]).cross(v[2].sub(v[0])), s = N.length() / 2, y = N.y / 2 / (s || 1); all += s; if (y > .5) up += s; else if (m.skin && Math.abs(y) < .5 && P[k + 1] > 2.8) fin += s; } } return [up, all, fin]; };
test('every vehicle carries the badge of its army, and it faces up', () => { const none = []; for (const [t, f] of ALL) { const [up, all, fin] = seen(model(t, f)); if (!placed[t + f]?.badge || up < .06 || up + fin < all * .85) none.push(`${t}${f} ${up.toFixed(2)}/${all.toFixed(2)}`); } if (process.env.SAY) console.log(JSON.stringify(placed).replace(/"/g, '')); assert.deepEqual(none, []); });
// the badges of aircraft have fixed places on their wings: there must be a wing, and it must be right below
test('the badges of aircraft lie on their skin, neither in the air nor inside the wing', () => {
  const bad = []; let n = 0; for (const [t, f] of ALL) { if (!UNITS[t].alt) continue; n++; if ((COAT[t + f] || COAT[t + (f & 1)]) && t !== 'cas') continue; /* cut out of the skin itself */ const g = model(t, f).parts.find((p) => !p.spin && !p.load).geo, a = g.attributes, I = g.index.array, [i0, c] = g.userData.draw[0], C = a.aCol.array, P = a.position.array, ink = [], skin = []; for (let i = i0; i < i0 + c; i += 3) { const k = I[i] * 3; (INKS.some(([r, g]) => Math.abs(C[k] - r) < 1e-4 && Math.abs(C[k + 1] - g) < 1e-4) ? ink : skin).push([0, 1, 2].map((e) => { const j = I[i + e] * 3; return [P[j], P[j + 1], P[j + 2]]; })); }
    /* a badge on a fin stands upright: laid flat, it is the same question */ const lie = ink.filter((q) => { const [u, w] = [1, 2].map((i) => q[i].map((v, e) => v - q[0][e])), a = Math.abs(u[1] * w[2] - u[2] * w[1]), b = Math.abs(u[2] * w[0] - u[0] * w[2]); return a <= b; }), upright = ink.filter((q) => !lie.includes(q));
    const under = (x, z, skin) => { let y = -99; for (const [A, B, D] of skin) { if (Math.max(A[0], B[0], D[0]) < x || Math.min(A[0], B[0], D[0]) > x || Math.max(A[2], B[2], D[2]) < z || Math.min(A[2], B[2], D[2]) > z) continue; const d = (B[0] - A[0]) * (D[2] - A[2]) - (D[0] - A[0]) * (B[2] - A[2]); if (Math.abs(d) < 1e-9) continue; const u = ((x - A[0]) * (D[2] - A[2]) - (D[0] - A[0]) * (z - A[2])) / d, v = ((B[0] - A[0]) * (z - A[2]) - (x - A[0]) * (B[2] - A[2])) / d; if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v); } return y; };
    let off = 0; const look = (L, S) => { for (const q of L) { const [x, y, z] = [0, 1, 2].map((e) => (q[0][e] + q[1][e] + q[2][e]) / 3), gap = y - under(x, z, S); if (gap < 0 || gap > .35) off++; } }; look(lie, skin);
    // both sides of one fin, or the outer or inner sides of two: only what is within half a metre of the badge can be what it lies on
    for (const s of [-1, 1]) { const turn = (T) => T.map((q) => q.map(([x, y, z]) => [y, s * x, z])), L = turn(upright.filter((q) => q[0][0] * s > 0)); for (const q of L) { const h = q[0][1]; look([q], turn(skin).filter((T) => Math.max(...T.map((v) => v[1])) < h + .2)); } } if (!ink.length || off) bad.push(`${t}${f} ${off}/${ink.length}`); } assert.ok(n > 40, 'looked at ' + n); assert.deepEqual(bad, []);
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
import { elite } from '../src/render/fit.js'; import { GROUP, LOAD, loadOf, stowed, barrel } from '../src/render/stowage.js'; import { SEATS, seatsOf } from '../src/render/seats.js'; import { COAT } from '../src/render/coat.js'; import { hung } from '../src/render/drape.js'; import { BAYS } from '../src/sim/data.js'; import { M109, GVOZDIKA } from '../src/render/howitzers.js'; import * as SHILKA from '../src/render/shilka.js'; import { Entities } from '../src/render/entities.js'; import * as T80 from '../src/render/t80.js'; import * as GEPARD from '../src/render/gepard.js'; import { Matrix4, Vector3 } from 'three';
test('what a crew hangs on its vehicle lies flat, away from the men who ride along and off the badge', () => {
  const bad = []; let n = 0; for (const [t, f] of [...ALL, ...NORTH].filter(([t, f]) => loadOf(t, f).length || f < 8 && (t === 'tank' || t === 'heavy'))) { const m = model(t, f), p = stowed[t + f] || {}; if (p.no) bad.push(t + f + ' does not lie flat: ' + p.no); if (f < 8 && (t === 'tank' || t === 'heavy') && !(p.gun > 2)) bad.push(t + f + ': its gun was not found');
    const ink = m.parts.filter((q) => !q.load && q.geo.index).flatMap((q) => { const a = q.geo.attributes, C = a.aCol.array, P = a.position.array, o = q.pivot || [0, 0, 0], L = []; for (const i of q.geo.index.array.subarray(0, q.geo.userData.draw[0][1])) if (INKS.some(([r, g]) => Math.abs(C[i * 3] - r) < 1e-4 && Math.abs(C[i * 3 + 1] - g) < 1e-4)) L.push([P[i * 3] + o[0], P[i * 3 + 2] + o[2], q.spin === 'tur']); return L; });
    for (const [name, x, z, w, d, up, yaw = 0] of loadOf(t, f)) { n++; const W = (yaw ? d : w) / 2, D = (yaw ? w : d) / 2; for (const s of SEATS[t] && seatsOf(t, f) || []) if (!(name === 'grille' || name === 'fan') /* flat and warm: where soldiers really like to ride */ && (!!s[5] === !!up || !up) && Math.hypot(Math.max(0, Math.abs(s[0] - x) - W), Math.max(0, Math.abs(s[2] - z) - D)) < .25) bad.push(`${t}${f}: a man sits on the ${name}`); if (ink.some(([a, b, tur]) => tur === !!up && Math.abs(a - x) < W && Math.abs(b - z) < D)) bad.push(`${t}${f}: the ${name} stands on the badge`); } }
  assert.ok(n > 30, 'looked at ' + n); assert.deepEqual(bad, []);
});
test('tank guns are as slim as the real ones, plain or with the rings of a veteran', () => { // 105 to 125 mm guns in their thermal covers are 16 to 23 cm across, the drum for the smoke up to 30; that of the Abrams sits above the axis
  const bad = []; let n = 0; for (const t of ['tank', 'heavy']) for (let f = 0; f < 8; f++) { const m = model(t, f), tur = m.parts.find((p) => p.spin === 'tur'), g = barrel(tur.geo), z0 = g.tip - g.len + .5, [mx, my, mz] = m.muzzle; if (Math.hypot(mx - g.x, my - g.y) > .03 || Math.abs(mz - g.tip) > .1) bad.push(`${t}${f}: the shell leaves beside the gun`); if (g.r < .075 || g.r > .115) bad.push(`${t}${f}: ${(g.r * 200).toFixed()} cm across`);
    const on = [tur.geo, ...elite(t, f).filter((q) => q.spin === 'tur').map((q) => q.geo)]; for (const G of on) { const a = G.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const r = Math.hypot(a[i] - g.x, a[i + 1] - g.y); if (a[i + 2] > z0 && r < .5) { n++; if (r > .21) { bad.push(`${t}${f}: something ${(r * 200).toFixed()} cm thick on the gun`); break; } } } } }
  assert.ok(n > 5000, 'looked at ' + n); assert.deepEqual(bad, []);
});
import { trim, ready } from '../src/render/trim.js';
test('no piece is missing out of the barrel of a tank', async () => { await ready; // on loading, triangles are joined as long as nothing moves far (trim.js): the whole tube of a Leopard once went flat that way, and its muzzle hung in the air
  // every 5 cm the faces have to go all the way round: what they cover, seen from the middle of the tube
  const bad = []; let n = 0; for (const t of ['tank', 'heavy']) for (let f = 0; f < 8; f++) { const own = model(t, f).parts.find((p) => p.spin === 'tur').geo, g = barrel(own), tur = own.clone(); tur.userData = { ...own.userData }; trim(null, tur, .08, false); const P = tur.attributes.position.array, [i0, m] = tur.userData.draw[0], I = tur.index.array.subarray(i0, i0 + m), near = []; for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map((e) => I[i + e] * 3); if (v.every((k) => Math.hypot(P[k] - g.x, P[k + 1] - g.y) < .25)) near.push(v); } let gone = 0;
    for (let z = g.tip - 1.9; z < g.tip - .06; z += .05) { n++; const on = new Uint8Array(24); for (const v of near) { const c = []; for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], p = P[a + 2], q = P[b + 2]; if ((p > z) !== (q > z)) { const u = (z - p) / (q - p); c.push([P[a] + u * (P[b] - P[a]) - g.x, P[a + 1] + u * (P[b + 1] - P[a + 1]) - g.y]); } } if (c.length === 2) for (let u = 0; u <= 1; u += .05) on[(Math.floor((Math.atan2(c[0][1] + u * (c[1][1] - c[0][1]), c[0][0] + u * (c[1][0] - c[0][0])) / 6.28319 + 1) * 24)) % 24] = 1; } if (on.reduce((s, q) => s + q, 0) < 22) gone++; } if (gone > 1) bad.push(`${t}${f}: open along ${gone * 5} cm`); }
  assert.ok(n > 500, 'looked at ' + n); assert.deepEqual(bad, []);
});
test('no model grows into a heap of slivers when its colours are cut into it', () => { const fat = []; for (const [t, f] of ALL) { const m = model(t, f), n = m.parts.reduce((a, p) => a + (p.geo.userData.draw?.[0][1] || 0) / 3, 0); if (n > 26000) fat.push(`${t}${f} ${n}`); } assert.deepEqual(fat, []); });
test('no sheet on a defence hangs in the air', () => { /* models are built once; what missed its wall was noted then */ let n = 0; for (const t of Object.keys(BUILDINGS)) for (const f of [0, 1]) if (BUILDINGS[t].tab === 'd' && (BUILDINGS[t].fac ?? f) === f) { model(t, f); n++; } assert.ok(n > 20, 'looked at ' + n); assert.deepEqual(hung, []); });
test('the shells of a hand-built vehicle leave from the mouths of its guns', () => {
  for (const [t, f, S] of [['spaa', 0, GEPARD], ['spaa', 1, SHILKA], ['heavy', 1, T80], ['arty', 0, M109], ['arty', 1, GVOZDIKA]]) { const who = t + f, m = model(t, f), tur = m.parts.find((p) => p.spin === 'tur'), g = m.parts.find((p) => p.spin === 'guns'), P = (g || tur).geo.attributes.position.array, z = !g ? m.muzzle : g.mouth || m.muzzle.map((v, i) => v - g.pivot[i]) /* level on the road, seen from the axle it rises about */; let tip = -1e9, near = 1e9;
    for (let i = 0; i < P.length; i += 3) { tip = Math.max(tip, P[i + 2]); near = Math.min(near, Math.hypot(P[i] - z[0], P[i + 1] - z[1], P[i + 2] - z[2])); } assert.ok(Math.abs(z[2] - tip) < .1, `${who}: mouth ${z[2]} guns ${tip}`); assert.ok(near < .35, who + ' ' + near);
    assert.deepEqual(m.muzzle.map((v, i) => +(v + tur.pivot[i]).toFixed(4)), S.MUZZLE.map((v) => +v.toFixed(4)), who); assert.deepEqual(tur.pivot, S.TUR, who);
    if (g?.mouth) { const [, y, l] = g.mouth, c = Math.cos(g.rest), n = Math.sin(g.rest); assert.ok(Math.hypot(g.pivot[1] + y * c + l * n - m.muzzle[1], g.pivot[2] + l * c - y * n - m.muzzle[2]) < 1e-6, who + ': at rest the guns look elsewhere than the rules say'); assert.equal(m.mouth, g.mouth); } }
});
test('the radar of the Shilka looks around, then holds on to its target, and the guns rise to what flies', () => {
  const m = model('spaa', 1), [g, r] = ['guns', 'radar'].map((n) => m.parts.find((p) => p.spin === n)), ents = new Map(), E = Object.assign(Object.create(Entities.prototype), { w: { ents } }), e = { id: 3, x: 0, y: 0, z: 0, tgt: 0 }, s = {}, run = (p, t) => { let v; for (let i = 0; i < t * 60; i++) v = E.aim(e, s, p, 1 / 60); return v; };
  const a = run(r, .1), b = run(r, 1); assert.ok(Math.abs(b - a) > .5, 'it stands still'); assert.equal(run(g, 1), g.rest); ents.set(9, { x: 0, y: 24, z: 30, d: { alt: 20 } }); e.tgt = 9; assert.ok(Math.abs(Math.sin(run(r, 2))) < .02 && Math.cos(s.scan) > .9, 'not on the target: ' + s.scan); assert.ok(run(g, 2) > .5, 'guns stay down'); ents.set(9, { x: 0, y: 0, z: 30, d: {} }); assert.ok(Math.abs(run(g, 2) - g.rest) < 1e-6, 'guns stay up');
});
test('the two guns of the Gepard fire in turn, each from its own mouth, and nothing stands where their pods swing', () => {
  const m = model('spaa', 0), s = { eM: new Matrix4() }, E = Object.assign(Object.create(Entities.prototype), { state: () => s, facOf: () => 0, w: { ents: new Map() } }), shot = () => E.muzzle({ type: 'spaa', x: 0, y: 0, z: 0, d: { r: 2.4 } }, new Vector3(), 'flak').toArray();
  const [a, b, c] = [shot(), shot(), shot()], x = GEPARD.GUNS.x; assert.deepEqual([a, b, c].map((v) => +Math.abs(v[0]).toFixed(3)), [x, x, x]); assert.ok(a[0] === -b[0] && a[0] === c[0], 'always the same gun'); assert.equal(a[2], GEPARD.GUNS.reach);
  const g = m.parts.find((p) => p.spin === 'tur').geo, P = g.attributes.position.array, R = []; for (const q of g.index.array) { const i = q * 3; const d = Math.hypot(P[i + 1] - GEPARD.GUNS.y, P[i + 2] - GEPARD.GUNS.z); if (Math.abs(P[i]) > .80 && Math.abs(P[i]) < 1.40 && d > .46 && d < .90 && P[i + 1] > 2.12) R.push([P[i], P[i + 1], P[i + 2]].map((v) => +v.toFixed(2))); } assert.deepEqual(R.slice(0, 5), []);
});
test('every aeroplane fits between the walls of its hangar', () => {
  const S = .8, tight = []; // VEH in entities.js: vehicles are drawn a little smaller than buildings
  for (const f of [0, 1]) { const box = (g) => { g.computeBoundingBox(); return g.boundingBox; }, wall = box(model('hangar', f).parts[0].geo).max.x; assert.ok(wall > 10, 'no hangar'); for (const t of ['fighter', 'cas', 'bomber']) { const half = box(model(t, f).parts[0].geo).max.x * S; assert.ok(half > 3, 'no wings'); if (Math.max(...BAYS) + half > wall - .1) tight.push(`${t}${f}: ${(Math.max(...BAYS) + half - wall).toFixed(2)} m through the wall`); } }
  assert.deepEqual(tight, []);
});

// Low parts of a building fray at the slab's edge (kit.js, below .32), measured from the point a part turns about.
// A gun whose turret turns about a point too high lost its front half that way.
test('no gun of a defence hangs so low that it frays like the slab', async () => {
  const { BUILDINGS } = await import('../src/sim/data.js'); let seen = 0;
  for (const t in BUILDINGS) for (const f of [0, 1]) {
    if ((BUILDINGS[t].fac ?? f) !== f) continue;
    for (const p of model(t, f).parts) {
      if (p.spin !== 'tur' || !p.geo?.index) continue;
      const P = p.geo.attributes.position.array; let low = 9; for (const k of p.geo.index.array) if (Math.abs(P[k * 3 + 2]) > 2.5) low = Math.min(low, P[k * 3 + 1]);
      if (low < 9) seen++; assert.ok(low > .4, `${t}${f}: a turning part reaches down to ${low.toFixed(2)}`);
    }
  }
  assert.ok(seen >= 3, `only ${seen} long guns looked at`);
});
test('loose luggage carries the number of its group, and nothing else on a vehicle does', () => { // the vertex shader folds a group away on the vehicles that do not carry it (gone in kit.js): a hull with such a number would vanish
  let n = 0; for (const [t, f] of [...ALL, ...NORTH].filter(([t, f]) => loadOf(t, f).length)) {
    const want = new Set(loadOf(t, f).map((q) => q[7] || 0).filter(Boolean)), got = new Map(); for (const p of model(t, f).parts) { const E = p.geo.attributes.aEdge, P = p.geo.attributes.position; if (!E) continue; for (let i = 0; i < E.count; i++) { const g = Math.floor(E.getX(i) / GROUP); if (!g) continue; const b = got.get(g) || [1e9, -1e9, 1e9, -1e9]; got.set(g, [Math.min(b[0], P.getX(i)), Math.max(b[1], P.getX(i)), Math.min(b[2], P.getZ(i)), Math.max(b[3], P.getZ(i))]); } }
    assert.deepEqual([...got.keys()].sort(), [...want].sort(), t + f); for (const [g, b] of got) { n++; assert.ok(b[1] - b[0] < 1.6 && b[3] - b[2] < 1.6, `${t}${f}: group ${g} is ${(b[1] - b[0]).toFixed(1)} by ${(b[3] - b[2]).toFixed(1)} m, more than a piece of luggage`); }
  } assert.ok(n > 30, 'looked at ' + n);
});
