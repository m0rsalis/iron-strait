"""Takes the pops out of the finished long pieces. Their radio static (engine.radio_bed) used to carry random pops, six a second, which sounded like a broken recording.
The sampled instruments those pieces were rendered from are no longer on the disk, but the pops came from a seeded generator: the same draws say to the sample where
each one is and how loud, so what the mastering chain made of them can be measured and subtracted.
python unpop.py <music dir> <work dir>          rewrites the chunks that change; run it once only
python unpop.py <music dir> <work dir> echo     the echo of each pop, 911 samples later on the right, which the first run left standing (issue 234)"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from engine import *; import tracks, shorts, encode
from scipy.linalg import solve_toeplitz
def pops(dur, seed):
    r = np.random.default_rng(seed); n = int(dur * SR); m = max(4, int(dur * 5)); r.normal(0, 1, n); r.uniform(.1, 1, m); r.uniform(-1, 1, 9); hit = r.random(n) < 6 / SR; return hit * r.normal(0, 30, n)
def calls(name):
    """Every radio_bed of a piece: (start in seconds, length, seed)."""
    if name == 'supply': return [(0, 240 / 96 * 5, 61)]      # this one plays its guitar while it is written down, which needs the samples
    got = []; seen = {}
    class Mark: pass
    old = tracks.radio_bed, shorts.score.__code__
    def rb(dur, seed=0): m = Mark(); seen[id(m)] = (dur, seed, m); return m
    tracks.radio_bed = rb; keep = tracks.Bed
    class Any:
        __getattr__ = __getitem__ = lambda s, k: Any()
        __call__ = lambda s, *a, **k: Any()
        __len__ = lambda s: 0
        __bool__ = lambda s: False
        __mul__ = __add__ = __radd__ = __rmul__ = __sub__ = __truediv__ = lambda s, o: s
        __iter__ = lambda s: iter(())
    class Stop(Exception): pass
    class NoBed:
        def __init__(s, *a): s.auto = None
        def add(s, x, *a, at=0, **k):
            if id(x) in seen: got.append((at or 0, *seen[id(x)][:2]))
        def __getattr__(s, k): return lambda *a, **q: Any()
    sv = {k: getattr(tracks, k) for k in ('stems_std', 'eq', 'revcym', 'subdrop', 'riser', 'morse', 'air_siren') if hasattr(tracks, k)}
    def std(S, *a, **k): raise Stop
    tracks.Bed = NoBed; tracks.stems_std = std; tracks.eq = lambda x, *a: x
    for k in ('revcym', 'subdrop', 'riser', 'air_siren'):
        if k in sv: setattr(tracks, k, lambda *a, **q: Any())
    try: tracks.ALL[name](Any())
    except Stop: pass
    finally: tracks.Bed = keep; tracks.radio_bed = old[0]; [setattr(tracks, k, v) for k, v in sv.items()]
    return got
PRE, K = 40, 620
def fill(z, a, b, order=48, ctx=1000):
    """Samples a..b as an autoregressive model of the sound around them would have them (least squares)."""
    L, R = z[a - ctx:a], z[b:b + ctx]; ac = sum(np.correlate(v * np.hanning(len(v)), v * np.hanning(len(v)), 'full')[len(v) - 1:len(v) + order] for v in (L, R)); ac[0] *= 1 + 1e-6; c = np.r_[1, -solve_toeplitz(ac[:-1], ac[1:])]
    m = b - a; y = np.r_[z[a - order:a], np.zeros(m), z[b:b + order]]; rows = m + order; M = np.zeros((rows, len(y)))
    for i in range(rows): M[i, i:i + order + 1] = c[::-1]
    u = slice(order, order + m); return np.linalg.lstsq(M[:, u], -(M @ y), rcond=None)[0]
def clean(x, at, dur, seed):
    c = pops(dur, seed); y = lp(hp(c, 600), 5000); T = int(at * SR); n = min(len(y) + K, len(x) - T); L = np.zeros(n); L[:len(y)] = y[:n]; R = .7 * L + .3 * np.roll(L, 911); where = np.flatnonzero(c); before = after = 0
    for ch, s in ((0, L), (1, R)):
        a = max(0, T - PRE); z = x[a:a + n, ch].astype(np.float64); s = np.r_[np.zeros(T - a), s][:n]; N = 1 << int(np.ceil(np.log2(2 * n))); F = np.fft.rfft(s, N); z2 = hp(z, 300); ac = np.fft.irfft(abs(F) ** 2, N)[:K]; cc = np.fft.irfft(np.fft.rfft(z2, N) * np.conj(F), N)[:K]; ac[0] *= 1.001
        h = solve_toeplitz(ac, cc)
        for _ in range(1):
            for p in where:  # each pop with the gain the compressor and limiter had at that moment
                one = np.zeros(1400); q = min(1400, len(s) - p); 
                if q < 200: continue
                imp = np.zeros(1400); imp[0] = c[p]; k = lp(hp(imp, 600), 5000); k = k if ch == 0 else .7 * k + .3 * np.r_[np.zeros(911), k][:1400]; w = np.convolve(k, h)[:1400][:q]; i = p + (T - a); seg = z[i:i + q]; 
                if len(seg) < q: continue
                d = z2[i:i + q]; g = float(np.clip(np.dot(d, w) / (np.dot(w, w) + 1e-12), 0, 1.6)); before += np.dot(d, d); z[i:i + q] = seg - g * w; z2[i:i + q] = d - g * w; after += np.dot(z2[i:i + q], z2[i:i + q])
        for p in where:  # what is left of a pop is a few samples that do not follow from those around them: they are filled in from both sides
            i = p + (T - a); lo = max(0, i - 24); w = z[lo:i + 300]; d = abs(np.diff(w, 3)); q = d > 9 * np.median(d) + 2e-4
            if len(w) < 200 or not q.any() or i < 1200 or i + 1500 > len(z): continue
            j = np.flatnonzero(q); j = j[j < j[0] + 90]; z[lo + j[0]:lo + j[-1] + 4] = fill(z, lo + j[0], lo + j[-1] + 4)
        x[a:a + n, ch] = z
    return len(where), before, after
def echo(x, at, dur, seed):
    """The static has an echo on the right (radio_bed). Where a pop's echo still stands out, the few samples it covers are filled in from what is around them."""
    z = x[:, 1].astype(np.float64); n = 0
    for p in np.flatnonzero(pops(dur, seed)) + int(at * SR) + 911:
        for _ in range(3):  # the filter of the static lets it ring for a moment
            if p < 1300 or p + 1300 > len(z): break
            w = z[p - 300:p + 300]; d = abs(np.diff(w, 2)); near = d[288:330]; q = np.flatnonzero(near > 5 * np.median(d) + 5e-4)
            if not len(q): break
            a = p - 12 + q[0] - 2; b = p - 12 + q[-1] + 5; z[a:b] = fill(z, a, b); n += 1
    x[:, 1] = z; return n, 1, 1
def main(P, W, only=''):
    J = json.load(open(P + '/index.json')); os.makedirs(W, exist_ok=True); pre = J['pre']
    for name in dict.fromkeys((*shorts.SRC, 'supply', 'menu')):
        if name not in J['tracks']: continue  # a piece that has left the game since
        T = J['tracks'][name]; bar = 240 / T['bpm']; stem = 'full' if name == 'menu' else 'bed'; n = round(T['sec'] * SR); C = T['cuts']; parts = []
        for k in range(len(C) - 1): t = f'{W}/u.wav'; subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEF32@48000', f'{P}/{name}-{stem}-{k}.m4a', t], check=True); parts.append(sf.read(t, dtype='float32')[0])
        full = np.zeros((n + 2 * SR, 2), np.float32); p0 = int(pre * SR)
        for k, q in enumerate(parts): a = round(C[k] * bar * SR); y = q[p0:]; e = min(len(y), len(full) - a); full[a:a + e] = y[:e]
        old = full.copy(); S = calls(name)
        for at, dur, seed in S: m, b, a = (echo if only else clean)(full, at, dur, seed); print(name, f'static at {at:.1f} s for {dur:.1f} s: {m} pops, their stretch {10 * np.log10(a / b):+.1f} dB', flush=True)
        for k in range(len(C) - 1):
            a = round(C[k] * bar * SR); d = (full - old)[max(0, a - p0):a - p0 + len(parts[k])]
            if a < p0: d = np.concatenate([np.zeros((p0 - a, 2), np.float32), d])
            d = np.pad(d, ((0, max(0, len(parts[k]) - len(d))), (0, 0)))[:len(parts[k])]
            if abs(d).max() < 1e-4: continue
            encode.aac(parts[k] + d, f'{P}/{name}-{stem}-{k}.m4a', 192000); print('   chunk', k, 'written')
if __name__ == '__main__': main(*sys.argv[1:4])
