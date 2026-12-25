// Takes models out of real.json/real.bin that hero.json replaces, and the skins only they used. usage: node prune.mjs ../../public/models [more names...]
import fs from 'fs'; const D = process.argv[2], J = JSON.parse(fs.readFileSync(`${D}/real.json`)), H = JSON.parse(fs.readFileSync(`${D}/hero.json`)), B = fs.readFileSync(`${D}/real.bin`), SZ = { i1: (q) => q.n1 * q.w, i2: (q) => q.n2 * q.w, p: (q) => q.nv * 12, n: (q) => q.nv * 3, u: (q) => q.nv * 8, i: (q) => q.ni * q.w, c: (q) => q.nv * 12 };
const gone = Object.keys(J.models).filter((k) => H.models[k] || process.argv.slice(3).includes(k)); for (const k of gone) delete J.models[k]; const out = [], ls = new Map(); let o = 0;
for (const m of Object.values(J.models)) for (const l of Object.values(m.parts)) for (const q of l) {
  for (const k in SZ) if (q[k] !== undefined) { const pad = (4 - o % 4) % 4, n = SZ[k](q); out.push(Buffer.alloc(pad), B.subarray(q[k], q[k] + n)); q[k] = o + pad; o += pad + n; }
  if (q.l >= 0) ls.set(q.l, 0); // -1: coloured by vertex, no sheet
}
const L = [...ls.keys()].sort((a, b) => a - b); L.forEach((v, i) => ls.set(v, i)); for (const m of Object.values(J.models)) for (const l of Object.values(m.parts)) for (const q of l) if (q.l >= 0) q.l = ls.get(q.l);
for (let i = 0; i < J.sheets; i++) for (const c of 'cn') { const f = `${D}/skins/s${i}${c}.webp`; if (ls.has(i)) fs.renameSync(f, `${D}/skins/s${ls.get(i)}${c}.webp`); else fs.rmSync(f); }
console.log('removed', gone.join(' '), '| sheets', J.sheets, '->', L.length, '| MB', (B.length / 1e6).toFixed(1), '->', (o / 1e6).toFixed(1)); J.sheets = L.length; fs.writeFileSync(`${D}/real.bin`, Buffer.concat(out)); fs.writeFileSync(`${D}/real.json`, JSON.stringify(J));
