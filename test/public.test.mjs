// The server on the internet: it stands behind a proxy on the same computer, so everybody's connection seems to come from here.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { spawn } from 'node:child_process'; import { simver } from '../server/simver.mjs';
const until = async (f, what) => { const e = Date.now() + 15000; while (!f()) { if (Date.now() > e) throw new Error('waited in vain for ' + what); await new Promise((r) => setTimeout(r, 10)); } };
const run = (port, ...args) => { const c = spawn(process.execPath, ['tools/serve.mjs', ...args], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] }), s = { c, out: '', code: null }; c.stdout.on('data', (d) => { s.out += d; }); c.stderr.on('data', (d) => { s.out += d; }); c.on('exit', (n) => { s.code = n; }); return s; };
// says what the lines are and gives back the answers: the status if refused, else every message that came
const talk = (port, host, more, ...say) => new Promise((ok) => {
  const q = http.request({ host: '127.0.0.1', port, path: '/play', headers: { host, origin: 'https://' + host, connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-version': '13', 'sec-websocket-key': Buffer.alloc(16).toString('base64'), ...more } }, (r) => { r.resume(); ok(r.statusCode); }); q.on('error', () => ok(0));
  q.on('upgrade', (r, k) => { let t = ''; k.on('data', (d) => { t += d.toString('latin1'); }); k.on('error', () => {}); for (const m of say) { const d = Buffer.from(JSON.stringify(m)); k.write(Buffer.concat([Buffer.from([129, 128 | d.length, 0, 0, 0, 0]), d])); } setTimeout(() => { k.destroy(); ok(t); }, 300); }); q.end();
});
const hello = { k: 'hello', v: simver(), name: 'Eve' }, open = { k: 'lan', on: true }, PROXY = { 'x-forwarded-for': '203.0.113.9' };
test('on the internet nobody gets the switch for the local network, and only the given name is answered', async () => {
  const s = run(5197, '--public', '--host', 'play.example.test'); try { await until(() => /running/.test(s.out), 'the server');
    for (const h of [PROXY, {}]) { const t = await talk(5197, 'play.example.test', h, hello, open); assert.match(String(t), /"k":"hi"/); assert.match(t, /"can":false/); assert.doesNotMatch(t, /"on":true/); }
    assert.equal(await talk(5197, 'localhost:5197', {}, hello), 403); assert.equal(await talk(5197, 'evil.example', {}, hello), 403); assert.doesNotMatch(s.out, /Open to other computers/);
    const twin = run(5197, '--public', '--host', 'play.example.test'); await until(() => twin.code !== null, 'the refusal of a taken port'); assert.equal(twin.code, 1);
  } finally { s.c.kill(); }
});
test('without --public a forwarded visitor is still not taken for the person at this computer', async () => {
  const s = run(5198, '--no-open', '--host', 'play.example.test'); try { await until(() => /localhost:\d+/.test(s.out), 'the server'); const port = +/localhost:(\d+)/.exec(s.out)[1];
    const far = await talk(port, 'play.example.test', PROXY, hello, open); assert.match(String(far), /"can":false/); assert.doesNotMatch(far, /"on":true/); assert.doesNotMatch(s.out, /Open to other computers/);
    assert.match(String(await talk(port, 'localhost:' + port, { origin: 'http://localhost:' + port }, hello)), /"can":true/, 'the person at this computer keeps it');
  } finally { s.c.kill(); }
});
test('--public does not start without a proper name', async () => { for (const a of [['--public'], ['--public', '--host', 'https://x.test/'], ['--public', '--host', 'x.test', '--lan']]) { const s = run(5199, ...a); await until(() => s.code !== null, 'the end'); assert.equal(s.code, 1, a.join(' ')); assert.match(s.out, /--public needs/); } });
