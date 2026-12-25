// Authoritative game simulation. Runs headless in Node (tests, AI-vs-AI) and in the browser.
import { CELL, DT, UNITS, BUILDINGS, WEAPONS, WARHEAD, POWERS, LEVELS, unitDef, FACTION_MOD } from './data.js';
import { N, HALF, heightAt, mulberry, generateMap } from './map.js';
import { astar } from './path.js';

const HC = 8, HNc = Math.ceil(N * CELL / HC);          // spatial hash
export const cellOf = (v) => Math.min(N - 1, Math.max(0, Math.floor((v + HALF) / CELL)));
export const cellPos = (c) => (c + .5) * CELL - HALF;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const turnTo = (a, b, m) => { const d = angDiff(a, b); return Math.abs(d) <= m ? b : a + Math.sign(d) * m; };
export const TABS = ['s', 'd', 'inf', 'veh', 'air'];
export const defOf = (type) => UNITS[type] || BUILDINGS[type];
export const tabOf = (type) => BUILDINGS[type]?.tab || UNITS[type]?.cls;

const AID = 45; // how far from its post a unit goes to help a friend under fire
const REACH = 3.7; // from the cell diagonal to a building's corner it is 2.83 m, and units stop up to .4 m short of a path's end
export class World {
  // cfg: { map, seed, players: [{faction, color, level|null(human), team, name}], credits }
  constructor(cfg) {
    this.cfg = cfg; this.map = cfg.mapData || generateMap(cfg.map); this.rnd = mulberry((cfg.seed || 1) * 2654435761 | 0);
    this.time = 0; this.tick = 0; this.nextId = 1; this.events = []; this.ents = new Map(); this.units = []; this.blds = []; this.projs = []; this.fires = []; this.delayed = [];
    this.H = this.map.H; this.block = this.map.block.slice(); this.nobuild = this.map.nobuild.slice(); this.owner = new Int32Array(N * N); this.tops = this.map.city ? new Float32Array(N * N) : null; /* roof heights, kept only where towers stop shells and helicopters */
    this.hash = Array.from({ length: HNc * HNc }, () => []); this.pathQ = []; this.over = null;
    this.nodes = this.map.nodes.map((n, i) => ({ id: i, x: n.x, z: n.z, amt: n.amt, max: n.amt, y: this.h(n.x, n.z) }));
    this.players = cfg.players.map((p, i) => ({
      id: i, faction: p.faction, color: p.color, level: p.level ?? null, team: p.team ?? i, name: p.name, start: this.map.starts[p.start ?? i],
      credits: cfg.credits ?? 10000, pow: 0, use: 0, alive: true, income: p.level != null ? LEVELS[p.level].income : 1,
      q: Object.fromEntries(TABS.map((t) => [t, []])), count: {}, powers: Object.fromEntries(Object.keys(POWERS).map((k) => [k, { t: 0, ok: false }])),
      seen: new Uint8Array(N * N), vis: new Uint8Array(N * N), known: new Map(), reveals: [], primary: {},
      stats: { built: 0, lost: 0, kills: 0, razed: 0, earned: 0, spent: 0 },
    }));
    for (const n of this.map.neutral) { const b = this.addBuilding(n.t, -1, n.cx, n.cz, true); b.rot = n.rot; b.face = n.face; }
    for (const p of this.players) this.setupStart(p);
    this.updateVision(); this.refreshPlayers();
  }
  h(x, z) { return heightAt(this.H, x, z); }
  ev(t, o) { o.t = t; this.events.push(o); return o; }
  setupStart(p) {
    const cx = cellOf(p.start.x) - 2, cz = cellOf(p.start.z) - 2;
    this.addBuilding('hq', p.id, cx, cz, true);
    const s = p.start; const put = (t, dx, dz) => { const c = this.freeNear(s.x + dx, s.z + dz, t); this.addUnit(t, p.id, c.x, c.z); };
    put('tank', -6, 15); put('ifv', 4, 15); for (let i = 0; i < 4; i++) put('rifle', -8 + i * 4, 21);
  }
  enemy(a, b) { return a !== b && a >= 0 && b >= 0 && this.players[a].team !== this.players[b].team; }

  // ---------- entities ----------
  addUnit(type, pid, x, z, extra) {
    const fac = this.players[pid]?.faction ?? 0, d = unitDef(type, fac);
    const u = { id: this.nextId++, kind: 'u', type, d, r: d.r, p: pid, x, z, y: this.h(x, z), px: x, pz: z, py: 0, hd: 0, phd: 0, tur: 0, ptur: 0, hp: d.hp, mhp: d.hp, vx: 0, vz: 0, spd: 0, order: { t: 'idle' }, queue: [], path: null, pi: 0, cd: d.w.map(() => this.rnd() * .5), burst: null, tgt: 0, xp: 0, rank: 0, ammo: d.ammo || 0, load: 0, think: this.rnd() * .4, stuck: 0, hx: x, hz: z, inside: 0, tilt: 0, lastHit: -99, ...extra }; if (d.carry) u.cargo = [];
    if (d.alt) { u.alt = extra?.alt ?? 0; u.y += u.alt; }
    u.py = u.y; this.ents.set(u.id, u); this.units.push(u); this.hashAdd(u); return u;
  }
  addBuilding(type, pid, cx, cz, instant) {
    const d = BUILDINGS[type]; const x = (cx + d.w / 2) * CELL - HALF, z = (cz + d.h / 2) * CELL - HALF;
    const b = { id: this.nextId++, kind: 'b', type, d, p: pid, cx, cz, x, z, y: this.h(x, z), hp: d.hp, mhp: d.hp, build: instant ? 1 : 0, tur: 0.8, ptur: .8, cd: d.wp.map(() => 0), burst: null, tgt: 0, think: this.rnd() * .4, inside: [], repair: false, rally: null, rot: 0, born: this.time, xp: 0, rank: 0, lastHit: -99, r: Math.max(d.w, d.h) * CELL / 2 };
    b.px = x; b.pz = z; b.py = b.y;
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const k = (cz + j) * N + cx + i; this.block[k] = d.block ?? 4; this.owner[k] = b.id; if (this.tops && d.neutral) this.tops[k] = d.tall || 0; }
    this.ents.set(b.id, b); this.blds.push(b); this.dirtyPlayers = true; this.ev('placed', { e: b, instant }); return b;
  }
  hashAdd(u) { u.hc = Math.min(HNc - 1, Math.max(0, (u.z + HALF) / HC | 0)) * HNc + Math.min(HNc - 1, Math.max(0, (u.x + HALF) / HC | 0)); this.hash[u.hc].push(u); }
  hashDel(u) { const l = this.hash[u.hc], i = l.indexOf(u); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } }
  hashMove(u) { const c = Math.min(HNc - 1, Math.max(0, (u.z + HALF) / HC | 0)) * HNc + Math.min(HNc - 1, Math.max(0, (u.x + HALF) / HC | 0)); if (c !== u.hc) { this.hashDel(u); u.hc = c; this.hash[c].push(u); } }
  near(x, z, r, f) {
    const a = Math.max(0, (x - r + HALF) / HC | 0), b = Math.min(HNc - 1, (x + r + HALF) / HC | 0), c = Math.max(0, (z - r + HALF) / HC | 0), d = Math.min(HNc - 1, (z + r + HALF) / HC | 0);
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const l = this.hash[j * HNc + i]; for (let k = l.length - 1; k >= 0; k--) { const u = l[k], q = (u.x - x) ** 2 + (u.z - z) ** 2; if (q <= r * r) f(u, q); } }
  }
  remove(e) {
    this.ents.delete(e.id); e.dead = true;
    if (e.kind === 'u') { this.units.splice(this.units.indexOf(e), 1); if (!e.inside) this.hashDel(e); }
    else { this.blds.splice(this.blds.indexOf(e), 1); for (let j = 0; j < e.d.h; j++) for (let i = 0; i < e.d.w; i++) { const k = (e.cz + j) * N + e.cx + i; this.block[k] = 0; this.owner[k] = 0; if (this.tops) this.tops[k] = 0; } this.dirtyPlayers = true; }
  }
  passable(i, foot) { const b = this.block[i]; return b === 0 || (foot && (b === 2 || b === 5)); }
  passAt(x, z, u) { if (u.d.loc === 'air') { if (Math.abs(x) >= HALF - 4 || Math.abs(z) >= HALF - 4) return false; const T = this.tops; return !T || T[cellOf(z) * N + cellOf(x)] < 11 || T[cellOf(u.z) * N + cellOf(u.x)] >= 11; } return this.passable(cellOf(z) * N + cellOf(x), u.d.loc === 'foot'); }
  freeNear(x, z, type, maxR = 14, avoid = true) {
    const foot = UNITS[type]?.loc === 'foot', air = UNITS[type]?.loc === 'air'; const c0 = cellOf(x), c1 = cellOf(z);
    for (let r = 0; r <= maxR; r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = c0 + i, b = c1 + j; if (a < 1 || b < 1 || a >= N - 1 || b >= N - 1) continue; if (!air && !this.passable(b * N + a, foot)) continue; const px = cellPos(a), pz = cellPos(b); if (avoid) { let occ = false; this.near(px, pz, foot ? 1.2 : 2.6, (u) => { if (!u.d.alt || air) occ = true; }); if (occ) continue; } const d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; best = { x: px, z: pz }; } } if (best) return best; }
    return { x, z };
  }

  // ---------- players, economy, production ----------
  refreshPlayers() {
    this.dirtyPlayers = false;
    for (const p of this.players) { p.pow = 0; p.use = 0; p.count = {}; }
    for (const b of this.blds) { if (b.p < 0) continue; const p = this.players[b.p]; if (b.build < 1 && b.type !== 'hq') { p.count['_' + b.type] = (p.count['_' + b.type] || 0) + 1; continue; } p.count[b.type] = (p.count[b.type] || 0) + 1; if (b.d.pow > 0) p.pow += b.d.pow; else p.use -= b.d.pow || 0; }
    for (const p of this.players) for (const k in POWERS) { const o = p.powers[k], ok = !!p.count[POWERS[k].req]; if (ok && !o.ok) o.t = POWERS[k].cd; o.ok = ok; }
  }
  powered(p) { return p.pow >= p.use; }
  canBuild(p, type) {
    const d = defOf(type); if (!d || d.neutral) return false;
    if (d.limit && (p.count[type] || 0) + (p.count['_' + type] || 0) >= d.limit) return false;
    if (d.kind === 'u') { const f = d.cls === 'inf' ? 'barracks' : d.cls === 'veh' ? 'factory' : 'airfield'; if (!p.count[f]) return false; }
    else if (!p.count.hq) return false;
    return d.req.every((r) => p.count[r]);
  }
  cost(p, type) { return UNITS[type] ? unitDef(type, p.faction).cost : BUILDINGS[type].cost; }
  startProd(pid, type, n = 1) {
    const p = this.players[pid]; if (!this.canBuild(p, type)) return false; const tab = tabOf(type), q = p.q[tab];
    if (tab === 's' || tab === 'd') { if (q.length) return false; n = 1; }
    for (let i = 0; i < n && q.length < 30; i++) q.push({ type, t: 0, cost: this.cost(p, type), paid: 0, done: false, hold: false }); return true;
  }
  cancelProd(pid, type) {
    const p = this.players[pid], q = p.q[tabOf(type)]; for (let i = q.length - 1; i >= 0; i--) if (q[i].type === type) { p.credits += q[i].paid; q.splice(i, 1); return true; } return false;
  }
  tickProd(p) {
    const low = !this.powered(p);
    for (const tab of TABS) {
      const it = p.q[tab][0]; if (!it || it.done || it.hold) continue;
      if (!this.canBuild(p, it.type)) { if (!(defOf(it.type).limit)) { p.credits += it.paid; p.q[tab].shift(); continue; } }
      const time = Math.max(3, it.cost / (tab === 's' || tab === 'd' ? 80 : 50)), fac = tab === 'inf' ? p.count.barracks : tab === 'veh' ? p.count.factory : tab === 'air' ? p.count.airfield : p.count.hq;
      const rate = (1 + .5 * ((fac || 1) - 1)) * (low ? .5 : 1), dt = Math.min(DT * rate / time, 1 - it.t), pay = it.cost * dt;
      it.wait = p.credits < pay; if (it.wait) continue;
      it.t += dt; it.paid += pay; p.credits -= pay; p.stats.spent += pay;
      if (it.t >= 1 - 1e-6) {
        if (tab === 's' || tab === 'd') { it.done = true; this.ev('ready', { p: p.id, type: it.type }); }
        else { p.q[tab].shift(); this.deliver(p, it.type); }
      }
    }
  }
  deliver(p, type) {
    const d = UNITS[type], f = d.cls === 'inf' ? 'barracks' : d.cls === 'veh' ? 'factory' : 'airfield';
    const l = this.blds.filter((b) => b.p === p.id && b.type === f && b.build >= 1); if (!l.length) return; const b = l.find((x) => x.id === p.primary[f]) || l[0];
    const c = d.alt ? { x: b.x, z: b.z } : this.freeNear(b.x, b.z + b.d.h * CELL / 2 + 2, type);
    const u = this.addUnit(type, p.id, c.x, c.z); p.stats.built++;
    if (d.harv) this.setOrder(u, { t: 'harvest' });
    else { const r = b.rally || { x: b.x + (this.rnd() - .5) * 14, z: b.z + b.d.h * CELL / 2 + 13 }; this.setOrder(u, { t: 'move', x: r.x, z: r.z }); u.hx = r.x; u.hz = r.z; }
    this.ev('unit', { e: u, p: p.id });
  }
  canPlace(pid, type, cx, cz) {
    const d = BUILDINGS[type], p = this.players[pid]; let near = false; if (cx < 1 || cz < 1 || cx + d.w > N - 1 || cz + d.h > N - 1) return false;
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (!this.cellOk(p, cx + i, cz + j)) return false;
    const R = type === 'hq' ? 1e9 : 5; if (R > 99) return true;
    for (const b of this.blds) if (b.p === pid && !b.d.neutral && !b.d.minor && cx - (b.cx + b.d.w) < R && b.cx - (cx + d.w) < R && cz - (b.cz + b.d.h) < R && b.cz - (cz + d.h) < R) { near = true; break; }
    return near;
  }
  cellOk(p, cx, cz) {
    const k = cz * N + cx; if (this.nobuild[k] || this.block[k] || this.owner[k] || !p.seen[k]) return false; let occ = false;
    this.near(cellPos(cx), cellPos(cz), 2.4, (u) => { if (!u.d.alt && u.p !== p.id) occ = true; }); return !occ;
  }
  place(pid, type, cx, cz) {
    const p = this.players[pid], tab = tabOf(type), it = p.q[tab][0]; if (!it || !it.done || it.type !== type || !this.canPlace(pid, type, cx, cz)) return null;
    p.q[tab].shift(); const b = this.addBuilding(type, pid, cx, cz); p.stats.built++; this.pushOut(b); if (type === 'teeth') this.fillTeeth(b);
    return b;
  }
  // a row of teeth closes by itself up to the nearest one in line, five squares away at most
  fillTeeth(b) {
    const p = this.players[b.p]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 1; n <= 5; n++) { const x = b.cx + dx * n, z = b.cz + dz * n; if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) break; const o = this.ents.get(this.owner[z * N + x]); if (o && o.type === 'teeth' && o.p === b.p) { for (let k = 1; k < n; k++) if (this.cellOk(p, b.cx + dx * k, b.cz + dz * k)) this.pushOut(this.addBuilding('teeth', b.p, b.cx + dx * k, b.cz + dz * k)); break; } if (!this.cellOk(p, x, z)) break; }
  }
  pushOut(b) { if (b.d.block === 0) return; for (const u of this.units) if (!u.d.alt && !u.inside && Math.abs(u.x - b.x) < b.d.w * 2 + 1 && Math.abs(u.z - b.z) < b.d.h * 2 + 1) { const c = this.freeNear(u.x, u.z, u.type); u.x = c.x; u.z = c.z; this.hashMove(u); u.path = null; } }
  sell(pid, b) { if (b.p !== pid || b.build < 1 || b.d.neutral) return; const v = this.sellValue(b); this.players[pid].credits += v; this.eject(b); this.ev('sold', { e: b, v }); this.remove(b); }
  sellValue(b) { return Math.round(b.d.cost * .5 * (.4 + .6 * b.hp / b.mhp)); }

  // ---------- commands (shared by the UI and the AI) ----------
  setOrder(u, o) { u.order = o; u.path = null; u.wantPath = false; u.burstHold = 0; if (o.t !== 'idle') { u.stuck = 0; } if (o.t === 'move' || o.t === 'amove') { u.hx = o.x; u.hz = o.z; } if (u.d.w.length && o.t !== 'attack') u.tgt = 0; }
  command(pid, ids, o) {
    const us = ids.map((i) => this.ents.get(i)).filter((u) => u && u.kind === 'u' && u.p === pid && !u.inside); if (!us.length) return;
    const give = (u, ord) => { if (o.queue && u.order.t !== 'idle') u.queue.push(ord); else { u.queue.length = 0; this.setOrder(u, ord); } };
    if (o.t === 'move' || o.t === 'amove') {
      if (us.length === 1) return give(us[0], { t: us[0].d.w.length ? o.t : 'move', x: o.x, z: o.z });
      // ranks: armour in front, support behind, facing the direction of travel
      let mx = 0, mz = 0; us.forEach((u) => { mx += u.x; mz += u.z; }); mx /= us.length; mz /= us.length;
      const a = Math.atan2(o.x - mx, o.z - mz), fx = Math.sin(a), fz = Math.cos(a), pr = (u) => u.d.min || u.d.still ? 3 : u.d.harv || u.d.deploy ? 4 : u.d.loc === 'track' ? 0 : u.d.cls === 'inf' ? 1 : 2;
      const sp = us.every((u) => u.d.cls === 'inf') ? 2.6 : 6, cols = Math.max(2, Math.ceil(Math.sqrt(us.length * 1.8))); us.sort((p, q) => pr(p) - pr(q));
      const slow = Math.min(...us.map((u) => u.d.speed)); const taken = new Set();
      for (let r = 0; r * cols < us.length; r++) {
        const row = us.slice(r * cols, r * cols + cols); row.sort((p, q) => (p.x * fz - p.z * fx) - (q.x * fz - q.z * fx));
        row.forEach((u, i) => { const l = (i - (row.length - 1) / 2) * sp, b = r * sp; let x = o.x + fz * l - fx * b, z = o.z - fx * l - fz * b; if (!this.passAt(x, z, u)) { const c = this.freeNear(x, z, u.type, 10, false); x = c.x; z = c.z; } while (taken.has((x | 0) + ',' + (z | 0))) x += 2; taken.add((x | 0) + ',' + (z | 0)); give(u, { t: u.d.w.length ? o.t : 'move', x, z, cap: o.t === 'amove' ? slow * 1.15 : 0 }); });
      }
    } else for (const u of us) {
      const e = o.id && this.ents.get(o.id);
      if (o.t === 'attack') { if (e && this.canHit(u, e)) give(u, { t: 'attack', id: o.id }); else if (e && !u.d.harv) give(u, { t: 'move', x: e.x, z: e.z + (e.kind === 'b' ? e.d.h * 2 + 3 : 0) }); }
      else if (o.t === 'enter') give(u, { t: 'enter', id: o.id });
      else if (o.t === 'harvest') { if (u.d.harv) give(u, { t: 'harvest', node: o.node }); }
      else if (o.t === 'stop') { u.queue.length = 0; this.setOrder(u, { t: 'idle' }); u.hx = u.x; u.hz = u.z; u.burst = null; }
      else if (o.t === 'guard') give(u, { t: 'guard', id: o.id, x: o.x ?? u.x, z: o.z ?? u.z });
      else if (o.t === 'scatter') { const a = this.rnd() * 6.28, c = this.freeNear(u.x + Math.cos(a) * 9, u.z + Math.sin(a) * 9, u.type); give(u, { t: 'move', x: c.x, z: c.z }); }
      else if (o.t === 'deploy' && u.d.deploy) this.deploy(u);
      else if ((o.t === 'unload' || o.t === 'deploy') && u.cargo?.length) give(u, { t: 'unload', x: o.x, z: o.z });
      else if (o.t === 'rearm' && u.d.alt) give(u, { t: 'rearm' });
    }
  }
  deploy(u) {
    const d = BUILDINGS[u.d.deploy], cx = cellOf(u.x) - (d.w >> 1), cz = cellOf(u.z) - (d.h >> 1); this.hashDel(u); const ok = this.canPlace(u.p, u.d.deploy, cx, cz); this.hash[u.hc].push(u);
    if (!ok) { this.ev('msg', { p: u.p, s: 'Cannot deploy here' }); return false; }
    this.remove(u); const b = this.addBuilding(u.d.deploy, u.p, cx, cz); this.pushOut(b); return true;
  }
  setRally(pid, b, x, z) { if (b.p === pid && b.d.prod) b.rally = { x, z }; }
  usePower(pid, k, x, z) {
    const p = this.players[pid], o = p.powers[k], d = POWERS[k]; if (!o.ok || o.t > 0) return false; if (k === 'para' && !p.seen[cellOf(z) * N + cellOf(x)]) return false; o.t = d.cd;
    const from = Math.atan2(x - p.start.x, z - p.start.z);
    this.ev('power', { k, p: pid, x, z, from });
    if (k === 'recon') this.delayed.push({ t: this.time + 2.2, f: () => { p.reveals.push({ x, z, r: d.r, until: this.time + 20 }); } });
    if (k === 'strike') { const dx = Math.sin(from), dz = Math.cos(from); for (let i = 0; i < 9; i++) this.delayed.push({ t: this.time + 4 + i * .11, f: () => { const s = (i - 4) * 5.2; this.blast(x + dx * s + (this.rnd() - .5) * 4, z + dz * s + (this.rnd() - .5) * 4, 7.5, 210, 'demo', pid, 'bomb'); } }); }
    if (k === 'para') for (let i = 0; i < 8; i++) this.delayed.push({ t: this.time + 3 + i * .22, f: () => { const c = this.freeNear(x + (this.rnd() - .5) * 16, z + (this.rnd() - .5) * 16, 'rifle'); const u = this.addUnit(i % 3 === 2 ? 'at' : 'rifle', pid, c.x, c.z, { drop: 26 }); u.hx = c.x; u.hz = c.z; this.ev('para', { e: u }); } });
    if (k === 'missile') { const s = this.blds.find((b) => b.p === pid && b.type === 'silo'); if (s) this.ev('launch', { e: s, x, z }); this.delayed.push({ t: this.time + 11, f: () => { this.blast(x, z, 26, 1500, 'demo', pid, 'missile'); } }); }
    return true;
  }

  // ---------- combat ----------
  visible(pid, e) { if (e.p === pid) return true; const pl = this.players[pid]; if (!pl) return true; if (e.d?.hidden && this.enemy(pid, e.p) && !(e.spotted & 1 << pid)) return false; if (e.kind === 'b') { for (let j = 0; j < e.d.h; j++) for (let i = 0; i < e.d.w; i++) if (pl.vis[(e.cz + j) * N + e.cx + i]) return true; return false; } return pl.vis[cellOf(e.z) * N + cellOf(e.x)] === 1; }
  weaponsOf(e) { return e.kind === 'b' ? e.d.wp : e.d.w; }
  weaponVs(e, t) { const l = this.weaponsOf(e), air = !!t.d.alt && t.alt > 3; for (let i = 0; i < l.length; i++) { const w = WEAPONS[l[i]]; if (air ? w.a : w.g) return w; } return null; }
  canHit(u, t) { return !!this.weaponVs(u, t) || (u.d.demo && t.kind === 'b'); }
  range(e, w) { return w.range * (e.d.rangeMul || 1) * (e.rank >= 2 ? 1.1 : 1) + (e.inside ? 5 : 0); }
  distTo(e, t) { if (t.kind === 'b') { const dx = Math.max(0, Math.abs(e.x - t.x) - t.d.w * CELL / 2), dz = Math.max(0, Math.abs(e.z - t.z) - t.d.h * CELL / 2); return Math.hypot(dx, dz); } return Math.hypot(e.x - t.x, e.z - t.z); }
  // Towers stop direct fire. The line runs from muzzle to target, so men on an upper floor shoot over lower roofs.
  sees(e, t) {
    const T = this.tops; if (!T) return true; const top = (q) => q.kind === 'b' ? Math.max(4, (q.d.tall || 0) * .7) : q.alt ? q.alt + 1 : 2; const from = e.inside ? this.ents.get(e.inside) : null, h0 = from ? top(from) : top(e), h1 = top(t);
    const dx = t.x - e.x, dz = t.z - e.z, n = Math.ceil(Math.hypot(dx, dz) / 2), a = from?.id || e.id, b = t.id; for (let i = 1; i < n; i++) { const f = i / n, k = cellOf(e.z + dz * f) * N + cellOf(e.x + dx * f); if (T[k] > h0 + (h1 - h0) * f && this.owner[k] !== a && this.owner[k] !== b) return false; } return true;
  }
  acquire(e, maxR) {
    const pl = this.players[e.p]; if (!pl) return 0; let best = 0, bs = -1e9;
    const consider = (t, d) => {
      const w = this.weaponVs(e, t); if (!w || d < w.min || !this.visible(e.p, t)) return;
      const m = WARHEAD[w.wh][t.d.armor]; let s = m * 40 - d * .55; const threat = this.weaponsOf(t).length > 0 || t.inside?.length; if (threat) s += 14; else if (t.kind === 'b') s -= 22;
      if (w.prio === 'veh' && t.d.cls === 'veh') s += 10; if (w.prio === 'air' && t.d.cls === 'air') s += 25; if (w.prio === 'bldg' && t.kind === 'b') s += 12;
      s += (1 - t.hp / t.mhp) * 10; if (t.id === e.tgt) s += 7; if (t.tgt === e.id) s += 5; if (this.tops && w.p !== 'arc' && s + 70 > bs && !this.sees(e, t)) { if (e.inside || e.kind === 'b') return; s -= 70; } if (s > bs) { bs = s; best = t.id; }
    };
    this.near(e.x, e.z, maxR, (t, q) => { if (this.enemy(e.p, t.p)) consider(t, Math.sqrt(q)); });
    for (const t of this.blds) if (this.enemy(e.p, t.p) && !(t.d.minor && !(e.walled && t.d.block))) { const d = this.distTo(e, t); if (d <= maxR) consider(t, d); }
    return best;
  }
  tickWeapons(e, t, canMoveFire) {
    // returns true while the target is inside range (so movement can stop)
    const l = this.weaponsOf(e); for (let i = 0; i < l.length; i++) if (e.cd[i] > 0) e.cd[i] -= e.sup > this.time ? DT * .6 : DT;
    if (e.burst) { const b = e.burst; b.t -= DT; if (b.t <= 0) { const bt = this.ents.get(b.id); if (bt || WEAPONS[b.w].p === 'arc') { this.fire(e, b.w, bt || b.last); if (bt) b.last = { x: bt.x, z: bt.z, y: bt.y, id: 0, kind: 'g', d: bt.d }; } b.n--; b.t = WEAPONS[b.w].gap; if (b.n <= 0) e.burst = null; } }
    if (!t) return false; const d = this.distTo(e, t), air = !!t.d.alt && t.alt > 3; let inR = false; const ox = t.x - e.x, oz = t.z - e.z, want = Math.atan2(ox, oz); let aim = true;
    if (e.d.turret) { e.tur = turnTo(e.tur, want, e.d.turret * DT); aim = Math.abs(angDiff(e.tur, want)) < .12; }
    else if (!e.inside && e.kind === 'u') { if (!e.moving) e.hd = turnTo(e.hd, want, e.d.turn * DT); aim = Math.abs(angDiff(e.hd, want)) < .2; }
    for (let i = 0; i < l.length; i++) {
      const w = WEAPONS[l[i]]; if (!(air ? w.a : w.g)) continue; const R = this.range(e, w); if (d > R || d < w.min) continue; if (this.tops && w.p !== 'arc') { if (e.losT !== t.id || !(this.time - e.losAt < .3)) { e.losT = t.id; e.losAt = this.time; e.los = this.sees(e, t); } if (!e.los) continue; } inR = true;
      if (e.d.still && e.moving) continue; if (!canMoveFire && e.moving) continue;
      if (e.cd[i] <= 0 && aim && !e.burst) {
        if (e.d.ammo) { if (e.ammo <= 0) return false; e.ammo--; }
        e.cd[i] = w.cd * (e.rank >= 1 ? .85 : 1) * (.94 + this.rnd() * .12); this.fire(e, l[i], t); if (w.burst > 1) e.burst = { w: l[i], id: t.id, n: w.burst - 1, t: w.gap, last: { x: t.x, z: t.z, y: t.y, id: 0, kind: 'g', d: t.d } };
      }
    }
    return inR;
  }
  fire(e, wid, t) {
    const w = WEAPONS[wid], dmg = w.dmg * (e.d.dmgMul || 1) * (e.rank ? 1 + .2 * e.rank : 1);
    const ty = t.y + (t.kind === 'b' ? 2 : t.d?.cls === 'inf' ? 1 : t.d?.alt ? 0 : 1.2); const o = { e, w: wid, x: t.x, y: ty, z: t.z, id: t.id }; this.ev('fire', o);
    if (w.sup && t.id && t.kind === 'u' && !(t.alt > 3)) this.near(t.x, t.z, 3.5, (u) => { if (u.d.cls === 'inf' && this.enemy(e.p, u.p)) u.sup = this.time + w.sup; });
    if (w.p === 'hitscan') { if (t.id) this.damage(t, dmg * WARHEAD[w.wh][t.d.armor], e, w); return; }
    const d = Math.hypot(t.x - e.x, t.z - e.z); let x = t.x, z = t.z; if (w.spread) { const a = this.rnd() * 6.28, r = Math.sqrt(this.rnd()) * w.spread * (.4 + d / 90); x += Math.cos(a) * r; z += Math.sin(a) * r; }
    this.projs.push({ w, wid, x, z, y: ty, tid: w.p === 'arc' ? 0 : t.id, src: e, p: e.p, dmg, t: 0, T: Math.max(.12, w.p === 'arc' ? d / w.speed + .5 : d / w.speed), ev: o });
  }
  tickProjs() {
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const q = this.projs[i]; q.t += DT; const t = q.tid && this.ents.get(q.tid); if (t) { q.x = t.x; q.z = t.z; }
      if (q.t < q.T) continue; this.projs[i] = this.projs[this.projs.length - 1]; this.projs.pop();
      if (q.w.splash) { this.blast(q.x, q.z, q.w.splash, q.dmg, q.w.wh, q.p, q.wid, q.src, t); } else { this.ev('hit', { x: q.x, z: q.z, y: q.y, w: q.wid, id: q.tid }); if (t) this.damage(t, q.dmg * WARHEAD[q.w.wh][t.d.armor], q.src, q.w); }
    }
  }
  blast(x, z, r, dmg, wh, pid, wid, src, direct) {
    this.ev('blast', { x, z, y: this.h(x, z), r, w: wid, direct: !!direct }); const F = WEAPONS[wid]?.fire; if (F && this.h(x, z) > .3) { this.fires.push({ x, z, r: F[0], until: this.time + F[1], dps: F[2] * (src?.d?.dmgMul || 1), p: pid, src: src || { p: pid } }); this.ev('burn', { x, z, r: F[0], T: F[1] }); } if (r > 5) this.fell(x, z, r * .8);
    const hit = (t, d) => { if (t.d.alt && t.alt > 3) return; const own = t.p === pid && t !== direct ? .35 : 1; const f = t === direct ? 1 : Math.max(0, 1 - d / r) * .85; if (f > .05) this.damage(t, dmg * f * own * WARHEAD[wh][t.d.armor], src || { p: pid }, null); };
    const us = []; this.near(x, z, r + 1, (u, q) => us.push([u, Math.sqrt(q)])); us.forEach(([u, d]) => hit(u, d));
    for (const b of this.blds.slice()) { const d = this.distTo({ x, z }, b); if (d < r) hit(b, d * .8); }
  }
  // burning ground: hurts whoever stands in it, and whoever shelters in the house beside it
  tickFires() {
    this.fires = this.fires.filter((f) => f.until > this.time); if (this.tick % 10) return;
    for (const f of this.fires) {
      const hit = []; this.near(f.x, f.z, f.r, (u) => { if (!(u.alt > 3)) hit.push(u); }); for (const u of hit) { this.damage(u, f.dps * .5 * WARHEAD.fire[u.d.armor] * (u.p === f.p ? .5 : 1), f.src, null); if (!u.dead && u.d.cls === 'inf' && u.order.t === 'idle' && !u.path) { const a = Math.atan2(u.x - f.x, u.z - f.z), c = this.freeNear(f.x + Math.sin(a) * (f.r + 3), f.z + Math.cos(a) * (f.r + 3), u.type); this.requestPath(u, c.x, c.z); } }
      for (const b of this.blds.slice()) if (b.d.slots && b.inside.length && this.enemy(f.p, b.p) && this.distTo(f, b) < f.r) for (const id of b.inside.slice()) { const u = this.ents.get(id); if (!u) continue; u.hp -= f.dps * .8; if (u.hp <= 0) { b.inside.splice(b.inside.indexOf(id), 1); this.kill(u, f.src); if (!b.inside.length) { b.p = -1; this.ev('owner', { e: b }); break; } } }
    }
  }
  fell(x, z, r) { // knock down forest cells
    const a = Math.ceil(r / CELL), cx = cellOf(x), cz = cellOf(z); for (let j = -a; j <= a; j++) for (let i = -a; i <= a; i++) { const c = cx + i, d = cz + j; if (c < 0 || d < 0 || c >= N || d >= N) continue; const k = d * N + c; if (this.block[k] === 2 && Math.hypot(cellPos(c) - x, cellPos(d) - z) < r) { this.fellHp ??= new Uint8Array(N * N); this.fellHp[k] += r > 10 ? 9 : 1; if (this.fellHp[k] >= 3) { this.block[k] = 0; this.ev('fell', { k, x: cellPos(c), z: cellPos(d) }); } } }
  }
  damage(t, amt, src, w) {
    if (t.dead || t.inside > 0) return; if (t.kind === 'u' && t.d.cls === 'inf' && this.block[cellOf(t.z) * N + cellOf(t.x)] === 2) amt *= .6; // forest cover
    if (t.rank >= 1) amt *= .88; if (t.kind === 'b' && t.build < 1) amt *= 1.4;
    t.hp -= amt; t.lastHit = this.time; if (src && src.p >= 0 && src.p !== t.p) t.lastBy = src.id || 0;
    const sp = src && src.p; if (t.p >= 0 && sp !== t.p) { const p = this.players[t.p]; if (this.time - (p.lastAlert || -99) > 12 && (t.kind === 'b' && !t.d.minor || t.d.harv)) { p.lastAlert = this.time; this.ev('alert', { p: t.p, e: t, x: t.x, z: t.z }); } if (p.ai) p.ai.onHit(t, src); }
    if (t.kind === 'b' && t.inside.length && t.hp < t.mhp * .25) this.eject(t);
    if (t.hp <= 0) this.kill(t, src);
    else if (t.p >= 0 && src?.id && this.enemy(t.p, sp)) this.alarm(t, src);
  }
  // Whoever is hit calls for help: he and every armed friend around him turn on the attacker, even if he is out of reach right now.
  alarm(t, src) {
    if (this.time - (t.alarmAt ?? -9) < .5) return; t.alarmAt = this.time; let s = this.ents.get(src.id); if (s?.inside > 0) s = this.ents.get(s.inside); if (!s) return; const team = this.players[t.p].team;
    this.near(t.x, t.z, t.kind === 'b' ? t.r + 40 : 32, (u) => { if (u.d.w.length && !(u.inside > 0) && this.players[u.p]?.team === team && this.canHit(u, s)) { u.help = s.id; u.helpT = this.time + 6; } });
  }
  // the attacker a unit was called against, as long as he can be seen and is not too far from its post
  foe(u, R) { if (!(u.helpT > this.time)) return null; const s = this.ents.get(u.help); return s && !s.dead && !(s.inside > 0) && this.enemy(u.p, s.p) && this.visible(u.p, s) && this.distTo(u.order.t === 'idle' ? { x: u.hx, z: u.hz } : u, s) < R + AID ? s : null; }
  kill(t, src) {
    if (t.dead) return; if (t.kind === 'b') this.eject(t, .5); else if (t.cargo?.length) { const ids = t.cargo.splice(0); if (t.alt > 3) for (const id of ids) { const u = this.ents.get(id); if (u) { this.remove(u); this.players[u.p].stats.lost++; } } else for (const id of ids) this.putOut(t, id, .5); } // shot down: nobody survives; on the ground they scramble out
    this.ev('die', { e: t, by: src?.p ?? -1 }); this.remove(t);
    const k = src && src.p >= 0 && this.players[src.p], v = t.p >= 0 && this.players[t.p];
    if (v) v.stats.lost++; if (k && v && k !== v) { if (t.kind === 'b') k.stats.razed++; else k.stats.kills++; const s = src.id && this.ents.get(src.id); if (s && s.kind === 'u') { s.xp += t.d.cost; const n = s.xp > s.d.cost * 6 ? 2 : s.xp > s.d.cost * 3 ? 1 : 0; if (n > s.rank) { s.rank = n; s.hp = Math.min(s.mhp, s.hp + s.mhp * .4); this.ev('promote', { e: s }); } } }
    if (t.type === 'fuel' && t.build >= 1) this.blast(t.x, t.z, 15, 300, 'he', -1, 'fuel');
    if (t.kind === 'b') this.blastDebris(t);
  }
  blastDebris(b) { if (b.d.neutral && b.type !== 'oil' || b.d.minor) return; this.near(b.x, b.z, b.r + 3, (u) => { if (!u.d.alt) u.hp -= 25; }); for (const u of this.units.slice()) if (u.hp <= 0) this.kill(u, null); }
  eject(b, frac = 1) {
    for (const id of b.inside.splice(0)) { const u = this.ents.get(id); if (!u) continue; u.inside = 0; const c = this.freeNear(b.x + (this.rnd() - .5) * 8, b.z + b.d.h * 2 + 2, u.type); u.x = u.px = c.x; u.z = u.pz = c.z; u.y = u.py = this.h(c.x, c.z); this.hashAdd(u); u.hp *= frac; this.setOrder(u, { t: 'idle' }); u.hx = u.x; u.hz = u.z; }
    if (b.d.slots && b.p >= 0) { b.p = -1; this.ev('owner', { e: b }); }
  }
  // ---------- transports ----------
  board(u, c) {
    if (u.d.cls !== 'inf' || !c.d.carry || c.p !== u.p || c.dead || c.inside || c.cargo.length >= c.d.carry) return false;
    this.hashDel(u); u.inside = c.id; u.aboard = true; u.path = null; u.x = c.x; u.z = c.z; c.cargo.push(u.id); u.queue.length = 0; this.setOrder(u, { t: 'idle' }); u.burst = null; this.ev('board', { e: c, u }); return true;
  }
  putOut(c, id, frac = 1) {
    const u = this.ents.get(id); if (!u) return null; const i = c.cargo.indexOf(id); if (i >= 0) c.cargo.splice(i, 1); u.inside = 0; u.aboard = false; const R = c.d.r + 2, p = this.freeNear(c.x - Math.sin(c.hd) * R, c.z - Math.cos(c.hd) * R, u.type); u.x = u.px = p.x; u.z = u.pz = p.z; u.y = u.py = this.h(p.x, p.z); u.hd = u.phd = c.hd + Math.PI; u.hp *= frac; this.hashAdd(u);
    const a = c.hd + Math.PI + (this.rnd() - .5) * 2.4, d = 5 + this.rnd() * 5, q = this.freeNear(c.x + Math.sin(a) * (R + d), c.z + Math.cos(a) * (R + d), u.type); this.setOrder(u, { t: u.d.w.length ? 'amove' : 'move', x: q.x, z: q.z }); return u;
  }
  tickUnload(u, o) {
    if (!u.cargo?.length) return this.nextOrder(u);
    if (!o.go) { o.go = 1; if (o.x == null) { o.x = u.x; o.z = u.z; } if (u.d.alt || !this.passAt(o.x, o.z, u)) { const c = this.freeNear(o.x, o.z, 'jeep', 14, false); o.x = c.x; o.z = c.z; } if (Math.hypot(o.x - u.x, o.z - u.z) > 3) this.requestPath(u, o.x, o.z); else u.path = null; }
    if (u.path || u.wantPath) return; if (Math.hypot(o.x - u.x, o.z - u.z) > 9 && (o.tries = (o.tries || 0) + 1) < 5) return this.requestPath(u, o.x, o.z);
    if (u.d.alt) { u.landT = this.time + .7; if (u.alt > u.d.land + .6) return; } o.w = (o.w || 0) - DT; if (o.w <= 0) { o.w = .24; this.putOut(u, u.cargo[0]); this.ev('unboard', { e: u }); if (!u.cargo.length) this.nextOrder(u); }
  }
  tryEnter(u, b) {
    const own = b.p === u.p;
    if (u.d.eng && b.d.minor) { if (b.d.hidden && this.enemy(u.p, b.p)) { this.ev('cleared', { e: b, p: u.p }); this.remove(b); } return false; }
    if (u.d.eng) {
      if (own) { if (b.hp < b.mhp) { b.hp = b.mhp; this.ev('repaired', { e: b }); this.remove(u); return true; } return false; }
      if (b.p >= 0 && !this.enemy(u.p, b.p)) return false; if (b.d.slots) return false;
      const was = b.p; this.eject(b); b.p = u.p; b.repair = false; b.rally = null; this.dirtyPlayers = true; this.remove(u); this.ev('capture', { e: b, was, p: u.p }); return true;
    }
    if (u.d.garrison && b.d.slots && (b.p < 0 || own) && b.inside.length < b.d.slots && b.hp > b.mhp * .3) {
      this.hashDel(u); u.inside = b.id; u.x = b.x; u.z = b.z; b.inside.push(u.id); this.setOrder(u, { t: 'idle' }); if (b.p !== u.p) { b.p = u.p; this.ev('owner', { e: b }); } return true;
    }
    if (u.d.demo && b.p >= 0 && this.enemy(u.p, b.p)) { this.ev('c4', { e: b }); this.delayed.push({ t: this.time + 3, f: () => { if (!b.dead) { this.ev('blast', { x: b.x, z: b.z, y: b.y, r: 9, w: 'c4' }); this.damage(b, u.d.demo, u, null); } } }); const c = this.freeNear(u.x + (u.x - b.x), u.z + (u.z - b.z), u.type); this.setOrder(u, { t: 'move', x: c.x, z: c.z }); return true; }
    return false;
  }

  // ---------- movement ----------
  requestPath(u, x, z) { u.gx = x; u.gz = z; if (u.d.alt && !this.tops) { u.path = [{ x, z }]; u.pi = 0; return; } if (!u.wantPath) { u.wantPath = true; this.pathQ.push(u); } }
  solvePath(u) {
    u.wantPath = false; if (u.dead || u.inside) return; if (u.d.alt) return this.fly(u); const foot = u.d.loc === 'foot', wheel = u.d.loc === 'wheel', bl = this.block, rc = this.map.roadCell;
    let tx = cellOf(u.gx), tz = cellOf(u.gz); if (!this.passable(tz * N + tx, foot)) { const c = this.freeNear(u.gx, u.gz, u.type, 12, false); tx = cellOf(c.x); tz = cellOf(c.z); if (!u.keepGoal) { u.gx = c.x; u.gz = c.z; } }
    const cost = foot ? (i) => bl[i] === 0 || bl[i] === 5 ? 1 : bl[i] === 2 ? 1.5 : 0 : (i) => bl[i] ? 0 : rc[i] ? (wheel ? .72 : .88) : 1;
    const sx = cellOf(u.x), sz = cellOf(u.z), p = astar(N, sx, sz, tx, tz, cost, 14000, .9); if (!p) { u.path = null; u.nopath = (u.nopath || 0) + 1; return; } u.nopath = 0;
    u.walled = !foot && !!p.partial;
    // string-pull
    const pts = p.map((i) => ({ x: cellPos(i % N), z: cellPos(i / N | 0) })); if (!p.partial) pts[pts.length - 1] = { x: u.gx, z: u.gz };
    const out = []; let a = { x: u.x, z: u.z }, i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 14); while (j > i && !this.clear(a, pts[j], foot)) j--; out.push(pts[j]); a = pts[j]; i = j + 1; }
    u.path = out; u.pi = 0;
  }
  // helicopters keep to the streets: round the towers, and not close along a wall if there is room
  fly(u) {
    const T = this.tops, hi = (i) => T[i] >= 11, near = (i) => hi(i - 1) || hi(i + 1) || hi(i - N) || hi(i + N); let tx = cellOf(u.gx), tz = cellOf(u.gz); for (let r = 1; r < 6 && hi(tz * N + tx); r++) for (const [a, b] of [[0, r], [r, 0], [0, -r], [-r, 0]]) { const x = cellOf(u.gx) + a, z = cellOf(u.gz) + b; if (x > 0 && z > 0 && x < N - 1 && z < N - 1 && !hi(z * N + x)) { tx = x; tz = z; u.gx = cellPos(x); u.gz = cellPos(z); break; } }
    const sx = cellOf(u.x), sz = cellOf(u.z), out = hi(sz * N + sx), p = astar(N, sx, sz, tx, tz, (i) => hi(i) ? (out ? 9 : 0) : near(i) ? 2.6 : 1, 16000, 1); if (!p || p.partial) { u.path = [{ x: u.gx, z: u.gz }]; u.pi = 0; return; }
    const free = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2); for (let i = 0; i <= n; i++) { const k = cellOf(a.z + (b.z - a.z) * i / n) * N + cellOf(a.x + (b.x - a.x) * i / n); if (hi(k) || near(k)) return false; } return true; }; const pts = p.map((i) => ({ x: cellPos(i % N), z: cellPos(i / N | 0) })); pts[pts.length - 1] = { x: u.gx, z: u.gz };
    const way = []; let a = { x: u.x, z: u.z }, i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 40); while (j > i && !free(a, pts[j])) j--; way.push(pts[j]); a = pts[j]; i = j + 1; } u.path = way; u.pi = 0;
  }
  clear(a, b, foot) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 1.6), nx = d ? -(b.z - a.z) / d : 0, nz = d ? (b.x - a.x) / d : 0, w = foot ? .6 : 1.5; let f0 = -1;
    for (let i = 0; i <= n; i++) { const t = i / n || 0, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; for (let s = -1; s <= 1; s += 2) { const k = cellOf(z + nz * w * s) * N + cellOf(x + nx * w * s); if (!this.passable(k, foot)) return false; if (foot) { const v = this.block[k]; if (f0 >= 0 && v !== f0) return false; f0 = v; } } } return true;
  }
  moveUnit(u) {
    const d = u.d, air = !!d.alt; let gx = 0, gz = 0, want = 0; u.moving = false;
    if (u.path && u.pi < u.path.length) {
      const last = u.pi === u.path.length - 1; const w = u.path[u.pi]; gx = w.x - u.x; gz = w.z - u.z; const dist = Math.hypot(gx, gz);
      if (dist < (last ? (air ? 1.5 : .7) : d.cls === 'inf' ? 1.2 : 2.6) || (last && u.stuck > .7 && dist < 6)) { u.pi++; if (u.pi >= u.path.length) { u.path = null; } return this.moveUnit2(u, 0, 0, 0); }
      gx /= dist; gz /= dist; want = Math.min(d.speed, u.order.cap || 99); if (last) want = Math.min(want, Math.max(1.5, dist * (air ? 1.1 : 2)));
      if (!air) { const k = cellOf(u.z) * N + cellOf(u.x); if (d.loc === 'foot') { if (this.block[k] === 2) want *= .7; } else if (this.map.roadCell[k]) want *= d.loc === 'wheel' ? 1.25 : 1.08; }
      if (u.sup > this.time) want *= .5; if (u.hp < u.mhp * .3 && d.cls === 'veh') want *= .75; u.moving = true;
    }
    this.moveUnit2(u, gx, gz, want);
  }
  moveUnit2(u, gx, gz, want) {
    const d = u.d, air = !!d.alt;
    // local separation; idle friends step aside for movers
    let sx = 0, sz = 0; const rr = d.r + 2.6;
    this.near(u.x, u.z, rr, (o, q) => { if (o === u || !!o.d.alt !== air) return; const m = d.r + o.d.r + .15, l = Math.sqrt(q) || .01; if (l >= m) return;
      if (d.crush && u.moving && o.d.cls === 'inf' && this.enemy(u.p, o.p) && u.spd > 2 && l < 2) { u.crushL = u.crushL || []; u.crushL.push(o); return; }
      if (d.cls === 'inf' && o.d.crush && this.enemy(u.p, o.p)) return;
      let k = (m - l) / m; if (d.cls !== 'inf' && o.d.cls === 'inf') k *= .12; else if (o.moving && !u.moving) k *= 1.5; else if (!o.moving && u.moving) k *= .6; const ax = (u.x - o.x) / l, az = (u.z - o.z) / l; sx += ax * k; sz += az * k; if (u.moving) { const s = ax * gz - az * gx > 0 ? 1 : -1; sx += gz * s * k * .8; sz -= gx * s * k * .8; } });
    if (u.crushL) { for (const o of u.crushL) if (!o.dead) { this.ev('crush', { e: o }); this.kill(o, u); } u.crushL = null; }
    const push = Math.hypot(sx, sz); if (push > 1) { sx /= push; sz /= push; }
    let mx = gx * want, mz = gz * want;
    if (want > 0) {
      const dx = gx + sx * 1.3, dz = gz + sz * 1.3, a = Math.atan2(dx, dz); u.hd = turnTo(u.hd, a, d.turn * DT); const off = Math.abs(angDiff(u.hd, a)); const f = d.cls === 'inf' || air ? 1 : off > 1.1 ? (d.loc === 'wheel' ? .3 : .05) : Math.max(.25, 1 - off * .7);
      const acc = d.speed * (d.cls === 'inf' ? 8 : 1.6) * DT; u.spd += Math.max(-acc * 2, Math.min(acc, want * f - u.spd)); const h = air ? Math.atan2(gx, gz) : u.hd; mx = Math.sin(h) * u.spd; mz = Math.cos(h) * u.spd;
    } else { u.spd *= .8; if (u.spd < .1) u.spd = 0; mx = Math.sin(u.hd) * u.spd; mz = Math.cos(u.hd) * u.spd; }
    if (push > .04) { mx += sx * d.speed * .55; mz += sz * d.speed * .55; }
    let nx = u.x + mx * DT, nz = u.z + mz * DT; const px = u.x, pz = u.z;
    if (mx || mz) {
      if (this.passAt(nx, nz, u)) { u.x = nx; u.z = nz; } else if (this.passAt(nx, u.z, u)) { u.x = nx; } else if (this.passAt(u.x, nz, u)) { u.z = nz; } else if (!this.passAt(u.x, u.z, u)) { const c = this.freeNear(u.x, u.z, u.type); u.x += (c.x - u.x) * .1; u.z += (c.z - u.z) * .1; }
      this.hashMove(u);
    }
    if (want > 0) { const mv = Math.hypot(u.x - px, u.z - pz); u.stuck = mv < want * DT * .22 && u.spd < want * .9 + 1 ? u.stuck + DT : Math.max(0, u.stuck - DT * 2); if (u.stuck > 2.2) { u.stuck = 0; u.fails = (u.fails || 0) + 1; if (u.path) { this.requestPath(u, u.gx, u.gz); const a = this.rnd() * 6.28; nx = u.x + Math.cos(a); nz = u.z + Math.sin(a); if (this.passAt(nx, nz, u)) { u.x = nx; u.z = nz; this.hashMove(u); } } if (u.fails > 3 && u.order.t === 'move') { u.path = null; u.fails = 0; this.nextOrder(u); } } }
    const g = this.h(u.x, u.z);
    if (air) { const tgt = (u.order.t === 'rearm' || u.landT > this.time) && !u.path ? d.land ?? 1.6 : d.alt; u.alt += Math.max(-6 * DT, Math.min(7 * DT, tgt - u.alt)); u.y += (Math.max(g, 0) + u.alt - u.y) * .25; } else { if (u.drop > 0) u.drop = Math.max(0, u.drop - 6 * DT); u.y = g + (u.drop || 0); }
  }
  nextOrder(u) { const o = u.queue.shift(); this.setOrder(u, o || { t: 'idle' }); if (!o) { u.hx = u.x; u.hz = u.z; } }

  // ---------- unit brain ----------
  tickUnit(u) {
    if (u.d.heal && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.d.heal * DT); if (u.rank >= 2 && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp * .01 * DT);
    const armed = u.d.w.length > 0; u.think -= DT; const scan = u.think <= 0; if (scan) u.think = .35 + this.rnd() * .15;
    if (u.aboard) { const c = this.ents.get(u.inside); if (c) { u.x = c.x; u.z = c.z; u.y = c.y; } return; }
    if (u.inside) { if (armed) { let t = this.ents.get(u.tgt); const w = WEAPONS[u.d.w[0]]; if (scan || !t) u.tgt = scan ? this.acquire(u, w.range + 5) : 0; t = this.ents.get(u.tgt); this.tickWeapons(u, t, true); } return; }
    if (u.drop > 0) { this.moveUnit2(u, 0, 0, 0); return; }
    const o = u.order; let t = u.tgt ? this.ents.get(u.tgt) : null; if (t && (t.inside > 0 || !this.enemy(u.p, t.p) || !this.visible(u.p, t))) { t = null; u.tgt = 0; }
    const maxR = armed ? Math.max(...u.d.w.map((k) => this.range(u, WEAPONS[k]))) : 0;
    if (u.d.ammo && u.ammo <= 0 && o.t !== 'rearm') { this.setOrder(u, { t: 'rearm', back: o.t === 'amove' ? o : null }); }
    switch (u.order.t) {
      case 'idle':
        if (armed) { if (scan && !u.burst) u.tgt = this.acquire(u, Math.max(maxR, Math.min(u.d.sight, maxR + 12))) || this.foe(u, maxR)?.id || 0; t = this.ents.get(u.tgt);
          if (t) { const d = this.distTo(u, t), post = Math.hypot(u.x - u.hx, u.z - u.hz); if (d > maxR && post < (u.helpT > this.time ? AID : 18) && !u.d.still) { if (scan && (!u.path || u.chase !== t.id)) { u.chase = t.id; this.requestPath(u, t.x, t.z); } } else if (d > maxR && post > 18) { if (scan && u.chase !== -1) { u.chase = -1; this.requestPath(u, u.hx, u.hz); } } else { u.path = null; u.chase = 0; } }
          else if (scan && !u.path && Math.hypot(u.x - u.hx, u.z - u.hz) > 7) this.requestPath(u, u.hx, u.hz);
          this.tickWeapons(u, t, true); }
        break;
      case 'move':
        if (!u.path && !u.wantPath) { if (o.go && Math.hypot(u.x - u.gx, u.z - u.gz) < 7 || u.nopath > 2 || (o.tries || 0) > 5) { u.nopath = 0; this.nextOrder(u); break; } o.go = true; o.tries = (o.tries || 0) + 1; this.requestPath(u, o.x, o.z); }
        if (armed) { if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), !u.d.still && u.d.cls !== 'inf'); }
        break;
      case 'amove': {
        if (scan && !u.burst) u.tgt = this.acquire(u, Math.max(maxR, Math.min(u.d.sight, maxR + 8))) || this.foe(u, maxR)?.id || 0; t = this.ents.get(u.tgt);
        if (t) { const inR = this.tickWeapons(u, t, false); if (inR) { u.path = null; u.chase = 0; } else if (scan) { if (!u.path || u.chase !== t.id) { u.chase = t.id; this.requestPath(u, t.x, t.z); } } }
        else { this.tickWeapons(u, null); if (u.chase) { u.chase = 0; u.path = null; } if (!u.path && !u.wantPath) { if (o.go && Math.hypot(u.x - o.x, u.z - o.z) < 8 || u.nopath > 2 || (o.tries || 0) > 14) { u.nopath = 0; this.nextOrder(u); break; } o.go = true; o.tries = (o.tries || 0) + 1; this.requestPath(u, o.x, o.z); } }
        break; }
      case 'attack': {
        t = this.ents.get(o.id); if (!t || t.inside > 0 || (!this.enemy(u.p, t.p))) { this.nextOrder(u); break; }
        if (u.d.demo && t.kind === 'b' && !this.weaponsOf(t).length) { if (this.distTo(u, t) < REACH) { this.tryEnter(u, t); break; } if (!u.path && !u.wantPath) this.approach(u, t); break; }
        u.tgt = t.id; const w = this.weaponVs(u, t); if (!w) { this.nextOrder(u); break; } const d = this.distTo(u, t), far = d > maxR || !this.visible(u.p, t), inR = !far && this.tickWeapons(u, t, u.d.cls !== 'inf');
        if (far) { if (scan) u.opp = this.acquire(u, maxR); const q = this.ents.get(u.opp); this.tickWeapons(u, q && this.visible(u.p, q) ? q : null, !u.d.still && !!u.d.turret); } // on the way there a turret deals with whoever stands beside the road
        if (inR && d < maxR * .94) u.path = null; else if (d < w.min) { if (!u.path) { const a = Math.atan2(u.x - t.x, u.z - t.z); const c = this.freeNear(t.x + Math.sin(a) * w.min * 1.4, t.z + Math.cos(a) * w.min * 1.4, u.type); this.requestPath(u, c.x, c.z); } } else if (!inR && (!u.path || (scan && this.rnd() < .25)) && !u.wantPath) this.approach(u, t);
        break; }
      case 'guard': { const g = o.id && this.ents.get(o.id); const x = g ? g.x : o.x, z = g ? g.z : o.z; if (scan) { u.tgt = this.acquire(u, maxR + 6) || this.foe(u, maxR)?.id || 0; if (!u.tgt && Math.hypot(u.x - x, u.z - z) > 9) this.requestPath(u, x + (this.rnd() - .5) * 8, z + (this.rnd() - .5) * 8); } t = this.ents.get(u.tgt); if (t) { const r = this.tickWeapons(u, t, true); if (r) u.path = null; else if (scan && !u.path) this.requestPath(u, t.x, t.z); } else this.tickWeapons(u, null); break; }
      case 'unload': if (scan) u.tgt = this.acquire(u, maxR); this.tickWeapons(u, this.ents.get(u.tgt), true); this.tickUnload(u, o); break;
      case 'enter': { t = this.ents.get(o.id); if (t && t.kind === 'u') { // into a transport: walk up to it, and a helicopter comes down for whoever is close
        if (!t.d.carry || t.p !== u.p || u.d.cls !== 'inf' || t.cargo.length >= t.d.carry) { this.nextOrder(u); break; } const d = this.distTo(u, t); if (d < 16 && t.d.alt && !t.path) t.landT = this.time + .7;
        if (d < t.d.r + 2.4 && !(t.alt > 2)) { this.board(u, t); return; } if (d < t.d.r + 1.6) { u.path = null; break; } if (!u.wantPath && (!u.path || scan && Math.hypot(u.gx - t.x, u.gz - t.z) > 5)) { if (!u.path && (o.tries = (o.tries || 0) + 1) > 25) { this.nextOrder(u); break; } this.requestPath(u, t.x, t.z); } break; }
        if (!t || t.kind !== 'b') { this.nextOrder(u); break; } if (this.distTo(u, t) < REACH) { if (!this.tryEnter(u, t) && !u.dead) this.nextOrder(u); return; } if (!u.path && !u.wantPath) { o.tries = (o.tries || 0) + 1; if (o.tries > 8) { this.nextOrder(u); break; } this.approach(u, t); } break; }
      case 'harvest': this.tickHarvest(u, o); break;
      case 'rearm': { if (!u.path) { const pads = this.blds.filter((b) => b.p === u.p && b.type === 'airfield' && b.build >= 1); if (!pads.length) { if (!u.d.ammo) { this.nextOrder(u); break; } u.ammo = Math.min(u.d.ammo, u.ammo + .25 * DT); if (u.ammo >= 4) { this.nextOrder(u); } break; } let b = null, bd = 1e9; for (const p of pads) { const d = Math.hypot(p.x - u.x, p.z - u.z); if (d < bd) { bd = d; b = p; } } if (bd > 9) { const a = u.id * 2.4; this.requestPath(u, b.x + Math.cos(a) * 5, b.z + Math.sin(a) * 4); } else if (u.alt < 3) { if (u.d.ammo) u.ammo += 2.2 * DT; u.hp = Math.min(u.mhp, u.hp + 22 * DT); if (u.ammo >= (u.d.ammo || 0) && u.hp > u.mhp * .95) { u.ammo = u.d.ammo || 0; if (o.back) this.setOrder(u, o.back); else this.nextOrder(u); } } } break; }
    }
    if (u.dead || u.inside) return; if (u.d.turret && !u.tgt) u.tur = turnTo(u.tur, u.hd, u.d.turret * .5 * DT); this.moveUnit(u);
  }
  approach(u, t) { if (t.kind === 'u' || u.d.alt) return this.requestPath(u, t.x, t.z); const w = t.d.w * 2 + 1.6, h = t.d.h * 2 + 1.6; let dx = Math.max(-w, Math.min(w, u.x - t.x)), dz = Math.max(-h, Math.min(h, u.z - t.z)); if (Math.abs(dx) < w && Math.abs(dz) < h) dz = h; const c = this.freeNear(t.x + dx, t.z + dz, u.type, 6, false); this.requestPath(u, c.x, c.z); }
  tickHarvest(u, o) {
    const p = this.players[u.p];
    if (u.load < u.d.harv && !o.home) {
      let n = o.node != null ? this.nodes[o.node] : null; if (!n || n.amt <= 1) { n = this.bestNode(u); o.node = n ? n.id : null; if (!n) { if (u.load > 0) o.home = true; return; } }
      const d = Math.hypot(n.x - u.x, n.z - u.z); if (d < 9.5) { u.path = null; const a = Math.min(38 * DT, n.amt, u.d.harv - u.load); u.load += a; n.amt -= a; u.loading = true; if (u.load >= u.d.harv - .01) { o.home = true; u.loading = false; } } else { u.loading = false; if (!u.path && !u.wantPath) { const a = u.id * 2.4; this.requestPath(u, n.x + Math.cos(a) * 7.5, n.z + Math.sin(a) * 7.5); } }
    } else {
      o.home = true; let dp = this.ents.get(o.dep); if (!dp || dp.p !== u.p) { let bd = 1e9; dp = null; for (const b of this.blds) if (b.p === u.p && b.type === 'depot' && b.build >= 1) { const d = Math.hypot(b.x - u.x, b.z - u.z); if (d < bd) { bd = d; dp = b; } } o.dep = dp?.id; if (!dp) return; u.path = null; }
      const d = this.distTo(u, dp); if (d < 5) { u.path = null; const a = Math.min(130 * DT, u.load); u.load -= a; const v = a * p.income; p.credits += v; p.stats.earned += v; if (u.load <= .01) { u.load = 0; o.home = false; o.dep = 0; } } else if (!u.path && !u.wantPath) { const c = this.freeNear(dp.x + ((u.id % 3) - 1) * 4, dp.z + dp.d.h * 2 + 2, u.type, 6, false); this.requestPath(u, c.x, c.z); }
    }
  }
  bestNode(u) { let b = null, bs = 1e9; const pl = this.players[u.p]; let dep = this.blds.filter((q) => q.p === u.p && q.type === 'depot'); for (const n of this.nodes) { if (n.amt < 150 || !pl.seen[cellOf(n.z) * N + cellOf(n.x)]) continue; const d = dep.length ? Math.min(...dep.map((q) => Math.hypot(q.x - n.x, q.z - n.z))) : Math.hypot(u.x - n.x, u.z - n.z); const busy = this.units.filter((q) => q !== u && q.p === u.p && q.d.harv && q.order.node === n.id).length; const s = d + busy * 7 + Math.hypot(u.x - n.x, u.z - n.z) * .2; if (s < bs) { bs = s; b = n; } } return b; }

  tickBuilding(b) {
    if (b.build < 1) { b.build = Math.min(1, b.build + DT / 3.2); if (b.build >= 1) { this.dirtyPlayers = true; this.ev('done', { e: b }); if (b.type === 'depot' && b.p >= 0) { const c = this.freeNear(b.x, b.z + b.d.h * 2 + 2, 'truck'); const u = this.addUnit('truck', b.p, c.x, c.z); this.setOrder(u, { t: 'harvest' }); } } return; }
    if (b.p < 0) return; const p = this.players[b.p];
    if (b.d.income) { const v = b.d.income * DT * p.income; p.credits += v; p.stats.earned += v; }
    if (b.repair) { if (b.hp >= b.mhp) b.repair = false; else { const h = b.mhp * .02 * DT, c = h / b.mhp * b.d.cost * .35; if (p.credits >= c) { p.credits -= c; b.hp = Math.min(b.mhp, b.hp + h); } } }
    if (b.type === 'repair' && this.powered(p) && this.tick % 4 === 0) { let n = 0; this.near(b.x, b.z, 16, (u) => { if (n < 4 && u.p === b.p && u.d.cls === 'veh' && u.hp < u.mhp && !u.moving) { const h = u.mhp * .05 * DT * 4, c = h / u.mhp * u.d.cost * .25; if (p.credits >= c) { p.credits -= c; u.hp = Math.min(u.mhp, u.hp + h); u.fix = this.time; n++; } } }); }
    if (b.type === 'hospital' && this.powered(p) && this.tick % 4 === 0) this.near(b.x, b.z, 18, (u) => { if (u.p === b.p && u.d.cls === 'inf' && u.hp < u.mhp) { const h = u.mhp * .06 * DT * 4, c = h / u.mhp * u.d.cost * .15; if (p.credits >= c) { p.credits -= c; u.hp = Math.min(u.mhp, u.hp + h); u.fix = this.time; } } });
    if (b.d.charges && this.tick % 3 === 0 && !(b.wait > this.time)) { let hit = null; this.near(b.x, b.z, 5.6, (u) => { if (!hit && u.d.cls === 'veh' && this.enemy(b.p, u.p) && this.distTo(u, b) < u.d.r * .5) hit = u; }); if (hit) { b.wait = this.time + .7; this.blast(hit.x, hit.z, 3.6, 420, 'mine', b.p, 'mine', b, hit); b.spotted |= hit.p >= 0 ? this.teamBits(hit.p) : 0; b.hp -= b.mhp / b.d.charges; if (b.hp <= 1) { this.remove(b); return; } } }
    if (b.d.wp.length) { b.think -= DT; const on = b.d.pow === 0 || this.powered(p), R = WEAPONS[b.d.wp[0]].range; let t = this.ents.get(b.tgt); if (b.think <= 0) { b.think = .35; b.tgt = on ? this.acquire(b, R) : 0; t = this.ents.get(b.tgt); } if (t && this.distTo(b, t) > R + 2) t = null; this.tickWeapons(b, on ? t : null, true); }
  }

  // ---------- vision ----------
  teamBits(pid) { let m = 0; for (const q of this.players) if (q.team === this.players[pid].team) m |= 1 << q.id; return m; }
  spotMines() {
    for (const m of this.blds) if (m.d.hidden && m.p >= 0) { this.near(m.x, m.z, 16, (u) => { if (u.d.eng && this.enemy(u.p, m.p)) m.spotted |= this.teamBits(u.p); }); for (const b of this.blds) if (b.d.detect && b.build >= 1 && b.p >= 0 && this.enemy(b.p, m.p) && Math.hypot(b.x - m.x, b.z - m.z) < b.d.detect) m.spotted |= this.teamBits(b.p); }
  }
  updateVision() {
    for (const p of this.players) p.vis.fill(0);
    const stamp = (team, x, z, r) => { const c = cellOf(x), d = cellOf(z), R = Math.ceil(r / CELL), r2 = (r / CELL) ** 2; for (let j = -R; j <= R; j++) { const zz = d + j; if (zz < 0 || zz >= N) continue; const w = Math.floor(Math.sqrt(Math.max(0, r2 - j * j))); const a = Math.max(0, c - w), b = Math.min(N - 1, c + w); for (const p of team) { p.vis.fill(1, zz * N + a, zz * N + b + 1); p.seen.fill(1, zz * N + a, zz * N + b + 1); } } };
    const teams = this.players.map((p) => this.players.filter((q) => q.team === p.team));
    for (const u of this.units) if (!u.inside) stamp(teams[u.p], u.x, u.z, u.d.sight); for (const b of this.blds) if (b.p >= 0) stamp(teams[b.p], b.x, b.z, b.build < 1 ? 28 : b.d.sight);
    for (const p of this.players) { p.reveals = p.reveals.filter((r) => r.until > this.time); for (const r of p.reveals) stamp([p], r.x, r.z, r.r); }
    // remember enemy buildings as last seen
    for (const p of this.players) { for (const b of this.blds) if (this.visible(p.id, b)) p.known.set(b.id, { id: b.id, type: b.type, p: b.p, x: b.x, z: b.z }); for (const [id, k] of p.known) if (!this.ents.has(id) && p.vis[cellOf(k.z) * N + cellOf(k.x)]) p.known.delete(id); }
  }
  step() {
    if (this.over && this.time > this.over.t + 4) return; this.time += DT; this.tick++;
    for (const u of this.units) { u.px = u.x; u.pz = u.z; u.py = u.y; u.phd = u.hd; u.ptur = u.tur; } for (const b of this.blds) b.ptur = b.tur;
    for (let i = this.delayed.length - 1; i >= 0; i--) if (this.delayed[i].t <= this.time) { const f = this.delayed[i].f; this.delayed.splice(i, 1); f(); }
    for (let n = 0, k = 0; k < 5 && n < this.pathQ.length; n++) { this.solvePath(this.pathQ[n]); k++; if (k === 5 || n === this.pathQ.length - 1) this.pathQ.splice(0, n + 1); }
    for (const p of this.players) if (p.alive) { this.tickProd(p); for (const k in p.powers) { const o = p.powers[k]; if (o.ok && o.t > 0 && this.powered(p)) { o.t -= DT; if (o.t <= 0) { o.t = 0; this.ev('powerReady', { p: p.id, k }); } } } }
    for (const b of this.blds.slice()) if (!b.dead) this.tickBuilding(b); for (const u of this.units.slice()) if (!u.dead) this.tickUnit(u); this.tickProjs(); this.tickFires(); if (this.tick % 10 === 3) this.spotMines();
    for (const n of this.nodes) if (n.amt < n.max) n.amt = Math.min(n.max, n.amt + 7 * DT); // convoys slowly restock every site
    if (this.dirtyPlayers) this.refreshPlayers(); if (this.tick % 5 === 0) this.updateVision();
    for (const p of this.players) if (p.ai && p.alive && !this.over) p.ai.step();
    if (this.tick % 20 === 0) this.checkEnd();
  }
  checkEnd() {
    if (this.over) return;
    for (const p of this.players) if (p.alive && !this.blds.some((b) => b.p === p.id && !b.d.neutral && !b.d.minor) && !this.units.some((u) => u.p === p.id && u.d.deploy)) { p.alive = false; this.ev('defeat', { p: p.id }); for (const u of this.units.slice()) if (u.p === p.id) this.kill(u, null); }
    const teams = new Set(this.players.filter((p) => p.alive).map((p) => p.team)); if (teams.size <= 1) { this.over = { team: [...teams][0] ?? -1, t: this.time }; this.ev('over', { team: this.over.team }); }
  }
  surrender(pid) { for (const b of this.blds.slice()) if (b.p === pid) { if (b.d.neutral) { this.eject(b); b.p = -1; } else this.kill(b, null); } for (const u of this.units.slice()) if (u.p === pid) this.kill(u, null); this.checkEnd(); }
}
