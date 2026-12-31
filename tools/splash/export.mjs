// Models of the game as plain arrays, for the pictures that are rendered in Blender (see scene.py).
// usage: node export.mjs <outDir> type:army[:posture[:phase]] ...      army: the side (0 or 1) plus twice the number of the army
// posture: for soldiers, one of the postures or actions in acts.js. It is worked out here, as the graphics card does it in the game
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { setReal } from '../../src/render/real.js'; import { model, palette } from '../../src/render/models.js'; import { solve, HOLD, pose } from '../../src/render/man.js'; import { P as POSES, ACTS } from '../../src/render/acts.js'; import { SEATS, HATCH } from '../../src/render/seats.js';
const P = new URL('../../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const SHADE = 1000, HAND = readFileSync(new URL('../../src/render/assets.js', import.meta.url), 'utf8').match(/export const SURF = \[([^\]]+)\]/)[1].split(',').map((s) => s.trim().slice(1, -1)), bld = J('bld'); // sheets with the shade of buildings start here
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, bld.models, B('bld'), SHADE, HAND.length);
const [out, ...want] = process.argv.slice(2); mkdirSync(out, { recursive: true }); writeFileSync(`${out}/lists.json`, JSON.stringify({ surf: [...HAND, ...bld.tex], shade: SHADE, seats: SEATS, hatch: HATCH }));
for (const w of want) try {
  const [t, f, act, ph = 0] = w.split(':'), m = model(t, +f), parts = [], bufs = []; let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), r = [at, a.length]; bufs.push(b); at += b.length; return r; };
  const M = act && solve(ACTS[act] ? ACTS[act](pose({}), +ph) : POSES[act], HOLD.rifle, new Float32Array(16 * 12));
  for (const p of m.parts) {
    if (p.shape > 0) continue; const g = p.geo, a = g.attributes, n = a.position.count, d = g.userData.draw?.[0] || [0, g.index ? g.index.count : n], ix = g.index ? Uint32Array.from(g.index.array.subarray(d[0], d[0] + d[1])) : Uint32Array.from({ length: n }, (_, i) => i), F = (k, z) => a[k] ? Float32Array.from(a[k].array) : new Float32Array(n * z), pos = F('position', 3), nor = F('normal', 3);
    if (M && a.aBone) for (let i = 0; i < n; i++) { const c = Math.round(a.aBone.getX(i)), k = (c >> 8) / 255, u = (c & 15) * 12, v = (c >> 4 & 15) * 12, W = (e) => M[u + e] * (1 - k) + M[v + e] * k, x = pos.slice(i * 3, i * 3 + 3), y = nor.slice(i * 3, i * 3 + 3); for (let r = 0; r < 3; r++) { pos[i * 3 + r] = W(r * 4) * x[0] + W(r * 4 + 1) * x[1] + W(r * 4 + 2) * x[2] + W(r * 4 + 3); nor[i * 3 + r] = W(r * 4) * y[0] + W(r * 4 + 1) * y[1] + W(r * 4 + 2) * y[2]; } }
    parts.push({ spin: p.spin || (p.load ? 'load' : ''), pivot: p.pivot || [0, 0, 0], n, ix: put(ix), pos: put(pos), nor: put(nor), col: put(F('aCol', 3)), mat: put(F('aMat', 4)), edge: put(F('aEdge', 1)), uv: put(F('aUv', 3)) });
  }
  const name = t + f + (act ? '_' + act + ph : ''); writeFileSync(`${out}/${name}.bin`, Buffer.concat(bufs)); writeFileSync(`${out}/${name}.json`, JSON.stringify({ parts, paint: palette(+f, 'temperate').map((v) => v.toArray()) })); console.log(name, parts.map((p) => (p.spin || 'hull') + ' ' + p.ix[1] / 3).join(', '));
} catch (e) { console.log("left out", w, e.message); }
