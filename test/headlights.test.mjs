import test from 'node:test'; import assert from 'node:assert/strict'; import { headlights } from '../src/render/lights.js'; import { hullOf } from '../src/sim/lines.js';
test('a vehicle has two headlights, at the front corners of its own hull, that shine ahead whichever way it faces', () => {
  for (const t of ['jeep', 'truck', 'tank', 'scud']) for (const a of [0, 1, 2.6, -2]) {
    const [W, L] = hullOf(t, 0), l = headlights(10, -20, a, W, L), at = l.map(([x, z]) => [(x - 10) * Math.sin(a) + (z + 20) * Math.cos(a), (x - 10) * Math.cos(a) - (z + 20) * Math.sin(a)]); assert.equal(l.length, 2);
    for (const [f] of at) assert.ok(f > L * .6 && f <= L, `${t}: ${f.toFixed(1)} m ahead of the middle, half length ${L}`); assert.ok(at[0][1] * at[1][1] < 0 && Math.abs(at[0][1] - at[1][1]) > W, t + ' has both on one side'); assert.ok(at.every(([, s]) => Math.abs(s) < W), t + ' has a lamp beside the hull');
    l.forEach(([, , X, Z], i) => { assert.ok(X * Math.sin(a) + Z * Math.cos(a) > .99, t + ' does not shine ahead'); assert.ok((X * Math.cos(a) - Z * Math.sin(a)) * at[i][1] > 0, t + ' squints'); });
  }
});
import { readFileSync } from 'node:fs'; import { UNITS, mayHave } from '../src/sim/data.js'; import { setReal } from '../src/render/real.js'; import { model } from '../src/render/models.js'; import { LAMPS, headlamps } from '../src/render/trails.js'; import * as THREE from 'three'; import { CAM_DIR } from '../src/render/globals.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
test('every vehicle of every army has lamps, and they sit on the front of its hull', () => {
  let n = 0; for (const t in UNITS) for (let f = 0; f < 8; f++) {
    if (UNITS[t].cls !== 'veh' || !mayHave(UNITS[t], { faction: f & 1, nat: f >> 1 })) continue; const q = LAMPS[t]?.[f & 1], g = model(t, f).parts[0].geo.attributes.position; assert.ok(q, t + f + ' has no lamps'); n++;
    for (const e of [-1, 1]) { let d = 9, ahead = 0; for (let k = 0; k < g.count; k++) { const x = g.getX(k) - q[0] * e, y = g.getY(k) - q[1], z = g.getZ(k) - q[2]; d = Math.min(d, Math.hypot(x, y, z)); if (Math.hypot(x, y) < .12 && y > .02) /* a deck or a badge lying just below it is no wall */ ahead = Math.max(ahead, z); } assert.ok(d < .24, `${t}${f}: the lamp hangs ${d.toFixed(2)} m off the hull`); assert.ok(ahead < .25 || t === 'arv' /* its dozer blade stands before the lamps */, `${t}${f}: the lamp is ${ahead.toFixed(2)} m inside the hull`); }
  } assert.ok(n > 60, n + ' looked at');
});
test('the lamps are bright for the eye they shine into, dull from behind, where red ones show, and off by day', () => {
  const see = (hd, night) => { const l = []; headlamps({ dot: (...a) => l.push(a) }, { type: 'truck', hd }, { M: new THREE.Matrix4().makeRotationY(hd), x: 0, y: 0, z: 0, hd }, 0, night, model('truck', 0)); return l; }, to = Math.atan2(CAM_DIR.x, CAM_DIR.z), a = see(to, 1), b = see(to + Math.PI, 1);
  assert.equal(a.length, 2); assert.equal(b.length, 4); assert.ok(a[0][5] > b[0][5] * 3); assert.ok(b[2][4][0] > b[2][4][1] * 5, 'not red'); { let back = 0; const g = model('truck', 0).parts[0].geo.attributes.position; for (let k = 0; k < g.count; k++) back = Math.min(back, g.getZ(k)); assert.ok(Math.abs(Math.hypot(b[2][0], b[2][2]) ** 2 - back * back) < 1.4 * 1.4 + .3 && Math.hypot(b[2][0], b[2][2]) >= -back, 'a tail lamp in the bed'); } assert.equal(see(to, 0).length, 0);
});
