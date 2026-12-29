"""Three pieces that each have a band of their own: synthesizers, an organ over a breakbeat, a choir with kettledrums. The instruments are synthesized here (strings as a loop
of noise that loses its highs, bars and drums as a few ringing modes, reeds and voices as filtered pulses), and fourth.py uses some of them; drums and distorted guitar come from the bank of shorts.py.
Nothing is faster than 120 beats a minute and nothing drifts: each has a beat to march to. All melodies are original. Rendered by shorts.py: python shorts.py <track> <work dir>."""
from engine import *
from scipy.signal import lfilter
from shorts import Short, F1, F2, F3, cyc, guitar, drums, bass, level
HIT = [{'K': 'X...............', 'C': 'X...............'}]
def tau(n): return np.arange(n) / SR
def tail(x, sec=.02): f = min(len(x), int(sec * SR)); x[-f:] *= np.linspace(1, 0, f); return x
# ---------- instruments: each gives one note as a mono array; m = pitch, d = seconds held, v = force, r = random numbers ----------
def string(m, d, v, r, ring=2.5, dark=.35, pick=.18, snap=0., rel=.06):
    """A plucked string. ring: seconds to die away; dark: how fast the highs go (0 to .5); pick: where it is plucked; snap: the string hitting the frets"""
    P = SR / hz(m); n = int((d + rel) * SR); N = int(P - dark); fr = P - dark - N; g = 10 ** (-3 * P / SR / ring); x = r.uniform(-1, 1, int(P) + 1); x = lfilter([1, 1], [2], x) * (1 if v > .9 else .85)
    x = np.pad(x, (0, max(0, n - len(x))))[:n]; k = max(1, int(P * pick)); x[k:] -= .8 * x[:-k].copy(); a = np.zeros(N + 3); a[0] = 1; a[N:N + 3] -= g * np.convolve([1 - fr, fr], [1 - dark, dark]); y = lfilter([1], a, x); y /= abs(y).max() + 1e-9; y[:60] *= .5 - .5 * np.cos(np.linspace(0, np.pi, 60))      # a finger, not a switch
    if snap: q = int(.03 * SR); c = hp(r.normal(0, 1, q), 1800) * np.exp(-tau(q) / .006); y[:q] += snap * v * c[:len(y[:q])]
    e = np.ones(n); h = int(d * SR); e[h:] = np.exp(-tau(n - h) / (rel / 4)); return tail(y * e * v)
def modes(m, d, v, r, parts, hit=.0, trem=0.):
    """Bars, bells and skins: a few modes (times the pitch, loudness, seconds to die away)."""
    n = int(max(d, .1) * SR); t = tau(n); f = hz(m); y = sum(a * np.sin(2 * np.pi * f * k * t + r.random()) * np.exp(-t / q) for k, a, q in parts if f * k < 18000) * np.minimum(1, t / .0015)
    if hit: y += hit * lp(r.normal(0, 1, n), 2500) * np.exp(-t / .012)
    return tail(y * (1 - trem / 2 + trem / 2 * np.cos(2 * np.pi * 5.2 * t)) * v, .05)
def bell(m, d, v, r): return modes(m, d + 2.5, v, r, ((.5, .5, 2.6), (1, .8, 1.8), (1.19, .5, 1.3), (1.5, .3, .9), (2, .5, .8), (2.7, .25, .4), (4.1, .15, .2)), .08)
def timpani(m, d, v, r): return modes(m, 1.6, v, r, ((1, 1, .5), (1.5, .55, .38), (1.98, .35, .26), (2.44, .2, .18), (.6, .3, .1)), .5)
def additive(m, d, r, bars, att, rel, vib=0., rate=5.4):
    n = int((d + rel) * SR); t = tau(n); ph = 2 * np.pi * np.cumsum(hz(m + vib * np.sin(2 * np.pi * rate * t + r.random() * 6) * np.clip((t - .15) * 4, 0, 1))) / SR; y = sum(a * np.sin(k * ph + r.random() * 6) for k, a in bars if hz(m) * k < 16000)
    return y * np.clip(t / att, 0, 1) * np.clip((d + rel - t) / rel, 0, 1)
def organ(m, d, v, r): return additive(m, d, r, ((.5, .8), (1, 1), (1.5, .7), (2, .5), (3, .35), (4, .3), (6, .14), (8, .16)), .004, .02, .06, 6.6) * v * .3
def reeds(m, d, v, r):
    """An accordion: three rows of reeds, two of them a little out of tune with each other."""
    y = 0
    for c, a in ((-12, .5), (.0, 1), (.13, .9)): y = y + a * additive(m + c, d, r, [(k, 1 / k ** .8 * (1 if k % 2 else .7)) for k in range(1, 16)], .03, .05)
    return eq(lp(y, 5200), ('pk', 900, 4, .9), ('pk', 2600, 4, 1.1)) * v * .22
def voice(m, d, v, r, vowel=((520, 1.), (920, .5), (2500, .16)), n=6):
    """Men's voices: a handful of singers on one note, each with his own drift, through the formants of one vowel."""
    y = 0
    for _ in range(n): y = y + additive(m + r.normal(0, .07), d, r, [(k, 1 / k) for k in range(1, 30)], r.uniform(.07, .14), .25, r.uniform(.08, .2), r.uniform(4.8, 6))
    return sum(a * sosfilt(butter(2, (f * .82, f * 1.2), 'bp', fs=SR, output='sos'), y) for f, a in vowel) * v * .7
def horn(m, d, v, r): return synth(m, d, r, voices=3, det=9, cut=500, env=3600 * v, dec=.22, sus=.55, res=.08, att=.02, rel=.06, drive=1.8).mean(1) * v * .6
def low(m, d, v, r): return synth(m, d, r, voices=1, kind='sqr', cut=170, env=420, dec=.25, sus=.7, res=.1, att=.006, rel=.05, sub=.9, drive=2.2).mean(1) * v * .6
# percussion that is not in the bank
def P(kind, v, r):
    if kind in '12': n = int(.32 * SR); t = tau(n); f = {'1': 330, '2': 215}[kind]; return (np.sin(2 * np.pi * np.cumsum(f * (1 + .14 * np.exp(-t / .012))) / SR) * np.exp(-t / .085) + .35 * lp(r.normal(0, 1, n), 2600) * np.exp(-t / .007)) * v * .8      # bongos
    if kind == 's': n = int(.09 * SR); t = tau(n); return hp(r.normal(0, 1, n), 5200) * np.minimum(1, t / .016) * np.exp(-t / .024) * v * .35      # shaker
    if kind == 't': n = int(.22 * SR); t = tau(n); return (hp(r.normal(0, 1, n), 7000) * .3 + sum(np.sin(2 * np.pi * f * t) for f in (6100, 7350, 8420)) * .09) * np.exp(-t / .05) * v      # tambourine
    if kind == 'c': n = int(.26 * SR); t = tau(n); e = sum(np.where(t >= q, np.exp(-(t - q) / (.007 if q < .03 else .055)), 0) for q in (0, .011, .023, .034)); return sosfilt(butter(2, (900, 3800), 'bp', fs=SR, output='sos'), r.normal(0, 1, n)) * e * v * .7      # hands
    if kind == 'g': n = int(.34 * SR); t = tau(n); return (hp(r.normal(0, 1, n), 700) * .5 + np.sin(2 * np.pi * np.cumsum(190 + 90 * np.exp(-t / .015)) / SR) * np.exp(-t / .1)) * np.where(t < .27, .55 + .45 * np.exp(-t / .03), 0) * np.clip((.29 - t) / .02, 0, 1) * v * .8      # a snare in a big room with the door shut on it
    if kind == 'b': n = int(.2 * SR); t = tau(n); return sosfilt(butter(1, (1400, 7500), 'bp', fs=SR, output='sos'), r.normal(0, 1, n)) * np.minimum(1, t / .012) * np.exp(-t / .05) * v * .4      # brush
    if kind == 'w': n = int(.12 * SR); t = tau(n); return np.sin(2 * np.pi * 1180 * t) * np.exp(-t / .018) * v * .5      # wood
    n = int(.5 * SR); t = tau(n); return (np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t / .02)) / SR) * np.exp(-t / .16) + .3 * lp(r.normal(0, 1, n), 700) * np.exp(-t / .03)) * v * .9      # k: boots on boards
class Band(Short):
    """A Short whose bass and leading voice may be played by any of the instruments above. grid: 12 makes everything shuffle."""
    def __init__(s, *a, grid=16): super().__init__(*a); s.grid = grid; n = s.b.n; s.low, s.top = np.zeros((n, 2)), np.zeros((n, 2)); s.r = np.random.default_rng(s.S.seed + 77)
    def sec(s, name, n, d=None, g=None, b=None, fill=None, crash=True):
        if s.grid == 16: return super().sec(name, n, d, g, b, fill, crash)
        k = super().sec(name, n, d, None, None, None, crash); s.S.g += list(s.S.seq(k, cyc(g, n), s.grid)) if g else []
        if fill: s.S.d[-1] = (s.S.d[-1][0], dict(s.S.d[-1][1], **fill))
        return k
    def play(s, inst, k, bars, root, g=.1, to='bed', hall=.2, dly=0., pan=0., chord=(0,), hum=.004, short=.95, **kw):
        """One part. to: the stem it belongs to (low = with the drums, top = what comes in with the fighting, bed = always)."""
        y = np.zeros((s.b.n, 2)); a = (1 + pan) / 2; w = np.array([np.sqrt(2 * (1 - a)), np.sqrt(2 * a)])
        rest = lambda q: s.grid - sum(int(x.split(':')[1]) if ':' in x else 1 for x in q.split()); bars = [q + (f' .:{rest(q)}' if rest(q) > 0 else '') for q in bars]      # a bar may be left short
        for t, d, x, (o, _) in s.S.seq(k, bars, s.grid):
            for c in chord: z = inst(root + o + c, d * (short if x != 'm' else .5), {'M': 1.2, 'm': .8}.get(x, 1.) * s.r.uniform(.94, 1.04), s.r, **kw); put(y, max(0, t + s.r.normal(0, hum)) * SR, z[:, None] * w, 1)
        if dly: y = y + delay(y, s.S.bar * 3 / 16 if s.grid == 16 else s.S.bar / 6, .5, 7, 2600) * dly
        if to == 'bed': s.b.add(y, g, hall)
        else: (s.low if to == 'low' else s.top)[:] += (y + (rev(hp(y, 180), s.C['irs']['hall' if hall > .3 else 'plate']) * hall if hall else 0)) * g
    def beat(s, k, pats, g=.3, to='low', hall=.12, pan=0.):
        """Percussion by the letters of P; one dict a bar: letter → pattern."""
        y = np.zeros((s.b.n, 2)); L = dict(zip('12stcgbwk', (-.35, .3, .45, -.5, .1, 0, -.2, .5, 0)))
        for i, p in enumerate(pats):
            for c, q in p.items():
                a = (1 + L.get(c, 0) + pan) / 2; w = np.array([np.sqrt(2 * (1 - a)), np.sqrt(2 * a)]); q = q.replace(' ', '')
                for j, ch in enumerate(q):
                    if ch != '.': put(y, max(0, s.S.at(k + i, j, len(q)) + s.r.normal(0, .003)) * SR, P(c, {'X': 1.2, 'x': .85, 'g': .4}[ch] * s.r.uniform(.92, 1.05), s.r)[:, None] * w, 1)
        y = y + rev(hp(y, 250), s.C['irs']['plate']) * hall; (s.low if to == 'low' else s.b.dry)[:] += y * g
    def out(s, L):
        S, C = s.S, s.C; assert s.at == S.bars, (s.at, S.bars); dr, kicks = drums(S, C['d'], C['irs'], **L.get('drums', {})); n = len(dr) - SR; rh = level(dr[:n], L.get('dl', -15)) + level(s.low[:n], L.get('ll', -19)); st = {}
        if S.b: rh = rh + level(bass(S, n, kicks, **L.get('bass', {})), L.get('bass_l', -19))
        st['rhythm'] = eq(rh, ('hs', 6500, L.get('air', 0), .7)); y = np.zeros((n, 2))
        if S.g: g = guitar(S, C['g'], n); y = y + level(eq(hp(g, 85), ('pk', 300, -2, .8)) + rev(g, C['irs']['room']) * .06, L.get('gl', -18))
        if abs(s.top).max() > 0: y = y + level(hp(s.top[:n], 60), L.get('tl', -17.5))
        if abs(y).max() > 0: st['guitar'] = y
        st['bed'] = level(s.b.out(kicks, depth=L.get('duck', .25)), L.get('bl', -18.5))[:n]; return S, {k: np.where(np.isfinite(v), v, 0) for k, v in st.items()}
def phosphor(C):
    """PHOSPHOR: green letters on black glass, a drum machine in a room that is too big. F sharp minor, 112."""
    s = Band('phosphor', 'Phosphor', 112, 42, 38, 43, C); b = s.b
    D = [{'K': 'X...X...X...X...', 'H': '..x...x...x...x.'}]; G = [{'g': '....X.......X...', 't': '..x...x...x...x.'}, {'g': '....X.......X...', 't': '..x...x...x...x.', 'c': '....x.......x.xx'}]; Z = 'n0 n0 n12 n0 n0 n12 n0 n0 n12 n0 n0 n12 n0 n12 n0 n12'; mv = lambda q: ' '.join(f'n{int(x[1:]) + q}' for x in Z.split()); B = [mv(0), mv(-4), mv(3), mv(-2)]
    A = ['n12 n19 n24 n19 n15 n19 n24 n27 n24 n19 n15 n19 n12 n19 n24 n19', 'n8 n15 n20 n15 n12 n15 n20 n24 n20 n15 n12 n15 n8 n15 n20 n15', 'n15 n19 n22 n19 n15 n19 n22 n27 n22 n19 n15 n19 n15 n19 n22 n19', 'n10 n14 n17 n14 n10 n14 n17 n22 n17 n14 n10 n14 n10 n14 n17 n22']; CH = [(54, 61, 66, 69), (50, 57, 62, 66), (57, 61, 64, 69), (52, 59, 64, 68)]; T = ['n24:6 n22:2 n19:8', 'n20:6 n19:2 n15:8', 'n19:4 n22:4 n27:6 n26:2', 'n22:8 n17:4 n19:4', 'n24:6 n26:2 n27:8', 'n24:4 n20:4 n15:8', 'n22:6 n24:2 n19:8', 'n17:4 n14:4 n10:4 n11:4']; ld = dict(hall=.35, dly=.4, sus=.75, dec=.4, cut=1300, env=2200, res=.12, att=.008, rel=.12, voices=3, det=14)
    k = s.sec('boot', 4, D, crash=False); b.seq(k, cyc(B, 4), 42, .13, auto=(180, 700)); b.seq(k + 2, A[2:], 54, .05, auto=(500, 1500), hall=.3); b.pad(k, CH, .05, cut=500)
    k = s.sec('screen', 8, D, fill=F2); s.beat(k, cyc(G, 8), .5); b.seq(k, cyc(B, 8), 42, .13, auto=(700, 900)); b.seq(k, cyc(A, 8), 54, .06, auto=(1200, 2200), hall=.3); b.pad(k, cyc(CH, 8), .06, cut=900)
    k = s.sec('riff', 8, D, ['o0:16', 'o-4:16', 'o3:16', 'o-2:8 o-2:4 o-1:4'], fill=F1); s.beat(k, cyc(G, 8), .5); b.seq(k, cyc(B, 8), 42, .13, auto=(800, 1000)); b.seq(k, T, 54, .13, **ld); b.pad(k, cyc(CH, 8), .05, cut=900)
    k = s.sec('static', 4, [{'K': 'X...............'}], fill=F3, crash=False); b.pad(k, CH, .09, cut=700, env=900); b.seq(k, A, 66, .06, auto=(2600, 500), hall=.5); b.one('radio', k, 0, .2, i=4, cut=3000, dur=6); b.add(riser(s.S.bar * 2, 43), .22, .3, at=s.S.at(k + 2))
    k = s.sec('riff2', 12, D, ['o0:12 o0:4', 'o-4:12 o-4:4', 'o3:12 o3:4', 'o-2:8 o-2:4 o-1:4'], fill=F2); s.beat(k, cyc(G, 12), .5); b.seq(k, cyc(B, 12), 42, .13, auto=(900, 1300)); b.seq(k, cyc(T, 12), 54, .13, **ld); b.seq(k, cyc(A, 12), 66, .04, auto=(1500, 2600), hall=.3); b.pad(k, cyc(CH, 12), .05, cut=1000); b.stab(k + 8, cyc(['n0:2 .:14', '.:12 n0:2 n0:2'], 4), 54, g=.07)
    k = s.sec('off', 2, HIT + [{}], ['o0:16', '.:16']); b.pad(k, [CH[0]], .08, cut=900); b.seq(k, A[:1] + ['n24:16'], 54, .06, auto=(1500, 300), hall=.5); return s.out(dict(air=-3, dl=-16.5, ll=-17.5, gl=-19, bl=-15.5, duck=.45, drums=dict(room=.3, hard=5.)))
def breaking(C):
    """BREAKING POINT: a loop that has been round the block, a dirty organ and a bass you feel in the chair. G minor, 96."""
    s = Band('breaking', 'Breaking Point', 96, 43, 32, 45, C); b = s.b
    D = [{'K': 'X.x.......xx....', 'S': '....X..g.g..X..g', 'H': 'x.x.x.x.x.x.x.x.'}, {'K': 'X.x.......x..x..', 'S': '....X..g.g..X.g.', 'H': 'x.x.x.x.x...x.x.', 'O': '..........x.....'}, {'K': 'X.x.......xx....', 'S': '....X..g.g..X..g', 'H': 'x.x.x.x.x.x.x.x.'}, {'K': 'X.x..x....x.....', 'S': '....X..X.g.gX.Xx', 'H': 'x.x.x.x.x.x.x.x.'}]
    B = ['n0:3 n0:1 .:2 n3:2 .:2 n0:2 n-2:4', 'n0:3 n0:1 .:2 n5:2 .:2 n3:2 n-2:2 n-1:2', 'n0:3 n0:1 .:2 n3:2 .:2 n0:2 n-2:4', 'n-4:6 n-2:6 n-1:4']; O = ['n0:2 .:1 n0:1 .:2 n3:2 .:2 n0:2 n-2:2 .:2', 'n0:2 .:1 n0:1 .:2 n5:2 .:2 n3:2 n-2:4', 'n0:2 .:1 n0:1 .:2 n3:2 .:2 n0:2 n-2:2 .:2', 'n8:4 n7:2 n5:4 n3:2 n2:4']; sc = lambda k, st, g=.12: b.add(hp(synth(60, .16, s.r, voices=1, cut=900, env=5200, dec=.07, sus=.1, res=.75, glide=(84, .05)), 500), g, .15, at=s.S.at(k, st))
    dirty = lambda m, d, v, r: sat(hp(organ(m, d, v, r), 120) * 3, 14.) * .5
    k = s.sec('needle', 4, D, fill=F2, crash=False); b.one('radio', k, 0, .22, i=0, cut=2600, dur=9); s.play(low, k + 2, B[2:], 31, .4, 'low', 0); [sc(k + 3, q) for q in (8, 10, 11, 13)]
    k = s.sec('loop', 8, D, fill=F1); s.play(low, k, cyc(B, 8), 31, .4, 'low', 0); s.play(dirty, k, cyc(O, 8), 55, .26, 'bed', .12, chord=(0, 7)); s.beat(k, cyc([{'t': '....x.......x...', 's': 'xgxgxgxgxgxgxgxg'}], 8), .3); [sc(k + 3 + 4 * q, st) for q in (0, 1) for st in (12, 14, 15)]
    k = s.sec('riff', 7, D, ['o0:3 m0 .:2 o3:2 .:2 o0:2 o-2:4', 'o0:3 m0 .:2 o5:2 .:2 o3:2 o-2:2 o-1:2', 'o0:3 m0 .:2 o3:2 .:2 o0:2 o-2:4', 'o-4:6 o-2:6 o-1:4'], fill=F2); s.play(low, k, cyc(B, 7), 31, .4, 'low', 0); s.play(dirty, k, cyc(['n12:4 n15:4 n17:8', 'n18:2 n17:2 n15:4 n12:8', 'n12:4 n15:4 n17:4 n19:4', 'n20:6 n19:6 n18:4'], 7), 55, .11, 'top', .2); b.one('boom', k, 0, .4)
    k = s.sec('stairs', 4, [{'K': 'X.........x.....', 'S': '............g...'}], fill=F3, crash=False); s.play(bell, k, ['n12:8 n15:8', 'n18:16', 'n12:8 n10:8', 'n11:16'], 55, .07, 'bed', .5); s.play(low, k, ['n0:16', 'n-1:16', 'n-4:16', 'n-1:16'], 31, .36, 'low', 0); b.one('metal', k, 8, .2); b.one('metal', k + 2, 8, .2, i=4); s.beat(k, [{'1': '..x..x....x.x...', '2': 'x.....x..x....x.'}] * 4, .4)
    k = s.sec('riff2', 8, D, ['o0:3 m0 .:2 o3:2 .:2 o0:2 o-2:4', 'o0:3 m0 .:2 o5:2 .:2 o3:2 o-2:2 o-1:2', 'o0:3 m0 .:2 o3:2 .:2 o0:2 o-2:4', 'o-4:6 o-2:6 o-1:4'], fill=F1); s.play(low, k, cyc(B, 8), 31, .4, 'low', 0); s.play(dirty, k, cyc(['n24:4 n22:2 n19:2 n22:8', 'n18:2 n17:2 n15:4 n12:8', 'n24:4 n22:2 n19:2 n22:4 n24:4', 'n27:6 n26:6 n24:4'], 8), 55, .10, 'top', .2); s.play(dirty, k, cyc(O, 8), 55, .2, 'bed', .12, chord=(0, 7)); [sc(k + 3 + 4 * q, st) for q in (0, 1) for st in (12, 14, 15)]
    k = s.sec('off', 1, HIT, ['o0:16']); s.play(low, k, ['n0:16'], 31, .4, 'low', 0); s.play(dirty, k, ['n0:12'], 55, .1, 'bed', .3, chord=(0, 7, 12)); return s.out(dict(dl=-14.5, ll=-16.5, gl=-18.5, tl=-20, bl=-19, drums=dict(room=.16, tune=-1, hard=9.)))
def choir(C):
    """THE LAST ORDER: men's voices, kettledrums and a bell, for the moment when both sides send everything. C minor, 90."""
    s = Band('choir', 'The Last Order', 90, 36, 32, 47, C); b = s.b
    TI = ['n0:4 .:4 n0:2 n0:2 n0:4', 'n0:4 .:4 n-5:2 n-5:2 n-5:4', 'n0:4 .:4 n0:2 n0:2 n0:4', 'n-5:4 n-5:2 n-5:2 n-5 n-5 n-5 n-5 n-5:4']; CH = [(0, 7, 12, 15), (-4, 8, 12, 15), (5, 8, 12, 17), (-5, 7, 11, 14)]; V = ['n12:8 n14:4 n15:4', 'n15:6 n14:2 n12:8', 'n17:6 n15:2 n14:4 n12:4', 'n11:12 n14:4', 'n19:8 n17:4 n15:4', 'n20:6 n19:2 n15:8', 'n17:4 n15:4 n14:4 n17:4', 'n14:8 n11:8']; ST = 'n0:2 n0:1 n0:1 n0:2 n0:2 n0:2 n0:1 n0:1 n0:2 n0:2'; low_ = dict(cut=700, env=1500, dec=.1, sus=.3, res=.05, voices=3, det=10, dly=0, hall=.3)
    D = [{'K': 'X.....X...X.....', 'S': '........X.......', 'O': 'x...x...x...x...'}, {'K': 'X.....X...X..x..', 'S': '........X.....xx', 'O': 'x...x...x...x...'}]; R = ['o0:3 m0 m0:2 m0:2 o0:3 m0 m0:2 m0:2', 'o-4:3 m-4 m-4:2 m-4:2 o-4:3 m-4 m-4:2 m-4:2', 'o5:3 m5 m5:2 m5:2 o5:3 m5 m5:2 m5:2', 'o-5:3 m-5 m-5:2 m-5:2 o-5:4 o-1:4']; mv = lambda q: ' '.join(f"n{q}:{x.split(':')[1]}" for x in ST.split())
    def men(k, n, g=.13):
        for i in range(n): s.play(voice, k + i, ['n0:16'], 48, g, 'bed', .55, chord=CH[i % 4])
    strings = lambda k, n, g=.10: (b.seq(k, cyc([mv(0), mv(-4), mv(5), mv(-5)], n), 48, g, **low_), b.seq(k, cyc([mv(3), mv(0), mv(8), mv(-1)], n), 60, g * .6, **low_))
    k = s.sec('order', 4, None); s.play(timpani, k, cyc(TI, 4), 36, .4, 'low', .3); strings(k, 4); s.play(bell, k, ['n0:16', '.:16', 'n0:16'], 60, .14, 'bed', .5)
    k = s.sec('files', 8, [{'S': 'g.ggg.ggg.ggg.gg'}, {'S': 'g.ggg.ggg.ggx.xx'}], fill=F2, crash=False); s.play(timpani, k, cyc(TI, 8), 36, .4, 'low', .3); strings(k, 8); men(k, 8); s.play(voice, k + 4, V[:4], 48, .22, 'bed', .5)
    k = s.sec('riff', 8, D, R, fill=F1); strings(k, 8, .08); men(k, 8, .10); s.play(voice, k, V, 48, .27, 'bed', .5); s.play(horn, k, V, 48, .07, 'top', .4, chord=(0, 12)); s.play(timpani, k, cyc(TI, 8), 36, .3, 'low', .3); b.one('boom', k, 0, .4)
    k = s.sec('names', 3, None); s.play(voice, k, ['n12:16', 'n8:16', 'n11:16'], 48, .2, 'bed', .6, chord=(0, 3, 7)); s.play(bell, k, ['n0:16', 'n0:16', 'n0:16'], 60, .16, 'bed', .5); s.play(timpani, k + 2, ['n-5 n-5 n-5 n-5 n-5 n-5 n-5 n-5 n-5 n-5 n-5 n-5 M-5 M-5 M-5 M-5'], 36, .35, 'low', .3)
    k = s.sec('riff2', 8, D, R, fill=F3); strings(k, 8, .09); men(k, 8, .11); s.play(voice, k, V, 48, .24, 'bed', .5, chord=(0, 12)); s.play(horn, k, V, 60, .07, 'top', .4, chord=(0, -12)); s.play(timpani, k, cyc(TI, 8), 36, .3, 'low', .3); s.play(bell, k, cyc(['n0:16', '.:16'], 8), 60, .17, 'bed', .5)
    k = s.sec('amen', 1, HIT, ['o0:16']); s.play(voice, k, ['n0:14'], 48, .2, 'bed', .6, chord=(0, 7, 12, 15)); s.play(timpani, k, ['M0:8'], 36, .4, 'low', .4); return s.out(dict(dl=-17, ll=-18, gl=-18.5, tl=-20, bl=-15, duck=.15, bass_l=-21, drums=dict(room=.4, tune=-2, hard=5.)))
ALL = dict(phosphor=phosphor, breaking=breaking, choir=choir)
