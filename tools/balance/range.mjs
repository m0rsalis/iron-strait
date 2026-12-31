// The proving ground: a small flat field on which any two units of the game fight each other under its real rules, thousands of times a minute. Everything the balance matrix says
// comes from here (matrix.mjs), and the tests use the same field, so the page and the game cannot drift apart.
import { World } from '../../src/sim/world.js';
import { fit } from '../../src/sim/map.js';
import { UNITS, BUILDINGS, WEAPONS, unitDef } from '../../src/sim/data.js';
const N = 64, HN = N * 2 + 1, HALF = N * 2, cell = (v) => Math.floor((v + HALF) / 4);
// as soon as a ship takes part the field is open sea
const afloat = (...l) => l.some((t) => UNITS[t]?.cls === 'ship');
const flat = (sea, N = 64, HN = N * 2 + 1, HALF = N * 2) => ({ def: { theme: 'clear', id: 'range' }, bridges: [], N, SIZE: N * 4, HN, HALF, H: new Float32Array(HN * HN).fill(sea ? -9 : 4), road: new Uint8Array(HN * HN), roadLines: [], roadCell: new Uint8Array(N * N), block: new Uint8Array(N * N), nobuild: new Uint8Array(N * N), forest: null, trees: [], rocks: [], neutral: [], nodes: [], starts: [{ x: -100, z: 0 }, { x: 100, z: 0 }], village: null, hamlets: [], flats: [], props: [], paved: null });
class Range extends World { setupStart() {} checkEnd() {} powered() { return true; } layPoints() { super.layPoints(); this.points = []; } }
// how the one who is attacked stands. For soldiers, for vehicles
export const STATES = { inf: ['open', 'hole', 'trench', 'house', 'wood', 'bags'], veh: ['front', 'side', 'rear', 'berm', 'pit'], bld: ['front'], air: ['front'], ship: ['front'] };
export const statesOf = (b) => { if (BUILDINGS[b]) return STATES.bld; const d = UNITS[b]; return d.cls === 'veh' ? STATES.veh.filter((s) => !(s === 'berm' || s === 'pit') || d.berm) : d.cls === 'inf' ? STATES.inf.filter((s) => s !== 'house' || d.garrison) : STATES[d.cls]; };
const bld = (t) => !!BUILDINGS[t], defOf = (t, f) => bld(t) ? BUILDINGS[t] : unitDef(t, f);
// how far it reaches with what it has against that target
export const reach = (t, f, foe) => { const d = defOf(t, f), air = UNITS[foe]?.cls === 'air'; let r = 0; for (const k of bld(t) ? d.wp : d.w) { const w = WEAPONS[k]; if (air ? !w.a : w.g === 0 && !(w.n && UNITS[foe]?.cls === 'ship')) continue; r = Math.max(r, w.range * (d.rangeMul || 1)); } return r; };
const EAST = Math.PI / 2;
// Puts both of them on the field. a attacks from the west, b is attacked. fa: the side of a (0 NATO, 1 USSR); pid 0 is always a. Both of them know where the other one is
function field(a, b, state, fa, seed, dist) {
  const w = new Range({ mapData: flat(afloat(a, b)), seed, credits: 0, players: [fa, 1 - fa].map((f, i) => ({ faction: f, nat: 0, color: i, team: i, level: null, name: 'p' + i, start: i })) }), X = 24, cx = cell(X), cz = N / 2; fit(N);
  for (const p of w.players) p.reveals.push({ x: 0, z: 0, r: 200, until: 1e9 });
  const run = (n) => { for (let i = 0; i < n; i++) { w.step(); w.events.length = 0; } };
  if (state === 'wood') for (let j = -4; j <= 4; j++) for (let i = -1; i <= 5; i++) w.block[(cz + j) * N + cx + i] = 2;
  const B = bld(b) ? [w.addBuilding(b, 1, cx, cz - (BUILDINGS[b].h >> 1), true)] : w.addSquad(b, 1, X + 2, 2);
  const ids = B.map((u) => u.id), look = state === 'side' ? 0 : state === 'rear' ? EAST : -EAST; for (const u of B) if (u.kind === 'u') { u.hd = u.phd = look; if (u.d.turret) u.tur = look; }
  if (state === 'hole' || state === 'berm') { for (const u of B) u.front = -EAST; w.command(1, ids, { t: 'dig' }); run(400); }
  if (state === 'trench') { const on = new Set(B.map((u) => cell(u.z) * N + cell(u.x))); for (const k of on) w.addBuilding('trench', 1, k % N, k / N | 0, true); }
  if (state === 'bags') { const at = new Map(); for (const u of B) { const j = cell(u.z), i = cell(u.x); at.set(j, Math.min(at.get(j) ?? 99, i)); } for (const [j, i] of at) { w.addBuilding('bags', 1, i - 1, j, true); for (const u of B) if (cell(u.z) === j) { u.x = u.px = i * 4 - HALF + 1; w.hashMove(u); } } for (const u of B) u.hold = 1; }
  if (state === 'house') { const h = w.addBuilding('house', -1, cx + 2, cz, true); w.command(1, ids, { t: 'enter', id: h.id }); for (let i = 0; i < 400 && B.some((u) => !u.inside); i++) run(1); }
  if (state === 'pit') { const h = w.addBuilding('tankpit', 1, cx + 2, cz, true, 3); w.command(1, ids, { t: 'man', id: h.id }); for (let i = 0; i < 500 && B.some((u) => !u.pit); i++) run(1); for (const u of B) { u.hd = -EAST; } }
  if (B[0].d.dep || B[0].d.alt) run(200); // guns dig in, helicopters go up
  const e = state === 'house' ? w.ents.get(B[0].inside) || B[0] : B[0], A = w.addSquad(a, 0, e.x - (e.kind === 'b' ? e.d.w * 2 : 0) - dist, 2); for (const u of A) { u.hd = u.phd = EAST; if (u.d.turret) u.tur = EAST; }
  return { w, A, B, look, ready: state === 'hole' ? B.every((u) => u.hole) : state === 'berm' ? B.every((u) => u.berm) : state === 'house' ? B.every((u) => u.inside) : state === 'pit' ? B.every((u) => u.pit) : state === 'trench' ? B.every((u) => w.dug(u)) : true, e };
}
const life = (l) => { let s = 0, m = 0; for (const u of l) { m += u.mhp; s += u.dead ? 0 : Math.max(0, u.hp); } return s / m; }, up = (l) => l.filter((u) => !u.dead).length;
// They meet: a comes from out of reach and b does what the game makes it do. Seconds from the first shot until one side is gone (or `most`), what is left of both in %, and who won
export function duel(a, b, { state = statesOf(b)[0], fa = 0, seed = 1, most = 150 } = {}) {
  const near = state === 'side' || state === 'rear', d0 = near ? 20 : Math.min(afloat(a, b) ? 135 : 100, Math.max(reach(a, fa, b), reach(b, 1 - fa, a), 24) + (state === 'house' ? 14 : 8)), { w, A, B, e, ready } = field(a, b, state, fa, seed, d0); let t0 = 0; const fire = w.fire; w.fire = function (...q) { if (!t0) t0 = w.time; return fire.apply(this, q); };
  const ids = A.map((u) => u.id); w.command(0, ids, { t: 'amove', x: e.x - 3, z: 2 }); const start = w.time; let again = 0;
  while (up(A) && up(B) && w.time - (t0 || start) < most) { w.step(); w.events.length = 0; if (w.time - again > 4) { again = w.time; const idle = A.filter((u) => !u.dead && u.order.t === 'idle'), t = B.find((u) => !u.dead); if (idle.length && t) w.command(0, idle.map((u) => u.id), { t: 'attack', id: t.inside || t.id }); } }
  const la = life(A), lb = life(B); return { t: w.time - (t0 || start), a: Math.round(la * 100), b: Math.round(lb * 100), win: !up(B) ? 'a' : !up(A) ? 'b' : '', ready };
}
// Only a shoots, from a place where it can, at one that neither shoots back nor moves. Seconds from the first shot, and with how many hits. Nobody left alive counts, `left`: % if the time runs out
export function kill(a, b, { state = statesOf(b)[0], fa = 0, seed = 1, most = 150 } = {}) {
  const w0 = WEAPONS[(bld(a) ? BUILDINGS[a].wp : unitDef(a, fa).w)[0]], R = reach(a, fa, b), min = w0?.min || 0, d = Math.max(min + 10, Math.min(R * .7, bld(a) ? 36 : 60)); let F;
  if (bld(a)) { F = field(UNITS[b] ? 'eng' : 'eng', b, state, fa, seed, 90); for (const u of F.A) F.w.remove(u); const c = BUILDINGS[a]; F.A = [F.w.addBuilding(a, 0, cell(F.e.x - d) - c.w, N / 2 - (c.h >> 1), true)]; } else F = field(a, b, state, fa, seed, d);
  const { w, A, B, look, e, ready } = F; let t0 = 0, hits = 0; const fire = w.fire, dmg = w.damage; w.fire = function (s, ...q) { if (B.includes(s)) return; if (!t0 && A.includes(s)) t0 = w.time; return fire.call(this, s, ...q); }; w.damage = function (t, ...q) { const h = t.hp; dmg.call(this, t, ...q); if (B.includes(t) && t.hp < h) hits++; };
  for (const u of B) if (!u.hold) u.hold = 1; if (!bld(a)) w.command(0, A.map((u) => u.id), { t: 'attack', id: e.id }); const start = w.time; let again = w.time;
  while (up(B) && w.time - (t0 || start) < most) { if (B[0].kind === 'u' && B[0].d.cls === 'veh') B[0].hd = look; w.step(); w.events.length = 0; if (!bld(a) && w.time - again > 2) { again = w.time; const idle = A.filter((u) => u.order.t === 'idle'), t = B.find((u) => !u.dead); if (idle.length && t) w.command(0, idle.map((u) => u.id), { t: 'attack', id: t.inside || t.id }); } }
  return { t: w.time - (t0 || start), hits, left: Math.round(life(B) * 100), ready };
}
// The same money on both sides, walking at each other. What a keeps minus what b keeps, in % of the money: 100 is a win without a scratch, -100 a loss without one
// Whole units on both sides, as many as make the money equal: with a fixed budget one dear tank would sometimes meet three cheap ones
const even = (ca, cb, lo, hi) => { let best = [1, 1, 9]; for (let n = 1; n * ca <= hi; n++) { const m = Math.max(1, Math.round(n * ca / cb)), s = Math.min(n * ca, m * cb), off = Math.abs(n * ca - m * cb) / Math.max(n * ca, m * cb) + (s < lo ? (lo - s) / lo : 0) + s / hi * .03; if (off < best[2]) best = [n, m, off]; } return best; };
export function trade(a, b, { fa = 0, seed = 1, money = 7000, most = 150 } = {}) {
  const w = new Range({ mapData: flat(afloat(a, b)), seed, credits: 0, players: [fa, 1 - fa].map((f, i) => ({ faction: f, nat: 0, color: i, team: i, level: null, name: 'p' + i, start: i })) }); for (const p of w.players) p.reveals.push({ x: 0, z: 0, r: 200, until: 1e9 });
  const C = [a, b].map((t, p) => bld(t) ? BUILDINGS[t].cost : w.cost(w.players[p], t)), N = even(...C, money, money * 2);
  const S = [a, b].map((t, p) => { const c = C[p], n = N[p], l = []; for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * 9; if (bld(t)) l.push(w.addBuilding(t, p, cell(p ? 34 : -34), cell(z), true)); else l.push(...w.addSquad(t, p, p ? 38 : -38, z)); } for (const u of l) if (u.kind === 'u') u.hd = p ? -EAST : EAST; return { l, spent: n * c }; });
  const start = w.time; let again = -9; while (up(S[0].l) && up(S[1].l) && w.time - start < most) { if (w.time - again > 6) { again = w.time; S.forEach((s, p) => { const u = s.l.filter((q) => q.kind === 'u' && !q.dead && (q.order.t === 'idle' || w.time === start)).map((q) => q.id); if (u.length) w.command(p, u, { t: 'amove', x: p ? -34 : 34, z: 0 }); }); } w.step(); w.events.length = 0; }
  return Math.round(100 * (life(S[0].l) - life(S[1].l)));
}
// One flight of a plane: it comes in with everything it carries, attacks until that is used up or the target is gone, and turns for home. What is left of the target and of the plane in %, and how long it took.
// `guns`: what else stands beside the target, to see whether the plane gets away
export function sortie(a, b, { fa = 0, seed = 1, n = 1, guns = [], most = 90 } = {}) {
  const w = new Range({ mapData: flat(afloat(b), 128), seed, credits: 0, players: [fa, 1 - fa].map((f, i) => ({ faction: f, nat: 0, color: i, team: i, level: null, name: 'p' + i, start: i })) }); fit(128); const at = (v) => Math.floor((v + 256) / 4); for (const q of [0, 1]) for (const t of ['runway', 'hangar']) w.addBuilding(t, q, at(q ? 170 : -190), at(t === 'hangar' ? 150 : 100), true); const home = (u, q) => { const h = w.blds.find((x) => x.p === q && x.d.bays); w.settle(u, h); }; for (const p of w.players) p.reveals.push({ x: 0, z: 0, r: 400, until: 1e9 });
  const B = bld(b) ? [w.addBuilding(b, 1, at(40), 64, true)] : w.addSquad(b, 1, 42, 2, UNITS[b].role ? { ph: 'fly' } : undefined); for (const [i, g] of guns.entries()) if (bld(g)) w.addBuilding(g, 1, at(40), 68 + i * 4, true); else w.addSquad(g, 1, 42, 14 + i * 10);
  const A = Array.from({ length: n }, (_, i) => w.addUnit(a, 0, -90, 2 + i * 12, { ph: 'fly', fuel: UNITS[a].fuel, bank: 0, pitch: 0 })); for (const u of A) { u.hd = u.phd = EAST; u.spd = u.d.speed; u.alt = u.d.alt; u.y = 4 + u.alt; } for (const u of A) if (u.d.role) home(u, 0); for (const u of B) { if (u.d.role) home(u, 1); if (u.d.role) { u.alt = u.d.alt; u.fuel = u.d.fuel; } u.hold = 1; }
  w.command(0, A.map((u) => u.id), { t: 'attack', id: B[0].id }); const start = w.time; while (up(B) && up(A) && w.time - start < most && A.some((u) => !u.dead && (u.ammo > 0 || w.time - start < 5))) { w.step(); w.events.length = 0; for (const u of A) if (!u.dead && u.order.t === 'idle' && up(B)) w.command(0, [u.id], { t: 'attack', id: B.find((q) => !q.dead).id }); } for (let i = 0; i < 60; i++) { w.step(); w.events.length = 0; }
  fit(N); return { t: w.time - start, a: Math.round(life(A) * 100), b: Math.round(life(B) * 100), ammo: A[0].ammo };
}
