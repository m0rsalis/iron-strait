"""Eight pieces that each have a band of their own: slap bass and horns, a spy's vibraphone, an accordion, an organ, a choir ... The instruments are synthesized here (strings as a loop
of noise that loses its highs, bars and drums as a few ringing modes, reeds and voices as filtered pulses); drums and distorted guitar come from the bank of shorts.py.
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
def vibes(m, d, v, r): return modes(m, d + 1.2, v, r, ((1, 1, 1.4), (4, .22, .35), (10, .05, .08)), .05, .55)
def marimba(m, d, v, r): return modes(m, .6, v, r, ((1, 1, .16), (3.9, .3, .05), (9.2, .1, .02)), .12)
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
def harp(m, d, v, r): y = additive(m, d, r, [(k, 1 / k ** .7) for k in range(1, 22)], .035, .06, .22, 5.8); return sat(eq(hp(y, 300), ('pk', 1100, 6, 1.4), ('pk', 2900, 5, 1.2)) * v * .5, 6.) * .5      # a harmonica close to a cheap microphone
def melodica(m, d, v, r): return eq(lp(additive(m, d, r, [(k, 1 / k) for k in range(1, 18)], .04, .08, .1), 3200), ('pk', 1300, 5, 1.2)) * v * .4
def voice(m, d, v, r, vowel=((520, 1.), (920, .5), (2500, .16)), n=6):
    """Men's voices: a handful of singers on one note, each with his own drift, through the formants of one vowel."""
    y = 0
    for _ in range(n): y = y + additive(m + r.normal(0, .07), d, r, [(k, 1 / k) for k in range(1, 30)], r.uniform(.07, .14), .25, r.uniform(.08, .2), r.uniform(4.8, 6))
    return sum(a * sosfilt(butter(2, (f * .82, f * 1.2), 'bp', fs=SR, output='sos'), y) for f, a in vowel) * v * .7
def shout(m, d, v, r): return voice(m, .16, v, r, ((700, 1.), (1150, .8), (2600, .3)), 8) * 1.6
def clav(m, d, v, r, wah=None): y = string(m, min(d, .16), v, r, .7, .12, .09, .5, .03); return y if wah is None else eq(y, ('pk', wah, 13, 2.2))
def twang(m, d, v, r): y = string(m, d, v, r, 3.6, .22, .12, .25, .12); y = sat(eq(y, ('pk', 180, 3, .8), ('pk', 2400, 6, .9)), 5.) * .8; return y * (1 - .42 + .42 * np.sin(2 * np.pi * 6.1 * tau(len(y)) + 1))      # a low guitar through the tremolo of an old amplifier
def balalaika(m, d, v, r):
    """Quick strokes on one note for as long as it lasts."""
    n = int((d + .1) * SR); y = np.zeros(n); q = .068; k = 0
    while k * q < max(d - .02, .01): x = string(m, .11, v * (.8 + .2 * (k % 2 == 0)), r, .8, .2, .12, .1, .03); i = int((k * q + r.normal(0, .002)) * SR); i = max(0, i); y[i:i + len(x)] += x[:n - i]; k += 1
    return tail(y, .03)
def slap(m, d, v, r):
    y = sat(string(m, d, v, r, 2.2, .3 if v < 1.1 else .1, .3 if v < 1.1 else .08, .35 if v < 1.1 else .9, .03), 7.) * .8; t = tau(len(y)); return y + .16 * np.sin(2 * np.pi * hz(m) * t) * np.exp(-t / .35) * np.minimum(1, t / .003) * np.clip((t[-1] - t) / .02, 0, 1) * v      # above 1.1: pulled instead of hit; the sine gives the weight that a small loop of noise lacks
def upright(m, d, v, r): y = string(m, d, v, r, 1.5, .5, .3, .06, .08); return tail(lp(y, 1500) + .3 * np.sin(2 * np.pi * hz(m) * tau(len(y))) * np.exp(-tau(len(y)) / .3) * v)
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
def motor(C):
    """MOTOR POOL: grease, a slapped bass and a horn section that has seen the budget. E, 102."""
    s = Band('motor', 'Motor Pool', 102, 40, 34, 41, C); b = s.b
    D = [{'K': 'X..x..X...x.....', 'S': '....X..g.g..X..g', 'H': 'x.xxx.xxx.xxx.xx'}, {'K': 'X..x..X...x..x..', 'S': '....X..g.g..X.g.', 'H': 'x.xxx.xxx.xxx...', 'O': '..............x.'}]
    B = ['n0:2 . M12 . n0 n3 M12 n0:2 . n-2 n-1:2 M10 M12', 'n0:2 . M12 . n0 n3 M12 n5:2 M15 n3 n0:2 M10 n-2', 'n0:2 . M12 . n0 n3 M12 n0:2 . n-2 n-1:2 M10 M12', 'n7:2 M19 n5:2 M17 n3:2 n3 n5 n3 n0 n-2:2 n-1:2']
    W = ['n12 . n12 n15 . n12 . n10 n12 . n12 n17 . n15 n12 .', 'n12 . n12 n15 . n12 . n10 n17 . n15 n12 . n10 n7 .']; H = ['.:16', '.:4 n0:2 .:4 n0:2 n3:4', '.:16', '.:2 n5:2 . n3:3 n0:2 .:2 n-2:2 .:2']; T = ['n12:6 n15:2 n17:4 n15:4', 'n12:4 n10:4 n12:8', 'n12:6 n15:2 n17:4 n19:4', 'n22:3 n21:3 n19:2 n17:4 n15:4']
    bon = [{'1': 'x.gx..x.x.gx..xg', '2': '....x..g..x...x.', 's': 'xgxgxgxgxgxgxgxg'}]
    def wah(k, n, g=.065):
        for i in range(n): s.play(clav, k + i, W[i % 2:i % 2 + 1], 52, g, 'bed', .08, 0, .45, wah=[900, 1500, 700, 2100][i % 4])
    k = s.sec('oil', 4, D[:1], fill=F1, crash=False); s.play(slap, k, cyc(B, 4), 28, .62, 'low', 0); s.beat(k, cyc(bon, 4), .22)
    k = s.sec('groove', 8, D, fill=F2); s.play(slap, k, cyc(B, 8), 28, .62, 'low', 0); wah(k, 8); s.play(horn, k, cyc(H, 8), 64, .09, 'top', .2, chord=(-5, 0, 3, 7)); s.beat(k, cyc(bon, 8), .14)
    k = s.sec('riff', 8, D, ['.:4 o0:2 .:4 o0:2 o3:4', '.:2 o5:2 . o3:3 o0:2 .:2 o-2:2 .:2'], fill=F1); s.play(slap, k, cyc(B, 8), 28, .62, 'low', 0); s.play(horn, k, cyc(T, 8), 52, .10, 'top', .25, chord=(0, 7, 12)); wah(k, 8, .06); b.one('metal', k, 4, .15); b.one('metal', k + 4, 4, .15, i=3)
    k = s.sec('pit', 4, [{'K': 'X.......X.......', 'H': 'x...x...x...x...'}], fill=F3, crash=False); s.beat(k, [{'1': 'x.gx..x.x.gx.xxg', '2': '..x.x..g..x.x.x.', 's': 'xgxgxgxgxgxgxgxg', 'c': '....x.......x...'}] * 4, .42); s.play(slap, k, cyc(['n0:2 . M12 .:12', '.:8 n3 n0 . M10 . M12 n-2 n-1'], 4), 28, .62, 'low', 0); b.one('machine', k, 0, .14, i=1, dur=8); s.play(organ, k, ['n0:16', 'n3:16', 'n5:16', 'n-2:8 n-1:8'], 52, .035, 'bed', .3, chord=(0, 7, 10))
    k = s.sec('riff2', 9, D, ['.:4 o0:2 .:4 o0:2 o3:4', '.:2 o5:2 . o3:3 o0:2 .:2 o-2:2 .:2'], fill=F2); s.play(slap, k, cyc(B, 9), 28, .62, 'low', 0); wah(k, 9, .06); s.play(horn, k, cyc(T, 9), 52, .10, 'top', .25, chord=(0, 7, 12, 15)); s.beat(k, cyc(bon, 9), .16)
    k = s.sec('out', 1, HIT, ['o0:8 .:8']); s.play(slap, k, ['n0:8'], 28, .62, 'low', 0); s.play(horn, k, ['n0:6'], 52, .1, 'top', .3, chord=(0, 7, 12, 15, 22)); return s.out(dict(air=-5, dl=-15.5, ll=-16.5, gl=-20, tl=-17.5, bl=-19.5, drums=dict(room=.14, tune=1, hard=4.)))
def drop(C):
    """DEAD DROP: a park bench, a folded newspaper, somebody who walks past twice. Vibraphone, plucked bass and a low guitar with a tremble. A minor, 88."""
    s = Band('drop', 'Dead Drop', 88, 45, 30, 42, C); b = s.b
    Br = [{'b': 'x..gx..gx..gx..g', 'w': '....x.......x...'}, {'b': 'x..gx..gx..gx.gg', 'w': '....x.......x..g'}]; K = [{'K': 'x.........x.....'}, {'K': 'x.....x...x.....'}]
    B = ['n0:4 n7:4 n8:4 n7:4', 'n0:4 n7:4 n6:4 n5:2 n3:2', 'n-4:4 n3:4 n5:4 n3:4', 'n-5:4 n2:4 n-1:4 n2:2 n-2:2']; V = ['.:2 n24:2 n19:2 n15:4 n14:2 n15:4', '.:2 n24:2 n19:2 n18:4 n17:2 n15:4', '.:2 n20:2 n15:2 n12:4 n11:2 n12:4', '.:2 n23:2 n19:2 n14:4 n17:2 n14:4']
    G = ['n0:3 n2:1 n3:8 n2:2 n0:2', 'n7:6 n6:2 n3:8', 'n8:4 n7:2 n5:2 n3:4 n2:4', 'n-1:12 .:4', 'n12:3 n10:1 n8:4 n7:8', 'n6:4 n7:4 n3:8', 'n5:4 n3:4 n2:4 n0:4', 'n2:4 n-1:12']; CH = [(57, 60, 64, 71), (57, 60, 63, 69), (53, 57, 60, 64), (56, 59, 62, 65)]
    k = s.sec('bench', 4, K); s.beat(k, cyc(Br, 4), .3); s.play(upright, k, cyc(B, 4), 33, .34, 'low', .05); s.play(vibes, k + 2, V[2:4], 57, .10, 'bed', .35, .15, -.2)
    k = s.sec('walk', 8, K, crash=False); s.beat(k, cyc(Br, 8), .3); s.play(upright, k, cyc(B, 8), 33, .34, 'low', .05); s.play(twang, k, G, 45, .5, 'bed', .35, .12, .15); s.play(vibes, k, cyc(V, 8), 57, .05, 'bed', .35, .15, -.3)
    k = s.sec('corner', 6, [{'K': 'x..x......x.....', 'S': '....g.......g.g.', 'H': 'x.xxx.xxx.xxx.xx'}], crash=False); s.play(upright, k, ['n5:3 n5:1 n12:4 n8:4 n5:4', 'n5:3 n5:1 n12:4 n11:4 n8:4', 'n0:3 n0:1 n7:4 n12:4 n7:4', 'n0:3 n0:1 n7:4 n10:4 n7:4', 'n-5:3 n-5:1 n2:4 n5:4 n2:4', 'n-1:4 n2:4 n5:4 n8:4'], 33, .34, 'low', .05); s.beat(k, cyc(Br, 6), .2)
    s.play(horn, k, ['n12:2 .:6 n12:2 .:6', '.:4 n11:2 .:10', 'n12:2 .:6 n12:2 .:6', '.:4 n10:2 .:10', 'n7:2 .:6 n7:2 .:6', 'n8:2 .:2 n8:2 .:2 n11:4 .:4'], 45, .13, 'bed', .35, chord=(0, 3, 7)); s.play(vibes, k, ['n17:4 n20:4 n24:8', 'n23:4 n20:4 n17:8', 'n19:4 n24:4 n27:8', 'n26:4 n22:4 n19:8', 'n14:4 n17:4 n20:4 n23:4', 'n26:4 n29:12'], 57, .10, 'bed', .35, .15, -.2)
    k = s.sec('again', 8, K); s.beat(k, cyc(Br, 8), .3); s.play(upright, k, cyc(B, 8), 33, .34, 'low', .05); s.play(twang, k, G, 45, .5, 'bed', .35, .12, .15); s.play(vibes, k, cyc(V, 8), 57, .055, 'bed', .35, .15, -.3); b.pad(k, cyc(CH, 8), .03, cut=500, env=250)
    k = s.sec('gone', 4, K[:1], crash=False); s.beat(k, cyc(Br, 3), .26); s.play(upright, k, B[:3] + ['n0:16'], 33, .34, 'low', .05); s.play(vibes, k, V[:3] + ['n24:4 n19:4 n15:4 n14:4'], 57, .09, 'bed', .4, .2, -.2); s.play(twang, k + 3, ['n0:16'], 45, .5, 'bed', .4); s.calm = True
    return s.out(dict(dl=-23, ll=-15.5, bl=-15.5, duck=.05, drums=dict(room=.3, hard=2.)))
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
def bread(C):
    """BLACK BREAD: a wedding in a village the front passed through twice. Accordion, balalaika, boots on boards, and then the tanks join in. D minor, 116."""
    s = Band('bread', 'Black Bread', 116, 38, 40, 44, C); b = s.b
    S1 = [{'k': 'X.......X.......', 'c': '....x.......x...', 't': '....x.......x...'}, {'k': 'X.......X...X...', 'c': '....x.......x...', 't': '....x.......x.x.'}]; B = ['n0:3 .:5 n-5:3 .:5', 'n0:3 .:5 n-5:3 .:5', 'n5:3 .:5 n0:3 .:5', 'n-5:3 .:5 n-3:3 .:1 n-1:3 .:1']; CH = ['.:4 n0:2 .:6 n0:2 .:2'] * 2 + ['.:4 n5:2 .:6 n5:2 .:2', '.:4 n-5:2 .:6 n-5:2 .:2']; tri = [(0, 3, 7), (0, 3, 7), (0, 3, 7), (0, 4, 7)]
    T = ['n12:3 n11:1 n12:2 n14:2 n15:4 n12:4', 'n14:3 n12:1 n11:2 n12:2 n7:8', 'n17:3 n15:1 n14:2 n15:2 n17:4 n20:4', 'n19:3 n17:1 n16:2 n17:2 n19:8', 'n24:3 n22:1 n20:2 n19:2 n20:4 n17:4', 'n19:3 n17:1 n15:2 n14:2 n15:4 n12:4', 'n17:2 n15:2 n14:2 n12:2 n11:4 n14:4', 'n12:4 n7:4 n12:8']; U = ['n19:8 n20:4 n19:4', 'n15:12 n12:4', 'n17:8 n19:4 n17:4', 'n14:12 .:4', 'n12:8 n15:4 n17:4', 'n19:12 n15:4', 'n14:8 n11:4 n14:4', 'n12:12 .:4']
    D = [{'K': 'X...X...X...X...', 'S': '....X.......X...', 'H': 'x.x.x.x.x.x.x.x.'}, {'K': 'X...X...X.x.X...', 'S': '....X.......X.xx', 'H': 'x.x.x.x.x.x.x.x.'}]; R = ['m0:2 m0:2 o0:4 m-5:2 m-5:2 o-5:4', 'm0:2 m0:2 o3:4 m0:2 m0:2 o-1:4', 'm5:2 m5:2 o5:4 m0:2 m0:2 o0:4', 'm-5:2 m-5:2 o-5:4 o-3:4 o-1:4']
    def oom(k, n, g=.10):
        for i in range(n): s.play(reeds, k + i, CH[i % 4:i % 4 + 1], 50, g, 'bed', .15, 0, -.35, chord=tri[i % 4])
    k = s.sec('table', 4, None); s.beat(k, cyc(S1, 4), .42); s.play(upright, k, cyc(B, 4), 38, .65, 'low', .05); oom(k, 4, .14)
    k = s.sec('dance', 8, None); s.beat(k, cyc(S1, 8), .42); s.play(upright, k, cyc(B, 8), 38, .65, 'low', .05); oom(k, 8); s.play(reeds, k, T, 50, .13, 'bed', .2, 0, .1)
    k = s.sec('riff', 8, D, R, fill=F1); s.play(upright, k, cyc(B, 8), 38, .62, 'low', .05); s.play(balalaika, k, U, 50, .16, 'top', .2, 0, .35); oom(k, 8, .09); s.play(shout, k, cyc(['.:16', '.:16', '.:16', '.:8 n0:4 n0:4'], 8), 50, .30, 'bed', .3)
    k = s.sec('widow', 6, None); s.play(voice, k, ['n12:8 n15:8', 'n14:12 n12:4', 'n17:8 n15:4 n14:4', 'n11:16', 'n12:8 n8:8', 'n7:16'], 38, .16, 'bed', .55); s.play(voice, k, ['n0:16', 'n-1:16', 'n5:16', 'n-5:16', 'n-4:16', 'n-5:16'], 38, .15, 'bed', .55, chord=(0, 7)); s.play(balalaika, k + 2, ['.:8 n24:4 n20:4', 'n23:8 n19:8', 'n24:8 n20:8', 'n19:8 n23:8'], 50, .18, 'bed', .4, 0, .3); s.beat(k + 4, [{'k': 'X.......X.......'}, {'k': 'X...X...X.X.X.X.', 'c': '........x.x.x.x.'}], .42)
    k = s.sec('riff2', 13, D, R, fill=F2); s.play(reeds, k, cyc(T, 13), 50, .13, 'bed', .2, 0, .1); s.play(balalaika, k, cyc(U, 13), 62, .13, 'top', .2, 0, .35); s.play(upright, k, cyc(B, 13), 38, .62, 'low', .05); s.beat(k, cyc(S1, 13), .3); s.play(shout, k, cyc(['.:16', '.:12 n0:4', '.:16', '.:8 n0:4 n0:4'], 13), 50, .30, 'bed', .3)
    k = s.sec('glass', 1, HIT, ['o0:6 .:10']); s.play(reeds, k, ['n0:6'], 50, .13, 'bed', .3, chord=(0, 3, 7, 12)); s.play(shout, k, ['n0:4'], 50, .35, 'bed', .3); return s.out(dict(air=-3, dl=-16, ll=-16, gl=-18.5, tl=-20, bl=-16.5, duck=.1, drums=dict(room=.22, hard=4.)))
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
def slick(C):
    """OIL SLICK: harbour at night, tar on the water; the bass does the talking and everything else comes back from the far quay. A minor, 84."""
    s = Band('slick', 'Oil Slick', 84, 33, 29, 46, C); b = s.b
    D = [{'K': '........X.......', 'S': '....g...x.....g.', 'H': 'x.xgx.xxx.xgx.xx'}, {'K': '........X.....x.', 'S': '....g...x..g..g.', 'H': 'x.xgx.xxx.xgx...', 'O': '..............x.'}]; B = ['n0:2 . n0 .:2 n3:2 n5:2 . n7:3 n5:2', 'n0:2 . n0 .:2 n-2:2 n-5:4 n-2:2 n-1:2', 'n5:2 . n5 .:2 n8:2 n10:2 . n12:3 n8:2', 'n-5:2 . n-5 .:2 n-1:2 n2:4 n5:2 n2:2']; tri = [(0, 3, 7), (0, 3, 7), (5, 8, 12), (-5, -1, 2)]; M = ['n12:4 n15:2 n14:2 n12:8', '.:4 n10:2 n12:2 n7:8', 'n17:4 n20:2 n19:2 n17:4 n15:4', 'n14:6 n11:2 n14:8']
    def skank(k, n, g=.09, d=.2):
        for i in range(n): s.play(organ, k + i, ['.:4 n0:1 .:7 n0:1 .:3'], 57, g, 'bed', .15, d, .3, chord=tri[i % 4], short=.8); s.play(clav, k + i, ['.:4 n0:1 .:7 n0:1 .:3'], 57, g * .8, 'bed', .1, d, -.3, chord=tri[i % 4])
    def ping(k, st=0, g=.05): b.add(delay(np.pad(modes(86, .5, 1, s.r, ((1, 1, .16),)), (0, 3 * SR))[:, None].repeat(2, 1), s.S.bar * 3 / 16, .6, 7, 2400), g, .4, at=s.S.at(k, st))
    k = s.sec('quay', 4, [{'H': 'x.xgx.xxx.xgx.xx'}], fill=F2, crash=False); s.play(low, k, cyc(B, 4), 33, .4, 'low', 0); ping(k); ping(k + 2, 8); b.one('machine', k, 0, .10, i=2, dur=9)
    k = s.sec('tar', 8, D); s.play(low, k, cyc(B, 8), 33, .4, 'low', 0); skank(k, 8); s.play(melodica, k, cyc(M, 8), 57, .10, 'bed', .25, .35, 0); s.beat(k, cyc([{'1': '..x....x..x.....', '2': '...x..x....x..x.', 's': 'xgxgxgxgxgxgxgxg'}], 8), .22)
    k = s.sec('echo', 5, [{'K': '........X.......', 'S': '........x.......'}], fill=F1, crash=False); s.play(low, k, cyc(B, 5), 33, .42, 'low', 0); skank(k, 1, .12, .7); skank(k + 2, 1, .12, .7); ping(k + 1); ping(k + 3, 8); s.play(horn, k, ['n0:2 .:14', '.:16', 'n5:2 .:6 n3:2 .:6', '.:16', '.:8 n-5:2 n-1:2 n2:4'], 57, .15, 'bed', .3, .6, chord=(0, 7)); b.one('radio', k + 3, 0, .16, i=1, cut=2400, dur=6)
    k = s.sec('tide', 11, D); s.play(low, k, cyc(B, 11), 33, .4, 'low', 0); skank(k, 11); s.play(horn, k, cyc(['n12:6 n10:2 n12:4 .:4', 'n15:4 n12:4 n10:4 .:4', 'n17:6 n15:2 n17:4 .:4', 'n14:4 n17:4 n20:4 n19:4'], 11), 45, .08, 'bed', .3, .2, chord=(0, 12)); s.play(melodica, k + 4, cyc(M, 7), 57, .07, 'bed', .25, .4, -.2); s.beat(k, cyc([{'1': '..x....x..x.....', '2': '...x..x....x..x.', 's': 'xgxgxgxgxgxgxgxg'}], 11), .22)
    k = s.sec('out', 1, HIT); s.play(low, k, ['n0:12'], 33, .4, 'low', 0); s.play(organ, k, ['n0:2'], 57, .12, 'bed', .3, .8, chord=tri[0]); s.calm = True; return s.out(dict(dl=-18.5, ll=-16.8, bl=-17, duck=.1, drums=dict(room=.3, tune=2, hard=3.)))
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
def whiskey(C):
    """WHISKEY ECHO: a shuffle for a convoy that has found the brewery. Harmonica, a low guitar and a crew that knows two chords. E, 108."""
    s = Band('whiskey', 'Whiskey Echo', 108, 40, 37, 48, C, grid=12); b = s.b
    D = [{'K': 'X..x.xX..x..', 'S': '...X.....X..', 'H': 'x.xx.xx.xx.x'}, {'K': 'X..x.xX..x.x', 'S': '...X.....X.x', 'H': 'x.xx.xx.xx.x'}]; I = 'o0:2 m0 o0:2 m0 o3:1 .:1 o0:1 m0:2 m0'; I2 = 'o0:2 m0 o0:2 m0 o3:1 .:1 o4:1 o0:2 m0'; mv = lambda q, x=I: ' '.join((c[0] + str(int(c[1:].split(':')[0]) + q) + (':' + c.split(':')[1] if ':' in c else '')) if c[0] != '.' else c for c in x.split())
    F = [I, I2, I, I2, mv(5), mv(5, I2), I, I2, mv(7), mv(5), I, 'o0:3 o-2:3 o-1:3 o-5:3']; w = lambda q: f'n{q}:2 n{q}:1 n{q + 4}:2 n{q + 4}:1 n{q + 7}:2 n{q + 7}:1 n{q + 9}:2 n{q + 7}:1'; W = [w(0)] * 4 + [w(5)] * 2 + [w(0)] * 2 + [w(7), w(5), w(0), 'n0:3 n-2:3 n-1:3 n-5:3']
    H = ['n12:5 n15:1 n12:6', '.:3 n10:2 n12:1 n15:6', 'n16:2 n15:1 n12:3 n10:6', '.:12', 'n17:5 n15:1 n12:6', '.:3 n15:2 n17:1 n20:6', 'n19:2 n17:1 n15:3 n12:6', '.:12', 'n19:5 n22:1 n19:6', 'n17:5 n20:1 n17:6', 'n16:2 n15:1 n12:3 n10:2 n12:1 n12:3', '.:12']; A = ['.:12', '.:6 n0:2 n3:1 n4:2 n7:1', '.:12', 'n10:2 n9:1 n7:2 n4:1 n3:2 n4:1 n0:3', '.:12', '.:6 n5:2 n8:1 n9:2 n12:1', '.:12', 'n10:2 n9:1 n7:2 n4:1 n3:2 n4:1 n0:3', '.:12', '.:12', '.:12', 'n12:3 n10:3 n7:3 n4:3']
    k = s.sec('tap', 4, [{'K': 'X.....X.....', 'S': '...g.....g..'}], crash=False); s.play(twang, k, cyc([w(0)], 4), 40, .2, 'low', .1); s.beat(k, [{'c': '...x.....x..', 'k': 'X.....X.....'}] * 4, .35); s.play(harp, k + 2, ['n12:9 .:3', 'n10:2 n12:1 n15:2 n12:1 n10:6'], 52, .14, 'bed', .2, .1)
    k = s.sec('riff', 12, D, F, fill={'S': 'x.xx.xX.XX.X'}); s.play(slap, k, W, 28, .56, 'low', 0); s.play(harp, k, H, 52, .15, 'bed', .2, .12); s.play(twang, k, A, 52, .24, 'top', .2, 0, .4); s.beat(k, [{'t': '...x.....x..'}] * 12, .4)
    k = s.sec('bridge', 7, [{'K': 'X.....X..x..', 'S': '...X.....X..', 'O': 'x..x..x..x..'}], ['o5:12', 'o5:12', 'o0:12', 'o0:12', 'o2:12', 'o7:6 o6:6', 'o7:12'], fill={'S': 'XXXX.XX.XXXX', '4': '......X.XXXX'}); s.play(slap, k, [w(5), w(5), w(0), w(0), w(2), 'n7:3 n7:3 n6:3 n6:3', w(7)], 28, .56, 'low', 0); s.play(organ, k, ['n5:12', 'n5:12', 'n0:12', 'n0:12', 'n2:12', 'n7:6 n6:6', 'n7:12'], 52, .06, 'bed', .2, chord=(0, 4, 7, 10)); s.play(twang, k, ['n12:3 n9:3 n5:6', 'n9:2 n12:1 n15:2 n12:1 n9:6', 'n7:3 n4:3 n0:6', 'n4:2 n7:1 n10:2 n7:1 n4:6', 'n6:3 n9:3 n12:6', 'n14:6 n13:6', 'n14:9 .:3'], 52, .3, 'top', .2, .1, .3)
    k = s.sec('riff2', 12, D, F, fill={'S': 'x.xx.xX.XX.X', '4': '......x.xx.x'}); s.play(slap, k, W, 28, .56, 'low', 0); s.play(harp, k, H[4:8] + H[:4] + H[8:], 52, .15, 'bed', .2, .12); s.play(organ, k, cyc(['.:3 n0:1 .:5 n0:1 .:2'], 12), 52, .05, 'bed', .2, chord=(0, 4, 10)); s.play(twang, k, A, 64, .2, 'top', .2, 0, .4); s.beat(k, [{'t': '...x.....x..', 'c': '...x.....x..'}] * 12, .36)
    k = s.sec('bill', 2, [{'K': 'X..X..X.....', 'S': 'X..X..X.....', 'C': '......X.....'}, {}], ['o0:3 o3:3 o4:6', '.:12'], crash=False); s.play(slap, k, ['n0:3 n3:3 n4:2 n0:4'], 28, .56, 'low', 0); s.play(harp, k, ['n12:3 n15:3 n16:2 n12:4'], 52, .15, 'bed', .3, .2); return s.out(dict(air=-5, dl=-15.5, ll=-17, gl=-17.5, tl=-19, bl=-18, duck=.1, drums=dict(room=.16, tune=1, hard=6.)))
ALL = dict(motor=motor, drop=drop, phosphor=phosphor, bread=bread, breaking=breaking, slick=slick, choir=choir, whiskey=whiskey)
