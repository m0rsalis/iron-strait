// Everything a player can do, as plain data. The interface, the network and the replay of a match all go through exec(), so what comes
// from another computer is held to the same rules as a click. Nothing here trusts its input.
import { UNITS, BUILDINGS, POWERS } from './data.js';
import { N, HALF, fit } from './map.js';
import { lineOf } from './world.js';
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, id = (v) => int(v, 1, 1e9), at = (v) => typeof v === 'number' && v >= -HALF && v <= HALF, cell = (v) => int(v, 0, N - 1), flag = (v) => v === undefined || typeof v === 'boolean' || v === 0 || v === 1;
const ORDERS = { move: 1, amove: 1, attack: 0, enter: 0, man: 0, dig: 2, refill: 2, harvest: 2, stop: 2, guard: 2, scatter: 2, deploy: 2, unload: 3, rearm: 2, shell: 1, fire: 1, lay: 1, sweep: 0, aid: 0 }; // 1: needs a place, 0: needs a target, 3: may have a place
const order = (o) => { if (!o || typeof o !== 'object' || !own(ORDERS, o.t) || !flag(o.queue)) return null; const k = ORDERS[o.t], r = { t: o.t }; if (k === 1 || k === 3 && o.x !== undefined) { if (!at(o.x) || !at(o.z)) return null; r.x = o.x; r.z = o.z; } if (k === 0) { if (!id(o.id)) return null; r.id = o.id; } if (o.a !== undefined && (o.t === 'move' || o.t === 'amove')) { if (typeof o.a !== 'number' || !(Math.abs(o.a) <= 7)) return null; r.a = o.a; } if (o.node !== undefined) { if (!int(o.node, 0, 1e9)) return null; r.node = o.node; } if (o.t === 'deploy' && o.on !== undefined) { if (!flag(o.on)) return null; r.on = !!o.on; } if (o.queue) r.queue = true; return r; };
// the arguments each command takes; every check returns the cleaned value or undefined
const C = {
  order: (l, o) => { const r = order(o); return Array.isArray(l) && l.length > 0 && l.length <= 600 && l.every(id) && r ? [[...new Set(l)], r] : null; },
  make: (t, n) => own({ ...UNITS, ...BUILDINGS }, t) && int(n, 1, 10) ? [t, n] : null, hold: (t, v) => own({ ...UNITS, ...BUILDINGS }, t) && typeof v === 'boolean' ? [t, v] : null, cancel: (t) => own({ ...UNITS, ...BUILDINGS }, t) ? [t] : null,
  place: (t, x, z, f) => own(BUILDINGS, t) && cell(x) && cell(z) && (f === undefined || int(f, 0, 3)) ? [t, x, z, ...(f ? [f] : [])] : null, dig: (t, a) => own(BUILDINGS, t) && BUILDINGS[t].set && Array.isArray(a) && a.length === (BUILDINGS[t].pit ? 3 : 4) && a.every(cell) ? [t, [...a]] : null,
  sell: (i) => id(i) ? [i] : null, fix: (i, v) => id(i) && typeof v === 'boolean' ? [i, v] : null, rally: (i, x, z) => id(i) && at(x) && at(z) ? [i, x, z] : null, prime: (i) => id(i) ? [i] : null, out: (i) => id(i) ? [i] : null,
  power: (k, x, z) => own(POWERS, k) && at(x) && at(z) ? [k, x, z] : null, quit: () => [],
};
// a cleaned copy of a command, or null if it is not one. w: the match it is meant for; a server runs several at once, on maps of different sizes
export function check(c, w) { if (w) fit(w.map.N); if (!Array.isArray(c) || !own(C, c[0]) || c.length > 5) return null; const a = C[c[0]](...c.slice(1)); return a && [c[0], ...a]; }
export function exec(w, pid, c) {
  w.finish?.(); // an order falls between two steps, not into one
  c = check(c, w); const p = w.players[pid]; if (!c || !p || !p.alive || w.camp && c[0] !== 'quit') return false; /* nobody gives orders before the troops have arrived */ const [k, a, b, d, f] = c, mine = () => { const e = w.ents.get(a); return e && !e.dead && e.kind === 'b' && e.p === pid ? e : null; }; let e;
  switch (k) {
    case 'order': w.command(pid, a, b); return true;
    case 'make': return !!w.startProd(pid, a, b);
    case 'hold': { const it = p.q[lineOf(a)].find((i) => i.type === a && !i.done && !!i.hold !== b); if (!it || it.done) return false; it.hold = b; return true; }
    case 'cancel': w.cancelProd(pid, a); return true;
    case 'place': return !!w.place(pid, a, b, d, f);
    case 'dig': return w.dig(pid, a, b);
    case 'sell': if (!(e = mine()) || e.d.neutral) return false; w.sell(pid, e); return true;
    case 'fix': if (!(e = mine()) || e.d.neutral) return false; e.repair = b; return true;
    case 'rally': if (!(e = mine())) return false; w.setRally(pid, e, b, d); return true;
    case 'prime': if (!(e = mine()) || !e.d.prod) return false; p.primary[e.type] = e.id; return true;
    case 'out': if (!(e = mine())) return false; w.eject(e); return true;
    case 'power': return !!w.usePower(pid, a, b, d);
    case 'quit': w.surrender(pid); return true;
  }
}
