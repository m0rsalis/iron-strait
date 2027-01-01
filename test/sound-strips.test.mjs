// A long match makes tens of thousands of sounds. Safari keeps every filter of a sound that was cut off for good, so the game must use a small set again and again.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Audio } from '../src/audio/audio.js';
// a sound system that only counts: what was made, what is connected to what
function rig() {
  const made = {}, live = []; const c = { currentTime: 0, sampleRate: 48000 }; const param = () => ({ value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = (kind) => () => { made[kind] = (made[kind] || 0) + 1; const n = { kind, to: new Set(), connect(o) { this.to.add(o); return o; }, disconnect() { this.to.clear(); } }; for (const k of ['gain', 'frequency', 'Q', 'pan', 'playbackRate']) n[k] = param(); return n; };
  for (const k of ['Gain', 'BiquadFilter', 'StereoPanner']) c['create' + k] = node(k); c.createBufferSource = () => { const s = node('source')(); s.start = (t = 0) => { s.end = t + (s.loop ? 1e9 : s.buffer.duration); live.push(s); }; s.stop = (t) => { s.end = Math.min(s.end, t); }; return s; };
  const a = new Audio({ sfx: 1, music: 1, voice: 1 }); a.c = c; a.send = node('send')(); a.sfx = node('bus')(); a.engB = node('bus')(); const step = (dt) => { c.currentTime += dt; for (let i = live.length; i--;) if (live[i].end <= c.currentTime) live.splice(i, 1)[0].onended?.(); }; return { a, c, made, live, step };
}
test('twenty thousand sounds, most of them cut off, get by with a hundred filters', () => {
  const { a, made, live, step } = rig(), b = { duration: 3 }; let cut = 0; const drop = a.drop; a.drop = function (r) { cut++; return drop.call(this, r); };
  for (let i = 0; i < 4000; i++) { for (let k = 0; k < 5; k++) a.voice(b, .5, { pri: 3, pan: k % 2 ? .3 : null, lp: 2000, send: .2 }); step(.05); }
  assert.ok(cut > 10000, `only ${cut} were cut off, so this proves nothing`); assert.ok(made.BiquadFilter <= 100, `${made.BiquadFilter} filters made`); assert.ok(made.Gain <= 200 && made.StereoPanner <= 100);
  step(10); assert.equal(live.length, 0); assert.equal(a.rack.length, made.BiquadFilter, 'every one is back on the shelf'); assert.equal(new Set(a.rack).size, a.rack.length, 'none is there twice'); for (const q of a.rack) assert.equal(q.g.to.size + q.f.to.size + q.p.to.size, 0, 'and plugged into nothing');
});
test('engines share the same filters', () => {
  const { a, made, step } = rig(); for (const s of ['n_tank', 's_tank', 'turb']) for (const k of ['idle', 'load']) a.buf[s + '_' + k] = { duration: 5 }; for (const k of ['trk_heavy', 'squeal']) a.buf[k] = { duration: 5 }; a.world = { players: [{ faction: 0 }, { faction: 1 }] };
  for (let i = 0; i < 3000; i++) { const u = { id: i, p: i & 1, type: 'tank', d: { cls: 'veh', speed: 8, loc: 'track' }, spd: 0 }, v = a.acquire(u); assert.ok(v, 'the engine has its recordings'); step(.05); a.release(u.id, v); step(.05); }
  assert.ok(made.BiquadFilter <= 60, `${made.BiquadFilter} filters made`); step(10); assert.equal(a.rack.length, made.BiquadFilter);
});
