"""The heavy pieces: low brass, big drums, strings in short strokes, an organ and marching boots, over the distorted guitars and the drum kit of the bank in shorts.py.
They are quiet and loud in turn (s.dyn), build up over the whole piece and keep a pulse to march to. All melodies are original. Rendered by shorts.py: python shorts.py <track> <work dir>."""
from engine import *
from scipy.signal import lfilter
from engine import TOK
from shorts import F1, F2, F3, bass, cyc, drums, guitar, level
from third import Band, HIT, additive, bell, modes, tail, tau, timpani, voice
import glob
def bp(x, a, b, n=2): return sosfilt(butter(n, (a, b), 'bp', fs=SR, output='sos'), x)
# ---------- instruments: one note as a mono array; m = pitch, d = seconds held, v = force, r = random numbers ----------
def strings(m, d, v, r, soft=False):
    """A section: ten players a little apart in pitch and time. Held notes swell, short ones bite."""
    a = .16 if soft else .035; y = 0
    for _ in range(5): z = synth(m + r.normal(0, .05), d, r, voices=2, det=9, cut=1100 if soft else 1500, env=700 if soft else 2600 * v, dec=.3, sus=.6, res=.02, att=a * r.uniform(.7, 1.4), rel=.16 if soft else .07, vib=.10 if d > .4 else 0, drive=1.).mean(1); y = y + z if isinstance(y, int) else y[:min(len(y), len(z))] + z[:min(len(y), len(z))]
    b = bp(r.normal(0, 1, len(y)), 1800, 5200) * np.minimum(1, tau(len(y)) / .004) * np.exp(-tau(len(y)) / .035) * (.02 if soft else .10)      # the bow taking hold
    return eq(y / 5 + b * v, ('pk', 290, 2.5, 1.), ('pk', 1200, -2, 1.), ('hs', 5200, -5, .7)) * v
def spic(m, d, v, r): return strings(m, min(d, .13), v, r) * np.exp(-tau(int((min(d, .13) + .07 * 5) * SR)) / .11)      # thrown strokes
def brass(m, d, v, r):
    """Low brass, forte: the tone brightens after the attack and rasps."""
    n = int((d + .5) * SR); t = tau(n); e = np.clip(t / .07, 0, 1) ** .7 * np.where(t < d, 1, np.exp(-(t - d) / .11)); y = 0
    for c in (-.07, .0, .06, -11.96): y = y + additive(m + c, d, r, [(k, k ** -.55) for k in range(1, 26)], .05, .5, .04, 4.6) * (.6 if c < -1 else 1)
    fc = 260 + (900 + 2100 * v) * np.clip(t / .16, 0, 1) * np.exp(-t / max(1.2, d)); y = lp2(y * .2, fc); return sat(y * 1.8 * v, 9.) * e * .8
def lp2(x, fc):
    """A gentle low pass whose edge moves; done in blocks that overlap."""
    B = 2048; H = B // 2; w = np.hanning(B + 1)[:B]; x = np.pad(x, (H, B)); y = np.zeros(len(x)); fr = np.fft.rfftfreq(B, 1 / SR)
    for i in range(0, len(x) - B, H): f = fc[min(i, len(fc) - 1)]; y[i:i + B] += np.fft.irfft(np.fft.rfft(x[i:i + B] * w) / np.sqrt(1 + (fr / f) ** 6), B)
    return y[H:H + len(fc)]
def braam(m, d, v, r):
    """The wall: brass over three octaves, sagging a little at the end, with a metal rasp and a floor under it."""
    n = int((d + 1.2) * SR); t = tau(n); bend = -.55 * np.clip((t - d * .55) / max(.2, d), 0, 1) ** 2; ph = np.cumsum(hz(m + bend)) / SR; y = np.zeros(n)
    for o, a in ((.5, .8), (1, 1), (2, .7), (3, .28), (4, .3)):
        for c in (-.0045, 0, .005): q = ph * o * (1 + c) + r.random(); y += a * (2 * (q % 1) - 1)
    fc = 130 + (1500 + 1900 * v) * (np.clip(t / .05, 0, 1) * np.exp(-t / (.32 * d + .1)) * .75 + .25 * np.exp(-((t - d * .45) / (d * .3)) ** 2)); y = lp2(y * .13, fc); y = sat(y * 2.2, 13.) + .5 * np.sin(2 * np.pi * ph * .5) * np.clip(t / .03, 0, 1); return y * np.clip(t / .018, 0, 1) * np.where(t < d, 1, np.exp(-(t - d) / .3)) * v * .7
def pipes(m, d, v, r):
    """A church organ: five ranks, each with its chiff."""
    n = int((d + .35) * SR); y = np.zeros(n)
    for o, a in ((-12, .7), (0, 1.), (12, .62), (19, .24), (24, .3), (31, .10)): z = additive(m + o + r.normal(0, .015), d, r, ((1, 1), (2, .34), (3, .2), (4, .1), (5, .06)), .03 + .02 * r.random(), .3); y[:len(z)] += a * z[:n]
    c = bp(r.normal(0, 1, n), max(200, float(hz(m)) * 1.6), float(hz(m)) * 5 + 900) * np.exp(-tau(n) / .05) * .12; return (y * .22 + c) * v
def pluck(m, d, v, r): return synth(m, min(d, .3), r, voices=2, det=6, cut=420, env=1500 * v, dec=.12, sus=.12, res=.15, att=.004, rel=.18).mean(1) * v
def growl(m, d, v, r): y = synth(m, d, r, voices=2, det=7, cut=170, env=900 * v, dec=.12, sus=.35, res=.3, att=.004, rel=.04, sub=.7, drive=3.2).mean(1); return sat(y * 1.6, 12.) * v * .8      # a bass with an engine in it
def wail(N, r, glide_=.09):
    """One long breath over several notes, a voice far away. N: [(start, pitch, force)], ends with (end, None, 0)."""
    T = N[-1][0]; n = int((T + .8) * SR); t = tau(n); m = np.zeros(n); a = np.zeros(n)
    for (t0, p, v), (t1, _, _) in zip(N, N[1:]): i, j = int(t0 * SR), int(t1 * SR); m[i:] = p; a[i:j] = v
    k = np.exp(-1 / (glide_ * SR)); m = lfilter([1 - k], [1, -k], m - m[0]) + m[0]; k2 = np.exp(-1 / (.12 * SR)); a = lfilter([1 - k2], [1, -k2], a); m = m + .28 * np.sin(2 * np.pi * np.cumsum(5.1 + .5 * np.sin(2 * np.pi * .7 * t)) / SR) * np.clip(np.sin(2 * np.pi * .21 * t) * .5 + .7, 0, 1); ph = 2 * np.pi * np.cumsum(hz(m)) / SR
    y = sum(np.sin(k * ph) * k ** -1.1 for k in range(1, 15)) + .12 * bp(r.normal(0, 1, n), 900, 5000); y = sum(g * bp(y, f * .84, f * 1.18) for f, g in ((780, 1.), (1250, .7), (2900, .28))); return y * a
# ---------- percussion ----------
def taiko(v, r, f=58):
    """A group at big drums: five sticks that do not land at quite the same time."""
    n = int(1.5 * SR); y = np.zeros(n)
    for _ in range(5):
        t = tau(n); q = f * r.uniform(.94, 1.07); z = np.sin(2 * np.pi * np.cumsum(q * (1 + .75 * np.exp(-t / .028))) / SR) * np.exp(-t / .34) + .4 * np.sin(2 * np.pi * q * 1.59 * t) * np.exp(-t / .16) + .22 * np.sin(2 * np.pi * q * 2.6 * t) * np.exp(-t / .07) + .42 * bp(r.normal(0, 1, n), 160, 1900) * np.exp(-t / .018) * v; i = int(abs(r.normal(0, .006)) * SR); y[i:] += z[:n - i]
    return tail(sat(y / 3.4 * v, 6.), .1)
def rim(v, r): n = int(.12 * SR); t = tau(n); return (bp(r.normal(0, 1, n), 1300, 4200) * np.exp(-t / .012) + .4 * np.sin(2 * np.pi * 820 * t) * np.exp(-t / .02)) * v
def boots(v, r):
    """A company on gravel: thirty heels within a few hundredths of a second."""
    n = int(.42 * SR); y = np.zeros(n); t = tau(n)
    for _ in range(30): i = int(abs(r.normal(.012, .014)) * SR); q = r.uniform(.5, 1); m = n - i; y[i:] += q * (np.sin(2 * np.pi * np.cumsum(r.uniform(68, 105) * (1 + .8 * np.exp(-t[:m] / .012))) / SR) * np.exp(-t[:m] / .045) * .5 + bp(r.normal(0, 1, m), 500, 4600) * (np.exp(-t[:m] / .022) * .5 + .11 * np.exp(-((t[:m] - .07) / .035) ** 2)))
    return tail(y / 8 * v, .05)
def tick(v, r, k=0): n = int(.09 * SR); t = tau(n); return (sum(a * np.sin(2 * np.pi * f * (1 - .16 * k) * t) * np.exp(-t / q) for f, a, q in ((2350, 1, .006), (4120, .7, .004), (930, .55, .013))) + .5 * hp(r.normal(0, 1, n), 4000) * np.exp(-t / .0015)) * v
def anvil(v, r): n = int(.9 * SR); t = tau(n); return tail((sum(a * np.sin(2 * np.pi * f * t + r.random()) * np.exp(-t / q) for f, a, q in ((612, .8, .16), (1043, 1, .22), (1911, .7, .15), (2784, .5, .1), (4310, .3, .06))) + bp(r.normal(0, 1, n), 1500, 8000) * np.exp(-t / .006)) * v * .5)
FN = dict(T=lambda v, r: taiko(v, r), t=lambda v, r: taiko(v, r, 92) * .8, R=rim, B=boots, k=lambda v, r: tick(v, r), l=lambda v, r: tick(v, r, 1), A=anvil)
PAN = dict(T=0, t=.3, R=-.35, B=0, k=.12, l=-.12, A=.25)
def held(S):
    """The sequencer of a song, with notes that may hold over the bar line and bars that may be left short."""
    def seq(bar, bars, grid=16):
        for i, b in enumerate(bars):
            p = 0
            for w in b.split():
                n = int(w.split(':')[1]) if ':' in w else 1
                if w[0] not in '.~': m = TOK.match(w); assert m and p < grid, (w, b); yield S.at(bar + i, p, grid), n * S.bar / grid, m[1], (int(m[2]), int(m[3]) if m[3] else None)
                p += n
    return seq
class Heavy(Band):
    """dyn: how loud each part of the piece is, in decibels under the loudest."""
    def __init__(s, *a, **k): super().__init__(*a, **k); s.S.seq = held(s.S); s.dyn = {}; s.soft = {}; s.aim = -4; s.lead = {k: np.zeros((s.b.n, 2)) for k in ('bed', 'top')}; s.C['irs'].setdefault('nave', make_ir(4.2, 11, 3600, .03, 1.25, .35))
    def to(s, y, to, g, hall, ir='hall'):
        y = y if y.ndim == 2 else y[:, None].repeat(2, 1); y = y[:s.b.n]; y = np.pad(y, ((0, s.b.n - len(y)), (0, 0))); z = y + rev(hp(y, 130), s.C['irs'][ir]) * hall if hall else y; dict(low=s.low, top=s.top, bed=s.b.dry)[to][:] += z * g
        if s.tune and to in s.lead: s.lead[to] += y * g
    tune = False
    def sing(s, *a, **k): s.tune = True; s.sect(*a, **k); s.tune = False      # the part that carries the tune: out() measures whether it is heard
    def drum(s, k, pats, g=.3, to='low', hall=.35, ir='hall'):
        """One dict a bar: letter of FN → pattern (X loud, x, g soft)."""
        y = np.zeros((s.b.n, 2))
        for i, p in enumerate(pats):
            for c, q in p.items():
                a = (1 + PAN[c]) / 2; w = np.array([np.sqrt(2 * (1 - a)), np.sqrt(2 * a)]); q = q.replace(' ', '')
                for j, ch in enumerate(q):
                    if ch != '.': put(y, max(0, s.S.at(k + i, j, len(q)) + s.r.normal(0, .002)) * SR, FN[c]({'X': 1.15, 'x': .8, 'g': .4}[ch] * s.r.uniform(.93, 1.05), s.r)[:, None] * w, 1)
        s.to(y, to, g, hall, ir)
    def sect(s, inst, k, bars, root, g=.1, to='bed', hall=.35, ir='hall', w=.55, chord=(0,), short=1., **kw):
        """A part played by two halves of a section, left and right."""
        y = np.zeros((s.b.n, 2))
        for side in (-1, 1):
            a = (1 + w * side) / 2; p = np.array([np.sqrt(2 * (1 - a)), np.sqrt(2 * a)])
            for t, d, x, (o, _) in s.S.seq(k, bars, s.grid):
                for c in chord: put(y, max(0, t + s.r.normal(0, .005)) * SR, inst(root + o + c, d * short, {'M': 1.2, 'm': .75}.get(x, 1.) * s.r.uniform(.94, 1.05), s.r, **kw)[:, None] * p, .6)
        s.to(y, to, g, hall, ir)
    def wail(s, k, N, root, g=.1, hall=.9):
        """N: [(step of the bar counted from bar k, offset or None for the end, force)]"""
        st = s.S.bar / 16; L = [(a * st, None if o is None else root + o, v) for a, o, v in N]; y = wail([(t - L[0][0], m, v) for t, m, v in L], s.r); z = np.zeros((s.b.n, 2)); put(z, (s.S.at(k) + L[0][0]) * SR, y[:, None].repeat(2, 1), 1); s.tune = True; s.to(z + delay(z, s.S.bar * 3 / 8, .45, 5, 2200) * .35, 'bed', g, hall, 'nave'); s.tune = False
    def file(s, pat, k, step=0, g=.2, to='bed', pitch=0, cut=None, dur=None, hall=.3, skip=0.):
        """A recording from the local Sonniss bundles; without them the piece goes without it."""
        from bank import load
        f = sorted(glob.glob(os.path.expanduser('~/GitHub/') + pat))
        if not f: return
        x = load(f[0], (dur or 12) + skip + 1).astype(float); x = x[int(skip * SR):]; x = x[:, :2] if x.shape[1] > 1 else x.repeat(2, 1); x = x / (abs(x).max() + 1e-9); x = shift(x, pitch) if pitch else x
        if cut: x = lp(x, cut)
        if dur: x = x[:int(dur * SR)].copy(); q = min(len(x), int(.6 * SR)); x[-q:] *= np.linspace(1, 0, q)[:, None]
        y = np.zeros((s.b.n, 2)); put(y, s.S.at(k, step) * SR, x, 1); s.to(y, to, g, hall)
    def out(s, L):
        """soft: how far the guitars step back in a part, in decibels. aim: how loud the tune is against everything else, between 250 Hz and 3 kHz."""
        S, C = s.S, s.C; assert s.at == S.bars, (s.at, S.bars); dr, kicks = drums(S, C['d'], C['irs'], **L.get('drums', {})); n = len(dr) - SR; w = int(.06 * SR)
        def ride(D): g = np.zeros(n); [g.__setitem__(slice(int(S.at(a) * SR), int(S.at(a + k) * SR)), D.get(q, 0)) for q, a, k in S.marks]; return db(np.convolve(np.pad(g, (w, w), 'edge'), np.ones(w) / w, 'same')[w:-w][:n])[:, None]
        rh = level(dr[:n], L.get('dl', -15)) + level(s.low[:n], L.get('ll', -19)); st = {}
        if S.b: rh = rh + level(bass(S, n, kicks, **L.get('bass', {})), L.get('bass_l', -19))
        st['rhythm'] = rh; y = np.zeros((n, 2)); T = level(hp(s.top[:n], 60), L.get('tl', -17.5)) if abs(s.top).max() > 0 else y
        if S.g: g = guitar(S, C['g'], n); y = y + level(eq(hp(g, 85), ('pk', 300, -2, .8), ('pk', 900, -2.5, .7)) + rev(g, C['irs']['room']) * .06, L.get('gl', -18)) * ride(s.soft)
        if abs(y + T).max() > 0: st['guitar'] = y + T
        b0 = s.b.out(kicks, depth=L.get('duck', .25)); st['bed'] = level(b0, L.get('bl', -18.5))[:n]; mix = bp(sum(st.values()), 250, 3000)
        k = [np.sqrt((a ** 2).mean() / max(1e-12, (b ** 2).mean())) for a, b in ((st['bed'], b0[:n]), (T, s.top[:n]))]; lead = bp(s.lead['bed'][:n] * k[0] + s.lead['top'][:n] * k[1], 250, 3000)
        up = {}
        for q, a, m in S.marks:
            i, j = int(S.at(a) * SR), int(S.at(a + m) * SR); e = 10 * np.log10(max(1e-12, (lead[i:j] ** 2).mean()) / ((mix[i:j] - lead[i:j]) ** 2).mean())
            if e > -23: up[q] = min(12, max(0, s.aim - e)); print(f'  tune in {q}: {e:.1f} dB against the rest, lifted by {up[q]:.1f}', flush=True)
        if up:
            U = ride(up) - 1; st['bed'] = st['bed'] + s.lead['bed'][:n] * k[0] * U
            if 'guitar' in st: st['guitar'] = st['guitar'] + s.lead['top'][:n] * k[1] * U
        G = ride(s.dyn); return S, {k: np.where(np.isfinite(v), v, 0)[:n] * G[:len(v)] for k, v in st.items()}
mv = lambda q, x: ' '.join((c if c[0] == '.' else c[0] + str(int(c[1:].split(':')[0]) + q) + (':' + c.split(':')[1] if ':' in c else '')) for c in x.split())
def iron(C):
    """IRON STRAIT: a company on gravel, one riff and a tune that everybody can sing. D minor, 100."""
    s = Heavy('iron', 'Iron Strait', 100, 38, 36, 61, C); b = s.b; s.soft = dict(theme=-4, riff2=-2); s.dyn = dict(gravel=-5, hold=-5, off=-3)
    BO = [{'B': 'x...x...x...x...'}]; BT = [{'B': 'x...x...x...x...', 'T': 'X.............x.'}, {'B': 'x...x...x...x...', 'T': 'X.....x...x...xx'}]
    D = [{'K': 'X.....X.X.......', 'S': '....X.......X...', 'O': 'x...x...x...x...'}, {'K': 'X.....X.X...x.x.', 'S': '....X.......X..x', 'O': 'x...x...x...x...'}]
    R = ['o0:3 m0 . m0 m0 . o3:2 o1:2 m0 m0 . .', 'o0:3 m0 . m0 m0 . o5:2 o3:2 o1:2 m0 m0', 'o0:3 m0 . m0 m0 . o3:2 o1:2 m0 m0 . .', 'o-4:4 m-4 m-4 o-2:4 m-2 m-2 o-1:4']
    TH = ['n0:6 n3:2 n7:8', 'n8:4 n7:4 n5:4 n3:4', 'n5:6 n3:2 n0:8', 'n1:8 n-2:8', 'n0:6 n3:2 n10:8', 'n12:6 n10:2 n8:8', 'n7:4 n8:4 n5:4 n3:4', 'n2:8 n-1:8']
    OS = 'n0 n0 n7 n0 n8 n0 n7 n0 n0 n0 n7 n0 n5 n0 n3 n1'; CH = [(0, 7, 12), (-4, 3, 8), (5, 8, 12), (1, 5, 10), (0, 7, 15), (-4, 3, 12), (-2, 5, 10), (-1, 2, 7)]
    k = s.sec('gravel', 4, [{}, {}, {'S': 'g.gggg.gg.gggg.g'}, {'S': 'g.gggg.gg.ggxxxx'}], crash=False); s.drum(k, BO * 2 + BT, .42, hall=.2); s.sect(strings, k, ['n0:16'] * 4, 38, .10, soft=True, chord=(0, 7)); b.one('radio', k, 2, .13, i=3, cut=2400, dur=5)
    k = s.sec('riff', 8, D, R, fill=F1); s.drum(k, cyc(BT, 8), .34, hall=.2); s.play(braam, k, ['n0:12', '.:16', '.:16', '.:16', 'n0:12'], 38, .26, 'bed', .35); s.drum(k, [{'A': '....x.......x...'}] * 8, .10)
    k = s.sec('theme', 8, [{'K': 'X.........X.....', 'S': '........X.......', 'O': 'x...x...x...x...'}], ['o0:16', 'o-4:16', 'o5:16', 'o1:8 o-2:8', 'o0:16', 'o-4:16', 'o-2:16', 'o-1:16'], fill=F2); s.sing(brass, k, TH, 50, .20, 'bed', .4); s.sect(brass, k, TH, 38, .12, 'bed', .3); s.sect(spic, k, [mv(q, OS) if q else OS for q in (0, -4, 5, 1, 0, -4, -2, -1)], 50, .12, 'top', .25); [s.play(voice, k + i, ['n0:16'], 50, .07, 'bed', .6, chord=c) for i, c in enumerate(CH)]; s.drum(k, [{'T': 'X.....x.X.......'}, {'T': 'X.....x.X...x.xx'}] * 4, .34)
    k = s.sec('hold', 4, [{}, {}, {'S': 'g.gggg.gg.gggg.g'}, {'S': 'g.x.g.x.x.x.xxxx'}], ['o0:16', '.:16', '.:16', '.:16'], b=[], crash=False); s.drum(k, BO * 3 + BT[1:], .42, hall=.2); s.sect(strings, k, ['n0:16', 'n1:16', 'n3:16', 'n1:8 n-1:8'], 50, .11, soft=True, chord=(0, 7)); b.one('radio', k, 4, .14, i=1, cut=2600, dur=6); b.add(riser(s.S.bar * 2, 5), .20, .3, at=s.S.at(k + 2))
    k = s.sec('riff2', 11, D, [mv(q, 'o0:3 m0 . m0 m0 . o0:2 o0:2 m0 m0 . .') for q in (0, -4, 5)] + ['o1:3 m1 . m1 m1 . o-2:2 o-2:2 m-2 m-2 . .'] + [mv(q, 'o0:3 m0 . m0 m0 . o0:2 o0:2 m0 m0 . .') for q in (0, -4, -2, -1)], fill=F3); s.drum(k, cyc(BT, 11), .34, hall=.2); s.sing(brass, k, cyc(TH, 11), 50, .16, 'top', .4, chord=(0, 12)); [s.play(voice, k + i, ['n0:16'], 50, .07, 'bed', .6, chord=CH[i % 8]) for i in range(11)]; s.play(braam, k, cyc(['n0:12', '.:16', '.:16', '.:16'], 11), 38, .22, 'bed', .35); s.drum(k, [{'A': '....x.......x...'}] * 11, .10); b.one('boom', k, 0, .4)
    k = s.sec('off', 1, HIT, ['o0:16']); s.play(braam, k, ['n0:12'], 38, .3, 'bed', .5); s.drum(k, [{'T': 'X...............', 'B': 'x...x...x...x...'}], .4); return s.out(dict(dl=-15.5, ll=-15, gl=-17, tl=-20, bl=-16.5, duck=.15, bass_l=-19.5, drums=dict(room=.3, tune=-2, hard=7.)))
def minutes(C):
    """FOUR MINUTE WARNING: a clock, and strings that climb while it runs. C minor, 120, felt at half of that."""
    s = Heavy('minutes', 'Four Minute Warning', 120, 36, 44, 62, C); b = s.b; s.soft = dict(riff=-4, riff2=-3); s.dyn = dict(clock=-5, first=-4, second=-3, still=-7, stop=-5)
    TK = [{'k': 'x.......x.......', 'l': '....x.......x...'}]; Q = [0, -4, 5, -5]; third = {0: 3, -4: 4, 5: 3, -5: 4}
    def run(q, up=0): a = third[q]; return ' '.join(f'n{q + up + o}' for o in (0, 7, 12, 0, 7, 12, 12 + a, 12, 0, 7, 12, 0, 7, 12 + a, 12, 7))
    def ost(k, n, up, g, to='bed'): s.sect(spic, k, [run(Q[(i // 2) % 4], up) for i in range(n)], 48, g, to, .3)
    def org(k, n, g, up=0):
        for i in range(0, n, 2): q = Q[(i // 2) % 4]; s.play(pipes, k + i, ['n0:32'], 48 + up, g, 'bed', .6, chord=(q - 12, q, q + third[q], q + 7))
    LN = ['n12:16', 'n14:8 n15:8', 'n12:16', 'n8:16', 'n17:16', 'n15:8 n14:8', 'n14:16', 'n11:16']
    k = s.sec('clock', 4, None); s.drum(k, TK * 4, .34, hall=.3); s.sect(strings, k, ['n0:32', '.:16', 'n-1:32', '.:16'], 36, .12, soft=True)
    k = s.sec('first', 8, None); s.drum(k, TK * 8, .4, hall=.3); ost(k, 8, 0, .13); s.sect(strings, k, ['n0:32', '.:16', 'n-4:32', '.:16', 'n5:32', '.:16', 'n-5:32', '.:16'], 36, .12, soft=True); s.drum(k + 4, [{'T': 'x...............'}, {}] * 2, .3, ir='nave')
    k = s.sec('second', 8, None); s.drum(k, TK * 8, .4, hall=.3); ost(k, 8, 0, .13); org(k, 8, .10); s.sing(strings, k, LN, 60, .09, soft=True); s.drum(k, [{'T': 'X.......x.......'}, {'T': 'X.......x.....xx'}] * 4, .34, ir='nave'); b.add(riser(s.S.bar * 4, 8), .16, .3, at=s.S.at(k + 4))
    k = s.sec('riff', 11, [{'K': 'X.......x.......', 'S': '........X.......'}, {'K': 'X.....x.x.......', 'S': '........X.......'}], [f'o{Q[(i // 2) % 4]}:16' if i % 2 == 0 else f'o{Q[(i // 2) % 4]}:12 m{Q[(i // 2) % 4]} m{Q[(i // 2) % 4]} m{Q[(i // 2) % 4]} m{Q[(i // 2) % 4]}' for i in range(11)], fill=F3); s.drum(k, TK * 11, .25, hall=.2); ost(k, 11, 12, .13); org(k, 11, .11); s.sing(brass, k, cyc(LN, 11), 48, .17, 'top', .4); s.drum(k, [{'T': 'X.....x.X...x...', 't': '...x......x.....'}, {'T': 'X.....x.X...x.xx', 't': '...x......x.....'}] * 5 + [{'T': 'X.X.X.X.XXXXXXXX'}], .32, ir='nave'); b.one('boom', k, 0, .4)
    k = s.sec('still', 2, [{'K': 'X...............'}, {}], ['o0:16', '.:16'], b=[]); s.drum(k, TK * 2, .5, hall=.3)
    k = s.sec('riff2', 9, [{'K': 'X.....x.x...x...', 'S': '....X.......X...', 'O': 'x...x...x...x...'}, {'K': 'X.....x.x.x.x...', 'S': '....X.......X..x', 'O': 'x...x...x...x...'}], [f'o{Q[(i // 2) % 4]}:6 o{Q[(i // 2) % 4]}:6 o{Q[(i // 2) % 4]}:4' for i in range(9)], fill=F3); ost(k, 9, 12, .14); org(k, 9, .12, 0); s.sing(strings, k, cyc(LN, 9), 72, .08, 'bed', .4, soft=True); s.sing(brass, k, cyc(LN, 9), 48, .18, 'top', .4, chord=(0, 12)); s.play(braam, k, ['n0:32', '.:16', 'n-4:32', '.:16', 'n5:32', '.:16', 'n-5:32', '.:16', 'n0:16'], 36, .2, 'bed', .4); s.drum(k, [{'T': 'X.....x.X...x...', 't': '...x......x.....'}, {'T': 'X.....x.X...x.xx', 't': '...x......x.x...'}] * 4 + [{'T': 'X.X.X.X.XXXXXXXX'}], .32, ir='nave')
    k = s.sec('stop', 2, HIT + [{}], ['o0:16', '.:16'], b=['n0:16', '.:16'], crash=False); s.play(pipes, k, ['n0:14'], 48, .14, 'bed', .8, chord=(-12, 0, 3, 7)); s.drum(k, [{'T': 'X...............'}, {'k': 'x...............', 'l': '....x...........'}], .5, ir='nave'); return s.out(dict(dl=-17, ll=-15.5, gl=-17.5, tl=-19.5, bl=-15.5, duck=.15, bass_l=-20, drums=dict(room=.4, tune=-2, hard=6.)))
def dunes(C):
    """RED DUST: a voice from behind the ridge, drums that answer it, and then what was making the ground shake. E with a flat second and a sharp third, 76."""
    s = Heavy('dunes', 'Red Dust', 76, 40, 28, 63, C); b = s.b; s.soft = dict(riff=-2, riff2=-2); s.dyn = dict(ridge=-5, drums=-4, calm=-5, dust=-2)
    G = [{'T': 'X.....x...x.....', 't': '...x....x.....x.', 'R': '......g...g..g.g'}, {'T': 'X.....x...x..x..', 't': '...x....x.......', 'R': '......g...g..ggg'}]
    s.file('sonniss-audio/The Noisery - Moaning Metal/DSGNTonl_Designed*', 0, 0, .16, pitch=-5.15, cut=1500, dur=16, hall=.6)
    k = s.sec('ridge', 4, None); s.sect(strings, k, ['n0:64'], 28, .12, soft=True, chord=(0, 7, 12)); s.wail(k, [(8, 12, .7), (20, 13, .9), (24, 16, 1.), (36, 13, .8), (40, 12, .9), (52, 10, .6), (56, 12, .7), (64, None, 0)], 52, .30)
    k = s.sec('drums', 6, None); s.drum(k, cyc(G, 6), .40, ir='nave'); s.sect(strings, k, ['n0:32', '.:16', 'n1:32', '.:16', 'n0:32', '.:16'], 40, .10, soft=True, chord=(0, 7)); s.sect(spic, k + 2, cyc(['n0 . n0 n1 n0 . n4 . n1 n0 . n0 n-2 . n-1 .', 'n0 . n0 n1 n0 . n5 . n4 n1 . n0 n-2 . n1 .'], 4), 52, .12); s.play(braam, k + 4, ['n0:14', 'n1:14'], 28, .24, 'bed', .5)
    k = s.sec('riff', 7, [{'K': 'X.....x...x.....', 'S': '........X.......', 'O': 'x...x...x...x...'}, {'K': 'X.....x...x..x..', 'S': '........X.....x.', 'O': 'x...x...x...x...'}], ['o0:6 o1:4 o0:4 m0 m0', 'o0:6 o4:4 o1:4 o-2:2', 'o0:6 o1:4 o0:4 m0 m0', 'o5:6 o4:4 o1:6'], fill=F2); s.drum(k, cyc(G, 7), .34, ir='nave'); s.sect(spic, k, cyc(['n0 n0 n0 n1 n0 n0 n4 n0 n1 n0 n0 n0 n-2 n0 n-1 n0', 'n0 n0 n0 n1 n0 n0 n5 n0 n4 n1 n0 n0 n-2 n0 n1 n0'], 7), 52, .12, 'top'); s.play(braam, k, ['n0:14', '.:16', 'n0:14', '.:16', 'n0:14', '.:16', 'n1:14'], 28, .26, 'bed', .5); s.sing(brass, k, ['.:16', '.:8 n12:4 n13:4', 'n16:12 n13:4', 'n12:16', '.:16', '.:8 n17:4 n16:4', 'n13:16'], 40, .15, 'bed', .4); b.one('boom', k, 0, .4)
    k = s.sec('calm', 3, None); s.drum(k, [{'T': 'x...............', 'R': '......g...g..g.g'}, {'T': 'x.........x.....', 'R': '......g...g..g.g'}, {'T': 'x...x...x.x.xxxx'}], .40, ir='nave'); s.sect(strings, k, ['n0:48'], 40, .10, soft=True, chord=(0, 7)); s.wail(k, [(2, 19, .8), (10, 17, .8), (14, 16, .9), (24, 13, .8), (28, 12, .9), (44, None, 0)], 52, .30)
    k = s.sec('riff2', 7, [{'K': 'X.....x...x.....', 'S': '........X.......', 'O': 'x...x...x...x...'}, {'K': 'X...x.x...x.x...', 'S': '........X.....xx', 'O': 'x...x...x...x...'}], ['o0:6 o1:4 o0:4 m0 m0', 'o0:6 o4:4 o1:4 o-2:2', 'o0:6 o1:4 o0:4 m0 m0', 'o5:6 o4:4 o1:6'], fill=F3); s.drum(k, cyc(G, 7), .34, ir='nave'); s.sect(spic, k, cyc(['n12 n0 n0 n13 n0 n0 n16 n0 n13 n0 n0 n12 n10 n0 n11 n0', 'n12 n0 n0 n13 n0 n0 n17 n0 n16 n13 n0 n12 n10 n0 n13 n0'], 7), 52, .12, 'top'); s.play(braam, k, cyc(['n0:14', '.:16'], 7), 28, .26, 'bed', .5); s.wail(k, [(16, 24, .8), (28, 25, .9), (32, 28, 1.), (48, 25, .9), (54, 24, .9), (76, 22, .7), (80, 24, .8), (100, None, 0)], 52, .26)
    k = s.sec('dust', 1, HIT, ['o0:16']); s.play(braam, k, ['n0:14'], 28, .3, 'bed', .6); s.drum(k, [{'T': 'X...............'}], .5, ir='nave'); return s.out(dict(dl=-17, ll=-14.8, gl=-17.5, tl=-20, bl=-16, duck=.12, bass_l=-19.5, drums=dict(room=.4, tune=-2, hard=6.)))
def deep(C):
    """DEEP BATTLE: engines under everything, and brass that answers itself across the valley. C sharp minor, 92."""
    s = Heavy('deep', 'Deep Battle', 92, 37, 33, 64, C); b = s.b; s.soft = dict(march=-4, riff2=-2); s.dyn = dict(engines=-5, valley=-5, off=-2)
    E = ['m0 m0 . m0 m0 . m0 m0 . m0 m0 . M3 . M1 .', 'm0 m0 . m0 m0 . m0 m0 . m0 m0 . M-2 . M-1 .']; E = [x.replace('m', 'n').replace('M', 'M') for x in E]
    D = [{'K': 'X..x..X..x..X...', 'S': '........X.......', 'O': 'x...x...x...x...'}, {'K': 'X..x..X..x..X.x.', 'S': '........X.....x.', 'O': 'x...x...x...x...'}]; T = [{'T': 'X.....X.....X...', 't': '...x.....x....x.'}, {'T': 'X.....X.....X.x.', 't': '...x.....x...x.x'}]
    R = ['m0 m0 . m0 m0 . m0 m0 . m0 m0 . o3:2 o1:2', 'm0 m0 . m0 m0 . m0 m0 . m0 m0 . o-2:2 o-1:2', 'm0 m0 . m0 m0 . m0 m0 . m0 m0 . o3:2 o6:2', 'o5:3 o3:3 o1:3 o0:3 o-2:2 o-1:2']; CALL = ['n0:10 .:6', '.:4 n3:10 .:2', 'n1:10 .:6', '.:4 n-2:6 n-1:6']
    k = s.sec('engines', 4, [{}, {}, {'K': 'X..x..X..x..X...'}, {'K': 'X..x..X..x..X...'}], fill=F1, crash=False); s.play(growl, k, cyc(E, 4), 25, .5, 'low', 0); b.one('machine', k, 0, .2, i=0, dur=9); s.file('sonniss-audio/The Noisery - Moaning Metal/DSGNTonl_Metal Scrape*', k, 8, .14, pitch=.1, cut=1800, dur=6, hall=.6)
    k = s.sec('riff', 8, D, R, b=[], fill=F2); s.play(growl, k, cyc(E, 8), 25, .5, 'low', 0); s.drum(k, cyc(T, 8), .34); s.play(braam, k, cyc(CALL, 8), 37, .30, 'bed', .4); s.drum(k, [{'A': '........x.......'}] * 8, .12); b.one('boom', k, 0, .4)
    k = s.sec('march', 8, [{'K': 'X.......X.......', 'S': '....X.......X...', 'O': 'x...x...x...x...'}, {'K': 'X.......X..x..x.', 'S': '....X.......X..x', 'O': 'x...x...x...x...'}], ['o0:16', 'o-4:16', 'o1:16', 'o-1:16', 'o0:16', 'o3:16', 'o-4:16', 'o-1:16'], b=[], fill=F1); s.play(growl, k, [mv(q, E[i % 2]) for i, q in enumerate((0, -4, 1, -1, 0, 3, -4, -1))], 25, .5, 'low', 0); s.sing(brass, k, ['n12:8 n15:4 n13:4', 'n12:12 n8:4', 'n13:8 n17:4 n15:4', 'n14:8 n11:8', 'n19:8 n15:4 n12:4', 'n15:12 n18:4', 'n20:8 n19:4 n15:4', 'n14:16'], 37, .2, 'bed', .4, chord=(0, 12)); s.sect(spic, k, [f'n{q} n{q} n{q + 12} n{q} n{q + 7} n{q} n{q + 12} n{q}' + f' n{q} n{q} n{q + 12} n{q} n{q + 8} n{q} n{q + 7} n{q}' for q in (0, -4, 1, -1, 0, 3, -4, -1)], 49, .12, 'top', .25); s.drum(k, cyc([{'T': 'X.......X.......'}, {'T': 'X.......X..x..x.'}], 8), .34)
    k = s.sec('valley', 4, [{'K': 'X...............'}], fill=F3, crash=False); s.play(braam, k, ['n0:14', '.:16', 'n-4:14'], 37, .24, 'bed', .7); s.sect(brass, k, ['.:16', 'n12:14', '.:16', 'n8:8 n11:8'], 37, .12, 'bed', .8, 'nave'); s.drum(k, [{'T': 'x.....x.........'}] * 3 + [{'T': 'x...x...x.x.xxxx'}], .36, ir='nave'); b.one('radio', k, 4, .16, i=5, cut=2600, dur=6); b.add(riser(s.S.bar * 2, 6), .2, .3, at=s.S.at(k + 2))
    k = s.sec('riff2', 8, D, R, b=[], fill=F3); s.play(growl, k, cyc(E, 8), 25, .5, 'low', 0); s.drum(k, cyc(T, 8), .34); s.play(braam, k, cyc(CALL, 8), 37, .28, 'bed', .4); s.sing(brass, k, cyc(['.:16', '.:4 n12:8 n15:4', 'n13:12 .:4', '.:4 n19:4 n18:4 n17:4'], 8), 49, .13, 'top', .4); s.drum(k, [{'A': '....x...x...x...'}] * 8, .12); b.one('boom', k, 0, .4)
    k = s.sec('off', 1, HIT, ['o0:16']); s.play(braam, k, ['n0:12'], 37, .34, 'bed', .6); s.drum(k, [{'T': 'X...............'}], .5, ir='nave'); return s.out(dict(dl=-15.5, ll=-14.5, gl=-17, tl=-20, bl=-16.5, duck=.2, drums=dict(room=.3, tune=-3, hard=8.)))
def reckon(C):
    """DEAD RECKONING: an organ that turns in circles under a clear night sky; for the time before anybody has seen the enemy. A minor, 80."""
    s = Heavy('reckon', 'Dead Reckoning', 80, 45, 28, 65, C); b = s.b; s.dyn = dict(stars=-3, course=-2, wide=-2, far=-4, home=-3); CH = [(0, 3, 7), (-4, 0, 3), (3, 7, 10), (-2, 2, 5)]
    def turn(k, n, g, oct=0, w=(0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 3, 2)):
        for i in range(n): c = CH[(i // 2) % 4]; c = (*c, c[0] + 12); s.play(pipes, k + i, [' '.join(f'n{c[j]}' for j in w)], 57 + oct, g, 'bed', .55, short=.8)
    def bass_(k, n, g=.3): s.sect(strings, k, [x for i in range(0, n, 2) for x in (f'n{CH[(i // 2) % 4][0]}:32', '.:16')], 33, .13, soft=True); s.drum(k, [{'T': 'x.......g.......'}] * n, g * .7, ir='nave')
    def tune(k, L, g=.12, inst=strings, root=69, **kw): s.sing(inst, k, L, root, g, 'bed', .6, 'nave', **kw)
    k = s.sec('stars', 4, None); turn(k, 4, .06); s.sect(strings, k, ['n0:64'], 33, .1, soft=True)
    k = s.sec('course', 8, None); turn(k, 8, .07); bass_(k, 8); tune(k, ['n0:16', 'n3:8 n2:8', 'n0:16', 'n-4:16', 'n7:16', 'n5:8 n3:8', 'n2:16', 'n-2:16'], soft=True)
    k = s.sec('wide', 8, [{'K': 'x.......x.......', 'H': '....g.......g...'}], b=[], crash=False); turn(k, 8, .07, 12); turn(k, 8, .05); bass_(k, 8, .4); tune(k, ['n7:16', 'n10:8 n12:8', 'n8:16', 'n7:8 n3:8', 'n12:16', 'n15:8 n14:8', 'n10:16', 'n9:8 n5:8'], .11, soft=True); tune(k, ['n0:32', '.:16', 'n-4:32', '.:16', 'n3:32', '.:16', 'n-2:32', '.:16'], .16, brass, 45)
    k = s.sec('far', 4, None); turn(k, 4, .06, 0, (0, 2, 1, 3) * 4); s.wail(k, [(4, 0, .6), (20, 3, .7), (28, 2, .7), (40, 0, .7), (60, None, 0)], 69, .14); s.sect(strings, k, ['n0:32', '.:16', 'n-4:32', '.:16'], 33, .12, soft=True)
    k = s.sec('home', 4, None); turn(k, 3, .06); s.play(pipes, k + 3, ['n0:14'], 57, .09, 'bed', .8, chord=(-12, 0, 3, 7)); bass_(k, 4); s.calm = True; return s.out(dict(dl=-26, ll=-19, bl=-15, duck=.1, drums=dict(room=.4, hard=2.)))
def silo(C):
    """SILO NINE: concrete, a long way down; something large turns over in its sleep. F sharp minor, 72."""
    s = Heavy('silo', 'Silo Nine', 72, 42, 26, 66, C); b = s.b; s.dyn = dict(shaft=-7, lower=-4, door=-5, up=-6); HB = [{'T': 'x..g............'}, {'T': 'x..g......g.....'}]
    s.file('sonniss-audio/The Noisery - Moaning Metal/DSGNTonl_Designed*', 0, 0, .20, pitch=-3.15, cut=1200, dur=19, hall=.7); s.file('sonniss-audio/The Noisery - Moaning Metal/DSGNTonl_Metal Scrape*', 13, 8, .16, pitch=5.1, cut=1600, dur=6, hall=.7)
    k = s.sec('shaft', 4, None); s.drum(k, cyc(HB, 4), .4, ir='nave'); s.sect(strings, k, ['n0:64'], 30, .11, soft=True, chord=(0, 12)); s.play(bell, k, ['.:16', 'n0:16', '.:16', 'n-1:16'], 66, .05, 'bed', .8)
    k = s.sec('lower', 8, None); s.drum(k, cyc(HB, 8), .4, ir='nave'); s.sect(pluck, k, cyc(['n0 . n7 . n0 . n8 . n0 . n7 . n3 . n2 .', 'n0 . n7 . n0 . n8 . n0 . n10 . n8 . n7 .'], 8), 42, .22, 'low', .3); s.sect(strings, k, ['n0:16', 'n3:8 n2:8', 'n0:16', 'n-1:16', 'n0:16', 'n8:8 n7:8', 'n3:16', 'n2:16'], 54, .10, soft=True, chord=(0, 7)); s.play(bell, k, cyc(['n0:16', '.:16', '.:16', 'n-1:16'], 8), 66, .045, 'bed', .8)
    k = s.sec('turns', 6, [{'K': 'x.........x.....'}], b=[], crash=False); s.drum(k, [{'T': 'X..x......x.....'}, {'T': 'X..x......x...xx'}] * 3, .42, ir='nave'); s.sect(pluck, k, cyc(['n0 n0 n7 n0 n0 n0 n8 n0 n0 n0 n7 n0 n3 n0 n2 n0'], 6), 42, .22, 'low', .3); s.play(braam, k, ['n0:14', '.:16', 'n-4:14', '.:16', 'n1:14', '.:16'], 30, .16, 'bed', .7); s.sect(brass, k, ['.:8 n0:8', 'n3:12 n2:4', '.:8 n-4:8', 'n0:16', '.:8 n1:8', 'n5:8 n-1:8'], 42, .14, 'bed', .6, 'nave'); s.sect(spic, k, cyc(['n12 n12 n19 n12 n12 n12 n20 n12 n12 n12 n19 n12 n15 n12 n14 n12'], 6), 54, .08, 'bed', .4)
    k = s.sec('door', 4, None); s.drum(k, cyc(HB, 4), .4, ir='nave'); s.sect(strings, k, ['n0:32', '.:16', 'n-1:32', '.:16'], 42, .11, soft=True, chord=(0, 7)); b.one('radio', k, 4, .10, i=4, cut=2200, dur=7); s.play(bell, k, ['n0:16', '.:16', 'n0:16'], 66, .05, 'bed', .8)
    k = s.sec('up', 4, None); s.drum(k, cyc(HB, 3) + [{'T': 'x...............'}], .4, ir='nave'); s.sect(pluck, k, cyc(['n0 . n7 . n0 . n8 . n0 . n7 . n3 . n2 .'], 3), 42, .2, 'low', .3); s.sect(strings, k, ['n0:16', 'n3:8 n2:8', 'n0:32'], 54, .09, soft=True, chord=(0, 7)); s.calm = True; return s.out(dict(dl=-25, ll=-17, bl=-15.5, duck=.1, drums=dict(room=.4, hard=2.)))
def moscow(C):
    """MOSCOW TIME: an empty ring road before dawn; a tower strikes, the columns start, and the strings count the hours. C sharp minor, 104."""
    s = Heavy('moscow', 'Moscow Time', 104, 37, 37, 67, C); b = s.b; s.soft = dict(ring=-4, riff2=-2); s.dyn = dict(tower=-5, ring=-2, clock=-5, twelve=-3); A = ['n0 n0 n7 n0 n3 n0 n7 n0', 'n0 n0 n8 n0 n3 n0 n8 n0']
    D = [{'K': 'X..x..X...X.....', 'S': '....X.......X...', 'O': 'x...x...x...x...'}, {'K': 'X..x..X...X..x.x', 'S': '....X.......X..x', 'O': 'x...x...x...x...'}]; R = ['o0:2 . m0 m0 . o0:2 . m0 m0 . o3:2 o2:2', 'o0:2 . m0 m0 . o0:2 . m0 m0 . o-4:2 o-1:2', 'o0:2 . m0 m0 . o0:2 . m0 m0 . o3:2 o7:2', 'o8:4 o7:4 o3:4 o2:2 o-1:2']
    def count(k, Q, up=0, g=.12, to='bed'): s.sect(spic, k, [mv(q + up, A[i % 2] + ' ' + A[i % 2]) for i, q in enumerate(Q)], 49, g, to, .3)
    k = s.sec('tower', 4, None); s.play(bell, k, ['n0:32', '.:16', 'n0:32'], 49, .20, 'bed', .8); s.sect(strings, k, ['n0:32', '.:16', 'n-1:32', '.:16'], 37, .12, soft=True, chord=(0, 7)); s.drum(k + 2, [{'T': 'x.......x.......'}, {'T': 'x...x...x.x.xxxx'}], .36, ir='nave')
    k = s.sec('riff', 8, D, R, fill=F2); s.drum(k, cyc([{'T': 'X.....X...x.....'}, {'T': 'X.....X...x..x.x'}], 8), .32); s.play(braam, k, cyc(['n0:12', '.:16', '.:16', '.:16'], 8), 37, .26, 'bed', .4); count(k + 4, (0, 0, 0, 0), 0, .11, 'top'); b.one('boom', k, 0, .4)
    k = s.sec('ring', 8, [{'K': 'X.......X.......', 'S': '....X.......X...', 'O': 'x...x...x...x...'}], ['o0:16', 'o-4:16', 'o3:16', 'o-1:16', 'o0:16', 'o5:16', 'o-4:16', 'o-1:16'], fill=F1); count(k, (0, -4, 3, -1, 0, 5, -4, -1), 0, .12, 'top'); s.sing(brass, k, ['n12:6 n14:2 n15:8', 'n15:6 n12:2 n8:8', 'n10:6 n15:2 n19:8', 'n18:8 n14:8', 'n19:6 n20:2 n24:8', 'n20:6 n19:2 n17:8', 'n15:4 n17:4 n20:4 n19:4', 'n18:16'], 49, .16, 'bed', .4, chord=(0, -12)); s.drum(k, cyc([{'T': 'X.......X.......'}, {'T': 'X.......X...x.x.'}], 8), .34)
    k = s.sec('clock', 4, None, b=['n0:4 .:12']); s.drum(k, [{'k': 'x.......x.......', 'l': '....x.......x...'}] * 3 + [{'T': 'x...x...x.x.xxxx'}], .4, hall=.4); count(k, (0, 0, -4, -1), 0, .10); s.play(bell, k, ['n0:32', '.:16', 'n0:16'], 49, .16, 'bed', .8); b.one('radio', k, 4, .14, i=5, cut=2600, dur=6); b.add(riser(s.S.bar * 2, 7), .2, .3, at=s.S.at(k + 2))
    k = s.sec('riff2', 12, D, R, fill=F3); s.drum(k, cyc([{'T': 'X.....X...x.....'}, {'T': 'X.....X...x..x.x'}], 12), .32); s.play(braam, k, cyc(['n0:12', '.:16', '.:16', '.:16'], 12), 37, .24, 'bed', .4); count(k, (0,) * 12, 12, .11, 'top'); s.sing(brass, k + 4, ['n12:12 n15:4', 'n14:8 n8:8', 'n12:12 n19:4', 'n20:4 n19:4 n15:4 n14:4', 'n24:12 n22:4', 'n20:8 n19:8', 'n15:12 n19:4', 'n20:4 n19:4 n15:4 n11:4'], 37, .17, 'bed', .4, chord=(0, 12)); b.one('boom', k, 0, .4)
    k = s.sec('twelve', 1, HIT, ['o0:16']); s.play(bell, k, ['n0:16'], 49, .3, 'bed', .8); s.play(braam, k, ['n0:12'], 37, .28, 'bed', .6); return s.out(dict(dl=-15.5, ll=-15.5, gl=-17, tl=-19.5, bl=-16.5, duck=.15, bass_l=-19.5, drums=dict(room=.3, tune=-2, hard=7.)))
ALL = dict(iron=iron, minutes=minutes, dunes=dunes, deep=deep, reckon=reckon, silo=silo, moscow=moscow)
