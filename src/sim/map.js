// Deterministic map generation. Height samples every 2 m, gameplay cells every 4 m.
// Everything is point-symmetric so opposing starts are fair.
// Optional in a map: open (gentle swells instead of terraces and cliffs), fields (a patchwork of crops), rich (one more pair of supply sites), city (see city.js).
import { joined } from './segments.js';
import { hyp, sin, cos, atan2 } from './dm.js';
import { CELL } from './data.js';
import { astar } from './path.js';
import { settle, farms, gardens, acres, strips } from './village.js'; import { generateCity } from './city.js'; import { krasnyVal } from './krasny.js';
import { desert } from './desert.js'; import { wildenjoch, brenada } from './alps.js'; import { rothenfurt, klippen } from './pairs.js'; import { kurudere, demirhan } from './turkey.js'; import { dreitannen, akkaya } from './allies.js'; import { kilometre } from './moscow.js'; import { karelia } from './bog.js'; import { kaldahraun } from './lava.js'; import { onBridge } from './lay.js'; import { valdemar, ravnsoy, donauried, solling } from './large.js'; import { refinery, airbase, pit, station } from './industry.js';
// Cells along one side. A map for many players may be larger (size). What reads these always gets the numbers of the map that is played: a world sets them
// before every step (world.js), and making a map for a preview puts them back
export let N = 144, SIZE = N * CELL, HN = N * 2 + 1, HALF = SIZE / 2, HNc = SIZE / 8; // HNc: boxes of 8 m along one side, in which a world looks for units
export const fit = (n = 144) => { if (n === N) return; N = n; SIZE = N * CELL; HN = N * 2 + 1; HALF = SIZE / 2; HNc = SIZE / 8; };

export const MAPS = [
  { id: 'varnholm', arrive: 'sea', name: 'Varnholm', sub: 'Island · cold drizzle', seed: 11, water: .35, hills: 13, ridge: 0, forest: .54, theme: 'summer' },
  { id: 'kaldvik', arrive: 'air', name: 'Kaldvik Pass', sub: 'Highlands · storm at dusk', seed: 27, water: .18, hills: 20, ridge: 1, forest: .53, theme: 'dusk' },
  { id: 'severny', arrive: 'air', name: 'Severny Mys', sub: 'Arctic cape · blowing snow', seed: 58, water: .3, hills: 11, ridge: 0, forest: .56, theme: 'winter' },
  { id: 'grauwald', arrive: 'road', name: 'Grauwald', sub: 'Border forest · downpour', seed: 91, water: .05, hills: 12, ridge: 0, forest: .5, theme: 'rain' },
  { id: 'varnholm-sun', arrive: 'air', name: 'Varnholm in Sun', sub: 'Island · clear day', seed: 11, water: .35, hills: 13, ridge: 0, forest: .54, theme: 'clear' },
  { id: 'hohenfeld', arrive: 'road', name: 'Hohenfeld', sub: 'Harvest plain · golden evening', seed: 137, water: 0, hills: 6, ridge: 0, forest: .64, theme: 'harvest', open: 1, fields: 1, rich: 1 },
  { id: 'hudson', arrive: 'sea', name: 'Hudson Point', sub: 'City · cold drizzle', seed: 212, water: .3, hills: 0, ridge: 0, forest: 1, theme: 'summer', city: 1 },
  { id: 'hudson-dusk', arrive: 'road', name: 'Hudson Point at Dusk', sub: 'City · storm, lights on', seed: 212, water: .3, hills: 0, ridge: 0, forest: 1, theme: 'dusk', city: 1 },
  { id: 'skerries', arrive: 'sea', name: 'The Skerries', sub: 'Islands · clear day', seed: 318, water: .4, hills: 8, ridge: 0, forest: .57, theme: 'clear', sea: 'isles' },
  { id: 'nordsund', arrive: 'sea', name: 'Nordsund', sub: 'Inland sea · cold drizzle', seed: 402, water: .06, hills: 10, ridge: 0, forest: .56, theme: 'summer', sea: 'sound' },
  { id: 'altmark', arrive: 'road', name: 'Altmark', sub: 'River country · clear night', seed: 733, water: .05, hills: 7, ridge: 0, forest: .57, theme: 'night', lay: 'river' },
  { id: 'bir-tamar', arrive: 'air', name: 'Bir Tamar', sub: 'Desert · late sun', seed: 1185, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'desert', lay: 'desert', seats: 6, size: 192 },
  { id: 'wildenjoch', arrive: 'road', name: 'Wildenjoch', sub: 'Alps · first snow', seed: 1421, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'firstsnow', lay: 'wildenjoch' },
  { id: 'val-brenada', arrive: 'air', name: 'Val Brenada', sub: 'Alps · clear cold morning', seed: 1533, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'alps', lay: 'brenada', seats: 6 },
  { id: 'kurudere', arrive: 'road', name: 'Kurudere', sub: 'Eastern Turkey · dust and low sun', seed: 1607, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'dust', lay: 'kurudere' },
  { id: 'demirhan', arrive: 'air', name: 'Demirhan', sub: 'Eastern Turkey · high plain, cold wind', seed: 1709, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'steppe', lay: 'demirhan', seats: 8, size: 192 },
  { id: 'kilometre-41', arrive: 'road', name: 'Kilometre 41', sub: 'Moscow region · wet snow', seed: 1811, water: 0, hills: 0, ridge: 0, forest: 1, theme: 'slush', lay: 'kilometre', seats: 6, size: 192 },
  { id: 'krasny-val', arrive: 'road', name: 'Krasny Val', sub: 'Moscow · evening, lights on', seed: 1907, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'evening', city: 'krasny', seats: 8, size: 192 },
  { id: 'valdemar', arrive: 'sea', name: 'Valdemar Bay', sub: 'Baltic · storm at dusk', seed: 2011, water: .06, hills: 11, ridge: 0, forest: .56, theme: 'dusk', sea: 'valdemar', seats: 8, size: 192 },
  { id: 'ravnsoy', arrive: 'sea', name: 'Ravnsøy', sub: 'North Norway · clear day', seed: 2107, water: .4, hills: 13, ridge: 0, forest: .55, theme: 'clear', sea: 'ravnsoy', seats: 6, size: 192 },
  { id: 'donauried', arrive: 'road', name: 'Donauried', sub: 'Danube meadows · golden evening', seed: 2203, water: .05, hills: 7, ridge: 0, forest: .57, theme: 'harvest', lay: 'donauried', fields: 1, seats: 6, size: 192 },
  { id: 'solling', arrive: 'road', name: 'Solling', sub: 'Weser uplands · downpour', seed: 2309, water: .05, hills: 14, ridge: 0, forest: .53, theme: 'rain', lay: 'solling', seats: 8, size: 192 },
  { id: 'qaret-salma', arrive: 'air', name: 'Qaret Salma', sub: 'Desert · late sun', seed: 2411, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'desert', lay: 'desert', plan: 'salma', seats: 2, size: 112 },
  { id: 'rothenfurt', arrive: 'road', name: 'Rothenfurt', sub: 'Hesse · river mist lifting', seed: 2503, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'summer', lay: 'rothenfurt', seats: 2, size: 112 },
  { id: 'hexenklippen', arrive: 'road', name: 'Hexenklippen', sub: 'Harz · first snow', seed: 2609, water: 0, hills: 0, ridge: 0, forest: 1, theme: 'firstsnow', lay: 'klippen', seats: 2, size: 112 },
  { id: 'ain-zaghra', arrive: 'air', name: 'Ain Zaghra', sub: 'Desert · late sun', seed: 2707, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'desert', lay: 'desert', plan: 'zaghra', seats: 4 },
  { id: 'kranichau', arrive: 'road', name: 'Kranichau', sub: 'Oil refinery · evening', seed: 3001, water: 0, hills: 0, ridge: 0, forest: 1, theme: 'dusk', lay: 'refinery', fields: 1 },
  { id: 'falkenried', arrive: 'air', name: 'Falkenried', sub: 'Air base · steady rain', seed: 3102, water: 0, hills: 0, ridge: 0, forest: 1, theme: 'rain', lay: 'airbase', seats: 6, size: 192 },
  { id: 'schwarzgrube', arrive: 'road', name: 'Schwarzgrube', sub: 'Opencast coal mine · clear autumn day', seed: 3203, water: 0, hills: 0, ridge: 0, forest: 1, theme: 'harvest', lay: 'pit' },
  { id: 'block-nine', arrive: 'road', name: 'Block Nine', sub: 'Power station · wet snow', seed: 3304, water: 0, hills: 0, ridge: 0, forest: 1, theme: 'slush', lay: 'station', seats: 2, size: 112 },
  { id: 'dreitannen', arrive: 'road', name: 'Dreitannen', sub: 'Spessart · clear autumn day', seed: 3405, water: 0, hills: 0, ridge: 0, forest: 1, theme: 'clear', lay: 'dreitannen' },
  { id: 'akkaya', arrive: 'air', name: 'Akkaya', sub: 'Eastern Turkey · dust and low sun', seed: 3506, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'dust', lay: 'akkaya' },
  { id: 'chornaya-lamba', arrive: 'road', name: 'Chornaya Lamba', sub: 'Karelian bog · clear autumn day', seed: 3607, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'steppe', lay: 'karelia' },
  { id: 'kaldahraun', arrive: 'air', name: 'Kaldahraun', sub: 'Iceland, lava field · cold drizzle', seed: 3708, water: .05, hills: 0, ridge: 0, forest: 1, theme: 'summer', lay: 'kaldahraun', seats: 6, size: 192 },
];
// landscapes laid out by hand, see lay.js
export const OWN = { wildenjoch, brenada, kurudere, demirhan, kilometre, rothenfurt, klippen, refinery, airbase, pit, station, dreitannen, akkaya, karelia, kaldahraun };
// how many sides a map has room for
export const seatsOf = (m) => m.seats || 4;
// in what order they are offered: the fewest players first
export const ORDER = MAPS.map((m, i) => i).sort((a, b) => seatsOf(MAPS[a]) - seatsOf(MAPS[b]) || a - b);
// Other ways to lay out dry land. river: its middle runs along the diagonal and swings to either side of it
const swing = (u) => 26 * sin(u / 70);
const LAYS = { donauried, solling,
  river: { starts: [[-200, 34], [200, -34], [-34, -200], [34, 200]], cross: [-172, 172], bank: (x, z, n) => smooth(27, 12, Math.abs((x - z) * .7071 - swing((x + z) * .7071)) + n * 14),
    nodes: [[-150, 66, 36000], [18, -156, 36000], [-206, -112, 32000], [124, -124, 32000], [62, -44, 24000]], oils: [[-74, 66], [112, -40]], hamlets: [[196, -206]],
    routes: (s, h, n, x) => [[s[0], { x: 0, z: 0 }], [s[1], { x: 0, z: 0 }], [s[2], { x: 0, z: 0 }], [s[3], { x: 0, z: 0 }], [s[0], x[0]], [x[0], s[2]], [s[1], x[1]], [x[1], s[3]], [s[0], h[1]], [h[1], s[3]], [s[1], h[0]], [h[0], s[2]], [n[4], s[0]], [n[5], s[1]], [n[6], h[0]], [n[7], h[1]]] },
};
// Maps with room for a navy. land: islands as [x, z, radius], each of them mirrored; lake: half axes of an inland sea (square: with corners); bays: more water, cut out of the land; warp: how many metres the coast wanders from what is drawn
const SEAS = { valdemar, ravnsoy,
  isles: { starts: [[-158, 142], [158, -142], [-150, -148], [150, 148]], land: [[-158, 142, 100], [-150, -148, 100], [0, 0, 66], [6, 206, 50], [-226, -4, 44]], nodes: [[-116, 116, 36000], [-112, -122, 36000], [-196, 176, 24000], [-188, -184, 24000], [6, 206, 32000], [-226, -4, 28000]], oils: [[-26, 24], [-196, 98]], hamlets: [[-172, 196]], routes: (s, h, n) => [[s[0], n[0]], [s[1], n[1]], [s[2], n[2]], [s[3], n[3]], [s[0], n[4]], [s[1], n[5]], [s[2], n[6]], [s[3], n[7]], [s[0], h[0]], [s[1], h[1]]] },
  sound: { starts: [[-184, 104], [184, -104], [-184, -118], [184, 118]], lake: [122, 172], land: [[0, 0, 60]], nodes: [[-214, 66, 36000], [-216, -150, 36000], [-70, 232, 32000], [-226, -20, 28000], [4, 26, 34000]], oils: [[-28, -20], [-14, 232]], hamlets: [[-150, 222]] },
};

export function mulberry(a) { const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.at = () => a; /* where it stands: mulberry(f.at()) goes on from here */ return f; }
const hash2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, s, o = 4) { let a = .5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * vnoise(x, y, s + i * 17); t += a; a *= .5; const nx = x * 1.6 + y * 1.2; y = y * 1.6 - x * 1.2; x = nx; } return r / t; }
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function generateMap(def) {
  if (!def || typeof def.seed !== 'number') throw new Error('generateMap needs a map definition from MAPS');
  const n = N; fit(def.size); try { return make(def); } finally { fit(n); }
}
function make(def) {
  if (def.city) return (def.city === 'krasny' ? krasnyVal : generateCity)(def, { N, HN, HALF, CELL, mulberry, smooth, heightAt });
  const S = def.seed, rnd = mulberry(S * 7919);
  const sym = (f) => (x, z) => { const w = smooth(-40, 40, x + z * .6); return w * f(x, z) + (1 - w) * f(-x, -z); };
  const hills = sym((x, z) => fbm(x / 95 + 31, z / 95 + 7, S, 4));
  const rough = sym((x, z) => fbm(x / 22, z / 22, S + 99, 3));
  const coast = sym((x, z) => fbm(x / 120 + 9, z / 120, S + 201, 3));
  const ridgeN = sym((x, z) => fbm(x / 60, z / 60, S + 301, 3));
  const forestN = sym((x, z) => fbm(x / 48 + 4, z / 48 + 80, S + 401, 3));

  const des = def.lay === 'desert' ? desert(S, def.plan) : null, sea = SEAS[def.sea], own = OWN[def.lay]?.(S), lay = des || own || sea || LAYS[def.lay], isle = !sea && def.water > .1, a = HALF * (isle ? .63 : .70), b = HALF * (isle ? .54 : .60), xz = ([x, z]) => ({ x, z });
  const starts = lay ? lay.starts.map(xz) : [{ x: -a, z: b }, { x: a, z: -b }, { x: -a * .92, z: -a * .88 }, { x: a * .92, z: a * .88 }];
  const flats = starts.map((s) => ({ ...s, r: own?.base || (sea ? 54 : isle ? 62 : 52), h: 3.2 }));
  const village = des?.village || own?.village || { x: 0, z: 0, r: sea ? 30 : 40, h: 3.6 };
  flats.push(village);
  const ham = lay ? lay.hamlets.map(xz) : [{ x: -HALF * .12, z: -HALF * .66 }];
  const hamlets = [...ham, ...ham.map((h) => ({ x: -h.x, z: -h.z }))];
  hamlets.forEach((h) => flats.push({ ...h, r: sea ? 18 : des ? 20 : 26, h: 3 }));

  // resource nodes: one per start, plus contested ones
  const nodes = [];
  const pair = (x, z, amt) => { nodes.push({ x, z, amt }, { x: -x, z: -z, amt }); };
  if (lay) for (const n of lay.nodes) pair(...n); else {
  pair(starts[0].x + 47, starts[0].z - 22, 36000);
  pair(starts[2].x + 40, starts[2].z + 34, 36000);
  pair(-HALF * .34, HALF * .16, 32000);
  pair(-HALF * .02, HALF * (isle ? .70 : .84), 32000);
  if (def.rich) pair(HALF * .50, HALF * .20, 32000); }
  nodes.forEach((n) => flats.push({ x: n.x, z: n.z, r: 15, h: 3 }));
  const oils = lay ? lay.oils.map(xz) : [{ x: -HALF * .47, z: -HALF * .22 }, { x: HALF * .3, z: -HALF * .36 }];
  oils.push(...oils.map((o) => ({ x: -o.x, z: -o.z })));
  oils.forEach((n) => flats.push({ x: n.x, z: n.z, r: 11, h: 3 }));

  const cross = (lay?.cross || []).map((u) => { const v = (lay.swing || swing)(u); return { x: (u + v) * .7071, z: (u - v) * .7071 }; }); cross.forEach((p) => flats.push({ ...p, r: 9, h: 1.7 })); // causeways

  // 1 on land, 0 where the sea is deep: islands and lakes with a ragged coast
  const isles = sea?.land.flatMap(([x, z, r]) => x || z ? [[x, z, r], [-x, -z, r]] : [[x, z, r]]), shoreOf = (x, z) => { const rim = Math.max(Math.abs(x), Math.abs(z)); if (sea.warp) { /* bend the drawn shapes, a point and its twin in opposite directions */ const f = (a, b, o) => fbm(a / 88 + o, b / 88, S + 57, 3), dx = f(x, z, 0) - f(-x, -z, 0), dz = f(x, z, 40) - f(-x, -z, 40); x += dx * sea.warp; z += dz * sea.warp; } const n = (coast(x * 2.1, z * 2.1) - .5) * .34 + (rough(x * .8, z * .8) - .5) * .10; let w = 0; for (const [a, b, r] of isles) w = Math.max(w, smooth(1.06, .62, hyp(x - a, z - b) / r + n)); if (sea.lake) { const X = x / sea.lake[0], Z = z / sea.lake[1], d = sea.square ? Math.sqrt(hyp(X * X, Z * Z)) : hyp(X, Z); w = Math.max(w, smooth(.80, 1.10, d + n * .62)); } for (const [a, b, r] of sea.bays || []) for (const k of [1, -1]) w = Math.min(w, smooth(.76, 1.12, hyp(x - a * k, z - b * k) / r + n * .8)); return sea.warp && !sea.lake ? w * smooth(HALF - 6, HALF - 30, rim) : w; };
  const raw = (x, z) => { let w = 0; for (const p of flats) w = Math.max(w, smooth(p.r + 26, p.r * .82, hyp(x - p.x, z - p.z))); return Math.max(own.height(x, z, w), -8); };
  const H = new Float32Array(HN * HN);
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
    const x = i * 2 - HALF, z = j * 2 - HALF; if (own) { H[j * HN + i] = raw(x, z); continue; }
    let h = 2.6 + (hills(x, z) - .47) * def.hills * 2.1 + (rough(x, z) - .5) * 2.2;
    // terraces give RA-style plateaus with cliffs between them
    const step = 5, q = Math.floor(h / step), f = h / step - q; if (def.open) h = h < 3.2 ? 2.5 + Math.max(0, h + 3) * .11 : h; else if (h > step) h = (q + smooth(.32, .68, f)) * step * .86 + h * .14;
    if (sea && h < 2.4) h = 2.4 - (2.4 - h) * .10; // the only water is the sea itself
    if (def.ridge) { const d = Math.abs(x * .62 + z * .78 + (ridgeN(x, z) - .5) * 70); h += smooth(46, 12, d) * 17 * smooth(.34, .52, ridgeN(x * 1.3, z * 1.3)); }
    if (des) h = des.height(x, z);
    const e = Math.max(Math.abs(x), Math.abs(z)) / HALF, rr = hyp(x, z) / HALF;
    const edge = sea ? 1 - shoreOf(x, z) : def.water > .1 ? smooth(.85, 1.04, e * .74 + rr * .26 + (coast(x, z) - .5) * .26) : 0;
    h = h * (1 - edge) - 9 * edge;
    if (def.water > .1 && !sea) h -= smooth(.64 - def.water * .1, .76, coast(x + 200, z + 90)) * 12;
    if (lay?.bank) { const w = lay.bank(x, z, coast(x * 2, z * 2) - .5); h = Math.max(h, 1.6) * (1 - w) - 5 * w; }
    let fw = 0; for (const p of flats) { const d = hyp(x - p.x, z - p.z), w = smooth(p.r + 26, p.r * .82, d); if (w > 0) { h = h * (1 - w) + p.h * w; fw = Math.max(fw, w); } }
    if (des) { const w = des.lake(x, z); h = h * (1 - w) - 3.4 * w; }
    if (isle) { const w = smooth(240, 256, Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .60) + (coast(x * 2.3, z * 2.3) - .5) * 34 + (rough(x, z) - .5) * 9); h = h * (1 - w) - 9 * w; }
    H[j * HN + i] = Math.max(h, -8);
  }

  // roads: least-cost routes between places of interest, then graded into the terrain
  const road = new Float32Array(HN * HN), roadCells = new Uint8Array(N * N);
  const cellH = (cx, cz) => H[(cz * 2 + 1) * HN + cx * 2 + 1];
  const c = (v) => Math.min(N - 2, Math.max(1, Math.floor((v + HALF) / CELL)));
  const span = (x, z, m = 0, e = 0) => own?.bridges?.some((b) => { const [a, s] = onBridge(b, x, z); return Math.abs(a) <= b.len / 2 + e && Math.abs(s) <= b.w / 2 + m; });
  // The deck is flat to a little past its end, where the masonry stops. From there the ground leads down (or up) to it over a dozen metres, or
  // vehicles would sink into the last stones and jump off them
  if (own?.bridges) for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) { const x = i * 2 - HALF, z = j * 2 - HALF; for (const b of own.bridges) { const [l, s] = onBridge(b, x, z), e = b.ux * b.uz ? 1.5 : 0; /* aslant across the net of points: reach a little further, or the edge is a saw */ const a = Math.abs(l) - b.len / 2, q = Math.abs(s) - b.w / 2; if (a > 18 || q > 8) continue; if (a <= 3 && q <= e) H[j * HN + i] = b.h; else if (a > e) { const w = smooth(17, 3, a) * smooth(7, 1, q); H[j * HN + i] += (b.h - H[j * HN + i]) * w; } } }
  // beside a bridge: where the ground falls away from its edge nothing drives or walks, and no road leads there
  const edge = (x, z, drop) => drop > .9 && !!own?.bridges?.some((b) => { const [a, s] = onBridge(b, x, z), q = Math.abs(s) - b.w / 2; return Math.abs(a) < b.len / 2 + 3 && q > -1.9 && q < 4.2; });
  const routes = lay?.routes ? lay.routes(starts, hamlets, nodes, cross, village) : sea ? [[starts[0], starts[2]], [starts[1], starts[3]], [starts[0], hamlets[0]], [hamlets[0], starts[3]], [starts[1], hamlets[1]], [hamlets[1], starts[2]], [starts[0], nodes[0]], [starts[1], nodes[1]], [starts[2], nodes[2]], [starts[3], nodes[3]], [nodes[8], village], [nodes[9], village]] : [[starts[0], village], [starts[2], village], [starts[0], hamlets[1]], [starts[2], hamlets[0]], [hamlets[0], starts[1]], [hamlets[1], starts[3]], [starts[1], village], [starts[3], village], [starts[0], starts[2]], [starts[1], starts[3]], [nodes[4], village], [nodes[5], village], [nodes[6], starts[0]], [nodes[7], starts[1]], [nodes[2], starts[2]], [nodes[3], starts[3]], [oils[0], village], [oils[1], village], [oils[2], village], [oils[3], village]];
  const roadLines = [];
  let twin = null; // where the landscape says so, the routes come in pairs, and the second of a pair is the first one turned round: a search of its own would take another way, and one side would have the better road
  for (const [k, [p, q]] of routes.entries()) {
    const path = own?.twins && k & 1 ? twin && twin.map((i) => N * N - 1 - i) : astar(N, c(p.x), c(p.z), c(q.x), c(q.z), (i, from) => {
      const x = i % N, z = i / N | 0; if (x < 2 || z < 2 || x > N - 3 || z > N - 3) return 0;
      const h = cellH(x, z); if (sea && h < 1.2) return 0; if (own?.shut((x + .5) * CELL - HALF, (z + .5) * CELL - HALF) && !span((x + .5) * CELL - HALF, (z + .5) * CELL - HALF)) return 0; const dh = Math.abs(h - cellH(from % N, from / N | 0));
      return (roadCells[i] ? .35 : 1) + dh * 2.6 + (own ? h < .25 ? own.ford?.((x + .5) * CELL - HALF, (z + .5) * CELL - HALF) > .5 ? 3 : 60 : 0 : h < .6 ? 7 : 0) + hash2(x >> 2, z >> 2, S) * .8;
    }, N * N, .35);
    if (!(k & 1)) twin = path?.partial ? null : path; if (!path || (sea || own) && path.partial) continue;
    let pts = path.map((i) => ({ x: (i % N + .5) * CELL - HALF, z: ((i / N | 0) + .5) * CELL - HALF }));
    for (let k = 0; k < 4; k++) pts = pts.map((v, i) => i && i < pts.length - 1 ? { x: (pts[i - 1].x + v.x * 2 + pts[i + 1].x) / 4, z: (pts[i - 1].z + v.z * 2 + pts[i + 1].z) / 4 } : v);
    let hs = pts.map((v) => Math.max(own ? -.2 : 1.1, heightAt(H, v.x, v.z)));
    for (let k = 0; k < 26; k++) hs = hs.map((v, i) => i && i < hs.length - 1 ? (hs[i - 1] + v + hs[i + 1]) / 3 : v);
    roadLines.push(pts);
    path.forEach((i) => { roadCells[i] = 1; });
    const best = new Map();
    pts.forEach((v, k) => {
      const ci = Math.round((v.x + HALF) / 2), cj = Math.round((v.z + HALF) / 2);
      for (let dj = -7; dj <= 7; dj++) for (let di = -7; di <= 7; di++) {
        const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= HN || j >= HN) continue;
        const d = hyp(i * 2 - HALF - v.x, j * 2 - HALF - v.z), id = j * HN + i, o = best.get(id);
        if (!o || d < o[0]) best.set(id, [d, hs[k]]);
      }
    });
    for (const [id, [d, h]] of best) { const w = smooth(14, 5, d); const X = id % HN * 2 - HALF, Z = (id / HN | 0) * 2 - HALF; if (own?.bridges?.some((b) => { const [a, s] = onBridge(b, X, Z); return Math.abs(a) <= b.len / 2 + 2 && Math.abs(s) < b.w / 2 + 16; })) { road[id] = Math.max(road[id], smooth(4.6, 2.4, d)); continue; } /* nothing is heaped up beside a bridge */ H[id] = H[id] * (1 - w) + h * w; road[id] = Math.max(road[id], smooth(4.6, 2.4, d)); }
  }

  // cells
  const block = new Uint8Array(N * N), nobuild = new Uint8Array(N * N), forest = new Float32Array(N * N), roadCell = new Uint8Array(N * N);
  const nearFlat = (x, z, pad) => flats.some((p) => hyp(x - p.x, z - p.z) < p.r * pad);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = z * N + x, k = z * 2 * HN + x * 2; let lo = 1e9, hi = -1e9;
    for (let a2 = 0; a2 < 3; a2++) for (let b2 = 0; b2 < 3; b2++) { const h = H[k + a2 * HN + b2]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const wx = (x + .5) * CELL - HALF, wz = (z + .5) * CELL - HALF, rd = road[(z * 2 + 1) * HN + x * 2 + 1];
    if (rd > .4) roadCell[i] = 1;
    const ford = lo < .25 && lo > -.5 && own?.ford?.(wx, wz) > .5; if (lo < .25 && !ford || (hi - lo > 3.1 && (!roadCell[i] || hi - lo > 5)) || edge(wx, wz, hi - lo) || x < 1 || z < 1 || x > N - 2 || z > N - 2) block[i] = own?.foot?.(wx, wz) && lo >= .25 && x > 1 && z > 1 && x < N - 2 && z < N - 2 ? 5 : 1; // 5: men climb over, vehicles do not
    else if (own) { if (own.wood?.(wx, wz) > .5 && rd < .02 && !nearFlat(wx, wz, .98)) { block[i] = 2; forest[i] = 1; } }
    else if (des) { if (rd < .02 && des.grove(wx, wz) > .5 && ![...starts.map((q) => ({ ...q, r: 48 })), ...nodes.map((q) => ({ ...q, r: 14 })), ...oils.map((q) => ({ ...q, r: 9 })), ...hamlets.map((q) => ({ ...q, r: 12 }))].some((p) => hyp(wx - p.x, wz - p.z) < p.r)) { block[i] = 2; forest[i] = 1; } }
    else if (forestN(wx, wz) > def.forest && rd < .02 && !nearFlat(wx, wz, 1.02)) { block[i] = 2; forest[i] = smooth(def.forest, def.forest + .06, forestN(wx, wz)); }
    if (!block[i] && own?.men?.(wx, wz)) block[i] = own.solid?.(wx, wz) ? 1 : 5;
    if (block[i] || ford || hi - lo > 1.9 || span(wx, wz, 3, 14)) nobuild[i] = 1;
  }
  // a hollow closed in by rock all around is rock too: whoever were dropped into it would never get out
  if (des || own) { const seen = new Uint8Array(N * N), q = [c(starts[0].z) * N + c(starts[0].x)]; seen[q[0]] = 1; while (q.length) { const i = q.pop(); for (const d of [1, -1, N, -N]) if (!seen[i + d] && block[i + d] !== 1) { seen[i + d] = 1; q.push(i + d); } } for (let i = 0; i < N * N; i++) if (!seen[i] && block[i] !== 1) { block[i] = 1; nobuild[i] = 1; forest[i] = 0; } }
  // A supply dump that the woods have closed in gets a lane, two or three cells wide, and so does its twin: soldiers would find a way between the trees, trucks would not
  if (!des && !def.city) for (let k = 0; k < nodes.length; k += 2) {
    const seen = new Uint8Array(N * N), q = [c(starts[0].z) * N + c(starts[0].x)]; seen[q[0]] = 1; while (q.length) { const i = q.pop(); for (const d of [1, -1, N, -N]) if (!seen[i + d] && !block[i + d]) { seen[i + d] = 1; q.push(i + d); } }
    const n = c(nodes[k].z) * N + c(nodes[k].x), from = new Int32Array(N * N).fill(-1), open = [n]; let gate = -1; from[n] = n; for (let h = 0; h < open.length && gate < 0; h++) { const i = open[h]; if (seen[i]) gate = i; else for (const d of [1, -1, N, -N]) if (from[i + d] < 0 && (!block[i + d] || block[i + d] === 2)) { from[i + d] = i; open.push(i + d); } }
    if (gate >= 0) for (let i = gate; i !== n; i = from[i]) for (const d of [0, 1, N, N + 1, -1, -N]) for (const j of [i + d, N * N - 1 - i - d]) if (block[j] === 2) { block[j] = 0; forest[j] = 0; }
  }
  let crop = def.fields ? fields(S, block, roadCell, nearFlat) : null;
  // scenery
  const trees = [], rocks = [], P = (l) => l[Math.floor(rnd() * l.length)];
  const winter = def.theme === 'winter';
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    const i = z * N + x, wx = x * CELL - HALF, wz = z * CELL - HALF;
    if (own?.paved?.(wx + 2, wz + 2) || own?.mown?.(wx, wz)) continue; if (own?.flora) { own.flora({ i, wx, wz, rnd, block, roadCell, trees, rocks, nearFlat, span, CELL }); continue; }
    if (des) { // palms in the groves, thorn and dry grass on the gravel, more of both near the water; nothing grows on a dune
      const dist = des.dist(wx, wz), bare = 1 - des.sand(wx + 2, wz + 2), put = (v, s, c) => trees.push({ x: wx + rnd() * CELL, z: wz + rnd() * CELL, v, s, m: rnd() < .5 ? 1 : 0, t: rnd(), c });
      if (block[i] === 2) { for (let k = 0, n = rnd() < .45 ? 3 : 2; k < n; k++) put(5, .8 + rnd() * .4, i); if (rnd() < .5) put(6, .6 + rnd() * .5, i); }
      else if (!block[i] && !roadCell[i] && !nearFlat(wx, wz, .7)) { if (rnd() < bare * .045 + smooth(80, 45, dist) * .10) put(6, .5 + rnd() * .6, -1); if (rnd() < bare * .004 + smooth(75, 50, dist) * .03) put(dist < 80 ? 5 : 4, .75 + rnd() * .4, -1); }
      const r = des.rock(wx + 2, wz + 2); if (block[i] !== 2 && !roadCell[i] && rnd() < (r > 1 ? .30 : bare * .022)) rocks.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, s: (r > 1 ? .5 : .2) + rnd() * (r > 1 ? 1.2 : .5), r: rnd() * 6.28, v: Math.floor(rnd() * 6) });
      continue;
    }
    if (block[i] === 2) {
      const n = forest[i] > .5 ? 3 : 2; const conif = vnoise(wx / 40, wz / 40, S + 5) > (winter ? .1 : .33);
      for (let k = 0; k < n; k++) { const v = conif ? P([0, 1, 2, 0, 1, 3]) : P([5, 6, 5, 4, 2]); trees.push({ x: wx + rnd() * CELL, z: wz + rnd() * CELL, v, s: (v >= 5 ? 2.0 : v >= 3 ? 1.0 : .72) * (.78 + rnd() * .45), m: rnd() < .5 ? 1 : 0, t: rnd(), c: i }); }
    } else if (!block[i] && !roadCell[i]) {
      if (crop?.hedge[i] && rnd() < .62) { const big = rnd() < .16; trees.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, v: big ? 5 : 6, s: big ? 1.7 + rnd() * .5 : .55 + rnd() * .5, m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 }); }
      if (rnd() < (crop ? crop.kind[i] ? 0 : .006 : .012) && !nearFlat(wx, wz, .9) && !span(wx + 2, wz + 2, 5)) { const v = P(winter ? [3, 4] : [5, 6, 4, 5]); trees.push({ x: wx + 2, z: wz + 2, v, s: (v >= 5 ? 1.7 : .8) * (.8 + rnd() * .5), m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 }); }
      if (rnd() < .012 && !(own?.coal?.(wx, wz) > .2)) rocks.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, s: .25 + rnd() * .5, r: rnd() * 6.28, v: Math.floor(rnd() * 6) });
    } else if (block[i] === 1) {
      const h = H[(z * 2 + 1) * HN + x * 2 + 1]; if (own?.high && own.wood(wx + 2, wz + 2) > .5) { for (let k = 0; k < 2; k++) trees.push({ x: wx + rnd() * CELL, z: wz + rnd() * CELL, v: P([0, 1, 2, 0, 1, 3]), s: .72 * (.7 + rnd() * .5), m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 }); continue; } // the woods above the cliffs are only to be looked at
      if (h > -2 && !(own?.coal?.(wx, wz) > .2) && rnd() < (h < 1 ? .16 : own ? .035 : .3)) rocks.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, s: .5 + rnd() * 1.1, r: rnd() * 6.28, v: Math.floor(rnd() * 6) });
    }
  }
  // neutral buildings (cell coordinates of the top-left corner), mirrored
  const neutral = [], used = new Uint8Array(N * N);
  const SZ = { house: [2, 2], house2: [3, 2], barn: [3, 2], church: [3, 3], oil: [2, 2], mud: [2, 2], mudh: [3, 2], fort: [3, 3], inn: [4, 3], chalet: [3, 2], han: [4, 4], dacha: [2, 2], halt: [4, 2], mag: [4, 3], wtower: [2, 2], t34: [2, 2], hall: [5, 4], column: [4, 3], tankf: [3, 3], flare: [2, 2], pipes: [5, 1], pipev: [1, 5], ctower: [3, 3], bighang: [6, 5], shelter: [4, 4], wind: [4, 3], washer: [4, 4], digger: [7, 4], cooler: [7, 7], turb: [6, 4], swyd: [4, 3], wing: [4, 4], phouse: [6, 6], term: [5, 4] };
  const props = [], row = /^pipe/; // pipe bridges stand end to end
  const tryPut = (t, cx, cz, rot, face) => {
    const [w, h] = SZ[t]; const cells = [];
    for (let z = -1; z <= h; z++) for (let x = -1; x <= w; x++) { const gx = cx + x, gz = cz + z, i = gz * N + gx; if (gx < 2 || gz < 2 || gx > N - 3 || gz > N - 3 || used[i] && !(used[i] === 2 && row.test(t) && (x < 0 || z < 0 || x >= w || z >= h))) return false; const inn = x >= 0 && z >= 0 && x < w && z < h; if (inn && (nobuild[i] || roadCell[i])) return false; if (inn) cells.push(i); }
    cells.forEach((i) => { used[i] = row.test(t) ? 2 : 1; }); neutral.push(face === undefined ? { t, cx, cz, rot } : { t, cx, cz, rot, face }); return true;
  };
  // the open ground round a plot has to stay in one piece: a house in the gap between two woods would shut in whoever stands behind it
  const around = (t, cx, cz) => { const [w, h] = SZ[t], l = []; for (let x = -1; x <= w; x++) l.push([x, -1]); for (let z = 0; z <= h; z++) l.push([w, z]); for (let x = w - 1; x >= -1; x--) l.push([x, h]); for (let z = h - 1; z >= 0; z--) l.push([-1, z]); const open = l.map(([x, z]) => !block[(cz + z) * N + cx + x]); return open.filter((o, i) => o && !open.at(i - 1)).length < 2 && open.some(Boolean); };
  const both = (t, cx, cz, face) => { const [w, h] = SZ[t], mx = N - cx - w, mz = N - cz - h; const n0 = neutral.length; if (tryPut(t, cx, cz, 0, face) && !tryPut(t, mx, mz, 1, face === undefined ? face : (face + 2) % 4)) { neutral.length = n0; } return neutral.length > n0; };
  // as near to a place as there is room, in growing squares
  const close = (t, x, z, far, face) => { const [w, h] = SZ[t], X = c(x) - (w >> 1), Z = c(z) - (h >> 1); for (let r = 0; r <= far; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && both(t, X + i, Z + j, face)) return true; return false; };
  // One large building made of segments that stand wall to wall, all of it or nothing, and its twin turned round. plan: see joined() in segments.js
  const run = (t, x, z, plan, far = 3) => {
    const [w, h] = SZ[t], l = joined(t, plan), W = Math.max(...l.map((q) => q.i)) + 1, H = Math.max(...l.map((q) => q.j)) + 1, X = c(x) - (W * w >> 1), Z = c(z) - (H * h >> 1), all = (dx, dz) => [0, 1].flatMap((rot) => l.map((q) => { const cx = X + dx + q.i * w, cz = Z + dz + q.j * h; return { t, cx: rot ? N - cx - w : cx, cz: rot ? N - cz - h : cz, rot, face: rot ? (q.face + 2) % 4 : q.face, f: q.f }; }));
    const free = (L) => { const own = new Set(); for (const b of L) for (let q = 0; q < h; q++) for (let p = 0; p < w; p++) { const i = (b.cz + q) * N + b.cx + p; if (own.has(i)) return false; own.add(i); } return L.every((b) => { for (let q = -1; q <= h; q++) for (let p = -1; p <= w; p++) { const gx = b.cx + p, gz = b.cz + q, i = gz * N + gx; if (gx < 2 || gz < 2 || gx > N - 3 || gz > N - 3 || used[i] || own.has(i) && (nobuild[i] || roadCell[i])) return false; } return true; }); };
    for (let r = 0; r <= far; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const L = all(i, j); if (!free(L)) continue; for (const b of L) for (let q = 0; q < h; q++) for (let p = 0; p < w; p++) used[(b.cz + q) * N + b.cx + p] = 1; neutral.push(...L); return true; } return false;
  };
  // something heavy that belongs to nobody, w by h metres, and its twin: containers so far
  const prop = (n, x, z, ry, w, h, gate = 0) => { const l = []; for (const q of [1, -1]) for (let b = 2 - h / 2; b < h / 2; b += 4) for (let a = 2 - w / 2; a < w / 2; a += 4) { const i = c(z * q + b) * N + c(x * q + a); if (used[i] || block[i] || roadCell[i] || gate && (roadCell[i + 1] || roadCell[i - 1] || roadCell[i + N] || roadCell[i - N])) return; l.push(i); } for (const i of l) block[i] = nobuild[i] = used[i] = 1; const k = Math.floor(rnd() * 5), up = rnd() < .5; for (const q of [1, -1]) props.push({ n, x: x * q, z: z * q, ry: n[0] === '@' && q < 0 ? ry + 3.14159 : ry, c: k, up }); };
  const wild = def.folk === null; /* open country, for trials: no pumps either */ if (!wild) oils.slice(0, oils.length / 2).forEach((o) => close('oil', o.x, o.z, 4));
  // Nobody starts with a much longer way to the first pump than the others. Whoever would gets one of their own, at about the distance the luckiest have, where they can drive to in a straight line
  { const way = (q) => Math.min(999, ...neutral.filter((b) => b.t === 'oil').map((b) => hyp((b.cx + 1) * CELL - HALF - q.x, (b.cz + 1) * CELL - HALF - q.z))), fair = Math.min(110, Math.max(66, Math.min(...starts.map(way))));
    for (const q of starts) { if (wild || way(q) < fair + 40) continue; const a0 = atan2(-q.x, -q.z);
      seek: for (const wood of [0, 1]) /* first where the way there is open, and if there is no such place, behind a strip of wood */ for (const r of [fair, fair - 10, fair + 12, fair + 24, fair + 38, fair - 22, fair + 54]) for (let i = 0; i < 16; i++) { const a = a0 + (i + 1 >> 1) * (i & 1 ? 1 : -1) * Math.PI / 8, x = q.x + sin(a) * r, z = q.z + cos(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 24 || [...nodes, ...hamlets].some((n) => hyp(n.x - x, n.z - z) < 20)) continue;
        let dry = true; for (let d = 12; d <= r + 6 && dry; d += 3) { const i = c(q.z + cos(a) * d) * N + c(q.x + sin(a) * d); dry = !block[i] || wood && block[i] === 2; } if (dry && close('oil', x, z, 1)) break seek; } } }
  if (des) des.town(both, P, rnd, c, hamlets, close); else if (own) own.town({ both, tryPut, close, run, prop, c, P, rnd, N, starts, nodes }); else tryPut('church', N / 2 + 3, N / 2 - 7, 0);
  // villages along the roads, wherever there are farms (not among works or dachas). folk: how many houses a map wants in its middle and in each hamlet
  const folk = def.folk !== undefined ? def.folk /* null: open country, for trials */ : des || own ? (des || own).folk : sea ? [16, 9] : [30, 12], towns = folk ? [{ ...village, R: Math.max(62, village.r * 1.7), goal: folk[0] }, ...hamlets.map((h) => ({ ...h, R: 54, goal: folk[1] }))].filter((v) => v.goal) : [], lots = folk ? settle({ N, HALF, CELL, roadLines, starts, nodes, oils, guns: (own?.posts || []).flatMap(([, , x, z]) => [{ x, z }, { x: -x, z: -z }]), places: [...towns, ...farms({ HALF, roadLines, starts, nodes, places: [...towns, { ...village, R: village.r }] }, S)] }, { one: (t, x, z, face) => around(t, x, z) && tryPut(t, x, z, face > 1 ? 1 : 0, face) && (neutral.at(-1).plan = 1), open: (x, z) => { const i = c(z) * N + c(x); return !block[i] && !used[i]; }, SIZES: SZ, high: !!own?.alpine, dry: !!(des || own?.arid), inn: !sea && !isle && !own, seed: S * 17 + 3 }) : [];
  for (let k = 0; k < 60 && neutral.length < 17 && !des && !own; k++) both(P(['house', 'house2', 'house', 'house2', 'barn']), Math.floor(N / 2 - 10 + rnd() * 20), Math.floor(N / 2 - 10 + rnd() * 10));
  for (const h of ham) { const hc = [c(h.x), c(h.z)]; const near = () => neutral.filter((b) => Math.abs(b.cx - hc[0]) < 16 && Math.abs(b.cz - hc[1]) < 16).length; for (let k = 0; k < 50 && !des && !own && near() < 6; k++) both(P(['house', 'barn', 'house2']), Math.floor(hc[0] - 6 + rnd() * 11), Math.floor(hc[1] - 6 + rnd() * 11)); }
  for (const n of nodes) { const x = c(n.x), z = c(n.z); for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) nobuild[(z + q) * N + x + p] = 1; }

  if (lots.length) { const snow = /winter|snow|slush/.test(def.theme); if (!crop && !snow) crop = { kind: new Uint8Array(N * N), rows: new Uint8Array(N * N), hedge: new Uint8Array(N * N), tone: new Uint8Array(N * N) }; gardens({ N, HALF, CELL }, lots, { crop, trees, seed: S, bare: snow, tree: own?.arid ? 4 /* no palms in the highlands */ : 5, free: (i) => !block[i] && !roadCell[i] && !nobuild[i] && !used[i] });
    if (!snow && !des && !own?.arid && !def.fields) { const flat = (i) => { const x = i % N, z = i / N | 0, X = (x + .5) * CELL - HALF, Z = (z + .5) * CELL - HALF, q = (z * 2 + 1) * HN + x * 2 + 1; return !block[i] && !roadCell[i] && ![0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1].some((d) => used[i + d]) /* a yard around every house */ && !starts.some((p) => hyp(p.x - X, p.z - Z) < 56) && !nodes.some((p) => hyp(p.x - X, p.z - Z) < 15) && !own?.paved?.(X, Z) && !own?.mown?.(X, Z) && !(own?.coal?.(X, Z) > 0) && H[q] > .9 && Math.abs(H[q + 1] - H[q - 1]) + Math.abs(H[q + HN] - H[q - HN]) < 1.4; };
      crop.strips = strips({ N, HALF, CELL }, towns, { crop, flat, seed: S, mix: MIX[def.theme] || MIX.summer, bushes: (x, z, tall) => trees.push({ x, z, v: tall ? 5 : 6, s: tall ? 1.5 + (x * 7.3 % 1 + 1) % 1 * .6 : .55 + (z * 5.1 % 1 + 1) % 1 * .5, m: (x * 3.7 % 1 + 1) % 1 < .5 ? 1 : 0, t: (z * 9.7 % 1 + 1) % 1, c: -1 }) });
      let n = 0; for (const t of trees) if (t.c >= 0 || !crop.kind[c(t.z) * N + c(t.x)] || t.v >= 5 && !crop.tone[c(t.z) * N + c(t.x)]) trees[n++] = t; trees.length = n; n = 0; for (const t of rocks) if (!crop.tone[c(t.z) * N + c(t.x)]) rocks[n++] = t; rocks.length = n; } }
  if (lots.length && own?.arid) acres({ N, HALF, CELL }, towns, { crop, seed: S, green: own.green, flat: (i) => !nearFlat((i % N + .5) * CELL - HALF, ((i / N | 0) + .5) * CELL - HALF, 1.2) && !block[i] && !roadCell[i] && !nobuild[i] && !used[i] });
  if (lots.length && (des || own?.arid)) for (const l of [trees, rocks]) { let n = 0; for (const t of l) if (t.c >= 0 || !crop.kind[c(t.z) * N + c(t.x)]) l[n++] = t; l.length = n; } // nobody ploughs around a thorn bush
  let paved = null; if (own?.paved) { paved = new Float32Array(HN * HN); for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) paved[j * HN + i] = own.paved(i * 2 - HALF, j * 2 - HALF); }
  return { def, crop, des, own, paved, props, arid: des || (own?.arid ? own : null), /* land that knows no meadow: gravel, dust, thorn */ bridges: own?.bridges || [], N, SIZE, HN, HALF, H, road, roadLines, roadCell, block, nobuild, forest, trees: Object.freeze(trees) /* the picture once added its own to it, and no match on such a map could be saved */, rocks: Object.freeze(rocks), neutral, nodes, starts, village, hamlets, flats };
}

// what grows in the fields of a landscape: shares of stubble, ploughed earth and green crop
const MIX = { summer: [.40, .22, .38], clear: [.42, .22, .36], rain: [.26, .42, .32], night: [.26, .42, .32], dusk: [.40, .42, .18], harvest: [.52, .30, .18], alps: [.18, .12, .70], evening: [.36, .40, .24] };
// Splits the land into plots. kind: 1 stubble, 2 ploughed, 3 green crop; rows: which way the furrows run; hedge: bushes along some borders.
function fields(S, block, roadCell, nearFlat) {
  const r = mulberry(S * 131 + 5), kind = new Uint8Array(N * N), rows = new Uint8Array(N * N), hedge = new Uint8Array(N * N), tone = new Uint8Array(N * N); let last = 0;
  const plot = (x0, z0, x1, z1) => {
    const w = x1 - x0, h = z1 - z0; if (w > 25 || h > 21) { const v = w / 25 > h / 21, L = v ? w : h, c = Math.round(L * (.36 + r() * .28)); if (v) { plot(x0, z0, x0 + c, z1); plot(x0 + c, z0, x1, z1); } else { plot(x0, z0, x1, z0 + c); plot(x0, z0 + c, x1, z1); } return; }
    let k = [1, 1, 1, 2, 2, 3, 0][r() * 7 | 0]; if (k === last) k = [1, 1, 2, 3][r() * 4 | 0]; last = k; const dir = r() < .5 ? 1 : 0, shade = ((x0 * 37 + z0 * 91) % 127) + 1, hx = r() < .38, hz = r() < .38;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = z * N + x, X = (x + .5) * CELL - HALF, Z = (z + .5) * CELL - HALF, side = x === x0 || z === z0; if (block[i] || roadCell[i] || nearFlat(X, Z, 1.04)) continue; if (side) { if ((x === x0 && hx) || (z === z0 && hz)) hedge[i] = 1; } else { kind[i] = k; rows[i] = dir; tone[i] = shade; } }
  };
  plot(0, 0, N, N); return { kind, rows, hedge, tone };
}

export function heightAt(H, x, z) {
  let u = (x + HALF) / 2, v = (z + HALF) / 2; u = Math.min(HN - 1.001, Math.max(0, u)); v = Math.min(HN - 1.001, Math.max(0, v));
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * HN + i;
  return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + HN] * (1 - a) + H[k + HN + 1] * a) * b;
}
