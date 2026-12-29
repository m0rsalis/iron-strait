// node --test tools/music/player.test.mjs — drives src/audio/music.js with a fake AudioContext on a virtual clock.
import test, { beforeEach } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Music, PLAY } from '../../src/audio/music.js';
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
// The player draws its pieces by lot. Here the lot falls the same way in every run, or a test that waits for every piece to come up fails now and then without a fault. SEED tries another one.
let lot = 0; const draw = () => { lot = lot + 0x6D2B79F5 | 0; let t = Math.imul(lot ^ lot >>> 15, 1 | lot); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
Math.random = draw; beforeEach(() => { lot = +(process.env.SEED || 1); });
test('stems start together, chunks join without a gap and memory stays at two chunks', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}), seen = new Map(); await m.play('match'); await W.flush(); let max = 0; const gains = new Map();
  await W.run(420, () => { max = Math.max(max, W.live().length); for (const s of W.src) if (!seen.has(s)) { seen.set(s, parse(s)); gains.set(s, gainOf(s)); } });
  const groups = {}; for (const [s, [n, stem, k]] of seen) (groups[n + k + '@' + s.t.toFixed(4)] ??= []).push([s, stem]);
  for (const [k, g] of Object.entries(groups)) { const n = k.match(/^[a-z]+/)[0]; assert.equal(g.length, index.tracks[n].stems.length, 'all stems of ' + k); for (const [s] of g) assert.ok(s.t === g[0][0].t && s.o === g[0][0].o && s.d === g[0][0].d); }
  let joins = 0; for (const [s, [n, stem, k]] of seen) { const p = [...seen].find(([q, [a, b, c]]) => a === n && b === stem && +c === +k - 1 && near(q.end, s.t + index.xf, 1e-3)); if (+k === 0 || (!p && Object.values(PLAY).some((P) => P.n === n && P.from >= index.tracks[n].cuts[k] && P.from < index.tracks[n].cuts[+k + 1]))) continue; assert.ok(p, `no predecessor for ${n}-${stem}-${k}`); joins++; for (const f of [0, .3, .5, .9]) { const t = s.t + f * index.xf; assert.ok(near(gains.get(s).at(t) + gains.get(p[0]).at(t), 1, 1e-6), 'crossfade sums to one'); } }
  assert.ok(joins >= 18, 'joins checked: ' + joins); assert.ok(max <= 9, 'decoded buffers alive: ' + max);
});
test('no immediate repeat, calm piece never opens a match', async () => {
  for (let r = 0; r < 5; r++) { const W = world(), m = new Music(W.c, W.c.createGain(), {}); const L = []; m.play('match'); await W.flush(); await W.run(1); L.push(m.last); m.onTrack = () => L.push(m.last); await W.run(1100); assert.ok(!PLAY[L[0]].calm); assert.ok(L.length >= 11, L.join()); for (let i = 1; i < L.length; i++) assert.notEqual(PLAY[L[i]].n, PLAY[L[i - 1]].n, L.join()); }
});
test('every piece comes round, none longer than 97 s, and a half ends before the next piece begins', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}), L = [], all = Object.keys(PLAY).filter((k) => !PLAY[k].menu); m.play('match'); await W.flush(); await W.run(.3); let old = m.deck; L.push(old.name); let gaps = 0;
  await W.run(5200, () => { const d = m.deck; if (d === old) return; const o = old; old = d; L.push(d.name); if (PLAY[o.name].to) { gaps++; const t = Math.max(d.t0 + d.from * d.bar, W.now); assert.ok(o.gain.gain.at(t - .05) < .15, o.name + ' still sounds: ' + o.gain.gain.at(t - .05)); assert.ok(o.gain.gain.at(o.end) > .99, 'full until its last bar is over'); assert.ok(t - o.end < 5, 'pause'); } });
  assert.ok(gaps >= 3, 'halves seen: ' + gaps); assert.deepEqual([...new Set(L)].sort(), all.sort()); for (const k of all) { const T = index.tracks[PLAY[k].n]; assert.ok(((PLAY[k].to || T.bars) - (PLAY[k].from || 0)) * 240 / T.bpm < 97, k); } assert.equal(fs.readdirSync(new URL('../../public/audio/music', import.meta.url)).filter((f) => f.endsWith('.m4a')).length, Object.values(index.tracks).reduce((n, T) => n + T.stems.length * (T.cuts.length - 1), 0));
});
test('a fair shuffle that remembers: most others are heard first, across matches as well, and no match opens like the last ones', async () => {
  const kept = new Map(), mem = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }, L = [], opens = []; let least = 99;
  for (let r = 0; r < 24; r++) { const W = world(), m = new Music(W.c, W.c.createGain(), {}); m.mem = mem; m.onTrack = () => L.push(m.last); const at = L.length; m.play('match'); await W.flush(); await W.run(1); m.intensity = r % 2 ? .6 : 0; await W.run(150 + r % 5 * 90); opens.push(L[at]); m.stop(); }
  const loud = Object.keys(PLAY).filter((k) => !PLAY[k].calm && !PLAY[k].menu); assert.ok(L.length > 60, L.length); const N = L.filter((k) => !PLAY[k].calm);
  for (let i = 0; i < N.length; i++) { const j = N.lastIndexOf(N[i], i - 1); if (i && j >= 0) least = Math.min(least, new Set(N.slice(j + 1, i)).size); } assert.ok(least >= loud.length / 2, `one came again after ${least} of ${loud.length - 1} others`); assert.equal(new Set(N).size, loud.length, 'all of them heard');
  for (let i = 1; i < opens.length; i++) assert.ok(!opens.slice(Math.max(0, i - 4), i).includes(opens[i]), 'opens alike: ' + opens.slice(i - 4, i + 1)); assert.ok(new Set(opens).size >= 8, opens.join());
  kept.set('iron-strait-heard', '{"heard":["gone","able"],"opened":7}'); const W = world(), m = new Music(W.c, W.c.createGain(), {}); m.mem = mem; m.play('match'); await W.flush(); await W.run(1); assert.ok(PLAY[m.last], 'a broken note does no harm');
});
test('layers follow the fight and move on bar lines', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); await W.run(10); const d = m.deck, g = d.stems.guitar.g.gain; assert.ok(near(g.value, .16)); m.intensity = .6; await W.run(.3); const L = d.stems.guitar; assert.equal(L.v1, 1); assert.ok(near((L.b - d.t0) / d.bar, Math.round((L.b - d.t0) / d.bar), 1e-6), 'ramp ends on a downbeat'); assert.ok(L.b - W.now <= d.bar + .1); await W.run(4); assert.ok(near(g.at(W.now), 1));
  m.intensity = 0; await W.run(5); assert.ok(near(g.at(W.now), 1), 'holds through a short lull'); await W.run(20); assert.ok(near(g.at(W.now), .16), 'back to lean: ' + g.at(W.now));
});
test('a battle during the calm piece cuts to a combat riff on a bar line', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); m.halt(.1); m.start('supply', W.now + .2, 0); m.iv = setInterval(() => m.tick(), 200); await W.run(30); const d = m.deck; assert.equal(d.name, 'supply'); m.intensity = .8; await W.run(9); assert.notEqual(m.deck.name, 'supply'); const e = m.deck, s = W.src.find((q) => parse(q)[0] === e.n && q.t > 20), n = (s.t - d.t0) / d.bar; assert.ok(near(n, Math.round(n), 1e-4), 'enters on a bar of the old track'); assert.ok(near(s.o - index.pre, (e.from - e.T.cuts[+parse(s)[2]]) * e.bar, 1e-4), 'enters at its riff'); assert.ok(near(e.stems.guitar.g.gain.at(W.now), 1));
});
test('stop is final and a missing file does not loop forever', async () => {
  let W = world(), m = new Music(W.c, W.c.createGain(), {}); m.play('menu'); await W.flush(); await W.run(5); m.play('menu'); assert.equal(m.decks.size, 1); m.stop(); await W.run(4); assert.equal(m.decks.size, 0); assert.equal(W.live().length, 0); assert.equal(W.timers.length, 0); m.play('match'); m.stop(); await W.run(3); assert.equal(m.decks.size, 0);
  const warn = console.warn; console.warn = () => {}; W = world((u) => u.endsWith('.m4a')); m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); await W.run(60); assert.ok(W.urls.length < 40, 'requests: ' + W.urls.length); assert.equal(m.decks.size, 0); console.warn = warn;
});
test('one dropped request per file does not interrupt the music', async () => {
  const seen = new Set(), W = world((u) => u.endsWith('.m4a') && !seen.has(u) && !!seen.add(u)), m = new Music(W.c, W.c.createGain(), {}); m.play('match'); await W.flush(); await W.run(60); const d = m.deck, n = W.src.filter((s) => s.url.includes('/' + d.n + '-'));
  assert.equal(m.decks.size, 1); assert.equal(m.fails, 0); assert.ok(n.length >= 2 * d.T.stems.length); assert.ok(W.src.every((s) => s.url.includes('/' + d.n + '-')), 'still the first track');
});
test('before the first click one chunk is made ready and waits; then it sounds at once', async () => {
  const W = world(); let held = true, base = 0; const c = { __proto__: W.c, get state() { return held ? 'suspended' : 'running'; }, get currentTime() { return held ? 0 : W.now - base; } }, m = new Music(c, c.createGain(), {});
  await m.play('menu'); await W.flush(); await W.run(20); const got = () => W.urls.filter((u) => /menu-full/.test(u)).length; assert.equal(got(), 1, 'chunks fetched while waiting'); assert.equal(W.src.length, 1); assert.ok(W.src[0].t < .3, 'starts at ' + W.src[0].t); assert.match(W.src[0].url, /menu-full-3/, 'straight into the riff');
  base = W.now; held = false; await W.run(18); assert.equal(got(), 2, 'the next chunk follows'); m.stop();
});
test('the menu opens with its theme and goes on to other tracks, in the full mix and never calm', async () => {
  const W = world(), m = new Music(W.c, W.c.createGain(), {}), L = []; let still = 0, worst = 0, thin = 0; m.play('menu'); await W.flush(); await W.run(1); L.push(m.last); m.onTrack = () => L.push(m.last);
  await W.run(1500, () => { still = W.live().some((s) => s.t <= W.now) ? 0 : still + .05; worst = Math.max(worst, still); for (const l of Object.values(m.deck?.stems || {})) if (W.now > m.deck.t0 + 12 && l.g.gain.at(W.now) < .9) thin++; });
  assert.equal(L[0], 'menu'); assert.ok(new Set(L.map((k) => PLAY[k].n)).size >= 5, L.join()); assert.ok(L.every((k) => !PLAY[k].calm), L.join()); for (let i = 1; i < L.length; i++) assert.notEqual(PLAY[L[i]].n, PLAY[L[i - 1]].n, L.join()); assert.ok(worst < 6, 'silence of ' + worst.toFixed(1) + ' s'); assert.equal(thin, 0, 'moments in a thin mix');
});
test('the jukebox plays the chosen piece whole, then the next on the list, and can hold, go on, jump and step round', async () => {
  const kept = new Map(), W = world(), m = new Music(W.c, W.c.createGain(), {}); m.mem = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; const list = Object.keys(index.tracks), T = index.tracks.shock, sounds = () => W.live().filter((s) => s.t <= W.now && s.end > W.now).length; assert.equal(m.now(), null);
  await m.play('menu'); await W.run(2); await m.box('shock'); await W.run(5); assert.equal(m.now().n, 'shock'); assert.ok(Math.abs(m.now().at - 4.7) < .3, String(m.now().at)); assert.equal(m.level, 2); assert.equal(W.live().filter((s) => parse(s)[0] !== 'shock').length, 0, 'the theme of the menu has stopped');
  const L = []; m.onTrack = (t) => L.push([t, W.now]); const t0 = W.now; await W.run(T.sec + 5); assert.equal(m.now().n, list[list.indexOf('shock') + 1]); assert.equal(L.length, 1); assert.ok(L[0][1] - t0 > T.sec - 20, 'the whole piece, not the half that a match plays');
  await m.box('able', 10); await W.run(3); const a = m.now().at, bar = 240 / index.tracks.able.bpm; assert.ok(Math.abs(a - 10 * bar - 2.7) < .3, String(a)); m.hold(); await W.run(1); assert.equal(sounds(), 0, 'held'); assert.ok(m.now().held); await W.run(60); assert.equal(m.now().at, a); m.go(); await W.run(1); assert.ok(sounds() > 0); assert.ok(Math.abs(m.now().at - a) < bar + 1, 'goes on where it was'); assert.equal(m.now().held, undefined);
  assert.equal(m.next(1, list.at(-1)), list[0]); assert.equal(m.next(-1, list[0]), list.at(-1)); assert.equal(kept.get('iron-strait-heard')?.includes('shock') ?? false, false, 'what was chosen here does not count as heard in a match');
  m.hold(); m.play('match'); await W.run(2); assert.equal(m.held, null); assert.ok(PLAY[m.last]); assert.ok(sounds() > 0, 'a match has its own music');
});
