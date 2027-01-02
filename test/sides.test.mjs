// The two sides fight in different ways: what only one of them has, and that the other one cannot get at it
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { build } from '../src/sim/match.js'; import { exec } from '../src/sim/cmd.js'; import { freeze, thaw } from '../src/sim/save.js';
import { POWERS, DOCTRINE, UNITS, BUILDINGS, FACTION_MOD, unitDef, powersOf, isOf } from '../src/sim/data.js';
// f: the side of player 0. Nobody shoots on his own and there is always power enough
const mk = (f = 0, map = 5, level = null) => { const w = build({ map, seed: 5, credits: 50000, players: [0, 1].map((i) => ({ faction: i ? (f ? 0 : 1) : f, nat: 0, color: i, level, team: i, name: 'P' + i, start: i })) }); w.powered = () => true; return w; };
const run = (w, s) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; } };
const hq = (w, p) => w.blds.find((b) => b.p === p && b.type === 'hq');
const put = (w, t, p, near = hq(w, p)) => { for (let r = 5; r < 22; r++) for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (Math.max(Math.abs(x), Math.abs(z)) === r && near.cx + x > 1 && near.cz + z > 1 && w.canPlace(p, t, near.cx + x, near.cz + z)) return w.addBuilding(t, p, near.cx + x, near.cz + z, true); throw new Error('no room for ' + t); };
const base = (w, p, ...l) => { const b = l.map((t) => put(w, t, p)); w.refreshPlayers(); for (const k in w.players[p].powers) w.players[p].powers[k].t = 0; return b; };
const look = (w, p, o, r = 30) => { w.players[p].reveals.push({ x: o.x, z: o.z, r, until: 1e9 }); w.updateVision(); };

test('each side has its own orders to give, and cannot give those of the other', () => {
  assert.deepEqual([0, 1].map((f) => powersOf(f).filter((k) => POWERS[k].fac !== undefined)), [['recon'], ['echelon']]);
  for (const f of [0, 1]) { const w = mk(f), e = hq(w, 1); base(w, 0, 'radar', 'tech'); look(w, 0, e); for (const k of ['recon', 'echelon']) { assert.equal(exec(w, 0, ['power', k, e.x, e.z]), POWERS[k].fac === f, k + ' for side ' + f); } }
});
test('Soviet works get quicker at what they go on making, and only at that', () => {
  const w = mk(1), p = w.players[0]; base(w, 0, 'power', 'depot', 'barracks', 'factory'); const at = () => w.haste(p, 'tank'), v = [at()]; for (let i = 0; i < 8; i++) { w.deliver(p, 'tank'); v.push(at()); }
  for (let i = 1; i <= 5; i++) assert.ok(v[i] > v[i - 1] + .05, 'no quicker after ' + i); assert.equal(v[8], v[5], 'without end'); assert.equal(w.haste(p, 'ifv'), 1); assert.equal(w.haste(p, 'rifle'), 1); w.deliver(p, 'rifle'); assert.equal(at(), v[5], 'soldiers have nothing to do with it'); w.deliver(p, 'ifv'); assert.equal(at(), 1, 'something else in between');
  const n = mk(0), q = n.players[0]; base(n, 0, 'power', 'depot', 'barracks', 'factory'); for (let i = 0; i < 4; i++) n.deliver(q, 'tank'); assert.equal(n.haste(q, 'tank'), 1);
});
test('the clock says the same: four tanks in a row take a Soviet factory less than four times one', () => {
  const T = (f) => { const w = mk(f), p = w.players[0]; base(w, 0, 'power', 'depot', 'barracks', 'factory'); const n = () => w.units.filter((u) => u.p === 0 && u.type === 'tank').length, n0 = n(), t = []; w.startProd(0, 'tank', 4); for (let i = 0; i < 20 * 200 && t.length < 4; i++) { w.step(); w.events.length = 0; if (n() > n0 + t.length) t.push(w.time); } return t; };
  const [a, , , d] = T(1), [e, , , h] = T(0); assert.ok(d < a * 3.75, `${a} then ${d}`); assert.ok(Math.abs(h - e * 4) < 1, `${e} then ${h}`);
});
test('a Soviet depot brings two trucks and a quota for up to three depots; one of NATO brings one truck and nothing else', () => {
  for (const f of [0, 1]) {
    const w = mk(f), p = w.players[0], n = () => w.units.filter((u) => u.p === 0 && u.type === 'truck').length, b = put(w, 'depot', 0); b.build = .5; run(w, 2); assert.equal(n(), f ? 2 : 1);
    for (const u of w.units.slice()) if (u.type === 'truck') w.remove(u); const per = () => { w.refreshPlayers(); const c = p.credits; run(w, 10); return p.credits - c; }; const one = per(); assert.ok(f ? Math.abs(one - 10 * DOCTRINE[1].quota) < .5 : one === 0, 'one depot: ' + one);
    if (!f) continue; put(w, 'depot', 0); put(w, 'depot', 0); const three = per(); assert.ok(Math.abs(three - one * 3) < 1, 'three: ' + three); put(w, 'depot', 0); assert.ok(Math.abs(per() - three) < 1, 'a fourth one is worth nothing');
  }
});
test('crews of NATO need a third less experience, and every second one comes as a veteran while the Division HQ stands', () => {
  const rank = (f, k) => { const w = mk(f), u = w.addUnit('tank', 0, 0, 0), t = w.addUnit('jeep', 1, 9, 0); u.xp = u.d.cost * 3 * k; w.kill(t, u); return u.rank; }; assert.equal(rank(0, .8), 1); assert.equal(rank(0, .5), 0); assert.equal(rank(1, .8), 0); assert.equal(rank(1, 1), 1);
  for (const f of [0, 1]) { const w = mk(f), p = w.players[0]; const [, , , , hq2] = base(w, 0, 'power', 'depot', 'barracks', 'factory', 'tech'), made = (t) => { const s = new Set(w.units); w.deliver(p, t); return w.units.filter((u) => !s.has(u)); }; for (const t of ['tank', 'rifle']) assert.deepEqual([1, 2, 3, 4].map(() => { const r = new Set(made(t).map((u) => u.rank)); assert.equal(r.size, 1, 'a squad is one crew'); return [...r][0]; }), f ? [0, 0, 0, 0] : [0, 1, 0, 1], t); for (let i = 0; i < 2; i++) assert.ok(made('truck').every((u) => !u.rank)); w.kill(hq2, null); w.refreshPlayers(); for (let i = 0; i < 2; i++) assert.ok(made('tank').every((u) => !u.rank), 'still trained without a school'); }
});
test('repairs cost NATO half', () => {
  const c = [0, 1].map((f) => { const w = mk(f), p = w.players[0], b = hq(w, 0); b.hp = b.mhp * .5; b.repair = true; const c0 = p.credits; run(w, 5); return c0 - p.credits; }); assert.ok(c[0] > 5 && Math.abs(c[1] / c[0] - 2) < .05, c.join());
});
test('a radar of NATO shows the gun that shells it, for a while', () => {
  const go = (f, ...own) => { const w = mk(f), t = hq(w, 0); if (own.length) base(w, 0, ...own); const g = w.addUnit('arty', 1, t.x + 75, t.z + 75); w.updateVision(); assert.ok(!w.visible(0, g), 'seen before it fired'); w.fire(g, 'how', t); w.updateVision(); const a = w.visible(0, g); w.units.splice(w.units.indexOf(g), 1); w.units.push(g); g.cd[0] = 1e9; run(w, DOCTRINE[0].trace + 1); return [a, w.visible(0, g)]; };
  assert.deepEqual(go(0, 'radar'), [true, false]); assert.deepEqual(go(0), [false, false], 'without a radar'); assert.deepEqual(go(1, 'radar'), [false, false], 'the Soviets');
  const w = mk(0), t = hq(w, 1); base(w, 0, 'radar'); const g = w.addUnit('arty', 1, t.x + 60, t.z + 60); w.fire(g, 'how', { x: t.x + 5, z: t.z, y: 0 }); w.updateVision(); assert.ok(!w.visible(0, g), 'a shell nobody sees come down tells nothing');
});
test('nothing bombs from off the map any more', () => {
  assert.deepEqual(Object.keys(POWERS).sort(), ['echelon', 'guard', 'missile', 'para', 'recon']); for (const f of [0, 1, 2]) { const w = mk(f), e = hq(w, 1); base(w, 0, 'power', 'depot', 'barracks', 'factory', 'radar', 'tech', 'airport'); look(w, 0, e); for (const k of ['guided', 'barrage', 'strike']) assert.equal(exec(w, 0, ['power', k, e.x, e.z]), false, k); let n = 0; for (let i = 0; i < 20 * 15; i++) { w.step(); n += w.events.filter((o) => o.t === 'blast').length; w.events.length = 0; } assert.equal(n, 0); assert.equal(e.hp, e.mhp); }
});
test('the second echelon leaves the base for the place it was sent to, and costs nothing', () => {
  const w = mk(1), p = w.players[0], h = hq(w, 0); base(w, 0, 'power', 'depot', 'barracks', 'factory', 'radar', 'tech'); for (const u of w.units.slice()) w.remove(u); const to = w.freeNear(h.x + (h.x < 0 ? 60 : -60), h.z, 'tank'), c = p.credits; w.usePower(0, 'echelon', to.x, to.z); w.tickProd = () => {}; run(w, 6); const men = w.units.filter((u) => u.p === 0 && u.type === 'rifle'), on = (t) => men.filter((u) => u.inside && w.ents.get(u.inside).type === t).length; assert.deepEqual([men.length, on('tank'), on('ifv')], [16, 8, 8], 'everybody rides'); run(w, 8); const n = (t) => w.units.filter((u) => u.p === 0 && u.type === t).length; assert.deepEqual([n('rifle'), n('tank'), n('ifv')], [16, 1, 1]); assert.ok(p.credits >= c); run(w, 14); const near = w.units.filter((u) => u.p === 0 && Math.hypot(u.x - to.x, u.z - to.z) < 25).length; assert.ok(near > 13, near + ' arrived'); assert.ok(men.every((u) => !u.inside), 'and gets off there'); assert.ok(men.every((u) => u.y - w.h(u.x, u.z) < .1));
});
test('the same place in the army, another job: rocket trucks, gunships and carriers', () => {
  const can = (f, ...own) => { const w = mk(f); base(w, 0, 'power', 'depot', 'barracks', 'factory', ...own); return w.canBuild(w.players[0], 'mlrs'); }; assert.deepEqual([can(0), can(0, 'radar'), can(0, 'radar', 'tech')], [false, false, true]); assert.deepEqual([can(1), can(1, 'radar')], [false, true]);
  for (const t of ['heli', 'ifv']) for (const f of [0, 1]) { const w = mk(f), c = w.addUnit(t, 0, 0, 0, t === 'heli' ? { alt: 13 } : {}), l = [...w.addSquad('rifle', 0, 4, 4), ...w.addSquad('rifle', 0, -4, 4)]; assert.equal(l.filter((u) => w.board(u, c)).length, t === 'heli' ? f ? 8 : 0 : f ? 12 : 10, t + ' of side ' + f); if (!f) continue; w.command(0, [c.id], { t: 'unload' }); let low = 0; for (let i = 0; i < 200; i++) { const n = c.cargo.length; w.step(); w.events.length = 0; if (c.cargo.length < n) low = Math.max(low, c.alt || 0); } assert.equal(c.cargo.length, 0, 'they never got out'); if (t === 'heli') assert.ok(low > 6 && low < 8, 'they slide down ropes, from ' + low + ' m'); assert.ok(l.every((u) => !u.inside && !u.drop && Math.abs(u.y - w.h(u.x, u.z)) < .05), 'everybody stands on the ground'); assert.ok(c.d.w.length, 'and it fights'); }
  const far = (f) => { const u = mk(f).addUnit('mlrs', 0, 0, 0); return [u.d.spreadMul, u.d.rangeMul]; }; assert.ok(far(0)[0] < far(1)[0] * .6 && far(0)[1] > far(1)[1]);
});
test('a squad is as strong as its side wants it, and costs what the list says', () => {
  for (const f of [0, 1, 2]) { const w = mk(f), p = w.players[0]; for (const t of Object.keys(UNITS)) { if (!isOf(UNITS[t], f)) continue; const d = unitDef(t, f), c = w.cost(p, t); assert.ok(Number.isInteger(c) && c % 10 === 0, t + ' ' + c); assert.ok(Math.abs(d.cost * (d.squad || 1) - c) < .01, t); if (d.squad) { const l = w.addSquad(t, 0, 0, 0); assert.equal(l.length, d.squad); } } } assert.deepEqual([0, 1, 2].map((f) => unitDef('rifle', f).squad), [6, 8, 7]);
  for (const t in FACTION_MOD) assert.ok(UNITS[t] && FACTION_MOD[t].length === 3, t); for (const [t, d] of Object.entries({ ...UNITS, ...BUILDINGS })) for (const f of [0, 1, 2]) { if (!isOf(d, f)) continue; const D = UNITS[t] ? unitDef(t, f) : d, s = Array.isArray(D.tip) ? D.tip[f] : D.tip; assert.ok(typeof s === 'string' && s.length > 8, t); }
});
test('a match saved before there were such orders goes on with those of its side', () => {
  const w = mk(1); base(w, 0, 'radar', 'tech'); const p = w.players[0]; p.powers = { recon: { t: 5, ok: true }, strike: { t: 1, ok: false }, para: { t: 1, ok: false }, missile: { t: 1, ok: false } }; delete p.line; delete w.powered; const v = thaw(freeze(w), true); assert.deepEqual(Object.keys(v.players[0].powers).sort(), [...powersOf(1)].sort()); v.powered = () => true; run(v, 3); const q = v.players[0]; assert.ok(q.line, 'nothing to keep count with'); v.inLine(q, 'rifle'); assert.equal(q.line.inf.n, 1); assert.equal(v.players[0].powers.echelon.ok, true);
});
test('the computer fights in the way of its side', () => {
  const used = [{}, {}]; const all = () => used[0].recon && used[1].echelon; for (const map of [5, 0]) { const w = build({ map, seed: 1, credits: 10000, players: [0, 1].map((i) => ({ faction: i, nat: 0, color: i, level: 3, team: i, name: 'P' + i, start: i })) }); for (let i = 0; i < 20 * 60 * 14 && !w.over && !all(); i++) { w.step(); for (const o of w.events) if (o.t === 'power') used[o.p][o.k] = (used[o.p][o.k] || 0) + 1; w.events.length = 0; } }
  assert.ok(used[0].recon && used[1].echelon, JSON.stringify(used)); assert.ok(!used[0].echelon && !used[1].recon);
});
test('what a recon flight shows, the whole team sees, and only the team', () => {
  const m = MAPS.findIndex((q) => q.id === 'val-brenada'), w = new World({ map: MAPS[m], seed: 3, credits: 0, players: [0, 1, 0, 1].map((team, i) => ({ faction: team, color: i, team, level: null, name: 'p' + i, start: i })) }); w.updateVision();
  let at = null; for (let k = 0; k < w.map.N ** 2 && at === null; k += 7) if (!w.players.some((p) => p.vis[k])) at = k; const N = w.map.N, x = (at % N + .5) * 4 - w.map.HALF, z = ((at / N | 0) + .5) * 4 - w.map.HALF;
  look(w, 0, { x, z }, 20); assert.deepEqual(w.players.map((p) => p.vis[at]), [1, 0, 1, 0]); assert.equal(w.players[2].seen[at], 1, 'and the ally keeps the ground on the map');
});
