// The test range: a small flat field on which any two units of the game fight each other under its real rules. The balance table is measured on it, thousands of fights a minute
// (tools/balance/range.mjs), the tests use it, and the owner of the game can watch every one of those fights (ui/range.js). A fight is the same everywhere as long as `seed` is the same.
import { World } from './sim/world.js';
import { fit } from './sim/map.js';
import { UNITS, BUILDINGS, WEAPONS, unitDef } from './sim/data.js';
const N = 128 /* far more than a fight needs, so that whoever watches one does not see the end of the world */, HALF = N * 2, cell = (v) => Math.floor((v + HALF) / 4);
const ship = (t) => UNITS[t]?.cls === 'ship', dry = (t) => !ship(t) && UNITS[t]?.cls !== 'air';
// Open sea for ships, and a coast between the two when only one of them floats: [water from here, to there] in metres from west to east. a comes from the west, b stands at 26
const afloat = (a, b) => !ship(a) && !ship(b) ? null : dry(b) ? [-999, 14] : dry(a) ? [8, 999] : [-999, 999];
const flat = (sea, HN = N * 2 + 1) => { const m = level(sea, HN), wet = (x) => sea && x >= sea[0] && x < sea[1]; if (sea && (sea[0] > -HALF || sea[1] < HALF)) { for (let i = 0; i < m.H.length; i++) m.H[i] = wet((i % HN) * 2 - HALF) ? -9 : 4; for (let i = 0; i < N * N; i++) m.block[i] = wet((i % N) * 4 - HALF + 2) ? 1 : 0; } return m; };
const level = (sea, HN) => ({ def: { theme: 'clear', id: 'range', water: sea ? .5 : 0 }, bridges: [], N, SIZE: N * 4, HN, HALF, H: new Float32Array(HN * HN).fill(sea ? -9 : 4), road: new Uint8Array(HN * HN), roadLines: [], roadCell: new Uint8Array(N * N), block: new Uint8Array(N * N), nobuild: new Uint8Array(N * N), forest: new Float32Array(N * N), trees: [], rocks: [], neutral: [], nodes: [], starts: [{ x: -100, z: 0 }, { x: 100, z: 0 }], village: { x: 9e3, z: 9e3 } /* nowhere */, hamlets: [], flats: [], props: [], paved: null });
class Range extends World { setupStart() {} checkEnd() {} powered() { return true; } layPoints() { super.layPoints(); this.points = []; } }
// how the one who is attacked stands. For soldiers, for vehicles
export const STATES = { inf: ['open', 'hole', 'trench', 'house', 'wood', 'bags'], veh: ['front', 'side', 'rear', 'berm', 'pit'], bld: ['front'], air: ['front'], ship: ['front'] };
export const statesOf = (b) => { if (BUILDINGS[b]) return STATES.bld; const d = UNITS[b]; return d.cls === 'veh' ? STATES.veh.filter((s) => !(s === 'berm' || s === 'pit') || d.berm) : d.cls === 'inf' ? STATES.inf.filter((s) => s !== 'house' || d.garrison) : STATES[d.cls]; };
const bld = (t) => !!BUILDINGS[t], defOf = (t, f) => bld(t) ? BUILDINGS[t] : unitDef(t, f);
// how far it reaches with what it has against that target
export const reach = (t, f, foe) => { const d = defOf(t, f), air = UNITS[foe]?.cls === 'air'; let r = 0; for (const k of bld(t) ? d.wp : d.w) { const w = WEAPONS[k]; if (air ? !w.a : w.g === 0 && !(w.n && UNITS[foe]?.cls === 'ship')) continue; r = Math.max(r, w.range * (d.rangeMul || 1)); } return r; };
const EAST = Math.PI / 2;
// the two players. Some units belong to one nation only
const sides = (fa, fb, ...l) => [fa, fb].map((f, i) => ({ faction: f, nat: defOf(l[i], f)?.nat ?? 0, color: f, team: i, level: null, name: 'p' + i, start: i }));
// Puts both of them on the field. a attacks from the west, b is attacked. fa, fb: their sides (0 NATO, 1 USSR, 2 Nordic); pid 0 is always a. Both of them know where the other one is
function field(a, b, state, fa, fb, seed, dist) {
  const w = new Range({ mapData: flat(afloat(a, b)), seed, credits: 0, players: sides(fa, fb, a, b) }), X = 24, cx = cell(X), cz = N / 2; fit(N);
  for (const p of w.players) p.reveals.push({ x: 0, z: 0, r: 200, until: 1e9 });
  const run = (n) => { for (let i = 0; i < n; i++) { w.step(); w.events.length = 0; } };
  if (state === 'wood') for (let j = -4; j <= 4; j++) for (let i = -1; i <= 5; i++) { const k = (cz + j) * N + cx + i; w.block[k] = 2; w.map.forest[k] = 1; for (let q = 0; q < 2; q++) { const r = (n) => (k * 7 + q * 13 + n * 5) % 11 / 11; w.map.trees.push({ x: (cx + i + r(1)) * 4 - HALF, z: (cz + j + r(2)) * 4 - HALF, v: [5, 6, 5, 4][(k + q) % 4], s: 1.1 + r(3) * .7, m: k & 1, t: r(4), c: k }); } }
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
// Whole units on both sides, as many as make the money equal: with a fixed budget one dear tank would sometimes meet three cheap ones
const even = (ca, cb, lo, hi) => { let best = [1, 1, 9]; for (let n = 1; n * ca <= hi; n++) { const m = Math.max(1, Math.round(n * ca / cb)), s = Math.min(n * ca, m * cb), off = Math.abs(n * ca - m * cb) / Math.max(n * ca, m * cb) + (s < lo ? (lo - s) / lo : 0) + s / hi * .03; if (off < best[2]) best = [n, m, off]; } return best; };
// One fight. kind says how they meet, see below. step() goes one tick on, going() says whether it is still on, result() how it went. Who only wants the numbers calls run(), who
// wants to watch steps on and shows w after every tick.
export class Fight {
  constructor(o) { this.o = o = { state: statesOf(o.b)[0], fa: 0, fb: o.fa ? 0 : 1, seed: 1, ...o }; this.t0 = 0; this[o.kind](o); }
  step() { this.before?.(); this.w.step(); this.after?.(); }
  run() { while (this.going()) { this.step(); this.w.events.length = 0; } return this.result(); }
  // for somebody who watches: one tick on, and once the fight is over everybody stays where he is. over: how it went
  next() { if (!this.over) { if (this.going()) return this.step(); this.over = this.result(); } this.w.step(); }
  // seconds since the first shot
  get time() { return this.w.time - (this.t0 || this.start); }
  get left() { return [life(this.A), life(this.B)]; }
  // They meet: a comes from out of reach and b does what the game makes it do. Seconds from the first shot until one side is gone (or `most`), what is left of both in %, and who won
  duel({ a, b, state, fa, fb, seed, most = 150 }) {
    const near = state === 'side' || state === 'rear', d0 = near ? 20 : Math.min(afloat(a, b) ? 135 : 100, Math.max(reach(a, fa, b), reach(b, fb, a), 24) + (state === 'house' ? 14 : 8)), { w, A, B, e, ready } = Object.assign(this, field(a, b, state, fa, fb, seed, d0)), me = this; const fire = w.fire; w.fire = function (...q) { if (!me.t0) me.t0 = w.time; return fire.apply(this, q); };
    const ids = A.map((u) => u.id); w.command(0, ids, { t: 'amove', x: e.x - 3, z: 2 }); this.start = w.time; let again = 0;
    this.going = () => up(A) && up(B) && this.time < most;
    this.after = () => { if (w.time - again > 4) { again = w.time; const idle = A.filter((u) => !u.dead && u.order.t === 'idle'), t = B.find((u) => !u.dead); if (idle.length && t) w.command(0, idle.map((u) => u.id), { t: 'attack', id: t.inside || t.id }); } };
    this.result = () => { const [la, lb] = this.left; return { t: this.time, a: Math.round(la * 100), b: Math.round(lb * 100), win: !up(B) ? 'a' : !up(A) ? 'b' : '', ready }; };
  }
  // Only a shoots, from a place where it can, at one that neither shoots back nor moves. Seconds from the first shot, and with how many hits. Nobody left alive counts, `left`: % if the time runs out
  kill({ a, b, state, fa, fb, seed, most = 150 }) {
    const w0 = WEAPONS[(bld(a) ? BUILDINGS[a].wp : unitDef(a, fa).w)[0]], R = reach(a, fa, b), min = w0?.min || 0, d = Math.max(min + 10, Math.min(R * .7, bld(a) ? 36 : 60)), me = this; let F;
    if (bld(a)) { F = field('eng', b, state, fa, fb, seed, 90); for (const u of F.A) F.w.remove(u); const c = BUILDINGS[a]; F.A = [F.w.addBuilding(a, 0, cell(F.e.x - d) - c.w, N / 2 - (c.h >> 1), true)]; } else F = field(a, b, state, fa, fb, seed, d);
    const { w, A, B, look, e, ready } = Object.assign(this, F); this.hits = 0; const fire = w.fire, dmg = w.damage, up_ = w.launch; w.launch = function (...q) { me.t0 ||= w.time; return up_.apply(this, q); } /* a big missile leaves its rail another way */; w.fire = function (s, ...q) { if (B.includes(s)) return; if (!me.t0 && A.includes(s)) me.t0 = w.time; return fire.call(this, s, ...q); }; w.damage = function (t, ...q) { const h = t.hp; dmg.call(this, t, ...q); if (B.includes(t) && t.hp < h) me.hits++; };
    for (const u of B) if (!u.hold) u.hold = 1; if (!bld(a)) w.command(0, A.map((u) => u.id), { t: 'attack', id: e.id }); this.start = w.time; let again = w.time;
    this.going = () => up(B) && this.time < most;
    this.before = () => { if (B[0].kind === 'u' && B[0].d.cls === 'veh') B[0].hd = look; };
    this.after = () => { if (!bld(a) && w.time - again > 2) { again = w.time; const idle = A.filter((u) => u.order.t === 'idle'), t = B.find((u) => !u.dead); if (idle.length && t) w.command(0, idle.map((u) => u.id), { t: 'attack', id: t.inside || t.id }); } };
    this.result = () => ({ t: this.time, hits: this.hits, left: Math.round(life(B) * 100), ready });
  }
  // One salvo of something that loads for a long time afterwards: how many % of the target are gone when the last of it has come down and the fire is out, or just before the next one
  salvo(o) {
    this.kill(o); const d = bld(o.a) ? BUILDINGS[o.a].wp : unitDef(o.a, o.fa).w, w = WEAPONS[d[0]], most = Math.min(w.cd - .5, w.p === 'bal' ? 25 : w.burst * w.gap + 8 + (w.fire?.[2] || 0));
    this.going = () => up(this.B) && (this.t0 ? this.time < most : this.w.time - this.start < 150); this.result = () => ({ t: this.time, a: 100, b: Math.round(life(this.B) * 100), shot: !!this.t0 });
  }
  // One load of ammunition of something that has to fly home for more: how many % of the target are gone by then
  load(o) { this.kill(o); const [u] = this.A; let rest = -1; this.going = () => { if (rest < 0 && (!up(this.B) || this.w.time - this.start > 90 || u.ammo < 1 && !u.burst)) rest = 40; return rest-- !== 0; }; this.result = () => ({ t: this.time, a: 100, b: Math.round(life(this.B) * 100), shot: !!this.t0 }); }
  // The same money on both sides, walking at each other. What a keeps minus what b keeps, in % of the money: 100 is a win without a scratch, -100 a loss without one
  trade({ a, b, fa, fb, seed, money = 7000, most = 150 }) {
    const w = this.w = new Range({ mapData: flat(afloat(a, b)), seed, credits: 0, players: sides(fa, fb, a, b) }), me = this, fire = w.fire; w.fire = function (...q) { if (!me.t0) me.t0 = w.time; return fire.apply(this, q); }; for (const p of w.players) p.reveals.push({ x: 0, z: 0, r: 200, until: 1e9 });
    const C = [a, b].map((t, p) => bld(t) ? BUILDINGS[t].cost : w.cost(w.players[p], t)), n = this.n = even(...C, money, money * 2);
    const S = [a, b].map((t, p) => { const l = []; for (let i = 0; i < n[p]; i++) { const z = (i - (n[p] - 1) / 2) * 9; if (bld(t)) l.push(w.addBuilding(t, p, cell(p ? 34 : -34), cell(z), true)); else l.push(...w.addSquad(t, p, p ? 38 : -38, z)); } for (const u of l) if (u.kind === 'u') u.hd = p ? -EAST : EAST; return l; }); [this.A, this.B] = S;
    const start = this.start = w.time; let again = -9;
    this.going = () => up(S[0]) && up(S[1]) && w.time - start < most;
    this.before = () => { if (w.time - again > 6) { again = w.time; S.forEach((s, p) => { const u = s.filter((q) => q.kind === 'u' && !q.dead && (q.order.t === 'idle' || w.time === start)).map((q) => q.id); if (u.length) w.command(p, u, { t: 'amove', x: p ? -34 : 34, z: 0 }); }); } };
    this.result = () => { const [la, lb] = this.left; return { t: this.time, a: Math.round(la * 100), b: Math.round(lb * 100), v: Math.round(100 * (la - lb)) }; };
  }
  // One flight of a plane: it comes in with everything it carries, attacks until that is used up or the target is gone, and turns for home. What is left of the target and of the plane in %, and how long it took.
  // `guns`: what else stands beside the target
  sortie({ a, b, fa, fb, seed, n = 1, guns = [], most = 90 }) {
    const w = this.w = new Range({ mapData: flat(afloat(b, b)), seed, credits: 0, players: sides(fa, fb, a, b) }), me = this, fire = w.fire; w.fire = function (...q) { if (!me.t0) me.t0 = w.time; return fire.apply(this, q); }; fit(N); const at = (v) => Math.floor((v + 256) / 4); for (const q of [0, 1]) for (const t of ['runway', 'hangar']) w.addBuilding(t, q, at(q ? 170 : -190), at(t === 'hangar' ? 150 : 100), true); const home = (u, q) => { const h = w.blds.find((x) => x.p === q && x.d.bays); w.settle(u, h); }; for (const p of w.players) p.reveals.push({ x: 0, z: 0, r: 400, until: 1e9 });
    const B = this.B = bld(b) ? [w.addBuilding(b, 1, at(40), 64, true)] : w.addSquad(b, 1, 42, 2, UNITS[b]?.role ? { ph: 'fly' } : undefined); for (const [i, g] of guns.entries()) if (bld(g)) w.addBuilding(g, 1, at(40), 68 + i * 4, true); else w.addSquad(g, 1, 42, 18 + i * 10);
    const A = this.A = Array.from({ length: n }, (_, i) => w.addUnit(a, 0, -90, 2 + i * 12, { ph: 'fly', fuel: UNITS[a].fuel, bank: 0, pitch: 0 })); const up_ = (u, hd) => { u.hd = u.phd = hd; u.spd = u.d.speed; u.alt = u.d.alt; u.y = 4 + u.alt; u.fuel = u.d.fuel; }; for (const u of A) up_(u, EAST); for (const u of B) if (u.d.role) { up_(u, -EAST); u.ph = 'fly'; u.bank = u.pitch = 0; u.cd[0] = 1.2; } for (const u of A) if (u.d.role) home(u, 0); for (const u of B) { if (u.d.role) home(u, 1); if (!u.d.role) u.hold = 1; }
    // two planes: the other one is in the air as well and has work to do. A fighter goes for whoever comes, a bomber has a target of its own far behind him
    const duty = UNITS[b]?.role && (UNITS[b]?.role === 'cap' ? A[0] : w.addUnit('truck', 0, -120, 40)), sent = () => { if (duty && !duty.dead) for (const u of B) if (!u.dead && u.order.t === 'idle') w.command(1, [u.id], { t: 'attack', id: duty.id }); }; sent(); if (duty) B[0].x = B[0].px = 90;
    w.command(0, A.map((u) => u.id), { t: 'attack', id: B[0].id }); for (const u of A) u.cd[0] = 1.2; const start = this.start = w.time; let rest = -1; // the last bombs have to come down before anybody counts
    this.going = () => { if (rest < 0 && !(up(B) && !(duty && B.every((u) => u.dead || u.ph !== 'fly' && u.ph !== 'land')) /* home again: it got away */ && up(A) && w.time - start < most && A.some((u) => !u.dead && (u.ammo > 0 || w.time - start < 5)))) rest = 60; return rest !== 0; };
    this.after = () => { if (rest > 0) { rest--; return; } sent(); for (const u of A) if (!u.dead && u.order.t === 'idle' && up(B)) w.command(0, [u.id], { t: 'attack', id: B.find((q) => !q.dead).id }); };
    this.result = () => ({ t: w.time - start, a: Math.round(life(A) * 100), b: Math.round(life(B) * 100), ammo: A[0].ammo });
  }
  // What flying over one air defence costs: plane b attacks something beside a and turns for home. a: what is left of the defence, b: of the plane, in %
  guard({ a, b, fa, fb, seed }) {
    const sea = ship(a); this.sortie({ a: b, b: sea ? 'lander' : 'truck', fa: fb, fb: fa, seed, guns: [a] }); const { w } = this, P = this.A, cap = UNITS[b]?.role === 'cap', over = () => w.command(0, P.filter((u) => !u.dead).map((u) => u.id), { t: 'move', x: 190, z: 0 }); if (cap) { over(); this.after = () => {}; } /* a fighter has no business on the ground: it crosses the place once */ const far = reach(a, fa, b) + 12; this.A = [...w.units, ...w.blds].filter((u) => u.p === 1 && u.type === a); this.B = P; const [g] = this.A, T = this.going; let rest = 0; // the target of the plane is not part of the count
    this.going = () => { T(); return up(P) && this.w.time - this.start < 90 && !(rest = (P[0].order.t !== 'attack' || P[0].ammo <= 0) && (!cap || P[0].x > 60) && Math.hypot(P[0].x - g.x, P[0].z - g.z) > far ? rest + 1 : 0) || rest > 0 && rest < 40 && up(P) > 0; };
    this.result = () => ({ t: w.time - this.start, a: Math.round(life(this.A) * 100), b: Math.round(life(P) * 100) });
  }
}
