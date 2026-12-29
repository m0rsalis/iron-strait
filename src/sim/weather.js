// Day and night, rain, snow and sand: when they come, and what they do to those who are out in them. The picture (render/sky.js) reads the same clock, so what
// the player sees is what the rules know. Everything follows from the time and the number of the match, so nothing has to be sent or drawn by lot.
import { sin, sq } from './dm.js'; import { HALF, N } from './map.js'; import { CELL } from './data.js';

const mix = (a, b, k) => a + (b - a) * k, sm = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// seconds: the light of the map, the change, the other light, the change back. A match begins one minute into the first.
export const TIMES = [330, 180, 210, 180], LEAD = 60;
// 0 in the light that the map is made for, 1 in the other
export const phase = (t) => { t = (t + LEAD) % (TIMES[0] + TIMES[1] + TIMES[2] + TIMES[3]); const [a, b, c, d] = TIMES; return t < a ? 0 : t < a + b ? (t - a) / b : t < a + b + c ? 1 : 1 - (t - a - b - c) / d; };
// maps that begin at night and turn to day
export const DARK = new Set(['night']);

// How hard it rains (or snows), least and most, for each kind of map. Dry ground stays dry in the kept picture, so there it only drizzles.
export const FALL = { summer: [.06, .95], rain: [.55, 1], dusk: [0, .9], clear: [0, .22], harvest: [0, .24], desert: [0, .01], dust: [0, .04], steppe: [0, .20], night: [0, .5], winter: [.30, 1], firstsnow: [.10, .8], slush: [.34, 1], evening: [.12, .9], alps: [0, .06] };
export const SNOW = new Set(['winter', 'firstsnow', 'slush', 'evening', 'alps']);
const wave = (t, k) => sin(t * .0149 + k * 2.4) + .62 * sin(t * .0331 + k * 5.1);
// showers come and go every few minutes; the same for everybody in a match. k: which match
export const shower = (theme, t, k = 0, base = 0) => { const [a, b] = FALL[theme]; return mix(base, a + (b - a) * sm(-.35, 1.15, wave(t, k)), sm(20, 110, t)); };
// Sand in the air of the desert: now and then a storm, most of the time only a little that creeps over the ground
export const CALM = .16, storm = (theme, t, k = 0) => theme === 'dust' ? CALM : theme === 'steppe' ? CALM * .6 : /* dust that hangs in the air all day; more than CALM would count as a storm and take light */ theme !== 'desert' ? 0 : mix(CALM, 1, sm(.62, 1.36, wave(t, k)) * sm(60, 150, t));
// A storm crosses the map with the wind as a wall of dust: it reaches one side first, and clears there first. wind: where it blows to, on the ground; pace: metres a second
export const GALE = { wind: [.98, .199], pace: 15, least: .35, rise: 6, fall: 14 }, gust = (theme, t, k) => (storm(theme, t, k) - CALM) / (1 - CALM);
const lists = new Map(), HOUR = 3600;
// all storms of a match up to the hour after t, as [first second, how long it lasts at any one place, how strong it is from 0 to 1]. Worked out once for each kind of weather
export function gales(theme, t, k = 0) {
  if (theme !== 'desert') return []; let q = lists.get(k); if (!q) lists.set(k, q = { at: 0, on: -1, top: 0, l: [] });
  while (q.at < t + HOUR) { const s = gust(theme, q.at, k); if (s > .1) { if (q.on < 0) { q.on = q.at; q.top = 0; } q.top = Math.max(q.top, s); } else if (q.on >= 0) { const p = sm(.1, .75, q.top); if (p > GALE.least) q.l.push([q.on, q.at - q.on, p]); q.on = -1; } q.at++; } return q.l;
}
const [WX, WZ] = GALE.wind, REACH = () => HALF * (Math.abs(WX) + Math.abs(WZ)) + 24;
// seconds since the wall has come over this place, below 0 while it is still on its way
export const since = (g, t, x, z) => t - g[0] - (x * WX + z * WZ + REACH()) / GALE.pace;
// the storm that is on the map at this moment, or none
export const galeAt = (theme, t, k) => { for (const g of gales(theme, t, k)) if (t >= g[0] && t < g[0] + g[1] + GALE.fall + 2 * REACH() / GALE.pace) return g; return null; };
// how far along the wind its front and its end have come, in metres from the middle of the map
export const reach = (g, t) => [(t - g[0]) * GALE.pace - REACH(), (t - g[0] - g[1]) * GALE.pace - REACH()];
// how much of it there is at one place, 0 to 1
export const dustAt = (g, t, x, z) => { if (!g) return 0; const s = since(g, t, x, z); return g[2] * sm(0, GALE.rise, s) * (1 - sm(g[1], g[1] + GALE.fall, s)); };
// which of a hundred kinds of weather a match has
export const kindOf = (seed) => (seed || 0) % 97;

// What is left of the sight by eye in the middle of it, and of the speed: on wheels, on tracks and on foot. A road is spared the mud
export const SIGHT = { night: .60, rain: .84, snow: .62, sand: .48, least: .38 }, GO = { mud: { wheel: .70, track: .84, foot: .88 }, snow: { wheel: .74, track: .86, foot: .82 }, sand: { wheel: .84, track: .90, foot: .80 } };
export const LAMP = 46; // so far around a watchtower its searchlight lets everybody see as by day
export const FLASH = 2.2; // seconds that whoever fires at night can be seen from as far as by day
const BYEYE = (e) => !RADAR.has(e.type), RADAR = new Set(['radar', 'sam', 'abm', 'airport', 'fighter', 'boat', 'frigate', 'cruiser', 'sweep']), LAMPS = new Set(['tower', 'border']);
// how much of a storm there is at the place that has most of it
const abroad = (g, t) => { if (!g) return 0; const s = t - g[0], end = g[1] + 2 * REACH() / GALE.pace; return g[2] * sm(0, GALE.rise, s) * (1 - sm(end, end + GALE.fall, s)); };
// the weather of one moment: every number from 0, none of it, to 1
export function airAt(theme, t, seed, city) {
  const k = kindOf(seed), p = phase(t), snowy = SNOW.has(theme), f = shower(theme, t, k); let wet = 0; if (!snowy && !city) for (let i = 0; i < 4; i++) wet += shower(theme, Math.max(0, t - i * 35), k) / 4; // the ground softens slowly and dries slowly
  return { night: sm(.34, .84, DARK.has(theme) ? 1 - p : p), rain: snowy ? 0 : sm(.45, .90, f), snow: snowy ? sm(.50, .88, f) : 0, mud: sm(.36, .72, wet), sand: abroad(galeAt(theme, t, k), t) };
}
export const weather = {
  // once a second. Only in a match that was set up with it (cfg.sky)
  tickAir() {
    if (!this.cfg.sky) return; const theme = this.map.def.theme, now = airAt(theme, this.time, this.cfg.seed, this.map.city), soon = airAt(theme, this.time + 20, this.cfg.seed, this.map.city), was = this.air; let far = 1; for (const k of ['rain', 'snow']) far *= mix(1, SIGHT[k], now[k]);
    this.air = { ...now, gale: galeAt(theme, this.time, kindOf(this.cfg.seed)), far, dark: mix(1, SIGHT.night, now.night), said: was?.said || {} }; const S = this.air.said; if (was) for (const k of ['night', 'rain', 'snow', 'mud', 'sand']) { if (!S[k] && soon[k] > .5) { S[k] = 1; this.ev('weather', { k, on: true }); } else if (S[k] && now[k] < .25) { S[k] = 0; this.ev('weather', { k, on: false }); } } else for (const k of ['night', 'rain', 'snow', 'mud', 'sand']) S[k] = now[k] > .5 ? 1 : 0;
  },
  // how much of a sandstorm there is at this place
  sandAt(x, z) { const A = this.air; return !A ? 0 : A.gale ? dustAt(A.gale, this.time, x, z) : A.sand; },
  // how far a unit or a building sees just now
  sightOf(e) { const A = this.air, s = e.d.sight; if (!A || s <= 20 || !BYEYE(e)) return s; return s * Math.max(SIGHT.least, A.far * mix(1, SIGHT.sand, this.sandAt(e.x, e.z)) * (e.d.goggles || e.lit || LAMPS.has(e.type) && e.kind === 'b' && e.build >= 1 ? 1 : A.dark)); },
  // who stands in the light of a searchlight of its own side
  tickLamps() {
    if (!this.air) return; const dark = this.air.night > .05; for (const u of this.units) u.lit = 0; for (const b of this.blds) b.lit = 0; if (!dark) return;
    for (const t of this.blds) { if (!LAMPS.has(t.type) || t.build < 1 || t.p < 0) continue; this.near(t.x, t.z, LAMP, (u) => { if (!this.enemy(u.p, t.p)) u.lit = 1; }); for (const b of this.blds) if (b.p >= 0 && !this.enemy(b.p, t.p) && sq(b.x - t.x) + sq(b.z - t.z) < LAMP * LAMP) b.lit = 1; }
  },
  // muzzle flashes give away who fires in the dark. f(e, u): somebody of e's side sees u by it
  flashes(f) {
    const A = this.air; if (!A || A.night < .3) return; const seen = (u) => { if (u.p < 0 || !(u.shotT > this.time - FLASH) || u.inside || u.d.goggles) return; const done = new Set(), look = (e) => { if (e.p < 0 || done.has(this.players[e.p].team) || !this.enemy(e.p, u.p) || e.inside || e.kind === 'b' && e.build < 1 || e.d.sight <= 20) return; const r = e.d.sight * A.far * mix(1, SIGHT.sand, this.sandAt(e.x, e.z)); if (sq(e.x - u.x) + sq(e.z - u.z) < r * r) { done.add(this.players[e.p].team); f(e, u); } }; this.near(u.x, u.z, 104, look); for (const b of this.blds) look(b); };
    for (const u of this.units) seen(u); for (const b of this.blds) if (b.d.wp?.length) seen(b);
  },
  // what is left of the speed on this piece of ground, cell k
  going(d, k) { const A = this.air; if (!A || d.loc === 'sea' || d.loc === 'air') return 1; const l = d.loc, road = this.map.roadCell[k]; return (road ? 1 : mix(1, GO.mud[l], A.mud)) * mix(1, GO.snow[l], A.snow * (road ? .5 : 1)) * mix(1, GO.sand[l], this.sandAt((k % N + .5) * CELL - HALF, ((k / N | 0) + .5) * CELL - HALF)); },
};
