// Surf needs to know how far the beach is and whether the sea there is open.
import test from 'node:test'; import assert from 'node:assert/strict'; import { fit, HN } from '../src/sim/map.js'; import { coast } from '../src/render/surf.js';
const sea = (land) => { fit(96); const H = new Float32Array(HN * HN); for (let y = 0; y < HN; y++) for (let x = 0; x < HN; x++) H[y * HN + x] = land(x * 2, y * 2) ? 3 : -8; return H; }, at = (F, x, y) => F[(y >> 1) * HN + (x >> 1)];
test('metres to the shore grow with the way out', () => { const [D] = coast(sea((x) => x < 100), new Float32Array(HN * HN)), l = [108, 116, 124, 132].map((x) => at(D, x, 190)); for (const [i, v] of l.entries()) assert.ok(Math.abs(v - (10 + i * 8)) < 3, l.join(' ')); assert.ok(at(D, 60, 190) === 0); });
test('an open coast has surf, a narrow harbour and a pond have none', () => {
  const none = new Float32Array(HN * HN), open = coast(sea((x) => x < 100), none)[1], dock = coast(sea((x, y) => !(x > 100 && x < 120 && y > 150 && y < 230)), none)[1], pond = coast(sea((x) => x < 100), none.slice().fill(1))[1];
  assert.ok(at(open, 108, 190) > .8, `open ${at(open, 108, 190)}`); assert.ok(at(dock, 108, 190) < .1, `dock ${at(dock, 108, 190)}`); assert.equal(at(pond, 108, 190), 0);
});
