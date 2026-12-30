// The machines on the industrial maps: the plate a crane carries must never jump, and it has to hang from the hook while it is moved.
import test from 'node:test'; import assert from 'node:assert/strict';
import { craneAt, swing } from '../src/render/real.js';

test('the crane carries its plate there and back without a jump', () => {
  let p = craneAt(0), far = 0, moved = 0; for (let t = .05; t <= 104; t += .05) { const c = craneAt(t), dz = Math.abs(c.plate[0] - p.plate[0]), dy = Math.abs(c.plate[1] - p.plate[1]); assert.ok(dz < .12 && dy < .12, `plate jumps at ${t.toFixed(2)}: ${dz.toFixed(2)} ${dy.toFixed(2)}`); assert.ok(Math.abs(c.z - p.z) < .12 && Math.abs(c.y - p.y) < .12, 'hook jumps at ' + t.toFixed(2)); if (dz > 1e-6) { moved++; assert.ok(Math.abs(c.plate[0] - c.z) < 1e-9 && Math.abs(c.y - c.plate[1] - .62) < 1e-9, 'moved without the hook at ' + t.toFixed(2)); assert.ok(c.plate[1] > 1.4, 'dragged along the ground at ' + t.toFixed(2)); } far = Math.max(far, c.plate[0]); p = c; }
  assert.ok(moved > 100 && far > .6);
});
test('a digger that soldiers have stopped looks straight ahead', () => { let top = 0; for (let t = 0; t < 60; t++) { assert.equal(Math.abs(swing(t, 0)), 0); top = Math.max(top, Math.abs(swing(t))); } assert.ok(top > .15 && top < .25); });
