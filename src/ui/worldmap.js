// Where in the world the battlefields lie, and where the front runs today: a piece of the globe that turns to the chosen place. Every place is a button.
import { MAPS } from '../sim/map.js';
import { BRIEF } from './brief.js';
import { LAND, LAKES, SIDES, BORDERS, TOWNS, FRONT, TAKEN } from './coast.js';
import { el } from './hud.js';
const D = Math.PI / 180, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// a coast drawn with a ruler looks like one: every long piece gets bends of its own, always the same ones
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
const rough = (P, shut = true) => { const out = [], cut = (a, b, n) => { const l = Math.hypot((b[0] - a[0]) * .6, b[1] - a[1]); if (l < .22 || n > 6) { out.push(a); return; } const k = Math.min(l, 2) * .22, m = [(a[0] + b[0]) / 2 + rnd() * k * 1.7, (a[1] + b[1]) / 2 + rnd() * k]; cut(a, m, n + 1); cut(m, b, n + 1); }; P.forEach((p, i) => { if (i + 1 < P.length) cut(p, P[i + 1], 0); else if (shut) cut(p, P[0], 0); else out.push(p); }); return out; };
// points on the unit ball, so that turning it costs a few multiplications each
const ball = (P) => { const a = new Float32Array(P.length * 3); P.forEach(([x, y], i) => { const c = Math.cos(y * D); a[i * 3] = c * Math.cos(x * D); a[i * 3 + 1] = c * Math.sin(x * D); a[i * 3 + 2] = Math.sin(y * D); }); return a; };
// long straight lines follow the ball
const fine = (P, s = 2) => P.flatMap((a, i) => { const b = P[i + 1]; if (!b) return [a]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / s); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
let shapes; const ready = () => shapes ||= { land: LAND.map((P) => ball(rough(P))), lakes: LAKES.map((P) => ball(rough(P))), sides: SIDES.map((l) => l.map((P) => ball(fine([...P, P[0]])))), taken: TAKEN.map(({ by, at }) => ({ by, at: ball(fine([...at, at[0]], .7)) })), borders: BORDERS.map((P) => ball(P)), front: FRONT.map((P) => ball(P)), net: [...Array.from({ length: 24 }, (_, i) => fine([[i * 15 - 180, 0], [i * 15 - 180, 85]], 5)), ...Array.from({ length: 8 }, (_, i) => fine([[-180, i * 10 + 10], [180, i * 10 + 10]], 5))].map(ball), towns: TOWNS.map((t) => ({ n: t.n, at: ball([t.at]) })) };
const ALL = { x: -13, y: 51, r: .72 }, NEAR = 2.6; // the whole front, and how much closer one place is
// places that several maps share are one point. A click on it goes from one to the next
export const PLACES = MAPS.reduce((l, m, i) => { const [x, y] = BRIEF[m.id].at, p = l.find((q) => q.x === x && q.y === y); if (p) p.maps.push(i); else l.push({ x, y, maps: [i] }); return l; }, []);
export class WorldMap {
  constructor(pick) {
    this.el = el('div', 'world', '<canvas></canvas><div class="pins"></div>'); this.cv = this.el.firstChild; this.v = { ...ALL }; this.map = -1; this.wide = false;
    this.pins = PLACES.map((p) => { const b = el('button', 'pin'); b.type = 'button'; b.p = ball([[p.x, p.y]]); b.title = p.maps.map((i) => MAPS[i].name).join(', '); b.setAttribute('aria-label', b.title); b.onclick = () => { const k = p.maps.indexOf(this.map); pick(p.maps[(k + 1) % p.maps.length]); }; return b; }); this.el.querySelector('.pins').append(...this.pins);
    this.all = el('button', 'all', 'Whole front'); this.all.type = 'button'; this.all.onclick = () => { this.wide = !this.wide; this.go(); }; this.el.append(this.all); this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(this.el);
  }
  // may: whether this player chooses the map
  show(map, may = true) { this.pins.forEach((b, i) => { b.disabled = !may; b.classList.toggle('on', PLACES[i].maps.includes(map)); }); if (map === this.map) return; const first = this.map < 0; this.map = map; this.wide = false; if (first) this.v = { ...ALL }; this.go(first ? 500 : 0); }
  // only the place itself, for a picture that nobody turns
  put(map) { this.map = map; this.wide = false; const [x, y] = BRIEF[MAPS[map].id].at; this.v = { x, y, r: ALL.r * NEAR * .62 }; this.all.remove(); this.pins.forEach((b, i) => { b.disabled = true; b.classList.toggle('on', PLACES[i].maps.includes(map)); }); }
  // turns to where it should look. Far away it first draws back, so that one sees where one is going
  go(wait = 0) {
    const m = BRIEF[MAPS[this.map].id], to = this.wide ? ALL : { x: m.at[0], y: m.at[1], r: ALL.r * NEAR }, from = { ...this.v }, far = Math.hypot((to.x - from.x) * Math.cos(to.y * D), to.y - from.y), T = 700 + Math.min(far, 60) * 14, up = this.wide ? 0 : Math.min(1.3, far / 26), t0 = performance.now() + wait; this.all.textContent = this.wide ? 'This place' : 'Whole front'; cancelAnimationFrame(this.raf);
    const f = () => { if (!this.el.isConnected && performance.now() - t0 > 300) return this.ro.disconnect(); const k = still() ? 1 : Math.min(1, Math.max(0, (performance.now() - t0) / T)), e = k * k * (3 - 2 * k), v = this.v; v.x = from.x + (to.x - from.x) * e; v.y = from.y + (to.y - from.y) * e; v.r = Math.exp(Math.log(from.r) + (Math.log(to.r) - Math.log(from.r)) * e - up * 4 * e * (1 - e) * .8); this.draw(); if (k < 1) this.raf = requestAnimationFrame(f); }; f();
  }
  draw() {
    const W = this.el.clientWidth, H = this.el.clientHeight, q = Math.min(2, devicePixelRatio || 1), cv = this.cv; if (!W || !H) return; if (cv.width !== Math.round(W * q) || cv.height !== Math.round(H * q)) { cv.width = Math.round(W * q); cv.height = Math.round(H * q); }
    const g = cv.getContext('2d'), S = ready(), v = this.v, R = v.r * W, X = W / 2, Y = H / 2, cx = Math.cos(v.x * D), sx = Math.sin(v.x * D), cy = Math.cos(v.y * D), sy = Math.sin(v.y * D), near = Math.min(1, Math.max(0, (v.r / ALL.r - 1.5) / 1.5)); g.setTransform(q, 0, 0, q, 0, 0);
    // [right, up, towards us]. What lies behind the ball is pushed to its edge
    const at = (a, i) => { const x = a[i], y = a[i + 1], z = a[i + 2], r = y * cx - x * sx, d = x * cx + y * sx, u = z * cy - d * sy, n = z * sy + d * cy; if (n >= 0) return [X + r * R, Y - u * R, 1]; const l = Math.hypot(r, u) || 1; return [X + r / l * R, Y - u / l * R, 0]; };
    const line = (a, shut) => { let on = 0; for (let i = 0; i < a.length; i += 3) { const [x, y, f] = at(a, i); if (i && (shut || (f && on))) g.lineTo(x, y); else g.moveTo(x, y); on = f; } if (shut) g.closePath(); }, all = (l, shut) => { g.beginPath(); for (const a of l) line(a, shut); };
    g.fillStyle = '#07090a'; g.fillRect(0, 0, W, H); const sea = g.createRadialGradient(X, Y - H * .3, 0, X, Y, R); sea.addColorStop(0, '#1b282d'); sea.addColorStop(1, '#0b1114'); g.fillStyle = sea; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
    g.lineWidth = 1; g.strokeStyle = '#8fa7a01c'; all(S.net); g.stroke();
    all(S.land, 1); for (const [k, c] of [[15, '#5f7f8412'], [9, '#5f7f8416'], [4, '#7d9c9c22']]) { g.lineWidth = k * (.5 + near * .8); g.strokeStyle = c; g.stroke(); } // shallow water, as on a chart
    g.save(); g.fillStyle = '#34362c'; g.fill(); g.clip(); ['#34475a', '#5b3329'].forEach((c, i) => { g.fillStyle = c; for (const a of S.sides[i]) { g.beginPath(); line(a, 1); g.fill(); } });
    for (const { by, at: a } of S.taken) { g.fillStyle = by ? '#7d3a2b' : '#456786'; g.beginPath(); line(a, 1); g.fill(); g.save(); g.clip(); g.strokeStyle = by ? '#e0573f55' : '#8fc3ea55'; g.beginPath(); for (let x = -H; x < W; x += 6) { g.moveTo(x, H); g.lineTo(x + H, 0); } g.stroke(); g.restore(); }
    g.strokeStyle = '#0b0d0a66'; g.lineWidth = .8 + near * .5; all(S.borders); g.stroke(); g.restore();
    g.fillStyle = '#152024'; all(S.lakes, 1); g.fill(); g.strokeStyle = '#a9b3a24a'; g.lineWidth = .7; all(S.land, 1); g.stroke();
    // the front: red towards the east, blue towards the west, a dark gap between them
    g.lineJoin = g.lineCap = 'round'; const w = 1.6 + near * 1.6; for (const [c, k, o] of [['#000a', w * 2.6, 0], ['#e8543c', w, -w * .62], ['#6db4ee', w, w * .62]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); for (const a of S.front) { const p = []; for (let i = 0; i < a.length; i += 3) { const s = at(a, i); if (s[2]) p.push(s); } p.forEach((s, i) => { const b = p[Math.max(0, i - 1)], e = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, x = s[0] - (e[1] - b[1]) / l * o, y = s[1] + (e[0] - b[0]) / l * o; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); } g.stroke(); }
    g.font = `600 ${13 + near}px Saira, "Saira Condensed", sans-serif`; g.textBaseline = 'middle'; if (near > .3) { g.globalAlpha = (near - .3) / .7; const had = []; for (const t of S.towns) { const [x, y, f] = at(t.at, 0), w = g.measureText(t.n).width + 10; if (!f || x < 4 || y < 8 || x + w > W || y > H - 8 || (x + w > W - 88 && y < 32) /* the button */ || (Math.hypot(x - X, y - Y) > 20 && x < X + 16 && x + w > X - 16 && Math.abs(y - Y) < 17) /* nor over the place itself */ || had.some((b) => x < b[0] + b[2] && b[0] < x + w && Math.abs(y - b[1]) < 15)) continue; had.push([x, y, w]); /* no name over another */ g.fillStyle = '#e4e2cf'; g.fillRect(x - 1.5, y - 1.5, 3, 3); g.fillStyle = '#d8d7c4'; g.strokeStyle = '#0c1012b0'; g.lineWidth = 3; const o = [t.n, x + (Math.hypot(x - X, y - Y) < 20 && !this.wide ? 22 : 6), y + .5]; g.strokeText(...o); g.fillText(...o); } g.globalAlpha = 1; }
    for (const b of this.pins) { const [x, y, f] = at(b.p, 0), out = !f || x < 0 || y < 0 || x > W || y > H; b.style.visibility = out ? 'hidden' : ''; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  }
}
