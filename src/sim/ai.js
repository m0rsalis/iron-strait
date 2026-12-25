// Skirmish AI. It plays through the same command interface as a human and only sees what its own
// units have scouted. Difficulty changes reaction time, economy targets, unit choice and tactics.
import { CELL, DT, UNITS, BUILDINGS, WEAPONS, WARHEAD, POWERS } from './data.js';
import { N, HALF } from './map.js';
import { cellOf, cellPos } from './world.js';

const CFG = [
  { econ: 4.5, army: 5, trucks: 3, depots: 1, wave: 2600, waveMax: 6000, grow: 1.1, def: 2, factories: 1, first: 330, idle: .5, react: 6 },
  { econ: 2.2, army: 2.5, trucks: 4, depots: 1, wave: 4000, waveMax: 11000, grow: 1.18, def: 4, factories: 1, first: 250, idle: .5, react: 3 },
  { econ: 1.1, army: 1.2, trucks: 8, depots: 2, wave: 6000, waveMax: 18000, grow: 1.22, def: 5, factories: 2, first: 200, idle: 1, react: 1.2, harass: 1, retreat: 1, counter: 1 },
  { econ: .6, army: .6, trucks: 11, depots: 3, wave: 8000, waveMax: 26000, grow: 1.25, def: 6, factories: 4, first: 170, idle: 1, react: .5, harass: 2, retreat: 1, counter: 1, micro: 1 },
];
const val = (u) => u.d.cost * (.3 + .7 * u.hp / u.mhp);

export class AI {
  constructor(w, p) { this.w = w; this.p = p; this.lv = p.level; this.c = CFG[p.level]; this.tE = 1 + w.rnd(); this.tA = 3 + w.rnd() * 2; this.tP = 20; this.squads = []; this.wave = this.c.wave * (.85 + w.rnd() * .3); this.lastWave = 0; this.scouts = []; this.failPlace = 0; this.threat = null; p.ai = this; }
  get mine() { return this.w.units.filter((u) => u.p === this.p.id); }
  get blds() { return this.w.blds.filter((b) => b.p === this.p.id && !b.d.neutral); }
  cmd(us, o) { this.w.command(this.p.id, us.map((u) => u.id), o); }
  step() {
    this.tE -= DT; this.tA -= DT; this.tP -= DT;
    if (this.tE <= 0) { this.tE = this.c.econ * (.8 + this.w.rnd() * .4); this.economy(); }
    if (this.tA <= 0) { this.tA = this.c.army * (.8 + this.w.rnd() * .4); this.army(); if (this.c.micro) this.micro(); }
    if (this.tP <= 0) { this.tP = 6; this.powers(); }
  }
  onHit(t, src) {
    if (t.kind !== 'b' && !t.d.harv) return; const e = src?.id && this.w.ents.get(src.id); const T = this.w.time;
    if (!this.threat || T - this.threat.t > this.c.react) this.threat = { x: e ? e.x : t.x, z: e ? e.z : t.z, t: T, fresh: true };
    if (t.d.harv && this.lv >= 1 && t.order.t === 'harvest' && t.hp < t.mhp * .6 && T - (t.fled || -99) > 15) { t.fled = T; t.order.home = true; t.path = null; }
  }

  // ---------- economy and building ----------
  want() {
    const p = this.p, T = this.w.time, lv = this.lv, need = [], c = { ...p.count }; for (const k in p.count) if (k[0] === '_') c[k.slice(1)] = (c[k.slice(1)] || 0) + 1; // count sites under construction
    if (!c.hq) return null;
    if (!c.power) return 'power'; if (p.use + 30 > p.pow && c.depot) return 'power';
    if (!c.depot) return 'depot'; if (!c.barracks) return 'barracks'; if (!c.factory) return 'factory';
    if (p.pow - p.use < 60) need.push('power');
    // money that piles up means too few production lines: those come before anything that only earns more
    if (p.credits > 3500 && T > 150) { if ((c.factory || 0) < this.c.factories) need.push('factory'); if ((c.barracks || 0) < 2 && lv >= 2) need.push('barracks'); }
    const army = this.w.units.filter((u) => u.p === p.id && u.d.w.length).length, safe = lv < 2 || army > (lv === 3 ? 14 : 12) + T / 60; // strong players tech up only behind a standing army
    if (!c.radar && T > [260, 170, 120, 100][lv]) need.push('radar');
    if ((c.depot || 0) < this.c.depots && T > 200) need.push('depot');
    if (c.radar && !c.repair && lv >= 1 && T > 280) need.push('repair');
    if (safe && c.radar && !c.airfield && lv >= 1 && T > [0, 420, 330, 280][lv]) need.push('airfield');
    if (safe && c.radar && !c.tech && T > [900, 480, 360, 300][lv]) need.push('tech');
    if (lv >= 1 && !c.hospital && T > [0, 460, 380, 300][lv] && this.mine.filter((u) => u.d.cls === 'inf').length >= 8) need.push('hospital');
    if ((c.fuel || 0) < [1, 2, 3, 3][lv] && c.radar && p.credits > [3200, 2900, 2600, 2400][lv] + (c.fuel || 0) * 500) need.push('fuel');

    if (safe && c.tech && !c.silo && lv >= 1 && T > [0, 900, 720, 600][lv] && p.credits > 3500) need.push('silo');
    return need.find((t) => this.w.canBuild(p, t)) || null;
  }
  economy() {
    const w = this.w, p = this.p, q = p.q, mine = this.mine; const T = w.time;
    const s = q.s[0]; if (s) { if (s.done) this.placeIt(s.type); } else { const t = this.want(); if (t) w.startProd(p.id, t); }
    const d = q.d[0], c = p.count; if (d) { if (d.done) this.placeIt(d.type); } else if (c.factory && T > 150 && p.credits > 900) {
      const nd = (c.bunker || 0) + (c.atgun || 0) + (c.sam || 0), lv = this.lv, few = (t, a, from) => (c[t] || 0) + (c['_' + t] || 0) < a[lv] && T > from && w.canBuild(p, t), cap = this.c.def + Math.floor(T / 240) * (this.lv >= 1 ? 1 : 0); const air = this.enemyAir();
      if (nd < cap) { let t = (c.bunker || 0) <= (c.atgun || 0) ? 'bunker' : 'atgun'; if (c.radar && ((air && (c.sam || 0) < 3) || (this.lv >= 1 && !(c.sam) && T > 420))) t = 'sam'; if (w.canBuild(p, t)) w.startProd(p.id, t); }
      // beyond the guns: mines on the way in, a tower to see far, and howitzers that use what it sees
      else if (p.credits > 1500 && few('tower', [0, 1, 1, 2], 260)) w.startProd(p.id, 'tower'); else if (p.credits > 1300 && few('mines', [0, 2, 4, 6], 280)) w.startProd(p.id, 'mines'); else if (p.credits > 3000 && p.pow - p.use > 40 && few('howpit', [0, 1, 2, 3], 420)) w.startProd(p.id, 'howpit');
    }
    // rebuild a lost command centre
    if (!c.hq) { const m = mine.find((u) => u.d.deploy); if (m) { if (m.order.t === 'idle' && !w.deploy(m)) this.cmd([m], { t: 'scatter' }); } else if (this.lv >= 1 && !q.veh.some((x) => x.type === 'mcv')) { if (w.canBuild(p, 'mcv')) { w.startProd(p.id, 'mcv'); q.veh.unshift(q.veh.pop()); } } }
    if (this.lv >= 1) for (const b of this.blds) if (b.hp < b.mhp * .75 && p.credits > 500) b.repair = true;
    if (w.rnd() > this.c.idle) return; // lower levels leave factories idle now and then
    const trucks = mine.filter((u) => u.d.harv).length + q.veh.filter((x) => x.type === 'truck').length;
    const saving = s && !s.done && s.wait; const reserve = saving ? 1200 : 150;
    if (c.factory && c.depot && trucks < Math.min(this.c.trucks, 1 + (c.depot || 0) * 4) && w.nodes.some((n) => n.amt > 0) && !q.veh.some((x) => x.type === 'truck')) { if (w.startProd(p.id, 'truck') && q.veh.length > 1) { const it = q.veh.pop(); q.veh.splice(q.veh[0].t > .3 ? 1 : 0, 0, it); } }
    const oilLeft = w.blds.some((b) => b.type === 'oil' && b.p !== p.id && p.seen[cellOf(b.z) * N + cellOf(b.x)] && !(b.p >= 0 && w.players[b.p].team === p.team));
    if (this.lv >= 1 && oilLeft && T > 110 && !mine.some((u) => u.d.eng) && !q.inf.some((x) => x.type === 'eng') && p.credits > 700 && w.rnd() < .3) w.startProd(p.id, 'eng');
    // bankrupt with no trucks: sell something non-essential to restart the economy
    if (this.lv >= 1 && !trucks && p.credits < 900 && c.factory) { const o = ['silo', 'hospital', 'tech', 'airfield', 'repair', 'radar', 'barracks'].map((t) => this.blds.find((b) => b.type === t && b.build >= 1)).find(Boolean); if (o) { w.sell(p.id, o); return; } }
    if (!trucks && c.factory && c.depot && p.credits < 1400) return;
    if (p.credits < reserve) return;
    const cap = this.lv >= 2 ? 2 : 1;
    if (c.barracks && q.inf.length < cap) { const n = mine.filter((u) => u.d.cls === 'inf').length; if (n < [10, 16, 20, 24][this.lv] || (n < 40 && p.credits > 5000)) w.startProd(p.id, this.pickInf(mine)); }
    if (c.factory && q.veh.length < cap) { const t = this.pickVeh(mine); if (t) w.startProd(p.id, t); }
    if (c.airfield && q.air.length < 1 && p.credits > 1500 && mine.filter((u) => u.type === 'heli').length < [0, 3, 5, 8][this.lv]) w.startProd(p.id, 'heli');
  }
  enemySeen() { return this.w.units.filter((u) => this.w.enemy(this.p.id, u.p) && this.w.visible(this.p.id, u)); }
  enemyAir() { if (this.enemySeen().some((u) => u.d.alt)) this.airT = this.w.time; return this.airT && this.w.time - this.airT < 180; }
  mix() { const m = this.mixC ||= { heavy: 1, light: 1, inf: 1 }; for (const u of this.enemySeen()) if (m[u.d.armor] !== undefined) m[u.d.armor] += u.d.cost / 1000; for (const k in m) m[k] = Math.max(.5, m[k] * .97); return m; }
  pick(o) { let s = 0; for (const k in o) s += o[k]; let r = this.w.rnd() * s; for (const k in o) if ((r -= o[k]) <= 0) return k; return Object.keys(o)[0]; }
  pickInf() { const c = this.p.count, m = this.c.counter ? this.mix() : { heavy: 1, light: 1, inf: 1 }; const n = (t) => this.w.units.filter((u) => u.p === this.p.id && u.type === t).length, o = { rifle: .9 * m.inf + .6, mgun: .5 * m.inf + .25, at: .7 * m.heavy + .4 * m.light }; if (c.factory && this.lv >= 1 && n('mortar') < 4) o.mortar = .3 + .15 * m.inf; if (c.radar && n('flame') < 4) o.flame = .2 + .15 * m.inf; if (c.radar && this.enemyAir()) o.aa = 1.2; if (c.tech && this.lv >= 2) o.spec = .35; return this.pick(o); }
  pickVeh(mine) {
    const c = this.p.count, m = this.c.counter ? this.mix() : { heavy: 1, light: 1, inf: 1 }; const n = (t) => mine.filter((u) => u.type === t).length;
    if (!n('jeep') && this.w.time < 240 && this.lv >= 1) return 'jeep';
    const o = { tank: 1.5 + m.light + m.heavy * .8, ifv: .8 + m.inf * .9 + m.light * .3 }; if (c.radar && this.lv >= 1 && n('arty') < 5) o.arty = .7; if (c.tech && n('mlrs') < 4) o.mlrs = .7; if (c.radar && this.enemyAir() && n('spaa') < 5) o.spaa = 2.2; else if (c.radar && this.lv >= 2 && !n('spaa')) o.spaa = .5; if (c.radar && n('td') < [2, 3, 5, 6][this.lv]) o.td = .3 + m.heavy * .35; if (c.tech && this.p.credits > 1700) o.heavy = 1.2 + m.heavy * .9 + m.light * .4; return this.pick(o);
  }
  placeIt(type) {
    const w = this.w, p = this.p, d = BUILDINGS[type], hq = this.blds.find((b) => b.type === 'hq') || this.blds[0]; if (!hq) return; const own = this.blds; let best = null, bs = 1e9; const ec = this.enemyDir();
    const def = d.tab === 'd', pad = def ? 0 : 1; const nodes = w.nodes.filter((n) => n.amt > 2000);
    const depots = own.filter((b) => b.type === 'depot');
    const x0 = Math.min(...own.map((b) => b.cx)) - 9, x1 = Math.max(...own.map((b) => b.cx + b.d.w)) + 6, z0 = Math.min(...own.map((b) => b.cz)) - 9, z1 = Math.max(...own.map((b) => b.cz + b.d.h)) + 6; const st = def ? 2 : 1;
    for (let z = z0; z <= z1; z += st) for (let x = x0; x <= x1; x += st) {
      if (x < 1 || z < 1 || x + d.w >= N - 1 || z + d.h >= N - 1) continue; const px = (x + d.w / 2) * CELL - HALF, pz = (z + d.h / 2) * CELL - HALF, dh = Math.hypot(px - hq.x, pz - hq.z); let s;
      if (type === 'depot') { const l = nodes.map((n) => Math.hypot(n.x - px, n.z - pz) + (depots.some((q) => Math.hypot(q.x - n.x, q.z - n.z) < 34) ? 60 : 0)); s = l.length ? Math.min(...l) : dh; }
      else if (def) { const f = ((px - hq.x) * ec.x + (pz - hq.z) * ec.z); s = Math.abs(dh - ({ mines: 62, howpit: 24, tower: 50 }[type] || 44)) - f * (type === 'howpit' ? .15 : .55); for (const b of own) if (b.d.tab === 'd') { const q = Math.hypot(b.x - px, b.z - pz); if (q < 20) s += (20 - q) * (type === b.type ? 2.4 : 1.2); } }
      // fuel goes up in a great fire: behind the base and away from everything else
      else if (type === 'fuel') { s = Math.abs(dh - 42) + ((px - hq.x) * ec.x + (pz - hq.z) * ec.z) * .5; for (const b of own) { const q = Math.hypot(b.x - px, b.z - pz) - b.r; if (q < 18) s += (18 - q) * 1.6; } }
      else if (type === 'hospital') s = Math.abs(dh - 30) - ((px - hq.x) * ec.x + (pz - hq.z) * ec.z) * .3 + w.rnd() * 4;
      else s = Math.abs(dh - 24) + w.rnd() * 4;
      if (s >= bs || !w.canPlace(p.id, type, x, z)) continue; let ok = true;
      if (pad) for (let j = -1; j <= d.h + (d.prod || type === 'depot' ? 1 : 0) && ok; j++) for (let i = -1; i <= d.w && ok; i++) { const k = (z + j) * N + x + i; if (w.block[k] === 4 || (type !== 'depot' && w.map.roadCell[k] && w.rnd() < .5)) ok = false; }
      if (ok) { bs = s; best = [x, z]; }
    }
    if (best) { w.place(p.id, type, best[0], best[1]); this.failPlace = 0; } else if (++this.failPlace > 4) { w.cancelProd(p.id, type); this.failPlace = 0; }
  }
  enemyDir() { const e = this.enemies()[0], s = this.p.start; const t = e ? e.start : { x: 0, z: 0 }; const l = Math.hypot(t.x - s.x, t.z - s.z) || 1; return { x: (t.x - s.x) / l, z: (t.z - s.z) / l }; }
  enemies() { const s = this.p.start; return this.w.players.filter((q) => q.alive && this.w.enemy(this.p.id, q.id)).sort((a, b) => Math.hypot(a.start.x - s.x, a.start.z - s.z) - Math.hypot(b.start.x - s.x, b.start.z - s.z)); }

  // ---------- army ----------
  army() {
    const w = this.w, T = w.time, mine = this.mine; const inSquad = new Set(this.squads.flatMap((s) => s.ids));
    const R = this.raid; const fighters = mine.filter((u) => u.d.w.length && !u.inside && !u.d.alt && u.type !== 'apc' && !(R && R.ids.includes(u.id))); let pool = fighters.filter((u) => !inSquad.has(u.id) && !this.scouts.includes(u.id) && !u.fixing);
    this.scout(mine); this.engineers(mine); if (w.map.city && this.lv >= 1) this.occupy(mine, pool); if (this.lv >= 2) this.raiding(mine, pool);
    for (const u of mine) if (u.d.harv && u.order.t === 'idle') this.cmd([u], { t: 'harvest' });
    const hq = this.blds.find((b) => b.type === 'hq') || this.blds[0] || this.p.start, dir = this.enemyDir(); const post = w.freeNear(hq.x + dir.x * 38, hq.z + dir.z * 38, 'tank', 14, false);
    // defend
    if (this.threat && T - this.threat.t < 12) {
      const near = this.enemySeen().filter((e) => Math.hypot(e.x - this.threat.x, e.z - this.threat.z) < 45), ev = near.reduce((a, u) => a + val(u), 0);
      if (this.threat.fresh || near.length) { this.threat.fresh = false; const resp = pool.filter((u) => u.order.t !== 'attack' && Math.hypot(u.x - this.threat.x, u.z - this.threat.z) > 14); if (resp.length) this.cmd(resp, { t: 'amove', x: this.threat.x, z: this.threat.z });
        const pv = pool.reduce((a, u) => a + val(u), 0); if (this.lv >= 1 && ev > pv * 1.2 && ev > 1500) for (const s of this.squads) if (s.kind === 'main' && s.state !== 'back' && Math.hypot(s.x - hq.x, s.z - hq.z) < 130) s.state = 'back'; }
    } else { const far = pool.filter((u) => u.order.t === 'idle' && Math.hypot(u.x - post.x, u.z - post.z) > 26); if (far.length) this.cmd(far, { t: 'amove', x: post.x, z: post.z }); }
    // launch attacks
    const v = pool.reduce((a, u) => a + val(u), 0);
    const since = T - Math.max(this.lastWave, this.c.first), need = this.wave * Math.max(.2, 1 - Math.max(0, since - 150) / 300);
    if (T > this.c.first && v > need && !(this.threat && T - this.threat.t < 12)) { this.launch(pool, 'main'); this.wave = Math.min(this.c.waveMax, this.wave * this.c.grow); }
    else if (!this.p.count.hq && !this.p.count.factory && pool.length) this.launch(pool, 'main');
    if (this.c.harass && T > 210 && pool.length > 12 && this.squads.filter((s) => s.kind === 'harass').length < this.c.harass && T - (this.lastHarass || 0) > 100) { const r = pool.filter((u) => u.type === 'ifv' || u.type === 'jeep').slice(0, 3); if (r.length >= 2) { this.lastHarass = T; this.launch(r, 'harass'); } }
    const hel = mine.filter((u) => u.d.alt && !inSquad.has(u.id) && u.ammo >= u.d.ammo * .8); if (hel.length >= [9, 2, 3, 4][this.lv]) this.launch(hel, 'air');
    for (const s of this.squads.slice()) this.runSquad(s, post);
  }
  known() { return [...this.p.known.values()].filter((k) => this.w.enemy(this.p.id, k.p) && !BUILDINGS[k.type].minor); }
  target(kind, x, z) {
    const k = this.known(), e = this.enemies(); if (!e.length) return null;
    if (kind !== 'main') { const tr = this.w.units.filter((u) => u.d.harv && this.w.enemy(this.p.id, u.p) && this.w.visible(this.p.id, u)); if (tr.length) { const t = tr[Math.floor(this.w.rnd() * tr.length)]; return { x: t.x, z: t.z, id: t.id }; } const dep = k.filter((b) => b.type === 'depot' || b.type === 'oil'); if (dep.length) { const t = dep[Math.floor(this.w.rnd() * dep.length)]; return { x: t.x, z: t.z + 10, id: t.id }; } const n = this.w.nodes.filter((n) => n.amt > 0).sort((a, b) => Math.hypot(a.x - e[0].start.x, a.z - e[0].start.z) - Math.hypot(b.x - e[0].start.x, b.z - e[0].start.z))[0]; return n ? { x: n.x, z: n.z } : { x: e[0].start.x, z: e[0].start.z }; }
    if (!k.length) { const q = e[this.lv >= 2 ? 0 : Math.floor(this.w.rnd() * e.length)]; return { x: q.start.x + (this.w.rnd() - .5) * 60, z: q.start.z + (this.w.rnd() - .5) * 60 }; }
    const pr = { hq: 40, factory: 45, depot: 35, power: 25, tech: 25, silo: 60, radar: 15, barracks: 20, airfield: 25, fuel: 38, howpit: 30, hospital: 10, tower: 3, oil: 5 }; let b = null, bs = -1e9;
    for (const t of k) { if (BUILDINGS[t.type].slots) continue; const guns = this.lv >= 2 ? k.filter((q) => BUILDINGS[q.type].wp.length && Math.hypot(q.x - t.x, q.z - t.z) < 30).length : 0; const s = (pr[t.type] || 8) - Math.hypot(t.x - x, t.z - z) * .28 - guns * 7 + this.w.rnd() * 10; if (s > bs) { bs = s; b = t; } }
    return b && { x: b.x, z: b.z + 6, id: b.id };
  }
  launch(us, kind) {
    const x = us.reduce((a, u) => a + u.x, 0) / us.length, z = us.reduce((a, u) => a + u.z, 0) / us.length, t = this.target(kind, x, z); if (!t) return; if (kind === 'main') this.lastWave = this.w.time;
    // veterans and above split large armies into two prongs
    if (kind === 'main' && this.lv >= 2 && us.length > 30) { const a = us.filter((u, i) => i % 3), b = us.filter((u, i) => !(i % 3)); this.squads.push(this.mk(a, kind, t, x, z)); const t2 = this.target('harass', x, z) || t; this.squads.push(this.mk(b, kind, t2, x, z)); } else this.squads.push(this.mk(us, kind, t, x, z));
  }
  mk(us, kind, t, x, z) { const s = { ids: us.map((u) => u.id), kind, t, state: 'go', v0: us.reduce((a, u) => a + val(u), 0), born: this.w.time, x, z, ord: -99 }; return s; }
  runSquad(s, post) {
    const w = this.w, T = w.time, us = s.ids.map((i) => w.ents.get(i)).filter((u) => u && !u.inside); s.ids = us.map((u) => u.id); if (!us.length) { this.squads.splice(this.squads.indexOf(s), 1); return; }
    s.x = us.reduce((a, u) => a + u.x, 0) / us.length; s.z = us.reduce((a, u) => a + u.z, 0) / us.length; const v = us.reduce((a, u) => a + val(u), 0);
    const foes = this.enemySeen().filter((e) => Math.hypot(e.x - s.x, e.z - s.z) < 55), fv = foes.reduce((a, u) => a + (u.d.w.length ? val(u) : 0), 0) + this.known().filter((k) => BUILDINGS[k.type].wp.length && Math.hypot(k.x - s.x, k.z - s.z) < 45).length * 800;
    if (s.kind === 'air') { if (us.every((u) => u.order.t === 'rearm' || u.ammo <= 1)) { this.squads.splice(this.squads.indexOf(s), 1); return; } }
    if (s.state === 'go') {
      if (this.c.retreat && s.kind !== 'air' && ((v < s.v0 * .4 && fv > v) || (fv > v * (s.kind === 'harass' ? 1.1 : 1.9) && T - s.born > 8))) s.state = 'back';
      else {
        // keep the column together before contact
        const spread = Math.max(...us.map((u) => Math.hypot(u.x - s.x, u.z - s.z))); const dT = Math.hypot(s.x - s.t.x, s.z - s.t.z);
        const gone = s.t.id && !w.ents.has(s.t.id) && !this.p.known.has(s.t.id); if (gone || dT < 14 && !foes.length && T - s.ord > 5) { const n = this.target(s.kind, s.x, s.z); if (n) { s.t = n; s.ord = -99; } }
        const idle = us.filter((u) => u.order.t === 'idle' && !u.tgt); if (T - s.ord > (this.lv >= 2 ? 9 : 16) || idle.length > us.length * .4) {
          s.ord = T; const te = s.t.id && w.ents.get(s.t.id);
          if (s.kind === 'air' && te && w.visible(this.p.id, te)) this.cmd(us.filter((u) => u.order.t !== 'rearm'), { t: 'attack', id: te.id });
          else if (this.lv >= 1 && s.kind === 'main' && spread > 48 && dT > 100 && !foes.length && !s.reg) { s.reg = T; const c = w.freeNear(s.x, s.z, 'tank', 14, false); this.cmd(us, { t: 'amove', x: c.x, z: c.z }); }
          else { s.reg = 0; this.cmd(us.filter((u) => u.order.t !== 'rearm' && !u.tgt), { t: 'amove', x: s.t.x, z: s.t.z }); }
        }
      }
    }
    if (s.state === 'back') { if (!s.backed) { s.backed = 1; this.cmd(us, { t: 'move', x: post.x, z: post.z }); } if (Math.hypot(s.x - post.x, s.z - post.z) < 32 || T - s.born > 400) this.squads.splice(this.squads.indexOf(s), 1); else if (us.every((u) => u.order.t === 'idle')) this.squads.splice(this.squads.indexOf(s), 1); }
  }
  // In a city the houses are the front line: small parties hold corners between home and the enemy, near supplies first, and move up later.
  occupy(mine, pool) {
    const w = this.w, T = w.time; if (T < [0, 150, 110, 80][this.lv] || T - (this.occT || -99) < 9) return; this.occT = T; const home = this.p.start, dir = this.enemyDir(), held = w.blds.filter((b) => b.p === this.p.id && b.d.slots); const inside = held.reduce((a, b) => a + b.inside.length, 0), cap = Math.min([0, 6, 12, 18][this.lv], [0, 3, 5, 6][this.lv] + T / 60);
    // a post that has seen nobody for a while is given up, and its men come back into the pool
    const seen = this.enemySeen(); for (const b of held) { if (seen.some((e) => Math.hypot(e.x - b.x, e.z - b.z) < 60)) b.quiet = T; b.quiet ??= T; if (T - b.quiet > 170 && inside > cap * .5) { b.quiet = undefined; w.eject(b); return; } }
    const men = pool.filter((u) => u.d.garrison && u.type !== 'spec' && u.order.t === 'idle' && !u.tgt && u.hp > u.mhp * .5); if (inside >= cap || men.length < 3) return;
    const front = 55 + Math.min(90, T * .16), pts = [{ x: home.x + dir.x * front, z: home.z + dir.z * front, s: 0 }]; for (const n of w.nodes) if (n.amt > 3000 && Math.hypot(n.x - home.x, n.z - home.z) < 170) pts.push({ x: n.x, z: n.z, s: 8 }); for (const b of w.blds) if (b.type === 'oil' && b.p === this.p.id) pts.push({ x: b.x, z: b.z, s: 5 });
    let best = null, bs = 1e9; for (const b of w.blds) { if (!b.d.slots || b.p >= 0 || b.hp < b.mhp * .5 || !this.p.seen[cellOf(b.z) * N + cellOf(b.x)] || Math.hypot(b.x - home.x, b.z - home.z) > 210) continue; let s = 1e9; for (const p of pts) s = Math.min(s, Math.hypot(b.x - p.x, b.z - p.z) + p.s); for (const h of held) { const d = Math.hypot(b.x - h.x, b.z - h.z); if (d < 46) s += 46 - d; } s -= Math.min(20, (b.d.tall || 0) * .5); s += w.rnd() * 10; if (s < bs) { bs = s; best = b; } }
    if (!best) return; best.quiet = T; const at = men.sort((a, b) => Math.hypot(a.x - best.x, a.z - best.z) - Math.hypot(b.x - best.x, b.z - best.z)), pick = at.slice(0, 3); const hit = at.find((u) => u.type === 'at'); if (hit && !pick.includes(hit)) pick[2] = hit; this.cmd(pick, { t: 'enter', id: best.id });
  }
  // a carrier full of soldiers is set down beside something soft behind the enemy's line
  raiding(mine, pool) {
    const w = this.w, T = w.time, R = this.raid, home = this.p.start;
    if (!R) {
      if (T < (this.raidT ??= [0, 0, 420, 300][this.lv]) || this.threat && T - this.threat.t < 12) return; const c = this.p.count, type = c.airfield ? 'lift' : 'apc', car = mine.find((u) => u.d.carry && u.hp > u.mhp * .6 && !u.cargo.length && (u.type === type || !c.airfield));
      if (!car) { const q = this.p.q[type === 'lift' ? 'air' : 'veh']; if (this.p.credits > 1800 && !q.some((x) => x.type === type) && w.canBuild(this.p, type)) w.startProd(this.p.id, type); return; }
      const men = pool.filter((u) => u.d.cls === 'inf' && u.type !== 'mortar' && u.type !== 'aa' && u.hp > u.mhp * .6 && Math.hypot(u.x - car.x, u.z - car.z) < 90).sort((a, b) => Math.hypot(a.x - car.x, a.z - car.z) - Math.hypot(b.x - car.x, b.z - car.z)).slice(0, car.d.carry); if (men.length < 5) return;
      const soft = this.known().filter((k) => ['depot', 'fuel', 'power', 'oil', 'silo', 'tech', 'howpit', 'radar'].includes(k.type)), guns = this.known().filter((k) => BUILDINGS[k.type].wp.length); let to = null, bs = -1e9; for (const k of soft) { const s = { silo: 30, fuel: 26, howpit: 22, depot: 18, tech: 16 }[k.type] || 10, g = guns.filter((q) => Math.hypot(q.x - k.x, q.z - k.z) < 40).length; const v = s - g * 14 + w.rnd() * 12; if (v > bs) { bs = v; to = k; } } if (!to) { this.raidT = T + 30; return; }
      this.raid = { car: car.id, ids: men.map((u) => u.id), to, st: 'load', t: T }; this.cmd(men, { t: 'enter', id: car.id }); return;
    }
    const car = w.ents.get(R.car), men = R.ids.map((i) => w.ents.get(i)).filter(Boolean), end = (wait) => { const out = men.filter((u) => !u.inside); if (out.length) this.squads.push(this.mk(out, 'harass', { x: R.to.x, z: R.to.z, id: R.to.id }, out[0].x, out[0].z)); if (car && !car.cargo.length) this.cmd([car], { t: car.d.alt && this.p.count.airfield ? 'rearm' : 'move', x: home.x, z: home.z }); this.raid = null; this.raidT = T + wait; };
    if (!car) return end(150);
    if (R.st === 'load') { if (men.every((u) => u.inside) || T - R.t > 35) { if (car.cargo.length < 3) { if (car.cargo.length) this.cmd([car], { t: 'unload' }); return car.cargo.length ? (R.st = 'go') : end(60); } const dx = R.to.x - home.x, dz = R.to.z - home.z, l = Math.hypot(dx, dz) || 1, side = w.rnd() < .5 ? -1 : 1; const c = w.freeNear(R.to.x + dz / l * 17 * side, R.to.z - dx / l * 17 * side, 'jeep', 14, false); this.cmd([car], { t: 'unload', x: c.x, z: c.z }); R.st = 'go'; R.t = T; } return; }
    if (!car.cargo.length || T - R.t > 110) { if (car.cargo.length) this.cmd([car], { t: 'unload' }); end([0, 0, 210, 140][this.lv]); }
  }
  micro() {
    const w = this.w; const rep = this.blds.find((b) => b.type === 'repair'), seen = this.enemySeen();
    for (const u of this.mine) { if (u.d.cls !== 'veh' || !u.d.w.length) continue; if (u.fixing) { if (u.hp > u.mhp * .92 || !rep) { u.fixing = false; } else if (u.order.t === 'idle' && w.distTo(u, rep) > 9) this.cmd([u], { t: 'move', x: rep.x, z: rep.z + 11 }); } else if (rep && u.hp < u.mhp * .38 && w.distTo(u, rep) < 220) { u.fixing = true; for (const s of this.squads) { const i = s.ids.indexOf(u.id); if (i >= 0) s.ids.splice(i, 1); } this.cmd([u], { t: 'move', x: rep.x, z: rep.z + 11 }); } }
    // wounded soldiers walk to the hospital between fights
    const hos = this.blds.find((b) => b.type === 'hospital' && b.build >= 1); if (hos) for (const u of this.mine) if (u.d.cls === 'inf' && !u.inside && u.order.t === 'idle' && !u.tgt && u.hp < u.mhp * .6 && w.distTo(u, hos) > 7 && w.distTo(u, hos) < 90) this.cmd([u], { t: 'move', x: hos.x, z: hos.z + 8 });
    for (const s of this.squads) { if (s.state !== 'go') continue; const us = s.ids.map((i) => w.ents.get(i)).filter(Boolean); let best = null, bs = 1e9; for (const e of seen) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (d > 42 || !e.d.w.length) continue; const q = e.hp + d * 6; if (q < bs) { bs = q; best = e; } } let pool = 0; if (best) for (const u of us) { const wp = w.weaponVs(u, best); if (pool > best.hp * 1.3) break; if (wp && wp.prio !== 'bldg' && WARHEAD[wp.wh][best.d.armor] >= .3 && w.distTo(u, best) < w.range(u, wp)) { u.tgt = best.id; pool += wp.dmg * wp.burst * WARHEAD[wp.wh][best.d.armor]; } } }
  }
  scout(mine) {
    if (this.lv < 1) return; this.scouts = this.scouts.filter((i) => this.w.ents.has(i)); const pts = this.scoutPts ||= [...this.w.nodes.map((n) => ({ x: n.x, z: n.z })), { x: 0, z: 0 }, ...this.w.blds.filter((b) => b.type === 'oil').map((b) => ({ x: b.x, z: b.z + 6 })), ...this.enemies().map((e) => ({ x: e.start.x, z: e.start.z }))].sort((a, b) => Math.hypot(a.x - this.p.start.x, a.z - this.p.start.z) - Math.hypot(b.x - this.p.start.x, b.z - this.p.start.z));
    if (this.scouts.length < 1 && pts.length) { const u = mine.find((u) => u.type === 'jeep') || (this.w.time < 300 && mine.find((u) => u.type === 'rifle')); if (u) this.scouts.push(u.id); }
    for (const id of this.scouts) { const u = this.w.ents.get(id); if (u && (u.order.t === 'idle')) { while (pts.length && this.p.seen[cellOf(pts[0].z) * N + cellOf(pts[0].x)]) pts.shift(); if (pts.length) { const t = pts.shift(); this.cmd([u], { t: 'move', x: t.x, z: t.z }); } else this.scouts.length = 0; } }
  }
  engineers(mine) {
    for (const u of mine) if (u.d.eng && u.order.t === 'idle') { const t = this.w.blds.filter((b) => b.type === 'oil' && b.p !== this.p.id && !(b.p >= 0 && !this.w.enemy(this.p.id, b.p)) && this.p.seen[cellOf(b.z) * N + cellOf(b.x)]).sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0]; if (t) this.cmd([u], { t: 'enter', id: t.id }); }
  }
  powers() {
    const w = this.w, p = this.p; const rdy = (k) => p.powers[k].ok && p.powers[k].t <= 0; const k = this.known().filter((b) => !BUILDINGS[b.type].slots); if (this.lv === 0 && w.rnd() < .7) return;
    if (rdy('recon') && this.lv >= 1) { const s = this.squads.find((s) => s.kind === 'main'); const e = this.enemies()[0]; const t = s ? s.t : e?.start; if (t) w.usePower(p.id, 'recon', t.x, t.z); }
    if (!k.length) return; const best = (r) => { let b = null, bs = 0; for (const a of k) { let s = 0; for (const c of k) if (Math.hypot(a.x - c.x, a.z - c.z) < r) s += BUILDINGS[c.type].cost; if (s > bs) { bs = s; b = a; } } return b; };
    if (rdy('strike')) { const g = this.enemySeen().filter((u) => u.d.cls === 'veh'); let t = null, n = 2; if (this.lv >= 2) for (const u of g) { const c = g.filter((q) => Math.hypot(q.x - u.x, q.z - u.z) < 13).length; if (c > n) { n = c; t = u; } } t ||= k.find((b) => BUILDINGS[b.type].wp.length) || best(14); if (t) w.usePower(p.id, 'strike', t.x, t.z); }
    if (rdy('missile')) { const t = best(26); if (t) w.usePower(p.id, 'missile', t.x, t.z); }
    if (rdy('para')) { const t = k.find((b) => b.type === 'depot' || b.type === 'power'); if (t) w.usePower(p.id, 'para', t.x, t.z + 16); }
  }
}
