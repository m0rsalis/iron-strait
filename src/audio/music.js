// Streams the recorded soundtrack (public/audio/music, built by tools/music). Every track is cut into bar-aligned chunks of about 28 s
// and into stems (bed / rhythm / guitar) that start on the same AudioContext time. Only the playing chunk and the next one are decoded.
import { grab } from '../net.js';
const DIR = 'audio/music/', LEVEL = 1.6, AHEAD = 12;           // LEVEL: make-up for the low gain of the music bus in audio.js
// What a match plays, about 80 to 95 s at a time: short pieces whole, the long ones in two halves that count as pieces of their own.
export const PLAY = { diesel: { n: 'diesel', to: 40 }, diesel2: { n: 'diesel', from: 40 }, shock: { n: 'shock', to: 40 }, shock2: { n: 'shock', from: 40 }, supply: { n: 'supply', to: 36, calm: 1 }, supply2: { n: 'supply', from: 36, calm: 1 },
  able: {}, checkpoint: {}, dead: {}, rubble: {}, convoy: {}, minefield: {}, banner: {}, wells: {}, moscow: {}, tons: {}, phosphor: {}, breaking: {}, choir: {}, iron: {}, minutes: {}, dunes: {}, deep: {}, reckon: { calm: 1 }, silo: { calm: 1 }, night: { calm: 1 }, menu: { menu: 1, from: 16 } }; // the menu: straight in where the heavy riff drops, and when it comes round again, from the build-up to it
for (const k in PLAY) PLAY[k].n ??= k; const calm = (k) => !!PLAY[k].calm;
const KEY = 'iron-strait-heard';                               // what was played lately, oldest first, and what the last matches opened with; kept across matches and visits
// Stem levels for quiet, skirmish and battle. Quiet is a leaner mix of the same band, not a different piece.
const MIX = [{ bed: 1, rhythm: .75, guitar: .16 }, { bed: 1, rhythm: 1, guitar: .66 }, { bed: 1, rhythm: 1, guitar: 1 }];
const UP = [.1, .32], DOWN = [.05, .2], HOLD = 6;              // thresholds on intensity; seconds of calm before a layer leaves
export class Music {
  constructor(c, out, noise) {
    this.c = c; this.noise = noise; this.intensity = 0; this.mode = null; this.deck = null; this.decks = new Set(); this.level = 0; this.gen = 0; this.heard = []; this.opened = []; try { this.mem = globalThis.localStorage; } catch { /* it then remembers for this visit only */ } this.last = null; this.fails = 0; this.low = this.hot = 0;
    this.out = c.createGain(); this.out.gain.value = LEVEL; this.out.connect(out);
  }
  get title() { return this.deck ? this.deck.T.title : ''; }
  async play(mode) {
    if (mode === this.mode) return; this.halt(mode === 'match' ? .6 : 1.2); this.mode = mode; this.held = null; const g = ++this.gen; this.level = mode === 'menu' ? 2 : 0; /* nothing to talk over in the menu: all layers */ this.low = this.hot = 0; this.recall(); this.fails = 0;
    try { this.index ??= await grab(DIR + 'index.json', 'json'); } catch (e) { console.warn('music index', e); if (g === this.gen) this.mode = null; return; }
    if (g !== this.gen) return; const n = this.pick(true); this.opening = mode === 'match'; this.start(n, this.c.currentTime + .15, mode === 'menu' ? this.index.tracks[n].hot || 0 : 0); this.iv = setInterval(() => this.tick(), 200); this.tick();
  }
  stop() { this.gen++; this.halt(.9); this.mode = null; this.held = null; }
  // The jukebox: somebody has chosen a piece. It is played whole and with every layer, and the next one on the list follows. bar: where to come in
  async box(n, bar = 0) {
    const g = ++this.gen; this.halt(.25); this.mode = 'box'; this.level = 2; this.held = null; this.fails = 0; try { this.index ??= await grab(DIR + 'index.json', 'json'); } catch (e) { console.warn('music index', e); return; }
    if (g !== this.gen || !this.index.tracks[n]) return; this.start(n, this.c.currentTime + .3, Math.max(0, Math.min(bar, this.index.tracks[n].bars - 1))); this.iv = setInterval(() => this.tick(), 200); this.tick();
  }
  // what is on, for the page: piece, seconds into it, its length, whether it is held
  now() { if (this.held) return { ...this.held, held: true }; const d = this.deck; return d ? { n: d.n, at: Math.max(0, Math.min(d.T.sec, this.c.currentTime - d.t0)), sec: d.T.sec } : null; }
  // for the page: the name of what is on, how far it has got, and what was on before it. By the time somebody opens the menu to look, the next piece may have begun
  sleeve() { const s = this.now(), T = s && this.index?.tracks[s.n]; return T ? { title: T.title, at: s.at, sec: s.sec, before: this.before || '' } : null; }
  hold() { const s = this.now(); if (!s || s.held) return; this.gen++; this.halt(.15); this.mode = 'box'; this.held = s; }
  go() { const s = this.held; if (s) this.box(s.n, Math.floor(s.at / (240 / this.index.tracks[s.n].bpm))); }
  // k pieces further on in the list, round and round
  next(k = 1, n = this.now()?.n) { const l = Object.keys(this.index.tracks); return l[(Math.max(0, l.indexOf(n)) + k + l.length) % l.length]; }
  halt(fade) { clearInterval(this.iv); for (const d of this.decks) this.kill(d, this.c.currentTime, fade); this.deck = null; }
  recall() { try { const m = JSON.parse(this.mem.getItem(KEY)), ok = (l) => l.filter((k) => Object.hasOwn(PLAY, k)); this.heard = ok(m.heard); this.opened = ok(m.opened); } catch { /* nothing kept yet, or not readable */ } }
  note(k, first) { this.heard = [...this.heard.filter((q) => q !== k), k]; if (first) this.opened = [...this.opened, k].slice(-4); try { this.mem.setItem(KEY, JSON.stringify({ heard: this.heard, opened: this.opened })); } catch { /* as above */ } }
  // Drawn by lot among the third that was not heard for the longest time, so nothing comes round again before most of the others have. Never the other half of a piece just heard;
  // a calm piece neither opens a match nor plays through a fight, and no match opens like one of the last four.
  pick(first) {
    if (this.mode === 'box') return this.next(1, this.deck?.n);
    const menu = this.mode === 'menu'; if (menu && first) return 'menu'; /* the menu opens with its own theme and goes on with everything that has drive */
    const late = this.heard.slice(-3).map((k) => PLAY[k].n), all = Object.keys(PLAY).filter((k) => (menu || !PLAY[k].menu) && this.index.tracks[PLAY[k].n]);
    const L = all.filter((k) => !late.includes(PLAY[k].n) && !(calm(k) && (first || this.level > 0)) && !(first && this.opened.includes(k))).map((k) => [this.heard.indexOf(k), Math.random(), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return L.length ? L[Math.random() * Math.ceil(L.length / 3) | 0][2] : this.last || all[0];
  }
  // t0 is when bar `from` sounds; bar 0 lies before it when a track is entered at its riff
  start(name, at, from) {
    const P = this.mode === 'box' ? { n: name } : PLAY[name], T = this.index.tracks[P.n]; from = Math.max(from, P.from || 0); const c = this.c, bar = 240 / T.bpm, d = { name, n: P.n, T, bar, t0: this.q(at) - this.q(from * bar), from, k: Math.max(0, T.cuts.findIndex((b) => b > from) - 1), gain: c.createGain(), stems: {}, src: new Set(), busy: false, dead: false };
    d.till = P.to && P.to < T.bars ? P.to : 0; d.end = d.t0 + (d.till || T.bars) * bar; d.last = d.till ? T.cuts.findIndex((b) => b > d.till) : T.cuts.length - 1; /* one bar more than the half has, to fade in */ d.gain.connect(this.out); const m = MIX[this.level];
    for (const s of T.stems) { const g = c.createGain(), v = m[s] ?? 1; g.gain.value = v; g.connect(d.gain); d.stems[s] = { g, v0: v, v1: v, a: 0, b: 0 }; } this.decks.add(d); if (this.title0 !== T.title) { this.before = this.title0; this.title0 = T.title; } this.deck = d; this.last = name; if (this.mode !== 'box') this.note(name, !!this.opening); /* what somebody chose to hear says nothing about the matches */ this.opening = false; this.onTrack?.(T.title); return d;
  }
  // Decode one chunk of every stem, then start them all on the same instant. Neighbouring chunks overlap by a short linear crossfade.
  async chunk(d) {
    const { c } = this, { T, k } = d, { pre, xf } = this.index; d.busy = true; let B;
    try { B = await Promise.all(T.stems.map(async (s) => c.decodeAudioData(await grab(`${DIR}${d.n}-${s}-${k}.m4a`, 'arrayBuffer')))); this.fails = 0; }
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
    const c = this.c, now = c.currentTime, d = this.deck; if (!d) return;
    if (c.state !== 'running') { /* not allowed to sound yet: the clock stands still, and the first chunk waits on it, ready to go */ if (!d.on && !d.busy) this.chunk(d); return; }
    if (!d.busy && d.k < d.last && now > d.t0 + d.T.cuts[d.k] * d.bar - AHEAD) this.chunk(d);
    if (this.mode === 'match') {
      const I = this.intensity || 0; let L = this.level; if (L < 2 && I >= UP[L]) L = I >= UP[1] ? 2 : L + 1; else if (L && I < DOWN[L - 1]) { this.low ||= now; if (now - this.low > HOLD) { L--; this.low = 0; } } else this.low = 0;
      if (L !== this.level) this.mix(L, now);
      // a real battle during the calm piece cuts to a combat track, straight into its riff on a bar line
      this.hot = calm(d.name) && this.level === 2 ? this.hot || now : 0;
      if (this.hot && now - this.hot > 3 && d.end - now > 8) { const at = this.nextBar(d, now + 1.5, 2); this.kill(d, at - .35, .35); this.hot = 0; const n = this.pick(); this.start(n, at, PLAY[n].from ? 0 : this.index.tracks[PLAY[n].n].hot || 0); return; }
    }
    // a half fades out over the bar after its last one
    if (d.till && !d.out && now > d.end - 1) { d.out = 1; const next = this.start(this.pick(), d.end + Math.max(1.6, d.bar), 0); this.kill(d, d.end, d.bar * .9); this.deck = next; return; }
    // the next track is loaded while the last chord rings and enters one second after the final bar
    if (!d.till && now > d.end - AHEAD && d.k >= d.last) this.start(this.pick(), Math.max(d.end + 1, now + .2), 0);
  }
}
