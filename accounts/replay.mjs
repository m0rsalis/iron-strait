// Plays a single-player match again from the orders that were given, in a process of its own, and says what came out. The orders come from a stranger:
// they pass the same check as in a match between players, and whatever goes wrong here ends this process and nothing else.
//   node accounts/replay.mjs <release whose rules it was played with> <seconds it may have lasted> <seed>  <the packed match  >what came out
import path from 'node:path'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Watch } from '../server/watch.mjs';
const [root, most, seed] = process.argv.slice(2), at = (f) => import(pathToFileURL(path.join(root, 'src/sim', f)).href), say = (o) => { process.stdout.write(JSON.stringify(o)); process.exitCode = 0; }, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const { build } = await at('match.js'), { check, exec } = await at('cmd.js'), { MAPS } = await at('map.js'), { LEVELS, COLORS, FACTIONS } = await at('data.js');
export const SHORT = 1200, LONG = 3 * 72000, MANY = 60000;
function match(m) {
  const c = m?.cfg, l = c?.players; if (!int(c?.map, 0, MAPS.length - 1) || ![5000, 10000, 20000, 50000].includes(c.credits) || !Array.isArray(l) || !int(l.length, 2, MAPS[c.map].seats || 4)) return null; const last = (MAPS[c.map].seats || 4) - 1; if (!int(m.end, 1, LONG) || !Array.isArray(m.log) || m.log.length > MANY || typeof m.sum !== 'number') return null;
  if (!l.every((p, i) => p && int(p.faction, 0, FACTIONS.length - 1) && int(p.nat ?? 0, 0, 3) && int(p.color, 0, COLORS.length - 1) && int(p.team, 0, last) && int(p.start, 0, last) && (i ? int(p.level, 0, LEVELS.length - 1) : p.level === null))) return null; if (new Set(l.map((p) => p.start)).size < l.length || l.every((p) => p.team === l[0].team)) return null;
  let t = 0; for (const e of m.log) { if (!Array.isArray(e) || !int(e[0], t, m.end) || !check(e[1])) return null; t = e[0]; }
  let bot = 0; return { map: c.map, credits: c.credits, seed: +seed, arrive: c.arrive === true, hold: c.hold === true, sky: c.sky === true, players: l.map((p) => ({ faction: p.faction, nat: p.nat ?? 0, color: p.color, team: p.team, start: p.start, level: p.level, name: p.level === null ? 'You' : `${LEVELS[p.level].name} ${++bot}` })) };
}
let m = null, buf = []; for await (const d of process.stdin) buf.push(d); try { m = JSON.parse(gunzipSync(Buffer.concat(buf), { maxOutputLength: 32e6 })); } catch { /* not a match */ } buf = null;
const cfg = match(m); if (!cfg) say({ no: 'shape' }); else if (m.end < SHORT) say({ no: 'short' }); else if (m.end / 20 > +most) say({ no: 'time' }); /* nobody can have played for longer than there was time */ else {
  const w = build(cfg), e = new Watch(w), me = w.players[0]; let i = 0;
  while (w.tick < m.end && !w.over) { while (m.log[i]?.[0] === w.tick) { e.order(w, 0); exec(w, 0, m.log[i++][1]); } w.step(); e.look(w); w.events.length = 0; }
  while (m.log[i]?.[0] === w.tick) exec(w, 0, m.log[i++][1]);
  if (w.sum() !== m.sum) say({ no: 'differs' }); else { const play = e.sum(w), result = (p) => (w.over ? w.over.team === p.team ? 'won' : 'lost' : p === me || !p.alive ? 'lost' : 'none'); say({ map: cfg.map, secs: Math.round(w.tick / 20), players: w.players.map((p, k) => ({ name: p.name, kind: k ? 'ai' : 'human', level: p.level, faction: p.faction, nat: cfg.players[k].nat, team: p.team, result: result(p), vs: false, play: k ? null : play[0] })) }); }
}
