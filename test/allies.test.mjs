// The landscapes for two against two (allies.js): partners camp side by side, and one line with three gates covers them both
import test from 'node:test'; import assert from 'node:assert/strict'; import { MAPS, N, HALF, generateMap, fit } from '../src/sim/map.js'; import { World } from '../src/sim/world.js'; import { seat } from '../src/sim/match.js'; import { freeze, thaw } from '../src/sim/save.js';
const two = ['dreitannen', 'akkaya'].map((id) => MAPS.findIndex((m) => m.id === id)), GATES = { dreitannen: [[-142, 26], [6, 28], [146, 26]], akkaya: [[-150, 26], [-2, 28], [138, 26]] };
const play = (i, seats = [0, 1, 2, 3]) => new World({ map: MAPS[i], seed: 2, credits: 10000, players: seats.map((s, k) => ({ faction: s & 1, nat: 0, color: k, team: s & 1, level: null, name: 'p' + k, start: s })) });
test('partners get bases next to each other and the enemy is far away', () => {
  for (const i of two) { const g = generateMap(MAPS[i]), S = g.starts, d = (a, b) => Math.hypot(S[a].x - S[b].x, S[a].z - S[b].z), t = [0, 0, 1, 1], s = seat(S, t, () => .5); assert.ok(d(s[0], s[1]) < 130 && d(s[2], s[3]) < 130); for (const a of [0, 1]) for (const b of [2, 3]) assert.ok(d(s[a], s[b]) > 400); }
});
test('whoever closes three gates has closed the way to both bases', () => {
  for (const i of two) { const def = MAPS[i], g = generateMap(def); fit(g.N); const cell = (v) => Math.floor((v + HALF) / 4), reach = (shut) => { const b = g.block.slice(); if (shut) for (const [z, w] of GATES[def.id]) for (let q = -w; q <= w; q += 2) for (let x = -150; x < -78; x += 2) b[cell(z + q) * N + cell(x)] = 1; const seen = new Uint8Array(N * N), l = [cell(g.starts[0].z) * N + cell(g.starts[0].x)]; seen[l[0]] = 1; while (l.length) { const k = l.pop(); for (const d of [1, -1, N, -N]) if (!seen[k + d] && b[k + d] === 0) { seen[k + d] = 1; l.push(k + d); } } return [2, 1, 3].map((s) => seen[cell(g.starts[s].z) * N + cell(g.starts[s].x)]).join(''); }; assert.equal(reach(false), '111'); assert.equal(reach(true), '100', def.id); }
});
test('each of them finds two posts at the gates, which need no power from him, and nobody gets the posts of an empty seat', () => {
  for (const i of two) { const w = play(i); for (const p of w.players) { const l = w.blds.filter((b) => b.p === p.id && b.given); assert.deepEqual(l.map((b) => b.type).sort(), ['atgun', 'bunker'], MAPS[i].id); assert.equal(p.use, 0); assert.ok(l.every((b) => Math.sign(b.x) === Math.sign(p.start.x) && Math.abs(b.x) < Math.abs(p.start.x))); }
    const all = w.blds.filter((b) => b.given); for (const b of all) assert.ok(all.some((q) => q.type === b.type && q.x === -b.x && q.z === -b.z), 'the same for the other side'); assert.equal(play(i, [0, 1]).blds.filter((b) => b.given).length, 4);
    const v = thaw(freeze(w)); assert.equal(v.blds.filter((b) => b.given).length, 8, 'kept in a saved match'); const gun = w.blds.find((b) => b.given && b.type === 'atgun' && b.p === 0), foe = w.addUnit('tank', 1, gun.x + 30, gun.z); w.players[0].reveals.push({ x: foe.x, z: foe.z, r: 40, until: 1e9 }); w.players[0].use = 500; let shot = 0; for (let k = 0; k < 200; k++) { w.step(); shot += w.events.filter((e) => e.t === 'fire' && e.e === gun).length; w.events.length = 0; } assert.ok(shot, 'it fires');
  }
});

test('a player whose base is gone is beaten, whatever still stands at the gates', () => {
  const w = play(two[1]), mine = w.blds.filter((b) => b.p === 0), posts = mine.filter((b) => b.given); assert.equal(posts.length, 2);
  for (const u of w.units.slice()) if (u.p === 0 && u.d.deploy) w.kill(u, null); for (const b of mine) if (!b.given) w.kill(b, null); for (let i = 0; i < 40; i++) w.step(); assert.ok(posts.every((b) => !b.dead), 'the posts still stand'); assert.equal(w.players[0].alive, false); assert.equal(w.players[2].alive, true);
});
