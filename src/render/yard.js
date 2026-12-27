// A base wears its ground down. Around every building, and on the ways between neighbours, grass is trodden to mud, slowly, the way real
// bases look after a few days of trucks and boots. Only marks in the layer of wheel tracks (see fx.js), nothing the rules know about.
export const FULL = 50, REACH = 64; // seconds until a way is worn right in; metres to a neighbour that still gets one
const rnd = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const works = (b) => b.p >= 0 && b.build >= 1 && !b.dead && !b.d.neutral && !b.d.minor && !b.d.sea;
// marks for one building: [x, z, turn, half width, half length, strength]. dry: tells whether a spot is land
export function marks(b, all, dry = () => true) {
  const out = [], w = b.d.w * 2, h = b.d.h * 2, put = (x, z, r, a, l, s) => { if (dry(x, z)) out.push([x, z, r, a, l, s]); };
  // the yard: patches along all four walls, more here, less there
  const n = Math.max(8, Math.round((w + h) * 1.1)); for (let i = 0; i < n; i++) { const q = i / n * 4, s = q | 0, f = (q - s) * 2 - 1, o = 1.1 + rnd(b.id, i) * 1.5, [x, z] = s === 0 ? [f * w, -h - o] : s === 1 ? [w + o, f * h] : s === 2 ? [-f * w, h + o] : [-w - o, -f * h]; put(b.x + x, b.z + z, rnd(i, b.id) * 6.28, 2.6 + rnd(b.id, i + 50) * 1.8, 3 + rnd(b.id, i + 90) * 1.6, .55 + rnd(b.id, i + 20) * .4); }
  // ways to the two nearest neighbours. Each is laid by the one that came later, so none is laid twice
  const near = all.filter((o) => o !== b && o.p === b.p && works(o)).map((o) => [Math.hypot(o.x - b.x, o.z - b.z), o]).filter(([d]) => d < REACH).sort((p, q) => p[0] - q[0] || p[1].id - q[1].id).slice(0, 2);
  for (const [d, o] of near) { const dx = (o.x - b.x) / d, dz = (o.z - b.z) / d, bend = (rnd(b.id, o.id) - .5) * Math.min(9, d * .22), m = Math.ceil(d / 2.1); for (let i = 1; i < m; i++) { const t = i / m, c = Math.sin(t * Math.PI) * bend + Math.sin(t * 9 + b.id) * .35, x = b.x + (o.x - b.x) * t - dz * c, z = b.z + (o.z - b.z) * t + dx * c, a = Math.atan2(dx, dz) + Math.cos(t * Math.PI) * bend * Math.PI / d * -1; put(x, z, a, 1.9 + rnd(i, b.id + 7) * 1.1, 2.6, .62 + rnd(i, b.id + 3) * .38); } }
  return out;
}
export class Yards {
  constructor(world, known, stamp, dry) { this.w = world; this.known = known; this.stamp = stamp; this.dry = dry; this.on = new Map(); this.t = 0; this.young = new Set(); }
  update(dt) {
    this.t -= dt; if (this.t > 0) return; const step = 2 - this.t; this.t = 2;
    for (const b of this.w.blds) { if (!this.known(b)) continue; if (b.build < 1) this.young.add(b.id); if (!works(b)) continue; let y = this.on.get(b.id); if (!y) this.on.set(b.id, y = { age: this.young.has(b.id) ? 0 : FULL /* it stood before we came: so did its yard */, m: marks(b, this.w.blds.filter((o) => this.known(o)), this.dry), done: false }); if (y.done) continue; y.age += step; const k = Math.min(1, y.age / FULL); for (const [x, z, r, a, l, s] of y.m) this.stamp(x, z, r, a, l, .2, s * (.35 + .65 * k)); if (k >= 1) y.done = true; }
  }
}
