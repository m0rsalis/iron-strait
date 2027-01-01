// Fights every fight there is and writes down how it went. node tools/balance/matrix.mjs <out.json> [only=a,b|a,b] [seeds=2]. RULES in range.mjs are the game's own; it takes all cores but one, about a minute
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { duel, kill, trade, share, statesOf, reach } from './range.mjs'; import { FULL } from './targets.mjs';
import { UNITS, BUILDINGS, unitDef, isOf } from '../../src/sim/data.js';
export const MEN = ['rifle', 'mgun', 'at', 'flame', 'mortar', 'spec'], CARS = ['jeep', 'apc', 'ifv', 'spaa', 'td', 'tank', 'heavy', 'arty', 'mlrs'], POSTS = ['bunker', 'atgun', 'howpit', 'vulcan', 'gunfort'], SOFT = ['aa', 'eng', 'truck', 'fixer'], FLY = ['heli', 'lift'], SHIPS = ['boat', 'sub', 'frigate', 'cruiser'];
export const own = (t, f) => { const d = BUILDINGS[t] || UNITS[t]; return isOf(d, f); };
// who fights whom. The table is the middle of NATO and USSR against each other, and the North is measured against both of them only where it has something nobody else has. That its share of everybody's units stands between the other two is checked by third.mjs
export const pairs = (a, b) => { const on = (l) => l.filter(([fa, fb]) => own(a, fa) && own(b, fb)).map(([fa, fb]) => ({ fa, fb })), l = on([[0, 1], [1, 0]]); return l.length || own(a, 0) && own(b, 0) || own(a, 1) && own(b, 1) ? l : on([[2, 0], [2, 1], [0, 2], [1, 2]]); };
export const jobs = () => {
  const l = [], had = new Set();
  for (const a of [...MEN, ...CARS, 'aa', ...FLY, ...POSTS, 'sam']) for (const b of [...MEN, ...CARS, ...SOFT, ...FLY, ...POSTS]) for (const { fa, fb } of pairs(a, b)) {
    if (BUILDINGS[a] && BUILDINGS[b] || !reach(a, fa, b)) continue; had.add(a + ',' + b); for (const state of statesOf(b)) l.push({ a, b, state, fa, fb });
  }
  // everything else the table speaks of, from the front: the units of single nations, ships, coasts, buildings
  for (const a in FULL) for (const b in FULL[a]) if (FULL[a][b] && !had.has(a + ',' + b)) for (const { fa, fb } of pairs(a, b)) if (reach(a, fa, b)) l.push({ a, b, state: statesOf(b)[0], fa, fb });
  return l;
};
// everything that is counted in %: flights, salvos, and what planes lose. SHARE of targets.mjs
export const shares = (SHARE) => Object.entries(SHARE).flatMap(([kind, T]) => Object.keys(T).flatMap((a) => Object.keys(T[a]).filter((b) => T[a][b] !== null).flatMap((b) => pairs(a, b).map((f) => ({ kind, a, b, ...f })))));
const mean = (l) => l.reduce((s, v) => s + v, 0) / l.length;
export const run = ({ a, b, state, fa, fb = fa ? 0 : 1, kind }, seeds = 2, o = {}) => { if (kind) { const S = Array.from({ length: kind === 'guard' ? seeds * 3 /* a missile more or less is a plane more or less */ : seeds }, (_, i) => share(kind, a, b, { fa, fb, seed: i + 1 })); return { kind, a, b, fa, fb, gone: mean(S.map((s) => 100 - s.b)), home: mean(S.map((s) => s.a)) }; } if (o.trade) return { a, b, fa, fb, v: Math.round(mean(Array.from({ length: seeds }, (_, i) => trade(a, b, { fa, fb, seed: i + 1 })))) }; const K = [], D = []; for (let s = 1; s <= seeds; s++) { K.push(kill(a, b, { state, fa, fb, seed: s })); if (!BUILDINGS[a] && o.duel !== 0) D.push(duel(a, b, { state, fa, fb, seed: s })); }
  const r = { a, b, state, fa, fb, kill: +mean(K.map((k) => k.t)).toFixed(1), hits: Math.round(mean(K.map((k) => k.hits))), left: Math.round(mean(K.map((k) => k.left))) }; if (K.some((k) => !k.ready)) r.bad = 1; if (D.length) { r.duel = +mean(D.map((d) => d.t)).toFixed(1); r.A = Math.round(mean(D.map((d) => d.a))); r.B = Math.round(mean(D.map((d) => d.b))); r.win = mean(D.map((d) => d.win === 'a' ? 1 : d.win === 'b' ? -1 : 0)); } return r; };
export async function all(list, seeds, n = Math.max(1, availableParallelism() - 1), o = {}) {
  const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { seeds, o } }); const next = () => { if (i < list.length) w.postMessage(list[i++]); else w.terminate().then(ok); }; w.on('message', (r) => { out.push(r); next(); }); w.on('error', no); next(); }))); return out;
}
if (!isMainThread && workerData?.seeds) parentPort.on('message', (j) => parentPort.postMessage(run(j, workerData.seeds, workerData.o)));
else if (process.argv[1]?.endsWith('matrix.mjs')) {
  const arg = Object.fromEntries(process.argv.slice(3).map((s) => s.split('='))), only = arg.only?.split('|').map((s) => s.split(',')), list = jobs().filter((j) => !only || only.some(([a, b]) => (a === '*' || a === j.a) && (!b || b === '*' || b === j.b))), t = Date.now(), r = await all(list, +(arg.seeds || 2)); writeFileSync(process.argv[2], JSON.stringify(r)); console.log(r.length + ' meetings, ' + ((Date.now() - t) / 1000).toFixed(0) + ' s');
}
