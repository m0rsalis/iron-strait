// Serves the built game and runs all multiplayer matches. Without options only this computer can reach it.
//   --lan          other computers on the local network can join (can also be switched on from the Multiplayer screen)
//   --no-open      do not open the browser
//   --host a,b     further names under which the server may be reached, for a machine with a name of its own
//   --public       for a server on the internet, behind a proxy that does the encryption (see deploy/): answers to the names after --host
//                  only, has no switch for the local network, opens no browser and takes PORT or nothing
//   PORT=5190      the port; the next free one up to 5200 is taken
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { Play } from '../server/play.mjs';
const A = process.argv, root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist'), pub = A.includes('--public'), quiet = pub || A.includes('--no-open'), more = (A.includes('--host') ? A[A.indexOf('--host') + 1] || '' : '').toLowerCase().split(',').filter(Boolean); let port = +(process.env.PORT || 5190);
if (pub && (!more.length || more.some((h) => !/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(h)) || A.includes('--lan'))) { console.error('--public needs --host with the name of the server, such as --host play.example.com, and does not go with --lan.'); process.exit(1); }
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', m4a: 'audio/mp4', woff2: 'font/woff2', woff: 'font/woff', glb: 'model/gltf-binary' };
// addresses of this computer in the local network: cable and Wi-Fi, no tunnels
const nets = () => Object.entries(os.networkInterfaces()).filter(([n]) => /^(en|eth|wl|Ethernet|Wi-?Fi)/i.test(n)).flatMap(([, l]) => l).filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map((a) => a.address);
// Only names that mean this server: a web page elsewhere must not be able to reach it through a name of its own, nor open a connection from its page.
const known = (q) => { const h = (q.headers.host || '').toLowerCase(), n = h.replace(/:\d+$/, ''); return (pub ? more : ['localhost', '127.0.0.1', '[::1]', os.hostname().toLowerCase(), ...more]).includes(n) || lan.on && nets().includes(n); }, same = (q) => { try { return new URL(q.headers.origin).host === (q.headers.host || '').toLowerCase(); } catch { return false; } };
const serve = (q, r) => {
  if (!known(q)) { r.writeHead(421).end('Unknown host'); return; } if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405).end(); return; }
  let f; try { f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
  if (f.includes('\0') || f !== root && !f.startsWith(root + path.sep)) { r.writeHead(403).end(); return; } if (f === root || f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.stat(f, (e, s) => { if (e || !s.isFile()) { r.writeHead(404).end('Not found'); return; } const h = { 'Content-Type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Last-Modified': s.mtime.toUTCString(), 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' };
    if (q.headers['if-modified-since'] === h['Last-Modified']) { r.writeHead(304, h).end(); return; } const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), send = (o) => (q.method === 'HEAD' ? r.end() : fs.createReadStream(f, o).on('error', () => r.destroy()).pipe(r)); if (m) { const a = +m[1], b = Math.min(s.size - 1, m[2] ? +m[2] : s.size - 1); if (a > b) { r.writeHead(416).end(); return; } r.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${s.size}`, 'Content-Length': b - a + 1 }); send({ start: a, end: b }); return; }
    r.writeHead(200, { ...h, 'Content-Length': s.size }); send(); });
};
const make = () => http.createServer(serve).on('upgrade', (q, s, head) => { s.on('error', () => {}); if (!known(q) || !same(q) || q.url !== '/play') { s.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; } play.upgrade(q, s, head); });
const listen = (s, at) => new Promise((ok, no) => { s.once('error', no); s.listen(port, at, () => { s.off('error', no); s.on('error', (e) => console.error(e.message)); ok(); }); });
const lan = { on: false, urls: [], l: [], async set(on) {
  if (on === this.on) return; if (on) { const l = []; for (const a of nets()) { const s = make(); try { await listen(s, a); l.push([a, s]); } catch (e) { console.error(`  ${a}: ${e.message}`); } } if (!l.length) throw new Error('this computer is in no local network'); this.l = l; this.on = true; this.urls = l.map(([a]) => `http://${a}:${port}/`); console.log(`  Open to other computers: ${this.urls.join('  ')}`); }
  else { for (const [, s] of this.l) { s.close(); s.closeAllConnections?.(); } for (const u of play.conns) if (!u.local) u.c.close(1001); this.l = []; this.urls = []; this.on = false; console.log('  Closed to other computers.'); } } };
const play = new Play(pub ? {} : { lan }), srv = make(); for (;;) try { await listen(srv, '127.0.0.1'); break; } catch (e) { if (e.code === 'EADDRINUSE' && port < 5200 && !pub) { port++; continue; } console.error(e.message); process.exit(1); }
const u = `http://localhost:${port}/`; if (pub) console.log(`Iron Strait 1985 is running for ${more.join(', ')} on 127.0.0.1:${port}`); else console.log(`\n  Iron Strait 1985 is running at ${u}\n  Keep this window open while you play. Press Control-C to stop.\n`); if (A.includes('--lan')) await lan.set(true).catch((e) => console.error('  Not open to other computers: ' + e.message)); if (!quiet) spawn('open', [u], { stdio: 'ignore' }).on('error', () => {});
