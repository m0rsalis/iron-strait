// The game has one camera distance, so a packed model holds one version for the eye and a lighter one for shadows and the mirror.
// squeeze() keeps only the corners those two use, in the order they are drawn in: the graphics chip then reads them in one go.
export function squeeze(eye, dark) {
  const at = new Map(), from = [], id = (v) => { let q = at.get(v); if (q === undefined) { at.set(v, q = from.length); from.push(v); } return q; }, i = Uint32Array.from(eye, id), s = Uint32Array.from(dark, id), nv = from.length;
  return { nv, i, s, w: nv < 65536 ? 2 : 4, take: (T, k) => { const o = new T.constructor(nv * k); for (let a = 0; a < nv; a++) for (let b = 0; b < k; b++) o[a * k + b] = T[from[a] * k + b]; return o; } };
}
export const ints = (q, a) => (q.w === 2 ? Uint16Array.from(a) : a);
// bytes per corner of everything an entry can hold: hero.bin, bld.bin and real.bin
export const SIZE = { hero: { p: 6, n: 3, u: 4, k: 1 }, bld: { p: 6, n: 3, t: 8, u: 4, k: 4 }, real: { p: 12, n: 3, u: 8, c: 12 } };
// copies a finished entry as it is into a new file. put(bytes) returns the place it got
export function carry(e, B, put, kind) { for (const [k, z] of Object.entries(SIZE[kind])) if (e[k] !== undefined) e[k] = put(B.subarray(e[k], e[k] + e.nv * z)); const same = e.s === e.i; e.i = put(B.subarray(e.i, e.i + e.ni * e.w)); e.s = same ? e.i : put(B.subarray(e.s, e.s + e.ns * e.w)); return e; }
