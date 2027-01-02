// Skirmish AI. It plays through the same command interface as a human and only sees what its own
// units have scouted. Difficulty changes reaction time, economy targets, unit choice and tactics.
import { hyp, sin, cos, atan2 } from './dm.js'; import { STORM } from './storm.js';
import { CELL, DT, UNITS, BUILDINGS, WEAPONS, WARHEAD, NATIONS, DOCTRINE, laid, UNEVEN, isOf } from './data.js';
import { N, HALF } from './map.js';
import { cellOf, cellPos, lineCells, runOf, FACE, armorOf } from './world.js';
import { admiral } from './admiral.js';
import { gunner } from './gunner.js'; import { general, DRY } from './general.js'; import { posts } from './posts.js';

const CFG = [
  { econ: 3, army: 4, trucks: 4, depots: 1, wave: 2600, waveMax: 7500, grow: 1.12, rest: 155, every: 190, share: .33, all: 960, def: 1, factories: 1, first: 300, idle: .7, react: 6 },
  { econ: 2.2, army: 2.5, trucks: 4, depots: 1, wave: 4200, waveMax: 12000, grow: 1.15, rest: 125, every: 160, share: .55, all: 780, def: 2, factories: 1, first: 295, idle: .6, react: 3 },
  { econ: 1.1, army: 1.2, trucks: 6, depots: 2, wave: 7000, waveMax: 22000, grow: 1.22, all: 480, def: 3, factories: 2, first: 200, idle: 1, react: 1.2, harass: 1, retreat: 1, counter: 1 },
  { econ: .6, army: .6, trucks: 11, depots: 3, wave: 9000, waveMax: 30000, grow: 1.25, def: 3, factories: 4, first: 170, idle: 1, react: .5, harass: 2, retreat: 1, counter: 1, micro: 1 },
];
// every (the two easier levels): so many seconds after an attack the next one goes out with whoever is there, and only as many go as the attack is meant to be big, or this share of the army once there are more; the others guard the base. all: not before this time does it go all in, however weak the enemy looks. So they keep coming, and never all at once. The veteran goes all in after eight minutes at the earliest: two of them together ran over one player after another from 3:20 on.
// rest (also counted from first): however many it has, there are at least so many seconds between two attacks, about two minutes of quiet for whoever plays the easiest one. That used to be the busiest level of all: an attack every 95 s
// How it plays each side (see DOCTRINE). tech, first and wave: when the Division HQ comes, when the first attack goes out and how big it is, as shares of the numbers above (mass: that size for the two easier levels); halls: further
// works and barracks; inf: share of soldiers; back and lose: an attack is called off when this much of it is left, or when the enemy is so many times stronger; fix: at this share of
// its strength a vehicle drives home for repairs; like: what it prefers to build; trucks and per: how many of them, as a share and for each depot; depots: at least so many at the two harder levels. Each Soviet one brings trucks and a quota from the state, three of them count, and with two the computer earned a fifth less than it could: on maps for six and eight NATO won 70 of 84 matches, with three 53. Still more trucks changed nothing there; run: how readily it goes on with what is in the works already
const PLAN = [
  { trucks: 1.15, per: 4, tech: .85, first: 1, wave: 1, mass: 1, halls: 1, inf: 1.2, back: .4, lose: 2.1, fix: .42, like: { heavy: 1.5, td: 1.3, arty: 1.3, spaa: 1 }, run: 0 },
  { trucks: 1.5, per: 5, depots: 3, tech: 1.2, first: 1, wave: .9, mass: 1.15, halls: 1, inf: 1.35, back: .32, lose: 2.3, fix: .34, like: { tank: 1.4, ifv: 1.3, mlrs: .8 }, run: .55 }, // few Grads: since they have to set up, money that goes into tanks does more
  { trucks: 1.25, per: 4, tech: 1, first: .95, wave: .95, mass: 1.05, halls: 1, inf: 1.25, back: .42, lose: 2, fix: .4, like: { tank: 1.3, ifv: 1.3, arty: 1.2, td: 1.1 }, run: 0 }, // it comes a little earlier and breaks off sooner
];
// How it uses an advantage, by level (see weigh). push: so many times stronger than the enemy it has to think itself before it goes all in; gap: seconds between the troops it then sends after each other;
// least: how many of them have to be together, as a share of the first attack; hold: for so long after an attack it rather gathers strength than run against defences it knows to be too strong; sure: it sends them only if, with those already out there, they are so many times stronger than the enemy; join: they wait for each other on the way and fall back on those who follow
const TUBES = .45; // worth of guns and missiles that stay behind, against everything that goes in itself
const PRESS = [{ push: 3.6, gap: 80, least: .8, hold: 0, sure: 1.5 }, { push: 2.4, gap: 50, least: .55, hold: 0, sure: 1.3, join: 1 }, { push: 1.5, gap: 40, least: .7, hold: 380, sure: 1.1, join: 1 }, { push: 1.3, gap: 34, least: .65, hold: 380, sure: 1.1, join: 1 }];
const heads = (l) => l.reduce((a, u) => a + 1 / (u.d.squad || 1), 0); // a squad counts as one
export const howitzer = (u) => !u.d.alt && WEAPONS[u.d.w[0]]?.p === 'arc' && WEAPONS[u.d.w[0]].range > 70; // reaches further than guns in concrete
const gunship = (d) => !!d.alt && !d.role && !!d.ammo; // helicopters that fight, and the jet that hovers
export const val = (u) => u.d.cost * (.3 + .7 * u.hp / u.mhp);
const worth = val; // a soldier has the price of one man, so a squad is worth what it cost

// what it is worth to hit
const WORTH = { hq: 40, factory: 45, depot: 35, power: 25, tech: 25, silo: 60, radar: 15, barracks: 20, airfield: 25, airport: 34, runway: 22, hangar: 26, yard: 6, fuel: 38, howpit: 30, abm: 22, hospital: 10, tower: 3, oil: 5 };
export class AI {
  constructor(w, p) { this.w = w; this.p = p; this.lv = p.level; this.c = { ...CFG[p.level] }; const Q = this.plan = PLAN[p.faction]; this.c.wave *= p.level > 1 ? Q.wave : Q.mass; this.c.first *= p.level > 1 ? Q.first : 1; /* who neither calls off an attack nor sends the next one at once must not come with too few */ this.c.factories += p.level > 1 ? Q.halls : 0; this.c.trucks = Math.round(this.c.trucks * Q.trucks); if (p.level > 1) this.c.depots = Math.max(this.c.depots, Q.depots || 0); this.tE = 1 + w.rnd(); this.tA = 3 + w.rnd() * 2; this.tP = 20; this.squads = []; this.wave = this.c.wave * (.85 + w.rnd() * .3); this.lastWave = 0; this.scouts = []; this.failPlace = 0; this.threat = null; this.lines = []; this.ahead = []; /* where lines were dug, and how much stands before them */ this.job = null; this.noDig = 0; this.jets = w.rnd() < .5; /* planes before helicopters */ p.ai = this; }
  get own() { return NATIONS[this.p.faction]?.[this.p.nat]?.own; }
  get mine() { return this.w.units.filter((u) => u.p === this.p.id && !u.guest); }
  get blds() { return this.w.blds.filter((b) => b.p === this.p.id && !b.d.neutral); }
  cmd(us, o) { if (o.t === 'amove' || o.t === 'attack') us = us.filter((u) => !(u.brk > this.w.time)); /* who has been sent to break into a house does that first */ if (us.length) this.w.command(this.p.id, us.map((u) => u.id), o); }
  step() {
    this.tE -= DT; this.tA -= DT; this.tP -= DT;
    if (this.tE <= 0) { this.tE = this.c.econ * (.8 + this.w.rnd() * .4); this.economy(); }
    if (this.tA <= 0) { this.tA = this.c.army * (.8 + this.w.rnd() * .4); this.army(); if (this.c.micro) this.micro(); }
    if (this.tP <= 0) { this.tP = 6; this.powers(); this.yielding(); }
  }
  onHit(t, src) {
    if (t.kind === 'b' && !t.d.minor && !t.d.neutral) this.hitT = this.w.time;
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
    if (p.credits > 3500 && T > 150) { const more = lv >= 2 ? Math.min(2, Math.floor(p.credits / 4500)) : 0; /* money that lies about wants another hall to be spent in */ if ((c.factory || 0) < this.c.factories + more) need[more && (c.factory || 0) < 2 ? 'unshift' : 'push']('factory'); if ((c.barracks || 0) < 2 + this.plan.halls + (more >> 1) && lv >= 2) need.push('barracks'); }
    const army = heads(this.w.units.filter((u) => u.p === p.id && u.d.w.length)), safe = lv < 2 || army > (lv === 3 ? 8 : 7) + T / 110; // strong players tech up only behind a standing army
    if (lv >= 2 && (c.factory || 0) < 2 && T > 110 && this.mine.filter((u) => u.d.harv).length >= 5) need.unshift('factory'); /* before the supplies pour in, not when they lie about */
    if (!c.radar && T > [260, 170, 120, 100][lv]) need.push('radar');
    if ((c.depot || 0) < this.c.depots && T > 200) need.push('depot');
    if (c.radar && !c.repair && lv >= 1 && T > 280) need.push('repair');
    if (safe && c.radar && !c.airfield && lv >= 1 && T > [0, 420, 330, 280][lv]) need.push('airfield');
    if (safe && c.radar && !c.tech && T > [900, 480, 360, 300][lv] * this.plan.tech) need.push('tech');
    if (lv >= 1 && !c.hospital && T > [0, 460, 380, 300][lv] && this.mine.filter((u) => u.d.cls === 'inf').length >= 14) need.push('hospital');
    if ((c.fuel || 0) < [1, 2, 3, 3][lv] && c.radar && p.credits > [3200, 2900, 2600, 2400][lv] + (c.fuel || 0) * 500) need.push('fuel');

    if (safe && c.tech && !c.silo && lv >= 1 && T > [0, 900, 720, 600][lv] && p.credits > 3500) need.push('silo');
    const sea = this.wantSea(c, T, safe); if (sea) need[this.isle || sea === 'airport' && this.jets || sea === 'runway' || sea === 'hangar' && !c.hangar ? 'unshift' : 'push'](sea); return need.find((t) => !(this.full?.[t] > this.w.time) && this.w.canBuild(p, t)) || null;
  }
  economy() {
    const w = this.w, p = this.p, q = p.q, mine = this.mine; const T = w.time; if (T > DRY.from && p.credits < DRY.purse) { const M = this.means(); if (!M.earns && M.purse < DRY.purse) return this.dry(M); }
    const s = q.s[0]; if (s) { if (s.done) this.placeIt(s.type); } else { const t = this.want(); if (t) w.startProd(p.id, t); }
    const d = q.d[0], c = p.count; if (d) { if (this.job?.type === d.type) this.laying(d); else if (d.done || w.ready(p, d.type)) this.placeIt(d.type); } else if (this.job && T < this.job.until) { if (!w.startProd(p.id, this.job.type)) this.job = null; } else if (c.factory && T > 150 && p.credits > 900) {
      const nd = (c.bunker || 0) + (c.atgun || 0) + (c.sam || 0) - this.blds.filter((b) => b.given).length /* what stood there before him does not count */, lv = this.lv, few = (t, a, from) => (c[t] || 0) + (c['_' + t] || 0) < a[lv] && T > from && w.canBuild(p, t), cap = this.c.def + Math.floor(T / 480) * (this.lv >= 1 ? 1 : 0); const air = this.enemyAir();
      // the great strongpoint of its side comes first, once there is money and power for it
      const own = this.own, fort = ['vulcan', 'gunfort', 'dome'][p.faction]; if (p.credits > 2000 /* it is paid for while it goes up */ && p.pow - p.use > 90 && few(fort, [0, 1, 1, 1], 300)) w.startProd(p.id, fort); else if (c.tech && this.rocketsFeared() && p.credits > 2600 && p.pow - p.use > 90 && few('abm', [0, 1, 1, 1], 0)) w.startProd(p.id, 'abm'); else if (own === 'redoubt' && p.credits > 1300 /* it is paid for while it goes up */ && p.pow - p.use > 80 && few(own, [0, 1, 1, 2], 380)) w.startProd(p.id, own); else if (own === 'border' && few(own, [1, 1, 2, 2], 200)) w.startProd(p.id, own);
      else if (nd < cap) { let t = (c.bunker || 0) <= (c.atgun || 0) ? 'bunker' : 'atgun'; if (c.radar && ((air && (c.sam || 0) < 2 + Math.min(2, Math.floor((this.airV || 0) / 6000))) || (this.lv >= 1 && !(c.sam) && T > 420))) t = 'sam'; if (w.canBuild(p, t)) w.startProd(p.id, t); }
      // beyond the guns: mines on the way in, a tower to see far, and howitzers that use what it sees
      else if (p.credits > 1500 && few('tower', [0, 1, 1, 2], 260)) w.startProd(p.id, 'tower'); else if (p.credits > 1300 && few('mines', [0, 2, 4, 6], 280)) w.startProd(p.id, 'mines'); else if (p.credits > 3600 && p.pow - p.use > 60 && few('howpit', [0, 1, 1, 2], 420)) w.startProd(p.id, 'howpit');
    }
    if (this.lv >= 1 && T > this.noDig) this.digging();
    // rebuild a lost command centre
    if (!c.hq) { const m = mine.find((u) => u.d.deploy); if (m) { if (m.order.t === 'idle' && !w.deploy(m)) this.cmd([m], { t: 'scatter' }); } else if (this.lv >= 1 && !q.veh.some((x) => x.type === 'mcv')) { if (w.canBuild(p, 'mcv')) { w.startProd(p.id, 'mcv'); q.veh.unshift(q.veh.pop()); } } }
    if (this.lv >= 1) for (const b of this.blds) if (b.hp < b.mhp * .75 && p.credits > 500) b.repair = true;
    if (w.rnd() > this.c.idle) return; // lower levels leave factories idle now and then
    const trucks = mine.filter((u) => u.d.harv).length + q.veh.filter((x) => x.type === 'truck').length;
    const saving = s && !s.done && s.wait; const reserve = saving ? 1200 : 150;
    if (c.factory && c.depot && trucks < Math.min(this.c.trucks, 1 + (c.depot || 0) * this.plan.per) && w.nodes.some((n) => n.amt > 0) && !q.veh.some((x) => x.type === 'truck')) { if (w.startProd(p.id, 'truck') && q.veh.length > 1) { const it = q.veh.pop(); q.veh.splice(q.veh[0].t > .3 ? 1 : 0, 0, it); } }
    const oilLeft = w.blds.some((b) => b.type === 'oil' && (!w.wide || this.landOf(b) === this.landOf(p.start)) && b.p !== p.id && p.seen[cellOf(b.z) * N + cellOf(b.x)] && !(b.p >= 0 && w.players[b.p].team === p.team));
    if (this.lv >= 1 && oilLeft && T > 110 && !mine.some((u) => u.d.eng) && !q.inf.some((x) => x.type === 'eng') && p.credits > 1000 && w.rnd() < .3) w.startProd(p.id, 'eng');
    // bankrupt with no trucks: sell something non-essential to restart the economy
    if (this.lv >= 1 && !trucks && p.credits < 900 && c.factory) { const o = ['silo', 'hospital', 'tech', 'hangar', 'airport', 'airfield', 'yard', 'repair', 'radar', 'barracks'].map((t) => this.blds.find((b) => b.type === t && b.build >= 1)).find(Boolean); if (o) { w.sell(p.id, o); return; } }
    if (!trucks && c.factory && c.depot && p.credits < 1400) return;
    if (p.credits < reserve) return;
    const cap = (this.lv >= 2 ? 2 : 1) + (p.credits > 9000 ? 1 : 0);
    // ships and aircraft that are behind their share get the money first; and no more troops than can ever leave the island
    this.watch(); const F = this.force(mine), full = this.landFull(mine), wait = p.credits < 7000 && (this.isle || this.seaV > 2500 && !(this.threat && T - this.threat.t < 25)) && (c.yard && F.lack.ship > .35 || this.isle && (c.airfield || c.hangar) && F.lack.air > .5) && w.rnd() < (this.isle ? .92 : .6);
    if (c.barracks && q.inf.length < cap && !full) { const n = heads(mine.filter((u) => u.d.cls === 'inf')); if (n < [3, 5, 6, 7][this.lv] * this.plan.inf + (w.points && !this.isle ? Math.ceil(w.points.length * .6) : 0) || (n < 9 * this.plan.inf && p.credits > 6000) || (n < 13 * this.plan.inf && p.credits > 10000)) w.startProd(p.id, this.pickInf(mine)); }
    if (c.factory && q.veh.length < cap && !full && !wait) { const t = this.pickVeh(mine); if (t) w.startProd(p.id, t); }
    if (c.airfield && q.air.length < 1 && p.credits > (this.isle && F.lack.air > .5 ? 700 : 1500) && mine.filter((u) => gunship(u.d)).length < [0, 2, 3, 4][this.lv]) w.startProd(p.id, this.pickHeli(mine)); this.buildSea(mine, F);
  }
  pickHeli() { const o = this.own; return (o === 'harrier' || o === 'hoplite') && this.w.rnd() < .6 ? o : 'heli'; }
  enemySeen() { return this.w.units.filter((u) => this.w.enemy(this.p.id, u.p) && this.w.visible(this.p.id, u)); }
  enemyAir() { if (this.enemySeen().some((u) => u.d.alt)) this.airT = this.w.time; return this.airT && this.w.time - this.airT < 180; }
  mix() { const m = this.mixC ||= { heavy: 1, light: 1, inf: 1 }; for (const u of this.enemySeen()) if (m[u.d.armor] !== undefined && u.d.cls !== 'ship') m[u.d.armor] += u.d.cost / 1000; for (const k in m) m[k] = Math.max(.5, m[k] * .97); return m; }
  pick(o) { let s = 0; for (const k in o) s += o[k]; let r = this.w.rnd() * s; for (const k in o) if ((r -= o[k]) <= 0) return k; return Object.keys(o)[0]; }
  pickInf() { const c = this.p.count, m = this.c.counter ? this.mix() : { heavy: 1, light: 1, inf: 1 }; const n = (t) => this.w.units.filter((u) => u.p === this.p.id && u.type === t).length, o = { rifle: .9 * m.inf + .6, mgun: .5 * m.inf + .25, at: .7 * m.heavy + .4 * m.light }; if (c.factory && this.lv >= 1 && n('mortar') < 4) o.mortar = .3 + .15 * m.inf; if (c.radar && n('flame') < 6 && isOf(UNITS.flame, this.p.faction)) o.flame = .2 + .15 * m.inf; if (c.radar && this.enemyAir()) o.aa = 1.2; if (c.tech && this.lv >= 1 && n('spec') < 12) { o.spec = .3 + .5 * m.inf; o.rifle *= .7; } /* better than riflemen for the same money, but houses are still held by those */ return this.pick(o); }
  pickVeh(mine) {
    const c = this.p.count, m = this.c.counter ? this.mix() : { heavy: 1, light: 1, inf: 1 }; const n = (t) => mine.filter((u) => u.type === t).length;
    if (!n('jeep') && this.w.time < 240 && this.lv >= 1) return 'jeep';
    // what only this army has gets a share of its own: the weights below grow with every enemy seen and would drown it
    const far = (t) => mine.reduce((a, u) => a + ((howitzer(u) || u.type === 'scud') === t && !u.d.harv && !u.d.alt && u.d.w.length ? worth(u) : 0), 0), late = far(true) > far(false) * TUBES; /* guns take nothing: enough of them, and it is the turn of tanks */
    const q = this.own, most = { arv: 1, tos: 1, dana: 2, ikv: 3, sav57: 2, nm116: 4, leo1: 5 }[q] /* guns that have to set up are worth less than they were */; if (most && n(q) < most && !(late && q !== 'arv') && this.w.canBuild(this.p, q) && this.w.rnd() < .2) return q; if (c.tech && n('scud') < [0, 1, 1, 2][this.lv] && !late && this.p.credits > 5000 && this.known().length > 2 && this.w.rnd() < .25) return 'scud'; if (c.radar && n('mlay') < [0, 1, 1, 2][this.lv] && this.w.time > 300 && this.w.rnd() < .2) return 'mlay'; if (this.lv >= 1 && this.w.time > 360) { if (c.repair && this.own !== 'arv' && n('fixer') < [0, 1, 1, 2][this.lv] && this.w.rnd() < .15) return 'fixer'; if (c.hospital && n('ambu') < [0, 0, 1, 1][this.lv] && this.w.rnd() < .12) return 'ambu'; }
    // against somebody who sits behind his guns, artillery before anything else
    if (this.lv >= 2 && this.stone && !late && mine.filter(howitzer).length < 6 && this.w.rnd() < .7) { const l = ['mlrs', this.own, 'arty'].filter((t) => ['mlrs', 'dana', 'arty'].includes(t) && this.w.canBuild(this.p, t)).sort((a, b) => n(a) - n(b)); if (l.length) return l[0]; }
    // the works get quicker at what they go on making
    const on = this.plan.run && this.p.line.veh; if (on && on.n < DOCTRINE[this.p.faction].most + 3 && this.plan.like[on.type] && this.w.canBuild(this.p, on.type) && (on.type !== 'mlrs' || n('mlrs') < 2 && !late) && !(on.type === 'tank' && c.tech && this.w.rnd() < .5) /* the better one can be had */ && this.w.rnd() < this.plan.run) return on.type;
    const conc = this.known().filter((k) => BUILDINGS[k.type].wp.length).length, siege = 1 + Math.min(1.4, conc * .2), tubes = 3 + (this.lv >= 2 ? Math.min(3, conc >> 2) : 0); /* against many guns in concrete: what reaches further than they do */ const o = { tank: 1.5 + m.light + m.heavy * .8, ifv: .8 + m.inf * .9 + m.light * .3 }; if (c.radar && this.lv >= 1 && n('arty') < tubes && !late) o.arty = .7 * siege; if (n('mlrs') < tubes && !late && this.w.canBuild(this.p, 'mlrs')) o.mlrs = .7 * siege; const sky = Math.min(4, Math.floor((this.airV || 0) / 2500)); if (c.radar && this.enemyAir() && n('spaa') < 3 + sky) o.spaa = 2.2 + sky * .8; else if (c.radar && this.lv >= 2 && !n('spaa')) o.spaa = .5; if (c.radar && n('td') < [1, 2, 3, 3][this.lv]) o.td = .3 + m.heavy * .35; if (c.tech && this.p.credits > 700 /* it is paid for while it is built */) { o.heavy = 1.6 + m.heavy + m.light * .8; o.tank *= .5; } /* for the same money the better tank */ for (const k in this.plan.like) if (o[k]) o[k] *= this.plan.like[k]; return this.pick(o);
  }
  // Would a building here close a gap? The free squares around it must form one stretch; two stretches with something solid between them may be
  // the two ends of the only way through, and then the trucks are locked in.
  plugs(x, z, W, H) { const l = []; for (let i = -1; i < W; i++) l.push([i, -1]); for (let j = -1; j < H; j++) l.push([W, j]); for (let i = W; i > -1; i--) l.push([i, H]); for (let j = H; j > -1; j--) l.push([-1, j]); const f = l.map(([i, j]) => { const X = x + i, Z = z + j; return X >= 0 && Z >= 0 && X < N && Z < N && this.w.passable(Z * N + X, false); }); let runs = 0; f.forEach((v, i) => { if (v && !f[(i + f.length - 1) % f.length]) runs++; }); return runs > 1; }
  // Where the runway will lie one day. It needs a longer stretch of even ground than anything else, and once the base has grown over it there is
  // none left: so the spot is chosen first and everything else keeps off it. [x, z, face] of its corner, or null
  get field() {
    if (this.field_ !== undefined) return this.field_; const w = this.w, hq = this.blds.find((b) => b.type === 'hq'); if (!hq || this.lv < 1) return this.field_ = null; const ec = this.enemyDir(); let best = null, bs = 1e9;
    for (let f = 0; f < 2; f++) { const d = laid('runway', f); for (let z = hq.cz - 24; z <= hq.cz + 24; z++) for (let x = hq.cx - 24; x <= hq.cx + 24; x++) {
      if (x < 4 || z < 4 || x + d.w > N - 4 || z + d.h > N - 4) continue; const px = (x + d.w / 2) * CELL - HALF, pz = (z + d.h / 2) * CELL - HALF, dh = hyp(px - hq.x, pz - hq.z); if (dh < 26 || dh > 76) continue; let s = Math.abs(dh - 42) + ((px - hq.x) * ec.x + (pz - hq.z) * ec.z) * .35; if (s >= bs) continue; let ok = true; const room = [];
      for (let j = 0; j < d.h && ok; j++) for (let i = 0; i < d.w && ok; i++) { const k = (z + j) * N + x + i; if (w.block[k] === 2) s += .3; else if (w.block[k] || w.nobuild[k] || w.owner[k]) ok = false; if (w.map.roadCell[k]) s += 1; }
      // hangars have to go somewhere too
      if (ok) for (const q of this.beside(x, z, f)) { const D = laid('hangar', q[2]); let free = q[0] > 1 && q[1] > 1 && q[0] + D.w < N - 2 && q[1] + D.h < N - 2 && w.grade(q[0], q[1], D).off <= UNEVEN; for (let j = 0; j < D.h && free; j++) for (let i = 0; i < D.w && free; i++) { const k = (q[1] + j) * N + q[0] + i; free = w.block[k] === 2 || !w.block[k] && !w.nobuild[k] && !w.owner[k]; } if (free) room.push(q); }
      s -= room.length * 9; if (!ok || !room.length || s >= bs || w.nodes.some((n) => Math.abs(n.x - px) < d.w * 2 + 12 && Math.abs(n.z - pz) < d.h * 2 + 12)) continue; if (w.grade(x, z, d).off > 1.6) continue; bs = s; best = [x, z, f, room.slice(0, 2)];
    } }
    return this.field_ = best;
  }
  // the places along a runway where a hangar opens straight onto it: [x, z, face]. all: also those that take up the middle
  beside(x, z, f, all) { const l = []; for (const o of all ? [0, 6, 1, 5, 2, 4, 3] : [0, 6]) l.push(...f & 1 ? [[x + o, z - 4, 0], [x + o, z + 2, 2]] : [[x - 4, z + o, 1], [x + 2, z + o, 3]]); return l; }
  placeIt(type) {
    const w = this.w, p = this.p, d = BUILDINGS[type], hq = this.blds.find((b) => b.type === 'hq') || this.blds[0]; if (!hq) return; const own = this.blds; let best = null, bs = 1e9; const ec = this.enemyDir();
    const def = d.tab === 'd', pad = def ? 0 : 1; const nodes = w.nodes.filter((n) => n.amt > 2000);
    const depots = own.filter((b) => b.type === 'depot');
    const F = this.field, D = F && laid('runway', F[2]), air = type === 'runway'; if (air && F && w.canPlace(p.id, type, F[0], F[1], F[2])) { w.place(p.id, type, F[0], F[1], F[2]); this.failPlace = 0; return; } if (type === 'hangar') { for (const r of own) if (r.d.strip) for (const q of this.beside(r.cx, r.cz, r.face || 0, 1)) if (w.canPlace(p.id, type, ...q)) { w.place(p.id, type, ...q); this.failPlace = 0; return; } w.cancelProd(p.id, type); this.failPlace = 0; (this.full ||= {})[type] = w.time + 150; return; } const keep = F && !air && !p.count.runway && !p.count._runway && ((this.failPlace || 0) < 3 || p.count[type] || !/^(power|depot|barracks|factory|radar|tech)$/.test(type)); // only what a base cannot live without may take the runway's place
    const far = d.sea ? 18 : 0; const x0 = Math.min(...own.map((b) => b.cx)) - 9 - far, x1 = Math.max(...own.map((b) => b.cx + b.d.w)) + 6 + far, z0 = Math.min(...own.map((b) => b.cz)) - 9 - far, z1 = Math.max(...own.map((b) => b.cz + b.d.h)) + 6 + far; const st = def ? 2 : 1; let st2 = 0;
    for (let z = z0; z <= z1; z += st) for (let x = x0; x <= x1; x += st) {
      if (x < 1 || z < 1 || x + d.w >= N - 1 || z + d.h >= N - 1) continue; if (keep && x < F[0] + D.w + 1 && x + d.w > F[0] - 1 && z < F[1] + D.h + 1 && z + d.h > F[1] - 1) continue; if (F && !air && !p.count.hangar && ((this.failPlace || 0) < 3 || p.count[type]) && F[3].some(([X, Z, g]) => { const D = laid('hangar', g); return x < X + D.w && x + d.w > X && z < Z + D.h && z + d.h > Z; })) continue; const px = (x + d.w / 2) * CELL - HALF, pz = (z + d.h / 2) * CELL - HALF, dh = hyp(px - hq.x, pz - hq.z); let s, f = air ? st2++ & 1 : 0;
      if (type === 'depot') { const l = nodes.map((n) => hyp(n.x - px, n.z - pz) + (depots.some((q) => hyp(q.x - n.x, q.z - n.z) < 34) ? 60 : 0)); s = l.length ? Math.min(...l) : dh; if (nodes.some((n) => hyp(n.x - px, n.z - pz) < 22)) s += 14; /* a truck has to fit between the crates and the wall */ }
      else if (def) { const f = ((px - hq.x) * ec.x + (pz - hq.z) * ec.z); s = Math.abs(dh - ({ mines: 62, howpit: 24, tower: 50, abm: 26 }[type] || 44)) - f * (type === 'howpit' || type === 'abm' ? .15 : .55); for (const b of own) if (b.d.tab === 'd') { const q = hyp(b.x - px, b.z - pz); if (q < 20) s += (20 - q) * (type === b.type ? 2.4 : 1.2); } }
      // fuel goes up in a great fire: behind the base and away from everything else
      else if (type === 'fuel') { s = Math.abs(dh - 42) + ((px - hq.x) * ec.x + (pz - hq.z) * ec.z) * .5; for (const b of own) { const q = hyp(b.x - px, b.z - pz) - b.r; if (q < 18) s += (18 - q) * 1.6; } }
      else if (type === 'hospital') s = Math.abs(dh - 30) - ((px - hq.x) * ec.x + (pz - hq.z) * ec.z) * .3 + w.rnd() * 4;
      else if (d.sea) s = dh + w.rnd() * 6; 
      else if (type === 'airport') s = (F ? hyp((F[0] + D.w / 2) * CELL - HALF - px, (F[1] + D.h / 2) * CELL - HALF - pz) * .6 : 0) + Math.abs(dh - 36) * .6 + w.rnd() * 4;
      else s = Math.abs(dh - 24) + w.rnd() * 4;
      if (s >= bs || !w.canPlace(p.id, type, x, z, f)) continue; let ok = true; if (d.block !== 0 && !d.sea && this.plugs(x, z, d.w, d.h) && (s += 40) >= bs) continue;
      if (pad && !d.sea) for (let j = -1; j <= d.h + (d.prod || type === 'depot' ? 1 : 0) && ok; j++) for (let i = -1; i <= d.w && ok; i++) { const k = (z + j) * N + x + i; if (w.block[k] === 4 || (type !== 'depot' && !air && w.map.roadCell[k] && w.rnd() < .5)) ok = false; }
      if (ok) { bs = s; best = [x, z, f]; }
    }
    if (best) { if (d.set) w.dig(p.id, type, [best[0], best[1], best[0], best[1]]); else w.place(p.id, type, best[0], best[1], best[2]); this.failPlace = 0; } else if (++this.failPlace > 4) { w.cancelProd(p.id, type); this.failPlace = 0; (this.full ||= {})[type] = w.time + 150; } // no room: try something else for a while, or this one order would hold up all the others
  }
  // Where the army waits: the roomiest piece of ground near the front of the base, found by walking outwards from the headquarters. Next to
  // a depot the tanks would stand in its walls and in the way of the trucks. The place is kept until another one is clearly better.
  muster(hq, dir) {
    const w = this.w, T = w.time; if (this.post && T < this.postT) return this.post; this.postT = T + 15; const X = hq.x + dir.x * 38, Z = hq.z + dir.z * 38, from = w.freeNear(X, Z, 'tank', 14, false), a = cellOf(from.z) * N + cellOf(from.x), seen = new Set([a]), Q = [a]; let best = null, bs = -1e9;
    for (let h = 0; h < Q.length; h++) { const k = Q[h], cx = k % N, cz = (k - cx) / N, x = cellPos(cx), z = cellPos(cz), d = hyp(x - X, z - Z); let s = -d * .8 - (w.map.roadCell[k] ? 6 : 0) + (this.post && hyp(x - this.post.x, z - this.post.z) < 3 ? 9 : 0);
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (cx + i >= 0 && cx + i < N && cz + j >= 0 && cz + j < N && w.passable(k + j * N + i, false)) s++; for (const n of w.nodes) if (n.amt > 0 && hyp(n.x - x, n.z - z) < 20) s -= 15; if (s > bs) { bs = s; best = { x, z }; }
      if (d < 18) for (const n of [k - 1, k + 1, k - N, k + N]) if (n > N && n < N * N - N && !seen.has(n) && w.passable(n, false)) { seen.add(n); Q.push(n); } }
    return this.post = best || from; }
  enemyDir() { const e = this.enemies()[0], s = this.p.start; const t = e ? e.start : { x: 0, z: 0 }; const l = hyp(t.x - s.x, t.z - s.z) || 1; return { x: (t.x - s.x) / l, z: (t.z - s.z) / l }; }
  // The nearest first. Where two are as near as each other, the one on the left hand comes first: in a ring of bases everybody then marches on a different
  // neighbour, instead of two of them always falling on the same one
  // Several computers on one side share out their enemies: each has another one in mind, and after every attack they change over. They used to pick the same player for the whole match, both in the same second:
  // he had ten attacks to stand and his friend beside him none. The first round goes the shortest ways. The elite still strikes where it likes, and an attack with everything goes for the weakest
  mates() { return this.w.players.filter((q) => q.ai && q.alive && q.team === this.p.team); }
  mark() {
    if (this.lv > 2 || this.press) return; const e = this.enemies().sort((a, b) => a.id - b.id), us = this.mates(), n = e.length, i = us.indexOf(this.p); if (n < 2 || i < 0) return; let o = 0, bs = 1e9;
    for (let k = 0; k < n; k++) { const s = us.reduce((a, q, j) => { const t = e[(j + k) % n]; return a + hyp(q.start.x - t.start.x, q.start.z - t.start.z); }, 0); if (s < bs - 1) { bs = s; o = k; } } return e[(i + o + (this.turn || 0)) % n].id;
  }
  enemies() {
    const s = this.p.start, far = (q) => hyp(q.start.x - s.x, q.start.z - s.z), left = (q) => s.x * q.start.z - s.z * q.start.x > 0; const l = this.w.players.filter((q) => q.alive && this.w.enemy(this.p.id, q.id)).sort((a, b) => far(a) - far(b)); if (l.length < 2 || far(l[1]) > far(l[0]) * 1.03 || left(l[0]) || !left(l[1])) return l; return [l[1], l[0], ...l.slice(2)];
  }

  // Earthworks on the side of the enemy: lines of trench across the way in, tank positions beside them. army() fills them.
  digging() {
    const w = this.w, p = this.p, T = w.time, lv = this.lv, c = p.count, hq = this.blds.find((b) => b.type === 'hq'); if (!hq || p.q.s[0]?.wait || this.job || p.q.d.length) return; this.noDig = T + 12; const dir = this.enemyDir(), sx = -dir.z, sz = dir.x, face = Math.abs(dir.x) > Math.abs(dir.z) ? dir.x > 0 ? 1 : 3 : dir.z > 0 ? 0 : 2;
    this.lines = this.lines.filter((l) => l.some((id) => w.ents.has(id)));
    if (c.barracks && this.lines.length < [0, 1, 2, 3][lv] && T > [0, 330, 250, 190][lv] + this.lines.length * 130 && p.credits > 1400) {
      const off = [0, 34, -34][this.lines.length], along = Math.abs(sx) > Math.abs(sz), good = new Map(), can = (i, j) => { const k = j * N + i; let v = good.get(k); if (v === undefined) good.set(k, v = !w.map.roadCell[k] && w.canPlace(p.id, 'trench', i, j)); return v; }; let best = null, bs = 1e9;
      for (let n = [0, 5, 6, 7][lv]; n >= 4 && !best; n--) for (let d = 44; d <= 68; d += 4) for (let o = off - 14; o <= off + 14; o += 4) for (let bend = -2; bend <= 2; bend++) {
        const x = cellOf(hq.x + dir.x * d + sx * o), z = cellOf(hq.z + dir.z * d + sz * o), a = along ? [x - (n >> 1), z, x + (n >> 1), z + bend] : [x, z - (n >> 1), x + bend, z + (n >> 1)], l = lineCells(...a);
        if (!l.every(([i, j]) => can(i, j))) continue; const s = Math.abs(d - 56) + Math.abs(o - off) * .5 + (bend ? 0 : 3) + w.rnd() * 3; if (s < bs) { bs = s; best = a; }
      }
      if (best) { const l = []; this.lines.push(l); this.job = { type: 'trench', a: best, l, until: T + 90, face }; return; }
    }
    if (c.factory && (c.tankpit || 0) + (c._tankpit || 0) < [0, 1, 2, 4][lv] && T > [0, 460, 340, 280][lv] && p.credits > 2200) {
      let best = null, bs = 1e9; for (let d = 40; d <= 64; d += 4) for (let o = -44; o <= 44; o += 4) { const x = cellOf(hq.x + dir.x * d + sx * o), z = cellOf(hq.z + dir.z * d + sz * o); if (!w.canPlace(p.id, 'tankpit', x, z)) continue; const X = cellPos(x) + 2, Z = cellPos(z) + 2, back = { x: X - FACE[face][0] * 6.6, z: Z - FACE[face][1] * 6.6 }; if (!w.passable(cellOf(back.z) * N + cellOf(back.x), false) || w.map.roadCell[z * N + x] || this.plugs(x, z, 2, 2)) continue; let s = Math.abs(d - 50) + w.rnd() * 6; for (const b of this.blds) if (b.d.tab === 'd') { const q = hyp(b.x - X, b.z - Z); if (q < 15) s += (15 - q) * 2; } if (s < bs) { bs = s; best = [x, z, face]; } }
      if (best) { this.job = { type: 'tankpit', a: best, until: T + 60 }; return; }
    }
    // in front of a finished trench: wire against soldiers, then steel traps against vehicles, both with a way through at the ends
    if (lv >= 2 && p.credits > 1500) for (const l of this.ahead ||= []) { if (l.done > 1) continue; const type = l.done ? 'traps' : 'wire', off = l.done ? 6 : 3, [fx, fz] = FACE[l.face], [x0, z0, x1, z1] = l.a, a = [x0 + fx * off, z0 + fz * off, x1 + fx * off, z1 + fz * off]; l.done++; if (a.some((v) => v < 2 || v > N - 3) || !w.canBuild(p, type)) continue; const ok = runOf(type, a).filter(([x, z]) => !w.map.roadCell[z * N + x] && w.canPlace(p.id, type, x, z)).length; if (ok < 3) continue; this.job = { type, a, until: T + 60 }; return; }
  }
  // a line that has been decided on is laid piece by piece, as the pieces are made; what is left over is given back
  laying(it) {
    const w = this.w, p = this.p, J = this.job, D = BUILDINGS[J.type]; if (w.ready(p, J.type)) { const from = w.blds.length; w.dig(p.id, J.type, J.a); if (J.l) for (const b of w.blds.slice(from)) if (b.type === 'trench' && b.p === p.id) J.l.push(b.id); }
    const more = D.pit ? w.canPlace(p.id, J.type, J.a[0], J.a[1]) : runOf(J.type, J.a).some(([x, z]) => w.canPlace(p.id, J.type, x, z)); if (more && w.time < J.until) return; this.job = null; this.noDig = w.time + 40; /* now guns and strongpoints have their turn: they are made in the same place */ while (w.cancelProd(p.id, J.type)); if (J.l?.length) (this.ahead ||= []).push({ a: J.a, face: J.face, done: 0 });
  }
  // Soldiers who wait for the next attack do not stand about: they dig in where they are, one squad after another
  // Houses the enemy shoots out of. Enough soldiers close by go in; tanks that have none with them stay out of reach of the missiles, unless there are many of them
  storms(mine) {
    const w = this.w, T = w.time; if (this.lv < 1 || T < (this.brkT || 0)) return; this.brkT = T + 1.5; const nests = w.blds.filter((b) => b.d.slots && b.p >= 0 && b.inside.length && w.enemy(this.p.id, b.p) && w.visible(this.p.id, b)); if (!nests.length) return;
    for (const b of nests) {
      const near = (r) => mine.filter((u) => !u.inside && u.d.w.length && hyp(u.x - b.x, u.z - b.z) < r), D = w.melee(b.inside.map((i) => w.ents.get(i)).filter(Boolean)) * 1.3, by = new Map(); if (b.raid && !w.enemy(this.p.id, b.raid.p)) continue;
      for (const u of near(62)) if (STORM.hand[u.type] && !(u.brk > T) && u.order.t !== 'move' && u.order.t !== 'refill' && !u.hole) { const k = u.sq || u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); }
      const L = [...by.values()].sort((p, q) => hyp(p[0].x - b.x, p[0].z - b.z) - hyp(q[0].x - b.x, q[0].z - b.z) || p[0].id - q[0].id), go = []; for (const l of L) { if (w.melee(go) > D * 2) break; go.push(...l); } if (go.length && w.melee(go) > D * 1.3) { this.cmd(go, { t: 'enter', id: b.id }); for (const u of go) u.brk = T + 25; continue; }
      const men = b.inside.filter((i) => w.ents.get(i)?.d.w.includes('at')).length; if (!men || this.lv < 2) continue; const cars = near(48).filter((u) => u.d.cls === 'veh' && !u.d.alt && !howitzer(u) && u.d.w.length && !(u.shyT > T)); if (!cars.length || cars.length > men * .7 + 1 || mine.some((u) => u.brk > T && u.order.id === b.id)) continue;
      for (const u of cars) { const a = atan2(u.x - b.x, u.z - b.z), c = w.freeNear(b.x + sin(a) * 58, b.z + cos(a) * 58, u.type); u.shyT = T + 20; this.cmd([u], { t: 'move', x: c.x, z: c.z }); }
    }
  }
  // squads that wait at home and have lost men fill up again
  refits(pool) {
    const w = this.w, T = w.time; if (this.lv < 1 || T < (this.refitT || 60)) return; this.refitT = T + 6; if (this.p.credits < 700) return; const seen = new Set();
    for (const u of pool) { if (!u.sq || seen.has(u.sq) || u.order.t !== 'idle' || u.tgt || u.lastHit > T - 10) continue; seen.add(u.sq); if (w.short(u) < u.d.squad * .25) continue; const b = w.recruits(this.p.id, u.x, u.z); if (b && hyp(b.x - u.x, b.z - u.z) < 90) { this.cmd(w.mates(u).filter((m) => !m.inside), { t: 'refill' }); return; } }
  }
  foxholes(pool, hq) {
    const w = this.w, T = w.time, most = [0, 12, 24, 32][this.lv]; if (T < (this.foxT || 150) || !most) return; this.foxT = T + 14;
    if (w.berms.size < 40) { const t = pool.find((u) => u.d.berm && !u.berm && !u.cargo?.length /* it is about to drive them somewhere */ && u.order.t === 'idle' && !u.hold && !u.path && !u.tgt && hyp(u.x - hq.x, u.z - hq.z) > 26); if (t) this.cmd([t], { t: 'dig' }); } const men = pool.filter((u) => u.d.cls === 'inf' && !u.d.eng && !u.d.dep && u.order.t === 'idle' && !u.hold && !u.path && !u.tgt && hyp(u.x - hq.x, u.z - hq.z) > 26); if (!men.length || (this.mine || pool).reduce((n, u) => n + (u.hole ? 1 : 0), 0) >= most) return;
    const u = men[Math.floor(w.rnd() * men.length)], sq = u.sq ? men.filter((q) => q.sq === u.sq) : [u]; if (sq.length > 1) this.cmd(sq, { t: 'dig' });
  }
  // who holds the earthworks: soldiers for every line, one tank for every position. They stay there; the attack goes on without them.
  garrison(pool) {
    const w = this.w; let k = this.lines.reduce((a, l) => a + l.length, 0) ? 1 : 0;
    if (k) for (const l of this.lines) { const bs = l.map((id) => w.ents.get(id)).filter((b) => b && b.build >= 1); if (bs.length < 2) continue; const mid = bs[bs.length >> 1], in_ = this.mine.filter((u) => u.hold && hyp(u.x - mid.x, u.z - mid.z) < 24 || u.order.t === 'man' && hyp(u.order.x - mid.x, u.order.z - mid.z) < 24).length, want = Math.min(bs.length * 2, [0, 6, 8, 10][this.lv]) - in_; if (want < 2 && in_) continue; const men = pool.filter((u) => u.d.cls === 'inf' && u.type !== 'mortar' && u.type !== 'spec' && !u.hold && u.order.t === 'idle' && !u.tgt).sort((a, b) => hyp(a.x - mid.x, a.z - mid.z) - hyp(b.x - mid.x, b.z - mid.z)).slice(0, want); if (men.length >= 2) this.cmd(men, { t: 'man', id: mid.id }); }
    for (const b of this.blds) if (b.d.pit && b.build >= 1 && !b.crew && !this.mine.some((u) => u.order.t === 'pit' && u.order.id === b.id)) { const u = pool.filter((u) => ['td', 'tank', 'heavy'].includes(u.type) && !u.pit && u.order.t === 'idle' && !u.tgt && u.hp > u.mhp * .6).sort((x, y) => (y.type === 'td') - (x.type === 'td') || hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z))[0]; if (u) { this.cmd([u], { t: 'man', id: b.id }); } }
  }

  // ---------- army ----------
  army() {
    const w = this.w, T = w.time, mine = this.mine; const inSquad = new Set(this.squads.flatMap((s) => s.ids));
    const R = this.raid; const fighters = mine.filter((u) => u.d.w.length && !u.inside && !u.d.alt && u.d.cls !== 'ship' && !u.d.setup && !u.d.lays && !u.d.aid && u.type !== 'apc' && !(R && R.ids.includes(u.id)) && !this.inv?.ids.includes(u.id) /* on their way to the landing craft */ && !((u.hold && !u.fox || u.pit || u.order.t === 'pit') && (this.p.count.hq || this.p.count.factory))); let pool = fighters.filter((u) => !inSquad.has(u.id) && !this.scouts.includes(u.id) && !u.fixing);
    pool = this.hold(this.landed(pool)); if (this.lv >= 1) this.garrison(pool.filter((u) => u.order.t === 'idle')); pool = pool.filter((u) => u.order.t !== 'man' && u.order.t !== 'pit'); this.scout(mine); this.engineers(mine); if ((w.map.city || w.map.paved) && this.lv >= 1) this.occupy(mine, pool); if (this.lv >= 2) { this.raiding(mine, pool); if (this.raid) pool = pool.filter((u) => !this.raid.ids.includes(u.id)); /* or the next order of this very moment calls them away again */ }
    if (this.lv >= 1) this.shy(mine); for (const u of mine) if (u.d.harv && u.order.t === 'idle') this.cmd([u], { t: 'harvest' });
    const hq = this.blds.find((b) => b.type === 'hq') || this.blds[0] || this.p.start, dir = this.enemyDir(); const post = this.muster(hq, dir);
    // defend
    if (this.threat && T - this.threat.t < 12) {
      const near = this.enemySeen().filter((e) => hyp(e.x - this.threat.x, e.z - this.threat.z) < 45), ev = near.reduce((a, u) => a + val(u), 0); this.threatV = ev;
      if (this.threat.fresh || near.length) { this.threat.fresh = false; const resp = pool.filter((u) => u.order.t !== 'attack' && !this.covers(u, this.threat) && !(u.fox && hyp(u.x - this.threat.x, u.z - this.threat.z) < 40) && hyp(u.x - this.threat.x, u.z - this.threat.z) > 14); if (resp.length) this.cmd(resp, { t: 'amove', x: this.threat.x, z: this.threat.z });
        const pv = pool.reduce((a, u) => a + val(u), 0); if (this.lv >= 1 && ev > pv * 1.2 && ev > 2600) for (const s of this.squads) if (s.kind === 'main' && s.state !== 'back' && hyp(s.x - hq.x, s.z - hq.z) < 130) s.state = 'back'; }
    } else if (this.lv >= 1 && this.rescue(pool)) { /* on the way to a friend */ } else { const far = pool.filter((u) => u.order.t === 'idle' && !u.hold && hyp(u.x - post.x, u.z - post.z) > Math.max(26, Math.min(46, 14 + 7 * Math.sqrt(pool.filter((q) => q.d.cls === 'veh').length))) /* a large army needs a large place */); if (far.length) this.cmd(far, { t: 'amove', x: post.x, z: post.z, yard: 1 }); }
    this.storms(mine); this.refits(pool); this.foxholes(pool, hq); if (this.lv >= 2) this.answer(mine); this.strikes(mine); this.rockets(mine); this.layers(mine); this.helpers(mine); if (w.navy) this.fleetOps(mine); if (w.navy && (this.isle || this.fronts)) { this.invade(mine, pool); if (this.inv) pool = pool.filter((u) => !this.inv.ids.includes(u.id)); }
    // launch attacks
    const v = pool.reduce((a, u) => a + val(u), 0), L = PRESS[this.lv], press = this.weigh(fighters), calm = !(this.threat && T - this.threat.t < 12) || press && this.threatV < v * .5; /* a few shots at the base do not keep a much stronger army at home */
    const us = this.c.rest && !this.lastWave ? this.mates() : [], late = us.length > 1 ? this.c.rest * us.indexOf(this.p) / us.length : 0; /* two computers take turns, so there is as much quiet as with one */
    const since = T - Math.max(this.lastWave, this.c.first + late), quiet = this.threat ? T - this.threat.t : 999, blow = this.lv >= 2 && quiet > 12 && quiet < 50 && since > 90, /* an attack has just broken on the defences: whoever sent it has little left, so go after him now */ need = this.wave * (blow ? .55 : 1) * (T > 900 && !blow ? 1.3 : 1) * Math.max(.65, 1 - Math.max(0, since - 220) / 400), here = pool.reduce((a, u) => a + worth(u), 0), out = this.squads.reduce((a, s) => a + (s.kind === 'main' && s.state === 'go' ? this.might(s) : 0), 0), weak = !blow && since < L.hold && (here < Math.min(this.foe * (this.lv >= 2 ? 1.15 - Math.max(0, since - 200) / 600 : 1), this.c.waveMax) || this.stone && pool.filter(howitzer).length < 3); /* one wave after another into guns that are stronger than each of them only wastes what together would be enough */
    if (this.c.every && !this.isle && !press && (this.p.count.hq || this.p.count.factory)) { /* the easier levels, see CFG */ if (T > this.c.first && calm && since > this.c.rest && v > (since > this.c.every ? Math.min(this.wave, this.c.wave) * .6 : this.wave * 1.25)) { this.launch(this.part(pool, Math.max(this.wave, v * this.c.share)), 'main'); this.wave = Math.min(this.c.waveMax, this.wave * this.c.grow); } }
    else if (this.isle) { /* nobody can walk there: see invade() */ } else if (press && calm && T > this.c.first && T - this.lastWave > L.gap && here + out > this.foe * L.sure /* those who are out there and those who follow are enough together */ && v > Math.max(Math.min(need, this.c.wave * L.least), this.foe * .2) /* reinforcements in twos and threes only die on the way */) this.launch(pool, 'main'); else if (T > this.c.first && v > need && v > fighters.reduce((a, u) => a + val(u), 0) * (this.lv >= 2 ? .5 : 0) /* the army goes, not a part of it */ && !weak && (blow || since > 100) && calm) { this.launch(this.lv === 2 && T < this.c.all ? this.part(pool, this.wave * 1.3) : pool, 'main'); /* the first attacks of the veteran are of a size a player can stand, and each is bigger than the last */ if (!blow) this.wave = Math.min(this.c.waveMax, this.wave * this.c.grow); }
    else if (!this.p.count.hq && !this.p.count.factory && pool.length) this.launch(pool, 'main');
    if (this.c.harass && !this.isle && T > 210 && heads(pool) > 6 && this.squads.filter((s) => s.kind === 'harass').length < this.c.harass && T - (this.lastHarass || 0) > 100) { const r = pool.filter((u) => u.type === 'ifv' || u.type === 'jeep').slice(0, 3); if (r.length >= 2) { this.lastHarass = T; this.launch(r, 'harass'); } }
    const hel = mine.filter((u) => gunship(u.d) && !inSquad.has(u.id) && u.id !== this.raid?.car && !u.cargo?.length && u.ammo >= u.d.ammo * .8); if (hel.length >= [9, 2, 2, 3][this.lv]) this.launch(hel, 'air');
    for (const s of this.squads.slice()) if (this.squads.includes(s)) this.runSquad(s, post);
  }
  might(s) { return s.ids.reduce((a, i) => { const u = this.w.ents.get(i); return a + (u ? worth(u) : 0); }, 0); }
  // Is it so much stronger that waiting for the next great wave would only give the enemy time to recover? It counts what it has seen itself: soldiers and tanks for some minutes, guns that are
  // known, and the longer nobody has looked at his base, the more it expects to find there. prey: the enemy it goes for then
  weigh(fighters) {
    const w = this.w, T = w.time, p = this.p, met = this.met ||= new Map(), look = this.look ||= {}, k = this.known(), dt = T - (this.weighT ?? T); this.weighT = T; for (const u of this.enemySeen()) if (u.d.w.length && !u.d.alt && u.d.cls !== 'ship') met.set(u.id, { p: u.p, v: worth(u), x: u.x, z: u.z, t: T });
    for (const [id, m] of met) if (T - m.t > 240 || !w.ents.has(id) && p.vis[cellOf(m.z) * N + cellOf(m.x)]) met.delete(id);
    let e = null, foe = 0, stone = 0, bs = 1e9; for (const q of this.enemies()) { const l = k.filter((b) => b.p === q.id); if (!l.length && !look[q.id]) continue; look[q.id] ||= 1; if (l.some((b) => p.vis[cellOf(b.z) * N + cellOf(b.x)])) look[q.id] += (T - look[q.id]) * Math.min(1, dt / 12); /* one glance over the fence does not tell much */ let f = (T - look[q.id]) * 25, c = 0; for (const m of met.values()) if (m.p === q.id || hyp(m.x - q.start.x, m.z - q.start.z) < 90) f += m.v; for (const b of l) if (BUILDINGS[b.type].wp.length) c += BUILDINGS[b.type].cost * 1.3; /* concrete is worth more than it costs */ f += c; const s = f + hyp(q.start.x - p.start.x, q.start.z - p.start.z) * 20; if (s < bs) { bs = s; e = q; foe = f; stone = c; } }
    const own = fighters.reduce((a, u) => a + worth(u), 0); this.prey = e ? e.id : -1; this.foe = foe; this.stone = stone > 6000 && stone > foe * .55; /* he sits behind his guns */ return this.press = !!e && T > (this.c.all || 0) && own > this.c.wave * .4 && own > Math.max(foe, 1500) * PRESS[this.lv].push * (this.press ? .78 : 1);
  }
  // An ally whose base is under attack gets everybody who is waiting at home, if that is not too far and it can change anything
  rescue(pool) {
    const w = this.w, me = this.p, seen = this.enemySeen().filter((e) => e.d.w.length && !e.d.alt && e.d.cls !== 'ship'); if (!seen.length || this.isle) return false; let to = null, bd = 360; for (const p of w.players) { if (p === me || p.team !== me.team || !p.alive) continue; const h = p.start, l = seen.filter((e) => hyp(e.x - h.x, e.z - h.z) < 75); if (l.reduce((a, u) => a + val(u), 0) < 2500) continue; const d = hyp(h.x - me.start.x, h.z - me.start.z); if (d < bd) { bd = d; const c = l.sort((a, b) => hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z))[0]; to = { x: (c.x + h.x) / 2, z: (c.z + h.z) / 2 }; } }
    if (!to) return false; const go = pool.filter((u) => u.d.w.length && !u.d.still && !u.d.alt && !u.tgt && (u.order.t === 'idle' && !(u.hold && !u.fox) || u.aided > w.time - 20 && hyp(u.order.x - to.x, u.order.z - to.z) > 40) && hyp(u.x - to.x, u.z - to.z) > 40); if (go.length) { for (const u of go) u.aided = w.time; this.cmd(go, { t: 'amove', x: to.x, z: to.z }); } return true;
  }
  // Trucks do not wait to be shot at: they turn round when armed enemies come near, and leave the pile there alone for a while
  shy(mine) {
    const w = this.w, T = w.time, l = mine.filter((u) => u.d.harv && !u.inside), hot = this.hot ||= []; if (!l.length) return; const foes = this.enemySeen().filter((e) => e.d.w.length && !e.d.alt && e.d.cls !== 'ship'), deps = this.blds.filter((b) => b.type === 'depot'), home = (o) => Math.min(999, ...deps.map((b) => hyp(b.x - o.x, b.z - o.z)));
    for (const u of l) {
      if (u.order.t !== 'harvest' || u.order.home && u.order.dep) continue; const n = w.nodes[u.order.node]; if (n && home(n) > 45 && (hot[n.id] || 0) < T && foes.some((e) => hyp(e.x - n.x, e.z - n.z) < 38)) hot[n.id] = T + 45;
      const near = foes.some((e) => hyp(e.x - u.x, e.z - u.z) < 40) && home(u) > 50; if (near && u.load > u.d.harv * .4) { u.order.home = true; u.path = null; continue; } if (!near && !(n && hot[n.id] > T)) continue;
      const q = this.pile(u, home); if (q) this.cmd([u], { t: 'harvest', node: q.id }); else if (near) { u.order.home = true; u.path = null; }
    }
  }
  pile(u, home) { const w = this.w, isle = w.wide && this.landOf(u); let b = null, bs = 1e9; for (const n of w.nodes) { if (n.amt < 150 || this.hot?.[n.id] > w.time || this.p.shut?.[n.id] > w.time || !this.p.seen[cellOf(n.z) * N + cellOf(n.x)] || isle && this.landOf(n) !== isle) continue; const s = home(n) + hyp(u.x - n.x, u.z - n.z) * .3 + w.units.reduce((a, q) => a + (q !== u && q.p === u.p && q.d.harv && q.order.node === n.id ? 18 : 0), 0); if (s < bs) { bs = s; b = n; } } return b; }
  known() { return [...this.p.known.values()].filter((k) => this.w.enemy(this.p.id, k.p) && this.w.players[k.p]?.alive !== false && !BUILDINGS[k.type].minor); }
  target(kind, x, z, who) {
    let k = this.known().filter((b) => !BUILDINGS[b.type].slots); /* a house with soldiers in it is no goal. With nothing else known the army goes for his base: in towns it stayed at home for the whole match, or at the oil pump it had just taken, because houses were all it had seen of him */ const e = this.enemies(); if (!e.length) return null; const ground = kind !== 'air' && !(kind === 'main' && this.press) && this.contest(x, z, kind); if (ground) return ground; if (kind === 'main' && this.press && k.some((b) => b.p === this.prey)) k = k.filter((b) => b.p === this.prey); const him = kind === 'main' && !this.press && e.find((q) => q.id === who); if (him) k = k.filter((b) => b.p === who);
    if (kind !== 'main') { const tr = this.w.units.filter((u) => u.d.harv && this.w.enemy(this.p.id, u.p) && this.w.visible(this.p.id, u)); if (tr.length) { const t = tr[Math.floor(this.w.rnd() * tr.length)]; return { x: t.x, z: t.z, id: t.id }; } const dep = k.filter((b) => b.type === 'depot' || b.type === 'oil'); if (dep.length) { const t = dep[Math.floor(this.w.rnd() * dep.length)]; return { x: t.x, z: t.z + 10, id: t.id }; } const n = this.w.nodes.filter((n) => n.amt > 0).sort((a, b) => hyp(a.x - e[0].start.x, a.z - e[0].start.z) - hyp(b.x - e[0].start.x, b.z - e[0].start.z))[0]; return n ? { x: n.x, z: n.z } : { x: e[0].start.x, z: e[0].start.z }; }
    if (!k.length) { const q = him || e[this.lv >= 2 ? 0 : Math.floor(this.w.rnd() * e.length)], n = this.look?.[q.id] && this.seek(q); if (n) return n; return { x: q.start.x + (this.w.rnd() - .5) * 60, z: q.start.z + (this.w.rnd() - .5) * 60 }; }
    const all = kind === 'main' && this.press, sky = all && this.enemyAir() ? 35 : 0, pr = WORTH; let b = null, bs = -1e9;
    for (const t of k) { const guns = this.lv >= 2 ? k.filter((q) => BUILDINGS[q.type].wp.length && hyp(q.x - t.x, q.z - t.z) < 30).length : 0; const s = (pr[t.type] || 8) + (all ? { hq: 45, factory: 25, airfield: sky, airport: sky }[t.type] || 0 : 0) /* without the first two nothing is built any more */ - hyp(t.x - x, t.z - z) * .28 - guns * (all ? 3 : 7) + this.w.rnd() * 10; if (s > bs) { bs = s; b = t; } }
    return b && { x: b.x, z: b.z + 6, id: b.id };
  }
  // His base is gone as far as anybody knows, and yet he is still there: so look where the ground is worth building on, one place after another
  seek(q) { const w = this.w, T = w.time, been = this.been ||= {}, far = (n) => hyp(n.x - q.start.x, n.z - q.start.z), n = w.nodes.filter((n) => !(T - been[n.id] < 150) && !this.p.vis[cellOf(n.z) * N + cellOf(n.x)] && (!w.wide || this.landOf(n) === this.landOf(q.start))).sort((a, b) => far(a) - far(b))[0]; if (!n) return null; been[n.id] = T; return { x: n.x, z: n.z }; }
  // Has anybody on the other side fired ballistic missiles, or is a missile site of theirs known?
  rocketsFeared() { return this.enemies().some((e) => this.w.bmBy >> e.id & 1) || this.known().some((k) => k.type === 'silo'); }
  // Missile trucks: each picks the best known building it can reach without driving far forward, leaves alone what a missile defence covers, and drives home to load
  // repair vehicles and ambulances keep a little behind the largest body of troops, and stay at home while there is none
  helpers(mine) {
    const w = this.w, T = w.time; if (T < (this.aidT || 0)) return; this.aidT = T + 7; const l = mine.filter((u) => u.d.aid && !u.inside && !u.crew && !u.aid && (u.order.t === 'idle' || u.order.t === 'move')); if (!l.length) return;
    const s = this.squads.filter((s) => s.kind === 'main').sort((a, b) => b.ids.length - a.ids.length)[0], us = s ? s.ids.map((i) => w.ents.get(i)).filter(Boolean) : [], home = this.p.start; let to = { x: home.x, z: home.z }, near = 60;
    if (us.length > 3) { const x = us.reduce((a, u) => a + u.x, 0) / us.length, z = us.reduce((a, u) => a + u.z, 0) / us.length, d = hyp(home.x - x, home.z - z) || 1; to = { x: x + (home.x - x) / d * Math.min(d, 26), z: z + (home.z - z) / d * Math.min(d, 26) }; near = 24; }
    l.forEach((u, i) => { if (hyp(u.x - to.x, u.z - to.z) < near || hyp(u.gx - to.x, u.gz - to.z) < near * .7 && u.order.t === 'move' || w.wide && this.landOf(u) !== this.landOf(to)) return; const c = w.freeNear(to.x + (i % 3 - 1) * 9, to.z + (i >> 1) * 7, u.type, 14); this.cmd([u], { t: 'move', x: c.x, z: c.z }); });
  }
  // mine layers: fields across the ways from the enemy, at sea in front of the yard. Clearing what others have laid they do by themselves
  layers(mine) {
    const w = this.w, T = w.time; if (T < (this.layT || 0)) return; this.layT = T + 6; const e = this.enemies()[0]; if (!e) return;
    for (const u of mine) {
      if (!u.d.lays || u.order.t !== 'idle' || !u.rack || u.inside) continue; const sea = u.d.cls === 'ship', type = u.d.lays, own = this.blds.filter((b) => b.type === type), h = sea ? this.blds.find((b) => b.type === 'yard') : this.blds.find((b) => b.type === 'hq'); if (!h || own.length >= (sea ? [0, 4, 7, 10] : [0, 7, 12, 18])[this.lv]) continue;
      const dx = e.start.x - h.x, dz = e.start.z - h.z, L = hyp(dx, dz) || 1; let best = null, bs = -1e9;
      for (let i = 0; i < 16; i++) { const f = (sea ? 45 : 66) + w.rnd() * (sea ? 100 : 74), s = (w.rnd() - .5) * (sea ? 150 : 110), x = h.x + dx / L * f - dz / L * s, z = h.z + dz / L * f + dx / L * s; if (Math.abs(x) > HALF - 14 || Math.abs(z) > HALF - 14) continue; const k = cellOf(z) * N + cellOf(x); if (sea ? w.deep[k] < 2 : w.block[k] || w.landOf && w.wide && this.landOf({ x, z }) !== this.landOf(h)) continue; let v = (w.map.roadCell[k] ? 14 : 0) - Math.abs(s) * .1 + w.rnd() * 6; for (const b of this.blds) { const q = hyp(b.x - x, b.z - z); if (b.type === type ? q < (sea ? 22 : 12) : q < 16) v = -1e9; } if (v > bs && w.fieldSpot(this.p, type, x, z)) { bs = v; best = { x, z }; } }
      if (best) this.cmd([u], { t: 'lay', x: best.x, z: best.z });
    }
  }
  rockets(mine) {
    const W = WEAPONS.srbm, k = this.known(), guard = k.filter((b) => b.type === 'abm'), home = this.blds.find((b) => b.type === 'hq') || this.p.start; for (const u of mine) { if (!u.d.setup || u.order.t !== 'idle' || u.inside) continue; if (u.cd[0] > 5) { if (u.cd[0] > 25 && !u.up && hyp(u.x - home.x, u.z - home.z) > 45) this.cmd([u], { t: 'move', x: home.x, z: home.z }); continue; } let best = null, bs = 6;
      for (const b of k) { if (BUILDINGS[b.type].slots) continue; const d = hyp(b.x - u.x, b.z - u.z); if (d < W.min + 6 || d > W.range + 210) continue; const s = (WORTH[b.type] || 8) - Math.max(0, d - W.range) * .16 - (this.lv >= 2 && guard.some((g) => hyp(g.x - b.x, g.z - b.z) < WEAPONS.abm.range) ? 34 : 0) + this.w.rnd() * 12; if (s > bs) { bs = s; best = b; } }
      if (best) this.cmd([u], { t: 'shell', x: best.x, z: best.z }); }
  }
  // whole squads and vehicles in the order they came, until together they are worth so much
  part(pool, most) { const by = new Map(); for (const u of pool) { const k = u.sq || u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); } const out = []; let v = 0; for (const l of by.values()) { if (v >= most) break; for (const u of l) { out.push(u); v += worth(u); } } return out; }
  launch(us, kind) {
    const x = us.reduce((a, u) => a + u.x, 0) / us.length, z = us.reduce((a, u) => a + u.z, 0) / us.length, all = kind === 'main' && this.press, lead = all && this.squads.filter((s) => s.kind === 'main' && s.state === 'go').sort((a, b) => hyp(a.x - a.t.x, a.z - a.t.z) - hyp(b.x - b.t.x, b.z - b.t.z))[0], who = kind === 'main' ? this.mark() : undefined, t = lead ? { ...lead.t } : this.target(kind, x, z, who); if (!t) return; if (kind === 'main') { this.lastWave = this.w.time; if (who !== undefined) this.turn = (this.turn || 0) + 1; }
    // veterans and above split large armies into two prongs
    if (kind === 'main' && !all && this.lv >= 2 && heads(us) > 19 && us.reduce((a, u) => a + worth(u), 0) > this.foe * 1.8) { /* only who is much stronger can afford two blows at once */ let k = 0; const g = new Map(us.map((u) => [u.sq || u.id, 0])); for (const q of g.keys()) g.set(q, k++ % 3); const a = us.filter((u) => g.get(u.sq || u.id)), b = us.filter((u) => !g.get(u.sq || u.id)); this.squads.push(this.mk(a, kind, t, x, z, who)); const t2 = this.target('harass', x, z) || t; this.squads.push(this.mk(b, kind, t2, x, z)); } else this.squads.push(this.mk(us, kind, t, x, z, who));
  }
  mk(us, kind, t, x, z, who) { const s = { ids: us.map((u) => u.id), kind, t, who, state: 'go', v0: us.reduce((a, u) => a + val(u), 0), born: this.w.time, x, z, ord: -99 }; if (kind === 'main') s.via = this.way(x, z, t); return s; }
  // Guns in concrete reach further than tanks, and artillery reaches further than those guns: the column halts outside, and its artillery takes them one after another, the nearest first. It shells
  // what is known to be there, seen or not, for about as long as it should take. Not for ever, or the enemy would have time to build new ones
  siege(s, us) {
    const w = this.w, T = w.time, tube = (u) => WEAPONS[u.d.w[0]], tubes = us.filter(howitzer), men = us.filter((u) => !u.d.dep); if (!tubes.length || !men.length || T > (s.till ?? T)) return false; if (this.press && this.might(s) > this.foe * 2) return false; /* no time to lose: he is building new ones */ const shot = this.shot ||= {}; let g = null, d = s.gun ? 114 : 98; /* once it has halted, a step back does not start it again */
    for (const k of this.known()) { const l = BUILDINGS[k.type].wp; if (!l.length || shot[k.id] > T || !l.some((i) => WEAPONS[i].g) || l.some((i) => WEAPONS[i].range > 80)) continue; const q = hyp(k.x - s.x, k.z - s.z); if (q < d) { d = q; g = k; } } if (!g) return false; s.till ??= (s.from = T) + 300;
    if (s.gun !== g.id) { s.gun = g.id; s.gunT = T; s.halt = -99; s.till = Math.min(s.from + 540, Math.max(s.till, T + 150)); } if (T - s.gunT > Math.min(170, 34 /* until it is in place and dug in */ + BUILDINGS[g.type].hp / tubes.reduce((a, u) => { const q = tube(u); return a + q.dmg * q.burst / q.cd * WARHEAD[q.wh].bldg * .5; }, 0))) shot[g.id] = T + 420; /* nobody saw whether it is gone. Once is enough: the column goes on */
    // the column waits out of reach of whatever stands there, beside its own artillery
    if (T - (s.halt ?? -99) > 15) { s.halt = T; const H = Math.max(60, ...this.known().filter((k) => hyp(k.x - g.x, k.z - g.z) < 40).flatMap((k) => BUILDINGS[k.type].wp.filter((i) => WEAPONS[i].g && WEAPONS[i].range <= 80).map((i) => WEAPONS[i].range + 24))), f = Math.max(H, d) / (d || 1), c = w.freeNear(g.x + (s.x - g.x) * f, g.z + (s.z - g.z) * f, 'tank', 14, false), l = men.filter((u) => d < H || !u.tgt); if (l.length) this.cmd(l, { t: d < H ? 'move' : 'amove', x: c.x, z: c.z }); } const l = tubes.filter((u) => u.order.t !== 'fire' || u.order.x !== g.x || u.order.z !== g.z); if (l.length) this.cmd(l, { t: 'fire', x: g.x, z: g.z }); s.ord = -99; return true; }
  // the middle of a body of troops without those who are far off, and how far from it most of them are
  bulk(us) {
    const mid = (l) => [l.reduce((a, u) => a + u.x, 0) / l.length, l.reduce((a, u) => a + u.z, 0) / l.length]; let l = us, [x, z] = mid(l); for (let i = 0; i < 3 && l.length > 3; i++) { l = us.map((u) => [hyp(u.x - x, u.z - z), u]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).slice(0, Math.ceil(us.length * .7)).map((q) => q[1]); [x, z] = mid(l); }
    const d = us.map((u) => hyp(u.x - x, u.z - z)).sort((a, b) => a - b); return [x, z, d[Math.floor((d.length - 1) * .85)] || 0]; }
  // before a long way the soldiers get up on the tanks that go with them. True: the column still waits for them
  mount(s, us, foes) {
    const w = this.w, T = w.time; if (s.mnt === 0) return false; if (s.mnt) { if (!foes.length && T - s.mnt < 15 && us.some((u) => u.order.t === 'enter')) return true; s.mnt = 0; s.ord = -99; for (const u of us) if (u.order.t === 'enter') w.setOrder(u, { t: 'idle' }); return false; }
    s.mnt = 0; if (this.lv < 2 || s.kind !== 'main' || foes.length || hyp(s.x - s.t.x, s.z - s.t.z) < 130) return false; const cars = us.filter((u) => u.d.ride && w.room(u) > 0), left = new Map(cars.map((c) => [c, w.room(c)])), by = new Map(), used = new Set(); for (const u of us) if (u.d.cls === 'inf' && u.type !== 'mortar') { const k = u.sq || u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); }
    for (const l of by.values()) { let c = null, bd = 45; for (const q of cars) { const d = hyp(q.x - l[0].x, q.z - l[0].z); if (left.get(q) >= l.length && d < bd) { bd = d; c = q; } } if (!c) continue; left.set(c, left.get(c) - l.length); used.add(c); this.cmd(l, { t: 'enter', id: c.id }); } if (!used.size) return false; s.mnt = T; this.cmd([...used], { t: 'stop' }); return true;
  }
  runSquad(s, post) {
    const w = this.w, T = w.time, all = s.ids.map((i) => w.ents.get(i)).filter((u) => u && !u.inside), led = this.lv >= 1 && all.some((u) => !u.d.dep), [mx, mz, wide] = this.bulk(led ? all.filter((u) => !u.d.dep) : all), us = s.kind === 'main' && s.state === 'go' && all.length > 4 ? all.filter((u) => hyp(u.x - mx, u.z - mz) < (led && u.d.dep ? 210 : 130)) : all; /* who has taken quite another way goes home and comes with the next attack: a column that waits for him turns round again and again */ if (us.length < all.length) this.cmd(all.filter((u) => !us.includes(u)), { t: 'move', x: post.x, z: post.z }); const up = s.ids.map((i) => w.ents.get(i)).filter((u) => u?.ride && !u.dead); /* on the tanks of the group */ s.ids = us.concat(up).map((u) => u.id); if (!us.length) { this.squads.splice(this.squads.indexOf(s), 1); return; }
    s.x = mx; s.z = mz; const v = us.concat(up).reduce((a, u) => a + val(u), 0), men = led ? us.filter((u) => !u.d.dep) : us, guns = led ? us.filter((u) => u.d.dep) : []; if (this.lv >= 1 && !led && s.kind === 'main') s.state = 'back'; /* guns alone take nothing */
    const foes = this.enemySeen().filter((e) => hyp(e.x - s.x, e.z - s.z) < 55), fv = foes.reduce((a, u) => a + (u.d.w.length ? val(u) : 0), 0) + this.known().filter((k) => BUILDINGS[k.type].wp.length && hyp(k.x - s.x, k.z - s.z) < 45).reduce((a, k) => a + BUILDINGS[k.type].cost, 0);
    let hand = v; for (const u of w.units) if (u.p !== this.p.id && u.d.w.length && !u.inside && w.players[u.p].team === this.p.team && hyp(u.x - s.x, u.z - s.z) < 55) hand += val(u); /* with those of an ally who are here as well */
    if (s.kind === 'air') { if (us.every((u) => u.order.t === 'rearm' || u.ammo <= 1)) { this.squads.splice(this.squads.indexOf(s), 1); return; } }
    // all in: whoever is ahead waits out of reach of the guns for those who follow, and they go in as one
    let next = null; if (this.press && s.kind === 'main' && PRESS[this.lv].join) {
      const by = (o) => hyp(o.x - s.x, o.z - s.z), go = this.squads.filter((o) => o !== s && o.kind === 'main' && o.state === 'go' && o.ids.length), o = go.find((o) => by(o) < 45); if (o) { o.ids.push(...s.ids); o.v0 = v + o.ids.reduce((a, i) => { const u = w.ents.get(i); return a + (u && !s.ids.includes(i) ? val(u) : 0); }, 0); o.ord = -99; this.squads.splice(this.squads.indexOf(s), 1); return; }
      const d = hyp(s.x - s.t.x, s.z - s.t.z); next = go.filter((o) => by(o) < 330 && hyp(o.x - s.t.x, o.z - s.t.z) > d).sort((a, b) => by(a) - by(b))[0]; if (next && s.state === 'go' && !foes.length && d > 95 && d < 210 && this.might(s) < this.foe * 1.2 && T - (s.wait ??= T) < 60) { if (!s.held) { s.held = 1; const c = w.freeNear(s.x, s.z, 'tank', 14, false); this.cmd(men, { t: 'amove', x: c.x, z: c.z }); } this.battery(s, guns); return; }
    }
    if (s.state === 'go' && this.mount(s, us, foes)) return;
    if (s.state === 'go') {
      if (this.c.retreat && !this.isle && s.kind !== 'air' && s.kind !== 'drop' && ((v < s.v0 * this.plan.back * Math.max(.3, 1 - Math.max(0, T - 720) / 900) && fv > hand) || (fv > hand * (s.kind === 'harass' ? 1.1 : this.plan.lose + Math.max(0, T - 720) / 600) && T - s.born > 8))) { if (!next) s.state = 'back'; else if (T - s.ord > 5) { s.ord = T; this.cmd(us, { t: 'move', x: next.x, z: next.z }); } }
      else if (this.lv >= 2 && s.kind === 'main' && this.siege(s, us)) this.battery(s, guns.filter((u) => !howitzer(u))); else {
        this.battery(s, guns); if (this.gather(s, men, wide, foes)) return;
        // keep the column together before contact
        const dT = hyp(s.x - s.t.x, s.z - s.t.z);
        const its = s.t.id && w.ents.get(s.t.id), gone = s.t.id && (its ? !w.enemy(this.p.id, its.p) /* an engineer was faster: whole armies stood guard at their own oil pump for the rest of the match */ : !this.p.known.has(s.t.id)); const there = Math.max(14, Math.min(36, wide)); /* a large troop has arrived when the place lies among its men: its middle never gets there. It was sent to the same spot again and again, and drove about there for minutes */
        if (gone || dT < there && !foes.length && T - s.ord > 5) { const n = this.target(s.kind, s.x, s.z, s.who), same = n && !n.id && !s.t.id && hyp(n.x - s.t.x, n.z - s.t.z) < 3; if (n) { s.t = n; s.ord = -99; } if (same && dT < there) { /* the flag is not ours yet: one squad goes up to it, the others stay where they are */ s.ord = T; s.here = T; this.footUp(men, n); } }
        const idle = men.filter((u) => u.order.t === 'idle' && !u.tgt); if (T - (s.here ?? -99) > 6 && (T - s.ord > (this.lv >= 2 ? 9 : 16) || idle.length > men.length * .4)) {
          s.ord = T; const te = s.t.id && w.ents.get(s.t.id);
          if (te && w.visible(this.p.id, te) && (s.kind === 'air' || s.kind === 'drop' || this.press && s.kind === 'main' && fv < v * .35 && dT < 60)) this.cmd(men.filter((u) => u.order.t !== 'rearm'), { t: 'attack', id: te.id }); /* nobody is left to defend it: all of them on this one */
          else if (this.lv >= 1 && s.kind === 'main' && wide > 40 && dT > 100 && !foes.length && !s.reg && (s.regs || 0) < 4) { s.reg = T; s.regs = (s.regs || 0) + 1; const c = w.freeNear(s.x, s.z, 'tank', 14, false); this.cmd(men, { t: 'amove', x: c.x, z: c.z }); }
          else { s.reg = 0; this.cmd(men.filter((u) => u.order.t !== 'rearm' && !u.tgt), { t: 'amove', x: s.t.x, z: s.t.z }); }
        }
      }
    }
    if (s.state === 'back') { if (!s.backed) { s.backed = 1; this.cmd(us, { t: 'move', x: post.x, z: post.z, yard: 1 }); } if (hyp(s.x - post.x, s.z - post.z) < 32 || T - s.born > 400) this.squads.splice(this.squads.indexOf(s), 1); else if (us.every((u) => u.order.t === 'idle')) this.squads.splice(this.squads.indexOf(s), 1); }
  }
  // the nearest squad goes to a flag, unless somebody stands there
  footUp(men, t) { let b = null, bd = 1e9; for (const u of men) { if (u.d.cls !== 'inf') continue; const d = hyp(u.x - t.x, u.z - t.z); if (d < bd) { bd = d; b = u; } } if (b && bd > 5) this.cmd(men.filter((u) => u === b || b.sq && u.sq === b.sq), { t: 'amove', x: t.x, z: t.z }); }
  // In a city, and among works, the houses are the front line: small parties hold corners between home and the enemy, near supplies first, and move up later.
  occupy(mine, pool) {
    const w = this.w, T = w.time; if (T < [0, 150, 110, 80][this.lv] || T - (this.occT || -99) < 9) return; this.occT = T; const home = this.p.start, dir = this.enemyDir(), held = w.blds.filter((b) => b.p === this.p.id && b.d.slots); const inside = held.reduce((a, b) => a + b.inside.length, 0), cap = Math.min([0, 14, 26, 38][this.lv], [0, 8, 10, 12][this.lv] + T / 30);
    // a post that has seen nobody for a while is given up, and its men come back into the pool
    const seen = this.enemySeen(); for (const b of held) { if (seen.some((e) => hyp(e.x - b.x, e.z - b.z) < 60)) b.quiet = T; b.quiet ??= T; if (T - b.quiet > 170 && inside > cap * .5) { b.quiet = undefined; w.eject(b); return; } }
    const men = pool.filter((u) => u.d.garrison && u.type !== 'spec' && u.order.t === 'idle' && !u.tgt && u.hp > u.mhp * .5); if (inside >= cap || men.length < 3) return;
    const front = 55 + Math.min(90, T * .16), pts = [{ x: home.x + dir.x * front, z: home.z + dir.z * front, s: 0 }]; for (const n of w.nodes) if (n.amt > 3000 && hyp(n.x - home.x, n.z - home.z) < 170) pts.push({ x: n.x, z: n.z, s: 8 }); for (const b of w.blds) if (b.type === 'oil' && b.p === this.p.id) pts.push({ x: b.x, z: b.z, s: 5 });
    let best = null, bs = 1e9; for (const b of w.blds) { if (!b.d.slots || b.p >= 0 || b.hp < b.mhp * .5 || !this.p.seen[cellOf(b.z) * N + cellOf(b.x)] || hyp(b.x - home.x, b.z - home.z) > 210) continue; let s = 1e9; for (const p of pts) s = Math.min(s, hyp(b.x - p.x, b.z - p.z) + p.s); for (const h of held) { const d = hyp(b.x - h.x, b.z - h.z); if (d < 46) s += 46 - d; } s -= Math.min(20, (b.d.tall || 0) * .5); s += w.rnd() * 10; if (s < bs) { bs = s; best = b; } }
    if (!best) return; best.quiet = T; const at = men.sort((a, b) => hyp(a.x - best.x, a.z - best.z) - hyp(b.x - best.x, b.z - best.z)), pick = at.filter((u) => u.sq === at[0].sq); const hit = pick.length < 6 ? null : at.find((u) => u.type === 'at'); if (hit && !pick.includes(hit)) pick[pick.length - 1] = hit; this.cmd(pick.slice(0, best.d.slots), { t: 'enter', id: best.id });
  }
  // A carrier full of soldiers is set down beside something soft behind the enemy's line: from the air, along the road, or out of an open boat on the nearest beach
  raiding(mine, pool) {
    const w = this.w, T = w.time, R = this.raid, home = this.p.start;
    if (!R) {
      if (T < (this.raidT ??= [0, 0, 420, 300][this.lv]) || this.threat && T - this.threat.t < 12) return; const c = this.p.count, sea = this.raidSea ??= !!w.navy && this.fronts && c.yard > 0 && (this.isle && !c.airfield || w.rnd() < .5), type = sea ? 'rhib' : c.airfield ? this.p.faction === 1 ? 'heli' : 'lift' : 'apc', car = mine.find((u) => u.d.carry && (sea ? u.d.open : u.d.cls !== 'ship') && !this.squads.some((s) => s.ids.includes(u.id)) && u.hp > u.mhp * .6 && !u.cargo.length && (u.type === type || !c.airfield && !sea));
      if (!car) { if (sea && !c.yard) { this.raidSea = undefined; return; } const q = this.p.q[sea ? 'ship' : c.airfield ? 'air' : 'veh']; if (this.p.credits > (sea ? 900 : 1800) && !q.some((x) => x.type === type) && w.canBuild(this.p, type)) w.startProd(this.p.id, type); return; }
      const men = pool.filter((u) => u.d.cls === 'inf' && u.type !== 'mortar' && u.type !== 'aa' && u.hp > u.mhp * .6 && hyp(u.x - car.x, u.z - car.z) < (sea ? 130 : 90)).sort((a, b) => hyp(a.x - car.x, a.z - car.z) - hyp(b.x - car.x, b.z - car.z)).slice(0, car.d.carry); if (men.length < 5) return;
      const soft = this.known().filter((k) => ['depot', 'fuel', 'power', 'oil', 'silo', 'tech', 'howpit', 'radar'].includes(k.type)), guns = this.known().filter((k) => BUILDINGS[k.type].wp.length); let to = null, bs = -1e9; for (const k of soft) { const s = { silo: 30, fuel: 26, howpit: 22, depot: 18, tech: 16 }[k.type] || 10, g = guns.filter((q) => hyp(q.x - k.x, q.z - k.z) < 40).length; const v = s - g * 14 + w.rnd() * 12; if (v > bs) { if (sea) { const b = w.beach(car, k.x, k.z, this.landOf(k)); if (!b || hyp(b.lx - k.x, b.lz - k.z) > 85) continue; } bs = v; to = k; } } const at = sea && to && this.beachFor(car, to, this.landOf(to)); if (!to || sea && !at) { this.raidSea = undefined; this.raidT = T + 30; return; }
      this.raid = { car: car.id, ids: men.map((u) => u.id), to, st: 'load', t: T, at: at ? { x: at.lx, z: at.lz } : null }; this.cmd(men, { t: 'enter', id: car.id }); return;
    }
    const car = w.ents.get(R.car), men = R.ids.map((i) => w.ents.get(i)).filter(Boolean), end = (wait) => { const out = men.filter((u) => !u.inside && (!w.wide || this.landOf(u) === this.landOf(R.to)) /* whoever stayed behind on another island cannot walk there */); if (out.length) this.squads.push(this.mk(out, 'harass', { x: R.to.x, z: R.to.z, id: R.to.id }, out[0].x, out[0].z)); if (car && !car.cargo.length) { const y = R.at && this.blds.find((b) => b.type === 'yard') || home; this.cmd([car], { t: car.d.alt && this.p.count.airfield ? 'rearm' : 'move', x: y.x, z: y.z }); } this.raid = null; this.raidSea = undefined; this.raidT = T + wait; };
    if (!car) return end(150);
    if (R.st === 'load') { if (men.every((u) => u.inside) || T - R.t > (R.at ? 60 : 35) || R.at && car.cargo.length > 5 && T - R.t > 40) { if (car.cargo.length < 3) { if (car.cargo.length) this.cmd([car], { t: 'unload' }); return car.cargo.length ? (R.st = 'go') : end(60); } if (R.at) { this.cmd([car], { t: 'unload', x: R.at.x, z: R.at.z }); R.st = 'go'; R.t = T; return; } const dx = R.to.x - home.x, dz = R.to.z - home.z, l = hyp(dx, dz) || 1, side = w.rnd() < .5 ? -1 : 1; const c = w.freeNear(R.to.x + dz / l * 17 * side, R.to.z - dx / l * 17 * side, 'jeep', 14, false); this.cmd([car], { t: 'unload', x: c.x, z: c.z }); R.st = 'go'; R.t = T; } return; }
    if (!car.cargo.length || T - R.t > 110) { if (car.cargo.length) this.cmd([car], { t: 'unload' }); end([0, 0, 210, 140][this.lv]); }
  }
  micro() {
    const w = this.w; const rep = this.blds.find((b) => b.type === 'repair'), seen = this.enemySeen();
    for (const u of this.mine) { if (u.d.cls !== 'veh' || !u.d.w.length) continue; if (u.fixing) { if (u.hp > u.mhp * .92 || !rep) { u.fixing = false; } else if (u.order.t === 'idle' && w.distTo(u, rep) > 9) this.cmd([u], { t: 'move', x: rep.x, z: rep.z + 11 }); } else if (rep && u.hp < u.mhp * this.plan.fix && w.distTo(u, rep) < 220) { u.fixing = true; for (const s of this.squads) { const i = s.ids.indexOf(u.id); if (i >= 0) s.ids.splice(i, 1); } this.cmd([u], { t: 'move', x: rep.x, z: rep.z + 11 }); } }
    // wounded soldiers walk to the hospital between fights
    const hos = this.blds.find((b) => b.type === 'hospital' && b.build >= 1); if (hos) for (const u of this.mine) if (u.d.cls === 'inf' && !u.inside && u.order.t === 'idle' && !u.tgt && u.hp < u.mhp * .6 && w.distTo(u, hos) > 7 && w.distTo(u, hos) < 90) this.cmd([u], { t: 'move', x: hos.x, z: hos.z + 8 });
    for (const s of this.squads) { if (s.state !== 'go') continue; const us = s.ids.map((i) => w.ents.get(i)).filter(Boolean); let best = null, bs = 1e9; for (const e of seen) { const d = hyp(e.x - s.x, e.z - s.z); if (d > 42 || !e.d.w.length) continue; const q = e.hp + d * 6; if (q < bs) { bs = q; best = e; } } let pool = 0; if (best) for (const u of us) { const wp = w.weaponVs(u, best); if (pool > best.hp * 1.3) break; if (wp && wp.prio !== 'bldg' && WARHEAD[wp.wh][armorOf(best)] >= .3 && w.distTo(u, best) < w.range(u, wp)) { u.tgt = best.id; pool += wp.dmg * wp.burst * WARHEAD[wp.wh][armorOf(best)]; } } }
  }
  scout(mine) {
    if (this.lv < 1) return; this.scouts = this.scouts.filter((i) => this.w.ents.has(i)); const pts = this.scoutPts ||= [...this.w.nodes.map((n) => ({ x: n.x, z: n.z })), { x: 0, z: 0 }, ...this.w.blds.filter((b) => b.type === 'oil').map((b) => ({ x: b.x, z: b.z + 6 })), ...this.enemies().map((e) => ({ x: e.start.x, z: e.start.z }))].sort((a, b) => hyp(a.x - this.p.start.x, a.z - this.p.start.z) - hyp(b.x - this.p.start.x, b.z - this.p.start.z)).filter((q) => !this.w.navy || this.landOf(q) === this.landOf(this.p.start));
    if (this.scouts.length < 1 && pts.length) { const u = mine.find((u) => u.type === 'jeep') || (this.w.time < 300 && mine.find((u) => u.type === 'rifle')); if (u) this.scouts.push(u.id); }
    for (const id of this.scouts) { const u = this.w.ents.get(id); if (u && (u.order.t === 'idle')) { while (pts.length && this.p.seen[cellOf(pts[0].z) * N + cellOf(pts[0].x)]) pts.shift(); if (pts.length) { const t = pts.shift(); this.cmd([u], { t: 'move', x: t.x, z: t.z }); } else this.scouts.length = 0; } }
  }
  engineers(mine) {
    for (const u of mine) if (u.d.eng && u.order.t === 'idle') { const my = this.w.wide && this.landOf(u), t = this.w.blds.filter((b) => b.type === 'oil' && (!my || this.landOf(b) === my) && b.p !== this.p.id && !(b.p >= 0 && !this.w.enemy(this.p.id, b.p)) && this.p.seen[cellOf(b.z) * N + cellOf(b.x)]).sort((a, b) => hyp(a.x - u.x, a.z - u.z) - hyp(b.x - u.x, b.z - u.z))[0]; if (t) this.cmd([u], { t: 'enter', id: t.id }); }
  }
  powers() {
    const w = this.w, p = this.p; const rdy = (k, t = 0) => p.powers[k]?.ok && p.powers[k].t <= t; const k = this.known().filter((b) => !BUILDINGS[b.type].slots); if (this.lv === 0 && w.rnd() < .7) return; const main = this.squads.find((s) => s.kind === 'main');
    if (rdy('para')) this.drop(); if (rdy('recon') && this.lv >= 1) { const t = main?.t || this.enemies()[0]?.start; if (t) w.usePower(p.id, 'recon', t.x, t.z); }
    if (rdy('echelon') && !this.landFull(this.mine)) { const t = this.post || p.start; w.usePower(p.id, 'echelon', t.x, t.z); }
    // the Home Guard goes to whatever is attacked, and if nothing is, to the strongpoint that lies furthest forward
    if (rdy('guard')) { const o = this.threat && w.time - this.threat.t < 12 ? this.threat : null, foe = this.enemies()[0]?.start, l = o ? this.blds.filter((b) => b.build >= 1 && !b.d.minor) : [], to = o || foe, b = to && [...l, ...w.points.filter((q) => w.players[q.p]?.team === p.team)].sort((x, y) => hyp(x.x - to.x, x.z - to.z) - hyp(y.x - to.x, y.z - to.z))[0]; if (b) { const e = b.d ? w.door(b, 5) : b; w.usePower(p.id, 'guard', e.x, e.z); } }
    if (!k.length) return; const best = (r) => { let b = null, bs = 0; for (const a of k) { let s = 0; for (const c of k) if (hyp(a.x - c.x, a.z - c.z) < r) s += BUILDINGS[c.type].cost; if (s > bs) { bs = s; b = a; } } return b; };
    if (rdy('missile')) { const t = best(26); if (t) w.usePower(p.id, 'missile', t.x, t.z); }
  }
}
for (const m of [admiral, gunner, general, posts]) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(m))) Object.defineProperty(AI.prototype, k, d);
