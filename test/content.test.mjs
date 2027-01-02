import { AI } from '../src/sim/ai.js';
// The later additions: transports, suppression, fire, mines, barriers, support buildings, the open map.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World, cellOf } from '../src/sim/world.js'; import { MAPS, N, HALF, generateMap } from '../src/sim/map.js'; import { UNITS, BUILDINGS, WEAPONS, WARHEAD } from '../src/sim/data.js';
const OPEN = MAPS.findIndex((m) => m.open);
const mk = (n = 2) => new World({ map: MAPS[OPEN], seed: 1, credits: 10000, players: Array.from({ length: n }, (_, i) => ({ faction: i % 2, color: i, level: null, name: 'p' + i })) });
const run = (w, s, f) => { for (let i = 0; i < s * 20; i++) { w.step(); if (f && w.events.length) w.events.forEach(f); w.events.length = 0; } };
// a clear square of the map, away from both bases, that everybody has seen
const field = (w, need = 9) => { for (let z = 30; z < N - 30; z++) for (let x = 30; x < N - 30; x++) { let ok = true; for (let j = -need; j <= need && ok; j++) for (let i = -need; i <= need && ok; i++) { const k = (z + j) * N + x + i; if (w.block[k] || w.nobuild[k] || w.owner[k]) ok = false; } const X = (x + .5) * 4 - HALF, Z = (z + .5) * 4 - HALF; if (ok && w.players.every((p) => Math.hypot(p.start.x - X, p.start.z - Z) > 90)) { w.players.forEach((p) => p.seen.fill(1)); return { x: X, z: Z, cx: x, cz: z }; } } throw new Error('no field'); };

test('new entries are complete: every weapon, warhead and requirement exists', () => {
  for (const d of [...Object.values(UNITS), ...Object.values(BUILDINGS)]) { for (const w of d.w?.length && d.kind === 'u' ? d.w : d.wp || []) assert.ok(WEAPONS[w], d.id + ' ' + w); for (const r of d.req) assert.ok(BUILDINGS[r], d.id + ' needs ' + r); }
  for (const w of Object.values(WEAPONS)) for (const a of ['inf', 'light', 'heavy', 'air', 'bldg']) assert.equal(typeof WARHEAD[w.wh][a], 'number');
});
test('the open map really is open and stays fair', () => {
  const free = (m) => { const w = new World({ map: MAPS[m], seed: 1, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, name: 'p' + i })) }); let k = 0; for (let i = 0; i < N * N; i++) k += w.passable(i, false) ? 1 : 0; return w.map.arid && m !== OPEN ? null : k / (N * N); }; /* with the houses standing: in the city they are the obstacle */ const o = free(OPEN); let dry = 0; for (let m = 0; m < MAPS.length; m++) if (m !== OPEN) { const f = free(m); if (f === null) { dry++; continue; } /* dry country has no woods and is open too */ assert.ok(o > f + (MAPS[m].city === 'krasny' || MAPS[m].lay === 'airbase' /* a runway is meant to be open */ || MAPS[m].lay === 'kaldahraun' /* and so is the black sand round the lava */ ? .05 : .1) /* wide avenues and yards, but nobody sees across them */, `${o} against ${f} on ${MAPS[m].name}`); } assert.equal(dry, 6);
  const g = generateMap(MAPS[OPEN]); for (const n of g.nodes) assert.ok(g.nodes.some((q) => Math.hypot(q.x + n.x, q.z + n.z) < 4.1), 'supply site without a twin'); assert.ok(g.crop.kind.some((k) => k === 1) && g.crop.kind.some((k) => k === 2));
});
for (const type of ['apc', 'lift']) test(type + ' takes soldiers aboard up to its last seat, drives off and unloads them', () => {
  const w = mk(), f = field(w), c = w.addUnit(type, 0, f.x, f.z, type === 'lift' ? { alt: 13 } : {}), full = w.seats(c), men = Array.from({ length: full + 1 }, (_, i) => w.addUnit('rifle', 0, f.x - 8 + i * 2, f.z + 9)); w.command(0, men.map((u) => u.id), { t: 'enter', id: c.id }); run(w, 20);
  assert.equal(full, type === 'apc' ? 12 : 8); assert.equal(c.cargo.length, full); assert.ok(!w.board(men.find((u) => !u.inside), c), 'one too many got in'); assert.equal(men.filter((u) => u.inside === c.id).length, full); const s = w.players[0].start; const to = w.freeNear((f.x + s.x) / 2, (f.z + s.z) / 2, 'jeep'); w.command(0, [c.id], { t: 'unload', x: to.x, z: to.z }); run(w, 40);
  assert.equal(c.cargo.length, 0); for (const u of men.filter((u) => u !== men.find((q) => Math.hypot(q.x - f.x, q.z - f.z) < 25))) { assert.equal(u.inside, 0); assert.ok(Math.hypot(u.x - to.x, u.z - to.z) < 24, 'left behind'); } assert.equal(men.filter((u) => Math.hypot(u.x - to.x, u.z - to.z) < 24).length, full);
  if (type === 'lift') { run(w, 4); assert.ok(c.alt > 10, 'takes off again'); }
});
test('soldiers survive a burning carrier but not a crashing helicopter', () => {
  for (const [type, alive] of [['apc', 3], ['lift', 0]]) { const w = mk(), f = field(w), c = w.addUnit(type, 0, f.x, f.z, type === 'lift' ? { alt: 0 } : {}), men = [0, 1, 2].map(() => w.addUnit('rifle', 0, f.x, f.z)); men.forEach((u) => assert.ok(w.board(u, c))); if (type === 'lift') run(w, 5); w.damage(c, 9999, { p: 1 }, null); run(w, 1); assert.equal(men.filter((u) => !u.dead).length, alive, type); for (const u of men) if (!u.dead) assert.ok(u.hp < u.mhp * .6 && !u.inside); }
});
test('a machine gunner pins infantry down', () => {
  const go = (type) => { const w = mk(), f = field(w), g = w.addUnit(type, 0, f.x, f.z), t = w.addUnit('rifle', 1, f.x - 12, f.z + 18); t.hp = t.mhp = 9999; w.command(1, [t.id], { t: 'move', x: f.x + 14, z: f.z + 18 }); w.command(0, [g.id], { t: 'attack', id: t.id }); const x = t.x; run(w, 4); return t.x - x; };
  const free = go('at'), pinned = go('mgun'); assert.ok(free > 14 && pinned < free * .75, `${pinned} against ${free}`);
});
test('incendiary rockets leave burning ground and reach into houses', () => {
  const w = mk(), f = field(w), h = w.addBuilding('house', -1, f.cx, f.cz, true), g = w.addUnit('rifle', 1, h.x, h.z + 6); assert.ok(w.tryEnter(g, h)); const a = w.addUnit('flame', 0, h.x, h.z + 20); a.hp = a.mhp = 9999; w.command(0, [a.id], { t: 'attack', id: h.id }); let burn = 0; run(w, 25, (e) => { if (e.t === 'burn') burn++; }); assert.ok(burn > 0); assert.ok(g.dead, 'the man inside still lives'); assert.ok(!h.dead && h.p === -1, 'house stands empty');
  const w2 = mk(), q = field(w2), v = w2.addUnit('rifle', 1, q.x, q.z); w2.fires.push({ x: q.x, z: q.z, r: 4.4, until: w2.time + 7, dps: 13, p: 0, src: { p: 0 } }); run(w2, 2); assert.ok(v.hp < v.mhp && Math.hypot(v.x - q.x, v.z - q.z) > 3, 'steps out of the fire');
});
test('mines are hidden, blow up vehicles, let soldiers pass and can be found and cleared', () => {
  const w = mk(), f = field(w), m = w.addBuilding('mines', 0, f.cx, f.cz, true), eyes = w.addUnit('rifle', 1, m.x + 12, m.z); w.updateVision(); assert.ok(!w.visible(1, m) && w.visible(0, m)); eyes.hp = 0; w.remove(eyes);
  const s = w.addUnit('rifle', 1, m.x - 10, m.z); w.command(1, [s.id], { t: 'move', x: m.x + 10, z: m.z }); run(w, 6); assert.equal(s.hp, s.mhp); assert.ok(s.x > m.x + 6); const j = w.addUnit('jeep', 1, m.x - 14, m.z), t = w.addUnit('tank', 1, m.x - 24, m.z); w.command(1, [j.id], { t: 'move', x: m.x + 14, z: m.z }); run(w, 4); assert.ok(j.dead); assert.ok(w.visible(1, m) || !w.players[1].vis[cellOf(m.z) * N + cellOf(m.x)]); assert.ok(m.hp < m.mhp && !m.dead); m.spotted = 0; /* or the tank goes round it */ w.command(1, [t.id], { t: 'move', x: m.x + 24, z: m.z }); run(w, 7); assert.ok(!t.dead && t.hp < t.mhp * .75, 'tank ' + t.hp);
  const w2 = mk(), g = field(w2), n = w2.addBuilding('mines', 0, g.cx, g.cz, true), e = w2.addUnit('eng', 1, n.x + 13, n.z); run(w2, 1); assert.ok(w2.visible(1, n), 'engineer sees them'); w2.command(1, [e.id], { t: 'enter', id: n.id }); run(w2, 8); assert.ok(n.dead && !e.dead);
  const w3 = mk(), k = field(w3), o = w3.addBuilding('mines', 0, k.cx, k.cz, true); w3.addBuilding('tower', 1, k.cx + 6, k.cz, true); run(w3, 1); assert.ok(w3.visible(1, o), 'watchtower sees them');
});
test("dragon's teeth stop tanks, not soldiers", () => {
  const w = mk(), f = field(w), k = f.cz * N + f.cx; for (let i = -2; i < 3; i++) w.addBuilding('teeth', 0, f.cx + i, f.cz, true); assert.ok(w.passable(k, true) && !w.passable(k, false));
  const s = w.addUnit('rifle', 1, f.x, f.z - 10), t = w.addUnit('tank', 1, f.x + 3, f.z - 22); w.command(1, [s.id], { t: 'move', x: f.x, z: f.z + 10 }); w.command(1, [t.id], { t: 'move', x: f.x, z: f.z + 22 }); let through = false; for (let i = 0; i < 20 * 12; i++) { w.step(); w.events.length = 0; if (cellOf(t.z) === f.cz && Math.abs(t.x - f.x) < 9) through = true; } assert.ok(s.z > f.z + 6); assert.ok(!through && t.z > f.z + 12, 'tank drives round');
});
test('walls, mines and barriers do not keep a beaten player alive, nor extend the base', () => {
  const w = mk(), f = field(w); w.addBuilding('teeth', 1, f.cx, f.cz, true); assert.ok(!w.canPlace(1, 'power', f.cx + 2, f.cz)); w.addBuilding('power', 1, f.cx - 5, f.cz, true); assert.ok(w.canPlace(1, 'power', f.cx + 2, f.cz)); for (const b of w.blds.slice()) if (b.p === 1 && !b.d.minor) w.remove(b); run(w, 2); assert.ok(!w.players[1].alive);
});
test('hospital, fuel depot and howitzer pit do their work', () => {
  const w = mk(), f = field(w), p = w.players[0]; w.addBuilding('power', 0, f.cx - 8, f.cz - 6, true); w.addBuilding('hospital', 0, f.cx, f.cz, true); const u = w.addUnit('rifle', 0, f.x, f.z + 10); u.hp = 12; const c0 = p.stats.earned; run(w, 10); assert.ok(u.hp > u.mhp * .6, 'healed to ' + u.hp); assert.ok(p.stats.earned < c0 + 1); const d = w.addBuilding('fuel', 0, f.cx + 5, f.cz, true); run(w, 5); assert.ok(p.stats.earned - c0 > 35); const near = w.addUnit('jeep', 0, d.x + 10, d.z); w.kill(d, null); assert.ok(near.dead || near.hp < near.mhp * .8, 'explosion');
  const h = w.addBuilding('howpit', 0, f.cx - 5, f.cz, true), e = w.addUnit('tank', 1, f.x + 60, f.z); e.hp = e.mhp = 9999; w.addUnit('jeep', 0, f.x + 30, f.z).d = { ...UNITS.jeep, w: [] }; run(w, 25); assert.ok(e.hp < 9999, 'never hit'); assert.ok(h.cd.length === 1);
  assert.equal(BUILDINGS.fuel.limit, 3); p.count.fuel = 2; p.count.hq = 1; p.count.depot = 1; p.count.barracks = 1; assert.ok(w.canBuild(p, 'fuel')); p.count.fuel = 3; assert.ok(!w.canBuild(p, 'fuel'));
});
test('a shot in flight, which is only a point with an owner, can be asked whether it is visible', () => {
  const w = mk(), s = w.players[0].start, e = w.players[1].start; run(w, 1); // the picture asks this for every enemy shell and every smoke puff
  for (const p of [1, -5]) { assert.equal(w.visible(0, { x: s.x, z: s.z, p, kind: 'u' }), true); assert.equal(w.visible(0, { x: e.x, z: e.z, p, kind: 'u' }), false); }
});

test('Altmark: three ways over the river, each enough on its own, and no fourth', async () => {
  const { MAPS } = await import('../src/sim/map.js'), { World } = await import('../src/sim/world.js'), map = MAPS.find((m) => m.id === 'altmark'), w = new World({ map, seed: 3, credits: 0, players: [0, 1, 2, 3].map((i) => ({ faction: i & 1, team: i, level: null, color: i, name: 'p' + i, start: i })) }), N = Math.sqrt(w.block.length);
  // a path over free ground from base 0 to every other, with some of the crossings closed. Along the river: u, across: v
  const cell = (x, z) => Math.floor((z + N * 2) / 4) * N + Math.floor((x + N * 2) / 4), way = (shut) => { const ok = (k) => { if (w.block[k]) return false; const x = (k % N + .5) * 4 - N * 2, z = ((k / N | 0) + .5) * 4 - N * 2, u = (x + z) * .7071, v = (x - z) * .7071; return !shut.some((c) => Math.abs(u - c) < 60 && Math.abs(v - 26 * Math.sin(u / 70)) < 14); }, s = w.players.map((p) => w.freeNear(p.start.x + 14, p.start.z + 14, 'tank')), seen = new Uint8Array(N * N), q = [cell(s[0].x, s[0].z)]; seen[q[0]] = 1; for (let i = 0; i < q.length; i++) for (const d of [1, -1, N, -N]) { const k = q[i] + d; if (k >= 0 && k < N * N && !seen[k] && ok(k)) { seen[k] = 1; q.push(k); } } return s.map((p) => seen[cell(p.x, p.z)]); };
  assert.deepEqual(way([]), [1, 1, 1, 1]); const C = [-172, 0, 172]; for (const open of C) assert.deepEqual(way(C.filter((c) => c !== open)), [1, 1, 1, 1], `only the crossing at ${open}`); assert.ok(way(C).includes(0), 'with all three closed nobody gets over');
});

test('the computer keeps the ground for its runway free, and every order for a part of an airfield ends in one', { timeout: 100000 }, async () => {
  const { build } = await import('../src/sim/match.js'); let got = 0; const orders = {}, PARTS = ['airport', 'runway', 'hangar']; for (const [map, seed] of [[3, 4], [3, 11]] /* matches in which the base lives long enough and the money is there: two of three, 10 of the first 14 seeds */) { const w = build({ map, seed, credits: 10000, players: [0, 1].map((f, i) => ({ faction: f, team: i, level: 3, color: i, name: 'c' + i, start: i })) }), st = w.startProd.bind(w); w.startProd = (i, t) => { if (PARTS.includes(t) && i === 0) orders[t] = (orders[t] || 0) + 1; return st(i, t); }; while (!w.over && w.time < 800 && !PARTS.every((t) => w.players[0].count[t])) { w.step(); w.events.length = 0; } got += PARTS.every((t) => w.players[0].count[t]); } assert.equal(got, 2, 'airfields'); assert.deepEqual(orders, { airport: 2, runway: 2, hangar: 2 });
});
test('a storage tank goes up when it is destroyed, and a single one does not take the whole tank farm with it', () => {
  const m = MAPS.findIndex((q) => q.lay === 'refinery'), w = new World({ map: MAPS[m], seed: 1, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, name: 'p' + i })) }); w.checkEnd = () => {}; const tanks = w.blds.filter((b) => b.type === 'tankf'), t = tanks[0], n = tanks.length;
  const u = w.addUnit('jeep', 0, t.x + 9, t.z), far = w.addUnit('jeep', 0, t.x + 40, t.z), h = u.hp, f = far.hp; w.kill(t, null); for (let i = 0; i < 40; i++) w.step(); assert.ok(u.dead || u.hp < h * .8, `the jeep beside it still has ${u.hp} of ${h}`); assert.equal(far.hp, f); assert.equal(w.blds.filter((b) => b.type === 'tankf').length, n - 1);
});
test('among works the computers move their men into the halls', () => {
  const m = MAPS.findIndex((q) => q.lay === 'station'), w = new World({ map: MAPS[m], hold: 1, seed: 7, credits: 10000, players: [0, 1].map((i) => ({ faction: i, color: i, level: 2, team: i, name: 'c' + i })) }); w.ais ||= []; for (const p of w.players) new AI(w, p);
  const seen = new Set(); for (let t = 0; t < 12 * 60 * 20 && seen.size < 2 && !w.over; t++) { w.step(); w.events.length = 0; if (t % 40 === 0) for (const u of w.units) if (u.inside && w.ents.get(u.inside)?.d.neutral) seen.add(u.inside); } assert.ok(seen.size >= 2, `${seen.size} works held after ${(w.time / 60).toFixed(1)} minutes`);
});
