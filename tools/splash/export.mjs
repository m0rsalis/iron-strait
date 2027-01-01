// Models of the game as plain arrays, for the pictures that are rendered in Blender (see scene.py).
// usage: node export.mjs <outDir> type:army[:posture[:phase]] ...      army: its number, as in armyOf() of data.js
// posture: for soldiers, one of the postures or actions in acts.js. It is worked out here, as the graphics card does it in the game
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { allModels } from '../../test/models.mjs'; import { model, palette } from '../../src/render/models.js'; import { solve, HOLD, pose } from '../../src/render/man.js'; import { P as POSES, ACTS } from '../../src/render/acts.js'; import { SEATS, HATCH, seatsOf } from '../../src/render/seats.js'; 
const SHADE = 1000, NORTH = 500, HAND = readFileSync(new URL('../../src/render/assets.js', import.meta.url), 'utf8').match(/export const SURF = \[([^\]]+)\]/)[1].split(',').map((s) => s.trim().slice(1, -1)); // sheets with the shade of buildings start at SHADE, those of the North so much later than the others
const { surf } = allModels(0, SHADE, HAND.length, NORTH, SHADE + NORTH);
const [out, ...want] = process.argv.slice(2); mkdirSync(out, { recursive: true }); writeFileSync(`${out}/lists.json`, JSON.stringify({ surf: [...HAND, ...surf.slice(HAND.length)], shade: SHADE, north: NORTH, seats: Object.fromEntries([...Object.keys(SEATS), 'ikv', 'nm116', 'leo1'].map((k) => [k, [0, 1, 8].map((a) => seatsOf(k, a))])) /* by side: NATO, USSR, the North */, hatch: HATCH }));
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
