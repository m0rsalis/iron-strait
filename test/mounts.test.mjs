import test from 'node:test'; import assert from 'node:assert/strict'; import { KINDS, arc, bears, choose, lay, mount, serve } from '../src/render/mounts.js';
const RAD = Math.PI / 180, R = [3, 4, 0, 0, 90, 80], L = [-3, 4, 0, 0, -90, 80], half = () => .5, ship = (id, x, z, o = {}) => ({ id, x, z, y: 0, r: 4, ...o });
const crew = (s, k, l, T, q = mount(s)) => { let n = 0; for (let t = 0; t < T; t += 1 / 60) n += serve(q, k, s, [s[0], s[1], s[2]], 0, (id) => l.find((u) => u.id === id) || null, () => l, 1 / 60, half); return { q, n }; };
test('a mount bears on its own side of the ship and not through the bridge', () => {
  assert.ok(bears(R, 90 * RAD)); assert.ok(!bears(R, -90 * RAD)); assert.ok(bears(L, -90 * RAD)); assert.ok(bears(R, 90 * RAD + Math.PI * 2), 'a turn more is the same direction');
  for (let a = 0, i = 0; i < 300; i++) { a = lay(R, a, 169 * RAD, .02); assert.ok(a >= -1e-9 && a <= 170 * RAD, 'by way of the open side'); if (i === 299) assert.ok(Math.abs(a - 169 * RAD) < .01, 'and gets there'); }
  let a = 0; for (let i = 0; i < 300; i++) { a = lay([0, 0, 0, 180, 180, 128], a || Math.PI, -60 * RAD, .02); assert.ok(Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) <= 128 * RAD + .001, 'a mount that looks aft never swings across the bow'); }
});
test('both sides are busy at once, each with what it can reach', () => {
  const l = [ship(1, 40, 0), ship(2, -40, 0)], a = crew(R, KINDS.five, l, 12), b = crew(L, KINDS.five, l, 12); assert.equal(a.q.id, 1); assert.equal(b.q.id, 2); assert.ok(a.n >= 2 && b.n >= 2, `${a.n} and ${b.n} rounds`); assert.ok(Math.abs(a.q.a - 90 * RAD) < .1 && Math.abs(b.q.a + 90 * RAD) < .1);
});
test('fast guns take aircraft first and raise their barrels; heavy ones leave small boats to them', () => {
  const l = [ship(1, 20, 0), ship(2, 30, 5, { alt: 12, y: 12 })], { q, n } = crew(R, KINDS.phal, l, 6); assert.equal(q.id, 2); assert.ok(q.el > .15, `barrel at ${(q.el / RAD).toFixed(0)} degrees`); assert.ok(n > 20); assert.equal(choose(KINDS.five, R, [3, 4, 0], 0, [ship(1, 30, 0, { r: 2 }), ship(2, 45, 0)], half).id, 2); assert.equal(choose(KINDS.five, R, [3, 4, 0], 0, [ship(1, 30, 0, { r: 2 })], half).id, 1);
});
test('nothing is fired out of reach, or before the gun looks at the target', () => {
  assert.equal(crew(R, KINDS.phal, [ship(1, 60, 0)], 8).n, 0); assert.equal(crew(R, KINDS.five, [ship(1, -30, 0)], 8).n, 0, 'the other side'); const q = mount(R), l = [ship(1, 40, 0)]; q.look = q.cd = 0; for (let t = 0; t < 8; t += 1 / 60) if (serve(q, KINDS.five, R, [3, 4, 0], 0, () => l[0], () => l, 1 / 60, half)) { assert.ok(Math.abs(q.a - 90 * RAD) < .08); return; } assert.fail('never fired');
});
test('with nothing left to shoot at, a mount goes back to rest', () => { const l = [ship(1, 40, 0)], { q } = crew(R, KINDS.five, l, 5); assert.ok(q.a > 1.3); l.length = 0; crew(R, KINDS.five, l, 10, q); assert.ok(Math.abs(q.a - arc(R).rest) < .01 && q.id === 0); });
