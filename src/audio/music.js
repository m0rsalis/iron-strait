// Original generative score: cold analogue pads and a marching bass that thickens when fighting starts.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// D minor. Each entry: [root, chord tones] lasting two bars.
const PROG = { menu: [[38, [62, 65, 69]], [34, [62, 65, 70]], [36, [60, 64, 67]], [33, [61, 64, 69]]], calm: [[38, [57, 62, 65]], [38, [57, 60, 65]], [34, [58, 62, 65]], [31, [58, 62, 67]], [38, [57, 62, 65]], [41, [57, 60, 65]], [36, [55, 60, 64]], [33, [57, 61, 64]]] };
const LEAD = [[74, 0, 6], [72, 6, 2], [69, 8, 8], [70, 16, 6], [69, 22, 2], [65, 24, 8], [67, 32, 6], [69, 38, 2], [70, 40, 4], [67, 44, 4], [69, 48, 14]];
export class Music {
  constructor(c, out, noise) {
    this.c = c; this.noise = noise; this.intensity = 0; this.mode = null; const d = c.createDelay(1); d.delayTime.value = .402; const fb = c.createGain(); fb.gain.value = .32; const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2200; d.connect(dl); dl.connect(fb); fb.connect(d); dl.connect(out); this.send = c.createGain(); this.send.gain.value = .3; this.send.connect(d); this.out = c.createGain(); this.out.connect(out);
  }
  play(mode) { this.mode = mode; this.step = 0; this.bpm = mode === 'menu' ? 84 : 108; this.next = this.c.currentTime + .1; clearInterval(this.iv); this.iv = setInterval(() => this.tick(), 60); const g = this.out.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1, t, .4); }
  stop() { clearInterval(this.iv); if (this.mode) this.out.gain.setTargetAtTime(0, this.c.currentTime, .5); this.mode = null; }
  tick() { if (this.c.state !== 'running') return; const s16 = 15 / this.bpm; if (this.next < this.c.currentTime - 1) this.next = this.c.currentTime + .05; while (this.next < this.c.currentTime + .25) { this.at(this.step++, this.next, s16); this.next += s16; } }
  osc(type, f, t, d, v, cut, o = {}) { const c = this.c, a = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); a.type = type; a.frequency.setValueAtTime(f, t); if (o.det) a.detune.value = o.det; if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + d * .6); l.type = 'lowpass'; l.frequency.setValueAtTime(cut * (o.env || 1), t); l.frequency.exponentialRampToValueAtTime(Math.max(60, cut), t + (o.dec || .15)); l.Q.value = o.q || 1; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.att || .005)); g.gain.setValueAtTime(v, t + Math.max(o.att || .005, d * .7)); g.gain.exponentialRampToValueAtTime(.0004, t + d + (o.rel || .06)); a.connect(l); l.connect(g); g.connect(this.out); if (o.wet) g.connect(this.send); a.start(t); a.stop(t + d + (o.rel || .06) + .02); }
  hit(t, d, v, type, f, q = 1) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random() * 3, d + .02); }
  at(i, t, s) {
    const menu = this.mode === 'menu', P = PROG[menu ? 'menu' : 'calm'], bar = Math.floor(i / 16), k = i % 16, [root, ch] = P[Math.floor(bar / 2) % P.length], I = menu ? .25 : this.intensity, sec = Math.floor(bar / 16) % 4;
    if (i % 32 === 0) ch.forEach((n, j) => { for (const d of [-7, 6]) this.osc('sawtooth', hz(n), t, s * 31, .020, 620 + I * 900, { det: d + j, att: 1.1, rel: 1.2, dec: 2, env: .5, wet: 1 }); });
    // bass: galloping sixteenths once shooting starts, half notes when quiet
    const on = I > .3 ? [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1][k] : I > .1 || sec === 1 ? [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0][k] : k === 0 || k === 10; if (on) this.osc('sawtooth', hz(root + (k === 14 ? 12 : 0)), t, s * .85, .11, 220 + I * 520, { env: 3.2, dec: .12, q: 5 });
    if (menu) { if (k % 4 === 0 && sec > 0) this.osc('triangle', hz(ch[(i >> 2) % 3] + 12), t, s * 3, .045, 1800, { wet: 1, rel: .5 }); if (k === 0 || k === 10) this.osc('sine', 95, t, .22, .20, 400, { to: 38 }); if (k === 8) this.hit(t, .35, .025, 'bandpass', 1300, .6); }
    else {
      if (k % 8 === 0 || (I > .3 && k === 6) || (I > .55 && k === 14)) this.osc('sine', 120, t, .2, .28 * (.4 + Math.min(1, I * 1.6)), 500, { to: 40 });
      if (I > .12 && (k === 4 || k === 12)) this.hit(t, .16, .10 * Math.min(1, I * 2), 'bandpass', 1900, .8); if (I > .35 && [2, 7, 10, 13, 15].includes(k)) this.hit(t, .06, .045, 'bandpass', 2400, 1); if (I > .2 || sec > 1) this.hit(t, k % 4 === 2 ? .07 : .025, .018, 'highpass', 7500);
      if (I > .45 && bar % 2 === 1 && (k === 0 || k === 3 || k === 6)) for (const n of ch) this.osc('square', hz(n), t, s * 1.4, .018, 900, { env: 2.4, dec: .1, wet: 1 });
    }
    // the theme comes in every fourth section
    if (sec === (menu ? 2 : 3)) { const q = i % 64; for (const [n, st, ln] of LEAD) if (q === st) for (const d of [-5, 5]) this.osc(menu ? 'triangle' : 'sawtooth', hz(n - (menu ? 0 : 12)), t, ln * s * .92, menu ? .040 : .026, 1500, { det: d, att: .05, rel: .3, wet: 1 }); }
  }
}
