"""Measurements for a rendered track (nobody has to listen to find gross errors): python verify.py <work dir> <track> <png>"""
import json, os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, spectrogram
SR = 48000; OCT = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]; REF = [-9, 0, -1.5, -5, -7, -8, -9, -11.5, -17, -28]   # typical dense metal master, octave bands re 63 Hz
def bands(x):
    n = 16384; w = np.hanning(n); P = np.zeros(n // 2 + 1)
    for i in range(0, len(x) - n, n): P += abs(np.fft.rfft(x[i:i + n].mean(1) * w)) ** 2
    f = np.fft.rfftfreq(n, 1 / SR); return np.array([10 * np.log10(P[(f >= c / 2 ** .5) & (f < c * 2 ** .5)].sum() + 1e-12) for c in OCT])
def flux(x, lo, hi):
    y = sosfilt(butter(4, (lo, hi), 'bp', fs=SR, output='sos'), x.mean(1) if x.ndim > 1 else x) ** 2; h = 48; e = np.log(y[:len(y) // h * h].reshape(-1, h).mean(1) + 1e-7); return np.maximum(0, e[4:] - e[:-4])
def tuning(x, notes, off=0):
    """Do the sounding chords match the written roots? Scores seven semitone candidates per chord by harmonic energy; also the cents error of the root's octave partial."""
    ok, cents = 0, []; N = 1 << 17; f = np.fft.rfftfreq(N, 1 / SR); used = 0
    for t, d, m in notes:
        s = x[int((t + .08) * SR):int((t + d - .04) * SR)].mean(1); 
        if len(s) < .3 * SR or np.sqrt((s ** 2).mean()) < 1e-3: continue
        A = abs(np.fft.rfft(s * np.hanning(len(s)), N)); used += 1; e = lambda h, w=.18: A[(f > h * 2 ** (-w / 12)) & (f < h * 2 ** (w / 12))].max(); r = lambda q: 440 * 2 ** ((q - 69) / 12)
        sc = [sum(np.log(e(r(m + off + k) * h) + 1e-6) for h in (1, 1.5, 2, 3)) for k in range(-3, 4)]; ok += int(np.argmax(sc)) == 3; h = r(m + off) * 2; w = (f > h * 2 ** (-.5 / 12)) & (f < h * 2 ** (.5 / 12)); cents.append(1200 * np.log2(f[w][np.argmax(A[w])] / h))
    return used, ok / max(1, used) * 100, float(np.median(np.abs(cents))) if cents else 0, float(np.median(cents)) if cents else 0
def main(W, name, png):
    import pyloudnorm as pyln; O = f'{W}/out/{name}/'; I = json.load(open(O + 'info.json')); st = {k: sf.read(O + k + '.wav', dtype='float32')[0] for k in I['stems']}; x = sum(st.values()); m = pyln.Meter(SR); b = bands(x); b = b - b[1:3].max()
    print(name, 'octaves ', ' '.join(f'{int(c):5d}' for c in OCT)); print('  mix    ', ' '.join(f'{v:5.0f}' for v in b)); print('  vs ref ', ' '.join(f'{v:+5.0f}' for v in b - np.array(REF)))
    for k, v in st.items(): q = bands(v); print(f'  {k:7s}', ' '.join(f'{u:5.0f}' for u in q - bands(x)[1:3].max()), f' LUFS {m.integrated_loudness(v):.1f}')
    L, R = x[:, 0], x[:, 1]; lo = sosfilt(butter(4, 110, 'lp', fs=SR, output='sos'), x, axis=0); co = lambda a: float(np.corrcoef(a.T)[0, 1]); mono = m.integrated_loudness(np.repeat(x.mean(1)[:, None], 2, 1)) - m.integrated_loudness(x)
    print(f"  LUFS {m.integrated_loudness(x):.1f}  TP {I['truePeak_dB']:.2f}  crest {20 * np.log10(abs(x).max() / np.sqrt((x ** 2).mean())):.1f} dB  L/R corr {co(x):.2f}  <110Hz corr {co(lo):.3f}  mono loss {mono:.1f} dB  balance {20 * np.log10(np.sqrt((L ** 2).mean() / (R ** 2).mean())):+.1f} dB  clipped {int((abs(x) >= 1).sum())}  limiter max {I['limiter_max_dB']:.1f} avg {I['limiter_avg_dB']:.2f}")
    for nm, a, n in I['marks']: s = slice(int(a * I['barSec'] * SR), int((a + n) * I['barSec'] * SR)); print(f'    {nm:9s} bar {a:3d}+{n:<2d}', 'mix %6.1f ' % m.integrated_loudness(x[s]), ' '.join(f'{k} {m.integrated_loudness(v[s]):6.1f}' for k, v in st.items()))
    if 'guitar' in st:
        off = I.get('_shift', 0); a, c = flux(st['rhythm'], 2500, 7000), flux(np.roll(st['guitar'], off, 0), 1500, 6000); n = min(len(a), len(c)); lags = range(-40, 41); r = [float(np.dot(a[50:n - 50], c[50 + l:n - 50 + l])) for l in lags]; j = int(np.argmax(r)); print(f'  drum/guitar attack offset {lags[j]} ms (peak/median {r[j] / np.median(r):.1f})')
    if 'guitar' in st: n0, p0, c0, s0 = tuning(st['guitar'], I['notes']); _, p1, *_ = tuning(st['guitar'], I['notes'], 1); print(f'  tuning: {n0} held chords, root correct {p0:.0f}%, median |error| {c0:.0f} cents (bias {s0:+.0f}); control with notes written a semitone sharp: {p1:.0f}%')
    if png:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; fig, ax = plt.subplots(len(st) + 1, 1, figsize=(17, 3.1 * (len(st) + 1)), sharex=True)
        for a, (k, v) in zip(ax, [('mix', x)] + list(st.items())): f, t, S = spectrogram(v.mean(1), SR, nperseg=4096, noverlap=1024); g = np.geomspace(30, 18000, 260); S = S[np.searchsorted(f, g)]; a.pcolormesh(t, g, 10 * np.log10(S + 1e-12), vmin=-95, vmax=-35, cmap='magma', shading='nearest', rasterized=True); a.set_yscale('log'); a.set_ylabel(k); [a.axvline(q[1] * I['barSec'], color='c', lw=.6) for q in I['marks']]
        plt.tight_layout(); plt.savefig(png, dpi=62); plt.close()
if __name__ == '__main__': main(*sys.argv[1:4])
