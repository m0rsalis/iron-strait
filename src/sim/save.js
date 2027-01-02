// A match as text, to be carried on later: everything the world is made of, with every reference kept, so that a match that has been put away and
// taken out again goes on exactly as it would have. What a player's own version of the game brings along anyway (units, weapons, the map before the
// first shot) is named, not copied: a match that was saved before an update goes on under the new rules.
import * as DATA from './data.js'; import { MAPS, generateMap, mulberry } from './map.js'; import { World, lineOf } from './world.js'; import { AI } from './ai.js'; import { unit, building } from './body.js';
const CLASS = { World, AI }, TYPED = { Uint8Array, Int8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array }, num = (v) => typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0));
// everything of the game's own data by its name: 'U.tank.1', 'WEAPONS.gun', 'M.3'
let names = null; function known() {
  if (names) return names; const by = new Map(), at = new Map(), put = (o, n) => { if (!by.has(o)) by.set(o, n); at.set(n, o); };
  for (const t in DATA.UNITS) for (const f of DATA.FACTIONS.keys()) put(DATA.unitDef(t, f), `U.${t}.${f}`); MAPS.forEach((m, i) => put(m, 'M.' + i)); const go = (o, n) => { if (!o || typeof o !== 'object') return; put(o, n); for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object' && !by.has(o[k])) go(o[k], n + '.' + k); };
  for (const t in DATA.UNITS) for (const f of DATA.FACTIONS.keys()) go(DATA.unitDef(t, f), `U.${t}.${f}`); MAPS.forEach((m, i) => go(m, 'M.' + i)); for (const k of Object.keys(DATA)) if (typeof DATA[k] === 'object') go(DATA[k], k); return names = { by, at };
}
// every object of a map in a fixed order, so that two copies of it can be laid side by side
function pieces(map) { const { by } = known(), l = [], seen = new Set(), todo = [map]; while (todo.length) { const o = todo.pop(); if (seen.has(o) || by.has(o)) continue; seen.add(o); l.push(o); if (!ArrayBuffer.isView(o)) for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') todo.push(o[k]); } return l; }
const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, unb64 = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
// units and buildings have a place for everything (body.js), and most of it is empty
const full = (o) => (o.kind === 'u' || o.kind === 'b') && o.d !== undefined && o.mhp !== undefined;
// A value: numbers, words, true, false and null stand for themselves. [n] is object n, [-1 - n] piece n of the map, ['name'] a piece of the game's data, [0, 'NaN'] a number JSON does not have, [] nothing at all
export function freeze(w) {
  const { by } = known(), out = [], ids = new Map(), shapes = new Map(), todo = [], fresh = pieces(generateMap(w.cfg.map)), here = pieces(w.map), ext = new Map(here.map((o, i) => [o, i])), diff = [];
  const v = (x) => { if (x === undefined) return []; if (num(x)) return [0, String(Object.is(x, -0) ? '-0' : x)]; if (x === null || typeof x !== 'object') { if (typeof x === 'function') throw new Error('a function cannot be saved'); return x; } if (by.has(x)) return [by.get(x)]; if (ext.has(x)) return [-1 - ext.get(x)]; let i = ids.get(x); if (i === undefined) { i = out.length; ids.set(x, i); out.push(null); todo.push(x); } return [i]; };
  if (fresh.length !== here.length) throw new Error('the map has changed'); here.forEach((o, i) => { const f = fresh[i], l = []; for (const k of ArrayBuffer.isView(o) ? o.keys() : Object.keys(o)) if (typeof o[k] !== 'object' && typeof o[k] !== 'function' && !Object.is(o[k], f[k])) l.push(+k === k ? k : String(k), v(o[k])); if (l.length) diff.push([i, l]); });
  const { rnd, ...rest } = w, root = v(w); todo.pop();
  const obj = (o, tag, keys) => { const s = [tag, ...keys].join(' '); let n = shapes.get(s); if (n === undefined) shapes.set(s, n = shapes.size); return [n, ...keys.map((k) => v(o[k]))]; }; out[root[0]] = obj(rest, 'World', Object.keys(rest));
  while (todo.length) { const o = todo.pop(), i = ids.get(o), c = o.constructor?.name; if (Array.isArray(o)) out[i] = ['a', ...Array.from(o, v)]; else if (ArrayBuffer.isView(o)) out[i] = ['t', c, b64(o)]; else if (o instanceof Map) out[i] = ['m', ...[...o].flatMap(([k, x]) => [v(k), v(x)])]; else if (o instanceof Set) out[i] = ['s', ...[...o].map(v)]; else if (c === 'Object' || CLASS[c]) out[i] = obj(o, c, full(o) ? Object.keys(o).filter((k) => o[k] !== undefined) : Object.keys(o)); else throw new Error('cannot be saved: ' + c); }
  return JSON.stringify({ map: MAPS.indexOf(w.cfg.map), rnd: rnd.at(), shapes: [...shapes.keys()].map((s) => s.split(' ')), diff, out });
}
const blank = (r, k) => { if (!k.includes('mhp') || !k.includes('d')) return {}; const t = r[k.indexOf('kind')]; return t === 'u' ? unit() : t === 'b' ? building() : {}; };
// old: it comes from another version of the game. What that one did not know yet is taken from a new world and from new units
export function thaw(text, old) {
  const s = JSON.parse(text), { at } = known(), map = generateMap(MAPS[s.map]), ext = pieces(map);
  const made = s.out.map((r) => (r[0] === 'a' ? [] : r[0] === 't' ? new TYPED[r[1]](unb64(r[2])) : r[0] === 'm' ? new Map() : r[0] === 's' ? new Set() : CLASS[s.shapes[r[0]][0]] ? Object.create(CLASS[s.shapes[r[0]][0]].prototype) : blank(r, s.shapes[r[0]])));
  const v = (x) => { if (!Array.isArray(x)) return x; if (!x.length) return undefined; const [a, b] = x; if (b !== undefined) return b === '-0' ? -0 : Number(b); if (typeof a === 'string') { const o = at.get(a); if (!o) throw new Error('no longer there: ' + a); return o; } return a < 0 ? ext[-1 - a] : made[a]; };
  for (const [i, l] of s.diff) for (let j = 0; j < l.length; j += 2) ext[i][l[j]] = v(l[j + 1]);
  s.out.forEach((r, i) => { const o = made[i]; if (r[0] === 'a') for (let j = 1; j < r.length; j++) o.push(v(r[j])); else if (r[0] === 'm') for (let j = 1; j < r.length; j += 2) o.set(v(r[j]), v(r[j + 1])); else if (r[0] === 's') for (let j = 1; j < r.length; j++) o.add(v(r[j])); else if (r[0] !== 't') { const k = s.shapes[r[0]]; for (let j = 1; j < k.length; j++) o[k[j]] = v(r[j]); } });
  const w = made.find((o) => o instanceof World); w.rnd = mulberry(s.rnd); if (old) renew(w); return w;
}
const fill = (o, f) => { for (const k of Object.keys(f)) if (o[k] === undefined) o[k] = f[k]; };
function renew(w) { const f = new World({ ...w.cfg, seed: 1 }), one = {}; fill(w, f); w.dirtyPlayers = true; /* buildings may unlock what there was not before */ w.players.forEach((p, i) => { fill(p, f.players[i]); fill(p.powers, f.players[i].powers); for (const k in p.powers) if (!(k in f.players[i].powers)) delete p.powers[k]; /* the other side's */ fill(p.q, f.players[i].q); /* planes once waited behind the helicopters */ for (const k of Object.keys(p.q)) { const away = p.q[k].filter((o) => lineOf(o.type) !== k); if (away.length) { p.q[k] = p.q[k].filter((o) => lineOf(o.type) === k); for (const o of away) p.q[lineOf(o.type)].push(o); } } }); for (const u of w.units) { const k = u.type + u.p; fill(u, one[k] ||= f.addUnit(u.type, u.p, 0, 0)); } for (const b of w.blds) if (b.p >= 0) { const k = b.type + b.p; fill(b, one[k] ||= f.addBuilding(b.type, b.p, 40, 40, true)); } }
