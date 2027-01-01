// All sound: positional effects, per-vehicle engines, ambience, radio voices and the music bus. Samples come from tools/audio.py.
import { grab } from '../net.js';
import { heightAt } from '../sim/map.js';
import { WEAPONS, seenAs } from '../sim/data.js';
import { Music } from './music.js';
const BASE = 'audio/';
// Takes per sound. Numbered sounds never repeat the take they used last.
const TAKES = { tank: 5, how: 4, gunmid: 4, far: 4, auto: 4, flak: 4, mg: 4, rifle: 6, smallmid: 3, sniper: 3, launch: 3, mlrs: 4, sam: 2, whistle: 3, crack: 4, rico: 5, casing: 3, hitdirt: 4, hitmetal: 4, splash: 3, expl: 4, expm: 4, exps: 3, kill: 3, collapse: 2, debris: 3, rebound: 2, brake: 4, thunder: 3, jet: 2 };
// Loop lengths in seconds. The files carry .12 s of lead-in and lead-out around the loop.
const LOOPS = { n_tank_idle: 5, n_tank_load: 5, s_tank_idle: 5, s_tank_load: 5, n_ifv_idle: 5, n_ifv_load: 5, s_ifv_idle: 5, s_ifv_load: 5, truck_idle: 5, truck_load: 5, turb_idle: 5, turb_load: 5, wheels: 5, trk_heavy: 5, trk_light: 5, squeal: 6, turret: 3, bed: 8, heli_rotor: 5, heli_turb: 4, motor: 3, fire: 9, rain: 18, wind: 20, howl: 20, waves: 24, birds: 24 };
const all = (...k) => k.flatMap((n) => TAKES[n] ? Array.from({ length: TAKES[n] }, (_, i) => n + (i + 1)) : [n]);
// Loaded in this order in the background, so the first fight and the first engines are ready early and nothing blocks the match start.
const ORDER = [...all('rifle', 'mg', 'tank', 'auto', 'exps', 'expm', 'launch'), ...Object.keys(LOOPS).slice(0, 20), ...all('kill', 'hitmetal', 'hitdirt', 'rico', 'crack', 'gunmid', 'smallmid', 'far', 'how', 'expl', 'whistle', 'flak', 'sniper', 'mlrs', 'sam', 'collapse', 'debris', 'rebound', 'brake', 'casing', 'splash'), 'rev_ntank', 'rev_stank', 'rev_nifv', 'rev_sifv', 'rev_truck', 'rev_turb', 'motor', 'fire', 'waves', 'ignite', ...all('jet'), 'siren', 'blastoff', 'mega'];
const THEME = { evening: { rain: 0, wind: .26, howl: .04, birds: 0 }, slush: { rain: 0, wind: .24, howl: .05, birds: 0 }, firstsnow: { rain: 0, wind: .30, howl: .10, birds: 0 }, alps: { rain: 0, wind: .26, howl: .05, birds: .12 }, night: { rain: 0, wind: .24, howl: .06, birds: 0 }, clear: { rain: 0, wind: .20, howl: 0, birds: .22 }, harvest: { rain: 0, wind: .26, howl: 0, birds: .20 }, desert: { rain: 0, wind: .34, howl: .10, birds: 0 }, dust: { rain: 0, wind: .30, howl: .08, birds: 0 }, steppe: { rain: 0, wind: .42, howl: .09, birds: .05 }, summer: { rain: .30, wind: .34, howl: 0, birds: .10 }, dusk: { rain: 0, wind: .55, howl: .12, birds: .03 }, winter: { rain: 0, wind: .22, howl: .50, birds: 0 }, rain: { rain: .72, wind: .40, howl: .06, birds: 0 } };
const pick = (a) => a[(Math.random() * a.length) | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const turned = (a, b) => { let d = (a - b) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return Math.abs(d); };
// voice line priority: higher interrupts the queue order, same line is not repeated within `gap` seconds
const ANN = { warn: [9, 3], base: [8, 14], enemydown: [7, 2], win: [9, 1], lose: [9, 1], lowpow: [6, 25], trucks: [6, 18], funds: [5, 9], done: [4, .5], unit: [3, 2.5], lost: [2, 6], blost: [5, 4], capture: [5, 1], noplace: [5, 1.5], newopt: [2, 3] };

// near / mid / far: sample groups crossfaded over distance. ref: distance where it has lost about half its level, max: silent beyond.
// pri: who survives when voices run out. send: how much goes into the valley echo. duck: how hard it pushes engines and ambience down.
const S = {
  rifle: { near: 'rifle', mid: 'smallmid', vol: .34, ref: 42, max: 150, pri: 1, send: .16, small: 1, gap: .03 }, mg: { near: 'mg', mid: 'smallmid', vol: .50, ref: 48, max: 175, pri: 2, send: .20, small: 1, gap: .05 },
  sniper: { near: 'sniper', mid: 'smallmid', vol: .60, ref: 60, max: 200, pri: 3, send: .40, gap: .05 }, auto: { near: 'auto', mid: 'smallmid', vol: .60, ref: 62, max: 220, pri: 3, send: .30, gap: .06, duck: .10 }, flak: { near: 'flak', mid: 'smallmid', vol: .46, ref: 62, max: 220, pri: 3, send: .26, gap: .07 },
  tank: { near: 'tank', mid: 'gunmid', far: 'far', vol: .95, ref: 85, max: 340, pri: 5, send: .42, gap: .05, duck: .42 }, how: { near: 'how', mid: 'gunmid', far: 'far', vol: 1.0, ref: 100, max: 460, pri: 6, send: .50, gap: .07, duck: .55 },
  launch: { near: 'launch', mid: 'gunmid', vol: .55, ref: 60, max: 210, pri: 3, send: .30, gap: .06 }, mlrs: { near: 'mlrs', mid: 'mlrs', far: 'far', vol: .72, ref: 85, max: 380, pri: 4, send: .40, gap: .06, duck: .25 }, sam: { near: 'sam', mid: 'gunmid', far: 'far', vol: .75, ref: 75, max: 300, pri: 4, send: .42, gap: .06, duck: .2 },
  exps: { near: 'exps', mid: 'smallmid', vol: .60, ref: 55, max: 190, pri: 3, send: .24, gap: .05, duck: .12 }, expm: { near: 'expm', mid: 'gunmid', far: 'far', vol: .85, ref: 80, max: 320, pri: 5, send: .36, gap: .06, duck: .45 }, expl: { near: 'expl', mid: 'expl', far: 'far', vol: 1.05, ref: 100, max: 460, pri: 7, send: .46, gap: .08, duck: .85 },
  kill: { near: 'kill', mid: 'expm', far: 'far', vol: 1.0, ref: 90, max: 400, pri: 7, send: .42, gap: .08, duck: .75 }, collapse: { near: 'collapse', vol: .85, ref: 80, max: 260, pri: 6, send: .22, gap: .2, duck: .3 }, mega: { near: 'mega', vol: 1.25, ref: 400, max: 1200, pri: 9, send: .5, gap: 1, duck: 1.4 },
  debris: { near: 'debris', vol: .45, ref: 45, max: 130, pri: 2, send: .10, gap: .12, small: 1 }, rebound: { near: 'rebound', vol: .50, ref: 50, max: 140, pri: 3, send: .20, gap: .1 }, ignite: { near: 'ignite', vol: .5, ref: 50, max: 140, pri: 3, send: .1, gap: .2 },
  hitmetal: { near: 'hitmetal', vol: .42, ref: 45, max: 130, pri: 2, send: .18, gap: .05, small: 1 }, hitdirt: { near: 'hitdirt', vol: .30, ref: 32, max: 95, pri: 0, send: .05, gap: .06, small: 1 }, rico: { near: 'rico', vol: .20, ref: 38, max: 110, pri: 1, send: .30, gap: .16, small: 1 }, crack: { near: 'crack', vol: .34, ref: 32, max: 90, pri: 1, send: .10, gap: .1, small: 1 },
  casing: { near: 'casing', vol: .085, ref: 22, max: 60, pri: 0, send: 0, gap: .12, small: 1 }, splash: { near: 'splash', vol: .7, ref: 65, max: 200, pri: 4, send: .2, gap: .07 }, whistle: { near: 'whistle', vol: .30, ref: 60, max: 120, pri: 4, send: .15, gap: .12 },
  jet: { near: 'jet', vol: 1.1, ref: 200, max: 700, pri: 8, send: .35, gap: .3, duck: .3 }, blastoff: { near: 'blastoff', vol: 1.0, ref: 180, max: 900, pri: 8, send: .4, gap: 1, duck: .9 },
  rev: { near: 'rev', vol: .40, ref: 40, max: 130, pri: 2, send: .06, gap: .1, eng: 1 }, brake: { near: 'brake', vol: .22, ref: 38, max: 120, pri: 1, send: .10, gap: .14, eng: 1 },
};
// engine sound per unit type: set, pitch, level, running gear and its pitch. The Soviet side runs lower and uses its own recordings.
export const ENG = {
  tank: { set: 'tank', q: 1, v: 1, run: 'trk_heavy', rq: 1 }, turb: { set: 'turb', q: 1, v: .95, run: 'trk_heavy', rq: 1 }, turbH: { set: 'turb', q: .94, v: 1, run: 'trk_heavy', rq: .94 }, ifv: { set: 'ifv', q: 1, v: .82, run: 'trk_light', rq: 1 }, spaa: { set: 'ifv', q: .92, v: .82, run: 'trk_light', rq: .92 }, arty: { set: 'ifv', q: .80, v: 1, run: 'trk_heavy', rq: 1.1 },
  heavy: { set: 'tank', q: .92, v: 1.06, run: 'trk_heavy', rq: .94 }, ikv: { set: 'ifv', q: 1.02, v: .9, run: 'trk_light', rq: 1.02 }, sav57: { set: 'tank', q: 1.06, v: .95, run: 'trk_heavy', rq: 1.04 }, nm116: { set: 'ifv', q: .96, v: .9, run: 'trk_light', rq: .98 }, leo1: { set: 'tank', q: 1.04, v: 1, run: 'trk_heavy', rq: 1.02 }, apc: { set: 'ifv', q: 1.1, v: .76, run: 'trk_light', rq: 1.06 }, td: { set: 'ifv', q: 1.05, v: .76, run: 'trk_light', rq: 1.03 },
  arv: { set: 'tank', q: 1.04, v: .95, run: 'trk_heavy', rq: 1.02 }, tos: { set: 'tank', q: .90, v: 1.05, run: 'trk_heavy', rq: .92 }, dana: { set: 'truck', q: .72, v: 1.1, run: 'wheels', rq: .75 }, fixer: { set: 'truck', q: .82, v: .9, run: 'wheels', rq: .82 }, ambu: { set: 'truck', q: 1.22, v: .6, run: 'wheels', rq: 1.12 }, mlay: { set: 'ifv', q: .86, v: .9, run: 'trk_light', rq: .98 }, scud: { set: 'ifv', q: .9, v: .9, run: 'trk_light', rq: 1 }, maz: { set: 'truck', q: .62, v: 1.15, run: 'wheels', rq: .62 },
  mlrs: { set: 'ifv', q: .87, v: .95, run: 'trk_heavy', rq: 1.16 }, wheels: { set: 'truck', q: 1.12, v: .72, run: 'wheels', rq: 1.05 }, grad: { set: 'truck', q: .86, v: .95, run: 'wheels', rq: .85 }, truck: { set: 'truck', q: 1, v: .80, run: 'wheels', rq: .95 }, jeep: { set: 'truck', q: 1.34, v: .55, run: 'wheels', rq: 1.2 }, mcv: { set: 'truck', q: .76, v: 1.1, run: 'wheels', rq: .7 },
  // ships: slow diesels and turbines, and the wash of the water in place of tracks
  rhib: { set: 'turb', q: 1.12, v: .6, run: 'waves', rq: 1.9 }, boat: { set: 'turb', q: .78, v: .8, run: 'waves', rq: 1.5 }, sweep: { set: 'truck', q: .64, v: .8, run: 'waves', rq: 1.35 }, lander: { set: 'truck', q: .56, v: .95, run: 'waves', rq: 1.2 }, sub: { set: 'tank', q: .52, v: .4, run: 'waves', rq: .9 }, frigate: { set: 'turb', q: .56, v: .85, run: 'waves', rq: 1.1 }, cruiser: { set: 'tank', q: .44, v: 1.15, run: 'waves', rq: .85 },
};
const GUNS = new Set(['arty', 'mlrs', 'mortar', 'dana', 'tos', 'scud']);
const BOTH = { truck: 1, turb: 1 }; // recordings both sides share
const NV = 8, NH = 3, CAP = 60; // engine voices, helicopter voices, one-shots at once

export class Audio {
  constructor(opts) { this.o = opts; this.buf = {}; this.vbuf = {}; this.last = {}; this.live = 0; this.shots = []; this.rack = []; this.take = {}; this.queue = []; this.busy = 0; this.fac = 0; this.entT = new Map(); this.loops = {}; this.eng = new Map(); this.fires = []; this.dk = {}; this.heat = 0; this.vx = this.vz = 0; this.vd = 118; this.asp = 1.78; this.still = 0; }
  // Browsers let a page sound only after a click or key press. Everything is set up before that, so that the music is there at once when it may
  // play; start() is for every click and key press and also fetches the rest of the sounds.
  start() { this.open(); this.c.resume().catch(() => {}); const q = ORDER.slice(), run = async () => { while (q.length) await this.need(q.shift()); }; this.loaded ||= this.ready.then(() => Promise.all([run(), run(), run()])); return this.ready; }
  open() {
    if (this.c) return; const c = this.c = new AudioContext({ latencyHint: 'interactive' }), g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }, comp = (th, kn, ra, at, re, to) => { const n = c.createDynamicsCompressor(); n.threshold.value = th; n.knee.value = kn; n.ratio.value = ra; n.attack.value = at; n.release.value = re; n.connect(to); return n; };
    // master: slow glue, then a fast limiter, then a soft ceiling that only touches what the limiter was too slow for
    const lid = c.createWaveShaper(), N = 4096, cv = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .8 ? a : .8 + .18 * Math.tanh((a - .8) / .18)); } lid.curve = cv; lid.connect(c.destination);
    const lim = comp(-5, 3, 20, .0015, .09, g(.5 * .84, lid)), glue = comp(-17, 14, 2, .03, .32, g(.62, lim)); this.lim = lim; this.glue = glue;
    this.master = g(1, glue); const shelf = (ty, f, v, to) => { const n = c.createBiquadFilter(); n.type = ty; n.frequency.value = f; n.gain.value = v; n.connect(to); return n; }, sub = c.createBiquadFilter(); sub.type = 'highpass'; sub.frequency.value = 30; sub.connect(this.master); const low = shelf('lowshelf', 95, .5, shelf('highshelf', 4200, 3, sub));
    this.sfx = g(1, low); this.smallD = g(1, this.sfx); this.engD = g(1, this.sfx); this.ambD = g(1, this.master); this.amb = g(1, this.ambD); this.musM = g(1, lim); this.musD = g(.8, this.musM); this.mus = g(1, this.musD); /* the music does not go through the glue: gunfire would push its bass down, and its bass the guns */ this.vox = g(1, this.master); this.ui = g(1, this.master);
    this.engB = g(1, this.engD); // engines
    const cn = c.createConvolver(); cn.buffer = this.valley(); this.wet = g(1.1, this.sfx); cn.connect(this.wet); this.send = g(1, cn);
    // units speak over a field radio: narrow band, a little overdriven. The command post sits next to you: full voice, only the rumble taken out.
    const line = (lo, hi, mid, up, drive, out) => { const f = (ty, fr, q) => { const n = c.createBiquadFilter(); n.type = ty; n.frequency.value = fr; if (q) n.Q.value = q; return n; }, a = f('highpass', lo), b = f('lowpass', hi), m = f('peaking', mid, .9), sh = c.createWaveShaper(), rc = new Float32Array(1024); m.gain.value = up; for (let i = 0; i < 1024; i++) rc[i] = Math.tanh((i / 511.5 - 1) * drive) * out; sh.curve = rc; a.connect(b); b.connect(m); m.connect(sh); sh.connect(this.vox); return a; };
    this.radio = line(330, 3700, 1700, 5, 2.4, .72); this.desk = line(130, 9000, 2600, 2.5, 1.3, .86);
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb;
    this.music = new Music(c, this.tone(c, this.mus), nb); this.apply(); fetch(BASE + 'v/lines.json').then((q) => q.json()).then((q) => { this.lines = q; }).catch((e) => console.warn(e)); // how many lines there are of each kind
    const get = (n) => this.load(BASE + n + '.m4a').then((b) => { this.buf[n] = LOOPS[n] ? this.trim(b, LOOPS[n]) : b; }).catch((e) => console.error('audio', n, e));
    this.need = (n) => { if (!this.buf[n] && !(n in this.buf)) { this.buf[n] = null; return get(n); } };
    this.ready = Promise.all(['click', 'static'].map(this.need)); if (this.theme) this.beds();
  }
  // What the recording lacks on ordinary speakers: weight around 75 Hz, the overtones by which small speakers let you hear a bass at all, and air above 6 kHz.
  tone(c, out) {
    const f = (type, fr, v = 0, q = .8) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = fr; n.Q.value = q; if (v) n.gain.value = v; return n; }, line = (...l) => { l.reduce((a, b) => (a.connect(b), b)); return l[0]; }, vol = (v) => { const n = c.createGain(); n.gain.value = v; return n; };
    const bend = (k, lean) => { const n = c.createWaveShaper(), a = new Float32Array(2049); for (let i = 0; i < 2049; i++) a[i] = Math.tanh((i / 1024 - 1) * k + lean) - Math.tanh(lean); n.curve = a; n.oversample = '4x'; return n; };
    const top = line(f('highpass', 28, 0, .7), f('peaking', 74, 4, .9), f('peaking', 270, -2.2, .8), f('peaking', 2600, 1.5, .8), f('highshelf', 6000, 5.5), out);
    const low = line(f('bandpass', 72, 0, .9), bend(3.2, .35), f('highpass', 105, 0, .7), f('lowpass', 620, 0, .7), vol(.30), out), air = line(f('highpass', 3800, 0, .7), bend(5, .2), f('highpass', 7500, 0, .7), vol(.12), out);
    const into = vol(1); for (const n of [top, low, air]) into.connect(n); return into;
  }
  async load(u) { return this.c.decodeAudioData(await grab(u, 'arrayBuffer')); }
  // exact loop length; the last 25 ms blend into the stored lead-in so the wrap is sample-continuous whatever the codec did
  trim(b, L) { const r = b.sampleRate, n = Math.round(L * r), a = Math.round(.06 * r), m = Math.round(.025 * r), o = this.c.createBuffer(b.numberOfChannels, n, r); for (let k = 0; k < b.numberOfChannels; k++) { const x = b.getChannelData(k), y = o.getChannelData(k); y.set(x.subarray(a, a + n)); for (let i = 0; i < m; i++) { const t = i / (m - 1); y[n - m + i] = y[n - m + i] * (1 - t) + x[a - m + i] * t; } } return o; }
  // Echo of an open valley with a tree line: a few separate slaps off the far slopes, then a dark tail that keeps losing its top.
  valley() {
    const c = this.c, r = c.sampleRate, n = Math.round(3.3 * r), b = c.createBuffer(2, n, r); const E = [[.085, .5], [.16, .42], [.29, .5], [.46, .34], [.71, .30], [1.02, .2], [1.45, .12]];
    for (let k = 0; k < 2; k++) {
      const y = b.getChannelData(k); let l1 = 0, l2 = 0;
      for (let i = 0; i < n; i++) { const t = i / r, f = .40 * Math.exp(-t * 1.5) + .025; l1 += ((Math.random() * 2 - 1) - l1) * f; l2 += (l1 - l2) * f; y[i] = l2 * Math.exp(-t * 2.3) * Math.min(1, t / .05) * (1 / Math.sqrt(f)) * .34; }
      for (const [t0, a] of E) { const s = Math.round((t0 * (1 + (k ? .06 : -.03)) + Math.random() * .006) * r), w = Math.round((.02 + t0 * .06) * r), f = .5 * Math.exp(-t0 * 1.6) + .06; let q = 0; for (let i = 0; i < w * 4 && s + i < n; i++) { q += ((Math.random() * 2 - 1) - q) * f; y[s + i] += q * a * Math.exp(-i / w) * Math.min(1, i / 40) / Math.sqrt(f) * .5; } }
    } return b;
  }
  apply() { if (!this.c) return; const o = this.o, t = this.c.currentTime; const s = (n, v) => n.gain.setTargetAtTime(v, t, .05); s(this.master, o.mute ? 0 : 1); s(this.musM, o.mute ? 0 : 1); s(this.sfx, o.sfx * .9); s(this.amb, o.sfx * .55); s(this.ui, o.sfx * .7); s(this.mus, o.music * .5); s(this.vox, o.voice * 1.1); }
  view(x, z, map) { this.vx = x; this.vz = z; this.map = map; }
  // Where a point sits for the listener: pan follows the screen (90 m to each side on a very wide display), D is a distance that
  // counts sideways metres less than depth. The microphone hangs 63 m up, much lower than the camera: from the camera's own
  // distance engines would be inaudible.
  at(x, z) { const dx = x - this.vx, dz = z - this.vz, sx = (dx - dz) * .7071, sz = (dx + dz) * .7071, hw = 52.7 * this.asp; return { D: Math.hypot(sx * .386, sz * .56, 62.9), pan: clamp(sx / hw * .74, -.92, .92), off: Math.max(0, Math.abs(sx) / hw - 1) }; }
  gain(D, ref, max) { return D >= max ? 0 : 1 / (1 + (Math.max(0, D - 24) / ref) ** 1.5) * Math.min(1, (max - D) / (max * .3)); }
  // pushes a bus down for a moment. A weaker push never cancels a stronger one that is still running.
  duck(k, lv, hold, rel, att = .012) { const n = this[k], t = this.c.currentTime, d = this.dk[k]; if (d && t < d.t && lv > d.lv) return; this.dk[k] = { lv, t: t + hold + rel * .5 }; const p = n.gain; p.cancelScheduledValues(t); p.setTargetAtTime(lv, t, att); p.setTargetAtTime(1, t + hold, rel); }
  name(g) { const n = TAKES[g]; if (!n) return g; let i = 1 + (Math.random() * n | 0); if (i === this.take[g]) i = i % n + 1; this.take[g] = i; return g + i; }
  // Filter, fader, panner and echo send of one sound. They are used again and again: Safari never lets go of the filter of a sound that was cut off
  // and looks at each of them for every few milliseconds of sound. After two hours of a large match nothing else fitted in any more, and it crackled.
  strip() {
    const q = this.rack.pop(); if (q) { for (const a of [q.g.gain, q.p.pan, q.f.frequency]) a.cancelScheduledValues(0); return q; }
    const c = this.c, f = c.createBiquadFilter(), e = c.createGain(); f.type = 'lowpass'; e.connect(this.send); return { f, e, g: c.createGain(), p: c.createStereoPanner() };
  }
  shelve(q) { q.g.disconnect(); q.f.disconnect(); q.p.disconnect(); this.rack.push(q); }
  // one buffer into a bus, with voice stealing: the quietest and least important sound gives way
  voice(b, v, o) {
    const c = this.c, now = c.currentTime, score = v * (1 + (o.pri || 0)); if (this.shots.length >= CAP) { let w = null; for (const s of this.shots) { const k = s.score * clamp((s.end - now) / s.len, .05, 1); if (!w || k < w.k) w = { k, s }; } if (w.k >= score) return null; this.drop(w.s); }
    const s = c.createBufferSource(), q = this.strip(), { f, g, p, e } = q, t = now + (o.delay || 0); s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = v; if (o.fadeIn) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + o.fadeIn); } s.connect(g); let n = g; /* the fader comes first, so that nothing of a sound cut off is left in the filter for the next one */ if (o.lp && o.lp < 15000) { f.Q.value = .5; f.frequency.value = o.lp; n.connect(f); n = f; }
    const r = { s, g, score, len: b.duration / s.playbackRate.value }; r.end = t + r.len; if (o.pan != null) { r.p = p; p.pan.value = o.pan; n.connect(p); n = p; } n.connect(o.bus || this.sfx); if (o.send > .01) { e.gain.value = o.send; n.connect(e); }
    this.shots.push(r); this.live = this.shots.length; s.onended = () => { const i = this.shots.indexOf(r); if (i >= 0) this.shots.splice(i, 1); this.live = this.shots.length; this.shelve(q); }; s.start(t, o.off || 0); return r;
  }
  drop(r) { const t = this.c.currentTime, i = this.shots.indexOf(r); if (i >= 0) this.shots.splice(i, 1); this.live = this.shots.length; r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(0, t, .015); try { r.s.stop(t + .08); } catch { /* already over */ } }
  // non-positional one-shot by file name
  play(n, o = {}) { const b = this.buf[n]; if (!b) return; const now = this.c.currentTime; if (now - (this.last[n] ?? -9) < (o.gap ?? .045)) return; this.last[n] = now; return this.voice(b, o.vol ?? 1, { pri: 6, ...o, rate: (o.rate || 1) * (1 + (Math.random() - .5) * (o.vary ?? .08)) }); }
  // positional effect: picks the near, middle and far recordings by distance and blends two of them when in between
  fx(k, x, z, o = {}) {
    const d = S[k], now = this.c.currentTime, key = 'x' + (o.group || k); if (!this.c || now - (this.last[key] ?? -9) < d.gap) return; const { D, pan, off } = this.at(x, z), a = this.gain(D, d.ref, d.max); let v = d.vol * (o.vol ?? 1) * a / (1 + off * .5); if (v < .008) return; this.last[key] = now;
    // many at once: each one gets a little quieter, so a battle grows denser instead of only louder
    const c = this.crowd ||= {}, q = c[k] ||= { n: 0, t: now }; q.n = q.n * Math.exp(-(now - q.t) / .5) + 1; q.t = now; v /= Math.sqrt(1 + Math.max(0, q.n - 2) * .28);
    const nf = d.mid && d.mid !== d.near ? 1 - smooth(68, 140, D) : 1 - (d.far ? smooth(150, 240, D) : 0), ff = d.far ? smooth(150, 240, D) : 0, mf = d.mid && d.mid !== d.near ? Math.max(0, 1 - nf - ff) : 0; const lp = 21000 * Math.exp(-Math.max(0, D - 34) / 78), late = Math.min(.6, Math.max(0, D - 48) / 343); let r = null;
    for (const [g, w] of [[d.near, nf], [d.mid, mf], [d.far, ff]]) { if (w < .04) continue; const b = this.buf[this.name(o[g] || g)]; if (!b) continue; const isFar = g === 'far', e = this.voice(b, v * Math.sqrt(w), { pri: d.pri, pan: isFar ? pan * .7 : pan, lp: isFar ? 0 : Math.max(700, lp), send: d.send * (.7 + Math.min(1.1, D / 120)), bus: d.eng ? this.engB : d.small ? this.smallD : this.sfx, delay: (o.delay || 0) + late, rate: (o.rate || 1) * (1 + (Math.random() - .5) * (o.vary ?? .09)), off: o.off, fadeIn: o.fadeIn }); if (e && !r) r = e; }
    if (d.duck && r) { const k2 = d.duck * v / d.vol, t = o.delay || 0; if (k2 > .04 && t < .2) { this.duck('engD', 1 - Math.min(.5, k2 * .52), .10 + k2 * .16, .30); this.duck('ambD', 1 - Math.min(.55, k2 * .55), .12 + k2 * .2, .40); this.duck('smallD', 1 - Math.min(.34, k2 * .32), .06 + k2 * .1, .22); if (k2 > .45) this.duck('musD', 1 - Math.min(.32, (k2 - .3) * .4), .15 + k2 * .2, .5, .03); } }
    return r;
  }
  click(v = .5, rate = 1) { if (this.c) this.play('click', { vol: v, rate, bus: this.ui, vary: .05, gap: .02 }); }
  // ---- voices ----
  async say(k, unit) {
    if (!this.c || this.o.voice <= 0) return; const now = this.c.currentTime; const [pr, gap] = unit ? [1, .0] : ANN[k] || [4, 1]; if (now - (this.last['v' + k] || -99) < gap) return; if (unit && (this.busy > now || this.queue.length)) return; if (this.queue.length > 3 && pr < 5) return;
    this.last['v' + k] = now; const key = k + '_' + this.fac; try { this.vbuf[key] ||= this.load(BASE + 'v/' + key + '.m4a'); const b = await this.vbuf[key]; this.queue.push({ b, pr, t: now, unit: unit || k[1] === '_' /* the troops speak over the radio, asked or not */ }); this.queue.sort((a, q) => q.pr - a.pr); this.pump(); } catch (e) { delete this.vbuf[key]; console.warn(e); }
  }
  pump() {
    const c = this.c, now = c.currentTime; if (this.busy > now || !this.queue.length) return; const q = this.queue.shift(); if (now - q.t > 7) return this.pump(); const s = c.createBufferSource(); s.buffer = q.b; s.connect(q.unit ? this.radio : this.desk); s.start(now + .04); const d = q.b.duration; this.busy = now + d + .12;
    const st = c.createBufferSource(); st.buffer = this.buf.static || this.noise; const g = c.createGain(); g.gain.value = .05; st.connect(g); g.connect(this.vox); st.start(now, 0, .08); const g2 = c.createGain(); g2.gain.value = .07; const s2 = c.createBufferSource(); s2.buffer = st.buffer; s2.connect(g2); g2.connect(this.vox); s2.start(now + d + .04, .2, .07);
    this.duck('engD', .74, d, .3, .06); this.duck('smallD', .80, d, .3, .06); // make room for the radio
    const m = this.mus.gain; m.cancelScheduledValues(now); m.setTargetAtTime(this.o.music * .28, now, .08); m.setTargetAtTime(this.o.music * .5, now + d, .4); setTimeout(() => this.pump(), (d + .15) * 1000);
  }
  // who answers: soldiers, crews, gunners, pilots, drivers and engineers each have their own people and never say the same line twice running
  ack(u, kind) {
    const p = u.type === 'truck' || u.type === 'mcv' ? 't' : u.type === 'eng' ? 'e' : GUNS.has(u.type) ? 'g' : u.d.cls === 'inf' ? 'i' : u.d.cls === 'air' ? 'a' : 'v'; if (kind === 'a' && (p === 't' || p === 'e')) kind = 'm';
    const k = p + '_' + kind, n = this.lines?.[k] || 1; let i = 1 + (Math.random() * n | 0); if (i === this.take[k]) i = i % n + 1; if (this.busy > this.c?.currentTime) return; this.take[k] = i; this.say(k + i, true);
  }
  // ---- world events ----
  side(e) { return this.world?.players?.[e.p]?.faction === 1 ? 1 : 0; } // whose guns and engines it sounds like
  fire(o, vis) {
    const e = o.e, W = WEAPONS[o.w], red = this.side(e), w = seenAs(o.w, red & 1) === o.w ? W.snd : 'launch', now = this.c.currentTime, far = Math.hypot(o.x - e.x, o.z - e.z);
    // a heavy shell announces itself where it is going to land, also when the gun is out of sight
    if (w === 'howitzer' || w === 'mortar') { const T = far / W.speed + .5; if (T > 1.2 && Math.random() < .75 && this.at(o.x, o.z).off <= 0) this.fx('whistle', o.x, o.z, { delay: Math.max(0, T - 1.9), off: Math.max(0, 1.9 - T), rate: 1, vary: 0 }); }
    if (!vis(e)) return; this.heat = Math.min(1, this.heat + (w === 'rifle' ? .012 : .02)); const P = (k, x) => this.fx(k, e.x, e.z, x), burst = (gap) => { if (now - (this.entT.get(e.id) || -9) < gap) return false; this.entT.set(e.id, now); return true; };
    if (w === 'rifle') { P('rifle', { rate: red ? .96 : 1.02, vary: .07, group: 'rifle' + (e.id % 3) }); this.near(o, 'bullet', .5); }
    else if (w === 'sniper') { P('sniper'); this.near(o, 'bullet', 1); }
    else if (w === 'cannon') P('tank', { rate: red ? .92 : 1.02, vary: .07 });
    else if (w === 'howitzer') P('how', { rate: red ? .92 : 1 });
    else if (w === 'mortar') { P('how', { rate: red ? 1.55 : 1.7, vol: .34, vary: .06 }); P('launch', { rate: .62, vol: .35 }); }
    else if (w === 'rocket') P('mlrs', { rate: red ? 1.05 : .95, vary: .12 });
    else if (w === 'launch') { if (o.w === 'sam' || o.w === 'navy') P('sam'); else P('launch', { rate: o.w === 'heli' ? 1.12 : o.w === 'atEmp' ? .92 : 1, vary: .08 }); this.motor(e, o, far / W.speed); }
    else if (w === 'mg') { if (burst(.5)) { P('mg', { rate: o.w === 'bunker' ? .97 : o.w === 'hmg' || o.w === 'mgT' ? (red ? .84 : .88) : red ? .9 : .94, vary: .05 }); this.near(o, 'bullet', .8); if (this.vd < 100) P('casing', { delay: .2 }); } }
    else if (w === 'auto') { if (burst(.6)) { P('auto', { rate: red ? .92 : 1.03, vary: .05 }); this.near(o, 'shell', .8); if (this.vd < 100) P('casing', { delay: .3, rate: .7 }); } }
    else if (w === 'flak') { if (burst(.42)) { P('flak', { rate: red ? .9 : 1.06, vary: .05 }); this.near(o, 'shell', .4); } }
  }
  // what the round does at the other end
  near(o, kind, p) {
    if (Math.random() > p) return; const t = this.world?.ents?.get(o.id), hard = t && (t.kind === 'b' || t.d.cls === 'veh'), d = .02 + Math.random() * .08; if (t?.d.alt) return;
    if (hard) { if (kind === 'shell') this.fx('hitmetal', o.x, o.z, { delay: d, vary: .2 }); else if (t.kind !== 'b' && Math.random() < .55) this.fx('hitmetal', o.x, o.z, { delay: d, vol: .4, rate: 1.5, vary: .3 }); if (Math.random() < .3) this.fx('rico', o.x, o.z, { delay: d, vary: .3 }); }
    else { if (Math.random() < .4) this.fx('crack', o.x, o.z, { vary: .3 }); this.fx('hitdirt', o.x, o.z, { delay: d, vol: kind === 'shell' ? 1.3 : 1, vary: .3 }); if (Math.random() < .08) this.fx('rico', o.x, o.z, { delay: d, vary: .3 }); }
  }
  // rocket motor that travels with the missile
  motor(e, o, T) { const b = this.buf.motor; if (!b || T < .15) return; const a = this.at(e.x, e.z), z = this.at(o.x, o.z), v = .20 * this.gain(Math.min(a.D, z.D), 45, 150); if (v < .012) return; T = Math.min(T, 2.8); const t = this.c.currentTime, r = this.voice(b, 0, { pri: 2, pan: a.pan, send: .12, bus: this.smallD, off: 0, rate: 1.1 + Math.random() * .25 }); if (!r) return; r.score = v * 3; const g = r.g.gain; g.setValueAtTime(0.0001, t); g.linearRampToValueAtTime(v, t + .07); g.setTargetAtTime(v * .5, t + .1, T * .5); g.setTargetAtTime(0, t + T, .02); r.p.pan.setValueAtTime(a.pan, t); r.p.pan.linearRampToValueAtTime(z.pan, t + T); r.s.stop(t + T + .15); }
  event(o, vis) {
    if (!this.c) return; const F = (k, x) => this.fx(k, o.x, o.z, x);
    switch (o.t) {
      case 'fire': this.fire(o, vis); break;
      case 'room': { /* a fight behind walls: short bursts without their brightness, now and then a grenade */ const b = o.e, F2 = (k, x) => this.fx(k, b.x, b.z, x); for (let i = 0; i < Math.min(3, o.n); i++) F2('rifle', { vol: .55, rate: .8 + Math.random() * .15, delay: Math.random() * .45 }); if (Math.random() < .14) F2('expm', { vol: .5, rate: .8, delay: .1 }); break; }
      case 'work': if (o.e.d.aid === 'veh' && Math.random() < .35) F('hitmetal', { vol: .22, rate: 1.5, vary: .3 }); break;
      case 'cleared': { const wet = o.e.d.afloat; F(wet ? 'splash' : 'expm', { vol: wet ? 1 : .6, rate: 1.15 }); F(wet ? 'expm' : 'hitdirt', { vol: .5, rate: wet ? .8 : .9, delay: .16 }); break; }
      case 'blast': {
        this.heat = Math.min(1, this.heat + .05); const sea = this.map && heightAt(this.map.H, o.x, o.z) < .1; if (o.w === 'missile') { F('mega', { vary: 0 }); this.burn(o.x, o.z, 60, 1); return; }
        if (o.w === 'seamine') { F('expl', { rate: .72, vol: 1.1 }); F('splash', { rate: .66, vol: 1.6, delay: .05 }); break; }
        if (o.direct) { F('exps', { vol: 1 }); F('hitmetal', { vol: 1.1, rate: .8 }); } else if (sea) F('splash', { rate: o.r > 5 ? .85 : 1.1 }); else if (o.w === 'gun' || o.w === 'gunS' || o.w === 'gunH') { F('exps', { vol: .95, rate: .88 }); F('hitdirt', { vol: 1.6, rate: .7 }); }
        else if (o.w === 'flame') { F('exps', { rate: .8 }); F('ignite', { vol: 1.4, vary: .15 }); } else if (o.w === 'mine') { F('expm', { rate: 1.12, vary: .1 }); F('hitmetal', { rate: .7, vol: 1.2, delay: .02 }); F('debris', { delay: .3, vol: .7 }); } else if (o.w === 'fuel') { F('expl', { rate: .78, vol: 1.2 }); F('ignite', { rate: .7, vol: 1.6, delay: .1 }); }
        else if (o.w === 'mlrs' || o.w === 'mortar') F('expm', { vary: .2, rate: o.w === 'mortar' ? 1.1 : 1 }); else F('expl', { vol: o.w === 'srbm' ? 1.5 : 1, rate: o.w === 'srbm' ? .74 : o.w === 'bomb' ? 1.06 : o.w === 'c4' ? 1.1 : 1, vary: .12 }); break; }
      case 'hit': if (o.w === 'torp') { F('expl', { rate: .8, vol: .9 }); F('splash', { rate: .75, vol: 1.3 }); break; } F('exps', { vol: 1.1, rate: .92 }); F('hitmetal', { vol: 1, delay: .01 }); break;
      case 'die': {
        const e = o.e; if (!vis(e)) return; const G = (k, x) => this.fx(k, e.x, e.z, x); if (e.d.minor) { G('expm', { rate: 1.15, vol: .7 }); G('debris', { delay: .2 }); return; }
        if (e.kind === 'b') { G('expl', { rate: .9 }); G('collapse', { delay: .16, vary: .1 }); G('debris', { delay: 1.7, vol: 1.2 }); G('debris', { delay: 2.9, vol: .7, group: 'd2' }); this.burn(e.x, e.z, 70, 1); }
        else if (e.d.cls !== 'inf') { const small = e.type === 'jeep' || e.type === 'truck'; G('kill', { rate: small ? 1.12 : .97, vol: small ? .85 : 1 }); G('rebound', { delay: e.d.alt ? 1.1 : .8 + Math.random() * .4, vary: .2, vol: e.d.alt ? 1.6 : 1 }); G('ignite', { delay: .25, vary: .2 }); if (e.d.alt) G('expm', { delay: 1.05 }); this.burn(e.x, e.z, 38, .7); } break; }
      case 'burn': this.burn(o.x, o.z, o.T, .7); break;
      case 'board': case 'unboard': if (vis(o.e)) this.fx('rebound', o.e.x, o.e.z, { vol: .16, rate: 1.7, vary: .2 }); break;
      // spades and jacks going down or coming up, and the clank with which they lock
      case 'berm': if (vis(o.e)) this.fx('rebound', o.x, o.z, { vol: .22, rate: .7, vary: .2 }); break;
      case 'rig': if (vis(o.e) && o.e.d.cls === 'veh') { this.fx('rebound', o.e.x, o.e.z, { vol: .3, rate: 1.25, vary: .15 }); this.fx('hitmetal', o.e.x, o.e.z, { vol: .14, rate: .9, delay: .5, vary: .2 }); } break;
      case 'rigged': if (vis(o.e)) { const v = o.e.d.cls === 'veh'; this.fx('hitmetal', o.e.x, o.e.z, { vol: v ? .3 : .12, rate: v ? .62 : 1.1, vary: .1 }); if (v) this.fx('hitdirt', o.e.x, o.e.z, { vol: .5, rate: .7 }); } break;
      case 'placed': if (!o.instant && vis(o.e)) { this.fx('debris', o.e.x, o.e.z, { vol: 1, rate: .85 }); this.fx('rebound', o.e.x, o.e.z, { vol: .5, rate: .7, delay: .15 }); } break;
      case 'sold': if (vis(o.e)) this.fx('collapse', o.e.x, o.e.z, { vol: .5, rate: 1.25 }); break;
      case 'flares': if (vis(o.e)) for (let i = 0; i < 4; i++) this.fx('launch', o.e.x, o.e.z, { vol: .16, rate: 1.8 - i * .1, delay: i * .11 }); break;
      case 'downed': F('expm', { vol: 1, rate: .8 }); F('debris', { vol: .5, delay: .25 }); break;
      case 'launch': if (o.m.big) this.play('siren', { vol: .42, gap: 8, vary: 0 }); this.fx('blastoff', o.e.x, o.e.z, { vary: 0 }); break;
      // the loudest moment of the fly-by falls on the bombs (4 s), the camera pass (2.2 s) and the drop (3 s)
      case 'takeoff': if (vis(o.e)) this.fx('jet', o.e.x, o.e.z, { jet: 'jet' + (1 + (o.e.id & 1)), vol: .42, off: .9, fadeIn: .4, rate: .9 }); break;
      case 'airlift': if (vis({ p: o.p, x: o.x, z: o.z, d: {} })) this.fx('jet', o.x, o.z, { jet: 'jet2', vol: .8, rate: .72, vary: 0 }); break; case 'touch': if (o.e.d.cls !== 'inf' && vis(o.e)) { this.fx('rebound', o.e.x, o.e.z, { vol: .8, rate: .6 }); this.fx('debris', o.e.x, o.e.z, { vol: .5, rate: .7 }); } break;
      case 'power': if (o.k === 'recon') F('jet', { jet: 'jet2', vol: .7, vary: 0 }); else if (o.k === 'para') F('jet', { jet: 'jet2', vol: .8, rate: .72, vary: 0 }); break;
      case 'fell': F('debris', { vol: .45, rate: .7 }); break;
    }
  }
  burn(x, z, dur, k) { this.fires.push({ x, z, k, end: this.c.currentTime + dur }); if (this.fires.length > 24) this.fires.shift(); }
  // ---- loops ----
  loop(k, buf, bus, rate = 1, pan) { if (this.loops[k] || !buf) return this.loops[k]; const c = this.c, s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); let p = null; if (pan) { p = c.createStereoPanner(); g.connect(p); p.connect(bus); } else g.connect(bus); s.start(0, Math.random() * buf.duration); return (this.loops[k] = { s, f, g, p }); }
  setLoop(k, v, tc = .3, pan) { const l = this.loops[k]; if (!l) return; const t = this.c.currentTime; l.g.gain.setTargetAtTime(v, t, tc); if (l.p && pan != null) l.p.pan.setTargetAtTime(pan, t, .15); }
  thunder(delay, k) { if (!this.c) return; const near = k > .72, b = this.buf[near ? 'thunder1' : pick(['thunder2', 'thunder3'])]; const now = this.c.currentTime; if (!b || now - (this.last.thunder ?? -9) < 3) return; this.last.thunder = now; this.voice(b, .30 + k * .55, { pri: 5, rate: .82 + k * .2, delay, bus: this.amb, send: .15 }); }
  begin(theme, fac) { /* fac: number of the army whose people speak, see armyOf() */ this.theme = theme; this.fac = fac; this.queue.length = 0; this.entT.clear(); this.heat = 0; this.fires.length = 0; this.world = null; for (const [id, v] of this.eng) this.release(id, v, .1); if (this.c) this.beds(); }
  // ambience is large, so only what this map needs is decoded; the previous map's loops are let go
  beds() { const t = THEME[this.theme] || THEME.summer; for (const k of ['rain', 'wind', 'howl', 'birds']) if (t[k]) this.need(k); else if (this.loops[k] || this.buf[k]) { if (this.loops[k]) { this.loops[k].s.stop(); this.loops[k].g.disconnect(); delete this.loops[k]; } delete this.buf[k]; } if (this.theme === 'dusk' || this.theme === 'rain') all('thunder').forEach(this.need); }
  // ---- engines ----
  acquire(u) {
    const c = this.c, heli = !!u.d.alt, red = this.side(u), E = heli ? null : u.type === 'mlrs' && red ? ENG.grad : u.type === 'scud' && red ? ENG.maz : u.type === 'td' && red ? ENG.wheels : u.type === 'tank' && !red ? ENG.turb /* M1 Abrams */ : u.type === 'heavy' && red ? ENG.turbH /* T-80U */ : ENG[u.type] || (u.d.loc === 'wheel' ? ENG.truck : ENG.ifv), pre = red ? 's_' : 'n_'; const names = heli ? ['heli_rotor', 'heli_turb'] : [(BOTH[E.set] ? '' : pre) + E.set + '_idle', (BOTH[E.set] ? '' : pre) + E.set + '_load', E.run, ...(u.d.loc === 'track' && E.run !== 'wheels' ? ['squeal'] : [])]; if (names.some((n) => !this.buf[n])) return null;
    const strip = this.strip(), { f, g, p } = strip; f.Q.value = .4; f.frequency.value = 1500; g.gain.value = 0; f.connect(g); g.connect(p); p.connect(this.engB);
    const L = names.map((n, i) => { const s = c.createBufferSource(), a = c.createGain(); s.buffer = this.buf[n]; s.loop = true; a.gain.value = 0; s.connect(a); a.connect(!heli && i < 2 ? f : g); if (heli && !i) { a.disconnect(); a.connect(f); } s.start(0, Math.random() * s.buffer.duration); return { s, a }; });
    const v = { u, E, heli, red, L, strip, f, g, p, det: 1 + ((u.id * 37 % 17) / 17 - .5) * .07, rpm: u.moving ? .7 : 0, vs: clamp(Math.abs(u.spd) / u.d.speed, 0, 1), mv: u.moving, t0: -9, thr: 0, gear: 0 }; v.q = (E ? E.q : 1) * v.det * (red ? .95 : 1.02); this.eng.set(u.id, v); return v;
  }
  release(id, v, tc = .25) { this.eng.delete(id); const t = this.c.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, tc); for (const l of v.L) l.s.stop(t + tc * 6); v.L[0].s.onended = () => { for (const l of v.L) l.a.disconnect(); this.shelve(v.strip); }; }
  engines(dt, world) {
    const c = this.c, t = c.currentTime, veh = [], air = []; let bed = 0, bp = 0, tq = null;
    for (const u of world.units) { const a = !!u.d.alt; if (!u.shown || u.inside || u.dead || (!a && u.d.cls !== 'veh' && u.d.cls !== 'ship') || u.d.role && (u.ph === 'dock' || u.ph === 'in' && u.spd < .1) || u.dive) continue; const q = this.at(u.x, u.z), k = a ? this.gain(q.D, 60, 190) : this.gain(q.D, 42, 150); if (k < .02) continue; (a ? air : veh).push({ u, q, k, r: k * (a || u.moving || u.spd > .5 ? 1 : .5) * (this.eng.has(u.id) ? 1.25 : 1) }); }
    const by = (x, y) => y.r - x.r; veh.sort(by); air.sort(by); const keep = new Map(); for (const x of veh.splice(0, NV)) keep.set(x.u.id, x); for (const x of air.splice(0, NH)) keep.set(x.u.id, x);
    for (const x of veh) { const w = (x.k * (x.u.moving ? 1 : .35)) ** 2; bed += w; bp += w * x.q.pan; } for (const [id, v] of this.eng) if (!keep.has(id)) this.release(id, v);
    let sum = 0; for (const x of keep.values()) sum += x.k ** 2; const mix = 1.3 / Math.sqrt(1 + Math.max(0, sum - .5) * .55), S_ = (p, v, tc = .07) => p.setTargetAtTime(v, t, tc);
    for (const { u, q, k } of keep.values()) {
      const v = this.eng.get(u.id) || this.acquire(u); if (!v) continue; const s = clamp(Math.abs(u.spd) / u.d.speed, 0, 1.2), turn = turned(u.hd, u.phd) / .05; S_(v.p.pan, q.pan, .1);
      if (v.heli) { const low = u.alt < 3 ? .5 : 1; S_(v.g.gain, k * .95 * mix * low, .15); S_(v.f.frequency, clamp(15000 * Math.exp(-(q.D - 34) / 80), 900, 18000), .15); S_(v.L[0].a.gain, .95 + s * .25); S_(v.L[1].a.gain, .22 + (1 - s) * .06); S_(v.L[0].s.playbackRate, (v.red ? .86 : 1) * v.det * (.95 + s * .07), .2); S_(v.L[1].s.playbackRate, (v.red ? .82 : 1) * v.det * (.97 + s * .05), .2); if (u.d.role || u.type === 'harrier') { /* a jet: the turbine alone, pushed hard when it takes off */ const hot = u.ph === 'roll' ? 1 : u.ph === 'fly' ? .62 : u.d.role ? .3 : .5 + s * .2; S_(v.L[0].a.gain, 0); S_(v.L[1].a.gain, 1.5 * hot); S_(v.L[1].s.playbackRate, (v.red ? .60 : .68) * v.det * (.6 + .5 * hot + s * .1), .3); } continue; }
      const E = v.E, go = u.moving || u.spd > .6; if (u.moving && !v.mv) { if (t - v.t0 > 1.3) { v.kick = t; this.fx('rev', u.x, u.z, { rev: 'rev_' + (BOTH[E.set] ? E.set : (v.red ? 's' : 'n') + E.set), rate: v.q / E.q * (E.q ** .7), delay: Math.random() * .12, vol: E.v, vary: .06 }); } } else if (!u.moving && v.mv) { v.t0 = t; if (v.vs > .4 && E.run !== 'wheels') this.fx('brake', u.x, u.z, { rate: (v.red ? .9 : 1) * (E.set === 'tank' || E.set === 'turb' ? .92 : 1.12), vol: .6 + v.vs * .5, vary: .15 }); } v.mv = u.moving;
      // the sim reaches full speed in half a second; the engine takes longer, so it pulls through its gears behind the vehicle
      v.vs += (Math.min(1, s) - v.vs) * (1 - Math.exp(-dt / (s > v.vs ? 1.15 : .4))); const pull = clamp((s - v.vs) * 1.6, 0, 1), kick = t - (v.kick ?? -9) < .55 ? 1 : 0, gf = v.vs * 3.6, gear = Math.min(3, gf | 0); if (gear > v.gear && pull > .05) v.dip = t; v.gear = gear;
      const want = go || kick ? Math.max(kick * .92, t - (v.dip ?? -9) < .16 ? .42 : .50 + .44 * Math.min(1, gf - gear) * (.45 + pull * .55) + pull * .12) : 0; v.rpm += (want - v.rpm) * (1 - Math.exp(-dt / (want > v.rpm ? .16 : .42))); const load = go || kick ? clamp(.42 + pull * .6 + kick * .3 + Math.min(.3, turn * .2), 0, 1) : 0; v.thr += (load - v.thr) * (1 - Math.exp(-dt / .18));
      const x = smooth(.14, .52, v.rpm), run = clamp(v.vs * .55 + s * .45, 0, 1.1); S_(v.g.gain, k * E.v * mix, .12); S_(v.f.frequency, Math.min(16000, 3400 + 8600 * v.thr ** 1.4) * clamp(Math.exp(-(q.D - 30) / 130), .25, 1));
      S_(v.L[0].a.gain, Math.cos(x * 1.5708) * .62); S_(v.L[0].s.playbackRate, v.q * (.94 + v.rpm * .72)); S_(v.L[1].a.gain, Math.sin(x * 1.5708) * (.62 + v.thr * .5)); S_(v.L[1].s.playbackRate, v.q * (.66 + v.rpm * .44));
      S_(v.L[2].a.gain, run > .02 ? run ** .8 * (E.run === 'wheels' ? .34 : .50) : 0, .09); S_(v.L[2].s.playbackRate, E.rq * v.det * (.55 + run * .5)); if (v.L[3]) { S_(v.L[3].a.gain, go ? Math.min(.26, turn * .22 * Math.min(1, s * 2.5) + run * .035) : 0, .12); S_(v.L[3].s.playbackRate, v.det * (E.set === 'tank' || E.set === 'turb' ? .84 : 1.08) * (.85 + run * .3)); }
      const tr = u.d.turret ? turned(u.tur, u.ptur) / .05 * k : 0; if (tr > .12 && (!tq || tr > tq.tr)) tq = { tr, q, k };
    }
    this.loop('bed', this.buf.bed, this.engB, 1, true); this.setLoop('bed', Math.min(.5, Math.sqrt(bed) * .42), .4, bed ? clamp(bp / bed, -.7, .7) : 0); this.loop('turret', this.buf.turret, this.engB, 1, true); this.setLoop('turret', tq ? .13 * tq.k * Math.min(1, tq.tr) : 0, .06, tq?.q.pan);
  }
  update(dt, world, engine) {
    if (!this.c || !world) return; this.world = world; if (engine.cam?.aspect) this.asp = engine.cam.aspect; this.view(engine.focus.x, engine.focus.z, world.map); this.heat = Math.max(0, this.heat - dt * .035); this.music.intensity = this.heat;
    // the game keeps calling this while a menu is open: with the world standing still the engines go quiet
    this.still = world.time === this.wt ? this.still + dt : 0; this.wt = world.time; if (this.still > .3) { if (!this.hushed) { this.hushed = true; this.quiet(true); } return; } this.hushed = false;
    this.et = (this.et || 0) + dt; if (this.et >= .05) { this.engines(this.et, world); this.et = 0; } this.ut = (this.ut || 0) + dt; if (this.ut < .2) return; this.ut = 0; const b = this.buf, now = this.c.currentTime, z = 1.3 - this.vd / 260;
    let wet = 0; for (let i = 0; i < 12; i++) { const a = i * .5236; for (const r of [18, 40]) if (heightAt(world.map.H, this.vx + Math.cos(a) * r, this.vz + Math.sin(a) * r) < .2) wet += r === 18 ? 1 : .6; }
    const T = THEME[this.theme] || THEME.summer; this.loop('waves', b.waves, this.amb); this.setLoop('waves', Math.min(.8, wet / 11) * Math.max(.45, z), .8); /* showers come and go: the sound follows, and is only fetched when the first one falls */ const V = { ...T }, fall = this.fall; if (fall != null && this.theme !== 'winter') { V.rain = .66 * Math.pow(fall, .8); V.birds = T.birds * (1 - .85 * fall); V.wind = T.wind * (.85 + .4 * fall); if (V.rain > .02) this.need('rain'); if (fall > .6) all('thunder').forEach(this.need); } if (fall != null && this.theme === 'winter') { V.wind = T.wind * (.7 + .7 * fall); V.howl = T.howl * (.55 + .65 * fall); } if (this.sand) { V.wind = T.wind * (.8 + .9 * this.sand); V.howl = T.howl * (.6 + 3.2 * this.sand); } for (const k of ['wind', 'howl', 'rain', 'birds']) if (V[k] && b[k]) { this.loop(k, b[k], this.amb); this.setLoop(k, V[k] * (k === 'rain' ? 1 : k === 'birds' ? (1 - this.heat) * (1 - (this.dark || 0)) : .7 + this.vd / 300), .9); }
    // one crackle for all fires near the view, placed at their loudness-weighted middle
    let fv = 0, fp = 0; this.fires = this.fires.filter((f) => f.end > now); for (const f of this.fires) { const q = this.at(f.x, f.z), w = (this.gain(q.D, 36, 115) * f.k * Math.min(1, (f.end - now) / 8)) ** 2; fv += w; fp += w * q.pan; } for (const e of world.blds || []) if (!e.dead && e.build >= 1 && e.hp < e.mhp * .4 && e.shown !== false) { const q = this.at(e.x, e.z), w = (this.gain(q.D, 36, 115) * .7) ** 2; fv += w; fp += w * q.pan; }
    this.loop('fire', b.fire, this.engB, 1, true); this.setLoop('fire', Math.min(.55, Math.sqrt(fv) * .5), .5, fv ? clamp(fp / fv, -.8, .8) : 0);
  }
  quiet(keepAir) { if (!this.c) return; for (const k in this.loops) if (!keepAir || this.loops[k].p) this.setLoop(k, 0, .3); for (const [id, v] of [...this.eng]) this.release(id, v, .12); if (!keepAir) this.queue.length = 0; }
}
