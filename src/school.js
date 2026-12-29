// The training: a match on a small map against an enemy who only sits there, and twelve things to do, one after the other. What each step
// wants and when it is done stands here, without the page, so that a test can go through all of it. The panel is in ui/school.js.
import { MAPS } from './sim/map.js';
import { defOf, cellOf, cellPos } from './sim/world.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
export const training = () => ({ map: MAPS.findIndex((m) => m.id === 'rothenfurt'), seed: 1985, credits: 12000, hold: true, sky: false, arrive: false, school: true, players: [{ faction: 0, nat: 0, color: 0, level: null, team: 0, name: 'You', start: 0 }, { faction: 1, nat: 0, color: 1, level: null, team: 1, name: 'Enemy', start: 1 }] });

// mark: a place on the map to point at. look: a tab and a picture in it. init: what happens when the step begins. now: [how far, of how much].
// give: what somebody who skips the step needs for the later ones
export const STEPS = [
  { title: 'Move the view', text: 'Hold W, A, S or D, or push the mouse against an edge of the screen. Follow the arrow until you see the marked house.',
    mark: (L) => L.house, now: (L) => { const d = far(L.see().cam, L.house); return [Math.max(0, L.way - d), L.way - 38]; } },
  { title: 'Select a squad', text: 'Go back to your headquarters with H. Click one soldier and his whole squad is selected. Dragging a box selects everybody inside it.',
    mark: (L) => L.men()[0], now: (L) => [L.see().sel.some((u) => u.p === L.me.id && u.type === 'rifle') ? 1 : 0, 1] },
  { title: 'Send it somewhere', text: 'Right-click the marked spot. In the open a squad lasts seconds, behind a wall, in a wood or beside a tank much longer. Under fire they look for cover by themselves, if there is any near.',
    init: (L) => { L.spot = L.on(.42, 'rifle'); }, mark: (L) => L.spot, now: (L) => [L.men().some((u) => far(u, L.spot) < 10) ? 1 : 0, 1] },
  { title: 'Occupy a house', text: 'With the squad selected, right-click the marked house. A house is cover like a trench, and men shoot further from its windows. Bullets that come in still hurt them, and shells bring down the walls as well. A right-click on the ground does not bring them out: select the house for that.',
    mark: (L) => L.house, now: (L) => [L.house.inside.filter((id) => L.w.ents.get(id)?.p === L.me.id).length, Math.min(4, L.house.d.slots)] },
  { title: 'Turn a tank to the front', text: 'A tank is thick in front and thin behind: three shells from behind are enough. Select yours, press the right button on the marked spot, hold it and pull towards the enemy, along the arrow. Then let go.',
    init: (L) => { L.need('tank', 1); L.spot = L.open(.66); L.aim = L.to(L.spot); }, mark: (L) => ({ ...L.spot, a: L.aim }), now: (L) => [L.mine('tank').some((u) => far(u, L.spot) < 14 && !u.path && turn(u.hd - L.aim) < .9) ? 1 : 0, 1] },
  { title: 'Fight', text: 'An enemy carrier and a squad are coming down on the house. Your men fire by themselves. To pick a target for the tank, select it and right-click the carrier. A tank that is ordered back from an enemy in front of it drives backwards.',
    init: (L) => { L.need('tank', 1); L.patrol(); }, mark: (L) => L.foes().find((u) => u.shown), now: (L) => [L.sent.length - L.foes().length, L.sent.length] },
  { title: 'Build a Generator', text: 'Back to the base with H. Click Generator on the right. When it says Place, click it again and then the ground near your headquarters. Every other building needs its power.',
    look: ['s', 'power'], now: (L) => L.built('power'), give: 'power' },
  { title: 'Build a Supply Depot', text: 'Everything costs supplies, and trucks fetch them. Put the depot as close to the marked supply dump as it will go: a short way means more trips. A truck comes with it and starts by itself.',
    look: ['s', 'depot'], mark: (L) => L.dump, now: (L) => L.built('depot'), give: 'depot' },
  { title: 'Build a Barracks', text: 'It trains soldiers. With the Supply Depot it also opens the Vehicle Works, and with that the tanks.',
    look: ['s', 'barracks'], now: (L) => L.built('barracks'), give: 'barracks' },
  { title: 'Train a squad', text: 'Open the tab Men and click Riflemen. To choose where new squads go, select the barracks and right-click the ground.',
    look: ['inf', 'rifle'], init: (L) => { L.old = new Set(L.men().map((u) => u.id)); }, now: (L) => { const n = L.men().filter((u) => !L.old.has(u.id)).length; return [n ? 1 : L.me.q.inf[0]?.type === 'rifle' ? L.me.q.inf[0].t * .9 : 0, 1]; } },
  { title: 'Take a strongpoint', text: 'Send a squad to the marked flag and leave it there until the flag is yours. Only soldiers can take one. It brings supplies for as long as you hold it, and in most matches holding enough of them wins.',
    init: (L) => { L.need('rifle', 4); L.point = [...L.w.points].sort((a, b) => far(a, L.me.start) - far(b, L.me.start))[0]; }, mark: (L) => L.point, now: (L) => [L.w.players[L.point.p]?.team === L.me.team ? 1 : L.point.by === L.me.team ? L.point.up * .95 : 0, 1] },
  { title: 'Take the enemy post', text: 'Two more tanks have come to your headquarters. Shift+F selects your whole army. Then press C and click the marked post: everybody drives there and fights whatever is on the way. Destroy the headquarters to finish.',
    init: (L) => { L.need('tank', L.mine('tank').length + 2); L.need('rifle', 6); }, mark: (L) => L.post, now: (L) => [L.post.dead ? 1 : 1 - L.post.hp / L.post.mhp, 1] },
];

export class Lesson {
  // see: what the player is looking at, { cam: { x, z }, sel: [selected] }
  constructor(w, me, see) {
    this.w = w; this.me = me; this.see = see; this.i = -1; this.sent = []; const s = me.start, him = w.players.find((p) => p !== me); this.him = him; this.foe = him.start; this.post = w.blds.find((b) => b.p === him.id && b.type === 'hq');
    // of the troops an enemy usually begins with only one squad guards the post
    const men = w.units.filter((u) => u.p === him.id); let sq = 0; for (const u of men) if (u.type !== 'rifle' || u.sq !== (sq ||= u.sq)) w.remove(u);
    const near = (l) => [...l].sort((a, b) => far(a, s) - far(b, s))[0]; this.house = near(w.blds.filter((b) => b.d.slots && b.p < 0)); this.dump = near(w.nodes); this.way = far(s, this.house); this.next();
  }
  get step() { return STEPS[this.i]; } get over() { return this.i >= STEPS.length; }
  mine(t) { return this.w.units.filter((u) => u.p === this.me.id && u.type === t && !u.dead); } men() { return this.mine('rifle'); }
  foes() { return this.sent.filter((u) => !u.dead); }
  // a free spot so far along the way from the headquarters to the house
  on(k, type) { const s = this.me.start, h = this.house; return { ...this.w.freeNear(s.x + (h.x - s.x) * k, s.z + (h.z - s.z) * k, type) }; }
  to(q) { return Math.atan2(this.foe.x - q.x, this.foe.z - q.z); }
  // the same for a tank: open ground all around and for a way towards the enemy, so that it is seen, and the direction it is to look
  open(k) {
    const s = this.me.start, h = this.house, w = this.w, n = w.map.N, m = { x: s.x + (h.x - s.x) * k, z: s.z + (h.z - s.z) * k }, clear = (x, z) => { const i = cellOf(x), j = cellOf(z); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (w.block[(j + b) * n + i + a]) return false; return true; }; let best = null, bd = 1e9;
    for (let z = -40; z <= 40; z += 4) for (let x = -40; x <= 40; x += 4) { const q = { x: m.x + x, z: m.z + z }, r = Math.hypot(x, z), a = this.to(q); if (r < bd && far(q, s) > 24 && [-6, 0, 7, 14, 21].every((d) => clear(q.x + Math.sin(a) * d, q.z + Math.cos(a) * d))) { bd = r; best = q; } } return best || this.on(k, 'tank');
  }
  // nobody gets stuck because he has lost what a step asks for
  need(type, n) { const s = this.me.start; for (let k = 0; this.mine(type).length < n && k < 12; k++) { const c = this.w.freeNear(s.x - 14 + k * 7, s.z + 20, type); if (type === 'rifle') this.w.addSquad(type, this.me.id, c.x, c.z); else this.w.addUnit(type, this.me.id, c.x, c.z, { hd: 0, phd: 0 }); } }
  patrol() { const w = this.w, h = this.house, d = far(this.foe, h), at = (r, t) => w.freeNear(h.x + (this.foe.x - h.x) / d * r, h.z + (this.foe.z - h.z) / d * r, t, 30), a = at(96, 'ifv'), b = at(84, 'rifle'); this.sent = [w.addUnit('ifv', this.him.id, a.x, a.z), ...w.addSquad('rifle', this.him.id, b.x, b.z)]; w.command(this.him.id, this.sent.map((u) => u.id), { t: 'amove', x: h.x, z: h.z }); }
  built(t) { const b = this.w.blds.filter((q) => q.p === this.me.id && q.type === t && !q.dead).sort((p, q) => q.build - p.build)[0], it = this.me.q.s[0]; return [b ? .6 + .4 * Math.min(1, b.build) : it?.type === t ? it.done ? .6 : it.t * .6 : 0, 1]; }
  now() { const [a, b] = this.step.now(this); return Math.max(0, Math.min(1, a / b)); }
  // true when a step was finished just now
  tick() { if (this.over || this.now() < 1) return false; this.next(); return true; }
  next() { this.i++; this.step?.init?.(this); }
  skip() {
    if (this.over) return; const t = this.step.give, w = this.w; if (t && this.built(t)[0] < 1) { w.cancelProd(this.me.id, t); const d = defOf(t), s = t === 'depot' ? this.dump : this.me.start; let best = null, bd = 1e9; for (let z = 0; z < w.map.N; z++) for (let x = 0; x < w.map.N; x++) { const q = { x: cellPos(x) + d.w * 2, z: cellPos(z) + d.h * 2 }, r = far(q, s); if (r < bd && w.canPlace(this.me.id, t, x, z)) { bd = r; best = [x, z]; } } if (best) w.addBuilding(t, this.me.id, ...best).build = .97; /* it is finished like any other, so the depot brings its truck */ }
    if (this.step.title === 'Fight') for (const u of this.foes()) w.kill(u, null); this.next();
  }
}
