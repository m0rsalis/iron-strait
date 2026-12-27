// Planes. Unlike helicopters they cannot hover: they stand in a bay, taxi out, take off along the runway, fly one task and come back to dock.
// Methods of World, kept in a file of their own.
// ph (phase): dock, taxi, roll, fly, land, in. base/bay: where the plane lives. rtb: on its way home, whatever the order says.
import { sin, cos, atan2, hyp } from './dm.js';
import { DT, UNITS, WEAPONS, BAYS, BAYZ, LANE, RWY, END } from './data.js';
import { HALF } from './map.js';
import { angDiff, turnTo, flying, reaches } from './world.js';

const FALL = 1.15, STEP = .13; // seconds a bomb falls, seconds between two of them
const PI2 = Math.PI / 2;

export const wings = {
  airports(pid) { return this.blds.filter((b) => b.p === pid && b.d.bays && b.build >= 1); },
  // free bays, not counting planes that have been ordered
  bays(p) { let n = 0; for (const b of this.airports(p.id)) n += this.freeBays(b); return n; },
  freeBays(b) { let n = 0; for (let i = 0; i < b.d.bays; i++) if (!this.bayOf(b, i)) n++; return n; },
  bayOf(b, i) { const u = b.slots && this.ents.get(b.slots[i]); return u && !u.dead && u.base === b.id && u.bay === i ? u : null; },
  hasRoom(p, type) { return !UNITS[type].role || this.bays(p) > 0; },
  // takes a bay for a plane; false if there is none
  settle(u, b) { for (let i = 0; i < b.d.bays; i++) if (!this.bayOf(b, i)) { b.slots ||= [0, 0, 0, 0]; b.slots[i] = u.id; u.base = b.id; u.bay = i; return true; } return false; },
  hangar(p, type) {
    const l = this.airports(p.id).filter((b) => this.freeBays(b)); if (!l.length) return; const b = l.find((x) => x.id === p.primary.airport) || l[0]; const u = this.addUnit(type, p.id, b.x, b.z, { ph: 'dock', fuel: UNITS[type].fuel, bank: 0, pitch: 0 });
    this.settle(u, b); this.park(u, b); u.px = u.x; u.pz = u.z; u.py = u.y; p.stats.built++; this.ev('unit', { e: u, p: p.id });
  },
  park(u, b) { u.x = b.x + BAYS[u.bay]; u.z = b.z + BAYZ; u.y = b.y; u.alt = 0; u.hd = 0; u.spd = 0; u.moving = false; u.bank = 0; u.pitch = 0; this.hashMove(u); },
  // Several planes sent on one task take off one after the other, circle over their airport until the last of them is up, and go in together.
  // The group is shared by its members: ids, the middle of the circle, the pace of the slowest, and go: when it left
  muster(us) {
    const l = us.filter((u) => u.d.role && u.order.t !== 'idle' && u.order.t !== 'rearm' && u.hp > u.mhp * .5), home = l.map((u) => this.ents.get(u.base)).filter((b) => b && !b.dead); if (l.length < 2 || !home.length) return;
    const o = l[0].order, e = o.id && this.ents.get(o.id), tx = e?.x ?? o.x ?? 0, tz = e?.z ?? o.z ?? 0; let b = home[0], bd = 1e9; for (const q of home) { const d = hyp(q.x - tx, q.z - tz); if (d < bd) { bd = d; b = q; } }
    const k = Math.min(1, 26 / (bd || 1)), x = b.x + (tx - b.x) * k, z = b.z + (tz - b.z) * k, m = l.filter((u) => u.ph !== 'fly' && u.ph !== 'land' || u.ammo > 0 && hyp(u.x - x, u.z - z) < 150); if (m.length < 2 || m.every((u) => u.ph === 'fly')) return; // all of them in the air already: no need to turn back
    const W = { ids: m.map((u) => u.id), x, z, v: Math.min(...m.map((u) => u.d.speed)) * .92, t: this.time, until: this.time + 30 + m.length * 13, go: 0 }; for (const u of m) { u.wave = W; u.up = 0; }
  },
  // true while the plane is held back
  gather(u, o) {
    const W = u.wave, i = W.ids.indexOf(u.id), e = o.id && this.ents.get(o.id); if (o.t === 'attack' && !e) { this.nextOrder(u); return true; }
    if (W.go) { const x = e?.x ?? o.x ?? 0, z = e?.z ?? o.z ?? 0; if (hyp(x - u.x, z - u.z) < 105 || this.time > W.go + 30) u.wave = null; return false; }
    const R = 46, dx = u.x - W.x, dz = u.z - W.z, d = hyp(dx, dz), at = (this.time - W.t) * W.v / R - i * .40, lag = angDiff(atan2(dx, dz), at); if (d < R * 1.5 && Math.abs(lag) < 1.1) u.up = 1; // in its place on the circle
    if (this.time > W.until || W.ids.every((id) => { const q = this.ents.get(id); return !q || q.dead || q.wave !== W || q.order.t === 'idle' || q.order.t === 'rearm' || q.up; })) { W.go = this.time; this.ev('strike', { e: u, p: u.p, n: W.ids.length }); return false; }
    u.fuel += DT; const a = at + .42; this.wing(u, atan2(W.x + sin(a) * R - u.x, W.z + cos(a) * R - u.z), u.d.alt + 4 + (i & 1) * 3, Math.min(u.d.speed, W.v * (1 + Math.max(-.16, Math.min(.5, lag * .5))))); return true;
  },
  // on the ground: straight towards a point
  roll(u, x, z, v) { const dx = x - u.x, dz = z - u.z, d = hyp(dx, dz), a = atan2(dx, dz); u.hd = turnTo(u.hd, a, 1.9 * DT); if (d < .3) return true; const ok = Math.abs(angDiff(u.hd, a)) < .5; u.spd += Math.max(-9 * DT, Math.min(5 * DT, (ok ? v : 0) - u.spd)); const m = Math.min(d, u.spd * DT); if (ok) { u.x += dx / d * m; u.z += dz / d * m; } u.moving = true; this.hashMove(u); return d - m < .3; },
  // in the air: turns towards a heading and climbs or sinks towards a height. A plane has to roll before it turns, so every turn swells and
  // ebbs. weave: how far it swings from side to side on a long leg, nobody flies a ruler-straight line towards guns
  wing(u, a, alt, v, weave = 0) {
    if (u.wave?.go) v = Math.min(v, u.wave.v * (1 + u.wave.ids.indexOf(u.id) * .05)); if (weave) { a += weave * sin(this.time * .85 + u.id * 1.7); alt += 2.5 * sin(this.time * .6 + u.id); }
    const d = angDiff(u.hd, a), t = u.d.turn; u.trn = (u.trn || 0) + (Math.max(-t, Math.min(t, d * 2.8)) - (u.trn || 0)) * .16; u.hd += u.trn * DT; u.bank += (-u.trn * .98 - u.bank) * .30; u.spd += Math.max(-9 * DT, Math.min(11 * DT, v - u.spd)); u.x += sin(u.hd) * u.spd * DT; u.z += cos(u.hd) * u.spd * DT;
    const L = HALF + 70; u.x = Math.max(-L, Math.min(L, u.x)); u.z = Math.max(-L, Math.min(L, u.z)); const c = Math.max(-15 * DT, Math.min(12 * DT, (alt - u.alt) * .07)); u.vs = (u.vs || 0) + (c - (u.vs || 0)) * .18; u.alt += u.vs; const y = Math.max(.32, this.h(u.x, u.z)) + u.alt; u.y += Math.max(-18 * DT, Math.min(16 * DT, (y - u.y) * .14)); u.pitch += (u.vs / DT / Math.max(12, u.spd) * 1.25 + Math.abs(u.trn) * .09 - u.pitch) * .16; u.moving = true; this.hashMove(u);
  },
  tickPlane(u) {
    let b = this.ents.get(u.base); const low = !(u.alt > 3); if (b && (b.dead || b.p !== u.p)) { if (!b.dead && low && u.ph !== 'fly' && u.ph !== 'land') { u.p = b.p; this.setOrder(u, { t: 'idle' }); } else b = null; }
    if (!b) { // no home: another airport takes it in; if there is none it leaves the map
      const a = this.airports(u.p).find((q) => this.settle(u, q)); if (a) { b = a; if (u.ph !== 'fly') u.ph = 'fly'; u.rtb = 1; } else { u.ph = 'fly'; u.lost = (u.lost || 0) + DT; const out = atan2(u.x || 1, u.z || 1); this.wing(u, out, u.d.alt + 10, u.d.speed); if (Math.max(Math.abs(u.x), Math.abs(u.z)) > HALF + 50 || u.lost > 25) { this.ev('gone', { e: u }); this.remove(u); } return; } }
    u.lost = 0; const o = u.order, task = o.t !== 'idle' && o.t !== 'rearm', D = u.d; u.think -= DT; const scan = u.think <= 0; if (scan) u.think = .3;
    switch (u.ph) {
      case 'dock': {
        u.moving = false; u.spd = 0; if (o.t === 'rearm') this.setOrder(u, { t: 'idle' }); u.rtb = 0; u.fuel = D.fuel; this.refill(u); if (u.ammo < D.ammo) { u.arm = (u.arm || 0) + DT * (this.powered(this.players[u.p]) ? 1 : .5); if (u.arm > 11 / D.ammo) { u.arm = 0; u.ammo++; } } u.hp = Math.min(u.mhp, u.hp + u.mhp * .035 * DT);
        // fighters look after their own airport
        if (!task && scan && D.role === 'cap' && u.ammo >= D.ammo) { const t = this.quarry(u, b.x, b.z, 105); if (t) { this.setOrder(u, { t: 'attack', id: t.id, auto: 1 }); } return; }
        if (task && u.ammo >= D.ammo && u.hp > u.mhp * .5) { if (o.t === 'attack' && !this.ents.has(o.id)) return this.nextOrder(u); u.ph = 'taxi'; u.leg = 0; } return; }
      case 'taxi': { const X = b.x, Z = b.z; if (!task) { u.ph = 'in'; u.leg = u.leg > 1 ? 1 : 2; return; }
        if (u.leg === 0) { if (this.roll(u, X + BAYS[u.bay], Z + LANE, 6)) u.leg = 1; } else if (u.leg === 1) { let wait = false; for (const id of b.slots) { const q = id !== u.id && this.ents.get(id); if (q && q.base === b.id && q.ph === 'taxi' && (q.x < u.x || q.leg > u.leg) && Math.abs(u.x - q.x) < 14.5) wait = true; } if (wait) { u.spd = 0; u.moving = false; } else if (this.roll(u, X - END, Z + LANE, 9)) u.leg = 2; }
        else if (u.leg === 2) { if (!(b.busy > this.time) || b.busyBy === u.id) { b.busy = this.time + 5; b.busyBy = u.id; if (this.roll(u, X - END, Z + RWY, 5)) u.leg = 3; } else { u.spd = 0; u.moving = false; } }
        else { u.hd = turnTo(u.hd, PI2, 1.9 * DT); u.moving = false; if (Math.abs(angDiff(u.hd, PI2)) < .03) { u.hd = PI2; u.ph = 'roll'; u.spd = 0; b.busy = this.time + 2.6; this.ev('takeoff', { e: u }); } } return; }
      case 'roll': { u.moving = true; u.spd = Math.min(D.speed, u.spd + 17 * DT); u.x += u.spd * DT; if (u.spd > 19) { u.alt += (u.spd - 19) * .22 * DT * 6; u.pitch += (.2 - u.pitch) * .1; } u.y = b.y + u.alt; this.hashMove(u); if (u.alt > 4) { u.ph = 'fly'; u.leg = 0; u.pass = 0; u.job = 0; } return; }
      case 'fly': {
        u.fuel -= DT; const home = hyp(u.x - b.x, u.z - b.z) / D.speed; if (u.ammo <= 0 && !u.burst || u.fuel < home + 4) { if (!u.rtb) { u.rtb = 1; if (task) this.nextOrder(u); } } else if (u.rtb && task && u.ammo >= D.ammo * .5 && u.fuel > home + 15) u.rtb = 0;
        if (o.t === 'rearm') { u.rtb = 1; this.setOrder(u, { t: 'idle' }); }
        if (u.rtb || !task && !u.burst) { u.rtb = 1; u.burst = null; return this.homeward(u, b); }
        if (u.wave && this.gather(u, o)) return;
        if (D.role === 'cap') this.patrol(u, o, scan); else if (D.role === 'cas') this.strafe(u, o, scan); else this.bombRun(u, o); return; }
      case 'land': return this.homeward(u, b);
      case 'in': { const X = b.x, Z = b.z; if (u.leg === 0) { b.busy = Math.max(b.busy || 0, this.time + .4); if (this.roll(u, X + END, Z + RWY, 13)) u.leg = 1; } else if (u.leg === 1) { if (this.roll(u, u.x, Z + LANE, 6)) u.leg = 2; } else if (u.leg === 2) { if (this.roll(u, X + BAYS[u.bay], Z + LANE, 9)) u.leg = 3; } else if (u.leg === 3) { // backs into its bay, nose out
        u.hd = turnTo(u.hd, 0, 1.9 * DT); u.moving = false; if (Math.abs(u.hd) < .02 || Math.abs(angDiff(u.hd, 0)) < .02) { u.hd = 0; u.z = Math.max(Z + BAYZ, u.z - 4 * DT); this.hashMove(u); if (u.z <= Z + BAYZ) { u.ph = 'dock'; this.park(u, b); } } } return; }
    }
  },
  // home: to a point beside the west end of the runway, round onto its line, down the glide path and onto the ground. leg 0 there, 1 lining up, 9 going down
  homeward(u, b) {
    u.wave = null;
    const X = b.x - END, Z = b.z + RWY, V = u.d.speed * .86; if (u.ph !== 'land') { u.ph = 'land'; u.leg = 0; } if (u.order.t !== 'idle' && u.order.t !== 'rearm' && u.leg !== 9 && u.ammo >= u.d.ammo * .5 && u.fuel > 20) { u.ph = 'fly'; u.rtb = 0; return; }
    const dx = X - u.x, dz = Z - u.z, R = V / u.d.turn, mine = !(b.busy > this.time) || b.busyBy === u.id;
    if (u.leg === 9) {
      b.busy = this.time + 1; b.busyBy = u.id; const v = Math.max(17, Math.min(V, 14 + dx * .28)), y = b.y + Math.max(0, dx - 5) * .17; u.hd = turnTo(u.hd, atan2(Math.max(12, dx * .45), dz), u.d.turn * DT); u.spd += Math.max(-11 * DT, Math.min(8 * DT, v - u.spd)); u.x += sin(u.hd) * u.spd * DT; u.z += cos(u.hd) * u.spd * DT; const g = Math.max(.32, this.h(u.x, u.z)); u.y = Math.max(g + (dx > 12 ? 2.5 : 0), u.y + Math.max(-9 * DT, Math.min(6 * DT, (y - u.y) * .3))); u.alt = Math.max(0, u.y - g); u.bank *= .9; u.pitch += ((dx < 14 ? .13 : -.03) - u.pitch) * .1; u.moving = true; this.hashMove(u);
      if (u.x >= X - .5) { u.y = b.y; u.alt = 0; u.z = Z; u.hd = PI2; u.pitch = 0; u.bank = 0; u.ph = 'in'; u.leg = 0; this.ev('landed', { e: u }); } return;
    }
    const side = dz > 0 ? -1 : 1, low = hyp(dx, dz) < 150 ? 13 : u.d.alt; if (!u.leg) { const px = X - 100, pz = Z + side * R * 2.2; if (hyp(px - u.x, pz - u.z) < 16 || dx > 80 && Math.abs(dz) > R * 1.5 && dx < 150) u.leg = 1; return this.wing(u, atan2(px - u.x, pz - u.z), low, V, hyp(dx, dz) > 170 ? .2 : 0); }
    this.wing(u, atan2(24, dz), 13, V); if (dx < 22) u.leg = 0; else if (Math.abs(dz) < 5 && Math.abs(angDiff(u.hd, PI2)) < .25) { if (mine) u.leg = 9; else if (dx < 40) u.leg = 0; }
  },
  // the nearest aircraft worth chasing around a place
  quarry(u, x, z, r) { let b = null, bd = 1e9; this.near(x, z, r, (t, q) => { if (this.enemy(u.p, t.p) && flying(t) && !t.inside && this.visible(u.p, t)) { const d = q - (t.d.role ? 900 : 0); if (d < bd) { bd = d; b = t; } } }); return b; },
  // one weapon, or null if nothing it carries reaches that target
  shot(u, t, k) { for (let i = 0; i < u.d.w.length; i++) { const w = WEAPONS[u.d.w[i]]; if (i === k && reaches(w, t)) return w; } return null; },
  loose(u, i, t) { const wid = u.d.w[i], w = WEAPONS[wid]; u.ammo--; u.cd[i] = w.cd * [1, .85, .7][u.rank]; this.fire(u, wid, t); if (w.burst > 1) u.burst = { w: wid, id: t.id, n: w.burst - 1, t: w.gap, last: t }; },
  salvo(u) { for (let i = 0; i < u.cd.length; i++) if (u.cd[i] > 0) u.cd[i] -= DT; const b = u.burst; if (!b) return; b.t -= DT; if (b.t > 0) return; b.t = WEAPONS[b.w].gap; const t = this.ents.get(b.id); if (t) this.fire(u, b.w, t); if (--b.n <= 0 || !t) u.burst = null; },
  patrol(u, o, scan) {
    this.salvo(u); let t = o.id && this.ents.get(o.id); if (t && (!this.visible(u.p, t) || !flying(t) || !this.enemy(u.p, t.p))) t = null; const x = o.t === 'attack' ? (this.ents.get(o.id)?.x ?? o.x) : o.x, z = o.t === 'attack' ? (this.ents.get(o.id)?.z ?? o.z) : o.z;
    if (o.t === 'attack' && !t) { if (!o.id || !this.ents.has(o.id) || o.auto || !this.visible(u.p, this.ents.get(o.id))) { const q = this.quarry(u, u.x, u.z, 80); if (q) { this.setOrder(u, { t: 'attack', id: q.id, auto: o.auto }); return; } return this.nextOrder(u); } }
    if (!t) { if (scan) u.tgt = this.quarry(u, u.x, u.z, 72)?.id || this.quarry(u, x, z, 72)?.id || 0; t = this.ents.get(u.tgt); if (t && (!flying(t) || !this.visible(u.p, t))) t = null; }
    if (!t) { const d = hyp(x - u.x, z - u.z), a = atan2(x - u.x, z - u.z); return this.wing(u, d > 40 ? a : a + PI2 * Math.max(0, Math.min(1.25, (46 - d) / 26)), u.d.alt, u.d.speed * (d > 60 ? 1 : .8), d > 60 ? .30 : .16); }
    const d = hyp(t.x - u.x, t.z - u.z), a = atan2(t.x + sin(t.hd) * t.spd * .5 - u.x, t.z + cos(t.hd) * t.spd * .5 - u.z), off = Math.abs(angDiff(u.hd, a)); this.wing(u, d < 16 ? u.hd : a, Math.max(10, t.alt + 2), u.d.speed * (d < 45 && t.spd < 20 ? .8 : 1), d > 55 ? .28 : 0); if (d < this.range(u, WEAPONS.aam) && off < .7 && u.cd[0] <= 0 && !u.burst && u.ammo > 0) this.loose(u, 0, t);
  },
  // attack runs: in, over the target, out again and round
  strafe(u, o, scan) {
    this.salvo(u); let t = o.id && this.ents.get(o.id); if (o.t === 'attack' && (!t || !this.enemy(u.p, t.p) || t.inside > 0)) { this.nextOrder(u); return; } if (t) { u.sx = t.x; u.sz = t.z; } else { u.sx = o.x; u.sz = o.z; }
    if (!t) { if (scan) { let b = null, bs = -1e9; this.near(o.x, o.z, 52, (q, d) => { if (!this.enemy(u.p, q.p) || flying(q) || q.inside || !this.visible(u.p, q) || !this.weaponVs(u, q)) return; const s = Math.min(1600, q.d.cost) * .02 - Math.sqrt(d) * .3 + (q.id === u.tgt ? 12 : 0) + (q.d.cls === 'veh' ? 14 : 0); if (s > bs) { bs = s; b = q; } }); if (!b) for (const q of this.blds) if (this.enemy(u.p, q.p) && !q.d.minor && hyp(q.x - o.x, q.z - o.z) < 26 && this.visible(u.p, q)) { b = q; break; } u.tgt = b?.id || 0; } t = this.ents.get(u.tgt); if (!t && hyp(o.x - u.x, o.z - u.z) < 60) { u.job += DT; if (u.job > 14) return this.nextOrder(u); } if (t) u.job = 0; }
    const x = t ? t.x : u.sx, z = t ? t.z : u.sz, d = hyp(x - u.x, z - u.z), a = atan2(x - u.x, z - u.z);
    if (u.pass) { if (d > 62 || (u.pass -= DT) <= .01) u.pass = 0; return this.wing(u, u.away, u.d.alt + 6, u.d.speed); }
    if (d < 13) { u.pass = 3.2; u.away = u.hd + (this.rnd() < .5 ? -1 : 1) * (.7 + this.rnd() * .7); return this.wing(u, u.hd, u.d.alt, u.d.speed); }
    // too close to get the nose round: straight on, and try again from further out
    const off = Math.abs(angDiff(u.hd, a)); if (d < 34 && off > .9) { u.pass = 2; u.away = u.hd; } this.wing(u, a, t ? d < 58 ? 9 : d < 95 ? u.d.alt + 9 : u.d.alt : u.d.alt, u.d.speed, d > 90 ? .30 : 0); if (!t || !this.visible(u.p, t) || u.burst || u.ammo <= 0 || off > .2) return;
    const hard = t.kind === 'b' || t.d.cls === 'ship' || t.d.armor === 'heavy'; if (hard && u.cd[1] <= 0 && this.shot(u, t, 1) && d < this.range(u, WEAPONS.agm)) return this.loose(u, 1, t); if (u.cd[0] <= 0 && this.shot(u, t, 0) && d < this.range(u, WEAPONS.gau)) this.loose(u, 0, t);
  },
  bombRun(u, o) {
    let t = o.id && this.ents.get(o.id); if (o.t === 'attack') { if (t && this.enemy(u.p, t.p) && !(t.inside > 0)) { o.x = t.x; o.z = t.z; } else if (o.x == null) return this.nextOrder(u); }
    const x = o.x, z = o.z, dx = x - u.x, dz = z - u.z, d = hyp(dx, dz), a = atan2(dx, dz), off = Math.abs(angDiff(u.hd, a)), reach = u.spd * FALL, half = u.spd * STEP * (u.d.ammo - 1) / 2;
    if (u.job) { u.job -= DT; if (u.job <= .001) { const w = u.d.w[0]; u.ammo--; const X = u.x + sin(u.hd) * reach + (this.rnd() - .5) * 4, Z = u.z + cos(u.hd) * reach + (this.rnd() - .5) * 4; this.fire(u, w, { x: X, z: Z, y: this.h(X, Z), id: 0, kind: 'g', d: {} }); u.job = u.ammo > 0 ? STEP : 0; if (!u.ammo) { u.rtb = 1; this.nextOrder(u); } } return this.wing(u, u.hd, u.d.alt, u.d.speed); }
    if (u.pass) { u.pass = Math.max(0, u.pass - DT); if (d > 105) u.pass = 0; return this.wing(u, u.away, u.d.alt, u.d.speed); }
    if (d < reach + half + 2 && off < .09) { u.job = .01; } else if (d < reach + half && off >= .09) { u.pass = 4; u.away = u.hd; } this.wing(u, a, u.d.alt, u.d.speed, d > 130 ? .16 : 0);
  },
};
