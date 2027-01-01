// Where the North stands. Everything it shares with the other two is measured against the same opponents on all three sides, and written down as: how much quicker than the middle of NATO and USSR it wins, and how much longer it lasts.
// node tools/balance/third.mjs [seeds]. Used by test/third.test.mjs
import { all, own, MEN, CARS, FLY } from './matrix.mjs'; import { reach, statesOf } from './range.mjs'; import { real, middle } from './fit.mjs'; import { NEVER, TIME } from './targets.mjs'; import { unitDef, UNITS } from '../../src/sim/data.js';
export const US = [...MEN, ...CARS, 'aa', 'heli'].filter((t) => own(t, 0) && own(t, 1) && own(t, 2)), THEM = ['rifle', 'mgun', 'at', 'jeep', 'ifv', 'tank', 'heavy', 'heli'];
export async function third(seeds = 2) {
  const ok = (a, b) => own(a, 0) && TIME[a]?.[b] && TIME[a][b] < 150, L = [];
  for (const f of [0, 1, 2]) for (const u of US) for (const e of THEM) for (const o of [0, 1]) { const q = { me: f, u, e }; if (ok(u, e) && reach(u, f, e)) L.push({ a: u, b: e, state: statesOf(e)[0], fa: f, fb: o, ...q }); if (ok(e, u) && reach(e, o, u)) L.push({ a: e, b: u, state: statesOf(u)[0], fa: o, fb: f, ...q, last: 1 }); }
  const key = (j) => [j.a, j.b, j.fa, j.fb].join(), T = new Map((await all([...new Map(L.map((j) => [key(j), j])).values()], seeds, undefined, { duel: 0 })).map((q) => [key(q), real(q)])), out = {};
  for (const u of US) { const get = (f, last) => { const m = {}; for (const j of L) if (j.u === u && j.me === f && !!j.last === last) (m[j.e] ??= []).push(T.get(key(j))); return m; }, rel = (last) => { const A = get(0, last), B = get(1, last), C = get(2, last), side = (X) => middle(Object.keys(C).filter((e) => A[e] && B[e]).map((e) => middle(X[e]) / Math.sqrt(middle(A[e]) * middle(B[e])))); return Object.keys(C).length ? [A, B, C].map(side).map((v) => last ? v : 1 / v) : [1, 1, 1]; };
    const hit = rel(false), hold = rel(true), cost = [0, 1, 2].map((f) => { const d = unitDef(u, f); return d.cost * (d.squad || 1); }), mid = Math.sqrt(cost[0] * cost[1]); out[u] = { hit, hold, cost: cost.map((c) => c / mid), worth: [0, 1, 2].map((f) => Math.sqrt(hit[f] * hold[f]) / (cost[f] / mid)) }; }
  return out;
}
if (process.argv[1]?.endsWith('third.mjs')) { const r = await third(+(process.argv[2] || 2)), f = (l) => l.map((v) => v.toFixed(2)).join(' ').padEnd(16); console.log('          strikes (N, U, 3)  lasts           costs           for the money'); for (const u in r) console.log(u.padEnd(8), f(r[u].hit), f(r[u].hold), f(r[u].cost), f(r[u].worth)); }
