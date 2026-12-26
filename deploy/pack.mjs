// Gets a release ready for upload: node pack.mjs <folder>
// The time of every file is made from its content. Building stamps all files anew, and Caddy tells browsers by time and size whether a file has
// changed: without this, everybody would load 120 MB again after each release. Files that shrink get a .br and a .gz beside them.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto';
const root = process.argv[2]; if (!root || !fs.existsSync(path.join(root, 'dist/index.html'))) { console.error('usage: node pack.mjs <folder with dist/index.html>'); process.exit(1); }
const START = Date.UTC(2001, 0, 1) / 1000, SPAN = 20 * 365 * 86400, SMALL = /\.(js|css|html|json|bin|svg)$/; let n = 0, raw = 0, br = 0;
const stamp = (f, d) => { const t = START + createHash('sha256').update(d).digest().readUInt32BE(0) % SPAN; fs.utimesSync(f, t, t); fs.chmodSync(f, 0o644); };
for (const e of fs.readdirSync(root, { recursive: true, withFileTypes: true })) {
  const f = path.join(e.parentPath ?? e.path, e.name); if (e.isDirectory()) { fs.chmodSync(f, 0o755); continue; } if (!e.isFile()) throw new Error('neither a file nor a folder: ' + f); const d = fs.readFileSync(f); stamp(f, d); n++;
  if (!f.startsWith(path.join(root, 'dist') + path.sep) || !SMALL.test(f) || d.length < 1024) continue;
  const C = zlib.constants, b = zlib.brotliCompressSync(d, { params: { [C.BROTLI_PARAM_QUALITY]: 9, [C.BROTLI_PARAM_LGWIN]: 24, [C.BROTLI_PARAM_SIZE_HINT]: d.length } }), g = zlib.gzipSync(d, { level: 9 }); raw += d.length; br += b.length;
  for (const [x, c] of [['.br', b], ['.gz', g]]) { fs.writeFileSync(f + x, c); stamp(f + x, c); }
}
console.log(`${n} files; what can be compressed went from ${(raw / 1e6).toFixed(1)} to ${(br / 1e6).toFixed(1)} MB`);
