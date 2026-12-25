"""Render one track: python render.py <dl dir> <work dir> <track> → <work>/out/<track>/<stem>.wav (float) and info.json"""
import json, os, pickle, sys, time, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from engine import *; import tracks
def unpack(B):
    f = lambda v: v[1].astype(np.float32) * (v[0] / 32767) if isinstance(v, tuple) else v
    for L in [L for g in ('g', 'b', 'o', 'fx', 'drums') for L in B[g].values()]:
        for s in L:
            for k in ('x', 'close', 'oh', 'room', 'click'):
                if k in s: s[k] = f(s[k])
    return B
def main(D, W, name):
    t = time.time(); B = unpack(pickle.load(open(W + '/bank.pkl', 'rb'))); C = dict(B, d=B['drums'], rig=Rig(D, W), irs=dict(plate=make_ir(1.1, 1, 9000, .008), hall=make_ir(2.8, 2, 5000, .022, 1.1), room=make_ir(.35, 3, 7000, .004)))
    S, st = tracks.ALL[name](C); out = f'{W}/out/{name}'; os.makedirs(out, exist_ok=True); pre = {k: float(tracks.lufs(v)) for k, v in st.items()}
    for k in st: st[k] = eq(hp(ovs(st[k], lambda x: sat(x, 2.5), 2), 33, 3), ('ls', 50, -3.5))                                       # gentle tape-style saturation per stem
    if name == 'menu': st = {'full': sum(st.values())}
    st, info = master(st, -15. if name == 'supply' else -11.5 if name != 'menu' else -12.5); n = int(S.bars * S.bar * SR) + 2 * SR
    f = np.ones(n); f[-int(1.8 * SR):] = np.linspace(1, 0, int(1.8 * SR)) ** 2; mix = 0
    for k, v in st.items(): v = v[:n] if len(v) >= n else np.pad(v, ((0, n - len(v)), (0, 0))); v = v * f[:, None]; sf.write(f'{out}/{k}.wav', v.astype(np.float32), SR, subtype='FLOAT'); mix = mix + v
    info.update(notes=[(round(t, 4), round(d, 4), S.root + o[0]) for t, d, a, o in S.g if a == 'o' and o[1] is None and d > .5], name=name, title=S.title, key=S.key, bpm=S.bpm, bars=S.bars, barSec=S.bar, seconds=n / SR, marks=S.marks, stems=list(st), pre=pre, lufs=float(tracks.lufs(mix)), truePeak_dB=float(20 * np.log10(true_peak(mix))), secs=round(time.time() - t)); json.dump(info, open(out + '/info.json', 'w'), indent=1); print(json.dumps({k: v for k, v in info.items() if k not in ('marks', 'notes')}))
if __name__ == '__main__': main(*sys.argv[1:4])
