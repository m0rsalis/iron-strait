"""Cut the rendered stems into bar-aligned chunks, encode to AAC (macOS afconvert), decode again and verify, then write index.json.
python encode.py <work dir> <public/audio/music dir> <track>
Each chunk carries PRE seconds of pre-roll and POST of post-roll, so a constant codec delay cannot open a gap: every chunk and stem shifts alike."""
import json, os, subprocess, sys, tempfile, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); SR = 48000; PRE, POST, XF = .1, .15, .012
RATE = dict(bed=96000, rhythm=144000, guitar=128000, full=176000)
def aac(x, f, rate):
    with tempfile.NamedTemporaryFile(suffix='.wav', dir=os.environ.get('TMPDIR')) as t: sf.write(t.name, x, SR, subtype='PCM_24'); subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', str(rate), '-q', '127', '-s', '2', t.name, f], check=True, capture_output=True)
def dec(f):
    with tempfile.NamedTemporaryFile(suffix='.wav', dir=os.environ.get('TMPDIR')) as t: subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEF32@48000', f, t.name], check=True, capture_output=True); return sf.read(t.name, dtype='float32')[0]
def main(W, P, name):
    I = json.load(open(f'{W}/out/{name}/info.json')); bars, bs = I['bars'], I['barSec']; per = max(4, int(round(28 / bs / 4)) * 4); cuts = list(range(0, bars, per))
    if len(cuts) > 1 and bars - cuts[-1] < per / 2: cuts.pop()
    cuts.append(bars); os.makedirs(P, exist_ok=True); size = 0; rebuilt = {}; lag = []
    for f in os.listdir(P):
        if f.startswith(name + '-'): os.remove(f'{P}/{f}')
    rate = dict(RATE, rhythm=128000, bed=112000) if len(I['stems']) == 2 else RATE
    for k in I['stems']:
        x, _ = sf.read(f'{W}/out/{name}/{k}.wav', dtype='float32'); n = len(x); pad = np.concatenate([np.zeros((int(PRE * SR), 2), np.float32), x, np.zeros((SR, 2), np.float32)]); out = np.zeros((n + SR, 2), np.float32)
        for c in range(len(cuts) - 1):
            a = round(cuts[c] * bs * SR); b = round(cuts[c + 1] * bs * SR) if c < len(cuts) - 2 else n; y = pad[a:b + int((PRE + POST) * SR)]; f = f'{P}/{name}-{k}-{c}.m4a'; aac(y, f, rate[k]); size += os.path.getsize(f); d = dec(f)
            m = 1 << 15; i = max(0, len(y) // 2 - m // 2); u, v = y[i:i + m].mean(1), d[i:i + m].mean(1)
            if np.sqrt(np.mean(u ** 2)) > 1e-3: r = np.fft.irfft(np.fft.rfft(v, 2 * m) * np.conj(np.fft.rfft(u, 2 * m))); j = int(np.argmax(r)); lag.append(j if j < m else j - 2 * m)
            seg = d[int(PRE * SR) - (int(XF * SR) if c else 0):][:b - a + (int(XF * SR) if c else 0)].copy(); w = int(XF * SR); s0 = a - (w if c else 0)   # same crossfade as the player
            if c: seg[:w] *= np.linspace(0, 1, w)[:, None]; out[a - w:a] *= np.linspace(1, 0, w)[:, None]
            out[s0:s0 + len(seg)] += seg
        rebuilt[k] = out[:n]
    mix = sum(sf.read(f'{W}/out/{name}/{k}.wav', dtype='float32')[0] for k in I['stems']); rb = sum(rebuilt.values()); e = rb - mix; res = 10 * np.log10(np.mean(e ** 2) / np.mean(mix ** 2)); g = [round(c * bs * SR) for c in cuts[1:-1]]
    # coding error around chunk joins, compared with all other bar lines
    w = 960; rel = lambda i: float(10 * np.log10((e[i - w:i + w] ** 2).mean() + 1e-12))
    seam = [round(rel(i), 1) for i in g]; other = np.percentile([rel(round(q * bs * SR)) for q in range(1, bars - 1) if q not in cuts], [50, 95]); idx = f'{P}/index.json'; J = json.load(open(idx)) if os.path.exists(idx) else dict(pre=PRE, xf=XF, tracks={})
    J['tracks'][name] = dict(title=I['title'], bpm=I['bpm'], bars=bars, sec=round(n / SR, 4), stems=I['stems'], cuts=cuts, hot=next((m[1] for m in I['marks'] if m[0].startswith('riff')), 0)); json.dump(J, open(idx, 'w'), separators=(',', ':'))
    np.save(f'{W}/out/{name}/decoded.npy', rb.astype(np.float16)); r = dict(codec_lag_samples=sorted(set(lag)), stem_sum_residual_dB=round(float(res), 1), join_err_dBFS=seam, other_bars_err_dBFS_median_p95=[round(float(o), 1) for o in other], decoded_peak_dB=round(float(20 * np.log10(abs(rb).max())), 2), MB=round(size / 1e6, 2), chunks=len(cuts) - 1); json.dump(r, open(f'{W}/out/{name}/encode.json', 'w')); print(json.dumps(r))
if __name__ == '__main__': main(*sys.argv[1:4])
