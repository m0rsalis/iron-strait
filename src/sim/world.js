// Authoritative game simulation. Runs headless in Node (tests, AI-vs-AI) and in the browser.
import { sin, cos, atan2, hyp, sq } from './dm.js';
import { flying, armorOf, bite } from './bite.js';
import { CELL, DT, UNITS, BUILDINGS, WEAPONS, WARHEAD, POWERS, LEVELS, unitDef, homeOf, FACTION_MOD, NATIONS, mayHave, HOUSE, AIM, FORCE, HIDE, TWIN, LOAD, laid, mayTurn, PAVE, UNEVEN, DOCTRINE, powersOf, away, COVER, LIE, BERM, armyOf } from './data.js';
import { N, HN, HALF, heightAt, mulberry, generateMap, fit, HNc } from './map.js';
import { astar, trail, costs, shore, load } from './path.js';
import { wings } from './wing.js';
import { arriving } from './arrive.js';
import { fleet } from './fleet.js';
import { sapping } from './mines.js';
import { helping } from './aid.js'; import { elbows, ASIDE } from './elbow.js';
import { paving } from './pave.js'; import { spade } from './spade.js'; import { berm } from './berm.js'; import { posture } from './posture.js'; import { refill } from './refill.js'; import { storm } from './storm.js'; import { riding, RIDE } from './riding.js'; import { topgun } from './topgun.js'; import { facing, BACK, helm, pace } from './facing.js'; import { parking } from './park.js'; import { padding } from './pad.js'; import { weather } from './weather.js'; import { works, DITCH, WIRE, BAGS, FACE } from './works.js'; export { DITCH, WIRE, FACE, lineCells, runOf } from './works.js';
import { sky } from './ballistic.js';
import { sides } from './sides.js'; import { ground } from './ground.js'; import { kinds } from './kinds.js'; import { unit, building, put } from './body.js';
import { aimed } from './aimed.js'; import { emplacing, DEP } from './deploy.js';
import { forming, marches } from './form.js'; import { BERTH, BUMPER, FARTHEST, NOSE, between, boxes, hullOf, longOf, ranks } from './lines.js';

const HC = 8;          // spatial hash
// where trucks stand along the walls of a depot: 0 1 front, 2 3 back, 4 5 left, 6 7 right
const dockAt = (b, k) => { const s = k & 1 ? 1 : -1, w = b.d.w * CELL / 2 + 2.8, h = b.d.h * CELL / 2 + 2.8; return k < 4 ? { x: b.x + s * 4.2, z: b.z + (k < 2 ? h : -h), hd: Math.PI / 2 } : { x: b.x + (k < 6 ? -w : w), z: b.z + s * 3.9, hd: 0 }; };
// sixteen places at a supply dump: eight at the crates, eight in the gaps behind them
const ringOf = (k) => k >= 8 ? BAY + 4.2 : BAY, bayAt = (n, k) => { const a = (k >= 8 ? k - 7.5 : k) * Math.PI / 4, r = ringOf(k); return { x: n.x + cos(a) * r, z: n.z + sin(a) * r, a }; };
const BAY = 9.4, HEAP = 7.3; // metres from the middle of a supply dump: where trucks stand to load, and how close a vehicle gets that only wants to pass
const NEAR = { from: 1.2, grow: 1.6 }; // seconds within six metres of its place after which a vehicle takes what is near enough, and how many metres more that is every second
const APART = 2.9, WIDER = 4.4, LOOSE = new Set(['idle', 'move', 'amove', 'attack', 'guard']); // metres between two soldiers who are free to choose, and once they stand and shoot; what they are doing then
export const cellOf = (v) => Math.min(N - 1, Math.max(0, Math.floor((v + HALF) / CELL)));
export const cellPos = (c) => (c + .5) * CELL - HALF;
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const turnTo = (a, b, m) => { const d = angDiff(a, b); return Math.abs(d) <= m ? b : a + Math.sign(d) * m; };
export const TABS = ['s', 'd', 'inf', 'veh', 'air', 'jet', 'ship'];
// a helicopter or plane on the ground is no longer an aircraft to those who shoot at it
export { flying, armorOf, bite };
// can this weapon reach that target at all: in the air, on the ground, on the water or below it
export const reaches = (w, t) => w.hard && t.d.cls === 'inf' || w.soft && !(t.d.cls === 'inf' || w.soft > 1 && t.inside?.length) ? false : flying(t) ? !!w.a : t.d.cls === 'ship' ? t.dive ? !!w.u : !!(w.g || w.n || w.u && t.d.dive) : !!(w.g || w.n && t.d.sea);
export const defOf = (type) => UNITS[type] || BUILDINGS[type];
export const tabOf = (type) => BUILDINGS[type]?.tab || UNITS[type]?.cls;
// the queue it waits in: one for each tab, and planes have their own beside the helicopters, because an airfield and a heliport work side by side
export const lineOf = (type) => UNITS[type]?.role ? 'jet' : tabOf(type);

export const SEA = .32; // where the water stands
const DRY = { clear: .17, harvest: .21, desert: .20, summer: .09, dusk: .10, winter: .06, rain: .02, night: .12, firstsnow: .05, alps: .11, dust: .24, steppe: .20, slush: .05, evening: .05 }; // how readily a wood burns under each sky
const F = new Float64Array(1), I = new Int32Array(F.buffer); // for sum(): the bits of a number. Not part of a world, or a saved one would come back with two that no longer share their memory
const ROPE = 7.2, SLIDE = 6; // how high a helicopter hangs while soldiers slide down from it, and how fast they do
const RISE = 1.3; // seconds a building takes to stand once it is placed
const AID = 45; // how far from its post a unit goes to help a friend under fire
const at = (o) => [o.x, o.z];
const WAYS = 14000, KINDS = [WIRE, BAGS, DITCH, PAVE]; const AROUND = 60; // what a square with mines costs a path: as good as closed, unless there is no other way
const REACH = 3.7; // from the cell diagonal to a building's corner it is 2.83 m, and units stop up to .4 m short of a path's end
// what the ranks are worth: recruit, veteran, elite. An elite crew also fires every single shot twice, sees to its own repairs and shoots further
// All of it together multiplies: an elite tank is worth about two and a half fresh ones. It once was eight, and the side with the first veterans won
const RATE = [1, .93, .85], twice = (e, w) => e.rank > 1 && w.burst < 2 && w.cd > 1.5;
const HULL = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; // the four corners of a vehicle: front or back, and which side
const LATE = {
  missile(pid, x, z) { this.blast(x, z, 26, 1500, 'demo', pid, 'missile'); }, // only in matches saved before missiles could be shot down
  eye(pid, x, z, r) { this.players[pid].reveals.push({ x, z, r, until: this.time + 20 }); },
  volunteers(pid, type, x, z) { this.volunteers(this.players[pid], type, x, z); },
  // one man of a drop. g: which squad he belongs to, sq: their numbers
  man(pid, x, z, g, sq) { const c = this.freeNear(x, z + (this.rnd() - .5) * 15, 'rifle'), u = this.addUnit(g === 1 ? 'at' : 'rifle', pid, c.x + this.rnd() - .5, c.z + this.rnd() - .5, { drop: 26 }); this.join(u, sq[g] ||= u.id); u.hx = c.x; u.hz = c.z; this.ev('para', { e: u }); },
  chute(pid, type, x, z, hd, drop, to, sq) { const p = this.players[pid], u = this.comes(p, this.camp[pid], type, x, z, hd, to, { drop }); if (sq) this.join(u, sq[0] ||= u.id); this.ev('para', { e: u }); },
  gone(id) { const u = this.ents.get(id); if (u) this.remove(u); },
  yield(pid) { if (this.players[pid].alive && !this.over) this.surrender(pid); },
  reserve(pid, type, x, z, men) { this.reserve(this.players[pid], type, x, z, men); },
  charge(pid, b, u) { if (!b.dead) { this.ev('blast', { x: b.x, z: b.z, y: b.y, r: 9, w: 'c4' }); this.damage(b, u.d.demo, u, null, 'flat', 'demo'); } },
};
const HALFL = 1.85, HALFW = 1; // half the length and half the width of a vehicle as it is drawn, in its radii
// how far to each side a circle reaches, row by row from its middle
// The three inner loops of updateVision(). They stand here because Safari does not make fast code of a loop inside a function that shares its variables with others (see render/push.js)
const rows = (D, W, R, c, d, N) => { const M = N + 1; for (let j = Math.max(-R, -d), e = Math.min(R, N - 1 - d); j <= e; j++) { const w = W[j < 0 ? -j : j], o = (d + j) * M; D[o + Math.max(0, c - w)]++; D[o + Math.min(N - 1, c + w) + 1]--; } };
const count = (D, v, N) => { const M = N + 1; for (let z = 0; z < N; z++) for (let x = 0, n = 0, o = z * M, k = z * N; x < N; x++) { n += D[o + x]; v[k + x] = n > 0 ? 1 : 0; } }, join = (s, v) => { for (let k = 0; k < v.length; k++) s[k] |= v[k]; };
const DISC = new Map(), disc = (r) => { let l = DISC.get(r); if (!l) { const R = Math.ceil(r / CELL), r2 = sq(r / CELL); l = Array.from({ length: R + 1 }, (_, j) => Math.floor(Math.sqrt(Math.max(0, r2 - j * j)))); if (DISC.size > 4000) DISC.clear(); DISC.set(r, l); } return l; };
export class World {
  // cfg: { map, seed, players: [{faction, color, level|null(human), team, name}], credits }
  constructor(cfg) {
    this.cfg = cfg; this.map = cfg.mapData || generateMap(cfg.map); fit(this.map.N); this.rnd = mulberry((cfg.seed || 1) * 2654435761 | 0);
    this.time = 0; this.tick = 0; this.nextId = 1; this.events = []; this.ents = new Map(); this.units = []; this.blds = []; this.projs = []; this.bms = []; /* ballistic missiles in the air */ this.bmBy = 0; /* who has fired any */ this.fires = []; this.blaze = []; this.delayed = [];
    this.H = this.map.H; this.block = this.map.block.slice(); this.nobuild = this.map.nobuild.slice(); this.owner = new Int32Array(N * N); this.cov = new Uint8Array(N * N); /* 2 rubble: cover for soldiers */ this.holes = []; this.tops = this.map.city ? new Float32Array(N * N) : null; /* roof heights, kept only where towers stop shells and helicopters */
    this.soundings(); this.hash = Array.from({ length: HNc * HNc }, () => []); this.sqs = new Map(); this.holes = new Map(); /* what soldiers have dug, spade.js */ this.berms = new Map(); /* and tanks, berm.js */ /* squads: the id of the first man and everybody still alive */ this.pathQ = []; this.vain = new Map(); this.forms = new Map(); this.formN = 0; /* groups on their way in formation, see form.js */ this.over = null; this.alone = cfg.players.length === 1; /* nobody else is here: somebody tries things out in peace, and only giving up ends it */
    const many = this.map.starts.length > 4, PILE = (n) => Math.round(n.amt * (!many ? 1 : this.map.starts.some((s) => sq(s.x - n.x) + sq(s.z - n.z) < 8100) ? 2.2 : 1.4)); /* what lies near a base has to last, or everybody lives off the middle after a few minutes and whoever holds it has won */
    this.nodes = this.map.nodes.map((n, i) => ({ id: i, x: n.x, z: n.z, amt: PILE(n), max: PILE(n), y: this.h(n.x, n.z) }));
    this.players = cfg.players.map((p, i) => ({
      id: i, faction: p.faction, nat: NATIONS[p.faction]?.[p.nat] ? p.nat : 0, color: p.color, level: p.level ?? null, team: p.team ?? i, name: p.name, start: this.map.starts[p.start ?? i],
      credits: cfg.credits ?? 10000, taught: 0 /* crews trained while the school stood, sides.js */, pow: 0, use: 0, alive: true, income: p.level != null ? LEVELS[p.level].income : 1,
      q: Object.fromEntries(TABS.map((t) => [t, []])), count: {}, powers: Object.fromEntries(powersOf(p.faction).map((k) => [k, { t: 0, ok: false }])), line: {} /* what was made last in each hall, and how many in a row */,
      seen: new Uint8Array(N * N), vis: new Uint8Array(N * N), known: new Map(), reveals: [], primary: {},
      stats: { built: 0, lost: 0, kills: 0, razed: 0, earned: 0, spent: 0 },
    }));
    for (const n of this.map.neutral) { const b = this.addBuilding(n.t, -1, n.cx, n.cz, true); b.rot = n.rot; b.face = n.face; b.seg = n.f; }
    this.layPoints(); this.outposts();
    this.go = 0; this.camp = null; if (cfg.arrive) this.arrivals(); else for (const p of this.players) this.setupStart(p); // go: when the players take over, see arrive.js
    this.updateVision(); this.refreshPlayers();
  }
  h(x, z) { return heightAt(this.H, x, z); }
  ev(t, o) { o.t = t; this.events.push(o); return o; }
  // Some landscapes come with a line that has been held for a while: a few posts at the gates, for whoever starts behind them. [seat, type, x, z], and the same turned round for the seat opposite
  outposts() {
    for (const [seat, type, X, Z] of this.map.own?.posts || []) for (const s of [1, -1]) { const at = this.map.starts[s > 0 ? seat : seat + 1], p = this.players.find((q) => q.start === at); if (!p) continue; const d = BUILDINGS[type], x = cellOf(X * s) - (s < 0 ? d.w - 1 : 0), z = cellOf(Z * s) - (s < 0 ? d.h - 1 : 0); let put = false;
      for (let r = 0; r < 6 && !put; r++) for (let j = -r; j <= r && !put; j++) for (let i = -r; i <= r && !put; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; let ok = true; for (let b = 0; b < d.h; b++) for (let a = 0; a < d.w; a++) { const k = (z + j * s + b) * N + x + i * s + a; if (this.block[k] || this.nobuild[k] || this.owner[k] || this.map.roadCell[k]) ok = false; } if (ok) { this.addBuilding(type, p.id, x + i * s, z + j * s, true).given = 1; put = true; } }
    }
  }
  setupStart(p) {
    const cx = cellOf(p.start.x) - 2, cz = cellOf(p.start.z) - 2;
    this.addBuilding('hq', p.id, cx, cz, true);
    const s = p.start; const put = (t, dx, dz) => { const c = this.freeNear(s.x + dx, s.z + dz, t); this.addUnit(t, p.id, c.x, c.z); };
    put('tank', -6, 15); put('ifv', 4, 15); for (const dx of [-7, 5]) this.addSquad('rifle', p.id, s.x + dx, s.z + 22);
  }
  enemy(a, b) { return a !== b && a >= 0 && b >= 0 && this.players[a].team !== this.players[b].team; }

  // ---------- entities ----------
  addUnit(type, pid, x, z, extra) {
    const fac = this.players[pid]?.faction ?? 0, d = unitDef(type, fac);
    const u = put(unit(), { id: this.nextId++, kind: 'u', type, d, r: d.r, p: pid, x, z, y: this.h(x, z), px: x, pz: z, py: 0, hd: 0, phd: 0, tur: 0, ptur: 0, hp: d.hp, mhp: d.hp, vx: 0, vz: 0, spd: 0, order: { t: 'idle' }, queue: [], path: null, pi: 0, cd: d.w.map(() => this.rnd() * .5), burst: null, tgt: 0, xp: 0, rank: 0, ammo: d.ammo || 0, load: 0, think: this.rnd() * .4, stuck: 0, hx: x, hz: z, inside: 0, tilt: 0, lastHit: -99, ...extra }); if (d.carry || d.ride) u.cargo = []; if (d.top) { u.top = u.ptop = u.tur; u.tt = u.tb = u.tbt = u.tcd = 0; u.tth = this.rnd() * .4; } if (d.flares) u.flares = d.flares; if (d.rack) u.rack = d.rack; if (d.dep) { u.dep = u.depW = u.depT = 0; u.ping = null; }
    if (u.drop) u.y += u.drop; if (d.alt) { u.alt = extra?.alt ?? 0; u.y += u.alt; } if (d.cls === 'ship') { u.y = SEA; if (d.dive) u.dive = 1; }
    u.py = u.y; this.ents.set(u.id, u); this.units.push(u); this.hashAdd(u); return u;
  }
  join(u, sq) { u.sq = sq; const l = this.sqs.get(sq); if (l) l.push(u); else this.sqs.set(sq, [u]); }
  mates(u) { return u.sq && this.sqs.get(u.sq) || [u]; }
  // Soldiers come as a squad, standing in loose ranks around a place
  addSquad(type, pid, x, z) {
    const n = unitDef(type, this.players[pid]?.faction ?? 0).squad || 1, l = [], c = this.freeNear(x, z, type); if (n < 2) return [this.addUnit(type, pid, c.x, c.z)];
    for (const [e, b] of ranks(n)) { let p = { x: c.x + e, z: c.z + b - 3.6 }; const full = () => { let k = !this.passAt(p.x, p.z, { d: unitDef(type, this.players[pid]?.faction ?? 0) }); this.near(p.x, p.z, 1.3, (o) => { if (!o.d.alt) k = true; }); return k; }; for (let i = 0; i < 12 && full(); i++) { const a = i * 2.4, q = this.freeNear(c.x + sin(a) * (2 + i * .7), c.z + cos(a) * (2 + i * .7), type); p = { x: q.x + (i % 3 - 1) * 1.1, z: q.z + ((i / 3 | 0) % 3 - 1) * 1.1 }; } const u = this.addUnit(type, pid, p.x, p.z); this.join(u, l[0]?.id || u.id); l.push(u); } return l;
  }
  // face: quarter turns, 0 looks down the map (+z). A building that is longer than wide takes up other squares when it is turned
  addBuilding(type, pid, cx, cz, instant, face = 0) {
    const d = laid(type, face); const x = (cx + d.w / 2) * CELL - HALF, z = (cz + d.h / 2) * CELL - HALF;
    const b = put(building(), { id: this.nextId++, kind: 'b', type, d, p: pid, cx, cz, x, z, y: d.sea || d.afloat ? SEA : d.bed ? this.grade(cx, cz, d).y : this.h(x, z), hp: d.hp, mhp: d.hp, build: instant ? 1 : 0, tur: 0.8, ptur: .8, cd: d.wp.map(() => 0), burst: null, tgt: 0, think: this.rnd() * .4, inside: [], repair: false, rally: null, rot: 0, born: this.time, xp: 0, rank: 0, lastHit: -99, r: Math.max(d.w, d.h) * CELL / 2 }); if (face) b.face = face;
    b.px = x; b.pz = z; b.py = b.y; if (this.holes.size && !d.afloat) this.fillIn(cx * CELL - HALF, cz * CELL - HALF, (cx + d.w) * CELL - HALF, (cz + d.h) * CELL - HALF);
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const k = (cz + j) * N + cx + i; if (d.afloat) continue; /* ships sail over it */ if (d.fell) this.nobuild[k] = 0; this.block[k] = d.block ?? 4; this.owner[k] = b.id; this.cov[k] = 0; if (this.tops && d.neutral) this.tops[k] = d.tall || 0; }
    this.ents.set(b.id, b); this.blds.push(b); this.dirtyPlayers = true; if (d.sea) this.soundings(); this.ev('placed', { e: b, instant }); return b;
  }
  hashAdd(u) { u.hc = Math.min(HNc - 1, Math.max(0, (u.z + HALF) / HC | 0)) * HNc + Math.min(HNc - 1, Math.max(0, (u.x + HALF) / HC | 0)); this.hash[u.hc].push(u); }
  hashDel(u) { const l = this.hash[u.hc], i = l.indexOf(u); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } }
  hashMove(u) { const c = Math.min(HNc - 1, Math.max(0, (u.z + HALF) / HC | 0)) * HNc + Math.min(HNc - 1, Math.max(0, (u.x + HALF) / HC | 0)); if (c !== u.hc) { this.hashDel(u); u.hc = c; this.hash[c].push(u); } }
  near(x, z, r, f) {
    const a = Math.max(0, (x - r + HALF) / HC | 0), b = Math.min(HNc - 1, (x + r + HALF) / HC | 0), c = Math.max(0, (z - r + HALF) / HC | 0), d = Math.min(HNc - 1, (z + r + HALF) / HC | 0);
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const l = this.hash[j * HNc + i]; for (let k = l.length - 1; k >= 0; k--) { const u = l[k], q = sq(u.x - x) + sq(u.z - z); if (q <= r * r) f(u, q); } }
  }
  remove(e) { if (e.sq) { const l = this.sqs.get(e.sq), i = l ? l.indexOf(e) : -1; if (i >= 0) l.splice(i, 1); if (l && !l.length) this.sqs.delete(e.sq); }
    this.ents.delete(e.id); e.dead = true;
    if (e.pit) { const b = this.ents.get(e.pit); if (b) b.crew = 0; } if (e.crew) { const u = this.ents.get(e.crew); if (u) u.pit = 0; }
    if (e.kind === 'u') { this.units.splice(this.units.indexOf(e), 1); if (!e.inside) this.hashDel(e); }
    else { this.blds.splice(this.blds.indexOf(e), 1); for (let j = 0; j < e.d.h; j++) for (let i = 0; i < e.d.w; i++) { const k = (e.cz + j) * N + e.cx + i; if (e.d.afloat) continue; this.block[k] = e.d.sea ? 1 : 0; this.owner[k] = 0; if (this.tops) this.tops[k] = 0; } this.dirtyPlayers = true; if (e.d.sea) this.soundings(); }
  }
  passable(i, foot) { const b = this.block[i]; return b === 0 || b === DITCH || b === WIRE || b === BAGS || b === PAVE || (foot && (b === 2 || b === 5)); }
  // a soldier in a finished trench
  dug(u) { if (u.d.cls !== 'inf') return false; if (u.hole) return true; const k = cellOf(u.z) * N + cellOf(u.x); return this.block[k] === DITCH && this.ents.get(this.owner[k])?.build >= 1; }
  passAt(x, z, u) { if (u.d.loc === 'sea') return this.floats(cellOf(z) * N + cellOf(x), u.d); if (u.d.loc === 'air') { if (Math.abs(x) >= HALF - 4 || Math.abs(z) >= HALF - 4) return false; const T = this.tops; return !T || T[cellOf(z) * N + cellOf(x)] < 11 || T[cellOf(u.z) * N + cellOf(u.x)] >= 11; } return this.passable(cellOf(z) * N + cellOf(x), u.d.loc === 'foot'); }
  freeNear(x, z, type, maxR = 14, avoid = true) {
    const foot = UNITS[type]?.loc === 'foot', air = UNITS[type]?.loc === 'air', hull = UNITS[type]?.loc === 'sea' ? UNITS[type] : null; const c0 = cellOf(x), c1 = cellOf(z);
    for (let r = 0; r <= maxR; r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = c0 + i, b = c1 + j; if (a < 1 || b < 1 || a >= N - 1 || b >= N - 1) continue; if (hull ? !this.floats(b * N + a, hull) : !air && !this.passable(b * N + a, foot)) continue; const px = cellPos(a), pz = cellPos(b); if (avoid) { let occ = false; this.near(px, pz, hull ? hull.r + 3 : foot ? 1.2 : 2.6, (u) => { if (!u.d.alt || air) occ = true; }); if (occ) continue; } const d = sq(px - x) + sq(pz - z); if (d < bd) { bd = d; best = { x: px, z: pz }; } } if (best) return best; }
    return { x, z };
  }

  // ---------- players, economy, production ----------
  refreshPlayers() {
    this.dirtyPlayers = false;
    for (const p of this.players) { p.pow = 0; p.use = 0; p.count = {}; }
    for (const b of this.blds) { if (b.p < 0) continue; const p = this.players[b.p]; if (b.build < 1 && b.type !== 'hq') { p.count['_' + b.type] = (p.count['_' + b.type] || 0) + 1; continue; } p.count[b.type] = (p.count[b.type] || 0) + 1; if (b.d.pow > 0) p.pow += b.d.pow; else if (!b.given) p.use -= b.d.pow || 0; }
    for (const p of this.players) for (const k in p.powers) { const o = p.powers[k], ok = !!p.count[POWERS[k].req]; if (ok && !o.ok) o.t = POWERS[k].cd; o.ok = ok; }
  }
  powered(p) { return p.pow >= p.use; }
  canBuild(p, type) {
    const d = defOf(type); if (!d || d.neutral || d.shop === 0 || !mayHave(d, p)) return false;
    if (d.limit && (p.count[type] || 0) + (p.count['_' + type] || 0) >= d.limit) return false;
    if (d.sea && !this.navy) return false;
    if (d.kind === 'u') { if (!p.count[homeOf(type)] || d.role && !(p.count.runway && p.count.hangar)) return false; }
    else if (!p.count.hq) return false;
    return (d.kind === 'u' ? unitDef(type, p.faction) : d).req.every((r) => p.count[r]);
  }
  cost(p, type) { const d = UNITS[type] && unitDef(type, p.faction); return d ? Math.round(d.cost * (d.squad || 1)) : BUILDINGS[type].cost * (BUILDINGS[type].set || 1); }
  startProd(pid, type, n = 1) {
    const p = this.players[pid]; if (!this.canBuild(p, type)) return false; const tab = lineOf(type), q = p.q[tab]; if (UNITS[type]?.role) n = Math.min(n, this.bays(p) - q.filter((i) => UNITS[i.type].role).length);
    if (tab === 's' || tab === 'd') { if (q.length && !(BUILDINGS[type].set && q.length < 5 && q.every((i) => i.type === type))) return false; n = 1; } // sets of the same piece may wait in line
    for (let i = 0; i < n && q.length < 30; i++) q.push({ type, t: 0, cost: this.cost(p, type), paid: 0, done: false, hold: false }); return true;
  }
  cancelProd(pid, type) {
    const p = this.players[pid], q = p.q[lineOf(type)]; for (let i = q.length - 1; i >= 0; i--) if (q[i].type === type) { p.credits += this.refund(q[i]); q.splice(i, 1); return true; } return false;
  }
  // what is being made right now: behind sets that only wait to be laid, the next one is begun
  making(p, tab) { const q = p.q[tab]; return q[0]?.done && BUILDINGS[q[0].type]?.set ? q.find((i) => !i.done) : q[0]; }
  // every further building of the kind that makes it speeds the work up by half of the first one's pace
  haste(p, type) { return (1 + .5 * ((p.count[UNITS[type] ? homeOf(type) : 'hq'] || 1) - 1)) * this.pace(p, type); }
  tickProd(p) {
    const low = !this.powered(p);
    for (const tab of TABS) {
      const it = this.making(p, tab); if (!it || it.done || it.hold) continue;
      if (!this.canBuild(p, it.type)) { if (!(defOf(it.type).limit)) { p.credits += this.refund(it); p.q[tab].splice(p.q[tab].indexOf(it), 1); continue; } }
      const set = BUILDINGS[it.type]?.set, time = set ? BUILDINGS[it.type].sec : Math.max(3, it.cost / (tab === 's' ? 80 : tab === 'd' ? 150 : 50));
      const rate = this.haste(p, it.type) * (low ? .5 : 1), dt = Math.min(DT * rate / time, 1 - it.t), pay = it.cost * dt;
      it.wait = p.credits < pay; if (it.wait) continue;
      it.t += dt; it.paid += pay; p.credits -= pay; p.stats.spent += pay;
      if (set && !it.said && it.t * set > 1 - 1e-6) { it.said = 1; this.ev('ready', { p: p.id, type: it.type }); }
      if (it.t >= 1 - 1e-6) {
        if (tab === 's' || tab === 'd') { it.done = true; if (!set) this.ev('ready', { p: p.id, type: it.type }); }
        else if (this.hasRoom(p, it.type)) { p.q[tab].shift(); this.deliver(p, it.type); }
      }
    }
  }
  deliver(p, type) {
    const d = UNITS[type], f = homeOf(type); if (d.role) return this.hangar(p, type);
    const l = this.blds.filter((b) => b.p === p.id && b.type === f && b.build >= 1); if (!l.length) return; const b = l.find((x) => x.id === p.primary[f]) || l[0];
    const c = d.alt ? { x: b.x, z: b.z } : d.cls === 'ship' ? this.freeNear(b.x, b.z, type, 24) : this.freeNear(...at(this.door(b, 2)), type);
    const l2 = d.squad ? this.addSquad(type, p.id, c.x, c.z) : [this.addUnit(type, p.id, c.x, c.z)], u = l2[0]; p.stats.built += l2.length; this.schooled(p, l2); this.inLine(p, type);
    if (d.harv) this.setOrder(u, { t: 'harvest' });
    else if (d.cls === 'ship') { const r = b.rally && this.freeNear(b.rally.x, b.rally.z, type, 30, false); if (r) this.setOrder(u, { t: 'move', x: r.x, z: r.z }); }
    else { const r = d.alt ? b.rally || this.door(b, 13) : this.lot(b, b.rally || this.door(b, 13), u), go = { t: 'move', x: r.x, z: r.z, ...(r.a === undefined || !d.w.length ? null : { a: r.a, fix: 1 }) }; /* see park.js */ if (l2.length > 1) this.command(p.id, l2.map((q) => q.id), go); else { this.setOrder(u, go); u.hx = r.x; u.hz = r.z; } }
    this.ev('unit', { e: u, p: p.id });
  }
  // a place in front of a building, off metres from its wall
  door(b, off) { const [x, z] = FACE[b.face || 0]; return { x: b.x + x * (b.d.w * CELL / 2 + off), z: b.z + z * (b.d.h * CELL / 2 + off) }; }
  canPlace(pid, type, cx, cz, face = 0) {
    const d = laid(type, face), p = this.players[pid]; let near = false; if (cx < 1 || cz < 1 || cx + d.w > N - 1 || cz + d.h > N - 1) return false;
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (!(d.sea ? this.seaOk(p, cx + i, cz + j) : this.cellOk(p, cx + i, cz + j, d.fell))) return false; if (d.sea && !this.slipway(cx, cz, d)) return false; if (d.bed && this.grade(cx, cz, d).off > UNEVEN) return false; if (d.bays && !this.apron(pid, cx, cz, d, face)) return false;
    const R = type === 'hq' ? 1e9 : d.reach || 5; if (R > 99) return true;
    for (const b of this.blds) if (b.p === pid && !b.d.neutral && !b.d.minor && cx - (b.cx + b.d.w) < R && b.cx - (cx + d.w) < R && cz - (b.cz + b.d.h) < R && b.cz - (cz + d.h) < R) { near = true; break; }
    return near;
  }
  // ground that a runway can lie on
  // How the ground is made up under a building: y in the middle, how much it rises along x and z, off: the most that has to be dug away or heaped up.
  // A runway goes along with the land, everything else stands level. The earthworks themselves are only drawn (see bed in render/dig.js)
  grade(cx, cz, d) {
    const X = (cx + d.w / 2) * CELL - HALF, Z = (cz + d.h / 2) * CELL - HALF; if (!d.strip && !d.slab) { const { lo, hi } = this.level(cx, cz, d); return { y: (lo + hi) / 2, gx: 0, gz: 0, off: (hi - lo) / 2 }; }
    let n = 0, s = 0, sx = 0, sz = 0, qx = 0, qz = 0; for (let j = 0; j <= d.h; j++) for (let i = 0; i <= d.w; i++) { const h = this.H[(cz + j) * 2 * HN + (cx + i) * 2], x = (i - d.w / 2) * CELL, z = (j - d.h / 2) * CELL; n++; s += h; sx += h * x; sz += h * z; qx += x * x; qz += z * z; }
    const y = s / n, long = Math.max(d.w, d.h) === d.h, cl = (v, m) => Math.max(-m, Math.min(m, v)), gx = cl(sx / qx, long && !d.slab ? .05 : .11), gz = cl(sz / qz, long ? .11 : .05); let off = 0; for (let j = 0; j <= d.h * 2; j += 2) for (let i = 0; i <= d.w * 2; i += 2) { const e = Math.abs(this.H[(cz * 2 + j) * HN + cx * 2 + i] - y - gx * (i - d.w) * 2 - gz * (j - d.h) * 2); if (e > off) off = e; } return { y, gx, gz, off };
  }
  level(cx, cz, d) { let lo = 1e9, hi = -1e9; for (let j = 0; j <= d.h * 2; j += 2) for (let i = 0; i <= d.w * 2; i += 2) { const h = this.H[(cz * 2 + j) * HN + cx * 2 + i]; if (h < lo) lo = h; if (h > hi) hi = h; } return { lo, hi }; }
  cellOk(p, cx, cz, fell) {
    const k = cz * N + cx; if (!(fell && this.block[k] === 2) && (this.nobuild[k] || this.block[k]) || this.owner[k] || !p.seen[k]) return false; let occ = false;
    this.near(cellPos(cx), cellPos(cz), 2.4, (u) => { if (!u.d.alt && u.p !== p.id) occ = true; }); return !occ;
  }
  place(pid, type, cx, cz, face = 0) {
    if (!mayTurn(type)) face = 0;
    const p = this.players[pid], tab = lineOf(type), it = p.q[tab][0]; if (!it || !it.done || it.type !== type || BUILDINGS[type].set || !this.canPlace(pid, type, cx, cz, face)) return null;
    p.q[tab].shift(); const b = this.addBuilding(type, pid, cx, cz, false, face); p.stats.built++; this.pushOut(b);
    return b;
  }
  // soldiers spread out along a trench, vehicles drive into the free positions around the one that was asked for
  man(pid, us, b, give) {
    const near = (l) => l.sort((p, q) => sq(p.x - b.x) + sq(p.z - b.z) - sq(q.x - b.x) - sq(q.z - b.z) || p.id - q.id); let rest;
    if (b.type === 'trench') { const men = near(us.filter((u) => u.d.cls === 'inf')), S = this.spots(b, men.length); men.forEach((u, i) => { if (S[i]) give(u, { t: 'man', ...S[i] }); }); rest = us.filter((u) => u.d.cls !== 'inf' || men.indexOf(u) >= S.length); }
    else { const team = this.players[pid].team, claimed = new Set(this.units.filter((u) => u.order.t === 'pit' && !us.includes(u)).map((u) => u.order.id)), P = near(this.blds.filter((q) => q.d.pit && !q.crew && !claimed.has(q.id) && this.players[q.p].team === team && hyp(q.x - b.x, q.z - b.z) < 44)), cars = near(us.filter((u) => u.d.cls === 'veh' && u.d.w.length && !u.pit)); cars.forEach((u, i) => { if (P[i]) give(u, { t: 'pit', id: P[i].id }); }); rest = us.filter((u) => !u.pit && (!cars.includes(u) || cars.indexOf(u) >= P.length)); }
    if (rest.length) this.command(pid, rest.map((u) => u.id), { t: 'move', x: b.x, z: b.z + b.d.h * 2 + 5 });
  }
  pushOut(b) { if (b.d.block === 0 || b.d.strip) return; for (const u of this.units) if (!u.d.alt && !u.inside && Math.abs(u.x - b.x) < b.d.w * 2 + 1 && Math.abs(u.z - b.z) < b.d.h * 2 + 1) { const c = this.freeNear(u.x, u.z, u.type); u.x = c.x; u.z = c.z; this.hashMove(u); u.path = null; } }
  sell(pid, b) { if (b.p !== pid || b.build < 1 || b.d.neutral) return; const v = this.sellValue(b); this.players[pid].credits += v; this.eject(b); this.ev('sold', { e: b, v }); this.remove(b); if (b.slots) for (const id of b.slots) { const u = this.ents.get(id); if (u && u.base === b.id && !(u.alt > 3) && u.ph !== 'taxi' && hyp(u.x - b.x, u.z - b.z) < 12) { this.players[pid].credits += Math.round(u.d.cost * .5 * u.hp / u.mhp); this.remove(u); } } }
  sellValue(b) { return b.fox ? 0 : Math.round(b.d.cost * .5 * (.4 + .6 * b.hp / b.mhp)); }

  // ---------- commands (shared by the UI and the AI) ----------
  setOrder(u, o) { /* told which way to look: it stands like that until it is sent somewhere else */ const stays = o.t === 'idle' || o.t === 'set'; if (!stays) u.front = null; else if (u.order?.fix) u.front = u.order.a; if (o.t !== 'idle') u.ranked = 0; else if (u.order?.rank) u.ranked = 1; u.order = o; if (u.d.dep) u.depT = 0; if (!stays) u.fox = 0; if (stays && u.berm) { u.hold = -u.id; u.fox = 1; } /* whatever it was told to shoot at, its post is still the pit */ if (!stays) u.hold = o.t === 'man' ? o.key : o.t === 'fire' && this.within(u, o) ? u.hold : 0; u.path = null; u.wantPath = false; u.burstHold = 0; if (o.t !== 'idle') { u.stuck = 0; u.fails = 0; /* counted for this order: added up over a whole match, the next jam ended the march */ } if (o.t === 'move' || o.t === 'amove') { u.hx = o.x; u.hz = o.z; } if (u.d.w.length && o.t !== 'attack') u.tgt = 0; }
  // the nearest place to this one where a ship of the fleet lies clear of those that have a place already. All of them come to lie the way they sailed
  berth(u, x, z, a, fleet) {
    for (let i = 0; i < 60; i++) { const q = 3.4 * Math.sqrt(i), w = i * 2.4, me = { type: u.type, id: u.id, hd: a, x: x + cos(w) * q * 1.5, z: z + sin(w) * q * 1.5 }; if (this.passAt(me.x, me.z, u) && fleet.every((f) => between(me, f)[0] > BERTH + 1.5)) { fleet.push(me); return [me.x, me.z]; } } return [x, z];
  }
  command(pid, ids, o) {
    let us = ids.map((i) => this.ents.get(i)).filter((u) => u && u.kind === 'u' && u.p === pid && !u.inside && !u.guest); if (!us.length) return;
    const crew = o.queue ? [] : us.filter((u) => u.d.role); for (const u of crew) u.wave = null; if (crew.length > 1 && !o.solo) { this.command(pid, ids, { ...o, solo: 1 }); return this.muster(crew); }
    const give = (u, ord) => { if (o.queue && u.order.t !== 'idle') u.queue.push(ord); else { u.queue.length = 0; if (u.d.role) this.fresh(u); this.setOrder(u, ord); } };
    if (o.t === 'move' || o.t === 'amove') {
      const land = us.filter(marches); if (land.length > 1 && this.formUp(pid, land, o, give)) { us = us.filter((u) => !marches(u)); if (!us.length) return; }
      const face = o.a === undefined ? {} : { a: o.a, fix: 1 }; /* a: which way to look on arrival, if the player has said so */ if (us.length === 1) return give(us[0], { t: us[0].d.w.length ? o.t : 'move', ...this.spotFor(us[0], o.x, o.z, o.yard), ...face, qx: o.x, qz: o.z });
      // ranks: armour in front, support behind, facing the direction of travel
      let mx = 0, mz = 0; us.forEach((u) => { mx += u.x; mz += u.z; }); mx /= us.length; mz /= us.length;
      const a = o.a ?? atan2(o.x - mx, o.z - mz), fx = sin(a), fz = cos(a), pr = (u) => u.d.min || u.d.still ? 3 : u.d.harv || u.d.deploy ? 4 : u.d.loc === 'track' ? 0 : u.d.cls === 'inf' ? 1 : 2;
      const by = new Map(); for (const u of us) { const k = u.sq || -u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); } const G = [...by.values()], squads = G.some((g) => g.length > 1);
      const sp = us.some((u) => u.d.cls === 'ship') ? 15 : squads ? 8.6 : us.every((u) => u.d.cls === 'inf') ? 2.6 : 7.2, cols = Math.max(2, Math.ceil(Math.sqrt(G.length * 1.8))); G.sort((p, q) => pr(p[0]) - pr(q[0])); const side = (u) => u.x * fz - u.z * fx, mid = new Map(G.map((g) => [g, g.reduce((s, u) => s + side(u), 0) / g.length]));
      const slow = Math.min(...us.map((u) => u.d.speed)); const taken = new Set(), fleet = [];
      const put = (u, l, b) => { let x = o.x + fz * l - fx * b, z = o.z - fx * l - fz * b; if (u.d.cls === 'ship') [x, z] = this.berth(u, x, z, a, fleet); if (!this.passAt(x, z, u)) { const c = this.freeNear(x, z, u.type, 10, false); x = c.x; z = c.z; } while (taken.has((x | 0) + ',' + (z | 0))) x += 2; taken.add((x | 0) + ',' + (z | 0)); give(u, { t: u.d.w.length ? o.t : 'move', x, z, cap: o.t === 'amove' ? slow * 1.15 : 0, ...face }); };
      let back = 0; for (let r = 0; r * cols < G.length; r++) {
        const row = G.slice(r * cols, r * cols + cols), half = (k) => Math.max(0, ...G.slice(k * cols, k * cols + cols).map((g) => g[0].d.cls === 'ship' ? hullOf(g[0].type)[1] : 0)); if (r) back += Math.max(sp, half(r - 1) + half(r) + 4); row.sort((p, q) => mid.get(p) - mid.get(q));
        row.forEach((g, i) => { const l = (i - (row.length - 1) / 2) * sp, b = back; if (g.length === 1) return put(g[0], l, b);
          // the men of a squad keep loose ranks inside its place: nobody stands exactly in line
          const n = g.length, c = Math.min(n, G.length > 1 ? 3 : 4); g.sort((p, q) => side(p) - side(q) || p.id - q.id); g.forEach((u, k) => { const f = k % c, h = k / c | 0, w = Math.min(c, n - h * c); put(u, l + (f - (w - 1) / 2) * 2.2 + (u.id * 7 % 11 - 5) * .09, b + h * 2.2 + (u.id * 5 % 9 - 4) * .13); }); });
      }
    } else if (o.t === 'man') { const b = this.ents.get(o.id); if (b?.d.dig) this.man(pid, us, b, give); }
    else if (o.t === 'dig') { this.digIn(pid, us, give); this.bermIn(pid, us, give); } else if (o.t === 'refill') this.refit(pid, us, give);
    else { const set = o.on ?? us.some((u) => u.d.dep && !this.setUp(u)); /* one that is not set up yet, and all of them do; otherwise all pack up */ for (const u of us) {
      const e = o.id && this.ents.get(o.id);
      if (o.t === 'aid') { if (u.d.aid && this.needs(u, e)) give(u, { t: 'aid', id: o.id }); } else if (o.t === 'lay') { if (u.d.lays) give(u, { t: 'lay', x: o.x, z: o.z }); } else if (o.t === 'sweep') { if (u.d.lays && e?.type === u.d.lays) give(u, { t: 'sweep', id: o.id }); }
      else if (u.d.setup && (o.t === 'attack' && e || o.t === 'shell' || o.t === 'fire')) give(u, { t: 'shell', x: e ? e.x : o.x, z: e ? e.z : o.z });
      else if (o.t === 'fire') { if (u.d.role === 'bomb') give(u, { t: 'amove', x: o.x, z: o.z }); else if (this.ground(u)) give(u, { t: 'fire', x: o.x, z: o.z }); }
      else if (o.t === 'attack') { if (e && this.canHit(u, e)) give(u, { t: 'attack', id: o.id }); else if (e && !u.d.harv) give(u, { t: 'move', x: e.x, z: e.z + (e.kind === 'b' ? e.d.h * 2 + 3 : 0) }); }
      else if (o.t === 'enter') { if (u !== e) give(u, { t: 'enter', id: o.id }); if (e?.d.bay) this.pickUp(e, u); }
      else if (o.t === 'harvest') { if (u.d.harv) give(u, { t: 'harvest', node: o.node }); }
      else if (u.d.role && (o.t === 'stop' || o.t === 'guard' && !o.id)) give(u, { t: 'rearm' }); else if (o.t === 'stop') { u.queue.length = 0; if (!this.dug(u) && !u.berm) u.hold = 0; this.setOrder(u, { t: 'idle' }); u.hx = u.x; u.hz = u.z; u.burst = null; }
      else if (o.t === 'guard' && u.berm && !o.id && o.x === undefined) give(u, { t: 'idle' }); /* it guards this place from its pit, as one in a tank position does */ else if (o.t === 'guard') give(u, { t: 'guard', id: o.id, x: o.x ?? u.x, z: o.z ?? u.z });
      else if (o.t === 'scatter') { const a = this.rnd() * 6.28, c = this.freeNear(u.x + cos(a) * 9, u.z + sin(a) * 9, u.type); give(u, { t: 'move', x: c.x, z: c.z }); }
      else if (o.t === 'deploy' && u.d.deploy) this.deploy(u);
      else if (o.t === 'deploy' && u.d.dep) { if (set) give(u, { t: 'set' }); else { u.queue.length = 0; this.setOrder(u, { t: 'idle' }); u.hx = u.x; u.hz = u.z; u.depT = -1; } }
      else if ((o.t === 'unload' || o.t === 'deploy') && u.cargo?.length) give(u, { t: 'unload', x: o.x, z: o.z });
      else if (o.t === 'rearm' && u.d.alt) give(u, { t: 'rearm' }); else if (o.t === 'rearm' && u.d.lays) give(u, { t: 'lay', fill: 1, home: 1, x: u.x, z: u.z });
    } }
  }
  deploy(u) {
    const d = BUILDINGS[u.d.deploy], cx = cellOf(u.x) - (d.w >> 1), cz = cellOf(u.z) - (d.h >> 1); this.hashDel(u); const ok = this.canPlace(u.p, u.d.deploy, cx, cz); this.hash[u.hc].push(u);
    if (!ok) { this.ev('msg', { p: u.p, s: 'Cannot deploy here' }); return false; }
    this.remove(u); const b = this.addBuilding(u.d.deploy, u.p, cx, cz); this.pushOut(b); return true;
  }
  setRally(pid, b, x, z) { if (b.p === pid && b.d.prod) b.rally = { x, z }; }
  canPower(pid, k, x, z) { const p = this.players[pid], o = p.powers[k]; return !!o?.ok && o.t <= 0 && (k !== 'para' || !!p.seen[cellOf(z) * N + cellOf(x)]) && (k !== 'guard' || !!this.homeAt(p, x, z)); }
  // something that happens in t seconds, as plain data, so that a match can be saved in between
  later(t, k, ...a) { this.delayed.push({ t: this.time + t, k, a }); }
  usePower(pid, k, x, z) {
    if (!this.canPower(pid, k, x, z)) return false; const p = this.players[pid], o = p.powers[k], d = POWERS[k]; o.t = d.cd;
    const from = atan2(x - p.start.x, z - p.start.z);
    this.ev('power', { k, p: pid, x, z, from });
    if (k === 'echelon') this.echelon(p, x, z);
    if (k === 'guard') d.men.forEach((t, i) => this.later(1.5 + i * 2, 'volunteers', pid, t, x, z));
    if (k === 'recon') this.later(2.2, 'eye', pid, x, z, d.r);
    if (k === 'para') { const sq = [0, 0, 0]; for (let i = 0; i < 19; i++) { const g = i < 8 ? 0 : i < 11 ? 1 : 2, ox = (this.rnd() - .5) * 10 + (g - 1) * 9; this.later(3.3 + i * .055, 'man', pid, x + ox, z, g, sq); } }
    if (k === 'missile') { const s = this.blds.find((b) => b.p === pid && b.type === 'silo'); if (s) this.launch(s, pid, 'missile', x, z, true); }
    return true;
  }

  // ---------- combat ----------
  // Whose a building is as far as a player knows: as it is while somebody of his side sees it, else as it was when they last did. Oil pumps and houses are on everybody's map from the start, so
  // one he has never been to counts as nobody's. What has been taken from his own side he knows about. For the picture and the hand of the player only: what happens goes by e.p
  ownerSeen(pid, e) { const p = this.players[pid]; if (!p || e.kind !== 'b' || e.p === pid || this.visible(pid, e)) return e.p; const k = p.known.get(e.id); if (!k) return e.d.neutral ? -1 : e.p; return this.players[k.p]?.team === p.team ? e.p : k.p; }
  visible(pid, e) { if (e.p === pid) return true; const pl = this.players[pid]; if (!pl) return true; if (e.d?.hidden && this.enemy(pid, e.p) && !(e.spotted & 1 << pid)) return false; if ((e.dive || e.d?.sly && e.alt > 3) && this.enemy(pid, e.p) && !(e.spotted & 1 << pid)) return false; if (e.kind === 'b') { for (let j = 0; j < e.d.h; j++) for (let i = 0; i < e.d.w; i++) if (pl.vis[(e.cz + j) * N + e.cx + i]) return true; return false; } return pl.vis[cellOf(e.z) * N + cellOf(e.x)] === 1; }
  weaponsOf(e) { return e.kind === 'b' ? e.d.wp : e.d.w; }
  weaponVs(e, t) { const l = this.weaponsOf(e); if (l.length > 1 && (e.kind === 'b' || e.d.cls === 'ship')) return this.bestVs(e, t); for (let i = 0; i < l.length; i++) { const w = WEAPONS[l[i]]; if (reaches(w, t)) return w; } return null; }
  // a strongpoint has more than one weapon: the one that hurts this target most
  bestVs(b, t, d = 0) { let r = null, m = 0; for (const k of this.weaponsOf(b)) { const w = WEAPONS[k], v = WARHEAD[w.wh][armorOf(t)]; if (reaches(w, t) && v > m && d <= w.range * (b.d.rangeMul || 1)) { m = v; r = w; } } return r; }
  canHit(u, t) { return !!this.weaponVs(u, t) || (u.d.demo && t.kind === 'b'); }
  range(e, w) { return w.range * (e.d.rangeMul || 1) * (e.rank >= 2 ? 1.15 : 1) + (away(e) ? HOUSE.range : e.pit ? LIE + 1 : w.p !== 'arc' && this.waits(e) ? LIE : 0); }
  // too close for the mortar: then its crew has rifles
  armFor(e, t, d) { const w = this.weaponVs(e, t); if (!w || d >= w.min) return w; const l = this.weaponsOf(e), q = l.length > 1 && WEAPONS[l[l.length - 1]]; return q && q.soft && reaches(q, t) ? q : w; }
  // How far it reaches with what it would use against this one. A carrier keeps its missiles for armour: it once sat there as if in range and let machine guns have their way
  against(u, t) { let r = 0; const l = u.d.w; for (const k of l) { const w = WEAPONS[k]; if (reaches(w, t) && !(w.p === 'missile' && l.length > 1 && t.d.cls === 'inf')) r = Math.max(r, this.range(u, w)); } return r; }
  waits(e) { return e.kind === 'u' && !e.moving && !!(e.hole || e.berm || e.cv || e.d.cls === 'inf' && !(e.alt > 0) && (this.block[cellOf(e.z) * N + cellOf(e.x)] === 2 || this.dug(e))); }
  distTo(e, t) { if (t.kind === 'b') { const dx = Math.max(0, Math.abs(e.x - t.x) - t.d.w * CELL / 2), dz = Math.max(0, Math.abs(e.z - t.z) - t.d.h * CELL / 2); return hyp(dx, dz); } return hyp(e.x - t.x, e.z - t.z); }
  // Towers stop direct fire. The line runs from muzzle to target, so men on an upper floor shoot over lower roofs.
  sees(e, t) {
    const T = this.tops; if (!T) return true; const top = (q) => q.kind === 'b' ? Math.max(4, (q.d.tall || 0) * .7) : q.alt ? q.alt + 1 : 2; const from = e.inside ? this.ents.get(e.inside) : null, h0 = from ? top(from) : top(e), h1 = top(t);
    const dx = t.x - e.x, dz = t.z - e.z, n = Math.ceil(hyp(dx, dz) / 2), a = from?.id || e.id, b = t.id || this.owner[cellOf(t.z) * N + cellOf(t.x)]; for (let i = 1; i < n; i++) { const f = i / n, k = cellOf(e.z + dz * f) * N + cellOf(e.x + dx * f); if (T[k] > h0 + (h1 - h0) * f && this.owner[k] !== a && this.owner[k] !== b) return false; } return true;
  }
  // How many are shooting at whom, a squad counts as one; counted afresh twice a second. Left to themselves everybody chose the nearest and weakest, five at a time, and it was gone before its owner
  // could look: so each looks for somebody of his own, and to have all of them fire at one is an order the player gives
  aims() { if (this.aimAt > this.tick - 10) return this.aimN; this.aimAt = this.tick; const m = this.aimN = new Map(); for (const u of this.units) if (u.tgt) m.set(u.tgt, (m.get(u.tgt) || 0) + 1 / (u.d.squad || 1)); for (const h of this.blds) if (h.tgt) m.set(h.tgt, (m.get(h.tgt) || 0) + 1); return m; }
  acquire(e, maxR) {
    const pl = this.players[e.p]; if (!pl || e.d.setup) return 0; let best = 0, bs = -1e9; const aimed = this.aims(), mine = 1 / (e.d.squad || 1), two = (e.kind === 'b' || e.d.cls === 'ship') && this.weaponsOf(e).length > 1;
    const consider = (t, d) => {
      const w = two ? this.bestVs(e, t, d) : this.armFor(e, t, d); if (!w || d < w.min || w.soft && d > this.range(e, w) /* nobody goes looking for soldiers with a launcher on his shoulder */ || !this.visible(e.p, t)) return;
      const m = t.inside?.length ? Math.max(WARHEAD[w.wh].bldg, WARHEAD[w.wh].inf * .6) : bite(e, w.wh, t); let s = m * 40 - d * .55; const threat = this.weaponsOf(t).length > 0 || t.inside?.length; if (threat) s += 14; else if (t.kind === 'b') s -= 22;
      if (w.soft) s -= 34; if (w.prio === 'veh' && t.d.cls === 'veh') s += 10; if (w.prio === 'air' && flying(t)) s += 25; if (w.prio === 'bldg' && t.kind === 'b') s += 12;
      s += (1 - t.hp / t.mhp) * 4 - Math.min(AIM.most, (aimed.get(t.id) || 0) - (t.id === e.tgt ? mine : 0)) * AIM.each; if (t.id === e.tgt) s += 7; if (t.tgt === e.id) s += 5; if (this.tops && w.p !== 'arc' && s + 70 > bs && !this.sees(e, t)) { if (e.inside || e.kind === 'b') return; s -= 70; } if (s > bs) { bs = s; best = t.id; }
    };
    this.near(e.x, e.z, maxR, (t, q) => { if (this.enemy(e.p, t.p)) consider(t, Math.sqrt(q)); });
    for (const t of this.blds) if (this.enemy(e.p, t.p) && !(t.raid && !this.enemy(e.p, t.raid.p)) /* our own men are inside */ && !(t.d.minor && !(e.walled && t.d.block && t.d.block !== DITCH && t.d.block !== WIRE && t.d.block !== BAGS))) { const d = this.distTo(e, t); if (d <= maxR) consider(t, d); }
    return best;
  }
  tickWeapons(e, t, canMoveFire) {
    // returns true while the target is inside range (so movement can stop)
    const l = this.weaponsOf(e); for (let i = 0; i < l.length; i++) if (e.cd[i] > 0) e.cd[i] -= e.sup > this.time ? DT * .6 : DT;
    if (e.burst) { const b = e.burst, q = b.id && this.ents.get(b.id); if (q && WEAPONS[b.w].p === 'hitscan' && this.distTo(e, q) > this.range(e, WEAPONS[b.w]) + 3) e.burst = null; /* it does not follow an aircraft over the horizon */ else b.t -= DT; if (e.burst && b.t <= 0) { const bt = this.ents.get(b.id); if (bt || !b.id || WEAPONS[b.w].p === 'arc') { this.fire(e, b.w, bt || b.last); if (bt) b.last = { x: bt.x, z: bt.z, y: bt.y, id: 0, kind: 'g', d: bt.d }; } b.n--; b.t = WEAPONS[b.w].gap || .3; if (b.n <= 0) e.burst = null; } }
    if (!t) return false; const d = this.distTo(e, t), many = l.length > 1 && (e.kind === 'b' || e.d.cls === 'ship'); let inR = false; const ox = t.x - e.x, oz = t.z - e.z, want = atan2(ox, oz); let aim = true;
    if (e.cargo?.length && this.riders(e)) aim = false; /* first everybody is off the deck, then the turret turns */ else if (e.d.turret) { e.tur = turnTo(e.tur, want, e.d.turret * DT); aim = Math.abs(angDiff(e.tur, want)) < .12; }
    else if (!e.inside && e.kind === 'u') { if (!e.moving) e.hd = turnTo(e.hd, want, e.d.turn * DT); aim = Math.abs(angDiff(e.hd, want)) < .2; }
    for (let i = 0; i < l.length; i++) {
      const w = WEAPONS[l[i]]; if (!reaches(w, t)) continue; const guided = w.p === 'missile' && l.length > 1 && e.kind === 'u'; if (guided && t.d.cls === 'inf') continue; /* nobody wastes a missile on one man while he has a gun as well */ const R = this.range(e, w); if (d > R || d < w.min) continue; if (w.soft && i && reaches(WEAPONS[l[0]], t) && d >= WEAPONS[l[0]].min) continue; /* both men are at the mortar */ if (this.tops && w.p !== 'arc') { if (e.losT !== t.id || !(this.time - e.losAt < .3)) { e.losT = t.id; e.losAt = this.time; e.los = this.sees(e, t); } if (!e.los) continue; } if (!(guided && t.inside?.length)) inR = true; /* against soldiers in a house it goes on until the cannon reaches them as well */
      if (many && WARHEAD[w.wh][armorOf(t)] < .2) continue; if (!w.soft && ((e.d.still || e.d.hull) && e.moving || e.d.dep && e.dep < 1)) continue; if (!canMoveFire && e.moving) continue;
      if (e.cd[i] <= 0 && (aim || i && e.d.cls === 'ship' && flying(t)) /* the air defence of a ship has mounts of its own: it waited for the big turret, which no bomber ever let catch up */ && !e.burst) {
        if (e.d.ammo) { if (e.ammo <= 0) return false; const use = w.use || 1; if (use > 1 && e.ammo < use) continue; /* too little left for a missile: the cannon goes on */ e.ammo -= use; }
        e.cd[i] = w.cd * RATE[e.rank] * (.94 + this.rnd() * .12); if (e.cv || e.hole) e.out = this.time + .8; this.fire(e, l[i], t); const twin = twice(e, w); if (w.burst > 1 || twin) e.burst = { w: l[i], id: t.id, n: twin ? 1 : w.burst - 1, t: twin ? .3 : w.gap, last: { x: t.x, z: t.z, y: t.y, id: 0, kind: 'g', d: t.d } };
      }
    }
    return inR;
  }
  fire(e, wid, t) {
    const w = WEAPONS[wid]; if (w.p === 'arc') this.trace(e, t); if (e.d.dep && !w.soft) this.heard(e); const dmg = w.dmg * (e.d.dmgMul || 1) * FORCE[e.rank] * (twice(e, w) ? TWIN : 1) * (away(e) ? w.p === 'missile' ? HOUSE.roof : HOUSE.dmg : 1); // away: a soldier in a house. A building has a list of its guests, empty or not, and is no guest itself
    const ty = t.y + (t.kind === 'b' ? 2 : t.d?.cls === 'inf' ? 1 : t.d?.alt ? 0 : 1.2); const o = { e, w: wid, x: t.x, y: ty, z: t.z, id: t.id }; if (this.air) e.shotT = this.time; this.ev('fire', o);
    if (w.sup && t.id && t.kind === 'u' && !(t.alt > 3)) this.near(t.x, t.z, 3.5, (u) => { if (u.d.cls === 'inf' && this.enemy(e.p, u.p) && !this.dug(u)) { u.sup = this.time + w.sup; this.down(u, w.sup + 2); } });
    if (w.p === 'hitscan') { const hurt = (q) => this.damage(q, dmg * bite(e, w.wh, q), e, w); if (t.id) hurt(t); else this.strikes(e, t.x, t.z, hurt); return; }
    const d = hyp(t.x - e.x, t.z - e.z); let x = t.x, z = t.z; if (w.spread) { const a = this.rnd() * 6.28, r = Math.sqrt(this.rnd()) * w.spread * (e.d.spreadMul || 1) * (.5 + d / 150); x += cos(a) * r; z += sin(a) * r; }
    if (e.d.dive) { e.dive = 0; e.upT = this.time + 6; }
    if (w.p === 'bomb') { this.projs.push({ w, wid, x: t.x, z: t.z, y: this.h(t.x, t.z), tid: 0, src: e, p: e.p, dmg, t: 0, T: 1.15, ev: o }); return; }
    this.projs.push({ w, wid, x, z, y: ty, tid: w.p === 'arc' ? 0 : t.id, src: e, p: e.p, dmg, t: 0, T: Math.max(.12, w.p === 'arc' ? d / w.speed + .5 : d / w.speed), ev: o });
  }
  tickProjs() {
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const q = this.projs[i]; q.t += DT; const t = q.tid && this.ents.get(q.tid); if (t) { q.x = t.x; q.z = t.z; if (!q.seen && t.d.flares && q.w.wh === 'sam' && q.t > q.T * .5) this.lure(q, t); }
      if (q.t < q.T) continue; this.projs[i] = this.projs[this.projs.length - 1]; this.projs.pop(); if (q.bm) { this.meet(q); continue; }
      if (q.w.splash) { this.blast(q.x, q.z, q.w.splash, q.dmg, q.w.wh, q.p, q.wid, q.src, t); } else { this.ev('hit', { x: q.x, z: q.z, y: q.y, w: q.wid, id: q.tid, src: q.src }); const hurt = (o) => this.damage(o, q.dmg * bite(q.src, q.w.wh, o), q.src, q.w); if (t) hurt(t); else if (!q.tid) this.strikes(q.src, q.x, q.z, hurt); }
    }
  }
  cover(u) { if (u.d.cls !== 'inf' || u.alt > 0) return 0; const k = cellOf(u.z) * N + cellOf(u.x); return this.cov[k] > 1 ? this.cov[k] : this.lee(k) || (this.digs(u) || this.hull(u) ? 1 : 0); }
  // A vehicle is a box and not a circle: the way out of it (as a push, about 1 when deep inside) for whoever stands closer to it than pad, or null
  outOf(o, x, z, pad) { const s = sin(o.hd), c = cos(o.hd), dx = x - o.x, dz = z - o.z, f = dx * s + dz * c, l = dx * c - dz * s, a = o.d.r * HALFL + pad - Math.abs(f), b = o.d.r * HALFW + pad - Math.abs(l); if (a <= 0 || b <= 0) return null; if (b <= a) { const k = Math.min(1, b) * (l < 0 ? -1 : 1); return [c * k, -s * k]; } const k = Math.min(1, a) * (f < 0 ? -1 : 1); return [s * k, c * k]; }
  // close beside or behind a vehicle of his own side, with the hull between him and whoever he is shooting at
  hull(u) { let r = false; const t = u.tgt && this.ents.get(u.tgt); this.near(u.x, u.z, 7, (o, q) => { if (!r && o.d.cls === 'veh' && !(o.alt > 0) && !this.enemy(u.p, o.p) && this.outOf(o, u.x, u.z, 1.6) && !(t && (o.x - u.x) * (t.x - u.x) + (o.z - u.z) * (t.z - u.z) < 0)) r = true; }); return r; }
  // Under fire in the open: the nearest rubble, wall, wood or friendly hull within a dozen metres, on the way to an attack as well. A man only
  // goes where he can still reach what he is shooting at, and nobody is sent back and forth
  duck(u, src) {
    const o = u.order.t, busy = o === 'amove' || o === 'attack' || o === 'guard'; if (o !== 'idle' && !busy || u.hold || !busy && u.path || u.pit || (u.seek || 0) > this.time || u.dep > 0 || this.dug(u) || this.cover(u)) return; const cx = cellOf(u.x), cz = cellOf(u.z); if (this.block[cz * N + cx] === 2) return;
    u.seek = this.time + 6; const t = this.ents.get(u.tgt), w = t && this.weaponVs(u, t), far = w ? this.range(u, w) * .95 : 1e9, ok = (x, z) => !t || hyp(x - t.x, z - t.z) < Math.max(far, hyp(u.x - t.x, u.z - t.z)); let b = null, bd = 13;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const p = cx + i, q = cz + j; if (p < 0 || q < 0 || p >= N || q >= N) continue; const k = q * N + p, c = this.block[k] === 2 ? 1 : this.block[k] ? 0 : this.cov[k] || this.lee(k); if (!c) continue; const x = cellPos(p), z = cellPos(q), d = hyp(x - u.x, z - u.z) - c * 1.5; if (d >= bd || !ok(x, z)) continue; let n = 0; this.near(x, z, 2.4, (e) => { if (e !== u) n++; }); if (n < 3) { bd = d; b = [x + (this.rnd() - .5) * 2, z + (this.rnd() - .5) * 2]; } }
    for (const h of this.holes.values()) { const d = hyp(h.x - u.x, h.z - u.z) - 4; if (h.k === 1 && d < bd && ok(h.x, h.z) && !this.manned(h)) { bd = d; b = [h.x, h.z]; } }
    const s = src && src.x !== undefined ? src : t; if (s) this.near(u.x, u.z, 13, (v, q) => { if (v.d.cls !== 'veh' || v.alt > 0 || this.enemy(u.p, v.p) || v.d.harv) return; const d = Math.sqrt(q) - v.d.r; if (d >= bd) return; const a = atan2(v.x - s.x, v.z - s.z) + ((u.id * 7 % 5) - 2) * .22, h = angDiff(v.hd, a), e = Math.min(v.d.r * HALFL / Math.max(.01, Math.abs(cos(h))), v.d.r * HALFW / Math.max(.01, Math.abs(sin(h)))) + .95, x = v.x + sin(a) * e, z = v.z + cos(a) * e; if (this.passAt(x, z, u) && ok(x, z)) { bd = d; b = [x, z]; } });
    if (!b) return; u.take = this.time + 5; if (!busy) { u.hx = b[0]; u.hz = b[1]; } this.requestPath(u, b[0], b[1]);
  }
  blast(x, z, r, dmg, wh, pid, wid, src, direct) {
    this.ev('blast', { x, z, y: direct && direct.d.cls === 'ship' ? 1.4 : this.h(x, z), r, w: wid, direct: !!direct }); const F = WEAPONS[wid]?.fire; if (F && this.h(x, z) > .3) { this.fires.push({ x, z, r: F[0], until: this.time + F[1], dps: F[2] * (src?.d?.dmgMul || 1), p: pid, src: src || { p: pid } }); this.ev('burn', { x, z, r: F[0], T: F[1] }); } if (r >= 3) this.singe(x, z, r, wh);
    const how = wh === 'fire' ? 'fire' : WEAPONS[wid] && WEAPONS[wid].p !== 'arc' && WEAPONS[wid].p !== 'bal' ? 'flat' : 'steep'; const hit = (t, d) => { if (flying(t) || t.dive && !WEAPONS[wid]?.u && wid !== 'seamine') return; const own = t.p === pid && t !== direct ? .35 : 1; const f = t === direct ? 1 : Math.max(0, 1 - d / r) * .85; if (f > .05) this.damage(t, dmg * f * own * bite(src, wh, t), src || { p: pid }, null, how, wh); };
    const us = []; this.near(x, z, r + 1, (u, q) => us.push([u, Math.sqrt(q)])); us.forEach(([u, d]) => hit(u, d));
    for (const b of this.blds.slice()) { const d = this.distTo({ x, z }, b); if (d < r) hit(b, d * .8); }
  }
  // burning ground: hurts whoever stands in it, and whoever shelters in the house beside it
  tickFires() {
    this.fires = this.fires.filter((f) => f.until > this.time); if (this.tick % 10) return;
    for (const f of this.fires) {
      const hit = []; this.near(f.x, f.z, f.r, (u) => { if (!(u.alt > 3) && u.d.cls !== 'ship') hit.push(u); }); for (const u of hit) { this.damage(u, f.dps * .5 * bite(f.src, 'fire', u) * (u.p === f.p ? .5 : 1), f.src, null, 'fire'); if (!u.dead && u.d.cls === 'inf' && u.order.t === 'idle' && !u.path) this.flee(u, f.x, f.z, f.r + 3); }
      for (const b of this.blds.slice()) if (b.d.slots && b.inside.length && this.enemy(f.p, b.p) && this.distTo(f, b) < f.r) for (const id of b.inside.slice()) { const u = this.ents.get(id); if (!u) continue; u.hp -= f.dps * .4 * bite(f.src, 'fire', u); if (u.hp <= 0) { b.inside.splice(b.inside.indexOf(id), 1); this.kill(u, f.src); if (!b.inside.length) { b.p = -1; this.ev('owner', { e: b }); break; } } }
    }
  }
  // What shells do to a wood. Every hit adds up in fellHp, square by square: a little of it splinters and may set the trees alight, a lot
  // brings them down. burnt: 0 green, 1 on fire, 2 black trunks. Fire creeps from square to square, far in dry corn country, hardly in rain.
  singe(x, z, r, wh) {
    const R = r + 2.5, a = Math.ceil(R / CELL), cx = cellOf(x), cz = cellOf(z), hot = r > 10 ? 330 : r > 5 ? 78 : r > 4 ? 52 : 30, dry = DRY[this.map.def.theme] ?? .1;
    for (let j = -a; j <= a; j++) for (let i = -a; i <= a; i++) {
      const c = cx + i, d = cz + j; if (c < 0 || d < 0 || c >= N || d >= N) continue; const k = d * N + c; if (this.block[k] !== 2) continue; const f = 1 - hyp(cellPos(c) - x, cellPos(d) - z) / R; if (f <= 0) continue;
      this.fellHp ??= new Uint8Array(N * N); const n = this.fellHp[k] = Math.min(255, this.fellHp[k] + hot * f); if (!this.burnt?.[k] && this.rnd() < (wh === 'fire' ? .8 : n > 24 ? .16 + dry : 0)) this.kindle(k); if (n >= 150) { this.block[k] = 0; this.ev('fell', { k, x: cellPos(c), z: cellPos(d) }); }
    }
  }
  kindle(k) { this.burnt ??= new Uint8Array(N * N); if (this.blaze.length > 80) return; const T = 11 + this.rnd() * 9; this.burnt[k] = 1; this.blaze.push({ k, end: this.time + T, creep: this.time + 4 + this.rnd() * 4 }); this.ev('ignite', { k, x: cellPos(k % N), z: cellPos((k / N) | 0), T }); }
  tickBlaze() {
    if (!this.blaze.length || this.tick % 10 !== 6) return; const dry = DRY[this.map.def.theme] ?? .1;
    for (const b of this.blaze.slice()) {
      const x = cellPos(b.k % N), z = cellPos((b.k / N) | 0); if (b.creep < this.time) { b.creep = 1e9; for (const o of [1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N]) { const k = b.k + o; if (this.block[k] === 2 && !this.burnt[k] && this.rnd() < dry * .5 + (this.fellHp?.[k] > 12 ? .55 : 0)) this.kindle(k); } /* splintered wood catches at once */ }
      const hit = []; this.near(x, z, 2.6, (u) => { if (u.d.cls === 'inf' && !(u.alt > 3) && !u.inside) hit.push(u); }); for (const u of hit) { this.damage(u, 2.5, null, null, 'fire'); if (!u.dead && u.order.t === 'idle' && !u.path) this.flee(u, x, z, 6); }
      if (b.end < this.time) { this.burnt[b.k] = 2; this.ev('burnt', { k: b.k, x, z }); }
    }
    this.blaze = this.blaze.filter((b) => this.burnt[b.k] === 1);
  }
  flee(u, x, z, r) { const a = atan2(u.x - x, u.z - z), c = this.freeNear(x + sin(a) * r, z + cos(a) * r, u.type); this.requestPath(u, c.x, c.z); }
  // how: steep (from above), flat, fire. An earth wall stops what comes in flat, less of what falls from above, and no flames.
  damage(t, amt, src, w, how = 'flat', wh = w?.wh || (how === 'fire' ? 'fire' : '')) {
    if (t.dead || away(t)) return; const wood = t.kind === 'u' && t.d.cls === 'inf' && this.block[cellOf(t.z) * N + cellOf(t.x)] === 2; if (wood && this.burnt?.[cellOf(t.z) * N + cellOf(t.x)] > 1) amt *= 1.35; // black trunks hide less
    if (how === 'flat') { const f = this.flank(t, src); amt *= f; /* thin armour behind, see facing.js */ if (f <= 1 /* in front: one tank is thicker there than others */ && t.berm && !(src?.alt > 3) && this.banked(t, src)) amt *= BERM.front; }
    if (t.kind === 'u' && how !== 'fire') { if (t.pit) amt *= how === 'flat' ? .5 : .8; else if (this.dug(t)) amt *= this.behind(t, t.hole ? COVER.hole : COVER.trench, how, wh); else { const c = this.cover(t) || (wood ? 1 : 0); if (t.d.cls === 'inf') { amt *= c ? this.behind(t, c > 1 ? COVER.solid : COVER.light, how, wh) : this.shelter(t, how === 'flat', src?.alt > 3); if (!c) this.duck(t, src); this.down(t); } } }
    if (t.dep > 0 && how === 'flat' && t.d.cls === 'veh' && !t.pit) amt *= DEP.hurt; amt *= HIDE[t.rank]; if (t.kind === 'b') { if (t.build < 1) amt *= 1.4; else if (t.inside.length) amt = this.indoors(t, amt, wh, src, how); if (t.dead) return; }
    t.hp -= amt; t.lastHit = this.time; if (src && src.p >= 0 && src.p !== t.p) t.lastBy = src.id || 0;
    const sp = src && src.p; if (t.p >= 0 && sp !== t.p) { const p = this.players[t.p]; if (this.time - (p.lastAlert || -99) > 12 && (t.kind === 'b' && !t.d.minor || t.d.harv)) { p.lastAlert = this.time; this.ev('alert', { p: t.p, e: t, x: t.x, z: t.z }); } if (p.ai) p.ai.onHit(t, src); }
    if (t.kind === 'b' && t.inside.length && t.hp < t.mhp * .25) this.eject(t);
    if (t.hp <= 0) this.kill(t, src);
    else if (t.p >= 0 && src?.id && this.enemy(t.p, sp)) this.alarm(t, src);
  }
  // Whoever is hit calls for help: he and every armed friend around him turn on the attacker, even if he is out of reach right now.
  alarm(t, src) {
    if (this.time - (t.alarmAt ?? -9) < .5) return; t.alarmAt = this.time; let s = this.ents.get(src.id); if (away(s)) s = this.ents.get(s.inside); if (!s) return; const team = this.players[t.p].team;
    this.near(t.x, t.z, t.kind === 'b' ? t.r + 40 : 32, (u) => { if (u.d.w.length && !(away(u)) && this.players[u.p]?.team === team && this.canHit(u, s)) { u.help = s.id; u.helpT = this.time + 6; } });
  }
  // the attacker a unit was called against, as long as he can be seen and is not too far from its post
  foe(u, R) { if (!(u.helpT > this.time) || u.d.setup) return null; /* a missile truck fires only when it is told to */ const s = this.ents.get(u.help); return s && !s.dead && !(away(s)) && this.enemy(u.p, s.p) && !(s.raid && !this.enemy(u.p, s.raid.p)) && this.visible(u.p, s) && this.distTo(u.order.t === 'idle' ? { x: u.hx, z: u.hz } : u, s) < R + AID ? s : null; }
  kill(t, src) {
    if (t.dead) return; if (t.kind === 'b') this.eject(t, .5); else if (t.cargo?.length) { const ids = t.cargo.splice(0); if (t.alt > 3 || t.d.cls === 'ship' && !(t.d.open && this.inReach(t))) { const sink = (id) => { const u = this.ents.get(id); if (!u) return; if (u.cargo?.length) u.cargo.splice(0).forEach(sink); /* a tank in the hold may have men on it */ this.remove(u); this.players[u.p].stats.lost++; }; ids.forEach(sink); } else for (const id of ids) this.putOut(t, id, .5); } // shot down: nobody survives; on the ground they scramble out
    this.ev('die', { e: t, by: src?.p ?? -1 }); this.remove(t); if (t.slots) for (const id of t.slots) { const u = this.ents.get(id); if (u && u.base === t.id && !(u.alt > 3) && hyp(u.x - t.x, u.z - t.z) < 12) this.kill(u, src); } /* whoever is out on the field looks for another one */
    const k = src && src.p >= 0 && this.players[src.p], v = t.p >= 0 && this.players[t.p];
    if (v) v.stats.lost++; if (k && v && k !== v) { if (t.kind === 'b') k.stats.razed++; else k.stats.kills++; const s = src.id && this.ents.get(src.id); if (s && s.kind === 'u') { const S = this.mates(s); let up = false; for (const q of S) { q.xp += t.d.cost / (s.d.squad || 1); const L = q.d.cost * DOCTRINE[k.faction].learn, n = q.xp > L * 6 ? 2 : q.xp > L * 3 ? 1 : 0; if (n > q.rank) { q.rank = n; q.hp = Math.min(q.mhp, q.hp + q.mhp * .4); up = true; } } if (up) this.ev('promote', { e: s }); } }
    if (t.type === 'fuel' && t.build >= 1 || t.type === 'tankf') this.blast(t.x, t.z, 15, 520, 'he', -1, 'fuel');
    if (t.kind === 'b') { const v = t.d.dig ? 1 : t.d.minor || t.d.sea ? 0 : 2; if (v) for (let j = 0; j < t.d.h; j++) for (let i = 0; i < t.d.w; i++) this.cov[(t.cz + j) * N + t.cx + i] = v; this.blastDebris(t); }
  }
  blastDebris(b) { if (b.d.neutral && b.type !== 'oil' || b.d.minor) return; this.near(b.x, b.z, b.r + 3, (u) => { if (!u.d.alt) u.hp -= 25; }); for (const u of this.units.slice()) if (u.hp <= 0) this.kill(u, null); }
  eject(b, frac = 1) {
    const R = b.raid, fall = frac < 1 || b.hp < b.mhp * .25; for (const id of b.inside.splice(0)) this.outside(b, id, frac); if (R && !fall) return this.stormed(b); /* they leave it to those who are already inside */ if (R) { b.raid = null; for (const id of R.ids) this.outside(b, id, frac); }
    if (b.d.slots && b.p >= 0) { b.p = -1; this.ev('owner', { e: b }); }
  }
  // out of the door of a house
  outside(b, id, frac = 1) {
    { const u = this.ents.get(id); if (!u) return; u.inside = 0; const o = this.door(b, 2); o[FACE[b.face || 0][0] ? 'z' : 'x'] += (this.rnd() - .5) * 8; const c = this.freeNear(o.x, o.z, u.type); u.x = u.px = c.x; u.z = u.pz = c.z; u.y = u.py = this.h(c.x, c.z); this.hashAdd(u); u.hp *= frac; this.setOrder(u, { t: 'idle' }); u.hx = u.x; u.hz = u.z; }
  }
  // ---------- transports ----------
  board(u, c) {
    if (c.p !== u.p || c.dead || c.inside || !this.fits(u, c)) return false;
    const seat = this.seat(c); this.hashDel(u); u.inside = c.id; u.aboard = true; u.ride = seat; if (seat) c.climbT = this.time + RIDE.climb; if (!seat && !c.d.alt) c.ramp = Math.max(c.ramp || 0, this.time + RIDE.open); u.path = null; u.x = c.x; u.z = c.z; c.cargo.push(u.id); u.queue.length = 0; this.setOrder(u, { t: 'idle' }); u.burst = null; this.ev('board', { e: c, u }); return true;
  }
  putOut(c, id, frac = 1) {
    const u = this.ents.get(id); if (!u) return null; const i = c.cargo.indexOf(id); if (i >= 0) c.cargo.splice(i, 1); u.inside = 0; u.aboard = false; u.ride = 0; if (c.d.bay) return this.ashore(c, u, frac); const R = c.d.r + 2, p = this.freeNear(c.x - sin(c.hd) * R, c.z - cos(c.hd) * R, u.type); u.x = u.px = p.x; u.z = u.pz = p.z; u.y = u.py = this.h(p.x, p.z); u.hd = u.phd = c.hd + Math.PI; u.hp *= frac; this.hashAdd(u);
    const a = c.hd + Math.PI + (this.rnd() - .5) * 2.4, d = 5 + this.rnd() * 5, q = this.freeNear(c.x + sin(a) * (R + d), c.z + cos(a) * (R + d), u.type); this.setOrder(u, { t: u.d.w.length ? 'amove' : 'move', x: q.x, z: q.z }); return u;
  }
  // out of the back: they run down the ramp in two files
  file(c, id) { const n = c.outN = (c.outN || 0) + 1, u = this.putOut(c, id); if (!u || c.d.alt) return; const R = c.d.r * 1.85 + .9, s = n & 1 ? .55 : -.55, X = c.x - sin(c.hd) * R + cos(c.hd) * s, Z = c.z - cos(c.hd) * R - sin(c.hd) * s; if (this.passAt(X, Z, u)) { u.x = u.px = X; u.z = u.pz = Z; u.y = u.py = this.h(X, Z); this.hashMove(u); } }
  // from a helicopter that hangs in the air: down a rope on the left or the right side
  rope(c, id, i) {
    const u = this.putOut(c, id); if (!u) return; const e = i % 2 ? 1 : -1, X = c.x + cos(c.hd) * 1.7 * e, Z = c.z - sin(c.hd) * 1.7 * e, p = this.passAt(X, Z, u) ? { x: X, z: Z } : this.freeNear(X, Z, u.type), g = this.h(p.x, p.z); u.x = u.px = p.x; u.z = u.pz = p.z; u.hd = u.phd = c.hd; u.drop = Math.max(1, c.y - g - .6); u.y = u.py = g + u.drop; u.roped = 1; this.hashMove(u);
  }
  tickUnload(u, o) {
    if (!u.cargo?.length) { if (o.end > this.time && !u.path) { u.hovT = this.time + .2; return; } return this.nextOrder(u); } if (u.d.bay) return this.landing(u, o);
    if (!o.go) { o.go = 1; if (o.x == null) { o.x = u.x; o.z = u.z; } if (u.d.alt || !this.passAt(o.x, o.z, u)) { const c = this.freeNear(o.x, o.z, 'jeep', 14, false); o.x = c.x; o.z = c.z; } if (hyp(o.x - u.x, o.z - u.z) > 3) this.requestPath(u, o.x, o.z); else u.path = null; }
    if (u.path || u.wantPath) return; if (hyp(o.x - u.x, o.z - u.z) > 9 && (o.tries = (o.tries || 0) + 1) < 5) return this.requestPath(u, o.x, o.z);
    // one that stands on the ground opens its doors; one in the air goes down low, hangs there and lets the soldiers slide down
    if (u.d.alt && !o.air && u.alt <= u.d.land + .6) o.air = 1; if (u.d.alt && !o.air) o.air = 2;
    if (o.air === 2) { u.hovT = this.time + .7; if (u.alt > ROPE + .5) return; o.w = (o.w ?? .35) - DT; if (o.w <= 0) { o.w = .42; this.rope(u, u.cargo[0], o.n = (o.n || 0) + 1); this.ev('unboard', { e: u }); if (!u.cargo.length) o.end = this.time + ROPE / SLIDE + .3; } return; }
    if (u.d.alt) { u.landT = this.time + .7; if (u.alt > u.d.land + .6) return; } if (!u.d.alt && u.d.carry) u.ramp = this.time + RIDE.open; if (o.w === undefined && !u.d.alt && u.d.carry && u.cargo.some((i) => !this.ents.get(i)?.ride)) o.w = RIDE.ramp; /* first the ramp comes down */ o.w = (o.w || 0) - DT; if (o.w <= 0) { o.w = .24; const top = u.cargo.find((i) => this.ents.get(i)?.ride); if (top) { this.hop(u, top); if (!u.cargo.length) this.nextOrder(u); return; } this.file(u, u.cargo[0]); this.ev('unboard', { e: u }); if (!u.cargo.length) this.nextOrder(u); }
  }
  tryEnter(u, b) {
    const own = b.p === u.p;
    if (u.d.eng && b.d.minor) { if (b.d.hidden && this.enemy(u.p, b.p)) { this.ev('cleared', { e: b, p: u.p, x: b.x, z: b.z }); this.remove(b); } else if (b.d.set && !b.d.dig && this.enemy(u.p, b.p)) this.kill(b, u); /* sappers cut wire and blow up walls and traps */ return false; }
    if (u.d.eng) {
      if (own) { if (b.hp < b.mhp) { b.hp = b.mhp; this.ev('repaired', { e: b }); this.remove(u); return true; } return false; }
      if (b.p >= 0 && !this.enemy(u.p, b.p)) return false; if (b.d.slots) return false;
      const was = b.p; this.eject(b); b.p = u.p; b.repair = false; b.rally = null; this.dirtyPlayers = true; this.remove(u); this.ev('capture', { e: b, was, p: u.p }); return true;
    }
    if (u.d.garrison && b.d.slots && b.p >= 0 && !own) return this.stormIn(u, b);
    if (u.d.garrison && b.d.slots && (b.p < 0 || own) && b.inside.length < b.d.slots && b.hp > b.mhp * .3) {
      this.hashDel(u); u.inside = b.id; u.x = b.x; u.z = b.z; b.inside.push(u.id); this.setOrder(u, { t: 'idle' }); if (b.p !== u.p) { b.p = u.p; this.ev('owner', { e: b }); } return true;
    }
    if (u.d.demo && b.p >= 0 && this.enemy(u.p, b.p)) { this.ev('c4', { e: b }); this.later(3, 'charge', u.p, b, u); const c = this.freeNear(u.x + (u.x - b.x), u.z + (u.z - b.z), u.type); this.setOrder(u, { t: 'move', x: c.x, z: c.z }); return true; }
    return false;
  }

  // ---------- movement ----------
  requestPath(u, x, z) { u.gx = x; u.gz = z; if (u.d.alt && !this.tops) { u.path = [{ x, z }]; u.pi = 0; return; } if (!u.wantPath) { u.wantPath = true; this.pathQ.push(u); } }
  // A soldier whose comrade has just found the way takes the same one, if he can step onto it from where he stands.
  along(u) {
    if (!u.sq || u.dead || u.inside) return false; for (const o of this.mates(u)) {
      if (o === u || !o.path || o.wantPath || !(this.time - o.wayT < 1) || o.path.length < 2 || o.pi || sq(o.gx - u.gx) + sq(o.gz - u.gz) > 120 || sq(o.x - u.x) + sq(o.z - u.z) > 200 || !this.passAt(u.gx, u.gz, u)) continue; const p = o.path, n = p.length - 1; if (sq(p[n].x - o.gx) + sq(p[n].z - o.gz) > 1 || !this.clear(u, p[0], true)) continue; const g = { x: u.gx, z: u.gz }; if (!this.clear(p[n - 1], g, true)) continue;
      const w = p.slice(0, n); w.push(g); u.path = w; u.pi = 0; u.wayT = this.time; u.nopath = 0; u.walled = false; u.wantPath = false; return true;
    } return false;
  }
  solvePath(u) {
    u.wantPath = false; if (u.dead || u.inside) return; if (u.d.alt) return this.fly(u); if (u.d.loc === 'sea') return this.sail(u); const foot = u.d.loc === 'foot', wheel = u.d.loc === 'wheel', bl = this.block, rc = this.map.roadCell;
    let tx = cellOf(u.gx), tz = cellOf(u.gz); if (!this.passable(tz * N + tx, foot)) { const c = this.freeNear(u.gx, u.gz, u.type, 12, false); tx = cellOf(c.x); tz = cellOf(c.z); if (!u.keepGoal) { u.gx = c.x; u.gz = c.z; } }
    const bad = this.mined(u); this.dodge = bad; const S = costs(N, bl, rc, KINDS), lab = foot ? S.men : S.cars; let C = foot ? S.foot : wheel ? S.wheel : S.track; if (bad || u.wide) { S.own.set(C); C = S.own; if (bad) for (const k of bad) if (C[k] !== undefined) C[k] = AROUND; if (u.wide) this.roomier(C, foot, u.wide); } // wide: a group looks for a way with room on both sides
    const sx = cellOf(u.x), sz = cellOf(u.z), from = sz * N + sx; let part = false;
    // Across the water or behind a wall: nobody gets there, and to find that out a search would look at the whole map, thirty thousandths of a second each time. So it goes straight to the nearest place that can be reached
    const ask = (from * N * N + tz * N + tx) * 2 + foot, known = this.vain.get(ask) > this.time; if (!known && !bad && lab[from] && lab[tz * N + tx] !== lab[from]) { const k = shore(N, lab, lab[from], sx, sz, tx, tz); part = true; tx = k % N; tz = k / N | 0; }
    // a search in vain looks at everything there is, so its answer holds for five seconds: whoever asks again from the same place gets it for nothing
    let p = known ? null : trail(N, sx, sz, tx, tz, C, bad ? N * N : N * N * .68, .9); if (p && part) { if (p.length < 2) p = null; /* it is there already */ else p.partial = true; }
    if (!p) { if (!known) { if (this.vain.size > 200) this.vain.clear(); this.vain.set(ask, this.time + 5); } this.dodge = null; u.path = null; u.nopath = (u.nopath || 0) + 1; return; } u.nopath = 0;
    u.walled = !foot && !!p.partial;
    // string-pull
    const pts = p.map((i) => ({ x: cellPos(i % N), z: cellPos(i / N | 0) })); if (!p.partial) pts[pts.length - 1] = { x: u.gx, z: u.gz };
    if (u.wide) { u.path = pts; return void (this.dodge = null); } /* cut straight it would run along the walls again */
    const out = []; let a = { x: u.x, z: u.z }, i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 14); while (j > i && !this.clear(a, pts[j], foot)) j--; out.push(pts[j]); a = pts[j]; i = j + 1; }
    this.dodge = null; u.path = out; u.pi = 0; u.linger = 0; u.wayT = this.time;
  }
  // helicopters keep to the streets: round the towers, and not close along a wall if there is room
  fly(u) {
    const T = this.tops, hi = (i) => T[i] >= 11, near = (i) => hi(i - 1) || hi(i + 1) || hi(i - N) || hi(i + N); let tx = cellOf(u.gx), tz = cellOf(u.gz); for (let r = 1; r < 6 && hi(tz * N + tx); r++) for (const [a, b] of [[0, r], [r, 0], [0, -r], [-r, 0]]) { const x = cellOf(u.gx) + a, z = cellOf(u.gz) + b; if (x > 0 && z > 0 && x < N - 1 && z < N - 1 && !hi(z * N + x)) { tx = x; tz = z; u.gx = cellPos(x); u.gz = cellPos(z); break; } }
    const sx = cellOf(u.x), sz = cellOf(u.z), out = hi(sz * N + sx), p = astar(N, sx, sz, tx, tz, (i) => hi(i) ? (out ? 9 : 0) : near(i) ? 2.6 : 1, N * N * .78, 1); if (!p || p.partial) { u.path = [{ x: u.gx, z: u.gz }]; u.pi = 0; return; }
    const free = (a, b) => { const n = Math.ceil(hyp(b.x - a.x, b.z - a.z) / 2); for (let i = 0; i <= n; i++) { const k = cellOf(a.z + (b.z - a.z) * i / n) * N + cellOf(a.x + (b.x - a.x) * i / n); if (hi(k) || near(k)) return false; } return true; }; const pts = p.map((i) => ({ x: cellPos(i % N), z: cellPos(i / N | 0) })); pts[pts.length - 1] = { x: u.gx, z: u.gz };
    const way = []; let a = { x: u.x, z: u.z }, i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 40); while (j > i && !free(a, pts[j])) j--; way.push(pts[j]); a = pts[j]; i = j + 1; } u.path = way; u.pi = 0;
  }
  clear(a, b, foot) {
    const d = hyp(b.x - a.x, b.z - a.z), n = Math.ceil(d / 1.6), nx = d ? -(b.z - a.z) / d : 0, nz = d ? (b.x - a.x) / d : 0, w = foot ? .6 : 1.5; let f0 = -1;
    for (let i = 0; i <= n; i++) { const t = i / n || 0, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; for (let s = -1; s <= 1; s += 2) { const k = cellOf(z + nz * w * s) * N + cellOf(x + nx * w * s); if (!this.passable(k, foot) || this.dodge?.has(k)) return false; const v = this.block[k]; if (f0 >= 0 && v !== f0) return false; f0 = v; } } return true;
  }
  moveUnit(u) {
    const d = u.d, air = !!d.alt; let gx = 0, gz = 0, want = 0; u.moving = false; if (u.climbT > this.time && u.cargo?.length && !u.tgt && !(u.lastHit > this.time - 1)) return this.moveUnit2(u, 0, 0, 0); // somebody is still climbing up
    if (u.path && u.pi < u.path.length) {
      const last = u.pi === u.path.length - 1; const w = u.path[u.pi]; gx = w.x - u.x; gz = w.z - u.z; const dist = hyp(gx, gz);
      if (dist < (d.cls === 'ship' ? last ? 4 : 9 : last ? (air ? 1.5 : .7) : d.cls === 'inf' ? 1.2 : 2.6) || last && d.pull && !d.harv && u.linger > NEAR.from && dist < .7 + (u.linger - NEAR.from) * NEAR.grow && (u.order.t === 'move' || u.order.t === 'amove' || u.order.t === 'idle') /* the longer it has been at it, the less it matters */ || (last && u.stuck > .7 && dist < 6) || last && !air && dist < (d.cls === 'ship' ? 13 : 6) && (u.linger = (u.linger || 0) + DT) > (d.cls === 'ship' ? 2.5 : 4) /* somebody else is on the spot, or it cannot turn that tightly */ || last && air && !d.role && dist < 14 && !u.queue.length && (u.order.t === 'move' || u.order.t === 'amove') && this.beside(u)) { u.pi++; u.linger = 0; if (u.pi >= u.path.length) { u.path = null; } return this.moveUnit2(u, 0, 0, 0); }
      // wedged between parked neighbours a hull wobbles to and fro, and a soldier runs in circles beside it, and neither notices that it is stuck: whoever moves and gets no nearer to the next point of his way for six seconds is
      if ((d.cls === 'veh' || d.cls === 'inf') && !air) { if (u.nearW !== w || dist < u.nearD - .4) { u.nearW = w; u.nearD = dist; u.nearT = 0; } else if (u.spd > 1 && (u.nearT += DT) > 6) { u.nearD = dist; u.nearT = 0; u.stuck = 9; } }
      gx /= dist; gz /= dist; want = Math.min(d.speed * (u.rank > 1 ? 1.12 : 1), u.order.cap || 99); if (u.order.f && u.order.cap > want) want = Math.min(u.order.cap, want * 1.12); /* catching up with its place in the formation */ if (last) want = Math.min(want, d.stop ? Math.max(1.3, Math.sqrt(1.3 * d.stop * dist)) /* brakes in time */ : Math.max(1.5, dist * (air ? 1.1 : 2)));
      if (!air) { const k = cellOf(u.z) * N + cellOf(u.x); if (d.loc === 'sea') { if (u.dive) want *= .8; } else if (d.loc === 'foot') { if (this.block[k] === 2) want *= .7; else if (this.block[k] === WIRE) want *= .22; } else if (this.block[k] === DITCH) want *= .42; else if (this.block[k] === WIRE || this.block[k] === BAGS) { want *= .6; this.flatten(k, u); } else if (this.map.roadCell[k]) want *= d.loc === 'wheel' ? 1.25 : 1.08; if (this.air) want *= this.going(d, k); }
      if (d.cls === 'inf') want = this.gait(u, want); if (u.hp < u.mhp * .3 && d.cls === 'veh') want *= .75; u.moving = true; u.goal = dist;
    }
    this.moveUnit2(u, gx, gz, want);
  }
  // What a captain does about another ship nearby: [which way to turn aside, x and z, and how fast he may still go]. A submarine passes underneath
  sheer(u, o, gx, gz, want) {
    if (!!u.dive !== !!o.dive) return [0, 0, 99]; const [l, x, z] = between(u, o); if (l >= BERTH + 6) return [0, 0, 99]; const give = hullOf(o.type)[1] / (hullOf(o.type)[1] + hullOf(u.type)[1]); /* the smaller one gives way */ let k = l < BERTH ? Math.min(1, .15 + (BERTH - l) / 4) * give * 1.6 : 0, sx = x * k, sz = z * k, keep = 99; if (u.moving && !o.moving) { sx *= .7; sz *= .7; }
    if (want > 0) { const s = x * gz - z * gx > 0 ? 1 : -1, n = (1 - Math.max(0, l - BERTH) / 6) * .7 * give * (u.moving && !o.moving ? 1.4 : 1), head = -(x * sin(u.hd) + z * cos(u.hd)); if (head > -.2) { sx += gz * s * n; sz -= gx * s * n; }
      // it is ahead: the one behind slows down, and where two courses cross the one that was launched later. Never to a stop, or two could lock each other
      const c = sin(u.hd) * sin(o.hd) + cos(u.hd) * cos(o.hd); if (o.moving && head > .8 && (c > .6 || u.id > o.id)) keep = Math.max(u.d.speed * .2, c > .6 ? o.spd + (l - BERTH - 2) : u.d.speed * .45); }
    return [sx, sz, keep];
  }
  // A loaded truck stands with its nose to the crates: it backs out, swings its nose round to where it is going, and only then drives off
  backOut(u, gx, gz, want, sx, sz) {
    const B = ringOf(u.order.bay), n = u.order.t === 'harvest' && u.order.home ? this.nodes[u.order.node] : null, x = n ? u.x - n.x : 0, z = n ? u.z - n.z : 0, l = hyp(x, z); u.rev -= DT; if (!n || u.rev <= 0 || l > B + 2.6 || x * sin(u.hd) + z * cos(u.hd) > -l * .25) { u.rev = 0; return false; }
    if (want > 0 && l > B + .3) u.hd = turnTo(u.hd, atan2(gx, gz), helm(u.d, u.spd) * DT); u.spd = Math.max(-u.d.speed * .6, u.spd - u.d.speed * 1.4 * DT); const nx = u.x + (sin(u.hd) * u.spd + sx * u.d.speed * .4) * DT, nz = u.z + (cos(u.hd) * u.spd + sz * u.d.speed * .4) * DT; if (!this.passAt(nx, nz, u)) { u.rev = 0; u.spd = 0; return false; }
    u.x = nx; u.z = nz; u.moving = true; u.stuck = 0; this.hashMove(u); u.y = this.h(nx, nz); return true;
  }
  moveUnit2(u, gx, gz, want) {
    const d = u.d, air = !!d.alt, was = u.bk; u.bk = want > 0 && this.backs(u, gx, gz) ? 1 : 0; const bk = u.bk ? -1 : 1; if (u.bk) want = Math.min(want, d.speed * (d.hull ? 1 : BACK.speed) /* the S-tank has a second driver who looks the other way */); if (was && !u.bk && want > 0) u.yaw = 0;
    // local separation; idle friends step aside for movers
    // a parked vehicle is longer than it is wide: it leaves room for the length of its neighbours and rolls clear of them, slowly
    let sx = 0, sz = 0, keep = 99; const park = d.cls === 'veh' && !air && !u.moving && !d.harv && !u.hold && (u.order.t === 'idle' || u.order.t === 'guard' || u.order.t === 'amove' || u.order.t === 'attack' || u.order.t === 'fire'), us = park ? sin(u.hd) : 0, uc = park ? cos(u.hd) : 0; const hovers = (o) => o.d.alt && !o.d.role && !o.path && o.alt > 3 && (o.order.t !== 'rearm' || this.circles(o)), hov = air && hovers(u), down = air && !d.role && u.order.t === 'rearm' && !this.circles(u) /* on its way to its place at a heliport nobody pushes it off */, rot = air && !d.role && u.alt > 3 && !down; /* rotors reach much further than hulls */ const pile = d.harv && u.loading && !u.moving && u.order.node != null ? this.nodes[u.order.node] : null; const conv = d.cls === 'veh' && !air && want > 0 && !this.camp /* those who arrive at the start keep far apart already, and they have to be there in time */, fs = conv ? sin(u.hd) * bk : 0, fc = conv ? cos(u.hd) * bk : 0, long = conv ? longOf(u.type, armyOf(this.players[u.p])) : 0, queue = u.order.t === 'enter' || u.order.t === 'harvest'; /* on the march one leaves room; before a ramp or a depot one closes up, or a landing craft sails without the last of them */ const car = d.cls === 'veh' && !air, hu = car ? hullOf(u.type, armyOf(this.players[u.p])) : null; const rr = d.r + (d.cls === 'ship' ? hullOf(u.type)[1] + FARTHEST + 6 - d.r : hov || rot ? 11 : conv ? 12 : car ? 8 : pile ? 3.6 : d.cls === 'inf' && !air ? 5 : 2.6);
    const roam = conv && !u.fails && !(u.stuck > .3) && u.order.t !== 'enter' && sq(u.gx - u.x) + sq(u.gz - u.z) > ASIDE.end * ASIDE.end; if (!roam) u.meet = 0; else if ((this.tick + u.id) % 5 === 0) u.meet = this.oncoming(u, gx, gz); let lx = roam && u.meet ? gz * u.meet : 0, lz = roam && u.meet ? -gx * u.meet : 0; /* on the open road a driver steers clear of his neighbours long before the hulls meet, see elbow.js. He steers, he does not slide */
    const apart = d.cls === 'inf' && !air && !u.hold && !u.cv && !u.hole && !(u.drop > 0) && !(u.stuck > .3) && !u.fails && !u.order.tight && LOOSE.has(u.order.t) ? u.tgt && !u.moving ? WIDER : APART : 0;
    this.near(u.x, u.z, rr, (o, q) => { if (o === u || down || !!o.d.alt !== air || o.d.role || (o.d.cls === 'ship') !== (d.cls === 'ship')) return; if (d.cls === 'ship') { const b = this.sheer(u, o, gx, gz, want); sx += b[0]; sz += b[1]; keep = Math.min(keep, b[2]); return; } if (d.cls === 'inf' && o.d.cls === 'veh' && !(o.d.crush && this.enemy(u.p, o.p))) { const b = this.outOf(o, u.x, u.z, .55); if (b) { sx += b[0]; sz += b[1]; if (u.moving) { const s = b[0] * gz - b[1] * gx > 0 ? 1 : -1, k = Math.min(1, hyp(b[0], b[1])); sx += gz * s * k * .8; sz -= gx * s * k * .8; } } return; } /* round a hull, not through its corners */ let m = d.r + o.d.r + (pile && o.d.harv && !o.moving ? 1.3 : .15); const l = Math.sqrt(q) || .01;
      if (roam && o.d.cls === 'veh' && !o.inside) { const k = this.aside(u, o, fs, fc, hu); lx += fc * k; lz -= fs * k; }
      // on the road: a driver keeps clear of the tail in front. Only the one behind slows down, and never to a stop, so a column cannot lock itself
      if (conv && o.moving && o.d.cls === 'veh' && !this.enemy(u.p, o.p)) { const x = o.x - u.x, z = o.z - u.z, al = x * fs + z * fc; const c = Math.abs(fs * sin(o.hd) + fc * cos(o.hd)); if (al > 0 && Math.abs(x * fc - z * fs) < (d.r + o.d.r) * (queue ? .75 : .5) /* wider, and everybody in a crowd waits for his neighbour: a pass took half as long again */ && (c < .5 ? u.id > o.id : (fs * sin(o.hd) + fc * cos(o.hd)) * (o.bk ? -1 : 1) > 0)) {
        const gap = queue ? al - 1.5 * d.r - o.d.r * (.9 + .6 * c) : al - long - longOf(o.type, armyOf(this.players[o.p])) * c - o.d.r * .9 * (1 - c); if (queue) { if (gap < 2) keep = Math.min(keep, Math.max(d.speed * .25, Math.abs(o.spd) * .9 + gap * 1.6)); } else if (gap < NOSE + 2) keep = Math.min(keep, Math.max(d.speed * (gap < 0 ? .12 : .25), Math.abs(o.spd) + (gap - NOSE) * 1.1)); } } if (car && o.d.cls === 'veh' && !(pile && o.d.harv) /* trucks at a pile have their places */) { /* hull against hull, not circle against circle: side by side they stand close, one behind the other they need their length */ const ho = hullOf(o.type, armyOf(this.players[o.p])); if (l > hu[1] + ho[1] + 1.2 + BUMPER) return; const [r, x, z] = between(u, o, hu, ho), g = d.harv && o.d.harv ? u.moving && !u.loading && o.loading && !o.moving ? boxes(u, o, hu, ho)[0] /* not through those that load */ : r : r + (boxes(u, o, hu, ho)[0] - r) * ((u.moving || o.moving) && !this.enemy(u.p, o.p) ? .5 : 1); /* corners count in full between enemies and where all are parked. Friends on the move may graze one another, or a bridge would take twice as long, and trucks at the crates have their places */ if (g >= BUMPER) return; /* how near, by their corners; which way out, by round ends, or they would brake one another instead of slipping past */ const k = Math.min(1, (BUMPER - g) / 1.2) * (o.moving && !u.moving ? 1.5 : !o.moving && u.moving ? .85 : 1) * (u.moving && u.fails > 1 ? .25 : 1) /* stuck twice already: it squeezes through, or parked neighbours could keep it from its place for ever */; sx += x * k; sz += z * k; if (u.moving) { const s = x * gz - z * gx > 0 ? 1 : -1; sx += gz * s * k * .8; sz -= gx * s * k * .8; } return; }
      if (hov && (hovers(o) || o.order.t === 'rearm' && !o.path)) m = 12.5; /* whoever hangs over a place at a heliport makes way for the one that comes down on it */ else if (rot && o.alt > 3 && !o.d.role) m = 13; // in flight too: a rotor is as wide as the hull is long, and two hulls in one place look like a crash
      // soldiers of one side do not bunch up where one burst would get them all. In cover, in a trench, at a door or once somebody is stuck they may stand shoulder to shoulder
      if (apart && l < apart && o.d.cls === 'inf' && !o.cv && !o.hole && !(o.drop > 0) && !this.enemy(u.p, o.p)) { const k = (apart - l) / apart * (o.moving && !u.moving ? .3 : .55), ax = (u.x - o.x) / l, az = (u.z - o.z) / l; sx += ax * k; sz += az * k; return; } if (l >= m) return;
      if (d.crush && u.moving && o.d.cls === 'inf' && this.enemy(u.p, o.p) && u.spd > 2 && l < 2 && !this.dug(o)) { u.crushL = u.crushL || []; u.crushL.push(o); return; }
      if (d.cls === 'inf' && o.d.crush && this.enemy(u.p, o.p)) return;
      let k = (m - l) / m; if (d.cls !== 'inf' && o.d.cls === 'inf') k *= .12; else if (o.moving && !u.moving) k *= 1.5; else if (!o.moving && u.moving) k *= .6; const ax = (u.x - o.x) / l, az = (u.z - o.z) / l; sx += ax * k; sz += az * k; if (u.moving) { const s = ax * gz - az * gx > 0 ? 1 : -1; sx += gz * s * k * .8; sz -= gx * s * k * .8; } });
    // And its corners stay out of walls, not only its middle. By the hull as it is drawn: measured shorter, it was parked with its nose in a bunker. Parked it rolls clear; on the move it keeps
    // to the side only, or a wall ahead would brake it, and who is stuck squeezes through
    if (car && !u.moving && !d.harv && !u.hold && !u.pit && !(u.dep > 0) && !(u.order.t === 'berm' && u.order.n > 0) || conv && !u.fails) { const hs = sin(u.hd), hc = cos(u.hd), W = hu[0] - .2, L = hu[1] - .3; for (const [f, s] of HULL) { const a = f * L, b = s * W, X = u.x + hs * a + hc * b, Z = u.z + hc * a - hs * b; if (this.passAt(X, Z, u) || !this.owner[cellOf(Z) * N + cellOf(X)] && (conv || !park)) continue; /* on the move only buildings count: pushed off the edges of a bridge a column would jam */ if (conv) { if (s) { sx -= hc * s * .3; sz += hs * s * .3; } } else { sx -= (hs * f * 1.5 + hc * s * .7) * .15; sz -= (hc * f * 1.5 - hs * s * .7) * .15; } } }
    // supply dumps are driven round, not over. Who gets stuck at one may cut the corner
    if (car && want > 0 && !u.fails) for (const n of this.nodes) { const x = u.x - n.x, z = u.z - n.z, q = x * x + z * z; if (q > HEAP * HEAP || n.amt < n.max * .05) continue; const l = Math.sqrt(q) || .01, k = Math.min(1, (HEAP - l) / 1.6), s = x * gz - z * gx > 0 ? 1 : -1; sx += x / l * k + gz * s * k; sz += z / l * k - gx * s * k; }
    if (u.crushL) { for (const o of u.crushL) if (!o.dead) { this.ev('crush', { e: o }); this.kill(o, u); } u.crushL = null; }
    if (pile) { /* pushed, it moves round the pile, neither away from it nor into the crates, and rolls back to where one loads */ const R = ringOf(u.order.bay), px = u.x - pile.x, pz = u.z - pile.z, l = hyp(px, pz) || 1, c = (sx * px + sz * pz) / l, k = Math.max(-.12, Math.min(.12, (R - l) * .12)) - c; if (l < R + 2.3) { sx += px / l * k; sz += pz / l * k; } }
    if (u.berm && !(want > 0)) sx = sz = 0; /* nobody shoves it out of its pit, they drive round */ if (d.cls === 'ship' && (sx || sz) && want > 0) { const x = gx + sx * 1.3, z = gz + sz * 1.3, l = hyp(x, z) || 1; if (u.stuck > .3 || !this.passAt(u.x + x / l * 12, u.z + z / l * 12, u) || !this.passAt(u.x + x / l * 6, u.z + z / l * 6, u)) sx = sz = 0; } /* land that way: it holds its course and leaves it to the other one */ const push = hyp(sx, sz); if (push > 1) { sx /= push; sz /= push; }
    if (lx || lz) { /* not into a wall, a wood or the ditch */ const l = hyp(lx, lz), m = Math.min(1, ASIDE.most / l); if (this.passAt(u.x + lx / l * (hu[0] + 2), u.z + lz / l * (hu[0] + 2), u) && this.passAt(u.x + lx / l * (hu[0] + 2) + fs * 5, u.z + lz / l * (hu[0] + 2) + fc * 5, u)) { lx *= m; lz *= m; } else lx = lz = 0; }
    if (u.rev > 0 && this.backOut(u, gx, gz, want, sx, sz)) return;
    if (car) { if (want > 0) this.calm(u, sx, sz); else u.ease = null; }
    want = Math.min(want, keep); let mx = gx * want, mz = gz * want;
    if (want > 0) {
      const [tx, tz] = car ? u.ease : [sx, sz], dx = gx + tx * 1.3 + lx, dz = gz + tz * 1.3 + lz, a = atan2(dx * bk, dz * bk); if (d.pull) this.swing(u, a); else u.hd = turnTo(u.hd, a, d.turn * DT); const off = Math.abs(angDiff(u.hd, a)); const f = d.cls === 'inf' || air ? 1 : off > 1.1 ? (d.loc === 'wheel' || d.loc === 'sea' ? .3 : .05) : Math.max(.25, 1 - off * .7); if (d.pull || d.cls === 'ship') { const s = sin(Math.min(off, 1.57)); if (s > .1) want = Math.min(want, d.pull ? pace(d, .8 * u.goal / (2 * s)) / f : d.turn * .8 * u.goal / (2 * s) / f); } // slow enough that its circle still leads to the goal, or it would drive round it for ever
      const acc = d.pull ? d.pull * DT : d.speed * (d.cls === 'inf' ? 8 : d.cls === 'ship' ? .55 : 1.6) * DT; { const to = want * f * bk - u.spd, brake = d.stop ? d.stop * DT : acc * 2; u.spd += Math.max(u.spd > 0 ? -brake : -acc, Math.min(u.spd < 0 ? brake : acc, to)); } const h = air ? atan2(gx, gz) : u.hd; mx = sin(h) * u.spd; mz = cos(h) * u.spd;
    } else { u.spd = d.stop ? u.spd < 0 ? Math.min(0, u.spd + d.stop * DT) : Math.max(0, u.spd - d.stop * DT) : u.spd * .8; u.yaw = 0; if (Math.abs(u.spd) < .1) u.spd = 0; mx = sin(u.hd) * u.spd; mz = cos(u.hd) * u.spd; }
    if (push > (park || hov ? .02 : .04)) { mx += sx * d.speed * .55; mz += sz * d.speed * .55; }
    if (u.dashT > this.time) { const k = 17 * Math.min(1, (u.dashT - this.time) * 2.2); mx += u.dashX * k; mz += u.dashZ * k; }
    let nx = u.x + mx * DT, nz = u.z + mz * DT; const px = u.x, pz = u.z;
    if (mx || mz) {
      if (this.passAt(nx, nz, u)) { u.x = nx; u.z = nz; } else if (this.passAt(nx, u.z, u)) { u.x = nx; } else if (this.passAt(u.x, nz, u)) { u.z = nz; } else if (!this.passAt(u.x, u.z, u)) { const c = this.freeNear(u.x, u.z, u.type); u.x += (c.x - u.x) * .1; u.z += (c.z - u.z) * .1; }
      if (park || hov || d.cls === 'ship' && !u.moving) { u.hx += u.x - px; u.hz += u.z - pz; } /* its post moves with it, or it would drive back into the crowd */
      this.hashMove(u);
    }
    if (want > 0) { const mv = hyp(u.x - px, u.z - pz); u.stuck = mv < want * DT * .22 && u.spd < want * .9 + 1 ? u.stuck + DT : Math.max(0, u.stuck - DT * 2); if (u.stuck > 2.2) { u.stuck = 0; u.fails = (u.fails || 0) + 1; if (u.path) { this.requestPath(u, u.gx, u.gz); const a = this.rnd() * 6.28; nx = u.x + cos(a); nz = u.z + sin(a); if (this.passAt(nx, nz, u)) { u.x = nx; u.z = nz; this.hashMove(u); } } if (u.fails > 3 && (u.order.t === 'move' || u.order.t === 'amove' && sq(u.order.x - u.x) + sq(u.order.z - u.z) < 400 /* close to the goal and no way through the others: here is good enough */)) { u.path = null; u.fails = 0; this.nextOrder(u); } } }
    const g = this.h(u.x, u.z);
    if (air) { const tgt = (u.order.t === 'rearm' && !u.wantPath && !this.circles(u) || u.landT > this.time) && !u.path ? d.land ?? 1.6 : u.hovT > this.time && !u.path ? ROPE : d.alt; u.alt += Math.max(-6 * DT, Math.min(7 * DT, tgt - u.alt)); u.y += (Math.max(g, 0) + u.alt - u.y) * .25; } else if (d.cls === 'ship') u.y = SEA; else { if (u.drop > 0) { u.drop = Math.max(0, u.drop - SLIDE * DT); if (!u.drop) u.roped = 0; if (!u.drop) this.ev('touch', { e: u }); } u.y = g + (u.drop || 0); }
  }
  // another helicopter is so near that both cannot have the same spot in the air
  beside(u) { let n = false; this.near(u.x, u.z, 14, (o) => { if (o !== u && o.d.alt && !o.d.role && o.alt > 3 && sq(o.x - u.gx) + sq(o.z - u.gz) < sq(u.x - u.gx) + sq(u.z - u.gz)) n = true; }); return n; }
  // Several vehicles sent to one point, a rally point for instance: once a friend is parked on it and this one has reached the crowd, it has arrived. Otherwise they would jostle for the place for ever.
  taken(u) { if (sq(u.gx - u.x) + sq(u.gz - u.z) > 400) return false; const parked = (o) => o !== u && o.d.cls === 'veh' && !o.d.harv && !o.moving && !o.pit && o.p === u.p && o.order.t === 'idle'; let full = false, there = false; this.near(u.gx, u.gz, 2.6, (o) => { if (parked(o)) full = true; }); if (full) this.near(u.x, u.z, u.d.r + 4, (o, q) => { if (parked(o) && q < sq(u.d.r + o.d.r + 1.3)) there = true; }); return there; }
  nextOrder(u) { const o = u.queue.shift(); this.setOrder(u, o || { t: 'idle' }); if (!o) { u.hx = u.x; u.hz = u.z; } }

  // drives straight to a point, whatever stands there: into a tank position over its ramp and, backwards, out again
  drive(u, x, z, back) { const dx = x - u.x, dz = z - u.z, d = hyp(dx, dz), a = atan2(back ? -dx : dx, back ? -dz : dz), m = Math.min(d, u.d.speed * .42 * DT); if (d > .5) u.hd = turnTo(u.hd, a, u.d.turn * DT); u.moving = true; if (d <= .5 || Math.abs(angDiff(u.hd, a)) < .4) { u.x += dx / (d || 1) * m; u.z += dz / (d || 1) * m; u.spd = m / DT; } u.y = this.h(u.x, u.z); this.hashMove(u); return d - m < .05; }
  ramp(b) { const [x, z] = FACE[b.face || 0]; return { x: b.x - x * 6.6, z: b.z - z * 6.6 }; }
  tickPit(u, o) {
    const b = this.ents.get(o.id); if (!b || !b.d.pit || b.crew && b.crew !== u.id || this.players[b.p]?.team !== this.players[u.p].team) return this.nextOrder(u); const r = this.ramp(b);
    if (!o.in) { if (hyp(u.x - r.x, u.z - r.z) < 2.4 && b.build >= 1) { o.in = 1; u.path = null; } else if (!u.path && !u.wantPath && hyp(u.x - r.x, u.z - r.z) >= 2.4) { if ((o.tries = (o.tries || 0) + 1) > 8) return this.nextOrder(u); this.requestPath(u, r.x, r.z); } return; }
    if (this.drive(u, b.x, b.z)) { u.pit = b.id; b.crew = u.id; const [x, z] = FACE[b.face || 0]; u.hd = atan2(x, z); u.spd = 0; u.moving = false; this.nextOrder(u); }
  }
  // true while the vehicle stays in its position; any order that leads elsewhere makes it back out first
  tickDug(u) {
    const o = u.order, b = this.ents.get(u.pit); if (!b) { u.pit = 0; return false; } u.moving = false; if (o.t === 'idle' || o.t === 'set') return true; if (o.t === 'guard') { this.setOrder(u, { t: 'idle' }); return true; }
    if (o.t === 'fire' && this.within(u, o)) return true; if (o.t === 'attack') { const t = this.ents.get(o.id), w = t && this.weaponVs(u, t), d = t && this.distTo(u, t); if (w && d <= this.range(u, w) && d >= w.min && this.visible(u.p, t)) return true; }
    const r = this.ramp(b); if (this.drive(u, r.x, r.z, true)) { b.crew = 0; u.pit = 0; u.path = null; } else if (u.d.w.length) this.tickWeapons(u, this.ents.get(u.tgt), !u.d.still); return null;
  }

  // ---------- unit brain ----------
  tickUnit(u) {
    if (u.d.heal && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.d.heal * DT); if (u.rank >= 2 && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp * .015 * DT);
    if (u.d.role) return this.tickPlane(u); if (u.d.dive && !u.dive && u.upT < this.time) u.dive = 1; if (u.d.mend && this.tick % 4 === 0 && !u.moving) this.mend(u);
    const armed = u.d.w.length > 0; u.think -= DT; const scan = u.think <= 0; if (scan) u.think = .35 + this.rnd() * .15;
    if (u.aboard) { const c = this.ents.get(u.inside); if (c) { u.x = c.x; u.z = c.z; u.y = c.y; } return; }
    if (u.inside) { if (this.ents.get(u.inside)?.raid) { u.burst = null; return; } if (armed) { let t = this.ents.get(u.tgt); const w = WEAPONS[u.d.w[0]]; if (scan || !t) u.tgt = scan ? this.acquire(u, this.range(u, w)) : 0; t = this.ents.get(u.tgt); this.tickWeapons(u, t, true); } return; }
    if (u.drop > 0) { this.moveUnit2(u, 0, 0, 0); return; }
    if (u.d.ride && u.cargo.length) this.tickRiders(u); if (u.d.top) this.tickTop(u);
    const o = u.order; if (scan && (o.qx !== undefined || o.g && !o.f)) this.trade(u, o); let t = u.tgt ? this.ents.get(u.tgt) : null; if (t && (away(t) || !this.enemy(u.p, t.p) || t.raid && !this.enemy(u.p, t.raid.p) || !this.visible(u.p, t))) { t = null; u.tgt = 0; u.burst = null; }
    const maxR = armed ? Math.max(...u.d.w.map((k) => this.range(u, WEAPONS[k]))) : 0;
    if (u.d.ammo && u.ammo <= 0 && o.t !== 'rearm') { this.setOrder(u, { t: 'rearm', back: o.t === 'amove' || o.t === 'fire' ? o : null }); }
    if (u.d.dep && this.tickDep(u, scan)) return;
    if (u.pit && this.tickDug(u) === null) return;
    if (u.d.flares && !u.d.role && u.flares < u.d.flares && o.t !== 'rearm' && (this.tick + u.id) % 20 === 0 && this.blds.some((b) => b.p === u.p && b.type === 'airfield' && b.build >= 1 && hyp(b.x - u.x, b.z - u.z) < 18)) { u.flareW = (u.flareW || 0) + 1; this.refill(u); }
    if (u.d.lays) this.tickLayer(u); if (u.d.cls === 'inf') this.tickPosture(u, scan);
    if (u.d.setup && this.tickTel(u) || u.d.aid && this.tickAid(u)) { this.moveUnit2(u, 0, 0, 0); return; }
    if (u.take > this.time && (u.path || u.wantPath) && (o.t === 'amove' || o.t === 'attack' || o.t === 'guard' || o.t === 'idle')) { this.tickWeapons(u, t, false); this.moveUnit(u); return; } // into cover first, then on with it
    switch (u.order.t) {
      case 'idle':
        if (armed) { if (scan && !u.burst) u.tgt = this.acquire(u, Math.max(maxR, Math.min(this.sightOf(u), maxR + 12))) || this.foe(u, maxR)?.id || 0; t = this.ents.get(u.tgt);
          if (t) { const d = this.distTo(u, t), post = hyp(u.x - u.hx, u.z - u.hz), R = this.against(u, t); if (d > R && post < (u.helpT > this.time ? AID : 18) && !u.d.still && !u.hold && !u.pit && !this.settled(u)) { if (scan && (!u.path || u.chase !== t.id)) { u.chase = t.id; this.requestPath(u, t.x, t.z); } } else if (d > R && post > 18) { if (scan && u.chase !== -1) { u.chase = -1; this.requestPath(u, u.hx, u.hz); } } else { u.path = null; u.chase = 0; } }
          else if (scan && u.chase > 0 && !u.pit) { u.chase = -1; this.requestPath(u, u.hx, u.hz); } // whoever it was after is gone: back to its post
          else if (scan && !u.path && !u.pit && hyp(u.x - u.hx, u.z - u.hz) > (u.hold ? 1.2 : 7)) this.requestPath(u, u.hx, u.hz);
          this.tickWeapons(u, t, true); }
        if (scan) this.elbow(u);
        break;
      case 'move':
        if (scan && u.d.cls === 'veh' && !u.d.alt && u.path && !o.f && !u.queue.length && this.taken(u)) { u.path = null; u.spd *= .5; this.nextOrder(u); break; }
        if (!(o.f && this.march(u, o)) && !u.path && !u.wantPath) { if (o.go && hyp(u.x - u.gx, u.z - u.gz) < 7 || u.nopath > 2 || (o.tries || 0) > 5) { if (this.faces(u, o)) break; u.nopath = 0; this.nextOrder(u); break; } o.go = true; o.tries = (o.tries || 0) + 1; this.requestPath(u, o.x, o.z); }
        if (armed) { if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), !u.d.still && u.d.cls !== 'inf'); }
        break;
      case 'man': // to a place in a trench, and there he stays
        if (!u.path && !u.wantPath) { if (hyp(u.x - o.x, u.z - o.z) < 1.1) { const s = this.players[u.p].start; u.hd = atan2(u.x - s.x, u.z - s.z); this.nextOrder(u); u.hx = o.x; u.hz = o.z; break; } if ((o.tries = (o.tries || 0) + 1) > 8 || u.nopath > 2) { u.nopath = 0; u.hold = 0; this.nextOrder(u); break; } this.requestPath(u, o.x, o.z); }
        if (armed) { if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), false); }
        break;
      case 'dig': this.tickSpade(u, o); break;
      case 'berm': if (armed) { if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), true); } this.tickBerm(u, o); break;
      case 'refill': if (armed) { if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), false); } this.tickRefill(u, o); break;
      case 'pit': if (armed) { if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), !u.d.still); } this.tickPit(u, o); if (o.in || u.pit) return; break;
      case 'amove': {
        if (scan && !u.burst && !u.d.dep) u.tgt = this.acquire(u, Math.max(maxR, Math.min(this.sightOf(u), maxR + 8))) || this.foe(u, maxR)?.id || 0; t = u.d.dep ? null : this.ents.get(u.tgt); /* artillery only drives here: see tickDep */
        if (t) { const near = this.boarding(u, t), inR = this.tickWeapons(u, t, near > 0); if (inR && !(near && this.distTo(u, t) > near)) { u.path = null; u.chase = 0; } else if (scan) { if (!u.path || u.chase !== t.id) { u.chase = t.id; this.requestPath(u, t.x, t.z); } } }
        else { this.tickWeapons(u, null); if (u.chase) { u.chase = 0; u.path = null; } if (!(o.f && this.march(u, o)) && !u.path && !u.wantPath) { if (o.go && hyp(u.x - o.x, u.z - o.z) < 8 || u.nopath > 2 || (o.tries || 0) > 14) { if (this.faces(u, o)) break; u.nopath = 0; this.nextOrder(u); break; } o.go = true; o.tries = (o.tries || 0) + 1; this.requestPath(u, o.x, o.z); } }
        break; }
      case 'attack': {
        t = this.ents.get(o.id); if (!t || away(t) || (!this.enemy(u.p, t.p)) || t.raid && !this.enemy(u.p, t.raid.p)) { this.nextOrder(u); break; }
        if (u.berm && this.fromPit(u, t, o)) break;
        if (u.d.demo && t.kind === 'b' && !this.weaponsOf(t).length) { if (this.distTo(u, t) < REACH) { this.tryEnter(u, t); break; } if (!u.path && !u.wantPath) this.approach(u, t); break; }
        u.tgt = t.id; const w = this.weaponVs(u, t); if (!w) { this.nextOrder(u); break; } const d = this.distTo(u, t), far = d > maxR || !this.visible(u.p, t), inR = !far && this.tickWeapons(u, t, u.d.cls !== 'inf');
        if (far) { if (scan) u.opp = this.acquire(u, maxR); const q = this.ents.get(u.opp); this.tickWeapons(u, q && this.visible(u.p, q) ? q : null, !u.d.still && !!u.d.turret); } // on the way there a turret deals with whoever stands beside the road
        const near = this.boarding(u, t); if (inR && d < (near || maxR * .94)) u.path = null; else if (d < w.min) { if (!u.path) { const a = atan2(u.x - t.x, u.z - t.z); const c = this.freeNear(t.x + sin(a) * w.min * 1.4, t.z + cos(a) * w.min * 1.4, u.type); this.requestPath(u, c.x, c.z); } } else if ((!inR || near) && (!u.path || (scan && this.rnd() < .25)) && !u.wantPath) this.approach(u, t);
        break; }
      case 'fire': this.tickAimed(u, o); break;
      case 'guard': { if (u.d.dep) break; const g = o.id && this.ents.get(o.id); const x = g ? g.x : o.x, z = g ? g.z : o.z; if (scan) { u.tgt = this.acquire(u, maxR + 6) || this.foe(u, maxR)?.id || 0; if (!u.tgt && hyp(u.x - x, u.z - z) > 9) this.requestPath(u, x + (this.rnd() - .5) * 8, z + (this.rnd() - .5) * 8); } t = this.ents.get(u.tgt); if (t) { const r = this.tickWeapons(u, t, true); if (r) u.path = null; else if (scan && !u.path) this.requestPath(u, t.x, t.z); } else this.tickWeapons(u, null); break; }
      case 'unload': if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), true); this.tickUnload(u, o); break;
      case 'enter': { t = this.ents.get(o.id); if (t && t.kind === 'u') { // into a transport: walk up to it, and a helicopter comes down for whoever is close
        if (t.p !== u.p || !this.fits(u, t)) { this.nextOrder(u); break; } if (t.d.bay) { this.toPier(u, t, o, scan); if (u.inside) return; break; } const d = this.distTo(u, t); if (d < 16 && t.d.alt && !t.path) t.landT = this.time + .7;
        if (d < 13 && t.d.carry && !t.d.alt && !t.d.bay && !this.seat(t)) t.ramp = this.time + RIDE.open;
        if (d < t.d.r + 2.4 && !(t.alt > 2)) { this.board(u, t); return; } if (d < t.d.r + 1.6) { u.path = null; break; } if (!u.wantPath && (!u.path || scan && hyp(u.gx - t.x, u.gz - t.z) > 5)) { if (!u.path && (o.tries = (o.tries || 0) + 1) > 25) { this.nextOrder(u); break; } this.requestPath(u, t.x, t.z); } break; }
        if (!t || t.kind !== 'b') { this.nextOrder(u); break; } if (this.distTo(u, t) < REACH) { if (!this.tryEnter(u, t) && !u.dead) this.nextOrder(u); return; } if (!u.path && !u.wantPath) { o.tries = (o.tries || 0) + 1; if (o.tries > 8) { this.nextOrder(u); break; } this.approach(u, t); } break; }
      case 'pier': this.tickPier(u, o); if (armed) { if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), true); } break;
      case 'harvest': this.tickHarvest(u, o); break;
      case 'rearm': this.tickPad(u, o, scan); break;
    }
    if (u.dead || u.inside) return; if (u.pit) { u.path = null; u.spd = 0; } if (u.d.hull) u.tur = u.hd; else if (u.d.turret && !u.tgt && !(u.order.t === 'fire' && u.order.on)) u.tur = turnTo(u.tur, u.hd, u.d.turret * .5 * DT); if (!u.pit) { this.moveUnit(u); this.front(u); }
  }
  // A fast boat opens fire with its missiles and keeps coming until its gun reaches as well: how near that is. Only at ships no larger than itself, the others would sink it on the way. 0: it stops as soon as anything reaches
  boarding(u, t) { return u.d.rush && t.d.cls === 'ship' && t.d.r <= 3.2 ? this.range(u, WEAPONS[u.d.rush]) * .85 : 0; }
  approach(u, t) { if (t.kind === 'u' || u.d.alt) return this.requestPath(u, t.x, t.z); const w = t.d.w * 2 + 1.6, h = t.d.h * 2 + 1.6; let dx = Math.max(-w, Math.min(w, u.x - t.x)), dz = Math.max(-h, Math.min(h, u.z - t.z)); if (Math.abs(dx) < w && Math.abs(dz) < h) dz = h; let c = this.freeNear(t.x + dx, t.z + dz, u.type, 6, false);
    if (this.distTo(c, t) >= REACH) c = this.wallSpot(u, t) || c; this.requestPath(u, c.x, c.z); }
  // Something stands at the nearest place on the wall: the nearest free square along all four walls, and after a try that led nowhere one further on
  wallSpot(u, b) {
    const foot = u.d.loc === 'foot', l = []; for (let q = -1; q <= b.d.h; q++) for (let p = -1; p <= b.d.w; p++) { if (p >= 0 && q >= 0 && p < b.d.w && q < b.d.h) continue; const x = b.cx + p, z = b.cz + q; if (x > 0 && z > 0 && x < N - 1 && z < N - 1 && this.passable(z * N + x, foot)) l.push({ x: cellPos(x), z: cellPos(z) }); }
    l.sort((g, h) => sq(g.x - u.x) + sq(g.z - u.z) - sq(h.x - u.x) - sq(h.z - u.z) || g.z - h.z || g.x - h.x); return l[Math.min(l.length - 1, Math.max(0, (u.order.tries || 1) - 1) * 3)]; }
  tickHarvest(u, o) {
    const p = this.players[u.p];
    if (u.walled && !u.wantPath && !o.home && o.node != null) { (p.shut ??= {})[o.node] = this.time + 60; u.walled = false; u.path = null; o.node = o.at = null; } // no way leads there: nobody tries again for a minute
    if (u.load < u.d.harv && !o.home) {
      let n = o.node != null ? this.nodes[o.node] : null; if (!n || n.amt <= 1) { n = this.bestNode(u); o.node = n ? n.id : null; if (!n) { if (u.load > 0) o.home = true; return; } }
      const d = hyp(n.x - u.x, n.z - u.z); if (d < 26 && o.at !== n.id) { o.at = n.id; o.bay = this.bay(u, n); if (o.bay >= 0) { u.path = null; const c = bayAt(n, o.bay); if (!this.roundHeap(u, n, c)) this.requestPath(u, c.x, c.z); } } const at = o.at === n.id && o.bay >= 0 ? bayAt(n, o.bay) : null; const reach = at ? ringOf(o.bay) : BAY; if (d > reach + 2.3 && d < reach + 8 && u.spd < .6) o.late = (o.late || 0) + DT; /* its place is taken and it stands behind the others: after four seconds it loads from there */ if (d < reach + (o.late > 4 ? 8 : 2.3)) { /* loads while it pulls in, so finding its place costs nothing */ if (!at || o.late > 4 || !u.path && !u.wantPath || sq(at.x - u.x) + sq(at.z - u.z) < 1) { u.path = null; u.hd = turnTo(u.hd, atan2(n.x - u.x, n.z - u.z), u.d.turn * .5 * DT); /* nose to the pile, side by side */ } const a = Math.min(Math.min(LOAD.truck, LOAD.dump / Math.max(1, n.busy || 0)) * (this.points.length ? LOAD.held : 1) * (u.d.haul || 1) * DT, n.amt, u.d.harv - u.load); u.load += a; n.amt -= a; u.loading = true; if (u.load >= u.d.harv - .01) { o.home = true; o.dock = null; u.loading = false; u.rev = 3.5; } } else { u.loading = false; if (!u.path && !u.wantPath) { const a = u.id * 2.4; this.requestPath(u, at ? at.x : n.x + cos(a) * BAY, at ? at.z : n.z + sin(a) * BAY); } }
    } else {
      o.home = true; o.at = null; let dp = this.ents.get(o.dep); if (!dp || dp.p !== u.p) { let bd = 1e9; dp = null; for (const b of this.blds) if (b.p === u.p && b.type === 'depot' && b.build >= 1) { const d = hyp(b.x - u.x, b.z - u.z); if (d < bd) { bd = d; dp = b; } } o.dep = dp?.id; if (!dp) return; u.path = null; }
      const d = this.distTo(u, dp); if (o.dock == null && d < 30) { o.dock = this.dock(u, dp); if (o.dock >= 0) { const c = dockAt(dp, o.dock); u.path = null; this.requestPath(u, c.x, c.z); } }
      const c = o.dock >= 0 ? dockAt(dp, o.dock) : null, l = c ? hyp(c.x - u.x, c.z - u.z) : 99, there = l < .8 || !u.path && !u.wantPath && d < 10; if (there) { u.path = null; if (c && l < 2.5) u.hd = turnTo(u.hd, c.hd + (cos(u.hd - c.hd) < 0 ? Math.PI : 0), u.d.turn * .5 * DT); /* along the wall, whichever way it came */ }
      if (there || l < 5 /* unloads while it pulls in */ || d < 10 && u.stuck > .5 /* others stand in front: it unloads from where it is and makes way */) { const a = Math.min(130 * DT, u.load); u.load -= a; this.earn(p, a); if (u.load <= .01) { u.load = 0; o.home = false; o.dep = 0; } } else if (!u.path && !u.wantPath) { const q = c || this.freeNear(dp.x + ((u.id % 3) - 1) * 4, dp.z + dp.d.h * 2 + 2, u.type, 6, false); this.requestPath(u, q.x, q.z); }
    }
  }
  // a truck that stands here in direction a (seen from the pile) has neither nose nor tail in a wall
  stands(x, z, a, u) { const c = cos(a), s = sin(a); for (const f of [-3.4, 0, 3.7]) for (const e of [-1.5, 1.5]) if (!this.passAt(x + c * f - s * e, z + s * f + c * e, u)) return false; return true; }
  // eight places along the walls of a depot: the nearest that is free, rather in front, where the crane stands. -1: all taken
  dock(u, dp) {
    let b = -1, bs = 1e9, no = 0; for (const o of this.units) { if (o === u || o.d.cls !== 'veh' || o.d.alt || o.inside || Math.abs(o.x - dp.x) + Math.abs(o.z - dp.z) > 60) continue; if (o.order.t === 'harvest' && o.order.home && o.order.dep === dp.id) { if (o.order.dock >= 0) no |= 1 << o.order.dock; } else if (!o.moving) for (let k = 0; k < 8; k++) { const c = dockAt(dp, k); if (sq(o.x - c.x) + sq(o.z - c.z) < 20) no |= 1 << k; } }
    for (let k = 0; k < 8; k++) { if (no >> k & 1) continue; const c = dockAt(dp, k); if (!this.passAt(c.x, c.z, u)) continue; const s = hyp(c.x - u.x, c.z - u.z) - (k < 2 ? 5 : 0); if (s < bs) { bs = s; b = k; } } return b;
  }
  // To a place on the far side of a dump one drives round it, behind the trucks that stand there already. False: it is on this side, or there is no room
  roundHeap(u, n, end) {
    const from = atan2(u.z - n.z, u.x - n.x), d = angDiff(from, end.a), R = BAY + 6; if (Math.abs(d) < .9) return false;
    for (const w of [d, d > 0 ? d - Math.PI * 2 : d + Math.PI * 2]) { const k = Math.ceil(Math.abs(w) / .7), l = []; for (let i = 1; i <= k; i++) l.push({ x: n.x + cos(from + w * i / k) * R, z: n.z + sin(from + w * i / k) * R }); l.push(end); let p = u; if (Math.abs(w) < 4.4 && l.every((q) => { const ok = this.clear(p, q, false); p = q; return ok; })) { u.path = l; u.pi = 0; u.wantPath = false; u.gx = end.x; u.gz = end.z; return true; } }
    return false;
  }
  // eight places around a supply dump, each truck takes the nearest free one; -1 when all are taken
  bay(u, n) { let b = -1, bs = 1e9, no = 0; for (const o of this.units) if (o !== u && o.d.harv && o.order.t === 'harvest' && o.order.at === n.id && o.order.bay >= 0) no |= 1 << o.order.bay; for (let k = 0; k < 16; k++) { if (no >> k & 1) continue; const { x, z, a } = bayAt(n, k), c = this.freeNear(x, z, u.type, 3, false); if (sq(c.x - x) + sq(c.z - z) > 4) continue; const s = sq(x - u.x) + sq(z - u.z) + (this.stands(x, z, a, u) ? 0 : 5000) + (k < 8 ? 0 : 1000); if (s < bs) { bs = s; b = k; } } return b; }
  bestNode(u) { let b = null, bs = 1e9; const pl = this.players[u.p], isle = this.wide && this.lands[cellOf(u.z) * N + cellOf(u.x)]; let dep = this.blds.filter((q) => q.p === u.p && q.type === 'depot'); for (const n of this.nodes) { if (n.amt < 150 || pl.shut?.[n.id] > this.time || isle && this.lands[cellOf(n.z) * N + cellOf(n.x)] !== isle || !pl.seen[cellOf(n.z) * N + cellOf(n.x)]) continue; const d = dep.length ? Math.min(...dep.map((q) => hyp(q.x - n.x, q.z - n.z))) : hyp(u.x - n.x, u.z - n.z); const busy = this.units.filter((q) => q !== u && q.p === u.p && q.d.harv && q.order.node === n.id).length; const s = d + busy * 7 + Math.max(0, busy - LOAD.crowd) * 14 + hyp(u.x - n.x, u.z - n.z) * .2; if (s < bs) { bs = s; b = n; } } return b; }

  tickBuilding(b) {
    if (b.delay > 0) { b.delay -= DT; return; } if (b.build < 1) { b.build = Math.min(1, b.build + DT / RISE); if (b.build >= 1) { this.dirtyPlayers = true; this.ev('done', { e: b }); if (b.type === 'depot' && b.p >= 0) for (let i = DOCTRINE[this.players[b.p].faction].trucks || 1; i--;) { const c = this.freeNear(...at(this.door(b, 2)), 'truck'); const u = this.addUnit('truck', b.p, c.x, c.z); this.setOrder(u, { t: 'harvest' }); } } return; }
    if (b.raid) this.tickStorm(b); if (b.p < 0) return; const p = this.players[b.p];
    { const v = ((b.d.income || 0) + (b.type === 'depot' ? this.quota(p, b) : 0)) * DT; if (v) this.earn(p, v); }
    if (b.repair) { if (b.hp >= b.mhp) b.repair = false; else { const h = b.mhp * .02 * DT, c = h / b.mhp * b.d.cost * .35 * DOCTRINE[p.faction].mend; if (p.credits >= c) { p.credits -= c; b.hp = Math.min(b.mhp, b.hp + h); } } }
    if (b.type === 'repair' && this.powered(p) && this.tick % 4 === 0) { let n = 0; this.near(b.x, b.z, 16, (u) => { if (n < 4 && u.p === b.p && u.d.cls === 'veh' && u.hp < u.mhp && !u.moving) { const h = u.mhp * .05 * DT * 4, c = h / u.mhp * u.d.cost * .25 * DOCTRINE[p.faction].mend; if (p.credits >= c) { p.credits -= c; u.hp = Math.min(u.mhp, u.hp + h); u.fix = this.time; n++; } } }); }
    if (b.type === 'yard' && this.powered(p) && this.tick % 4 === 0) this.near(b.x, b.z, 26, (u) => { if (u.p === b.p && u.d.cls === 'ship' && u.hp < u.mhp && !u.moving) { const h = u.mhp * .03 * DT * 4, c = h / u.mhp * u.d.cost * .25 * DOCTRINE[p.faction].mend; if (p.credits >= c) { p.credits -= c; u.hp = Math.min(u.mhp, u.hp + h); u.fix = this.time; } } });
    if (b.type === 'hospital' && this.powered(p) && this.tick % 4 === 0) this.near(b.x, b.z, 18, (u) => { if (u.p === b.p && u.d.cls === 'inf' && u.hp < u.mhp) { const h = u.mhp * .06 * DT * 4, c = h / u.mhp * u.d.cost * .15 * DOCTRINE[p.faction].mend; if (p.credits >= c) { p.credits -= c; u.hp = Math.min(u.mhp, u.hp + h); u.fix = this.time; } } });
    if (b.d.charges && this.tick % 3 === 0 && !(b.wait > this.time)) { this.tickMines(b); if (b.dead) return; }
    if (b.d.wp.length) { b.think -= DT; const on = b.d.pow === 0 || b.given /* it has a generator of its own */ || this.powered(p), R = Math.max(...b.d.wp.map((k) => WEAPONS[k].range)); let t = this.ents.get(b.tgt); if (b.think <= 0) { b.think = .35; b.tgt = on ? this.acquire(b, R) : 0; t = this.ents.get(b.tgt); } if (t && this.distTo(b, t) > R + 2) t = null; this.tickWeapons(b, on ? t : null, true); }
  }

  // ---------- vision ----------
  teamBits(pid) { let m = 0; for (const q of this.players) if (q.team === this.players[pid].team) m |= 1 << q.id; return m; }
  // an aircraft made to hide is seen only from close by; radar stations and anti-air batteries see it from twice as far
  spotSly() {
    for (const u of this.units) { if (!u.d.sly || !(u.alt > 3)) continue; let m = 0; const R = u.d.sly, was = u.spotted || 0, more = (b) => was & b ? 6 : 0; /* once found it is not lost again at the very same distance */ this.near(u.x, u.z, R + 7, (q, d) => { if (!this.enemy(q.p, u.p)) return; const b = this.teamBits(q.p); if (d < sq(R + more(b))) m |= b; });
      for (const q of this.blds) if (q.build >= 1 && this.enemy(q.p, u.p)) { const b = this.teamBits(q.p), eye = q.type === 'radar' || q.d.wp.includes('sam'); if (hyp(q.x - u.x, q.z - u.z) < R * (eye && this.powered(this.players[q.p]) ? 2 : 1) + more(b)) m |= b; } u.spotted = m; }
  }
  // a recovery tank mends what stands around it, the worst hit first
  mend(u) {
    const p = this.players[u.p], l = []; this.near(u.x, u.z, u.d.mend, (q) => { if (q !== u && q.p === u.p && q.d.cls === 'veh' && !q.d.alt && q.hp < q.mhp && !q.inside && q.spd < 1) l.push(q); }); l.sort((a, b) => a.hp / a.mhp - b.hp / b.mhp || a.id - b.id); u.busy = 0;
    for (const q of l.slice(0, 3)) { const h = q.mhp * .035 * DT * 4, c = h / q.mhp * q.d.cost * .25 * DOCTRINE[p.faction].mend; if (p.credits < c) break; p.credits -= c; q.hp = Math.min(q.mhp, q.hp + h); q.fix = this.time; u.busy = q.id; }
  }
  updateVision() { this.tickLamps();
    // Every row of every circle is noted only where it begins and where it ends; what lies between is counted together once at the end, and once for the whole team, which sees the same.
    const M = N + 1, L = this.players.map((p) => this.players.find((q) => q.team === p.team).id), D = {}; for (const t of L) D[t] ||= { d: new Int16Array(N * M), had: new Map() };
    const stamp = (pid, x, z, r) => {
      const c = cellOf(x), d = cellOf(z), T = D[L[pid]], k = d * N + c, had = T.had.get(k); if (had >= r) return; /* a squad stands on one or two squares */ T.had.set(k, r); const W = disc(r), R = W.length - 1;
      rows(T.d, W, R, c, d, N);
    };
    for (const u of this.units) if (!u.inside) stamp(u.p, u.x, u.z, this.sightOf(u)); for (const b of this.blds) if (b.p >= 0) stamp(b.p, b.x, b.z, b.build < 1 ? 28 : this.sightOf(b)); this.flashes((e, u) => stamp(e.p, u.x, u.z, 5));
    for (const p of this.players) { p.reveals = p.reveals.filter((r) => r.until > this.time); for (const r of p.reveals) stamp(p.id, r.x, r.z, r.r); } /* what a recon flight, a radar trace or a rocket's last seconds show is for the whole team */
    for (const t in D) count(D[t].d, this.players[t].vis, N);
    for (const p of this.players) { if (L[p.id] !== p.id) p.vis.set(this.players[L[p.id]].vis); /* four squares at a time */ const v = new Uint32Array(p.vis.buffer), s = new Uint32Array(p.seen.buffer); join(s, v); }
    // remember enemy buildings as last seen
    for (const p of this.players) { for (const b of this.blds) if (this.visible(p.id, b)) { const k = p.known.get(b.id); if (!k || k.p !== b.p || k.type !== b.type || k.x !== b.x || k.z !== b.z) p.known.set(b.id, { id: b.id, type: b.type, p: b.p, x: b.x, z: b.z }); } p.known.forEach((k, id) => { if (!this.ents.has(id) && p.vis[cellOf(k.z) * N + cellOf(k.x)]) p.known.delete(id); }); }
  }
  // A step of the rules. It comes in two parts: first everything moves and fires, then everybody looks around and the computers think. Who draws the match does the second part in the frames
  // in between (`more`), where there is time for it: in a large match it takes as long as the first. Nobody else notices, for whoever gives an order, asks for the sum or wants the next step has it finished first
  step() { this.begin(); this.finish(); }
  finish() { while (this.due > 0) this.more(); }
  begin() { this.finish(); fit(this.map.N);
    if (this.over && this.time > this.over.t + 4) return; this.due = 2; this.time += DT; this.tick++; if (this.tick % 20 === 1) this.tickAir(); if (this.camp) this.tickArrival();
    for (const u of this.units) { u.px = u.x; u.pz = u.z; u.py = u.y; u.phd = u.hd; u.ptur = u.tur; if (u.d.top) u.ptop = u.top; } for (const b of this.blds) b.ptur = b.tur;
    for (let i = this.delayed.length - 1; i >= 0; i--) if (this.delayed[i].t <= this.time) { const [o] = this.delayed.splice(i, 1); LATE[o.k].call(this, ...o.a); }
    load.n = 0; for (let n = 0, k = 0; k < 5 && n < this.pathQ.length; n++) { if (!this.along(this.pathQ[n])) { this.solvePath(this.pathQ[n]); k = load.n > WAYS ? 5 : k + 1; /* five ways a step, or fewer long ones: the others find theirs a twentieth of a second later */ } if (k === 5 || n === this.pathQ.length - 1) this.pathQ.splice(0, n + 1); }
    this.tickForms(); for (const p of this.players) if (p.alive) { if (this.tick % 20 === 7) p.keep = this.upkeep(p); this.tickProd(p); for (const k in p.powers) { const o = p.powers[k]; if (o.ok && o.t > 0 && this.powered(p)) { o.t -= DT; if (o.t <= 0) { o.t = 0; this.ev('powerReady', { p: p.id, k }); } } } }
    for (const b of this.blds.slice()) if (!b.dead) this.tickBuilding(b); for (const u of this.units.slice()) if (!u.dead) this.tickUnit(u); this.tickProjs(); this.tickBms(); this.tickFires(); this.tickBerms(); this.tickBlaze(); if (this.tick % 10 === 3) { this.spotMines(); this.spotSly(); this.listen(); }
    if (this.tick % 5 === 2) { for (const n of this.nodes) n.busy = 0; for (const u of this.units) if (u.loading && u.order.t === 'harvest' && !u.order.home && u.order.node != null) this.nodes[u.order.node].busy++; }
    for (const n of this.nodes) if (n.amt < n.max) n.amt = Math.min(n.max, n.amt + (this.points.length ? 3.5 : 7) * DT); // convoys slowly restock every site
  }
  more() { if (!(this.due > 0)) return; fit(this.map.N);
    if (this.due-- === 2) { if (this.dirtyPlayers) this.refreshPlayers(); if (this.tick % 5 === 0) this.updateVision(); return; }
    for (const p of this.players) if (p.ai && p.alive && !this.over && !this.camp) p.ai.step();
    if (this.tick % 5 === 3 && !this.camp && !this.over) this.tickPoints(); if (this.tick % 20 === 0) this.checkEnd();
  }
  checkEnd() {
    if (this.over || this.alone) return;
    if (!this.camp) /* until the troops are there nobody has a building */ for (const p of this.players) if (p.alive && !this.blds.some((b) => b.p === p.id && !b.d.neutral && !b.d.minor && !b.given /* posts that came with the map are no base */) && !this.units.some((u) => u.p === p.id && u.d.deploy)) { p.alive = false; this.ev('defeat', { p: p.id }); for (const u of this.units.slice()) if (u.p === p.id) this.kill(u, null); }
    const teams = new Set(this.players.filter((p) => p.alive).map((p) => p.team)); if (teams.size <= 1) { this.over = { team: [...teams][0] ?? -1, t: this.time }; this.ev('over', { team: this.over.team }); }
  }
  // one number for the whole state: two computers that play the same match must get the same one
  sum() { this.finish(); let h = this.tick | 0; const add = (v) => { F[0] = v; h = Math.imul(h ^ I[0], 0x9e3779b1); h = Math.imul(h ^ I[1] ^ h >>> 15, 0x85ebca6b); }; for (const u of this.units) { add(u.id); add(u.x); add(u.z); add(u.hp); add(u.hd); } for (const b of this.blds) { add(b.id); add(b.hp); add(b.p); add(b.build); } for (const p of this.players) add(p.credits); for (const n of this.nodes) add(n.amt); add(this.projs.length); add(this.bms.length); return h >>> 0; }
  surrender(pid) { this.finish(); if (this.camp && this.players[pid].alive) { this.players[pid].alive = false; this.ev('defeat', { p: pid }); } for (const b of this.blds.slice()) if (b.p === pid) { if (b.d.neutral) { this.eject(b); b.p = -1; } else this.kill(b, null); } for (const u of this.units.slice()) if (u.p === pid) this.kill(u, null); if (this.alone && !this.over) { this.players[pid].alive = false; this.over = { team: -1, t: this.time }; this.ev('over', { team: -1 }); } this.checkEnd(); }
}
for (const part of [arriving, sides, ground, kinds, wings, fleet, sky, sapping, helping, works, aimed, paving, spade, berm, posture, refill, storm, forming, riding, topgun, facing, parking, padding, elbows, weather, emplacing]) for (const k in part) { if (Object.hasOwn(World.prototype, k)) throw new Error(`two parts of the rules both have ${k}()`); World.prototype[k] = part[k]; } // one of them would quietly win
