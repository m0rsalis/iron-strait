// Vehicles are boxes of steel: they push one another aside, but they do not drive into one another.
import test from 'node:test'; import assert from 'node:assert/strict'; import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { boxes, hullOf } from '../src/sim/lines.js';
const box = (id, x, z, hd) => ({ id, x, z, hd, type: 'tank' }), H = [2, 4], close = (a, b) => Math.abs(a - b) < .15;
test('the room between two vehicles is measured from side to side, corners included, and both come to the same answer', () => {
  const side = boxes(box(1, 0, 0, 0), box(2, 6, 0, 0), H, H), line = boxes(box(1, 0, 0, 0), box(2, 0, 10, 0), H, H), corner = boxes(box(1, 0, 0, 0), box(2, 3.4, 7.4, 0), H, H), across = boxes(box(1, 0, 0, 0), box(2, 7, 0, Math.PI / 2), H, H);
  assert.ok(close(side[0], 2) && close(side[1], -1), 'side by side ' + side); assert.ok(close(line[0], 2) && close(line[2], -1), 'one behind the other ' + line); assert.ok(corner[0] < -.4, 'corner in corner counts as inside: ' + corner); assert.ok(close(across[0], 1), 'across ' + across);
  for (const hd of [0, .4, 1.1, 2.5]) { const a = box(1, 0, 0, .3), b = box(2, 3, 2, hd), p = boxes(a, b, H, [1.5, 3]), q = boxes(b, a, [1.5, 3], H); assert.deepEqual(p, [q[0], -q[1], -q[2]]); }
});
test('two columns that drive straight at each other pass, and hardly ever stand inside one another', () => {
  let near = 0, inside = 0, late = 0;
  for (const m of [4, 5, 13]) { const w = new World({ map: MAPS[m], seed: 1, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: 0, name: 'p' + i })) }), V = [];
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const f = w.freeNear(s * (44 + (i / 5 | 0) * 9), (i % 5 - 2) * 7, 'tank', 40), u = w.addUnit(['tank', 'ifv', 'apc'][i % 3], 0, f.x, f.z); u.hd = -s * Math.PI / 2; u.s = s; V.push(u); }
    for (const s of [-1, 1]) w.command(0, V.filter((u) => u.s === s).map((u) => u.id), { t: 'move', x: -s * 44, z: 0 });
    for (let k = 0; k < 1300; k++) { w.over = null; w.step(); w.events.length = 0; if (k < 40 || k % 5) continue; for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) { const a = V[i], b = V[j]; if (Math.hypot(a.x - b.x, a.z - b.z) > 13) continue; near++; if (boxes(a, b, hullOf(a.type), hullOf(b.type))[0] < -.4) inside++; } }
    late += V.filter((u) => u.moving).length; }
  if (process.env.SAY) console.log(inside, near, late); assert.ok(near > 5000, 'they never met: ' + near); assert.ok(inside / near < .026, `${inside} of ${near} inside one another`); assert.ok(late <= 2, late + ' never arrived');
});
