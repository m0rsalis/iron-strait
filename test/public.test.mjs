// The server on the internet: it stands behind a proxy on the same computer, so everybody's connection seems to come from here.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { spawn } from 'node:child_process'; import { once } from 'node:events'; import { Play, visitor } from '../server/play.mjs'; import { simver } from '../server/simver.mjs';
const until = async (f, what) => { const e = Date.now() + 15000; while (!f()) { if (Date.now() > e) throw new Error('waited in vain for ' + what); await new Promise((r) => setTimeout(r, 10)); } };
const run = (port, ...args) => { const c = spawn(process.execPath, ['tools/serve.mjs', ...args], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] }), s = { c, out: '', code: null }; c.stdout.on('data', (d) => { s.out += d; }); c.stderr.on('data', (d) => { s.out += d; }); c.on('exit', (n) => { s.code = n; }); return s; };
// says what the lines are and gives back the answers: the status if refused, else every message that came
const talk = (port, host, more, ...say) => new Promise((ok) => {
  const q = http.request({ host: '127.0.0.1', port, path: '/play', headers: { host, origin: 'https://' + host, connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-version': '13', 'sec-websocket-key': Buffer.alloc(16).toString('base64'), ...more } }, (r) => { r.resume(); ok(r.statusCode); }); q.on('error', () => ok(0));
  q.on('upgrade', (r, k) => { let t = ''; k.on('data', (d) => { t += d.toString('latin1'); }); k.on('error', () => {}); for (const m of say) { const d = Buffer.from(JSON.stringify(m)); k.write(Buffer.concat([Buffer.from([129, 128 | d.length, 0, 0, 0, 0]), d])); } setTimeout(() => { k.destroy(); ok(t); }, 300); }); q.end();
});
const spare = async () => { const s = http.createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const { port } = s.address(); s.close(); await once(s, 'close'); return port; };
const hello = { k: 'hello', v: simver(), name: 'Eve' }, open = { k: 'lan', on: true }, PROXY = { 'x-forwarded-for': '203.0.113.9' };
test('on the internet nobody gets the switch for the local network, and only the given name is answered', async () => {
  const at = await spare(), s = run(at, '--public', '--host', 'play.example.test'); try { await until(() => /running/.test(s.out), 'the server');
    for (const h of [PROXY, {}]) { const t = await talk(at, 'play.example.test', h, hello, open); assert.match(String(t), /"k":"hi"/); assert.match(t, /"can":false/); assert.doesNotMatch(t, /"on":true/); }
    assert.equal(await talk(at, 'localhost:' + at, {}, hello), 403); assert.equal(await talk(at, 'evil.example', {}, hello), 403); assert.doesNotMatch(s.out, /Open to other computers/);
    const twin = run(at, '--public', '--host', 'play.example.test'); await until(() => twin.code !== null, 'the refusal of a taken port'); assert.equal(twin.code, 1);
  } finally { s.c.kill(); }
});
test('without --public a forwarded visitor is still not taken for the person at this computer', async () => {
  const s = run(5198, '--no-open', '--host', 'play.example.test'); try { await until(() => /localhost:\d+/.test(s.out), 'the server'); const port = +/localhost:(\d+)/.exec(s.out)[1];
    const far = await talk(port, 'play.example.test', PROXY, hello, open); assert.match(String(far), /"can":false/); assert.doesNotMatch(far, /"on":true/); assert.doesNotMatch(s.out, /Open to other computers/);
    assert.match(String(await talk(port, 'localhost:' + port, { origin: 'http://localhost:' + port }, hello)), /"can":true/, 'the person at this computer keeps it');
  } finally { s.c.kill(); }
});
test('--public does not start without a proper name', async () => { for (const a of [['--public'], ['--public', '--host', 'https://x.test/'], ['--public', '--host', 'x.test', '--lan']]) { const s = run(await spare(), ...a); await until(() => s.code !== null, 'the end'); assert.equal(s.code, 1, a.join(' ')); assert.match(s.out, /--public needs/); } });
// a connection that stays open, from the address the proxy names
const stay = (port, from) => new Promise((ok) => { const q = http.request({ host: '127.0.0.1', port, path: '/play', headers: { connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-version': '13', 'sec-websocket-key': Buffer.alloc(16).toString('base64'), ...(from && { 'x-forwarded-for': from }) } }, (r) => { r.resume(); ok({ status: r.statusCode }); }); q.on('error', () => ok({ status: 0 }));
  q.on('upgrade', (r, k) => { const c = { status: 101, t: '', k, say(m) { const d = Buffer.from(JSON.stringify(m)); k.write(Buffer.concat([Buffer.from([129, 128 | d.length, 0, 0, 0, 0]), d])); } }; k.on('data', (d) => { c.t += d.toString('latin1'); }); k.on('error', () => {}); c.say(hello); ok(c); }); q.end(); });
test('one visitor cannot take every place', async () => {
  const p = new Play(), s = http.createServer().on('upgrade', (q, k, h) => p.upgrade(q, k, h)); s.listen(0, '127.0.0.1'); await once(s, 'listening'); const { port } = s.address(), all = [], enter = async (from) => { const c = await stay(port, from); if (c.k) all.push(c); return c; }; try {
    const l = []; for (let i = 0; i < 12; i++) l.push(await enter('203.0.113.9')); assert.ok(l.every((c) => c.status === 101)); assert.equal((await enter('203.0.113.9')).status, 429); assert.equal((await enter('198.51.100.1, 203.0.113.9')).status, 429, 'a claimed address does not help');
    const other = await enter('198.51.100.1'); assert.equal(other.status, 101, 'others still get in'); for (let i = 0; i < 14; i++) assert.equal((await enter()).status, 101, 'the person at this computer is not limited');
    for (const c of l.slice(0, 4)) c.say({ k: 'host', map: 0 }); await until(() => l[3].t.includes('games from your network'), 'the refusal of a fourth game'); assert.equal(p.rooms.size, 3); other.say({ k: 'host', map: 0 }); await until(() => p.rooms.size === 4, 'the game of somebody else');
    l[3].say({ k: 'join', id: 4 }); await until(() => p.rooms.get(4).seats[1].u, 'a seat in the game of somebody else'); l[0].say({ k: 'leave' }); await until(() => p.rooms.size === 3, 'one game less'); l[4].say({ k: 'host', map: 0 }); await until(() => p.rooms.size === 4, 'its place is free again');
    l[11].k.write(Buffer.from([136, 128, 0, 0, 0, 0])); /* goodbye, as a browser says it */ await until(() => p.conns.size === all.length - 1, 'one connection less'); assert.equal((await enter('203.0.113.9')).status, 101, 'and that place too');
  } finally { p.stop(); for (const c of all) c.k.destroy(); s.close(); s.closeAllConnections(); }
});
test('whom a connection counts for', () => {
  const v = (remoteAddress, f) => visitor({ socket: { remoteAddress }, headers: f === undefined ? {} : { 'x-forwarded-for': f } });
  assert.equal(v('127.0.0.1'), null); assert.equal(v('::1'), null); assert.equal(v('::ffff:127.0.0.1'), null); assert.equal(v('127.0.0.1', 'nonsense'), null); assert.equal(visitor({ socket: { remoteAddress: '127.0.0.1' }, headers: { via: '1.1 x' } }), null);
  assert.equal(v('127.0.0.1', '203.0.113.9'), '203.0.113.9'); assert.equal(v('127.0.0.1', '1.2.3.4, 203.0.113.9'), '203.0.113.9'); assert.equal(v(undefined, '1.2.3.4, 203.0.113.9'), '203.0.113.9', 'through a file there is no address'); assert.equal(v(undefined), null); assert.equal(v('192.168.1.7'), '192.168.1.7'); assert.equal(v('::ffff:192.168.1.7'), '192.168.1.7'); assert.equal(v('192.168.1.7', '1.2.3.4'), '192.168.1.7', 'somebody who calls directly cannot name another address');
  const home = v('127.0.0.1', '2001:db8:1:2::1'); assert.equal(home, '2001:db8:1:2::/64'); for (const a of ['2001:db8:1:2:aaaa:bbbb:cccc:dddd', '2001:0DB8:0001:0002::5', '2001:db8:1:2:0:0:0:9']) assert.equal(v('::1', a), home, a); assert.notEqual(v('::1', '2001:db8:1:3::1'), home); assert.equal(v('::1', '2001:db8::1'), '2001:db8:0:0::/64');
});
