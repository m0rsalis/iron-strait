// Headless AI match. usage: node test/match.mjs <map> <lvA> <lvB> <seed> [maxMinutes] [players]
import { World } from '../src/sim/world.js'; import { AI } from '../src/sim/ai.js'; import { MAPS } from '../src/sim/map.js';
export function match({ map = 0, levels = [1, 1], seed = 1, minutes = 40, log = false, wall = 1e9 }) {
  const w = new World({ map: MAPS[map], seed, players: levels.map((l, i) => ({ faction: (i + seed) % 2, level: l, color: 0 })) });
  w.players.forEach((p) => new AI(w, p)); const t0 = performance.now(); let worst = 0, tick = 0; const maxU = [];
  while (!w.over && w.time < minutes * 60 && performance.now() - t0 < wall) {
    const a = performance.now(); w.step(); const d = performance.now() - a; if (d > worst) worst = d; tick++; w.events.length = 0;
    for (const u of w.units) if (!Number.isFinite(u.x + u.z + u.y + u.hp + u.hd + u.tur)) throw new Error('NaN in ' + u.type + ' ' + JSON.stringify(u.order));
    if (log && w.tick % (20 * 60) === 0) console.log((w.time / 60).toFixed(0).padStart(3), w.players.map((p) => `[$${p.credits | 0} pw${p.pow - p.use} b${w.blds.filter((b) => b.p === p.id).length} t${w.units.filter((u) => u.p === p.id && u.d.harv).length} u${w.units.filter((u) => u.p === p.id && u.d.w.length).length} sq${p.ai.squads.map((s) => s.kind[0] + s.ids.length + s.state[0]).join(',')} k${p.stats.kills}/${p.stats.razed} e${p.stats.earned / 1000 | 0}k ${Object.keys(p.count).filter((k) => k[0] !== '_').map((k) => k.slice(0, 3) + p.count[k]).join(' ')}]`).join('\n    '));
    maxU.push(w.units.length);
  }
  return { winner: w.over ? w.over.team : -1, min: +(w.time / 60).toFixed(1), avgMs: +((performance.now() - t0) / tick).toFixed(3), worstMs: +worst.toFixed(1), maxUnits: Math.max(0, ...maxU.filter((_, i) => i % 50 === 0)), w };
}
if (process.argv[1]?.endsWith('match.mjs')) { const [, , m, a, b, s, mins] = process.argv.map(Number); const r = match({ map: m, levels: [a, b], seed: s, minutes: mins || 40, log: !process.env.Q, wall: 55000 }); delete r.w; console.log(`map${m} L${a} v L${b} seed${s}`, JSON.stringify(r)); }
