// The armies of the two sides: what each may build, and what is special about it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { UNITS, BUILDINGS, NATIONS, WEAPONS, homeOf } from '../src/sim/data.js'; import { build } from '../src/sim/match.js';
const mk = (a = [0, 0], b = [1, 0], o = {}) => new World({ map: MAPS[5], seed: 3, credits: 90000, players: [a, b].map(([faction, nat], i) => ({ faction, nat, team: i, level: null, color: i, name: 'p' + i })), ...o });
const all = { ...UNITS, ...BUILDINGS }, run = (w, s) => { for (let i = 0; i < s * 20; i++) w.step(); }, rich = (w, p) => { const c = w.players[p].count; for (const b in BUILDINGS) if (!BUILDINGS[b].neutral) c[b] = 1; };
test('every army has exactly one thing of its own, and nobody else can build it', () => {
  const own = NATIONS.flat().map((n) => n.own); assert.equal(new Set(own).size, 8); assert.deepEqual(Object.keys(all).filter((t) => all[t].nat !== undefined).sort(), [...own].sort());
  NATIONS.forEach((l, f) => l.forEach((n, i) => { const w = mk([f, i], [1 - f, 0]); rich(w, 0); for (const t of own) assert.equal(w.canBuild(w.players[0], t), t === n.own, `${n.name}: ${t}`); }));
});
test('an unknown army is the first of its side', () => { for (const nat of [undefined, 9, -1, 'x']) assert.equal(mk([1, nat]).players[0].nat, 0); });
test('the stealth plane is seen from close by only, by radar from twice as far', () => {
  const w = mk(), hq = w.blds.find((b) => b.p === 1), x = hq.x, z = hq.z, R = UNITS.stealth.sly, at = (type, d) => { const u = w.addUnit(type, 0, x + d, z, { ph: 'fly', alt: 22 }); w.updateVision(); w.spotSly(); const s = w.visible(1, u); w.remove(u); return s; };
  for (const u of w.units.filter((u) => u.p === 1)) w.remove(u);
  assert.equal(at('bomber', R + 20), true); assert.equal(at('stealth', R + 12), false); assert.equal(at('stealth', R - 6), true); w.addBuilding('radar', 1, hq.cx, hq.cz + 5, true); w.addBuilding('power', 1, hq.cx + 6, hq.cz + 5, true); w.refreshPlayers(); assert.equal(at('stealth', R + 12), true);
});
test('the stealth plane flies its raid, drops both bombs and comes home', () => {
  const w = mk(); w.players[1].count = {}; const s = w.players[0].start, e = w.blds.find((b) => b.p === 1), f = w.freeNear(s.x, s.z + 60, 'tank'); let a = null; const c = { x: Math.round((f.x + 256) / 4), z: Math.round((f.z + 256) / 4) }; a = w.addBuilding('airport', 0, c.x + 6, c.z, true); w.addBuilding('runway', 0, c.x - 2, c.z - 4, true); w.addBuilding('hangar', 0, c.x + 5, c.z + 5, true); w.addBuilding('power', 0, c.x - 8, c.z - 8, true); w.refreshPlayers();
  w.hangar(w.players[0], 'stealth'); const u = w.units.find((q) => q.type === 'stealth'); assert.ok(u, 'a plane in the bay'); const h0 = e.hp; w.command(0, [u.id], { t: 'attack', id: e.id }); let least = 9; for (let i = 0; i < 20 * 100 && !(least === 0 && u.ph === 'dock'); i++) { w.step(); least = Math.min(least, u.ammo); } assert.equal(least, 0); assert.ok(e.hp < h0 - 500, `${h0} -> ${e.hp}`); assert.equal(u.ph, 'dock');
});
test('a recovery tank mends the vehicles around it, for money, and not itself', () => {
  const w = mk([0, 2]), s = w.players[0].start, p = w.freeNear(s.x + 30, s.z + 30, 'tank'), t = w.addUnit('tank', 0, p.x, p.z), far = w.addUnit('tank', 0, p.x + 60, p.z), v = w.addUnit('arv', 0, p.x + 6, p.z); for (const q of [t, far, v]) q.hp = q.mhp * .4; const c = w.players[0].credits; run(w, 20); assert.ok(t.hp > t.mhp * .9, 'mended'); assert.equal(far.hp, far.mhp * .4); assert.equal(v.hp, v.mhp * .4); assert.ok(w.players[0].credits < c);
});
test('the fire rockets set the wood on fire', () => {
  const w = new World({ map: MAPS[0], seed: 3, credits: 0, players: [[1, 0], [0, 0]].map(([faction, nat], i) => ({ faction, nat, team: i, level: null, color: i, name: 'p' })) }), N = Math.sqrt(w.block.length); let k = -1, best = 0; for (let j = 6; j < N - 6; j++) for (let i = 6; i < N - 6; i++) { let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (w.block[(j + a) * N + i + b] === 2) n++; if (n > best) { best = n; k = j * N + i; } }
  const x = (k % N + .5) * 4 - N * 2, z = ((k / N | 0) + .5) * 4 - N * 2, q = w.freeNear(x + 34, z, 'tank'), u = w.addUnit('tos', 0, q.x, q.z); let lit = 0; const t = { id: 0, kind: 'g', x, z, y: w.h(x, z), d: {} }; for (let i = 0; i < 12; i++) w.fire(u, 'tos', { ...t, x: x + (i % 4 - 1.5) * 3, z: z + ((i >> 2) - 1) * 3 }); for (let i = 0; i < 400; i++) { w.step(); lit += w.events.filter((e) => e.t === 'ignite').length; w.events.length = 0; } assert.ok(lit > 4, `${lit} trees on fire`);
});
test('the hovering jet and the light gunship live at a heliport, without a runway', () => { for (const t of ['harrier', 'hoplite']) assert.equal(homeOf(t), 'airfield'); });
test('the computer builds what its army alone has', { timeout: 200000 }, () => {
  // a match may be lost before it gets that far, so every pair has a few tries
  const got = new Set(); for (const pair of [[[0, 2], [1, 1]], [[0, 3], [1, 2]], [[0, 1], [1, 3]], [[0, 0], [1, 0]]]) { const want = pair.map(([f, n]) => NATIONS[f][n].own), all = () => want.every((t) => got.has(t)); for (const seed of [...(want.includes('stealth') ? [3, 1] : []) /* it is the last thing the computer can afford, after 11 to 14 minutes */, 7, 8, 6, 2, 4, 5] /* those that get there soonest come first */) { if (all()) break; const w = build({ map: seed & 1 ? 5 : 0, seed, credits: 90000, players: pair.map(([faction, nat], i) => ({ faction, nat, team: i, level: 3, color: i, name: 'c' + i, start: i })) }); for (let i = 0; i < 20 * 60 * 20 && !w.over && !all(); i++) { w.step(); if (i % 20 === 0) for (const e of [...w.units, ...w.blds]) if (e.d.nat !== undefined) got.add(e.type); w.events.length = 0; } } for (const t of want) assert.ok(got.has(t), `nobody built ${t}`); }
});
