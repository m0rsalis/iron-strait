// The light of a match that goes on for a while: day turns to evening, night and morning again, slowly enough that nobody sees it move.
// The kept landscape (plate.js) is always drawn in the light of its map. It remembers for every pixel how much of that light is sunlight,
// so the change costs one multiplication there: sunK for the part that comes from the sun, ambK for the part that comes from the sky.
// The moon stands where the sun stood. In between lies the blue hour, when neither throws a shadow.
import * as THREE from 'three';
import { G } from './globals.js';
import { GRADE } from './post.js';

const mix = (a, b, k) => a + (b - a) * k, geo = (a, b, k) => a > 0 && b > 0 ? a * Math.pow(b / a, k) : mix(a, b, k), sm = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// seconds: the light of the map, the change, the other light, the change back. A match begins one minute into the first.
export const TIMES = [330, 180, 210, 180], LEAD = 60, DARK = .52;
const EVENING = new THREE.Color(0xff9a5e);
// 0 in the light that the map is made for, 1 in the other
export const phase = (t) => { t = (t + LEAD) % (TIMES[0] + TIMES[1] + TIMES[2] + TIMES[3]); const [a, b, c, d] = TIMES; return t < a ? 0 : t < a + b ? (t - a) / b : t < a + b + c ? 1 : 1 - (t - a - b - c) / d; };

// How hard it rains (or snows), least and most, for each kind of map. Dry ground stays dry in the kept picture, so there it only drizzles.
export const FALL = { summer: [.06, .95], rain: [.55, 1], dusk: [0, .9], clear: [0, .22], harvest: [0, .24], desert: [0, .01], dust: [0, .04], steppe: [0, .20], night: [0, .5], winter: [.30, 1], firstsnow: [.10, .8], slush: [.34, 1], evening: [.12, .9], alps: [0, .06] };
// showers come and go every few minutes; the same for everybody in a match. k: which match
export const shower = (theme, t, k = 0, base = 0) => { const [a, b] = FALL[theme], q = Math.sin(t * .0149 + k * 2.4) + .62 * Math.sin(t * .0331 + k * 5.1), v = a + (b - a) * sm(-.35, 1.15, q); return mix(base, v, sm(20, 110, t)); };

// Sand in the air of the desert: now and then a storm, most of the time only a little that creeps over the ground. The same for everybody in a match
export const CALM = .16, storm = (theme, t, k = 0) => theme === 'dust' ? CALM : theme === 'steppe' ? CALM * .6 : /* dust that hangs in the air all day; more than CALM would count as a storm and take light */ theme !== 'desert' ? 0 : mix(CALM, 1, sm(.62, 1.36, Math.sin(t * .0149 + k * 2.4) + .62 * Math.sin(t * .0331 + k * 5.1)) * sm(60, 150, t));

export class Sky {
  // L: the light of the map, O: the other one, that of the night on a map made for the day and the other way round
  constructor(L, O, theme, k = 0) {
    this.theme = theme; this.k = k % 97; this.rain0 = this.rain = L.snow ? .6 : L.rain; this.x = 0;
    const dark = L.night >= 1 && L.lamp > 1; this.L = L; this.dark = dark; this.D = dark ? O : L; this.N = dark ? L : O; this.col = new THREE.Color(); this.base = {}; this.now = {}; this.sunK = new THREE.Vector3(1, 1, 1); this.ambK = new THREE.Vector3(1, 1, 1); this.moves = false; this.c = new THREE.Color();
    this.spec = { dusk: .46, clear: .34, alps: .34, steppe: .30, night: .05 }[theme] ?? .12; this.fill(this.base, dark ? 1 : 0); this.fill(this.now, dark ? 1 : 0); this.glow = L.glow; this.lit = dark; this.e = null; /* nothing is written yet: the first update must do it, also when the light is just that of the map */
  }
  // all numbers of the light for one hour. e: 0 broad day, 1 deep night
  // x: how much thicker the clouds are than they were when the landscape was drawn, below 0 they tear open
  fill(o, e, x = 0) {
    const { D, N } = this, a = sm(.1, .95, e), s = 1 - sm(.06, .60, e), m = sm(.70, 1, e), k = sm(.34, .64, e); o.e = e; o.int = D.int * s + N.int * m; o.col ||= new THREE.Color(); if (s > 0) o.col.set(D.col).lerp(EVENING, sm(.04, .46, e) * .78); else o.col.set(N.col);
    const blue = sm(.26, .56, e) * (1 - sm(.66, .98, e)); /* the sky still glows after the sun has gone */ o.env = geo(D.env, N.env, a) * (1 + .62 * blue); for (const q of ['exp', 'sat', 'con', 'toe', 'key']) o[q] = mix(D[q], N[q], a); for (const q of ['lift', 'shad', 'high']) o[q] = D[q].map((v, i) => mix(v, N[q][i], a) * (q === 'lift' ? 1 + [-.10, -.01, .13][i] * blue : 1));
    o.amb = D.amb.map((v, i) => geo(v, N.amb[i], a) * (1 + .55 * blue)); o.dirt = D.dirt.map((v, i) => geo(v, N.dirt[i], a)); const w = [1, .74, .52], ev = sm(.04, .46, e); o.sunC = D.sunC.map((v, i) => v * s * mix(1, w[i], ev) + N.sunC[i] * m);
    o.night = mix(D.night, N.night, k); o.lamp = geo(D.lamp || 1, N.lamp || 1, k); o.glow = geo(D.glow, N.glow, k); o.halo = geo(D.halo, N.halo, k); o.shaft = D.shaft * s * (1 + 2.2 * ev) + N.shaft * m; o.haze = this.c.set(D.haze).lerp(new THREE.Color(N.haze), a).getHex();
    const y = G.uSunDir.value.y, b = D.snow ? [.62, .64, .68] : [.20, .165, .115]; o.bnc = [o.col.r, o.col.g, o.col.b].map((v, i) => v * b[i] * o.int * y * (D.bnc ?? 1.7)); const u = Math.max(0, x), f = x > 0 ? 1 - .62 * u : 1 - .22 * x; o.int *= f; o.bnc = o.bnc.map((v) => v * f); o.sunC = o.sunC.map((v) => v * f); o.shaft *= f; o.env *= 1 - .10 * u; o.sat *= 1 - .14 * u; o.cloud = Math.min(.62, this.L.cloud + .16 * u); return o;
  }
  // t: seconds since the match began. True when the windows have to be drawn anew, because people have put on the light or gone to sleep.
  update(t) {
    const k = this.force ?? phase(t), e = this.dark ? 1 - k : k, r = this.wet ?? shower(this.theme, t, this.k, this.rain0), sand = this.sand = this.dust ?? storm(this.theme, t, this.k), x = r - this.rain0 + Math.max(0, sand - CALM) * .55; /* a storm takes the sun as clouds do */ this.rain = r; if (e !== this.e || Math.abs(x - this.x) > 1e-4) { this.e = e; this.x = x; const n = this.fill(this.now, e, x), b = this.base; this.moves = k > 0 || x !== 0; for (const [i, q] of ['r', 'g', 'b'].entries()) this.sunK.setComponent(i, n.int * n.col[q] / Math.max(1e-3, b.int * b.col[q])); const a = n.env / b.env; this.ambK.set(a, a, a); GRADE.exp_.value = n.exp; for (const q of ['sat', 'con', 'toe']) GRADE[q].value = n[q]; for (const q of ['lift', 'shad', 'high']) GRADE[q].value.set(...n[q]); }
    // a little apart, so that the light does not go on and off again at the turning point
    const lit = this.lit ? e > DARK - .06 : e > DARK; if (lit === this.lit) return false; this.lit = lit; const f = this.fill({}, lit === this.dark ? (this.dark ? 1 : 0) : lit ? 1 : 0); this.glow = f.glow / (f.env / this.base.env); return true;
  }
  // what the shaders read: kept, the light in which the landscape is drawn, or that of this moment
  set(kept) { const o = kept ? this.base : this.now; G.uBnc.value.setRGB(...o.bnc); G.uRim.value.setRGB(...o.amb).multiplyScalar(this.L.rim ?? 9); G.uKey.value = o.key; G.uGlow.value = kept ? this.glow : o.glow; G.uSunCol.value.setRGB(...o.sunC); G.uAmbK.value = kept ? 1 : this.ambK.x; G.uSeaS.value = mix(this.dark ? .12 : this.spec, .05, sm(.1, .8, o.e)); G.uMoon.value = mix(1, 4.5, sm(.7, 1, o.e)); G.uHaze.value.setHex(o.haze); G.uFogK.value = Math.min(1.2, this.base.exp / this.now.exp) * mix(1, .52, sm(.5, 1, o.e)) /* by night never paler than the dark ground beside it */; if (!kept) G.uCloud.value = o.cloud; }
}
