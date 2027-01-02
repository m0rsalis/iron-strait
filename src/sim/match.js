// A match that several computers play in step. The server and every player build the same world and feed it the same turns, so only the
// commands travel over the network. Whatever happens here must depend on nothing but its arguments.
import { World } from './world.js';
import { AI } from './ai.js';
import { MAPS } from './map.js';
import { exec } from './cmd.js';
import { FACTIONS } from './data.js';
export const TURN = 2;          // ticks in a turn: 100 ms
export const SUM = 50;          // every so many turns the server sends its own checksum along
// cfg: { map, seed, credits, hold (victory points: there are strongpoints, and holding them wins too; without it only the enemy counts), sky (night and weather change the fight, see weather.js; without it they stay out of it), players: [{ faction, color, level|null, team, name, start }] }
export function build(cfg) { const w = new World({ map: MAPS[cfg.map], seed: cfg.seed, credits: cfg.credits, players: cfg.players, arrive: cfg.arrive === true, hold: cfg.hold === true, sky: cfg.sky === true }); for (const p of w.players) if (p.level != null) new AI(w, p); return w; }
// list: [[player, command], ...]. 'ai' comes from the server alone: the computer takes a seat over, or gives it back
export function apply(w, list) { if (list?.length) w.finish(); for (const [pid, c] of list || []) { if (c[0] !== 'ai') { exec(w, pid, c); continue; } const p = w.players[pid]; if (!p?.alive) continue; p.level = c[1]; p.ai = null; if (c[1] != null) new AI(w, p); } }
// Whoever leaves the choice of an army to chance gets one of the twelve. It happens once, before the match: everybody is told the result
export function drawn(p, rnd) { if (!p.rnd) return p; const faction = Math.min(FACTIONS.length - 1, Math.floor(rnd() * FACTIONS.length)); return { ...p, rnd: false, faction, nat: Math.min(3, Math.floor(rnd() * 4)) }; }
// Allies start next to each other. Of all ways to hand out the starting points it takes one with the shortest distances within the teams.
// want: the point somebody has chosen, or null; of two who want the same one the first gets it
export function seat(starts, teams, rnd, want = []) {
  want = teams.map((_, i) => { const k = want[i]; return Number.isInteger(k) && k >= 0 && k < starts.length && want.indexOf(k) === i ? k : null; }); let best = null, bs = Infinity; const go = (l) => { if (l.length === teams.length) { let s = rnd() * 4, foe = Infinity; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const a = starts[l[i]], b = starts[l[j]], d = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z)); if (teams[i] === teams[j]) s += d; else foe = Math.min(foe, d); } s -= foe * .6; if (s < bs) { bs = s; best = l; } return; } for (let k = 0; k < starts.length; k++) if (!l.includes(k) && (want[l.length] ?? k) === k) go([...l, k]); }; go([]); return best;
}
