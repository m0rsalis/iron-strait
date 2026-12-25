// All sound: positional effects, ambience, radio voices and the generative score.
import { heightAt } from '../sim/map.js';
import { WEAPONS } from '../sim/data.js';
import { Music } from './music.js';
const BASE = 'audio/';
const NAMES = ['rifle1', 'rifle2', 'rifle3', 'sniper', 'mg1', 'mg2', 'mg3', 'auto', 'flak', 'cannon1', 'cannon2', 'howitzer', 'far', 'launch', 'rocket', 'blastoff', 'boom1', 'boom2', 'boom3', 'boom4', 'boomfar', 'mega', 'debris', 'collapse', 'siren', 'jet', 'thunder', 'click', 'static', 'track', 'engine', 'waves', 'wind', 'birds'];
const pick = (a) => a[(Math.random() * a.length) | 0];
// voice line priority: higher interrupts the queue order, same line is not repeated within `gap` seconds
const ANN = { warn: [9, 3], base: [8, 14], enemydown: [7, 2], win: [9, 1], lose: [9, 1], lowpow: [6, 25], trucks: [6, 18], funds: [5, 9], done: [4, .5], unit: [3, 2.5], lost: [2, 6], blost: [5, 4], capture: [5, 1], noplace: [5, 1.5], newopt: [2, 3] };

export class Audio {
  constructor(opts) { this.o = opts; this.buf = {}; this.vbuf = {}; this.last = {}; this.live = 0; this.queue = []; this.busy = 0; this.fac = 0; this.entT = new Map(); this.loops = {}; this.heat = 0; this.vx = this.vz = 0; this.vd = 118; }
  // must be called from a click or key press
  start() {
    if (this.c) { this.c.resume(); return this.ready; }
    const c = this.c = new AudioContext({ latencyHint: 'interactive' }); const g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2; comp.connect(c.destination);
    this.master = g(1, comp); this.sfx = g(1, this.master); this.amb = g(1, this.master); this.mus = g(1, this.master); this.vox = g(1, this.master); this.ui = g(1, this.master);
    // radio colour for voices: narrow band plus light clipping
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3100; const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1500; pk.gain.value = 7; pk.Q.value = .9;
    const sh = c.createWaveShaper(), cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 3.2) * .62; } sh.curve = cv; hp.connect(lp); lp.connect(pk); pk.connect(sh); sh.connect(this.vox); this.radio = hp;
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb;
    this.music = new Music(c, this.mus, nb); this.apply();
    this.ready = Promise.all(NAMES.map((n) => this.load(BASE + n + '.m4a').then((b) => { this.buf[n] = b; }))).catch((e) => console.error('audio', e)); return this.ready;
  }
  async load(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return this.c.decodeAudioData(await r.arrayBuffer()); }
  apply() { if (!this.c) return; const o = this.o, t = this.c.currentTime; const s = (n, v) => n.gain.setTargetAtTime(v, t, .05); s(this.master, o.mute ? 0 : 1); s(this.sfx, o.sfx * .9); s(this.amb, o.sfx * .55); s(this.ui, o.sfx * .7); s(this.mus, o.music * .5); s(this.vox, o.voice * 1.1); }
  view(x, z, d, map) { this.vx = x; this.vz = z; this.vd = d; this.map = map; }
  play(n, o = {}) {
    const b = this.buf[n]; if (!b || this.live > 46) return; const c = this.c, now = c.currentTime; const gap = o.gap ?? .045; if (now - (this.last[n] || -9) < gap) return; let v = o.vol ?? 1, pan = 0, lp = 0;
    if (o.x != null) { const dx = o.x - this.vx, dz = o.z - this.vz, dist = Math.hypot(dx, dz), R = o.reach || 95; const k = 1 - dist / R; if (k <= 0) return; v *= k * k * (1.25 - Math.min(.5, this.vd / 400)); pan = Math.max(-.85, Math.min(.85, (dx - dz) * .7071 / 60)); lp = dist > 45 ? 9000 - Math.min(7600, (dist - 45) * 110) : 0; }
    if (v < .012) return; this.last[n] = now; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * (o.vary ?? .08)); const g = c.createGain(); g.gain.value = v; let t = s; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; t.connect(f); t = f; } t.connect(g);
    if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(o.bus || this.sfx); } else g.connect(o.bus || this.sfx); s.start(now + (o.delay || 0)); this.live++; s.onended = () => { this.live--; }; return s;
  }
  click(v = .5, rate = 1) { if (this.c) this.play('click', { vol: v, rate, bus: this.ui, vary: .05, gap: .02 }); }
  // ---- voices ----
  async say(k, unit) {
    if (!this.c || this.o.voice <= 0) return; const now = this.c.currentTime; const [pr, gap] = unit ? [1, .0] : ANN[k] || [4, 1]; if (now - (this.last['v' + k] || -99) < gap) return; if (unit && (this.busy > now || this.queue.length)) return; if (this.queue.length > 3 && pr < 5) return;
    this.last['v' + k] = now; const key = k + '_' + this.fac; try { this.vbuf[key] ||= this.load(BASE + 'v/' + key + '.m4a'); const b = await this.vbuf[key]; this.queue.push({ b, pr, t: now, unit }); this.queue.sort((a, q) => q.pr - a.pr); this.pump(); } catch (e) { delete this.vbuf[key]; console.warn(e); }
  }
  pump() {
    const c = this.c, now = c.currentTime; if (this.busy > now || !this.queue.length) return; const q = this.queue.shift(); if (now - q.t > 7) return this.pump(); const s = c.createBufferSource(); s.buffer = q.b; s.playbackRate.value = this.fac ? (q.unit ? .84 : .95) : 1; s.connect(this.radio); s.start(now + .04); const d = q.b.duration / s.playbackRate.value; this.busy = now + d + .12;
    const st = c.createBufferSource(); st.buffer = this.buf.static || this.noise; const g = c.createGain(); g.gain.value = .05; st.connect(g); g.connect(this.vox); st.start(now, 0, .08); const g2 = c.createGain(); g2.gain.value = .07; const s2 = c.createBufferSource(); s2.buffer = st.buffer; s2.connect(g2); g2.connect(this.vox); s2.start(now + d + .04, .2, .07);
    const m = this.mus.gain; m.cancelScheduledValues(now); m.setTargetAtTime(this.o.music * .28, now, .08); m.setTargetAtTime(this.o.music * .5, now + d, .4); setTimeout(() => this.pump(), (d + .15) * 1000);
  }
  ack(u, kind) { const p = u.type === 'truck' ? 't' : u.type === 'eng' ? (kind === 's' ? 'e' : 'i') : u.d.cls === 'inf' ? 'i' : u.d.cls === 'air' ? 'a' : 'v'; const n = { i: { s: 3, m: 3, a: 2 }, v: { s: 3, m: 3, a: 2 }, a: { s: 1, m: 1, a: 1 }, t: { s: 1, m: 1, a: 1 }, e: { s: 1 } }[p][kind] || 1; if (p === 't' && kind === 'a') kind = 'm'; this.say(p + '_' + kind + (1 + (Math.random() * n | 0)), true); }
  // ---- world events ----
  event(o, vis) {
    if (!this.c) return; const at = (x, z, e = {}) => ({ x, z, ...e });
    switch (o.t) {
      case 'fire': { const e = o.e; if (!vis(e)) return; this.heat = Math.min(1, this.heat + .02); const w = WEAPONS[o.w].snd, now = this.c.currentTime; const lt = this.entT.get(e.id) || 0; const P = (n, x) => this.play(n, at(e.x, e.z, x));
        if (w === 'rifle') P(pick(['rifle1', 'rifle2', 'rifle3']), { vol: .38, vary: .16 }); else if (w === 'sniper') P('sniper', { vol: .7 }); else if (w === 'cannon') P(pick(['cannon1', 'cannon2']), { vol: .85, vary: .14, reach: 130 }); else if (w === 'howitzer') P('howitzer', { vol: .95, reach: 170, rate: .85 });
        else if (w === 'launch') P('launch', { vol: .6 }); else if (w === 'rocket') P('rocket', { vol: .6, reach: 150, rate: .8 }); else if (now - lt > .5) { this.entT.set(e.id, now); if (w === 'mg') P(pick(['mg1', 'mg2', 'mg3']), { vol: .42 }); else if (w === 'auto') P('auto', { vol: .7, rate: .8 }); else if (w === 'flak') P('flak', { vol: .7, rate: 1.1 }); } break; }
      case 'blast': { this.heat = Math.min(1, this.heat + .05); if (o.w === 'missile') { this.play('mega', { vol: 1.3 }); return; } if (o.direct) return this.play('boom2', at(o.x, o.z, { vol: .4, rate: 1.3 })); const big = o.w === 'bomb' || o.w === 'c4' || o.w === 'how' || o.w === 'mlrs'; this.play(big ? pick(['boom4', 'boom3', 'boom1']) : 'boom2', at(o.x, o.z, { vol: big ? 1 : .55, rate: big ? .9 : 1.1, reach: big ? 190 : 100, gap: .09 })); break; }
      case 'die': { const e = o.e; if (!vis(e)) return; if (e.kind === 'b') { this.play('boom4', at(e.x, e.z, { vol: 1.1, rate: .8, reach: 200 })); this.play('collapse', at(e.x, e.z, { vol: 1, delay: .35, reach: 150 })); } else if (e.d.cls !== 'inf') { this.play(pick(['boom1', 'boom3']), at(e.x, e.z, { vol: .8, reach: 150 })); this.play('debris', at(e.x, e.z, { vol: .5, delay: .4 })); } break; }
      case 'placed': if (!o.instant && vis(o.e)) this.play('debris', at(o.e.x, o.e.z, { vol: .6, rate: .8 })); break;
      case 'sold': if (vis(o.e)) this.play('collapse', at(o.e.x, o.e.z, { vol: .5, rate: 1.3 })); break;
      case 'launch': this.play('siren', { vol: .55, gap: 8 }); this.play('blastoff', at(o.e.x, o.e.z, { vol: 1.1, reach: 400 })); break;
      case 'power': if (o.k === 'strike') this.play('jet', at(o.x, o.z, { vol: 1.1, reach: 260, rate: 1.15 })); else if (o.k === 'recon') this.play('jet', at(o.x, o.z, { vol: .6, reach: 260, rate: 1.3 })); else if (o.k === 'para') this.play('jet', at(o.x, o.z, { vol: .8, reach: 260, rate: .7 })); break;
      case 'fell': this.play('debris', at(o.x, o.z, { vol: .25, rate: .6, gap: .4 })); break;
    }
  }
  // ---- loops ----
  loop(k, buf, bus, rate = 1) { if (this.loops[k] || !buf) return this.loops[k]; const c = this.c, s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(bus); s.start(0, Math.random() * buf.duration); return (this.loops[k] = { s, f, g }); }
  thunder(delay, k) { if (this.c) this.play('thunder', { vol: .35 + k * .65, rate: .75 + k * .3, delay, bus: this.amb, gap: 3 }); }
  setLoop(k, v, tc = .3) { const l = this.loops[k]; if (l) l.g.gain.setTargetAtTime(v, this.c.currentTime, tc); }
  begin(theme, fac) { this.theme = theme; this.fac = fac; this.queue.length = 0; this.entT.clear(); this.heat = 0; }
  update(dt, world, engine) {
    if (!this.c || !world) return; this.view(engine.focus.x, engine.focus.z, engine.dist, world.map); this.heat = Math.max(0, this.heat - dt * .035); this.music.intensity = this.heat; this.ut = (this.ut || 0) + dt; if (this.ut < .15) return; this.ut = 0; const b = this.buf; if (!b.wind) return; const z = 1.3 - this.vd / 260;
    let tr = 0, en = 0, he = 0; for (const u of world.units) { if (!u.shown || u.inside) continue; const d = Math.hypot(u.x - this.vx, u.z - this.vz); if (d > 75) continue; const k = (1 - d / 75) ** 2; if (u.d.alt) he += k; else if (u.d.cls === 'veh' && u.moving) { if (u.d.loc === 'track') tr += k; else en += k; } }
    this.loop('track', b.track, this.sfx, .9); this.loop('engine', b.engine, this.sfx, 1.2); this.setLoop('track', Math.min(.5, Math.sqrt(tr) * .3) * z); this.setLoop('engine', Math.min(.35, Math.sqrt(en) * .24) * z);
    if (!this.loops.heli) { const l = this.loop('heli', this.noise, this.sfx, .5); l.f.frequency.value = 340; const lfo = this.c.createOscillator(), am = this.c.createGain(), dep = this.c.createGain(); lfo.type = 'sawtooth'; lfo.frequency.value = 17; dep.gain.value = .6; am.gain.value = .5; lfo.connect(dep); dep.connect(am.gain); l.f.disconnect(); l.f.connect(am); am.connect(l.g); lfo.start(); } this.setLoop('heli', Math.min(1.1, Math.sqrt(he) * .8) * z);
    let wet = 0; for (let i = 0; i < 12; i++) { const a = i * .5236; for (const r of [18, 40]) if (heightAt(world.map.H, this.vx + Math.cos(a) * r, this.vz + Math.sin(a) * r) < .2) wet += r === 18 ? 1 : .6; } const T = this.theme; this.loop('waves', b.waves, this.amb); this.loop('wind', b.wind, this.amb); this.setLoop('waves', Math.min(.9, wet / 11) * z, .8); this.setLoop('wind', ({ summer: .10, dusk: .22, winter: .5, rain: .2 })[T] * (.7 + this.vd / 300), .8);
    this.loop('birds', b.birds, this.amb); this.setLoop('birds', T === 'summer' ? .2 * (1 - this.heat) : T === 'dusk' ? .16 * (1 - this.heat) : 0, 1.5); const rn = this.loop('rain', this.noise, this.amb, .9); rn.f.type = 'highpass'; rn.f.frequency.value = 1400; this.setLoop('rain', T === 'rain' ? .12 : T === 'summer' ? .05 : 0, 1);
  }
  quiet() { if (!this.c) return; for (const k in this.loops) this.setLoop(k, 0, .4); this.queue.length = 0; }
}
