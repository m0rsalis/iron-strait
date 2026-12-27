"""The short pieces of the soundtrack (about 80 s each). They need no downloaded samples: the guitar and the drum kit are cut out of the finished stems of the
first five pieces in public/audio/music, whose scores in tracks.py say when every note sounds; the rest is synthesized, with a few hits from the local Sonniss bundles.
python shorts.py bank <music dir> <work dir>      once: decode the stems, write <work>/cut.pkl
python shorts.py <track> <work dir>               → <work>/out/<track>/<stem>.wav and info.json; then encode.py as for the other pieces"""
import glob, json, os, pickle, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from engine import *; import tracks; from tracks import Bed, level, lufs, cyc
SRC = ('fulda', 'shock', 'diesel')
def score(name):
    """Note lists of a finished piece, without playing it."""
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
        def __getattr__(s, k): return lambda *a, **q: Any()
    keep = {k: getattr(tracks, k) for k in ('stems_std', 'eq', 'revcym', 'Bed')}; got = []
    def std(S, *a, **k): got.append(S); raise Stop
    tracks.stems_std, tracks.eq, tracks.revcym, tracks.Bed = std, lambda x, *a: x, lambda *a: Any(), NoBed
    try: tracks.ALL[name](Any())
    except Stop: pass
    for k, v in keep.items(): setattr(tracks, k, v)
    return got[0]
def stem(P, W, name, k):
    """A whole stem again, joined as the player joins it."""
    J = json.load(open(P + '/index.json')); T = J['tracks'][name]; bar = 240 / T['bpm']; out = np.zeros((int((T['sec'] + 1) * SR), 2), np.float32); xf = int(J['xf'] * SR)
    for c in range(len(T['cuts']) - 1):
        t = f'{W}/t-{name}-{k}-{c}.wav'; subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEF32@48000', f'{P}/{name}-{k}-{c}.m4a', t], check=True); x = sf.read(t, dtype='float32')[0][int(J['pre'] * SR):]; os.remove(t); a = round(T['cuts'][c] * bar * SR); out[a:a + len(x)] = x[:len(out) - a]
    return out
def bank(P, W):
    os.makedirs(W, exist_ok=True); G, D = [], {k: [] for k in 'KSHOC'}
    for name in SRC:
        S = score(name); g = stem(P, W, name, 'guitar'); r = stem(P, W, name, 'rhythm'); ev = sorted(S.g); lead = [(e[0], e[0] + e[1]) for e in S.l]
        for t, d, a, (o, o2) in ev:
            if a not in 'moM' or o2 is not None or any(x < t + d and y > t for x, y in lead): continue
            i = int((t - .002) * SR); x = g[i:i + int(d * SR)].copy(); f = int(.006 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; x[:48] *= np.linspace(0, 1, 48)[:, None]; q = np.sqrt((x ** 2).mean())
            c = 0
            if a == 'o' and d > .35:                                                               # a held chord that sits a little flat or sharp says so here
                f0 = hz(S.root + o) * 2; F = abs(np.fft.rfft(x[int(.06 * SR):].mean(1) * np.hanning(len(x) - int(.06 * SR)), 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1 / SR); z = (fr > f0 * .965) & (fr < f0 * 1.035); c = 12 * np.log2(fr[z][F[z].argmax()] / f0)
            if q > .01: G.append(dict(x=x / q * .1, m=S.root + o + c, a='m' if a in 'mM' else 'o', d=d, id=len(G)))
        hit = {}
        for b, lanes in S.d:
            for ln, p in lanes.items():
                p = p.replace(' ', '')
                for i, ch in enumerate(p):
                    if ch in 'Xx': hit.setdefault(round((b + i / len(p)) * S.bar, 4), {})[ln] = ch
        T = sorted(hit); bs = [(e[0], e[0] + e[1]) for e in S.b]
        for k, t in enumerate(T):
            L = hit[t]; nx = T[k + 1] if k + 1 < len(T) else t + 1; clean = not any(x < min(nx, t + .2) and y > t + .01 for x, y in bs); w = 'K' if set(L) == {'K'} else 'S' if 'S' in L and 'K' not in L and not set(L) & set('CDX') else 'H' if set(L) == {'H'} else 'O' if set(L) & {'O', 'h'} and not set(L) & set('KS') else 'C' if set(L) & set('CD') else None
            if w is None or (not clean and w != 'C'): continue
            i = int((t - .003) * SR); n = int((min(nx - t - .004, .5) if w != 'C' else max(.25, min(nx - t, 1))) * SR); x = r[i:i + n].copy()
            if w == 'C': x = hp(x, 900, 3)
            if w == 'H': x = hp(x, 1500, 2)
            x[:120] *= (.5 - .5 * np.cos(np.linspace(0, np.pi, 120)))[:, None]; f = min(n // 3, int(.05 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]; p = abs(x).max()   # the fade-in matters: whatever still rang from before would start with a click
            if p > .02: D[w].append(dict(x=(x / p).astype(np.float32), d=n / SR, id=len(D[w])))
    for k in D: D[k] = sorted(D[k], key=lambda h: -h['d'])[:40]
    print(len(G), 'guitar notes;', {k: (len(v), round(v[0]['d'], 2) if v else 0) for k, v in D.items()}); pickle.dump(dict(g=G, d=D), open(W + '/cut.pkl', 'wb'))
def guitar(S, B, n):
    r = np.random.default_rng(S.seed); y = np.zeros((n, 2), np.float32); last = None; ev = sorted(S.g)
    for k, (t, d, a, (o, o2)) in enumerate(ev):
        d = min(d, ev[k + 1][0] - t) if k + 1 < len(ev) else d; m = S.root + o; w = 'm' if a in 'mMx' else 'o'; L = [s for s in B if s['a'] == w and abs(s['m'] - m) <= 4]; long = max(s['d'] for s in L if w == 'o' or 1); L = [s for s in L if s['d'] >= min(d * .97, long * .8)]
        L = sorted(L, key=lambda s: abs(s['m'] - m) + .4 * r.random())[:4]; L = [s for s in L if s['id'] != last] or L; s = L[r.integers(0, len(L))]; last = s['id']; x = shift(s['x'], m - s['m'], int(min(d, s['d'] * 1.2) * SR)).copy()
        if a == 'x': x *= np.exp(-np.arange(len(x)) / (.02 * SR))[:, None]
        f = min(len(x), int(.012 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]; put(y, (t + r.normal(0, .0015)) * SR, x, 1.2 if a == 'M' else 1)
    return y
def end(t): return np.clip((t[-1] - t) / .06, 0, 1) ** 2      # a tone that is still ringing where it is cut off ends with a click
def drums(S, D, irs, room=.2, tune=0, hard=6.):
    n = int((S.bars * S.bar + 3) * SR); r = np.random.default_rng(S.seed + 5); y = np.zeros((n, 2), np.float32); sn = np.zeros((n, 2), np.float32); kicks = []; last = {}
    t = np.arange(int(.26 * SR)) / SR; f2 = 2 ** (tune / 12); sub = (np.sin(2 * np.pi * np.cumsum(f2 * (46 + 120 * np.exp(-t / .016))) / SR) * np.exp(-t / .085) * end(t))[:, None]; body = (np.sin(2 * np.pi * np.cumsum(f2 * (185 + 70 * np.exp(-t / .01))) / SR) * np.exp(-t / .055) * end(t))[:, None]
    def tom(f): q = np.arange(int(.6 * SR)) / SR; return ((np.sin(2 * np.pi * np.cumsum(f * (1 + .7 * np.exp(-q / .03))) / SR) + .25 * lp(r.normal(0, 1, len(q)), 900) * np.exp(-q / .03)) * np.exp(-q / .17) * end(q))[:, None]
    tm = {'1': tom(150), '2': tom(118), '3': tom(88), '4': tom(66)}; pan = {'1': -.4, '2': -.1, '3': .2, '4': .4, 'H': .35, 'O': .35}
    for bar, lanes in S.d:
        for ln, p in lanes.items():
            p = p.replace(' ', '')
            for i, ch in enumerate(p):
                if ch == '.': continue
                for j in range(2 if ch == 'r' else 1):
                    at = S.at(bar, i, len(p)) + j * S.bar / len(p) / 2 + r.normal(0, .0012); v = VEL[ch] * (1 + r.normal(0, .04)); a = (1 + pan.get(ln, 0)) / 2; pg = np.array([np.sqrt(2 * (1 - a)), np.sqrt(2 * a)])
                    if ln in tm: put(y, at * SR, tm[ln] * pg, .55 * v); put(sn, at * SR, tm[ln] * pg, .2 * v); continue
                    L = D[ln]; k = int(r.integers(0, len(L))); k = (k + 1) % len(L) if k == last.get(ln) else k; last[ln] = k; x = L[k]['x']
                    if ln == 'K': kicks.append((max(0, at), v)); put(y, at * SR, np.repeat(sub, 2, 1), .8 * v); put(y, at * SR, eq(hp(x, 60), ('pk', 350, -6, .8), ('pk', 3600, 5, .9)), .5 * v)
                    elif ln == 'S': z = eq(shift(x, tune + r.normal(0, .1)), ('pk', 480, -4, 1), ('pk', 3500, 3, .8)); put(y, at * SR, z, .62 * v); put(y, at * SR, np.repeat(body, 2, 1), .26 * v); put(sn, at * SR, z, .62 * v)
                    elif ln == 'H': put(y, at * SR, x[:int(.09 * SR)] * pg * np.linspace(1, 0, len(x[:int(.09 * SR)]))[:, None], .26 * v)
                    elif ln == 'O': put(y, at * SR, hp(x, 1800) * pg, .30 * v)
                    elif ln == 'C': put(y, at * SR, x, .42 * v); put(sn, at * SR, x, .35 * v)
    y = y + rev(hp(sn, 220), irs['plate']) * room; y = y + .3 * comp(y, -26, 8, .002, .09, make=9); return ovs(y, lambda x: sat(x, hard), 2), kicks
def bass(S, n, kicks, cut=420, env=1500, drive=3., kind='saw', dec=.14, sus=.45):
    r = np.random.default_rng(S.seed + 7); y = np.zeros((n, 2)); ev = sorted(S.b)
    for t, d, a, (o, o2) in ev: put(y, t * SR, synth(S.root - 12 + o, d * (.8 if a in 'mM' else .95), r, voices=1, kind=kind, cut=cut * (1.5 if a == 'M' else 1), env=env, dec=dec, sus=sus, res=.25, att=.003, rel=.04, sub=.5, drive=drive), 1)
    y = y.mean(1, keepdims=True).repeat(2, 1); d = np.zeros(n)
    for t, v in kicks: i = int(t * SR); m = int(.12 * SR); d[i:i + m] = np.maximum(d[i:i + m], np.exp(-np.arange(m) / (.04 * SR))[:max(0, n - i)])
    return y * (1 - .5 * d)[:, None]
class Short:
    def __init__(s, name, title, bpm, root, bars, seed, C): s.S = Song(name, bpm, root, bars, seed, title, ''); s.C = C; s.b = Bed(s.S, C); s.at = 0; s.calm = False
    def sec(s, name, n, d=None, g=None, b='g', fill=None, crash=True):
        S = s.S; a = s.at; S.marks.append((name, a, n)); s.at += n; assert s.at <= S.bars, name
        if g: S.g += list(S.seq(a, cyc(g, n)))
        L = g if b == 'g' else b
        if L: S.b += [(t, q, x, o) for t, q, x, o in S.seq(a, cyc(L, n)) if x != 'x']
        for i in range(n):
            p = dict(d[i % len(d)]) if d else {}
            if fill and i == n - 1: p = dict(p, **fill)
            if crash and d and i % 8 == 0: p['C'] = 'X...............'
            S.d.append((a + i, p))
        return a
    def out(s, L):
        S, C = s.S, s.C; assert s.at == S.bars, (s.at, S.bars); dr, kicks = drums(S, C['d'], C['irs'], **L.get('drums', {})); n = len(dr) - SR; rh = level(dr[:n], L.get('dl', -15)); st = {}
        if S.b: rh = rh + level(bass(S, n, kicks, **L.get('bass', {})), L.get('bass_l', -19))
        st['rhythm'] = rh
        if S.g: g = guitar(S, C['g'], n); st['guitar'] = level(eq(hp(g, 85), *L.get('geq', [('pk', 300, -2, .8)])) + rev(g, C['irs']['room']) * .06, L.get('gl', -16.5))
        st['bed'] = level(s.b.out(kicks, depth=L.get('duck', .4)), L.get('bl', -18.5))[:n]; return S, {k: np.where(np.isfinite(v), v, 0) for k, v in st.items()}
F1 = {'S': '....X...x.xxXrXr', 'K': 'X.......x.......'}; F2 = {'S': '....X.xx........', '1': '........xx......', '2': '..........xx....', '3': '............xx..', '4': '..............XX'}; F3 = {'S': 'X..X..X..X..X.XX', 'K': 'x..x..x..x..x...', '4': 'X..X..X..X..X...'}
def able(C):
    """ABLE ARCHER: sequencers and a four-to-the-floor pulse under a clipped riff. E minor."""
    s = Short('able', 'Able Archer', 126, 40, 44, 21, C); b = s.b; Q = ['n0 n0 n12 n0 n0 n10 n0 n7 n0 n0 n12 n0 n3 n0 n5 n7'] * 3 + ['n0 n0 n12 n0 n0 n10 n0 n7 n1 n1 n13 n1 n3 n1 n5 n6']; D4 = [{'K': 'X...X...X...X...', 'S': '....X.......X...', 'H': 'x.xxx.xxx.xxx.xx', 'O': '..x...x...x...x.'}]; DB = [{'K': 'X...X..xX...X.x.', 'S': '....X.......X..g', 'H': 'xgxgxgxgxgxgxgxg'}]
    R = ['m0 . m0 m0 . m0 m0 . o3:2 m0 m0 o1:2 m0 .', 'm0 . m0 m0 . m0 m0 . o5:2 m0 o3:3 o1:2', 'm0 . m0 m0 . m0 m0 . o3:2 m0 m0 o1:2 m0 .', 'm0 . m0 m0 . m0 o6:2 o5:2 o3:2 o1:2 m0 .']; T = ['o0:6 m0:2 o0:4 m0 m0 m0 m0', 'o-4:6 m0:2 o-4:4 o-2:4', 'o3:6 m0:2 o3:4 m0 m0 m0 m0', 'o-2:6 m0:2 o1:4 o-1:4']
    k = s.sec('intro', 4, [{'K': 'X...X...X...X...'}], b=['m0:2 m0:2 m0:2 m0:2 m0:2 m0:2 m0:2 m0:2'], fill=F1); b.seq(k, cyc(Q, 4), 52, .13, auto=(180, 1400)); b.one('radio', k, 2, .16, cut=2600, dur=5)
    k = s.sec('riff', 8, D4, R, fill=F2); b.seq(k, cyc(Q, 8), 52, .10, auto=(700, 1500)); b.stab(k, cyc(['n0:2 .:14', '.:16', 'n3:2 .:14', '.:12 n1:2 n1:2'], 8), 52, g=.09)
    k = s.sec('theme', 8, DB, T, fill=F1); b.pad(k, cyc([(52, 59, 64), (48, 55, 64), (55, 59, 67), (50, 57, 66)], 8), .06); b.seq(k, ['n12:6 n15:2 n14:4 n12:4', 'n14:6 n12:2 n7:8', 'n8:6 n12:2 n15:4 n14:4', 'n12:6 n11:2 n7:8', 'n12:6 n15:2 n19:4 n17:4', 'n15:6 n14:2 n12:8', 'n8:4 n10:4 n12:4 n14:4', 'n11:12 .:4'], 52, .13, hall=.35, sus=.65, dec=.5, cut=900, env=1700, res=.2, att=.012, rel=.12)
    k = s.sec('break', 4, [{'S': 'g.g.g.g.g.g.g.g.', 'K': 'X...............'}, {'S': 'g.g.x.g.g.g.x.g.', 'K': 'X.......X.......'}, {'S': 'x.x.x.x.x.x.x.x.', 'K': 'X...X...X...X...'}, {'S': 'xxxxxxxxXXXXrrrr', 'K': 'X...X...X.X.X.X.'}], b=['o0:16'], crash=False); b.add(riser(s.S.bar * 4, 21), .3, .3, at=s.S.at(k)); b.seq(k, cyc(Q, 4), 52, .11, auto=(200, 3800)); b.one('radio', k, 0, .2, i=2, cut=3000, dur=6)
    k = s.sec('riff2', 8, DB, R, fill=F2); b.seq(k, cyc(Q, 8), 52, .10, auto=(1500, 900)); b.stab(k, cyc(['n0:2 .:6 n0:2 .:6', 'n5:2 .:6 n3:2 .:6'], 8), 52, g=.10); b.one('boom', k, 0, .4)
    k = s.sec('theme2', 8, D4, T, fill=F3); b.pad(k, cyc([(52, 59, 64), (48, 55, 64), (55, 59, 67), (50, 57, 66)], 8), .06); b.seq(k, ['n19:6 n17:2 n15:4 n14:4', 'n15:6 n14:2 n12:8', 'n10:6 n14:2 n17:4 n15:4', 'n14:6 n13:2 n11:8', 'n12:6 n15:2 n19:4 n22:4', 'n20:6 n19:2 n15:8', 'n17:4 n15:4 n14:4 n10:4', 'n12:12 .:4'], 52, .13, hall=.35, sus=.65, dec=.5, cut=1000, env=1900, res=.2, att=.012, rel=.12)
    k = s.sec('outro', 4, [{'K': 'X...X...X...X...', 'H': 'x.x.x.x.x.x.x.x.'}] * 3 + [{'K': 'X...............', 'C': 'X...............'}], ['m0 . m0 m0 . m0 m0 . o3:2 m0 m0 o1:2 m0 .'] * 3 + ['o0:16']); b.seq(k, cyc(Q, 3) + ['n0 .:15'], 52, .11, auto=(1200, 200)); return s.out({})
def checkpoint(C):
    """CHECKPOINT: a slow, swaggering groove; the bass leads, the guitar only answers. D minor."""
    s = Short('checkpoint', 'Checkpoint', 94, 38, 32, 22, C); b = s.b; D1 = [{'K': 'X..x..X...x.....', 'S': '....X.g..g..X..g', 'H': 'x.xgx.xgx.xgx.xg'}, {'K': 'X..x..X...x..x..', 'S': '....X..g.g..X...', 'H': 'x.xgx.xgx.xgx...', 'O': '..............x.'}]; B1 = ['m0 . . m0 . . m0:2 . m0 m3 . m5 . m3 .', 'm0 . . m0 . . m0:2 . m0 m-2 . m-2 m-1 . .']; G1 = ['.:4 x0 . M0 . .:4 o3:2 o0:2', '.:4 x0 . M0 . .:4 o-2:2 o-1:2']; G2 = ['o0:3 m0 . m0 o0:2 . m0 o3:2 o5:2 o3:2', 'o0:3 m0 . m0 o0:2 . m0 o-2:2 o-1:4']; O = ['n24 . . n22 . . n19 . . . n17 . n19 . . .', '.:16', 'n24 . . n22 . . n19 . . . n15 . n17 . n12 .', '.:16']
    k = s.sec('intro', 4, [{'H': 'x.xgx.xgx.xgx.xg'}, {'H': 'x.xgx.xgx.xgx.xg'}, D1[0], D1[1]], b=B1, fill=F1, crash=False); b.one('machine', k, 0, .22, dur=9)
    k = s.sec('groove', 8, D1, G1, B1, F2); b.seq(k, cyc(O, 8), 50, .09, dly=.5, cut=1200, env=2500); b.pad(k, cyc([(50, 57, 60), (50, 57, 60), (48, 55, 58), (49, 55, 58)], 8), .035)
    k = s.sec('riff', 8, D1, G2, fill=F1); b.stab(k, cyc(['n0:2 .:14', '.:12 n10:2 n10:2'], 8), 50, g=.10); b.one('metal', k, 4, .2); b.one('metal', k + 4, 12, .2, i=2)
    k = s.sec('drop', 4, [{'K': 'X.........X.....', 'S': '............X...'}], b=['m0:2 .:8 m3:2 m0:4', 'm0:2 .:8 m-2:2 m-1:4'], fill=F3); b.one('radio', k, 0, .2, i=4, cut=2800, dur=8); b.seq(k, ['n12:4 n15:4 n17:8', 'n18:4 n17:4 n15:8', 'n12:4 n15:4 n17:4 n22:4', 'n21:12 .:4'], 50, .12, hall=.4, sus=.7, dec=.5, cut=700, env=1500, res=.2, att=.03, rel=.2)
    k = s.sec('riff2', 7, D1, G2, fill=F2); b.stab(k, cyc(['n0:2 .:14', '.:12 n10:2 n10:2'], 7), 50, g=.10); b.seq(k, cyc(O, 7), 50, .08, dly=.5, cut=1500, env=2800)
    k = s.sec('end', 1, [{'K': 'X...............', 'C': 'X...............'}], ['o0:16']); return s.out(dict(bass=dict(cut=520, env=2100, dec=.10, sus=.35, drive=4), bass_l=-19, gl=-17.5, dl=-15.5, drums=dict(tune=-2, room=.26)))
def baltic(C):
    """BALTIC APPROACH: grey water, sonar and a slow swell of low drums. For the quiet stretches. D minor."""
    s = Short('baltic', 'Baltic Approach', 80, 38, 28, 23, C); b = s.b; S = s.S; T1 = [{'4': 'X.....x.X.......', '3': '...........x.x..'}, {'4': 'X.....x.X...x...'}]; P = [(50, 57, 65), (46, 53, 62), (43, 50, 58, 62), (45, 52, 61)]
    def ping(bar, m=86, g=.10): t = np.arange(int(1.6 * SR)) / SR; x = np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * t) * np.exp(-t / .22) * np.minimum(1, t / .004); x = np.repeat(x[:, None], 2, 1); b.add(x + 0, g, 1.1, at=S.at(bar)); b.add(delay(np.pad(x, ((0, 4 * SR), (0, 0))), S.bar * 3 / 8, .55, 6, 2500), g * .6, .6, at=S.at(bar))
    k = s.sec('sea', 4, None, b=['o0:16', '~:16'][:1]); b.pad(k, cyc(P, 4), .07, cut=420, env=300); [ping(q) for q in (0, 2)]; b.one('machine', k, 0, .12, i=1, dur=11)
    k = s.sec('swell', 8, T1, b=['o0:16', 'o-4:16', 'o-7:16', 'o-5:16']); b.pad(k, cyc(P, 8), .075, cut=600, env=500); [ping(k + q) for q in (0, 4)]; b.seq(k, ['.:16', '.:16', '.:16', '.:16', 'n12:6 n15:2 n14:8', 'n12:12 n7:4', 'n8:6 n12:2 n10:8', 'n9:16'], 50, .11, hall=.6, dly=.35, sus=.75, dec=.8, cut=600, env=900, res=.1, att=.08, rel=.4)
    k = s.sec('fleet', 8, [{'4': 'X.....x.X...x...', '3': '..........x...xx', 'S': '....g..g....x.gg', 'K': 'X.......X.......'}], b=['o0:6 o0:2 o0:8', 'o-4:6 o-4:2 o-4:8', 'o-7:6 o-7:2 o-7:8', 'o-5:6 o-5:2 o-5:8'], fill=F2, crash=False); b.pad(k, cyc(P, 8), .085, cut=900, env=800); b.seq(k, ['n12:6 n15:2 n17:8', 'n15:6 n14:2 n12:8', 'n14:6 n15:2 n19:8', 'n18:12 n16:4', 'n24:6 n22:2 n19:8', 'n20:6 n19:2 n15:8', 'n17:6 n15:2 n14:8', 'n13:16'], 50, .12, hall=.6, dly=.35, sus=.75, dec=.8, cut=800, env=1100, res=.1, att=.06, rel=.4); b.one('braam', k, 0, .22); b.one('boom', k, 0, .3)
    k = s.sec('deep', 8, T1[:1], b=['o0:16', 'o-4:16', 'o-7:16', 'o-5:16'], crash=False); b.pad(k, cyc(P, 8), .07, cut=480, env=300); [ping(k + q, 86 - 2 * (q > 3)) for q in (0, 2, 4, 6)]; b.add(morse('CQ', .09, 620)[:, None].repeat(2, 1) if morse('CQ', .09, 620).ndim == 1 else morse('CQ', .09, 620), .05, .5, at=S.at(k + 3)); b.one('machine', k + 1, 0, .12, i=2, dur=11); s.calm = True; return s.out(dict(bl=-15.5, dl=-19, bass_l=-20.5, bass=dict(cut=220, env=300, drive=1.5, sus=.8, dec=.6), duck=.15, drums=dict(room=.6, hard=2.)))
def burner(C):
    """AFTERBURNER: the fast one, for the sky. D minor, double time."""
    s = Short('burner', 'Afterburner', 154, 38, 56, 24, C); b = s.b; DD = [{'K': 'X..xX..xX..xX.xx', 'S': '....X.......X...', 'H': 'x.x.x.x.x.x.x.x.'}]; DT = [{'K': 'x.x.x.x.x.x.x.x.', 'S': '..X...X...X...X.', 'H': 'x...x...x...x...'}]; DH = [{'K': 'X.....x...X.....', 'S': '........X.......', 'O': 'x...x...x...x...'}]; R = ['m0 m0 m0 o0:2 m0 m0 o1:2 m0 m0 o3:2 m0 o1:2', 'm0 m0 m0 o0:2 m0 m0 o5:2 m0 m0 o3:2 o1:2 m0', 'm0 m0 m0 o0:2 m0 m0 o1:2 m0 m0 o3:2 m0 o1:2', 'm0 m0 m0 o6:2 m0 m0 o5:2 m0 m0 o3:2 o1:3']; T = ['o0:4 m0 m0 m0 m0 o0:4 m0 m0 m0 m0', 'o-2:4 m-2 m-2 m-2 m-2 o-2:4 o0:4', 'o3:4 m3 m3 m3 m3 o3:4 m3 m3 m3 m3', 'o5:4 m5 m5 m5 m5 o1:4 o1:4']; A = ['n0 n7 n12 n15 n12 n7 n0 n7 n12 n15 n12 n7 n0 n7 n12 n14', 'n-2 n5 n10 n14 n10 n5 n-2 n5 n10 n14 n10 n5 n-2 n5 n10 n12', 'n3 n10 n15 n19 n15 n10 n3 n10 n15 n19 n15 n10 n3 n10 n15 n17', 'n5 n12 n17 n20 n17 n12 n5 n12 n17 n20 n13 n8 n1 n8 n13 n17']
    k = s.sec('spool', 4, [{'H': 'x.x.x.x.x.x.x.x.'}], b=['m0:2 m0:2 m0:2 m0:2 m0:2 m0:2 m0:2 m0:2'], fill=F1, crash=False); b.add(riser(s.S.bar * 4, 5), .3, .2, at=s.S.at(k)); b.seq(k, cyc(A[:1], 4), 50, .11, auto=(250, 2200))
    k = s.sec('riff', 12, DD, R, fill=F2); b.stab(k, cyc(['n0:2 .:14', '.:16', 'n0:2 .:14', '.:8 n5:2 n3:2 n1:2 .:2'], 12), 50, g=.09); b.one('boom', k, 0, .4)
    k = s.sec('climb', 12, DT, T, fill=F1); b.seq(k, cyc(A, 12), 50, .10, auto=(900, 2600)); b.seq(k + 4, ['n19:12 n17:4', 'n14:12 n17:4', 'n15:12 n19:4', 'n20:8 n17:8', 'n24:12 n22:4', 'n22:12 n21:4', 'n19:12 n22:4', 'n20:8 n25:8'], 50, .12, hall=.35, sus=.7, dec=.5, cut=1100, env=1800, res=.2, att=.01, rel=.12)
    k = s.sec('glide', 8, DH, ['o0:16', 'o-2:16', 'o-4:16', 'o1:16'], fill=F3); b.pad(k, cyc([(50, 57, 65), (48, 55, 64), (46, 53, 62), (51, 58, 63)], 8), .07, cut=1100); b.one('radio', k, 0, .2, i=1, cut=3000, dur=7); b.seq(k, cyc(A[:2], 8), 50, .07, auto=(500, 1600))
    k = s.sec('riff2', 8, DD, R, fill=F2); b.stab(k, cyc(['n0:2 .:14', '.:8 n5:2 n3:2 n1:2 .:2'], 8), 50, g=.09); b.seq(k, cyc(A[:1], 8), 62, .05, auto=(1500, 2500))
    k = s.sec('climb2', 10, DT, T, fill=F3); b.seq(k, cyc(A, 10), 50, .10, auto=(1500, 3000)); b.seq(k, cyc(['n24:12 n22:4', 'n22:12 n21:4', 'n19:12 n22:4', 'n20:8 n25:8'], 10), 50, .12, hall=.35, sus=.7, dec=.5, cut=1200, env=1900, res=.2, att=.01, rel=.12)
    k = s.sec('end', 2, [{'K': 'X..X..X..X..X...', 'S': 'X..X..X..X..X...'}, {'K': 'X...............', 'C': 'X...............'}], ['o0:3 o0:3 o1:3 o3:3 o1:4', 'o0:16'], crash=False); return s.out(dict(gl=-16.2))
def dead(C):
    """DEAD HAND: a machine that marches by itself. C sharp minor with a raised seventh."""
    s = Short('dead', 'Dead Hand', 114, 37, 40, 25, C); b = s.b; M = [{'K': 'X...X...X...X...', 'S': 'x.xxx.x.x.xxx.xr'}, {'K': 'X...X...X...X...', 'S': 'x.xxx.x.xxxxx.rr'}]; H = [{'K': 'X.....X.X.....x.', 'S': '....X.......X...', 'H': 'x.x.x.x.x.x.x.x.'}]; R = ['m0:2 m0:2 o0:2 m0 m0 o1:2 m0 m0 o0:4', 'm0:2 m0:2 o0:2 m0 m0 o3:2 o1:2 o-1:4', 'm0:2 m0:2 o0:2 m0 m0 o1:2 m0 m0 o0:4', 'm0:2 m0:2 o6:2 m0 m0 o5:2 o1:2 o-1:4']; L = ['n0:4 n2:4 n3:6 n2:2', 'n2:4 n0:4 n7:8', 'n8:6 n7:2 n3:4 n2:4', 'n-1:12 .:4', 'n0:4 n2:4 n3:6 n5:2', 'n7:4 n8:4 n12:8', 'n11:6 n8:2 n7:4 n5:4', 'n7:12 .:4']; P = [(49, 56, 61, 64), (49, 56, 61, 64), (45, 52, 57, 61), (44, 51, 56, 60)]; Q = ['n0:2 n12:2 n0:2 n12:2 n0:2 n12:2 n0:2 n11:2']; ld = dict(hall=.4, sus=.75, dec=.5, cut=700, env=1500, res=.15, att=.02, rel=.15)
    k = s.sec('signal', 4, [{'K': 'X...X...X...X...'}], b=['m0:2 .:2 m0:2 .:2 m0:2 .:2 m0:2 .:2'], fill=F1, crash=False); b.seq(k, cyc(Q, 4), 49, .11, auto=(200, 900)); b.one('radio', k, 4, .18, i=3, cut=2400, dur=6)
    k = s.sec('march', 8, M, b=['m0:2 m0:2 m0:2 m0:2 m0:2 m0:2 m0:2 m0:2'], fill=F1); b.pad(k, cyc(P, 8), .07, cut=700); b.seq(k, L, 49, .14, **ld); b.seq(k, L, 61, .06, **ld); b.one('boom', k, 0, .4)
    k = s.sec('riff', 8, H, R, fill=F2); b.seq(k, cyc(Q, 8), 49, .08, auto=(700, 1800)); b.stab(k, cyc(['n0:2 .:14', '.:12 n-1:4'], 8), 49, (0, 7, 12, 15), g=.10); [b.one('metal', k + q, 4, .2, i=q) for q in (0, 2, 4, 6)]
    k = s.sec('silence', 4, [{'4': 'X.......x.......'}, {'4': 'X.......x...x...'}], b=['o0:16', 'o-4:16'], fill=F3, crash=False); b.pad(k, P, .08, cut=500, env=900); b.add(air_siren(s.S.bar * 3, 260, 520, 6)[:, None].repeat(2, 1) if air_siren(1.).ndim == 1 else air_siren(s.S.bar * 3, 260, 520, 6), .06, .6, at=s.S.at(k)); b.add(riser(s.S.bar * 2, 9), .25, .3, at=s.S.at(k + 2))
    k = s.sec('march2', 8, [dict(M[0], H='x.x.x.x.x.x.x.x.'), M[1]], ['o0:4 m0 m0 m0 m0 o0:4 m0 m0 m0 m0', 'o0:4 m0 m0 m0 m0 o3:4 o2:4', 'o-4:4 m-4 m-4 m-4 m-4 o-4:4 m-4 m-4 m-4 m-4', 'o-5:4 m-5 m-5 m-5 m-5 o-1:8'], fill=F1); b.pad(k, cyc(P, 8), .07, cut=900); b.seq(k, L, 49, .13, **ld); b.seq(k, L, 61, .09, **ld)
    k = s.sec('riff2', 7, H, R, fill=F3); b.seq(k, cyc(Q, 7), 49, .09, auto=(1800, 900)); b.stab(k, cyc(['n0:2 .:14', '.:12 n-1:4'], 7), 49, g=.10)
    k = s.sec('end', 1, [{'K': 'X...............', 'C': 'X...............'}], ['o0:16']); return s.out(dict(drums=dict(tune=-1)))
def frost(C):
    """FROZEN GROUND: breath in the cold, a slow pulse, hardly any drums. For the quiet stretches. E minor."""
    s = Short('frost', 'Frozen Ground', 72, 40, 24, 26, C); b = s.b; P = [(52, 59, 64, 67), (48, 55, 64, 67), (45, 52, 60, 64), (47, 54, 63, 66)]; A = ['n24:2 n19:2 n15:2 n12:2 n19:2 n15:2 n12:2 n7:2', 'n20:2 n15:2 n12:2 n8:2 n15:2 n12:2 n8:2 n3:2', 'n17:2 n12:2 n8:2 n5:2 n12:2 n8:2 n5:2 n0:2', 'n19:2 n14:2 n11:2 n7:2 n14:2 n11:2 n7:2 n2:2']; pl = dict(hall=.7, dly=.5, dec=.22, sus=.05, cut=900, env=1900, res=.1, att=.004, rel=.3, kind='tri'); B = ['o0:16', 'o-4:16', 'o-7:16', 'o-5:16']
    k = s.sec('breath', 4, None, b=B); b.pad(k, P, .07, cut=450, env=400); b.seq(k, A, 52, .08, **pl); b.one('machine', k, 0, .08, dur=11)
    k = s.sec('pulse', 8, [{'K': 'X.........x.....', 'H': '....g.......g...'}], b=B, crash=False); b.pad(k, cyc(P, 8), .075, cut=600, env=500); b.seq(k, cyc(A, 8), 52, .09, **pl); b.seq(k + 4, ['n12:8 n14:4 n15:4', 'n14:4 n12:4 n7:8', 'n8:8 n12:4 n10:4', 'n11:16'], 52, .11, hall=.7, dly=.3, sus=.8, dec=.8, cut=600, env=800, res=.08, att=.09, rel=.5)
    k = s.sec('thaw', 8, [{'K': 'X.....x...X.....', 'S': '............o...', 'H': '..g...g...g...g.', '4': '..............x.'}], b=['o0:6 o0:10', 'o-4:6 o-4:10', 'o-7:6 o-7:10', 'o-5:6 o-5:10'], crash=False); b.pad(k, cyc(P, 8), .085, cut=900, env=700); b.seq(k, cyc(A, 8), 52, .09, **pl); b.seq(k, ['n19:8 n17:4 n15:4', 'n15:4 n14:4 n12:8', 'n17:8 n15:4 n12:4', 'n14:12 n11:4', 'n24:8 n22:4 n19:4', 'n20:4 n19:4 n15:8', 'n17:8 n20:4 n17:4', 'n18:8 n15:8'], 52, .11, hall=.7, dly=.3, sus=.8, dec=.8, cut=750, env=900, res=.08, att=.07, rel=.5); b.one('boom', k, 0, .2)
    k = s.sec('snow', 4, [{'K': 'X...............'}], b=B[:3] + ['o0:16'], crash=False); b.pad(k, P[:3] + P[:1], .07, cut=450, env=300); b.seq(k, A[:3] + ['n24:16'], 52, .08, **pl); s.calm = True; return s.out(dict(bl=-15.5, dl=-21, bass_l=-21, bass=dict(cut=200, env=250, drive=1.5, sus=.8, dec=.6), duck=.1, drums=dict(room=.6, hard=2.)))
def rubble(C):
    """RUBBLE: street fighting between bare walls; beaten metal keeps the time. E with a flat second."""
    s = Short('rubble', 'Rubble', 106, 40, 36, 27, C); b = s.b; D1 = [{'K': 'X.x...X...x.X...', 'S': '....X..g....X.g.', 'H': 'x.x.x.x.x.x.x.x.'}, {'K': 'X.x...X...x.X.x.', 'S': '....X..g....X..r', 'H': 'x.x.x.x.x.x.x...', 'O': '..............x.'}]; DT = [{'K': 'X.x...X.x.X...x.', 'S': '....X.......X...', '3': '..x....x..x....x', '4': 'x.....x.....x...'}]; R = ['m0 m0 . o1:2 m0 . m0 o0:2 . m0 o1:2 o3:2', 'm0 m0 . o1:2 m0 . m0 o6:2 . o5:2 o3 o1:2', 'm0 m0 . o1:2 m0 . m0 o0:2 . m0 o1:2 o3:2', 'm0 m0 . o3:2 m0 . m0 o1:4 o-2:4']; T = ['o0:8 o-2:8', 'o-4:8 o1:8', 'o0:8 o3:8', 'o5:6 o3:2 o1:8']; Q = ['n0 . n0 n12 . n0 . n1 n0 . n13 n0 . n0 n1 .']
    def metal(k, n, g=.24):
        for i in range(n):
            for j, q in enumerate(((3, 10), (3, 6, 14))[i % 2]): b.one('metal', k + i, q, g * (1 if j else .8), .25, i=(i * 2 + j) % 7, pitch=-2, dur=.9)
    k = s.sec('dust', 4, [{'4': 'X.....x.X.......'}, {'4': 'X.....x.X...x.x.', '3': '..............xx'}], b=['m0:2 .:14'], fill=F2, crash=False); metal(k, 4); b.seq(k, cyc(Q, 4), 40, .12, auto=(200, 900)); b.one('steam', k, 0, .2)
    k = s.sec('riff', 8, D1, R, fill=F1); metal(k, 8); b.seq(k, cyc(Q, 8), 52, .07, auto=(600, 1500)); b.one('boom', k, 0, .4)
    k = s.sec('wall', 8, DT, T, fill=F2); b.pad(k, cyc([(52, 59, 64), (48, 55, 63), (52, 59, 67), (57, 60, 65)], 8), .06); b.stab(k, cyc(['n0:2 .:6 n-2:2 .:6', 'n-4:2 .:6 n1:2 .:6'], 8), 52, g=.09); b.seq(k, ['n12:4 n13:4 n12:4 n10:4', 'n8:8 n13:8', 'n12:4 n15:4 n17:4 n15:4', 'n17:4 n15:4 n13:8'] * 2, 52, .11, hall=.4, sus=.7, dec=.5, cut=800, env=1600, res=.25, att=.012, rel=.15)
    k = s.sec('cellar', 4, [{'K': 'X.........X.....', 'S': '............o...'}], b=['m0:2 .:8 m1:2 m0:4'], fill=F3, crash=False); metal(k, 4, .18); b.one('radio', k, 0, .2, i=5, cut=2800, dur=8); b.seq(k, cyc(Q, 4), 52, .09, auto=(300, 2600)); b.add(riser(s.S.bar * 2, 4), .25, .3, at=s.S.at(k + 2))
    k = s.sec('riff2', 11, D1, R, fill=F2); metal(k, 11); b.seq(k, cyc(Q, 11), 52, .08, auto=(900, 2200)); b.stab(k + 4, cyc(['n0:2 .:14', '.:8 n1:2 .:6'], 7), 52, g=.09)
    k = s.sec('end', 1, [{'K': 'X...............', 'C': 'X...............', '4': 'X...............'}], ['o0:16']); return s.out(dict(drums=dict(tune=-2, hard=8.), gl=-16.2))
ALL = dict(able=able, checkpoint=checkpoint, baltic=baltic, burner=burner, dead=dead, frost=frost, rubble=rubble)
def main(name, W):
    from bank import fx
    if name not in ALL: import more; ALL.update(more.ALL)
    B = pickle.load(open(W + '/cut.pkl', 'rb')); C = dict(B, o={}, fx=fx(), irs=dict(plate=make_ir(1.1, 1, 9000, .008), hall=make_ir(2.8, 2, 5000, .022, 1.1), room=make_ir(.35, 3, 7000, .004))); S, st = ALL[name](C); calm = 'guitar' not in st; out = f'{W}/out/{name}'; os.makedirs(out, exist_ok=True); pre = {k: round(float(lufs(v)), 1) for k, v in st.items()}
    for k in st: st[k] = eq(hp(ovs(st[k], lambda x: sat(x, 2.5), 2), 33, 3), ('ls', 50, -3.5))
    st, info = master(st, -15. if calm else -11.5); n = int(S.bars * S.bar * SR) + 2 * SR; f = np.ones(n); f[-int(1.8 * SR):] = np.linspace(1, 0, int(1.8 * SR)) ** 2; mix = 0
    for k, v in st.items(): v = v[:n] if len(v) >= n else np.pad(v, ((0, n - len(v)), (0, 0))); v = v * f[:, None]; sf.write(f'{out}/{k}.wav', v.astype(np.float32), SR, subtype='FLOAT'); mix = mix + v
    info.update(name=name, title=S.title, bpm=S.bpm, bars=S.bars, barSec=S.bar, seconds=n / SR, marks=S.marks, stems=list(st), notes=[[t, d, S.root + o[0]] for t, d, k, o in S.g if k == 'o' and d > .35], pre=pre, lufs=float(lufs(mix)), truePeak_dB=float(20 * np.log10(true_peak(mix)))); json.dump(info, open(out + '/info.json', 'w'), indent=1); print(json.dumps({k: v for k, v in info.items() if k not in ('marks', 'notes')}))
if __name__ == '__main__': bank(*sys.argv[2:4]) if sys.argv[1] == 'bank' else main(*sys.argv[1:3])
