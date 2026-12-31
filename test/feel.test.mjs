// How a fight feels, in seconds. The bands follow what tactical strategy games settled on: a tank takes several hits from another tank, a gun position stops infantry and kills it slowly
// enough to pull back, cover makes men last a few times longer and never for ever, and nobody is gone before the player could look.
import test from 'node:test'; import assert from 'node:assert/strict'; import { World } from '../src/sim/world.js'; import { MAPS, N } from '../src/sim/map.js'; import { AIM } from '../src/sim/data.js';
const world = (seed = 1) => { const w = new World({ map: { ...MAPS[5], folk: null }, seed, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, team: i, level: null, name: 'p' + i })) }); w.checkEnd = () => {}; w.powered = () => true; for (const p of w.players) p.reveals.push({ x: 0, z: 0, r: 500, until: 1e9 }); return w; };
const open = (w) => { for (let r = 0; r < 60; r++) for (let q = -r; q <= r; q++) for (const s of [-1, 1]) { const cx = N / 2 + q, cz = N / 2 + r * s; let ok = true; for (let i = -14; i <= 14 && ok; i++) for (let j = -7; j <= 7 && ok; j++) if (w.block[(cz + j) * N + cx + i]) ok = false; if (ok) return { cx, cz, x: (cx - N / 2) * 4, z: (cz - N / 2) * 4 }; } };
// seconds until the last of them is dead. They do not shoot back and stay where they are
const last = (from, type, { d = 20, dig = false, face = -1 } = {}) => {
  const w = world(), o = open(w), post = from[0] === '#'; const T = w.addSquad(type, 1, o.x + d, o.z); if (dig) { w.command(1, T.map((u) => u.id), { t: 'dig' }); for (let i = 0; i < 300; i++) { w.step(); w.events.length = 0; } }
  const A = post ? [w.addBuilding(from.slice(1), 0, o.cx, o.cz, true)] : w.addSquad(from, 0, o.x, o.z), fire = w.fire; w.fire = function (e, ...a) { if (!T.includes(e)) return fire.call(this, e, ...a); }; for (const u of T) u.hold = 1;
  if (!post) w.command(0, A.map((u) => u.id), { t: 'amove', x: o.x + d - 2, z: o.z }); const t0 = w.time; while (T.some((u) => !u.dead) && w.time - t0 < 150) { if (T[0].d.cls === 'veh') T[0].hd = face * Math.PI / 2; w.step(); w.events.length = 0; } return w.time - t0;
};
for (const [from, type, lo, hi, o] of [
  ['tank', 'tank', 17, 32], ['tank', 'tank', 8, 16, { face: 1 }], ['tank', 'ifv', 6, 14], ['heavy', 'tank', 10, 24], ['#atgun', 'tank', 11, 26, { d: 36 }], ['#atgun', 'ifv', 5, 15, { d: 36 }],
  ['at', 'tank', 11, 26], ['#bunker', 'rifle', 7, 20, { d: 32 }], ['#vulcan', 'rifle', 5, 18, { d: 32 }], ['#vulcan', 'ifv', 2.5, 10, { d: 32 }], ['rifle', 'rifle', 9, 22], ['mgun', 'rifle', 6, 15], ['rifle', 'rifle', 22, 75, { dig: true }], ['tank', 'rifle', 8, 24],
]) test(`${from} against ${type}${o?.dig ? ' in holes' : o?.face === 1 ? ' from behind' : ''}: ${lo} to ${hi} seconds`, () => { const t = last(from, type, o); assert.ok(t >= lo && t <= hi, `${t.toFixed(1)} seconds`); });
test('tanks that are left to themselves do not all pick the same victim, and still do what they are told', () => {
  const picks = (spread) => { const was = AIM.each; AIM.each = spread; try { const w = world(), o = open(w), A = [-2, -1, 0, 1, 2].map((i) => w.addUnit('tank', 0, o.x - 12, o.z + i * 5)), B = [-2, -1, 0, 1, 2].map((i) => w.addUnit('tank', 1, o.x + 12 + Math.abs(i), o.z + i * 5)); for (const u of [...A, ...B]) { u.hold = 1; u.hp = u.mhp = 1e6; } B[2].hp *= .4; for (let i = 0; i < 100; i++) { w.step(); w.events.length = 0; } const n = new Set(A.map((u) => u.tgt)); w.command(0, A.map((u) => u.id), { t: 'attack', id: B[1].id }); for (let i = 0; i < 40; i++) { w.step(); w.events.length = 0; } assert.ok(A.every((u) => u.tgt === B[1].id), 'an order goes first'); return n.size; } finally { AIM.each = was; } };
  const a = picks(AIM.each), b = picks(0); assert.ok(a >= 4, a + ' victims'); assert.ok(b < a, `without it as well: ${b}`);
});
