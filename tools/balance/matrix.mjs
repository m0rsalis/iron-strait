// Fights every fight there is and writes down how it went. node tools/balance/matrix.mjs <out.json> [only=a,b|a,b] [seeds=2]. RULES in range.mjs are the game's own; it takes all cores but one, about a minute
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { duel, kill, trade, sortie, statesOf, reach } from './range.mjs';
import { UNITS, BUILDINGS, unitDef } from '../../src/sim/data.js';
export const MEN = ['rifle', 'mgun', 'at', 'flame', 'mortar', 'spec'], CARS = ['jeep', 'apc', 'ifv', 'spaa', 'td', 'tank', 'heavy', 'arty', 'mlrs'], POSTS = ['bunker', 'atgun', 'howpit', 'vulcan', 'gunfort'], SOFT = ['aa', 'eng', 'truck', 'fixer'], FLY = ['heli', 'lift'], SHIPS = ['boat', 'sub', 'frigate', 'cruiser'];
export const jobs = () => {
  const l = [], own = (t, f) => { const d = BUILDINGS[t] || UNITS[t]; return d.fac === undefined || d.fac === f; };
  for (const a of [...MEN, ...CARS, 'aa', ...FLY, ...POSTS, 'sam']) for (const b of [...MEN, ...CARS, ...SOFT, ...FLY, ...POSTS]) for (const fa of [0, 1]) {
    if (!own(a, fa) || !own(b, 1 - fa) || BUILDINGS[a] && BUILDINGS[b] || !reach(a, fa, b)) continue; for (const state of statesOf(b)) l.push({ a, b, state, fa });
  }
  // ships among themselves and gunships over them; what stands on land and what floats meet too seldom for a table
  for (const a of [...SHIPS, 'heli']) for (const b of [...SHIPS, 'heli']) for (const fa of [0, 1]) if ((SHIPS.includes(a) || SHIPS.includes(b)) && reach(a, fa, b)) l.push({ a, b, state: 'front', fa });
  return l;
};
// every plane against everything it is meant for
export const flights = (AIR) => Object.keys(AIR).flatMap((a) => Object.keys(AIR[a]).flatMap((b) => [0, 1].filter((fa) => (UNITS[a].fac ?? fa) === fa).map((fa) => ({ a, b, fa }))));
const mean = (l) => l.reduce((s, v) => s + v, 0) / l.length;
export const run = ({ a, b, state, fa }, seeds = 2, o = {}) => { if (o.air) { const S = Array.from({ length: seeds }, (_, i) => sortie(a, b, { fa, seed: i + 1 })); return { a, b, fa, gone: mean(S.map((s) => 100 - s.b)), home: mean(S.map((s) => s.a)) }; } if (o.trade) return { a, b, fa, v: Math.round(mean(Array.from({ length: seeds }, (_, i) => trade(a, b, { fa, seed: i + 1 })))) }; const K = [], D = []; for (let s = 1; s <= seeds; s++) { K.push(kill(a, b, { state, fa, seed: s })); if (!BUILDINGS[a] && o.duel !== 0) D.push(duel(a, b, { state, fa, seed: s })); }
  const r = { a, b, state, fa, kill: +mean(K.map((k) => k.t)).toFixed(1), hits: Math.round(mean(K.map((k) => k.hits))), left: Math.round(mean(K.map((k) => k.left))) }; if (K.some((k) => !k.ready)) r.bad = 1; if (D.length) { r.duel = +mean(D.map((d) => d.t)).toFixed(1); r.A = Math.round(mean(D.map((d) => d.a))); r.B = Math.round(mean(D.map((d) => d.b))); r.win = mean(D.map((d) => d.win === 'a' ? 1 : d.win === 'b' ? -1 : 0)); } return r; };
export async function all(list, seeds, n = Math.max(1, availableParallelism() - 1), o = {}) {
  const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { seeds, o } }); const next = () => { if (i < list.length) w.postMessage(list[i++]); else w.terminate().then(ok); }; w.on('message', (r) => { out.push(r); next(); }); w.on('error', no); next(); }))); return out;
}
if (!isMainThread && workerData?.seeds) parentPort.on('message', (j) => parentPort.postMessage(run(j, workerData.seeds, workerData.o)));
else if (process.argv[1]?.endsWith('matrix.mjs')) {
  const arg = Object.fromEntries(process.argv.slice(3).map((s) => s.split('='))), only = arg.only?.split('|').map((s) => s.split(',')), list = jobs().filter((j) => !only || only.some(([a, b]) => (a === '*' || a === j.a) && (!b || b === '*' || b === j.b))), t = Date.now(), r = await all(list, +(arg.seeds || 2)); writeFileSync(process.argv[2], JSON.stringify(r)); console.log(r.length + ' meetings, ' + ((Date.now() - t) / 1000).toFixed(0) + ' s');
}
