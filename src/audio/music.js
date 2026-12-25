// Streams the recorded soundtrack (public/audio/music, built by tools/music). Every track is cut into bar-aligned chunks of about 28 s
// and into stems (bed / rhythm / guitar) that start on the same AudioContext time. Only the playing chunk and the next one are decoded.
import { grab } from '../net.js';
const DIR = 'audio/music/', LEVEL = 1.6, AHEAD = 12;           // LEVEL: make-up for the low gain of the music bus in audio.js
const MATCH = ['fulda', 'diesel', 'shock', 'supply'], CALM = 'supply';
// Stem levels for quiet, skirmish and battle. Quiet is a leaner mix of the same band, not a different piece.
const MIX = [{ bed: 1, rhythm: .75, guitar: .16 }, { bed: 1, rhythm: 1, guitar: .66 }, { bed: 1, rhythm: 1, guitar: 1 }];
const UP = [.1, .32], DOWN = [.05, .2], HOLD = 6;              // thresholds on intensity; seconds of calm before a layer leaves
export class Music {
  constructor(c, out, noise) {
    this.c = c; this.noise = noise; this.intensity = 0; this.mode = null; this.deck = null; this.decks = new Set(); this.level = 0; this.gen = 0; this.bag = []; this.last = null; this.fails = 0; this.low = this.hot = 0;
    this.out = c.createGain(); this.out.gain.value = LEVEL; this.out.connect(out);
  }
  get title() { return this.deck ? this.deck.T.title : ''; }
  async play(mode) {
    if (mode === this.mode) return; this.halt(mode === 'match' ? .6 : 1.2); this.mode = mode; const g = ++this.gen; this.level = 0; this.low = this.hot = 0; this.bag = []; this.fails = 0;
    try { this.index ??= await grab(DIR + 'index.json', 'json'); } catch (e) { console.warn('music index', e); if (g === this.gen) this.mode = null; return; }
    if (g !== this.gen) return; this.start(this.pick(true), this.c.currentTime + .15, 0); this.iv = setInterval(() => this.tick(), 200); this.tick();
  }
  stop() { this.gen++; this.halt(.9); this.mode = null; }
  halt(fade) { clearInterval(this.iv); for (const d of this.decks) this.kill(d, this.c.currentTime, fade); this.deck = null; }
  pick(first) {
    if (this.mode === 'menu') return 'menu'; if (first) this.bag = [];
    if (!this.bag.length) this.bag = MATCH.filter((n) => this.index.tracks[n]).map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    // no immediate repeat, and the calm piece neither opens a match nor plays through a fight
    let i = this.bag.findIndex((n) => n !== this.last && !(n === CALM && (first || this.level > 0))); if (i < 0) i = this.bag.findIndex((n) => n !== this.last);
    if (i < 0) { this.bag = MATCH.filter((n) => this.index.tracks[n] && n !== this.last && n !== CALM); i = Math.random() * this.bag.length | 0; } return this.bag.splice(i, 1)[0] || this.last;
  }
  // t0 is when bar `from` sounds; bar 0 lies before it when a track is entered at its riff
  start(name, at, from) {
    const T = this.index.tracks[name], c = this.c, bar = 240 / T.bpm, d = { name, T, bar, t0: this.q(at) - this.q(from * bar), from, k: Math.max(0, T.cuts.findIndex((b) => b > from) - 1), gain: c.createGain(), stems: {}, src: new Set(), busy: false, dead: false };
    d.end = d.t0 + T.bars * bar; d.gain.connect(this.out); const m = MIX[this.level];
    for (const s of T.stems) { const g = c.createGain(), v = m[s] ?? 1; g.gain.value = v; g.connect(d.gain); d.stems[s] = { g, v0: v, v1: v, a: 0, b: 0 }; } this.decks.add(d); this.deck = d; this.last = name; this.onTrack?.(T.title); return d;
  }
  // Decode one chunk of every stem, then start them all on the same instant. Neighbouring chunks overlap by a short linear crossfade.
  async chunk(d) {
    const { c } = this, { T, k } = d, { pre, xf } = this.index; d.busy = true; let B;
    try { B = await Promise.all(T.stems.map(async (s) => c.decodeAudioData(await grab(`${DIR}${d.name}-${s}-${k}.m4a`, 'arrayBuffer')))); this.fails = 0; }
    catch (e) { console.warn('music', d.name, k, e); d.busy = false; if (d.dead) return; this.fails++; this.kill(d, c.currentTime, .5); if (this.deck === d) { this.deck = null; if (this.fails < 4) this.start(this.pick(), c.currentTime + 1, 0); else clearInterval(this.iv); } return; }
    if (d.dead) return; const wait = c.currentTime + .05 - (d.t0 + d.from * d.bar); if (!d.on && wait > 0) { const w = this.q(wait); d.t0 += w; d.end += w; } d.on = true;   // a slow first decode delays the track instead of clipping its start
    const last = k === T.cuts.length - 2, a = d.t0 + this.q(T.cuts[k] * d.bar), z = last ? d.t0 + T.sec : d.t0 + this.q(T.cuts[k + 1] * d.bar), in0 = d.t0 + this.q(d.from * d.bar), lead = k && a > in0 + .001 ? xf : 0;
    const t = Math.max(a - lead, in0, this.q(c.currentTime + .03)), late = t > a - lead + 1e-6;
    if (t < z) T.stems.forEach((s, i) => {
      const n = c.createBufferSource(), g = c.createGain(); n.buffer = B[i]; n.connect(g); g.connect(d.stems[s].g); const e = late ? .02 : lead || .004;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + e); if (!last) { g.gain.setValueAtTime(1, z - xf); g.gain.linearRampToValueAtTime(0, z); }
      n.start(t, pre + (t - a), z - t); d.src.add(n); n.onended = () => { n.disconnect(); g.disconnect(); n.buffer = null; d.src.delete(n); if (last && !d.src.size) this.drop(d); };
    }); d.k++; d.busy = false;
  }
  drop(d) { d.dead = true; d.gain.disconnect(); this.decks.delete(d); }
  kill(d, at, fade) {
    if (d.dead) return; d.dead = true; const g = d.gain.gain; g.cancelScheduledValues(0); g.setValueAtTime(1, at); g.linearRampToValueAtTime(0, at + fade); for (const n of d.src) { n.onended = null; n.stop(at + fade + .05); }
    setTimeout(() => { for (const n of d.src) { n.disconnect(); n.buffer = null; } d.src.clear(); this.drop(d); }, (Math.max(0, at - this.c.currentTime) + fade + .3) * 1000);
  }
  // Times on whole samples, so that the browser copies the recording instead of interpolating it.
  q(t) { return Math.round(t * this.c.sampleRate) / this.c.sampleRate; }
  nextBar(d, now, of = 1) { const b = d.bar * of; return d.t0 + Math.ceil((now + .06 - d.t0) / b) * b; }
  // A layer swells into the next downbeat when the fight grows and leaves over two bars after it when the fight is over.
  mix(level, now) {
    for (const d of this.decks) { if (d.dead) continue; const up = level > this.level, down = this.nextBar(d, now), a = up ? Math.max(now, down - d.bar / 2) : down, b = up ? down : down + 2 * d.bar;
    for (const s in d.stems) { const L = d.stems[s], v = now >= L.b ? L.v1 : now <= L.a ? L.v0 : L.v0 + (L.v1 - L.v0) * (now - L.a) / (L.b - L.a), to = MIX[level][s] ?? 1, p = L.g.gain;
      p.cancelScheduledValues(0); p.setValueAtTime(v, now); p.setValueAtTime(v, a); p.linearRampToValueAtTime(to, b); L.v0 = v; L.v1 = to; L.a = a; L.b = b;
    } } this.level = level;
  }
  tick() {
    const c = this.c, now = c.currentTime, d = this.deck; if (c.state !== 'running' || !d) return;
    if (!d.busy && d.k < d.T.cuts.length - 1 && now > d.t0 + d.T.cuts[d.k] * d.bar - AHEAD) this.chunk(d);
    if (this.mode === 'match') {
      const I = this.intensity || 0; let L = this.level; if (L < 2 && I >= UP[L]) L = I >= UP[1] ? 2 : L + 1; else if (L && I < DOWN[L - 1]) { this.low ||= now; if (now - this.low > HOLD) { L--; this.low = 0; } } else this.low = 0;
      if (L !== this.level) this.mix(L, now);
      // a real battle during the calm piece cuts to a combat track, straight into its riff on a bar line
      this.hot = d.name === CALM && this.level === 2 ? this.hot || now : 0;
      if (this.hot && now - this.hot > 3 && d.end - now > 8) { const at = this.nextBar(d, now + 1.5, 2); this.kill(d, at - .35, .35); this.hot = 0; const n = this.pick(); this.start(n, at, this.index.tracks[n].hot || 0); return; }
    }
    // the next track is loaded while the last chord rings and enters one second after the final bar
    if (now > d.end - AHEAD && d.k >= d.T.cuts.length - 1) this.start(this.pick(), Math.max(d.end + 1, now + .2), 0);
  }
}
