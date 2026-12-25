"""Performance and mixing engine: turns written parts (see tracks.py) into audio. 48 kHz throughout.
Pattern language for guitars, one string per bar, tokens separated by spaces, default grid 16 steps:
  <art><offset>[:steps]   art: m palm-muted power chord, M accented mute, o open power chord, n single note, p muted single note,
                          t tremolo-picked note (16ths), x dead stop, h pinch harmonic; '.' = rest; '~' = hold the previous note
  o5>7:4                  slide from +5 to +7. Offsets are semitones above the tuning root.
Drums: one 16-character string per lane; X accent, x normal, o soft, g ghost, r 32nd double, '.' rest."""
import hashlib, os, pickle, re, sys, numpy as np, numba as nb
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, lfilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from nam import Nam
SR = 48000; db = lambda x: 10 ** (x / 20)
# ---------- filters ----------
def sos(kind, f, n=2): return butter(n, f, kind, fs=SR, output='sos')
def hp(x, f, n=2): return sosfilt(sos('hp', f, n), x, axis=0)
def lp(x, f, n=2): return sosfilt(sos('lp', f, n), x, axis=0)
def rbj(kind, f, g=0, q=.7):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c, s = np.cos(w), np.sin(w); al = s / (2 * q); r = 2 * np.sqrt(A) * al
    if kind == 'pk': b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    elif kind == 'ls': b = [A * ((A + 1) - (A - 1) * c + r), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - r)]; a = [(A + 1) + (A - 1) * c + r, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - r]
    else: b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]; a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    return np.r_[b, a] / a[0]
def eq(x, *bands):
    for b in bands: c = rbj(*b); x = sosfilt(c[None] / 1.0, x, axis=0)
    return x
# ---------- dynamics ----------
@nb.njit(cache=True, fastmath=True)
def _env(d, a, r):
    y = np.empty_like(d); e = 0.0
    for i in range(len(d)): e += (a if d[i] > e else r) * (d[i] - e); y[i] = e
    return y
def comp_gain(x, thr, ratio, att=.01, rel=.12, knee=6, det=None):
    s = det if det is not None else (x if x.ndim == 1 else abs(x).max(1)); e = _env(np.abs(s).astype(np.float64), 1 - np.exp(-1 / (att * SR)), 1 - np.exp(-1 / (rel * SR))); L = 20 * np.log10(e + 1e-7) - thr
    o = np.where(L < -knee / 2, 0, np.where(L > knee / 2, L, (L + knee / 2) ** 2 / (2 * knee))); return db(-o * (1 - 1 / ratio))
def comp(x, *a, make=0, **k): g = comp_gain(x, *a, **k) * db(make); return x * (g if x.ndim == 1 else g[:, None])
def sat(x, drive): k = db(drive); return np.tanh(x * k + .06) / k - np.tanh(.06) / k      # soft, slightly asymmetric
def ovs(x, fn, n=4):
    from scipy.signal import resample_poly
    return resample_poly(fn(resample_poly(x, n, 1, axis=0)), 1, n, axis=0)[:len(x)]
# ---------- oscillators ----------
@nb.njit(cache=True, fastmath=True)
def _osc(f, ph, kind, pw):
    y = np.empty(len(f), np.float32); p = ph
    for i in range(len(f)):
        d = f[i] / 48000.; p += d
        if p >= 1: p -= 1
        def_ = 0.0
        if p < d: t = p / d; def_ = t + t - t * t - 1
        elif p > 1 - d: t = (p - 1) / d; def_ = t * t + t + t + 1
        if kind == 0: y[i] = 2 * p - 1 - def_
        else:
            q = p - pw
            if q < 0: q += 1
            e2 = 0.0
            if q < d: t = q / d; e2 = t + t - t * t - 1
            elif q > 1 - d: t = (q - 1) / d; e2 = t * t + t + t + 1
            y[i] = (1.0 if p < pw else -1.0) + def_ - e2 - (2 * pw - 1)
    return y
@nb.njit(cache=True, fastmath=True)
def _ladder(x, fc, res, drive):
    y = np.empty(len(x), np.float32); a = b = c = d = 0.0
    for i in range(len(x)):
        for _ in range(2):                                                                      # 2x zero-order oversampling
            g = 1 - np.exp(-2 * np.pi * fc[i] / 96000.); u = np.tanh(drive * (x[i] - 4 * res * (d - .5 * x[i]))); a += g * (u - np.tanh(a)); b += g * (np.tanh(a) - np.tanh(b)); c += g * (np.tanh(b) - np.tanh(c)); d += g * (np.tanh(c) - np.tanh(d))
        y[i] = d
    return y
hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12)
def adsr(n, a, d, s, r, hold):
    t = np.arange(n) / SR; e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4))); h = int(hold * SR)
    if h < n: e[h:] = e[min(h, n - 1)] * np.exp(-(t[h:] - t[h]) / r)
    return e
def synth(m, dur, rng, voices=2, det=8, kind='saw', cut=900, env=2500, dec=.2, sus=.3, res=.3, att=.004, rel=.08, sub=0, drive=1.5, pw=.4, glide=None, vib=0, spread=1.):
    n = int((dur + rel * 5) * SR); t = np.arange(n) / SR; out = np.zeros((n, 2), np.float32); mm = np.full(n, float(m))
    if glide is not None: mm = glide[0] + (m - glide[0]) * (1 - np.exp(-t / glide[1]))
    if vib: mm = mm + vib * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - .25) * 3, 0, 1)
    for v in range(voices):
        c = (v - (voices - 1) / 2) / max(1, (voices - 1) / 2) if voices > 1 else 0; o = _osc(hz(mm + c * det / 100 + rng.normal(0, .012)), rng.random(), 0 if kind == 'saw' else 1, pw)
        p = .5 + .5 * c * spread; out += np.stack([o * np.sqrt(1 - p), o * np.sqrt(p)], 1).astype(np.float32)
    if sub: out += (sub * _osc(hz(mm - 12), 0, 1, .5))[:, None]
    fc = np.clip(cut + env * adsr(n, .002, dec, sus, .1, dur), 40, 15000); y = np.stack([_ladder((out[:, k] / np.sqrt(voices)).astype(np.float64), fc, res, drive) for k in (0, 1)], 1)
    return y * adsr(n, att, max(dec * 2, .1), max(sus, .6), rel, dur)[:, None]
# ---------- space ----------
def make_ir(sec, seed, bright=6000, pre=.012, low=1., er=.5):
    r = np.random.default_rng(seed); n = int(sec * 1.3 * SR); t = np.arange(n) / SR; o = np.zeros((n, 2))
    for lo, hi, k in ((60, 250, low), (250, 1000, 1), (1000, 3000, .85), (3000, bright, .6), (bright, 16000, .32)): o += sosfilt(butter(2, (lo, hi), 'bp', fs=SR, output='sos'), r.normal(0, 1, (n, 2)), axis=0) * np.exp(-6.9 * t / (sec * k))[:, None] * (1 if k > .5 else .5)
    o *= (1 - np.exp(-t / .015))[:, None]
    for _ in range(14): i = int(r.uniform(.004, .06) * SR); o[i, r.integers(0, 2)] += er * r.choice([-1, 1]) * 9 * np.exp(-i / SR / .03)
    o = np.concatenate([np.zeros((int(pre * SR), 2)), o]); return o / np.sqrt((o ** 2).sum(0)).mean()
def rev(x, ir): x = x if x.ndim == 2 else np.repeat(x[:, None], 2, 1); return np.stack([fftconvolve(x[:, k], ir[:, k])[:len(x)] for k in (0, 1)], 1)
def delay(x, sec, fb=.35, n=6, cut=3500, ping=True):
    y = np.zeros_like(x); d = int(sec * SR); s = x.copy()
    for k in range(1, n + 1):
        s = lp(hp(s, 220), cut) * (1 if k == 1 else fb)
        if ping: s = s[:, ::-1]
        if d * k < len(x): y[d * k:] += s[:len(x) - d * k]
    return y
def put(buf, i, x, g=1.):
    i = int(i); a = max(0, -i); b = min(len(x), len(buf) - i)
    if b > a: buf[i + a:i + b] += x[a:b] * g
def shift(x, semi, n=None):
    """Resample by a (possibly time-varying) number of semitones, cubic interpolation."""
    if np.ndim(semi) == 0:
        r = 2 ** (semi / 12); n = min(int(len(x) / r) - 3, n or 1 << 40)
        if abs(semi) < 1e-4: return x[:n]
        p = np.arange(n) * r
    else: p = np.cumsum(2 ** (np.asarray(semi) / 12)); p = p[p < len(x) - 3]
    if x.ndim == 1: return map_coordinates(x, [p], order=3, mode='constant', prefilter=True).astype(np.float32)
    return np.stack([map_coordinates(x[:, k], [p], order=3, mode='constant') for k in range(x.shape[1])], 1).astype(np.float32)
# ---------- song clock and pattern parsing ----------
TOK = re.compile(r'^([mMonptxhk])(-?\d+)(?:>(-?\d+))?(?::(\d+))?$')
def parse_bar(s, grid=16):
    ev = []; p = 0
    for w in s.split():
        if w[0] in '.~':
            n = int(w[2:]) if len(w) > 1 else 1
            if w[0] == '~': ev[-1][3] += n
        else:
            m = TOK.match(w); assert m, f'bad token {w!r} in {s!r}'; n = int(m[4] or 1); ev.append([p, m[1], (int(m[2]), int(m[3]) if m[3] else None), n])
        p += n
    assert p == grid, f'bar has {p} of {grid} steps: {s!r}'; return ev
class Song:
    def __init__(s, name, bpm, root, bars, seed=1, title='', key=''):
        s.name, s.bpm, s.root, s.bars, s.title, s.key = name, bpm, root, bars, title, key; s.rng = np.random.default_rng(seed); s.seed = seed; s.bar = 240 / bpm; s.tail = 0
        s.g, s.b, s.l, s.d, s.s = [], [], [], [], []; s.marks = []
    def at(s, bar, step=0, grid=16): return (bar + step / grid) * s.bar
    def seq(s, bar, bars, grid=16):
        for i, b in enumerate(bars):
            for p, a, o, n in parse_bar(b, grid): yield s.at(bar + i, p, grid), n * s.bar / grid, a, o
# ---------- guitars ----------
def perform_guitar(song, ev, bank, take, transpose=0, tight=1.):
    """One continuous DI take. `take` picks a disjoint pool of samples per side, so left and right never play the same recording."""
    r = np.random.default_rng(song.seed * 100 + take); n = int((song.bars * song.bar + 3) * SR); y = np.zeros(n, np.float32); gate = np.zeros(n, np.float32); last = {}; drift = r.normal(0, 1.5) / 100
    side = 'L' if take % 2 == 0 else 'R'; ev = sorted(ev)
    def pick(kind, m, maxs=7):
        L = bank[kind]; c = [s for s in L if abs(s['m'] - m) <= maxs and (s['side'] == side or (s['side'] == '7' and (s['id'] + take) % 2 == 0))] or [s for s in L if abs(s['m'] - m) <= 9]
        c = sorted(c, key=lambda s: abs(s['m'] - m) + (2.5 if s['side'] != '7' and s['m'] - m > 3 else 0))[:5 if kind == 'pm' else 3]; c = [s for s in c if s['id'] != last.get(kind)] or c; s = c[r.integers(0, len(c))]; last[kind] = s['id']; return s
    for k, (t, dur, a, (o, o2)) in enumerate(ev):
        nxt = ev[k + 1][0] if k + 1 < len(ev) else 1e9; m = song.root + o + transpose + drift; hit = t + np.clip(r.normal(0, .0022), -.005, .005) * tight + (.0012 if take > 1 else 0); L = min(dur, nxt - t); g = db(r.normal(0, .8)); reps = 1
        if a == 't': reps = max(1, round(dur / (song.bar / 16)))
        for j in range(reps):
            h = hit + j * song.bar / 16; D = L if reps == 1 else song.bar / 16; N = int((D + .05) * SR)
            if a in 'mM': s = pick('pm', m); x = shift(s['x'], m - s['m'], N); x = x * (1.25 if a == 'M' else 1)
            elif a == 'o': s = pick('sus', m); x = shift(s['x'], m - s['m'] + .055 + (0 if o2 is None else glide(N, o2 - o, min(.09, D * .4), D)), N)   # +5.5 cents: held chords settle flat of their attack
            elif a == 'x': s = pick('pm', m); x = shift(s['x'], m - s['m'], N); tt = np.arange(len(x)) / SR; x = x * np.exp(-tt / .022)
            elif a in 'ntphk':
                q = m + 12 * (a == 'h'); s = pick('one', q, 3); N2 = N; v = np.zeros(N2)
                if o2 is not None: v = v + glide(N2, o2 - o, min(.08, D * .4), D)
                if a == 'n' and D > .35: tt = np.arange(N2) / SR; v = v + .22 * np.sin(2 * np.pi * (5.2 + r.normal(0, .2)) * tt) * np.clip((tt - .22) * 4, 0, 1)
                if a == 'k': tt = np.arange(N2) / SR; v = v - 1.0 * np.exp(-tt / .05)                     # pre-bend scoop
                x = shift(s['x'], q - s['m'] + v, N)
                if a in 'pt':
                    tt = np.arange(len(x)) / SR; lo = lp(x, 620, 1); x = lo * np.exp(-tt / (.16 if a == 'p' else .5)) + (x - lo) * np.exp(-tt / (.045 if a == 'p' else .3)); x = x * (1.15 if j % 2 == 0 else .95)
                if a == 'h': x = hp(x, 900) * 2.2
            x = x[:N].copy(); f = int((.012 if a in 'mMx' else .02) * SR); e = min(len(x), int(D * SR)); 
            if e < len(x): x[e:] = 0
            if e > f: x[e - f:e] *= np.linspace(1, 0, f) ** 1.5
            i = int(h * SR); y[max(0, i - 48):i] *= np.linspace(1, 0, 48)[-(i - max(0, i - 48)):] if i > 0 else 1; y[i:] = 0; put(y, i, x, g); gate[i:i + e] = 1
    k = int(.004 * SR); gate = np.maximum(gate, 0); return y, lfilter([1 - np.exp(-1 / (.009 * SR))], [1, -np.exp(-1 / (.009 * SR))], np.concatenate([gate[k:], np.zeros(k)]))
def glide(n, d, t, total): p = np.arange(n) / SR; a = max(.02, total * .35); return d * np.clip((p - a) / t, 0, 1)
class Rig:
    """Pedal-tight high-pass -> captured amp (NAM) -> 4x12 cabinet blend -> post EQ."""
    def __init__(s, D, work): s.D, s.work = D, work; s.amps = {}; s.irs = {}
    def ir(s, n):
        if n not in s.irs: import soundfile as sf; h, sr = sf.read(f'{s.D}/ir/{n}.wav'); h = h[:3000]; h = h * np.r_[np.ones(2000), np.linspace(1, 0, 1000)]; s.irs[n] = h / np.sqrt((h ** 2).sum())
        return s.irs[n]
    def amp(s, di, name, drive=0., cut=95):
        x = hp(hp(di, cut), 45).astype(np.float32) * db(drive); key = hashlib.md5(x.tobytes() + name.encode()).hexdigest()[:16]; f = f'{s.work}/cache/{key}.npy'
        if os.path.exists(f): return np.load(f).astype(np.float32) / 16384
        a = s.amps.get(name) or s.amps.setdefault(name, Nam(f'{s.D}/nam/{name}.nam')); y = a(x); y = hp(y, 20).astype(np.float32); os.makedirs(s.work + '/cache', exist_ok=True); np.save(f, np.round(np.clip(y, -1.99, 1.99) * 16384).astype(np.int16)); return y
    def cab(s, y, mix): return sum(g * fftconvolve(y, s.ir(n))[:len(y)] for n, g in mix.items())
AMP = dict(evh='Helga_B_5150_BlockLetter_-_Boosted', pv='Helga_B_6505+_Red_ch_-_MXR_Drive', drift='Tudor_N_Driftwood_Nightmare_Low_Gain___TS', jcm="Tim_R_JCM2000_L2_G6_805'd", hm2='Peter_N_HM-2_V5_L10_H10_D0_Std_ESR-0.0004')
def norm(x, r=.1, only=None): e = x if only is None else x[only > .5]; return x * (r / (np.sqrt(np.mean(e ** 2)) + 1e-9)) if len(e) else x
def rhythm_guitars(song, bank, rig, amps=('evh', 'drift'), quad=True, drive=0, tight=1.):
    out = 0
    from concurrent.futures import ThreadPoolExecutor
    def one(k): di, gate = perform_guitar(song, song.g, bank, k, tight=tight); return rig.amp(di, AMP[amps[k % 2] if k < 2 else amps[1 - k % 2]], drive - (3 if k > 1 else 0)), gate
    with ThreadPoolExecutor(3) as ex: takes = list(ex.map(one, range(4 if quad else 2)))
    for k, (y, gate) in enumerate(takes):
        y = rig.cab(y, {'V30-P2-audix-i5': .75, 'V30-P1-sene935': .35} if k % 2 == 0 else {'V30-P2-audix-i5': .6, 'V30-P2-sene935': .5}); y = norm(y * gate, .1, gate)
        pan = (-1 if k % 2 == 0 else 1) * (1. if k < 2 else .72); g = 1. if k < 2 else .55; out = out + np.stack([y * np.sqrt((1 - pan) / 2), y * np.sqrt((1 + pan) / 2)], 1) * g
    out = hp(out, 82, 3); return eq(out, ('pk', 125, 1.5, 1.), ('pk', 300, -4.5, .8), ('pk', 1500, 2.5, .8), ('pk', 2600, 2., 1.), ('pk', 4100, -1.5, 3.), ('hs', 7000, 1.))
def lead_guitar(song, ev, bank, rig, amp='jcm', tr=0, width=.35):
    out = 0
    for k in (0, 1):
        di, gate = perform_guitar(song, ev, bank, 10 + k, transpose=tr); y = rig.cab(rig.amp(di, AMP[amp], 1), {'V30-P2-audix-i5': .5, 'V30-P1-opus87': .5}); y = norm(y * gate, .1, gate); p = width * (1 if k else -1); out = out + np.stack([y * np.sqrt((1 - p) / 2), y * np.sqrt((1 + p) / 2)], 1)
    return eq(hp(out, 180), ('pk', 400, -2, 1), ('pk', 1800, 2.5, .9), ('hs', 6500, -2))
# ---------- bass ----------
def perform_bass(song, bank, rig, grit=1.):
    r = np.random.default_rng(song.seed + 77); n = int((song.bars * song.bar + 3) * SR); y = np.zeros(n, np.float32); last = None; ev = sorted(song.b)
    for k, (t, dur, a, (o, o2)) in enumerate(ev):
        nxt = ev[k + 1][0] if k + 1 < len(ev) else 1e9; D = min(dur, nxt - t); m = song.root - 12 + o; c = sorted(bank['sus'], key=lambda s: abs(s['m'] - m) + .01 * r.random())[:4]; c = [s for s in c if s['id'] != last] or c; s = c[r.integers(0, len(c))]; last = s['id']; N = int((D + .02) * SR)
        x = shift(s['x'], m - s['m'] + (0 if o2 is None else glide(N, o2 - o, .06, D)), N).copy()
        if a in 'mMpx': tt = np.arange(len(x)) / SR; lo = lp(x, 350, 1); x = lo + (x - lo) * np.exp(-tt / .16)
        e = min(len(x), int((D * (.94 if a in 'mMpx' else 1)) * SR)); x = x[:e]; f = min(e, int(.012 * SR)); x[-f:] *= np.linspace(1, 0, f); i = int((t + np.clip(r.normal(.001, .0015), -.003, .005)) * SR); y[i:] = 0; put(y, i, x, db(r.normal(0, .5)))
    y = comp(y, -20, 4, .004, .12, make=5); sub = comp(lp(y, 130, 3), -20, 5, .01, .15, make=4); 
    d = rig.amp(hp(y, 120), AMP['jcm'], 2); d = rig.cab(d, {'V30-P1-opus87': 1}); d = eq(hp(d, 150), ('pk', 300, -3, 1), ('pk', 900, -2.5, 1.4), ('pk', 2200, 2.5, 1), ('hs', 5000, -5)); clean = eq(hp(y, 130), ('pk', 2600, 4, .8))
    act = (abs(y) > 1e-4).astype(float); sub = eq(sub, ('pk', 36, -6, 1.1), ('pk', 85, 2, 1.)); return norm(sub, .1, act) * .78 + grit * .46 * norm(d, .1, act) + .22 * norm(clean, .1, act)
# ---------- drums ----------
LANE = dict(K=('KDrumR', 'kick'), S=('Snare', 'snare'), Z=('SnareRimShot', 'snare'), I=('SnareRim', 'snare'), H=('HihatClosed', 'cym'), h=('HihatSemiOpen', 'cym'), O=('HihatOpen', 'cym'), P=('HihatPedal', 'cym'), R=('RideR', 'cym'), B=('RideRBell', 'cym'),
    C=('CrashL', 'cym'), D=('CrashR', 'cym'), X=('ChinaR', 'cym'), Y=('ChinaL', 'cym'), s=('SplashL', 'cym'), c=('CrashLStopped', 'cym'), **{'1': ('Tom1', 'toms'), '2': ('Tom2', 'toms'), '3': ('FTom1', 'toms'), '4': ('FTom2', 'toms')})
VEL = dict(X=1., x=.84, o=.6, g=.28, r=.8)
def perform_drums(song, D):
    r = np.random.default_rng(song.seed + 5); n = int((song.bars * song.bar + 4) * SR); B = {k: np.zeros(n, np.float32) for k in ('kick', 'click', 'snare')}; B.update({k: np.zeros((n, 2), np.float32) for k in ('toms', 'oh', 'room', 'cym')}); last = {}; kicks, snares = [], []
    pan = {'1': -.45, '2': -.1, '3': .3, '4': .6, 'H': .45, 'h': .45, 'O': .45, 'P': .45, 'R': -.5, 'B': -.5}; feel = {'S': .0025, 'Z': .0025, 'H': -.001, 'R': -.001}
    for bar, lanes in song.d:
        for lane, pat in lanes.items():
            pat = pat.replace(' ', '').replace('|', ''); G = len(pat); assert G in (12, 16, 24, 32), (bar, lane, pat); inst, bus = LANE[lane]; L = D[inst]
            for i, ch in enumerate(pat):
                if ch == '.': continue
                for j in range(2 if ch == 'r' else 1):
                    v = VEL[ch] * (1 + r.normal(0, .035)) * (.86 if j else 1); 
                    if lane in 'Hh' and G == 16 and i % 2: v *= .86
                    t = song.at(bar, i, G) + j * song.bar / G / 2 + np.clip(r.normal(0, .0016), -.004, .004) + feel.get(lane, 0); q = np.clip(v, 0, 1); k = int(np.clip(q ** 1.3 * (len(L) - 1) + r.integers(-2, 3), 0, len(L) - 1))
                    if k == last.get(lane): k = k - 1 if k else min(1, len(L) - 1)
                    last[lane] = k; h = L[k]; g = q ** 1.1 * (L[-1]['p'] / max(h['p'], 1e-6)) ** .35; p = int(t * SR); c = h['close']
                    if bus == 'kick': g = max(g, .55); kicks.append((t, q)); put(B['kick'], p, c, g); put(B['click'], p, h['click'], g)
                    elif bus == 'snare': put(B['snare'], p, c, g); snares.append((t, q, lane))
                    else: a = (1 + pan.get(lane, 0)) / 2; st = np.stack([c * np.sqrt(1 - a), c * np.sqrt(a)], 1); put(B[bus], p, st, g)
                    put(B['oh'], p, h['oh'], g * (.35 if bus == 'kick' else 1)); put(B['room'], p, h['room'], g * (.6 if bus == 'kick' else 1))
    return B, kicks, snares
def mix_drums(song, D, irs, room=1., snare_verb=.16, trig=.5, tone=0, layer=None):
    B, kicks, snares = perform_drums(song, D); n = len(B['kick']); r = np.random.default_rng(3)
    t = np.arange(int(.22 * SR)) / SR; subk = np.sin(2 * np.pi * np.cumsum(47 + 95 * np.exp(-t / .018)) / SR) * np.exp(-t / .075); subk[-480:] *= np.linspace(1, 0, 480); s = np.zeros(n, np.float32)
    for (tk, v) in kicks: put(s, tk * SR, subk, v)
    k = norm(B['kick'], .1) if kicks else B['kick']; pk = lambda x: x / (np.percentile(abs(x), 99.95) + 1e-9)
    kick = eq(comp(pk(B['kick']) * .5, -16, 4, .012, .08, make=4), ('pk', 62, 4, 1.2), ('pk', 350, -9, .8), ('pk', 3600, 7, .9), ('hs', 8000, 3)) + s * .42 + eq(hp(pk(B['click']) * .5, 1800), ('pk', 4200, 5, 1)) * trig
    # snare: close mic + tuned body + crack, plate reverb
    ts = np.arange(int(.18 * SR)) / SR; body = np.sin(2 * np.pi * np.cumsum(188 + 60 * np.exp(-ts / .01)) / SR) * np.exp(-ts / .05); crack = hp(r.normal(0, 1, len(ts)), 1800) * np.exp(-ts / .035) * .5; tr = np.zeros(n, np.float32)
    for (tk, v, ln) in snares:
        if v > .5 and ln != 'I': put(tr, tk * SR, body * .5 + crack * .35, v); 
        if layer is not None and v > .7: put(tr, tk * SR, layer, v)
    sn = eq(comp(pk(B['snare']) * .55, -14, 4, .008, .1, make=4), ('pk', 195, 4, 1.2), ('pk', 480, -5, 1.), ('pk', 1000, -2, 1.), ('pk', 3500, 4, .8), ('hs', 9000, 3)) + tr * .30
    sv = rev(hp(sn, 250), irs['plate']) * snare_verb; toms = eq(pk(B['toms']) * .5, ('pk', 90, 5, 1.), ('pk', 450, -8, .8), ('pk', 4000, 5, .8)) if abs(B['toms']).max() > 0 else B['toms']
    oh = eq(hp(B['oh'], 320), ('pk', 800, -2, 1), ('hs', 9000, -.5)) * 2.2 + eq(hp(B['cym'], 450), ('hs', 9000, -1)) * 1.6; rm = comp(eq(hp(B['room'], 90), ('pk', 400, -4, .8)) * 3, -26, 8, .003, .14, make=9) * .5 * room
    mix = kick[:, None] * .95 + (sn * .95)[:, None] + sv + toms * .95 + oh * .72 + rm * .5; par = comp(mix, -28, 10, .002, .09, make=11); mix = mix + .28 * par
    mix = eq(mix, ('pk', 240, -2, 1.)); return ovs(mix, lambda x: sat(x, 6.), 2) * .9, kicks
# ---------- orchestra / samplers ----------
def sampler(song, B, ev, n, atk=.0, rel=.15, hum=.006, cresc=None, seed=0, wid=1.):
    """ev: (time, dur, midi, vel). atk: how early to start slow samples."""
    r = np.random.default_rng(song.seed + 50 + seed); y = np.zeros((n, 2), np.float32); last = None
    for t, dur, m, v in ev:
        c = sorted(B, key=lambda s: abs(s['m'] - m) + .3 * r.random())[:2]; c = [s for s in c if s['id'] != last] or c; s = c[0]; last = s['id']; N = int((dur + rel * 4 + atk) * SR); x = shift(s['x'], m - s['m'], N).copy(); e = int((dur + atk) * SR)
        if e < len(x): x[e:] *= np.exp(-np.arange(len(x) - e) / (rel * SR))[:, None]
        f = min(len(x), 2400); x[-f:] *= np.linspace(1, 0, f)[:, None]; put(y, (t - atk + r.normal(0, hum)) * SR, x if x.shape[1] == 2 else np.repeat(x, 2, 1), v)
    return y
def hits(song, B, ev, n, seed=0, pitch=0, var=.15):
    r = np.random.default_rng(song.seed + 90 + seed); y = np.zeros((n, 2), np.float32); last = -1
    for t, v, *k in ev:
        i = k[0] if k else r.integers(0, len(B)); i = (i + (i == last and not k)) % len(B); last = i; x = B[i]['x']; x = shift(x, pitch + r.normal(0, var)); put(y, (t + r.normal(0, .002)) * SR, x if x.shape[1] == 2 else np.repeat(x, 2, 1), v)
    return y
# ---------- synthetic colour ----------
def air_siren(dur, lo=300, hi=620, cyc=4.5, seed=0):
    n = int(dur * SR); t = np.arange(n) / SR; u = .5 - .5 * np.cos(2 * np.pi * t / cyc); f = lo + (hi - lo) * u ** .8; y = sum(a * _osc(f * r, .1 * k, 1, .5) for k, (r, a) in enumerate(((1, .6), (1.2, .5), (2.003, .15)))); y = lp(hp(y, 250), 2600); e = np.clip(np.minimum(t / 1.5, (dur - t) / 1.2), 0, 1); return np.stack([y, np.roll(y, 300)], 1) * e[:, None] * .3
MORSE = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split()))
def morse(text, unit=.06, f=740):
    out = []
    for ch in text:
        for s in MORSE.get(ch, ''): out += [(1, unit * (1 if s == '.' else 3)), (0, unit)]
        out.append((0, unit * (2 if ch != ' ' else 5)))
    e = np.concatenate([np.full(int(d * SR), float(v)) for v, d in out]); e = lfilter([.01], [1, -.99], e); t = np.arange(len(e)) / SR; return np.sin(2 * np.pi * f * t) * e
def radio_bed(dur, seed=0):
    r = np.random.default_rng(seed); n = int(dur * SR); w = r.normal(0, 1, n); a = np.interp(np.arange(n), np.linspace(0, n, max(4, int(dur * 5))), r.uniform(.1, 1, max(4, int(dur * 5))) ** 2); t = np.arange(n) / SR; het = np.sin(2 * np.pi * np.cumsum(1100 + 500 * np.interp(t, np.linspace(0, dur, 9), r.uniform(-1, 1, 9))) / SR) * .12; y = sosfilt(butter(2, (420, 2700), 'bp', fs=SR, output='sos'), w * a + het * a[::-1]); cr = (r.random(n) < 6 / SR) * r.normal(0, 30, n); y = y + lp(hp(cr, 600), 5000); return np.stack([y, .7 * y + .3 * np.roll(y, 911)], 1) * .2
def riser(dur, seed=0, lo=300, hi=9000):
    n = int(dur * SR); t = np.arange(n) / n; r = np.random.default_rng(seed); w = r.normal(0, 1, (n, 2)); f = lo * (hi / lo) ** t; y = np.stack([_ladder(w[:, k], f, .55, .8) for k in (0, 1)], 1); y = y * (t ** 2.2)[:, None]; s = _osc(hz(38 + 24 * t ** 2), 0, 0, .5) * t ** 3 * .25; return y * 1.2 + lp(s, 3000)[:, None]
def subdrop(dur=1.6, a=85, b=28): t = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t / (dur * .3))) / SR) * np.exp(-t / (dur * .45)) * np.clip((dur - t) * 20, 0, 1)
def revcym(D, dur): x = D['CrashL'][-2]['oh'][:int(dur * SR)]; x = x[::-1].copy(); return x / abs(x).max() * (np.linspace(0, 1, len(x)) ** 1.5)[:, None]
# ---------- master ----------
def true_peak(x):
    from scipy.signal import resample_poly
    return max(abs(resample_poly(x[i:i + SR * 10], 4, 1, axis=0)).max() for i in range(0, len(x), SR * 10))
@nb.njit(cache=True)
def _minhold(g, w):
    n = len(g); o = np.empty(n); dq = np.empty(n, np.int64); a = b = 0
    for i in range(n + w):
        if i < n:
            while b > a and g[dq[b - 1]] >= g[i]: b -= 1
            dq[b] = i; b += 1
        j = i - w
        if j >= 0:
            while dq[a] < j - w: a += 1
            o[j] = g[dq[a]]
    return o
def limit_gain(x, ceil, win=.0025, rel=.08):
    from scipy.signal import resample_poly
    p = np.concatenate([abs(resample_poly(x[max(0, i - 64):i + SR * 10 + 64], 4, 1, axis=0)).max(1)[(min(i, 64)) * 4:][:min(SR * 10, len(x) - i) * 4].reshape(-1, 4).max(1) for i in range(0, len(x), SR * 10)]); g = np.minimum(1, ceil / np.maximum(p, 1e-9)); w = int(win * SR); g = _minhold(g, w)
    k = np.exp(-1 / (rel * SR)); e = 1 - _env(1 - g, 1., 1 - k); return np.minimum(sosfiltfilt_box(e, w), 1)
def sosfiltfilt_box(e, w): c = np.cumsum(np.r_[np.full(w + 1, e[0]), e, np.full(w, e[-1])]); k = 2 * w + 1; return (c[k:] - c[:-k])[:len(e)] / k if len(c) - k >= len(e) else np.convolve(np.pad(e, w, 'edge'), np.ones(k) / k, 'valid')
def master(stems, lufs=-11.5, ceil=-2.2, glue=2.):
    """Linear, shared gain curves only after per-stem saturation, so the stems always add up to the full master."""
    import pyloudnorm as pyln
    S = {k: np.asarray(v, np.float64) for k, v in stems.items()}
    for k in S: mid = S[k].mean(1); side = sosfiltfilt(sos('hp', 125), (S[k][:, 0] - S[k][:, 1]) / 2); S[k] = np.stack([mid + side, mid - side], 1)   # lows to mono, zero phase
    mix = sum(S.values()); m = pyln.Meter(SR); g0 = db(-16 - m.integrated_loudness(mix)); mix = mix * g0; det = abs(hp(mix, 90)).max(1); g = comp_gain(mix, -13, glue, .03, .16, det=det); g = g * g0
    for k in S: S[k] = S[k] * g[:, None]
    mix = sum(S.values()); post = 1.
    for _ in range(4):
        G = db(lufs - m.integrated_loudness(mix)) * post if _ == 0 else G * db(lufs - m.integrated_loudness(mix * G * lim[:, None])); lim = limit_gain(mix * G, db(ceil))
    return {k: (v * G * lim[:, None]).astype(np.float32) for k, v in S.items()}, dict(limiter_max_dB=float(-20 * np.log10(lim.min())), limiter_avg_dB=float(-20 * np.log10(lim).mean()), glue_max_dB=float(-20 * np.log10((g / g0).min())))
