// The earth trodden down around a building: full by the walls, gone a few metres out, and never a straight line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { trodden, TROD } from '../src/render/terrain.js';

const SHAPES = [[4, 4], [6, 4], [2, 2], [10, 8]];
test('full in the middle of the yard, nothing left at the rim of what is stamped', () => {
  for (const [w, h] of SHAPES) for (const at of [0, 37, 211]) { const x1 = at + w, z1 = at + h; assert.ok(trodden(at + w / 2, at + h / 2, at, at, x1, z1) > .95, `${w}x${h}`); for (let i = at - TROD; i <= x1 + TROD; i++) for (const j of [at - TROD, z1 + TROD]) assert.ok(trodden(i, j, at, at, x1, z1) < .12, `${w}x${h}: ${trodden(i, j, at, at, x1, z1)} at the rim`); }
});
test('the edge wanders and the corners are round: a square of mud with straight sides looks stamped', () => {
  for (const [w, h] of SHAPES.slice(0, 2).concat([[10, 8]])) for (const at of [0, 37, 211]) { const x1 = at + w, z1 = at + h, row = []; for (let i = at + 1; i < x1; i++) row.push(trodden(i, z1 + 1, at, at, x1, z1)); assert.ok(Math.max(...row) - Math.min(...row) > .1, `${w}x${h} at ${at}: one value along the whole wall`); let side = 0, corner = 0; for (let k = 0; k < 40; k++) { const q = at + k * 13; side += trodden(q + w / 2, q + h + 1, q, q, q + w, q + h); corner += trodden(q + w + 1, q + h + 1, q, q, q + w, q + h); } assert.ok(corner < side * .8, `corner ${corner.toFixed(1)} side ${side.toFixed(1)}`); }
});
