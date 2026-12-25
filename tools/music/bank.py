"""Sample banks for the Iron Strait soundtrack. Reads the downloaded libraries (see fetch.py), trims, tunes and pre-mixes them.
Everything is 48 kHz float32. Built once into <work>/bank.pkl.  Usage: python bank.py <dl dir> <work dir>"""
import glob, os, pickle, re, sys, numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt
SR = 48000
NOTE = {n: i for i, n in enumerate(['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'])}; NOTE.update(db=1, eb=3, gb=6, ab=8, bb=10)
def midi(s): m = re.match(r'([a-g][#b]?)(-?\d)$', s.lower()); return NOTE[m[1]] + 12 * (int(m[2]) + 1)
def load(f, sec=None, mono=False):
    i = sf.info(f); x, sr = sf.read(f, dtype='float32', frames=int(sec * i.samplerate) if sec else -1, always_2d=True)
    if mono: x = x.mean(1, keepdims=True)
    return soxr.resample(x, sr, SR, 'VHQ').astype(np.float32) if sr != SR else x
def hp(x, f, n=2): return sosfilt(butter(n, f, 'hp', fs=SR, output='sos'), x, axis=0).astype(np.float32)
def f0(x, lo, hi, a=.06, b=.5):
    s = x[int(a * SR):int(b * SR)].astype(float); s = s - s.mean(); n = 1 << int(np.ceil(np.log2(2 * len(s)))); w = np.hanning(len(s))
    r = np.fft.irfft(abs(np.fft.rfft(s * w, n)) ** 2)[:len(s)] / np.maximum(np.fft.irfft(abs(np.fft.rfft(w, n)) ** 2)[:len(s)], 1e-6); r /= r[0]
    a, b = int(SR / hi), min(int(SR / lo) + 2, len(s) // 2); k = a + int(np.argmax(r[a:b])); k = min(max(k, 1), len(r) - 2); d = .5 * (r[k - 1] - r[k + 1]) / (r[k - 1] - 2 * r[k] + r[k + 1] - 1e-12)
    return SR / (k + d), float(r[k])
def onset(x, f=1200):
    """Index of the pick/stick attack: steepest rise of the high-passed 2 ms energy within the first 200 ms."""
    y = hp(x, f) ** 2; w = 96; e = np.convolve(y[:int(.25 * SR)], np.ones(w) / w, 'full')[:int(.25 * SR)]; L = np.log(e + e.max() * 1e-4); d = L[w:] - L[:-w]; pk = e.max()
    ok = np.where((d > .55 * d.max()) & (e[w:] > .04 * pk))[0]; return int(ok[0]) if len(ok) else int(np.argmax(e > .1 * pk))
def tuned(x, m, span=1.0):
    """Measured pitch in MIDI near the nominal value m; falls back to nominal."""
    h, c = f0(x, 440 * 2 ** ((m - span - 69) / 12), 440 * 2 ** ((m + span - 69) / 12)); return 69 + 12 * np.log2(h / 440) if c > .8 else float(m)
def guitars(D):
    G = dict(pm=[], sus=[], one=[])
    for f in sorted(glob.glob(D + '/cb_power/wav/*.wav')):
        n, side = re.search(r'\((\S+) ([LR])\)', f).groups(); k = int(re.search(r'Sample(\d+)', f)[1]); r = NOTE[n.lower()]; root = r + 36 + (0 if r >= 4 else 12); G['sus' if k < 24 else 'pm'].append((f, root, side))
    for f in sorted(glob.glob(D + '/cb_seven/wav/*.wav')):
        k = int(re.search(r'Sample(\d+)', f)[1]); G['pm' if k <= 20 else 'sus' if k <= 41 else 'one'].append((f, 35 + (k if k <= 20 else k - 21 if k <= 41 else k - 42), '7'))
    out = {}
    for kind, L in G.items():
        out[kind] = []
        for f, root, side in L:
            x = load(f, 9, True)[:, 0]; x = hp(x, 35); on = onset(x, 1500); x = x[max(0, on - int(.004 * SR)):]
            m = tuned(x, root - 12 if kind != 'one' else root) + (12 if kind != 'one' else 0)       # power chords repeat an octave below their root
            e = np.sqrt(np.mean(x[:int(.12 * SR)] ** 2)); x = x[:int((2.2 if kind == 'pm' else 8) * SR)] / e * .16
            out[kind].append(dict(x=x, m=m, root=root, side=side, id=len(out[kind])))
    return out
def bass(D):
    out = dict(sus=[])
    for f in sorted(glob.glob(D + '/growlybass/sustain/*_f*_rr*.wav')):
        n = os.path.basename(f).split('_')[0]; m = midi(n) - 12; x = hp(load(f, 5, True)[:, 0], 25); x = x[max(0, onset(x, 800) - int(.004 * SR)):]
        out['sus'].append(dict(x=x / np.sqrt(np.mean(x[int(.02 * SR):int(.4 * SR)] ** 2)) * .16, m=tuned(x, m, .7), root=m, id=len(out['sus'])))
    return out
CH = 'AmbL AmbR FT1 FT2 HH KIn KOut OHC OHL OHR Ride SnB SnT T1 T2'.split()
CLOSE = dict(KDrumR=dict(KIn=.9, KOut=.55), Snare=dict(SnT=1, SnB=-.45), SnareRimShot=dict(SnT=1, SnB=-.45), SnareRim=dict(SnT=1, SnB=-.3), Tom1=dict(T1=1), Tom2=dict(T2=1), FTom1=dict(FT1=1), FTom2=dict(FT2=1),
    HihatClosed=dict(HH=1), HihatSemiOpen=dict(HH=1), HihatOpen=dict(HH=1), HihatPedal=dict(HH=1), RideR=dict(Ride=1), RideRBell=dict(Ride=1))
def drums(D):
    out = {}
    for d in sorted(glob.glob(D + '/crocell/*/')):
        n = d.rstrip('/').split('/')[-1]; pw = dict(l.split() for l in open(d + 'power.txt')); L = []
        for f in sorted(glob.glob(d + '*.wav')):
            x = load(f); assert x.shape[1] == 15, x.shape; c = {k: x[:, i] for i, k in enumerate(CH)}
            # polarity: snare bottom is mixed inverted only if that adds up with the top mic
            cl = np.zeros(len(x), np.float32)
            for k, g in CLOSE.get(n, {}).items():
                y = c[k]
                if k in ('SnB', 'KOut'): a = cl[:9600]; g = abs(g) * (1 if np.dot(a, y[:9600]) >= 0 else -1)
                cl = cl + g * y
            ref = cl if n in CLOSE else c['OHL'] + c['OHR']; on = max(0, onset(ref, 400) - int(.002 * SR))
            oh = np.stack([c['OHL'] + .5 * c['OHC'], c['OHR'] + .5 * c['OHC']], 1); rm = np.stack([c['AmbL'], c['AmbR']], 1)
            click = c['KIn'] if n == 'KDrumR' else None
            L.append(dict(close=cl[on:], oh=oh[on:], room=rm[on:], p=float(pw[os.path.basename(f)[:2]]), click=None if click is None else click[on:]))
        L.sort(key=lambda a: a['p']); out[n] = L; print(n, len(L), 'peak close %.2f oh %.2f' % (max(abs(a['close']).max() for a in L), max(abs(a['oh']).max() for a in L)), flush=True)
    return out
def orch(D):
    out = {}
    def add(k, f, m, mono=False): 
        x = load(f, 9, mono); on = max(0, int(np.argmax(abs(x).max(1) > .04 * abs(x).max())) - 96); x = x[on:]; mm = tuned(x.mean(1), m, 1.4) if len(x) > .4 * SR else m
        if abs(mm - m) > .3 and 'stc' not in f: mm = m
        out.setdefault(k, []).append(dict(x=x / np.sqrt(np.mean(x[:SR] ** 2)) * .1, m=mm, id=len(out.get(k, []))))
    S = D + '/sso/'
    for k, pat in dict(men='Chorus/chorus-male-*', women='Chorus/chorus-female-*', tbs='Trombones/trombones-stc-*', tbn='Trombones/trombones-sus-*', tubas='Tuba/tuba-stc-*', tuba='Tuba/tuba-sus-*', hns='Horns/horns-stc-*', hn='Horns/horns-sus-ff-*', vcs='Celli/celli-stc-*', vc='Celli/celli-sus-*', cbs='Basses/basses-stc-*', cb='Basses/basses-sus-*', tps='Trumpets/trumpets-stc-*', timp='Percussion/timpani-f-*', troll='Percussion/timpani-roll-crsc-*', bell='Percussion/chimes-*').items():
        for f in sorted(glob.glob(S + pat)):
            n = re.search(r'-([a-g]#?\d)(?:-PB-loop)?\.(?:wav|flac)$', f)
            if n: add(k, f, midi(n[1]) if k not in ('timp', 'troll') else midi(n[1]) + 12)
    def hit(k, fs): 
        for f in fs: x = load(f, 9); on = max(0, int(np.argmax(abs(x).max(1) > .08 * abs(x).max())) - 48); x = x[on:]; out.setdefault(k, []).append(dict(x=x / abs(x).max(), m=60, id=len(out.get(k, []))))
    V = D + '/vcsl/'
    hit('march', sorted(glob.glob(V + 'Snare Drum, Modern 2/*HitSN_v[2345]*'))); hit('mroll', sorted(glob.glob(V + 'Snare Drum, Modern 2/*rollSN_v*')))
    hit('gran', [V + 'Bass Drum 2/bassdrum_hit_%s.wav' % s for s in ('mf1', 'mf2', 'f', 'ff')]); hit('anvil', [V + 'Anvil/Anvil_Hit%d_v3_rr1_Mid.wav' % i for i in (1, 2, 3)]); hit('brake', sorted(glob.glob(V + 'Brake Drum/*Hammer*_v[23]*')) + sorted(glob.glob(V + 'Brake Drum/*Susp_v[23]*')))
    hit('piatti', [S + 'Percussion/piatti.wav']); hit('croll', sorted(glob.glob(S + 'Percussion/cymbal_roll*')))
    for w in ('hey', 'oh', 'ugh'): hit('v_' + w, sorted(glob.glob(D + '/orks/misc/%s_rr*' % w)))
    return out
def fx():
    """Royalty-free industrial material from the locally licensed Sonniss GDC bundles; optional."""
    H = os.path.expanduser('~/GitHub/'); out = {}
    P = dict(metal=['sonniss-audio-archive/2015/RDGSFX008*/*Hit*.wav', 'sonniss-audio-archive/2017/SoundBits - Just Impacts - Extension II/Metal*.wav', 'sonniss-audio-archive/2019/3maze - FINAL IMPACT/metal_hit*.wav'], big=['sonniss-audio-archive/2019/BlueZone - Heavy Metal Impact*/*.wav', 'sonniss-audio-archive/2019/Federico*Effective Trailer Hits*/*.wav'],
        boom=['sonniss-audio-archive/2019/Federico*Effective Trailer Booms/*.wav', 'sonniss-audio/Cinematic Sound Design - Colossal Impacts/*.wav'], drop=['sonniss-audio/344 Audio - Bass Drops & Downers Vol. 1/*Medium*.wav', 'sonniss-audio/344 Audio - Bass Drops & Downers Vol. 2/*Slow*.wav'], braam=['sonniss-audio/Jake Fielding*/*.wav'],
        steam=['sonniss-audio-archive/2017/SoundMorph - MECHANISM/*Steam*.wav'], machine=['sonniss-audio-archive/2017/Double Trouble Audio - Machine Hall/*.wav'], radio=['sonniss-audio/344 Audio - British Police Radio*/*.wav'], tank=['sonniss-audio-archive/2018/Pole Position - Sherman*/*siren*.wav'])
    for k, L in P.items():
        for f in [f for p in L for f in sorted(glob.glob(H + p))][:10]:
            try: x = load(f, 12)
            except Exception as e: print('skip', f, e); continue
            x = x[:, :2] if x.shape[1] >= 2 else np.repeat(x, 2, 1); on = max(0, int(np.argmax(abs(x).max(1) > .05 * abs(x).max())) - 48); out.setdefault(k, []).append(dict(x=x[on:] / (abs(x).max() + 1e-9), m=60, id=len(out.get(k, [])), f=os.path.basename(f)))
    return out
KEEP = dict(b=['sus'], o='men women tbs tbn tubas hns hn vc timp troll march gran anvil brake piatti croll v_hey v_oh v_ugh'.split(), fx='metal big boom steam machine radio'.split())
SEC = dict(pm=2, sus=6, one=4.5, CrashL=5, CrashR=5, ChinaR=4, KDrumR=.9, Snare=1.2)
def pack(x, sec):
    """Trim, fade and store as 16 bit with its own scale, to keep the bank small."""
    x = x[:int(sec * SR)].copy(); p = float(abs(x).max()) or 1.; f = min(len(x), 2400); w = np.linspace(1, 0, f, dtype=np.float32); x[-f:] *= w if x.ndim == 1 else w[:, None]; return p, np.round(x / p * 32767).astype(np.int16)
if __name__ == '__main__':
    D, W = sys.argv[1:3]; os.makedirs(W, exist_ok=True); B = dict(g=guitars(D), b=bass(D), o=orch(D), fx=fx(), drums=drums(D)); B['g']['one'] = [s for s in B['g']['one'] if s['m'] < 92]
    for k, names in KEEP.items(): B[k] = {n: v for n, v in B[k].items() if n in names}
    for group, L in ((n, L) for g in B.values() for n, L in g.items()):
        for s in L:
            for k in ('x', 'close', 'oh', 'room', 'click'):
                if s.get(k) is not None: s[k] = pack(s[k], SEC.get(group, 2.5 if k != 'x' else 12 if group == 'machine' else 6))
    for k in B: print(k, {n: len(v) for n, v in B[k].items()})
    pickle.dump(B, open(W + '/bank.pkl', 'wb'), 4)
