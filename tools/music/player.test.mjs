// node --test tools/music/player.test.mjs — drives src/audio/music.js with a fake AudioContext on a virtual clock.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Music } from '../../src/audio/music.js';
const index = JSON.parse(fs.readFileSync(new URL('../../public/audio/music/index.json', import.meta.url))), near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
class Param { constructor(v) { this.value = v; this.ev = []; } cancelScheduledValues(t) { this.ev = this.ev.filter((e) => e.t < t); } setValueAtTime(v, t) { this.ev.push({ t, v }); } linearRampToValueAtTime(v, t) { this.ev.push({ t, v, r: 1 }); }
  at(t) { let v = this.value, p = null; for (const e of this.ev) { if (e.t > t) { if (e.r && p) return p.v + (e.v - p.v) * (t - p.t) / (e.t - p.t); break; } v = e.v; p = e; } return v; } }
function world(fail = () => false) {
  const W = { now: 0, timers: [], src: [], id: 0, urls: [] }, node = (o = {}) => ({ outs: new Set(), connect(n) { this.outs.add(n); }, disconnect() { this.outs.clear(); this.off = true; }, ...o });
  W.c = { state: 'running', sampleRate: 48000, get currentTime() { return W.now; }, createGain: () => node({ gain: new Param(1) }), createBufferSource: () => { const s = node({ start(t, o, d) { Object.assign(s, { t, o, d, end: t + d, url: s.buffer.url }); W.src.push(s); }, stop(t) { s.end = Math.min(s.end, t); s.stopped = true; } }); return s; }, decodeAudioData: async (b) => ({ url: b.url }) };
  globalThis.fetch = async (u) => { W.urls.push(u); if (fail(u)) return { ok: false, status: 404 }; return { ok: true, json: async () => index, arrayBuffer: async () => ({ url: u }) }; };
  globalThis.setInterval = (f, ms) => (W.timers.push({ id: ++W.id, f, t: W.now + ms / 1000, ms: ms / 1000 }), W.id); globalThis.setTimeout = (f, ms) => (W.timers.push({ id: ++W.id, f, t: W.now + ms / 1000 }), W.id); globalThis.clearInterval = (i) => { W.timers = W.timers.filter((x) => x.id !== i); };
  const flush = async () => { for (let i = 0; i < 30; i++) await null; };
  W.run = async (sec, each) => { const to = W.now + sec; while (W.now < to) { W.now += .05; for (const x of [...W.timers]) if (x.t <= W.now && W.timers.includes(x)) { if (x.ms) x.t += x.ms; else W.timers = W.timers.filter((y) => y !== x); x.f(); } for (const s of W.src) if (!s.done && s.end <= W.now) { s.done = true; s.onended?.(); } await flush(); each?.(); } };
  W.live = () => W.src.filter((s) => !s.done && s.buffer); W.flush = flush; return W;
}
const parse = (s) => s.url.match(/music\/(\w+)-(\w+)-(\d+)\.m4a/).slice(1), gainOf = (s) => [...s.outs][0].gain;
test('stems start together, chunks join without a gap and memory stays at two chunks', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}), seen = new Map(); await m.play('match'); await W.flush(); let max = 0; const gains = new Map();
  await W.run(420, () => { max = Math.max(max, W.live().length); for (const s of W.src) if (!seen.has(s)) { seen.set(s, parse(s)); gains.set(s, gainOf(s)); } });
  const groups = {}; for (const [s, [n, stem, k]] of seen) (groups[n + k + '@' + s.t.toFixed(4)] ??= []).push([s, stem]);
  for (const [k, g] of Object.entries(groups)) { const n = k.match(/^[a-z]+/)[0]; assert.equal(g.length, index.tracks[n].stems.length, 'all stems of ' + k); for (const [s] of g) assert.ok(s.t === g[0][0].t && s.o === g[0][0].o && s.d === g[0][0].d); }
  let joins = 0; for (const [s, [n, stem, k]] of seen) { const p = [...seen].find(([q, [a, b, c]]) => a === n && b === stem && +c === +k - 1 && near(q.end, s.t + index.xf, 1e-3)); if (+k === 0) continue; assert.ok(p, `no predecessor for ${n}-${stem}-${k}`); joins++; for (const f of [0, .3, .5, .9]) { const t = s.t + f * index.xf; assert.ok(near(gains.get(s).at(t) + gains.get(p[0]).at(t), 1, 1e-6), 'crossfade sums to one'); } }
  assert.ok(joins >= 18, 'joins checked: ' + joins); assert.ok(max <= 9, 'decoded buffers alive: ' + max);
});
test('no immediate repeat, calm piece never opens a match', async () => {
  for (let r = 0; r < 5; r++) { const W = world(), m = new Music(W.c, W.c.createGain(), {}); const L = []; m.play('match'); await W.flush(); await W.run(1); L.push(m.last); m.onTrack = () => L.push(m.last); await W.run(1100); assert.notEqual(L[0], 'supply'); assert.ok(L.length >= 6, L.join()); for (let i = 1; i < L.length; i++) assert.notEqual(L[i], L[i - 1], L.join()); }
});
test('layers follow the fight and move on bar lines', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); await W.run(10); const d = m.deck, g = d.stems.guitar.g.gain; assert.ok(near(g.value, .16)); m.intensity = .6; await W.run(.3); const L = d.stems.guitar; assert.equal(L.v1, 1); assert.ok(near((L.b - d.t0) / d.bar, Math.round((L.b - d.t0) / d.bar), 1e-6), 'ramp ends on a downbeat'); assert.ok(L.b - W.now <= d.bar + .1); await W.run(4); assert.ok(near(g.at(W.now), 1));
  m.intensity = 0; await W.run(5); assert.ok(near(g.at(W.now), 1), 'holds through a short lull'); await W.run(20); assert.ok(near(g.at(W.now), .16), 'back to lean: ' + g.at(W.now));
});
test('a battle during the calm piece cuts to a combat riff on a bar line', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); m.halt(.1); m.start('supply', W.now + .2, 0); m.iv = setInterval(() => m.tick(), 200); await W.run(30); const d = m.deck; assert.equal(d.name, 'supply'); m.intensity = .8; await W.run(9); assert.notEqual(m.deck.name, 'supply'); const e = m.deck, s = W.src.find((q) => parse(q)[0] === e.name && q.t > 20), n = (s.t - d.t0) / d.bar; assert.ok(near(n, Math.round(n), 1e-4), 'enters on a bar of the old track'); assert.ok(near(s.o - index.pre, (index.tracks[e.name].hot - index.tracks[e.name].cuts[+parse(s)[2]]) * e.bar, 1e-4), 'enters at its riff'); assert.ok(near(e.stems.guitar.g.gain.at(W.now), 1));
});
test('stop is final and a missing file does not loop forever', async () => {
  let W = world(), m = new Music(W.c, W.c.createGain(), {}); m.play('menu'); await W.flush(); await W.run(5); m.play('menu'); assert.equal(m.decks.size, 1); m.stop(); await W.run(4); assert.equal(m.decks.size, 0); assert.equal(W.live().length, 0); assert.equal(W.timers.length, 0); m.play('match'); m.stop(); await W.run(3); assert.equal(m.decks.size, 0);
  const warn = console.warn; console.warn = () => {}; W = world((u) => u.endsWith('.m4a')); m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); await W.run(60); assert.ok(W.urls.length < 40, 'requests: ' + W.urls.length); assert.equal(m.decks.size, 0); console.warn = warn;
});
test('one dropped request per file does not interrupt the music', async () => {
  const seen = new Set(), W = world((u) => u.endsWith('.m4a') && !seen.has(u) && !!seen.add(u)), m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); await W.run(60); const d = m.deck, n = W.src.filter((s) => s.url.includes('/' + d.name + '-'));
  assert.equal(m.decks.size, 1); assert.equal(m.fails, 0); assert.ok(n.length >= 2 * d.T.stems.length); assert.ok(W.src.every((s) => s.url.includes('/' + d.name + '-')), 'still the first track');
});
