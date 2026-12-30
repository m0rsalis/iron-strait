// Soldiers on a vehicle as one sees them: the seats against the model, the way up without a jump, and the man at the gun on the roof (src/render/seats.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { UNITS, mayHave } from '../src/sim/data.js'; import { setReal } from '../src/render/real.js'; import { model } from '../src/render/models.js'; import { SEATS, hatchOf, hullOf, lasts, onWay, seatOf, wayIn, wayOver, wayUp } from '../src/render/seats.js'; import { RIDE } from '../src/sim/riding.js'; import { longOf } from '../src/sim/lines.js'; import { VEH } from '../src/render/size.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
// the highest surface of the parts within reach of a point, seen from above
const top = (m, x, z, turret) => { let h = -1; for (const p of m.parts) { if (turret ? p.spin !== 'tur' : p.spin) continue; const a = p.geo.attributes.position.array, ix = p.geo.index?.array, n = ix ? ix.length : a.length / 3, o = p.pivot || [0, 0, 0]; for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map((q) => { const k = (ix ? ix[i + q] : i + q) * 3; return [a[k] + o[0], a[k + 1] + o[1], a[k + 2] + o[2]]; }), [A, C, D] = v, d = (C[0] - A[0]) * (D[2] - A[2]) - (D[0] - A[0]) * (C[2] - A[2]); if (Math.abs(d) < 1e-7) continue; const u = ((x - A[0]) * (D[2] - A[2]) - (D[0] - A[0]) * (z - A[2])) / d, w = ((C[0] - A[0]) * (z - A[2]) - (x - A[0]) * (C[2] - A[2])) / d; if (u >= 0 && w >= 0 && u + w <= 1) h = Math.max(h, A[1] + u * (C[1] - A[1]) + w * (D[1] - A[1])); } } return h; };
test('every seat is on the surface of its vehicle, with room for a man, and they are spread over front, turret and back', () => {
  for (const t in SEATS) for (const f of [0, 1]) {
    const l = SEATS[t][f], m = model(t, f), [w, len] = hullOf(t, f), H = hatchOf(t, f); assert.equal(l.length, UNITS[t].ride || UNITS[t].carry, `${t} ${f} has ${l.length} seats`);
    l.forEach((s, i) => { const y = top(m, s[0], s[2], !!s[5]), who = `${t} ${f} seat ${i + 1}`; assert.ok(Math.abs(y - s[1]) < .16, `${who}: ${s[1]} above a surface at ${y.toFixed(2)}`); assert.ok(Math.abs(s[0]) < w && Math.abs(s[2]) < len, who + ' beside the hull'); if (s[4] !== 'rest' && Math.abs(s[0]) > .5) assert.equal(Math.sign(s[0]), i & 1 ? -1 : 1, who + ' is on the side he jumps off');
      for (let j = 0; j < i; j++) assert.ok(Math.hypot(s[0] - l[j][0], s[2] - l[j][2]) > .7, `${who} on the lap of ${j + 1}`); if (H) assert.ok(Math.hypot(s[0] - H[0], s[2] - H[2]) > .75, who + ' in the hatch of the gunner'); });
    if (t === 'tank' || t === 'heavy') { const four = l.slice(0, 6); assert.ok(four.some((s) => s[2] > 1.5) && four.some((s) => s[5]) && four.some((s) => s[2] < -1.5), t + ': a squad of six is spread'); }
  }
});
test('from the ground to the seat without a jump, from every side, and before the vehicle drives on', () => {
  for (const t in SEATS) for (const f of [0, 1]) for (let n = 1; n <= (UNITS[t].ride || 0); n++) for (let q = 0; q < 12; q++) {
    const hull = hullOf(t, f), s = seatOf(t, f, n), from = [Math.sin(q * .5236) * (UNITS[t].r + 2) / 1.2, 0, Math.cos(q * .5236) * (UNITS[t].r + 2) / 1.2], l = wayUp(from, s, n, hull), T = lasts(l); let p = { x: from[0], y: 0, z: from[2] }, high = 0; assert.ok(T < 5, `${t} ${n}: ${T}`);
    for (let k = 0; k < T; k += 1 / 60) { const o = onWay(l, k, s); assert.ok(Math.hypot(o.x - p.x, o.z - p.z) < .16 && Math.abs(o.y - p.y) < .16, `${t} ${f} seat ${n} from ${q}: a jump at ${k.toFixed(2)}`); if (o.key === 'run') assert.ok(Math.abs(o.x) > hull[0] - .1 || Math.abs(o.z) > hull[1] - .4 || k < .2, `${t} runs through the hull at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`); high = Math.max(high, o.y); p = o; }
    assert.equal(onWay(l, T + .01, s), null); assert.ok(Math.hypot(p.x - s[0], p.z - s[2]) < .2 && Math.abs(p.y - s[1]) < .2, 'not at his seat'); assert.ok(high < s[1] + .05); assert.ok(l.some((o) => o.key === 'climb'));
  }
  const l = wayIn([3.4, 0, 0], true, hullOf('apc', 0)), e = l[l.length - 1].to; assert.ok(e[2] > -hullOf('apc', 0)[1] && Math.abs(e[0]) < 1, 'in at the back'); assert.ok(lasts(l) < RIDE.open + .4, 'the ramp is up again before he is in: ' + lasts(l));
});
test('every open machine gun on a vehicle has its man, standing in a hatch of the roof', () => {
  for (const t of ['tank', 'heavy', 'jeep', 'apc', 'arv']) for (let f = 0; f < 8; f++) { if (!mayHave(UNITS[t], { faction: f & 1, nat: f >> 1 })) continue; const q = hatchOf(t, f); if (!q) { assert.ok(f & 1 && (t === 'jeep' || t === 'apc'), t + f + ' has no gunner'); continue; } /* BTR-80 and MT-LB have closed turrets */ const y = Math.max(top(model(t, f), q[0], q[2], true), top(model(t, f), q[0], q[2], false)); assert.ok(y > 0 && Math.abs(y - q[1]) < .45, `${t} ${f}: hatch at ${q[1]}, roof at ${y.toFixed(2)}`); assert.equal(!!q[4], !!UNITS[t].top, t + ': a gun of its own only where the rules have one'); }
  assert.ok(model('topgun', 0).parts[0].geo.attributes.position.count > 100);
});
test('into an open boat from the beach: through the water to the bow, over the collar, never through the hull', () => {
  let runs = 0; for (const f of [0, 1]) for (let n = 1; n <= UNITS.rhib.carry; n++) for (const from of [[0, .3, 9], [6, .5, 7], [-6, .5, 7], [3, 0, 12], [-9, .2, 5]]) {
    const s = seatOf('rhib', f, n), l = wayOver(from, s, n), T = lasts(l); let p = { x: from[0], y: from[1], z: from[2] }; for (let k = 0; k < T; k += 1 / 60) { const o = onWay(l, k, s); assert.ok(Math.hypot(o.x - p.x, o.z - p.z) < .16 && Math.abs(o.y - p.y) < .16, `seat ${n} from ${from}: a jump at ${k.toFixed(2)}`); if (o.key === 'run') { runs++; assert.ok(Math.abs(o.x) > 1.2 || o.z > 2.6, `runs through the hull at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`); } p = o; }
    assert.ok(Math.hypot(p.x - s[0], p.z - s[2]) < .2 && Math.abs(p.y - s[1]) < .2, 'not at his seat');
  } assert.ok(runs > 500, 'nobody ran: ' + runs);
});
test('the length the rules keep clear in a column is the length one sees', () => {
  let n = 0; for (const t in UNITS) { if (UNITS[t].cls !== 'veh') continue; for (const f of [0, 1]) { if (!mayHave(UNITS[t], { faction: f, nat: UNITS[t].nat ?? 0 })) continue; let a = 9, b = -9; for (const p of model(t, f).parts) { if (p.spin === 'tur' || p.high) continue; /* nor the gun of a howitzer, which is a piece of its own */ const z = Array.from(p.geo.attributes.position.array).filter((v, i) => i % 3 === 2).map((v) => v + (p.pivot?.[2] || 0)).sort((x, y) => x - y); a = Math.min(a, z[Math.floor(z.length * .004)]); b = Math.max(b, z[Math.floor(z.length * .996)]); } const half = (b - a) * VEH / 2; n++; assert.ok(Math.abs(longOf(t, f) - half) < .3, `${t} ${f}: ${longOf(t, f)} in the rules, ${half.toFixed(1)} drawn`); } }
  assert.ok(n > 28, `only ${n} vehicles measured`);
});
import { hullOf as shipOf } from '../src/sim/lines.js'; import { sizeOf } from '../src/render/size.js';
test('the rules know every ship as long and as wide as it is drawn', () => {
  let n = 0; for (const t in UNITS) { if (UNITS[t].cls !== 'ship') continue; const [w, l] = shipOf(t); let L = 0, W = 0, k = 0; for (const f of [0, 1]) { for (const p of model(t, f).parts) { if (p.spin) continue; const v = p.geo.attributes.position; let a = 0, b = 0; for (let i = 0; i < v.count; i++) { a = Math.max(a, Math.abs(v.getX(i) + (p.pivot?.[0] || 0))); b = Math.max(b, Math.abs(v.getZ(i) + (p.pivot?.[2] || 0))); } W = Math.max(W, a); L = Math.max(L, b); } k++; } n++; assert.ok(Math.abs(l - L) < .8 && Math.abs(w - W) < .7, `${t}: ${w} by ${l} in the rules, ${W.toFixed(1)} by ${L.toFixed(1)} on screen`); } assert.ok(n >= 7, 'only ' + n + ' ships');
});
test('the rules know every vehicle as long and as wide as its hull is drawn', () => {
  let n = 0; for (const t in UNITS) { const d = UNITS[t]; if (d.cls !== 'veh' || d.alt) continue; for (const f of [0, 1]) { if (!mayHave(d, { faction: f, nat: d.nat ?? 0 })) continue; let W = 0, a = 0, b = 0; for (const p of model(t, f).parts) { if (p.spin) continue; p.geo.computeBoundingBox(); const q = p.geo.boundingBox; W = Math.max(W, q.max.x, -q.min.x); a = Math.max(a, q.max.z); b = Math.max(b, -q.min.z); } const [w, l] = shipOf(t, f), k = sizeOf(t); n++; assert.ok(Math.abs(w - W * k) < .25 && Math.abs(l - (a + b) / 2 * k) < .35, `${t} of side ${f}: ${w} by ${l} in the rules, ${(W * k).toFixed(1)} by ${((a + b) / 2 * k).toFixed(1)} on screen`); } } assert.ok(n >= 30, 'only ' + n);
});
