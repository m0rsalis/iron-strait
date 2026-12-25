// Serves the built game on this machine only and opens it in the default browser.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist'), quiet = process.argv.includes('--no-open'); let port = +(process.env.PORT || 5190);
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', m4a: 'audio/mp4', woff2: 'font/woff2', woff: 'font/woff', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  let f; try { f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
  if (f !== root && !f.startsWith(root + path.sep)) { r.writeHead(403).end(); return; } if (f === root || f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.stat(f, (e, s) => { if (e || !s.isFile()) { r.writeHead(404).end('Not found'); return; } const h = { 'Content-Type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Last-Modified': s.mtime.toUTCString(), 'Accept-Ranges': 'bytes' };
    if (q.headers['if-modified-since'] === h['Last-Modified']) { r.writeHead(304, h).end(); return; } const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''); if (m) { const a = +m[1], b = Math.min(s.size - 1, m[2] ? +m[2] : s.size - 1); if (a > b) { r.writeHead(416).end(); return; } r.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${s.size}`, 'Content-Length': b - a + 1 }); fs.createReadStream(f, { start: a, end: b }).pipe(r); return; }
    r.writeHead(200, { ...h, 'Content-Length': s.size }); q.method === 'HEAD' ? r.end() : fs.createReadStream(f).pipe(r); });
});
srv.on('error', (e) => { if (e.code === 'EADDRINUSE' && port < 5200) srv.listen(++port, '127.0.0.1'); else { console.error(e.message); process.exit(1); } });
srv.on('listening', () => { const u = `http://localhost:${port}/`; console.log(`\n  Iron Strait 1985 is running at ${u}\n  Keep this window open while you play. Press Control-C to stop.\n`); if (!quiet) spawn('open', [u], { stdio: 'ignore' }); });
srv.listen(port, '127.0.0.1');
