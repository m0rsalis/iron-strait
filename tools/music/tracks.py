"""The five pieces of the Iron Strait soundtrack, written as data. All riffs, themes and arrangements are original.
A shared leitmotif (1-2-b3 | 2-1-5 | b6-1-b3-2 | 5) ties the menu, the calm piece and the march together."""
import numpy as np
from engine import *
H8 = 'X.x.X.x.X.x.X.x.'; H4 = 'X...x...X...x...'; H16 = 'XgxgXgxgXgxgXgxg'; BK = '....X.......X...'; HT = '........X.......'
FILLS = [dict(S='....X.......xxXX', K='x..x..x.x.......'), dict(S='....X...xx......', **{'1': '..........xx....', '3': '............xx..', '4': '..............XX'}, K='x.x.....x.......'),
    dict(S='x.xxx.xxX.......', **{'1': '.........xx.....', '2': '...........xx...', '4': '.............XXX'}, K='x...x...x...x...'), dict(S='....X.....r.rrXX', K='x..x..x.x...x...'),
    dict(**{'1': 'xx....xx........', '2': '..xx....xx......', '3': '....xx....xx....', '4': '............XXXX'}, K='..x...x...x...x.'), dict(S='X..X..X..X..X.XX', **{'4': 'X..X..X..X..X...'}, K='x..x..x..x..x...', C='X..X..X..X..X...')]
def cyc(L, n): return [L[i % len(L)] for i in range(n)]
def follow(bar, grid=16):
    """Kick pattern that locks to the guitar attacks."""
    p = ['.'] * grid
    for i, a, o, n in parse_bar(bar, grid):
        if a == 't':
            for j in range(0, n, 2): p[i + j] = 'x'
        else: p[i] = 'X' if a in 'oM' else 'x' if a != 'x' else 'o'
    return p
class Part:
    """Arranges one section: guitar bars, bass, drums."""
    def __init__(s, song): s.s = song; s.bar = 0; s.starts = {}
    def sec(s, name, n, g=None, b='follow', d=None, lead=None, kick='follow', fill=None, crash=True, soft=False, gv=None, thin=None):
        S = s.s; a = s.bar; s.starts[name] = a; S.marks.append((name, a, n)); G = cyc(g, n) if g else None
        if G: S.g += list(S.seq(a, G))
        B = G if b == 'follow' else cyc(b, n) if b else None
        if B:
            for t, dur, art, o in S.seq(a, B):
                if art == 't': S.b += [(t + k * S.bar / 8, S.bar / 8, 'm', o) for k in range(round(dur / (S.bar / 8)))]
                else: S.b.append((t, dur, art, o))
        if lead: S.l += list(S.seq(a, cyc(lead, n)))
        if d:
            for i in range(n):
                p = dict(d[i % len(d)]); last = fill is not None and i % (fill[0]) == fill[0] - 1
                if kick == 'follow' and G and 'K' not in p:
                    k = follow(G[i]); sn = p.get('S', '.' * 16).replace(' ', '')
                    for j in range(16):
                        if sn[j] in 'Xx' and k[j] != '.': k[j] = '.'
                        if thin and j % 2 and k[j] == 'x' and (i + j) % thin == 0: k[j] = '.'
                    p['K'] = ''.join(k)
                if last: f = FILLS[fill[1 + (i // fill[0]) % (len(fill) - 1)]]; p = {**{k: v[:8] + '.' * 8 for k, v in p.items() if k in 'HhRBOXYK'}, **f} if f.get('C') is None else dict(f)
                if crash and i == 0: p['C'] = 'X' + '.' * 15; p['D' if a % 16 else 'X'] = 'x' + '.' * 15
                elif crash and i % 8 == 0 and i: p['D'] = 'X' + '.' * 15
                S.d.append((a + i, p))
        s.bar += n; assert s.bar <= S.bars, (name, s.bar); return a
def lufs(x):
    import pyloudnorm as pyln; return pyln.Meter(SR).integrated_loudness(np.asarray(x, float))
def level(x, L): v = lufs(x); return x * db(L - v) if np.isfinite(v) else x
class Bed:
    """Collects synths, choir, brass, percussion and effects into one stereo buffer with a dry and two reverb sends."""
    def __init__(s, song, C): s.S, s.C = song, C; s.n = int((song.bars * song.bar + 3) * SR); s.dry = np.zeros((s.n, 2)); s.hall = np.zeros((s.n, 2)); s.duck = np.zeros((s.n, 2)); s.r = np.random.default_rng(song.seed + 900); s.auto = None
    def add(s, x, g=1., hall=0., duck=0, at=None):
        if at is not None: y = np.zeros((s.n, 2)); put(y, at * SR, x if x.ndim == 2 else np.repeat(x[:, None], 2, 1)); x = y
        x = x[:s.n] if len(x) >= s.n else np.pad(x, ((0, s.n - len(x)), (0, 0)))
        (s.duck if duck else s.dry)[:] += x * g
        if hall: s.hall += x * g * hall
    def seq(s, bar, bars, root, g=.1, hall=.12, dly=.25, auto=None, **kw):
        """16th-note synth sequence; auto = (cut_from, cut_to) sweeps the filter over the section."""
        ev = list(s.S.seq(bar, bars)); y = np.zeros((s.n, 2)); t0, t1 = s.S.at(bar), s.S.at(bar + len(bars))
        for t, dur, a, (o, _) in ev:
            k = dict(cut=500, env=2200, dec=.12, sus=.15, res=.45, voices=2, det=9, drive=2.); k.update(kw)
            if auto: k['cut'] = auto[0] * (auto[1] / auto[0]) ** ((t - t0) / (t1 - t0))
            if a == 'M': k['env'] = k['env'] * 1.7
            put(y, t * SR, synth(root + o, dur * .85, s.r, **k), 1.2 if a == 'M' else .85)
        y = hp(y, 90); s.add(y, g, hall, duck=1)
        if dly: s.add(delay(y, s.S.bar * 3 / 16, .45), g * dly)
    def pad(s, bar, chords, g=.06, bars=1, hall=.5, cut=700, env=500, kind='saw', **kw):
        y = np.zeros((s.n, 2)); L = bars * s.S.bar
        for i, ch in enumerate(chords):
            for m in ch: put(y, s.S.at(bar + i * bars) * SR, synth(m, L * .97, s.r, voices=4, det=14, kind=kind, cut=cut, env=env, dec=L * .5, sus=.6, res=.12, att=.25, rel=.35, drive=1., **kw), .5)
        s.add(hp(y, 120), g, hall, duck=1)
    def stab(s, bar, bars, root, chord=(0, 7, 12, 15), g=.12, hall=.3, **kw):
        y = np.zeros((s.n, 2))
        for t, dur, a, (o, _) in s.S.seq(bar, bars):
            for c in chord: put(y, t * SR, synth(root + o + c, dur * .8, s.r, **{**dict(voices=4, det=18, cut=900, env=4200, dec=.16, sus=.25, res=.2, drive=1.6, rel=.12), **kw}), .5)
        s.add(hp(y, 160), g, hall)
    def smp(s, k, bar, bars, root, g=.3, hall=.35, vel=.8, **kw):
        """Sampled orchestra line; bars in pattern language, offsets above root. Several notes via simultaneous calls."""
        ev = [(t, dur * .97, root + o, vel * (1.2 if a == 'M' else 1)) for t, dur, a, (o, _) in s.S.seq(bar, bars)]; s.add(sampler(s.S, s.C['o'][k], ev, s.n, **{**dict(atk=.11 if k in ('men', 'women', 'vc', 'cb') else .04 if k in ('tbn', 'hn', 'tuba') else .012), **kw}), g, hall)
    def chords(s, k, bar, chords, g=.3, hall=.5, bars=1, **kw):
        ev = [(s.S.at(bar + i * bars), bars * s.S.bar * .98, m, .8) for i, ch in enumerate(chords) for m in ch]; s.add(sampler(s.S, s.C['o'][k], ev, s.n, **{**dict(atk=.11, rel=.3, seed=len(ev)), **kw}), g, hall)
    def perc(s, k, bar, pats, g=.4, hall=.2, src='o', pitch=0, idx=None):
        ev = []
        for i, p in enumerate(pats):
            p = p.replace(' ', ''); G = len(p)
            for j, ch in enumerate(p):
                if ch != '.':
                    for q in range(2 if ch == 'r' else 1): ev.append((s.S.at(bar + i, j, G) + q * s.S.bar / G / 2, VEL[ch] * (1 if ch != 'r' or q == 0 else .8)) + ((idx,) if idx is not None else ()))
        B = s.C[src][k]
        if k in ('march', 'march3'):                                                               # velocity-mapped
            B = sorted(B, key=lambda b: b['id']); ev = [(t, v, min(len(B) - 1, int(v * (len(B) - 1) + s.r.random()))) for t, v in ev]
        s.add(hits(s.S, B, ev, s.n, pitch=pitch), g, hall)
    def one(s, k, bar, step=0, g=.5, hall=.2, src='fx', i=0, pitch=0, cut=None, dur=None):
        B = s.C[src].get(k)
        if not B: return
        x = B[i % len(B)]['x']; x = shift(x, pitch) if pitch else x
        if cut: x = lp(hp(x, 90), cut)
        if dur: x = x[:int(dur * SR)].copy(); f = min(len(x), int(.3 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]
        s.add(x, g, hall, at=s.S.at(bar, step))
    def gang(s, bar, pats, word='v_hey', g=.35, voices=7, pitch=1.):
        """Shouted crew: many detuned, time-scattered takes, band-limited and overdriven."""
        y = np.zeros((s.n, 2)); B = s.C['o'][word]
        for i, p in enumerate(pats):
            for j, ch in enumerate(p.replace(' ', '')):
                if ch == '.': continue
                for v in range(voices): x = shift(B[v % len(B)]['x'], pitch + s.r.normal(0, 1.3))[:int(.6 * SR)]; x = x if x.shape[1] == 2 else np.repeat(x, 2, 1); pn = s.r.uniform(.1, .9); put(y, (s.S.at(bar + i, j, len(p.replace(' ', ''))) + abs(s.r.normal(0, .012))) * SR, x * [np.sqrt(1 - pn), np.sqrt(pn)], VEL[ch])
        y = sat(eq(hp(y, 200), ('pk', 1300, 5, .8)) * 1.5, 4); s.add(y, g, .35)
    def out(s, kicks=(), hall=1., depth=.35):
        d = np.zeros(s.n)
        for t, v in kicks: i = int(t * SR); m = int(.22 * SR); e = np.exp(-np.arange(m) / (.07 * SR)) * v; d[i:i + m] = np.maximum(d[i:i + m], e[:max(0, s.n - i)])
        if s.auto:                                                                                  # section dynamics: (bar, dB) points
            g = db(np.interp(np.arange(s.n) / SR / s.S.bar, *zip(*s.auto)))[:, None]; s.dry *= g; s.duck *= g; s.hall *= g
        return hp(s.dry, 44, 3) + s.duck * (1 - depth * d)[:, None] + eq(hp(rev(s.hall, s.C['irs']['hall']), 180), ('pk', 350, -3, .8)) * hall
def stems_std(S, C, bed, amps, room=1., gl=-16.0, bl=-19.0, bass=-18.5, dl=-14.5, ll=-17.2, quad=True, tight=1., lead_amp='jcm', grit=1., layer=None, drive=0):
    dr, kicks = mix_drums(S, C['d'], C['irs'], room, layer=layer); n = len(dr) - SR; ba = perform_bass(S, C['b'], C['rig'], grit); bs = np.zeros(n)
    for t, v in kicks: i = int(t * SR); m = int(.1 * SR); bs[i:i + m] = np.maximum(bs[i:i + m], np.exp(-np.arange(m) / (.035 * SR))[:max(0, n - i)])
    ba = ba[:n] * (1 - .35 * bs[:len(ba[:n])]); rh = level(dr[:n], dl); rh[:len(ba)] += level(np.repeat(ba[:, None], 2, 1), bass); out = {'rhythm': rh}
    if S.g:
        g = level(rhythm_guitars(S, C['g'], C['rig'], amps, quad, drive, tight), gl)[:n]; g = g + rev(g, C['irs']['room'])[:len(g)] * .07
        if S.l: l = level(lead_guitar(S, S.l, C['g'], C['rig'], lead_amp), ll)[:len(g)]; l = l + delay(l, S.bar * 3 / 16, .4, 4) * .22 + rev(l, C['irs']['plate']) * .16; g = g + l
        out['guitar'] = np.pad(g, ((0, n - len(g)), (0, 0)))
    b = level(bed.out(kicks), bl)[:n]; out['bed'] = np.pad(b, ((0, n - len(b)), (0, 0))); return {k: np.where(np.isfinite(v), v, 0) for k, v in out.items()}
# =====================================================================================================================
def fulda(C):
    """FULDA GAP — NATO thrash. 148 BPM, E minor with flat second and flat fifth."""
    S = Song('fulda', 148, 40, 104, 11, 'Fulda Gap', 'E minor'); P = Part(S)
    A = ['m0 . m0 m0 o3:2 m0 m0 . m0 o5:2 m0 m0 o6:2', 'm0 . m0 m0 o3:2 m0 m0 o1:4 o3:2 o1:2', 'm0 . m0 m0 o3:2 m0 m0 . m0 o5:2 m0 m0 o8:2', 'm0 m0 . m0 m0 . m0 m0 o7:2 o6:2 o5:2 o3:2']
    A2 = [A[0], A[1], 'm0 m0 m0 m0 o3:2 m0 m0 . m0 o6:2 o5:2 o3:2', 'm0 m0 . m0 m0 . m0 m0 o1:3 o3:3 o1:2']
    B = ['o0:3 m0 . m0 o1:3 m0 . m0 m0 x0 . .', 'o0:3 m0 . m0 o3:2 o1:2 m0 m0 . m0 m0 .', 'o0:3 m0 . m0 o1:3 m0 . m0 o5:2 o3:2', 'm0 m0 m0 m0 o8:2 o7:2 m0 m0 o3:2 o1:2 x0 .']
    Bv = ['o0:3 m0 . m0 o1:3 m0 m0 . m0 m0 m0 .', B[1], B[0], 'm0 m0 m0 m0 o6:2 o5:2 o3:2 o1:2 o0:2 x0 .']
    Ch = ['o0:8 o0:4 m0 m0 o-2:2', 'o-4:8 o-4:4 m-4 m-4 o-2:2', 'o3:8 o3:4 m3 m3 o2:2', 'o-2:6 m-2 m-2 o-2:4 o1:4']; Ch2 = Ch[:3] + ['o-2:4 o-2:2 m-2 m-2 o1:4 o3:2 o1:2']
    Hk = ['n31:6 n32:2 n31:4 n27:4', 'n29:4 n31:4 n27:8', 'n34:6 n32:2 n31:4 n29:4', 'n26:6 n29:2 n34>36:8', 'n31:6 n32:2 n31:4 n27:4', 'n29:4 n31:2 n32:2 n36:8', 'n38:4 n36:4 n34:4 n31:4', 'n26:6 n27:2 n24:8']
    Hf = ['o0:6 m0 . m0 . . m0 m0 . x0 .', 'm0 . . m0 . m0 o1:6 x0 . . .', 'o0:6 m0 . m0 . . m0 m0 . o6:2', 'm0 . m0 . o5:4 o3:4 o1:4']
    So = ['n36:3 n34 n31:4 n34:2 n31:2 n29:2 n27:2', 'n29:2 n31:2 n29:2 n27:2 n24:8', 'n24 n27 n29 n31 n27 n29 n31 n34 n29 n31 n34 n36 n39:4', 'n41:2 n39:2 n36:2 n34:2 n36:6 . .', 'k39:6 n36:2 n34:4 n31:4', 'n32:2 n31:2 n29:2 n31:2 n27:4 n26:4', 'n24 n26 n27 n31 n26 n27 n31 n32 n27 n31 n32 n34 n31 n32 n34 n36', 'n36>43:12 . . . .']
    rock = dict(S=BK, H=H8); ride = dict(S=BK, R=H8, B='X.......X.......'); skank = dict(K='x...x...x...x...', S='..X...X...X...X.', H=H8); hv = dict(S=HT, X=H4); hv2 = dict(S='........X.....g.', X=H4, O='..............x.')
    P.sec('intro', 4, ['t0:16', 't0:8 t1:8', 't0:16', 't3:8 t1:8'], b=None, d=None)
    P.sec('intro2', 4, ['o0:2 . . . . o1:2 . . . . o0:2 . .', 'o0:2 . . . . o1:2 . . . . o3:2 o1:2', 'o0:2 . . . . o1:2 . . . . o0:2 . .', 'o6:2 . . o5:2 . . o3:2 . . o1:2 x0 .'], d=[dict(C='X.....x.........', S='................')], fill=(4, 3), crash=False)
    P.sec('riffA', 16, A + A2, d=[rock, rock, rock, rock, rock, rock, dict(S=BK, H=H8, O='..............x.'), rock], fill=(8, 0, 1))
    P.sec('verse', 16, B + Bv, d=[dict(S=BK, h=H4), dict(S='....X..g....X..g', h=H4)], fill=(8, 3, 2))
    P.sec('chorus', 16, Ch + Ch2, d=[dict(S=BK, R=H8, K='x.x...x.x.x...xx'), dict(S=BK, R=H8, K='x.x...xxx.x.....')], lead=Hk, fill=(8, 0, 4), kick=None)
    P.sec('blast', 8, A + A2, d=[skank], fill=(8, 5))
    P.sec('half', 12, Hf + Hf[:2] + ['o0:6 m0 . m0 . . m0 m0 . o8:2', 'm0 . m0 . o6:4 o5:4 o3:4'], d=[hv, hv2], fill=(12, 2))
    P.sec('build', 4, ['t0:16', 't1:16', 't3:16', 't5:8 t6:8'], d=[dict(K='x...x...x...x...', S='x...x...x...x...'), dict(K='x...x...x...x...', S='x.x.x.x.x.x.x.x.'), dict(K='x.x.x.x.x.x.x.x.', S='xxxxxxxxxxxxxxxx'), dict(K='x.x.x.x.x.x.x.x.', S='rrrrrrrrrrrrX...')], crash=False)
    P.sec('solo', 8, A + A2, d=[ride], lead=So, fill=(8, 2))
    P.sec('reprise', 12, A + Bv + A2, d=[rock, dict(S=BK, H=H16)], fill=(12, 5))
    P.sec('outro', 4, ['o0:2 . . . . o1:2 . . . . o0:2 . .', 'o0:2 . . . . o1:2 . . . . o3:2 o1:2', 'o6:2 . . o5:2 . . o3:2 . . o1:2 . .', 'o0:16'], d=[dict(C='X.....x......x..', K='X.....X......X..', S='X.....X.........'), dict(C='X.....x......x.x', K='X.....X......X.X', S='X.....X.........'), dict(C='x..x..x..x..X...', K='x..x..x..x..X...', S='x..x..x..x......'), dict(C='X...............', X='X...............', K='X...............', S='X...............')], crash=False)
    b = Bed(S, C); st = P.starts; q = ['M0 m0 m12 m0 m3 m0 m12 m0 M0 m0 m12 m1 m0 m13 m12 m3', 'M0 m0 m12 m0 m3 m0 m12 m0 M1 m1 m13 m1 m3 m15 m13 m1']; bs = 40
    b.add(radio_bed(S.bar * 4.5, 2), .5, .1, at=0); b.add(np.repeat(morse('REFORGER 85', .055, 880)[:, None], 2, 1), .035, .25, at=S.at(0, 8)); b.one('radio', 1, 0, .22, .2, i=1, cut=2600, dur=3)
    b.seq(0, cyc(q, 8), bs, .10, auto=(180, 900)); b.add(riser(S.bar * 4, 3), .22, .2, at=S.at(4)); b.one('boom', 4, 0, .6, .3, i=1); b.one('big', 8, 0, .5, .3, i=0)
    b.seq(8, cyc(q, 16), bs, .10, cut=600); b.stab(8, cyc(['. . . . n0:2 . . . . n5:2 . . n6:2', '................'.replace('.', '. ').strip()], 16), 52, g=.06); b.perc('anvil', 8, cyc(['....x.......x...', '....x.......x..o'], 16), .10)
    b.seq(24, cyc(['M0 . m0 . M12 . m0 . M1 . m1 . M13 . m0 .'], 16), bs, .13, cut=420, res=.6); b.perc('metal', 24, cyc(['..............x.', '......x.........'], 16), .12, src='fx'); b.pad(32, [[52, 59, 64], [53, 60, 65]] * 4, .05)
    c = st['chorus']; ch = [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 66]]; b.pad(c, cyc(ch, 16), .085, cut=1400, env=900); b.chords('men', c, cyc([[52, 59], [48, 55], [55, 62], [50, 57]], 16), .30); b.seq(c, cyc(['M24 m19 m24 m31 m24 m19 m24 m27 M24 m19 m24 m31 m24 m19 m27 m31', 'M20 m15 m20 m27 m20 m15 m20 m24 M20 m15 m20 m27 m20 m15 m24 m27', 'M19 m15 m22 m27 m19 m15 m22 m27 M19 m15 m22 m27 m31 m27 m22 m19', 'M22 m17 m22 m26 m22 m17 m22 m29 M22 m17 m22 m26 m29 m26 m25 m22'], 16), 40, .06, cut=1200, env=3000); b.smp('hn', c + 8, ['n24:6 n27:2 n31:8', 'n32:4 n31:4 n27:8', 'n34:6 n32:2 n31:8', 'n30:8 n34:8'] * 2, 40, .26)
    k = st['blast']; b.seq(k, cyc(q, 8), bs, .12, cut=900); b.stab(k, cyc(['n0:2 . . . . . . n1:2 . . . . . .'], 8), 52, g=.10); b.add(air_siren(S.bar * 8, 330, 660, 4.8), .20, .4, at=S.at(k))
    k = st['half']; b.one('big', k, 0, .6, .4, i=1); b.perc('gran', k, cyc(['X.....x.........', '......x.x.......'], 12), .45); b.perc('brake', k, cyc(['........X.......', '........X...x...'], 12), .20); b.pad(k, cyc([[40, 47, 52], [41, 48, 53]], 12), .07, cut=350, env=300); b.seq(k + 4, cyc(['n12:3 n12:3 n13:2 n12:3 n12:3 n18:2'], 8), bs, .12, cut=700, res=.6, auto=(300, 2500)); b.gang(k + 4, cyc(['........X.......', '........X.....x.'], 8), 'v_oh', .16); b.add(subdrop(), .5, at=S.at(k))
    k = st['build']; b.add(riser(S.bar * 4, 7), .36, .3, at=S.at(k)); b.seq(k, cyc(q, 4), bs, .12, auto=(400, 4000)); b.add(revcym(C['d'], S.bar * 1.5), .25, at=S.at(k + 2.5)); b.stab(k, ['n0:4 n0:4 n0:4 n0:4', 'n1:4 n1:4 n1:4 n1:4', 'n3:2 n3:2 n3:2 n3:2 n3:2 n3:2 n3:2 n3:2', 'n5:2 n5:2 n5:2 n5:2 n6 n6 n6 n6 n6:2 . .'], 52, g=.07)
    k = st['solo']; b.one('big', k, 0, .5, .3, i=2); b.pad(k, cyc([[52, 59, 64], [52, 59, 65], [52, 59, 64], [55, 58, 62]], 8), .07, cut=1100); b.seq(k, cyc(q, 8), bs, .09, cut=800)
    k = st['reprise']; b.one('boom', k, 0, .5, .3, i=2); b.seq(k, cyc(q, 12), bs, .12, cut=800); b.stab(k, cyc(['. . . . n0:2 . . . . n5:2 . . n6:2', '. . . . n0:2 . . n1:4 . . . .'], 12), 52, g=.08); b.perc('anvil', k, cyc(['....X.......X...'], 12), .11)
    k = st['outro']; b.stab(k, ['n0:2 . . . . n1:2 . . . . n0:2 . .', 'n0:2 . . . . n1:2 . . . . n3:2 n1:2', 'n6:2 . . n5:2 . . n3:2 . . n1:2 . .', 'n0:12 . . . .'], 40, g=.12); b.one('boom', k + 3, 0, .7, .4, i=3); b.add(radio_bed(S.bar * 2.6, 5), .35, .2, at=S.at(k + 2.6))
    return S, stems_std(S, C, b, ('evh', 'drift'), room=.8, tight=.8, bl=-19.6)
def third_shock(C):
    """THIRD SHOCK ARMY — Soviet-flavoured march. 112 BPM, D minor / D harmonic minor. Choir, low brass, marching snares, then the whole band."""
    S = Song('shock', 112, 38, 84, 23, 'Third Shock Army', 'D minor'); P = Part(S)
    # chord roots under the theme: Dm Dm Gm A | Bb F Gm A | Dm Dm Gm A | Bb Gm A Dm
    T1 = ['m0 . m0 m0 o0:4 m0 . m0 m0 o0:4', 'm0 . m0 m0 o0:4 m0 m0 o3:2 o1:2 m0 m0', 'm5 . m5 m5 o5:4 m5 . m5 m5 o5:4', 'm7 . m7 m7 o7:4 o6:4 o7:4', 'm8 . m8 m8 o8:4 m8 . m8 m8 o8:4', 'm3 . m3 m3 o3:4 m3 . m3 m3 o3:4', 'm5 . m5 m5 o5:4 m5 m5 o5:2 o8:2 o5:2', 'o7:8 m7 m7 o7:2 m7 m7 o7:2']
    T2 = T1[:4] + ['m8 . m8 m8 o8:4 m8 . m8 m8 o8:4', 'm5 . m5 m5 o5:4 m5 . m5 m5 o5:4', 'o7:4 o7:4 o6:4 o7:4', 'm0 . m0 m0 o0:4 m0 m0 . m0 o0:2 x0 .']
    A = ['m0 . m0 . m0 m0 o3:4 m0 . o1:4', 'm0 . m0 . m0 m0 o6:2 o5:2 m0 m0 o3:2 o1:2', 'm0 . m0 . m0 m0 o3:4 m0 . o1:4', 'o-2:4 m-2 m-2 o-2:2 o1:4 o3:2 o1:2']
    B = ['o0:6 m0 m0 o-4:6 m-4 m-4', 'o-2:6 m-2 m-2 o1:4 m1 m1 o1:2', 'o0:6 m0 m0 o3:6 m3 m3', 'o5:4 o3:4 o1:4 m1 m1 x1 .']
    Br = ['o0:4 . . . . m0 . m0 . x0 . . .', 'o0:4 . . . . m0 m0 . m0 o1:4', 'o0:4 . . . . m0 . m0 . x0 . . .', 'o6:4 o5:4 o3:4 o1:2 x1 .']
    M1 = ['n24:6 n27:2 n26:4 n23:4', 'n24:4 n19:12', 'n29:6 n32:2 n31:4 n27:4', 'n26:16', 'n27:6 n31:2 n29:4 n26:4', 'n27:4 n22:12', 'n24:4 n26:4 n27:4 n29:4', 'n31:8 n35:8']
    M2 = M1[:4] + ['n32:6 n31:2 n29:4 n27:4', 'n29:6 n27:2 n26:4 n24:4', 'n26:8 n23:8', 'n24:14 . .']
    sn = ['x..gx.xgx..gxrxg', 'x..gx.xgx.rgx.rr', 'x..gx.xgx..gxrxg', 'xgxgx.xgrgrgX.x.']; low = [[38, 45, 50], [38, 45, 53], [43, 50, 55], [45, 49, 52], [46, 50, 53], [41, 48, 53], [43, 50, 55], [45, 49, 52]]; low2 = low[:4] + [[46, 50, 53], [43, 50, 58], [45, 49, 55], [38, 45, 50]]
    mr = dict(S='....X.......X..g', H=H8); mr2 = dict(S='....X..g....X.gg', H=H8, O='..............x.'); th = dict(S='....X.......X...', R=H8, B='X...X...X...X...', K='x..xx.x.x..xx.x.'); hv = dict(S=HT, X=H4)
    P.sec('intro', 8, None, b=None, d=None)
    P.sec('theme1', 16, T1 + T2, d=None, b=['m0:2 . . m0:2 . . m7:2 . . m0:2 . .', 'm0:2 . . m0:2 . . m7:2 . . m0:2 . .', 'm5:2 . . m5:2 . . m0:2 . . m5:2 . .', 'm7:2 . . m7:2 . . m2:2 . . m7:2 . .', 'm8:2 . . m8:2 . . m3:2 . . m8:2 . .', 'm3:2 . . m3:2 . . m10:2 . . m3:2 . .', 'm5:2 . . m5:2 . . m0:2 . . m5:2 . .', 'm7:2 . . m7:2 . . m7:2 . . m6 m7 . .'])
    S.g = [e for e in S.g if e[0] >= S.at(16) - .01]                                               # guitars join in the second half of the theme
    for i in range(8, 24): S.d.append((i, {**dict(K='X.......X.......'), **(dict(S=BK, K='X.....x.X.....x.') if i >= 16 else {}), **({'C': 'X...............'} if i in (8, 16) else {}), **(FILLS[4] if i == 15 else FILLS[1] if i == 23 else {})}))
    P.sec('riffA', 8, A + A[:3] + ['o-2:4 m-2 m-2 o1:2 o3:3 o5:3 o6:2'], d=[mr, mr2], fill=(8, 0))
    P.sec('riffB', 8, B, d=[dict(S=BK, R=H8), dict(S='....X..g....X...', R=H8)], fill=(8, 2))
    P.sec('theme2', 16, T1 + T2, d=[th], kick=None, lead=M1 + M2, fill=(8, 1, 3))
    P.sec('break', 10, Br + Br[:3] + ['o6:4 o5:4 o3:4 o1:4', 't0:16', 't1:8 t3:8'], d=[hv] * 8 + [dict(S='x...x...x.x.x.x.', K='x...x...x...x...'), dict(S='xxxxxxxxrrrrrrrr', K='x.x.x.x.x.x.x.x.')], fill=None)
    P.sec('riffA2', 4, A, d=[mr2], fill=(4, 0))
    P.sec('finale', 12, T1 + ['m8 . m8 m8 o8:4 m8 . m8 m8 o8:4', 'm5 . m5 m5 o5:4 m5 . m5 m5 o5:4', 'o7:4 o7:4 o6:4 o7:4', 'o0:8 m0 m0 . m0 m0 . m0 .'], d=[{**th, 'K': 'xxxxx.xxxxxxx.xx'}], kick=None, lead=M1 + M2[4:], fill=(12, 5))
    P.sec('outro', 2, ['o0:4 . . m0 m0 o1:4 o0:4', 'o0:16'], d=[dict(C='X.......X...X...', K='X.....xxX...X...', S='X.......X...X...'), dict(C='X...............', D='X...............', K='X...............', S='X...............')], crash=False)
    b = Bed(S, C); st = P.starts
    b.perc('march', 0, cyc(['x..gx.xgx..gx.xg'.replace('x', 'o'), 'o..gx.xgo..gxrxg', 'x..gx.xgx..gx.xg', 'xgxgx.xgrgrgx.x.'], 8), .20, .3); b.perc('gran', 0, cyc(['X.......x.......'], 8), .42, .5); b.chords('men', 0, [[38, 45], [38, 45], [43, 50], [45, 49], [38, 45], [46, 50], [45, 52], [45, 49]], .36, .8); b.pad(0, [[26, 38], [26, 38], [31, 43], [33, 45], [26, 38], [34, 46], [33, 45], [33, 45]], .05, cut=260, env=200); b.add(radio_bed(S.bar * 3, 9), .22, .2, at=0); b.smp('timp', 4, ['n0:4 . . . . n7:4 . . . .', 'n0:4 . . . . n7:4 . . . .', 'n7:4 . . . . n2:4 . . . .', 'n7:2 n7:2 n7:2 n7:2 n7 n7 n7 n7 n7 n7 n7 n7'], 36 + 2, .45); b.one('croll', 7, 0, .3, .3, src='o', i=1)
    def theme(k, full, tune, lows):
        b.chords('men', k, lows, .30 if full else .40, .55); b.smp('men', k, tune, 38 + (0 if not full else 0), .40 if full else .55, .5, seed=1); b.smp('women', k + (0 if full else 8), tune[:len(lows) - (0 if full else 8)] if full else tune[8:], 50, .26, .6, seed=2)
        b.smp('tbn', k, [' '.join(w for w in t.split()) for t in tune], 26 + (12 if full else 0), .30, .3, seed=3); b.smp('tubas', k, cyc(['M0:2 . . m0:2 . . M7:2 . . m0:2 . .', 'M0:2 . . m0:2 . . M7:2 . . m0:2 . .', 'M5:2 . . m5:2 . . M0:2 . . m5:2 . .', 'M7:2 . . m7:2 . . M2:2 . . m7:2 . .', 'M8:2 . . m8:2 . . M3:2 . . m8:2 . .', 'M3:2 . . m3:2 . . M10:2 . . m3:2 . .', 'M5:2 . . m5:2 . . M0:2 . . m5:2 . .', 'M7:2 . . m7:2 . . M7:2 . . m7:2 . .'], len(lows)), 38, .26, .25, seed=4)
        b.perc('march', k, cyc(sn, len(lows)), .20 if full else .24, .25); b.perc('gran', k, cyc(['X.......x.......'], len(lows)), .34, .3); b.one('piatti', k, 0, .35, .3, src='o'); b.one('piatti', k + 8, 0, .35, .3, src='o') if len(lows) > 8 else None
    theme(8, 0, M1 + M2, low + low2); theme(st['theme2'], 1, M1 + M2, low + low2); theme(st['finale'], 1, M1 + M2[4:], low + low2[4:])
    b.smp('hns', st['theme2'], cyc(['. . . . n12 . n12 n12 . . . . n12 . n12 .', '. . . . n12 . n12 n12 . . . . n15 . n13 .', '. . . . n17 . n17 n17 . . . . n17 . n17 .', '. . . . n19 . n19 n19 . . . . n18 . n19 .', '. . . . n20 . n20 n20 . . . . n20 . n20 .', '. . . . n15 . n15 n15 . . . . n15 . n15 .', '. . . . n17 . n17 n17 . . . . n17 . n20 .', '. . . . n19 . n19 n19 n19 . n19 n19 n19 . n19 .'], 16), 38, .26, .3)
    k = st['riffA']; q = ['M0 m0 m12 m0 m0 m12 M15 m0 m0 m12 m0 m0 M13 m0 m12 m0']; b.one('big', k, 0, .5, .3, i=3); b.seq(k, cyc(q, 8), 38, .21, auto=(400, 1500)); b.smp('tbs', k, cyc(['. . . . . . M15:4 . . M13:4', '. . . . . . M18:2 M17:2 . . M15:2 M13:2', '. . . . . . M15:4 . . M13:4', 'M10:4 . . M10:2 M13:4 M15:2 M13:2'], 8), 38, .58, .3); b.perc('march', k, cyc(sn, 8), .15, .2)
    k = st['riffB']; b.pad(k, cyc([[50, 57, 62, 65], [48, 55, 60, 63], [50, 57, 62, 65], [55, 58, 62, 65]], 8), .16, cut=1100, env=800); b.seq(k, cyc(q, 8), 38, .19, cut=700); b.smp('hn', k, ['n12:6 n15:2 n20:8', 'n22:6 n20:2 n13:8', 'n24:6 n22:2 n20:8', 'n17:8 n15:4 n13:4'] * 2, 38, .50, .4); b.perc('anvil', k, cyc(['....x.......x...'], 8), .10)
    k = st['break']; b.one('boom', k, 0, .7, .4, i=0); b.add(subdrop(), .5, at=S.at(k)); b.perc('gran', k, cyc(['X.........x.x...', 'X.........x.x.x.'], 8), .5, .3); b.gang(k, cyc(['....X...........', '....X.......x...'], 8), 'v_hey', .30, 9); b.perc('brake', k, cyc(['........X.......'], 8), .2); b.add(air_siren(S.bar * 6, 280, 560, 5.4), .22, .4, at=S.at(k + 2)); b.chords('men', k + 4, [[38, 45], [39, 46], [38, 45], [44, 51]], .4, .7); b.add(riser(S.bar * 3, 21), .32, .3, at=S.at(k + 7)); b.smp('troll', k + 8, ['n7:16', 'n7:16'], 38, .5); b.seq(k + 4, cyc(q, 6), 38, .11, auto=(250, 3500)); b.perc('march', k + 8, ['xxxxxxxxxxxxxxxx', 'xxxxxxxxrrrrrrrr'], .2)
    k = st['riffA2']; b.one('big', k, 0, .5, .3, i=4); b.seq(k, cyc(q, 4), 38, .20, cut=1300); b.smp('tbs', k, ['. . . . . . M15:4 . . M13:4', '. . . . . . M18:2 M17:2 . . M15:2 M13:2', '. . . . . . M15:4 . . M13:4', 'M10:4 . . M10:2 M13:4 M15:2 M13:2'], 38, .34, .3)
    k = st['outro']; b.smp('tbs', k, ['M12:4 . . . . M13:4 M12:4', 'M12:8 . . . . . . . .'], 26, .4, .5); b.chords('men', k + 1, [[38, 45, 50, 53]], .5, .8); b.one('piatti', k + 1, 0, .4, .4, src='o'); b.one('boom', k + 1, 0, .6, .5, i=4)
    b.dry = eq(b.dry, ('pk', 620, -2.5, .7)); return S, stems_std(S, C, b, ('pv', 'drift'), room=1.1, bl=-16.6, gl=-16.2, ll=-18.4)
def diesel(C):
    """DIESEL AND MUD — industrial stomp. 106 BPM, C sharp minor with flat second; synth sequence, shouted crew, siren, half-time breakdown."""
    S = Song('diesel', 106, 37, 76, 37, 'Diesel and Mud', 'C sharp minor'); P = Part(S)
    R = ['m0 . . m0 . . m0 . o3:2 m0 . o1:2 m0 .', 'm0 . . m0 . . m0 . o6:2 o5:2 o3:2 o1:2', 'm0 . . m0 . . m0 . o3:2 m0 . o1:2 m0 .', 'm0 . . m0 . . o8:3 o7:3 m0 m0 . .']
    Rv = [R[0], 'm0 . . m0 . m0 m0 . o6:2 o5:2 o3:2 o1:2', 'm0 . m0 m0 . . m0 . o3:2 m0 m0 o1:2 m0 .', 'o-2:3 o-2:3 o1:4 o3:3 o1:3']
    G = ['m0 m0 . m0 . m0 m0 . m0 m0 . m0 o3 . o1 .', 'm0 m0 . m0 . m0 m0 . o5:2 o6:2 o5 . o3 .', 'm0 m0 . m0 . m0 m0 . m0 m0 . m0 o3 . o1 .', 'm0 m0 . m0 o8:2 o7:2 m0 m0 o3:2 o1:2 x0 .']
    Ch = ['o0:10 m0 . m0 . o0:2', 'o-4:10 m-4 . m-4 . o-4:2', 'o5:10 m5 . m5 . o5:2', 'o1:8 o3:4 o1:4']; Hk = ['n24:4 n27:2 n26:2 n24:4 n31:4', 'n32:6 n31:2 n29:4 n27:4', 'n29:4 n32:2 n31:2 n29:4 n34:4', 'n32:4 n29:4 n25:8']; Hk2 = Hk[:3] + ['n37:6 n36:2 n34:4 n31:4']
    Bd = ['o0:4 . . m0 . . . m0 m0 o1:2 x0 .', 'm0 . . . . . m0 m0 o3:3 o1:3 x0 .', 'o0:4 . . m0 . . . m0 m0 o1:2 x0 .', 'o6:3 o5:3 o3:2 o1:6 x0 .']
    st4 = dict(K='X...x...X...x...', S='....X.......X...', H='..x...x...x...x.'); stomp = dict(S='....X.......X...', H=H8); stomp2 = dict(S='....X..g.g..X...', H=H8, O='......x.......x.'); hv = dict(S=HT, X=H4); 
    P.sec('intro', 8, ['. ' * 16] * 4 + ['m0 . . m0 . . m0 . . . . . . . . .'] * 3 + ['m0 . . m0 . . o3:3 o1:3 x0 . . .'], b=['. ' * 16] * 4 + ['m0 . . m0 . . m0 . . . m0 . m1 . m0 .'] * 4, d=[dict(), dict()] + [dict(K='X.......X.......')] * 2 + [dict(K='X...x...X...x...', H='..o...o...o...o.')] * 3 + [FILLS[0]], crash=False, kick=None)
    P.sec('riff1', 16, R + Rv, d=[stomp, stomp2], fill=(8, 0, 1))
    P.sec('drive', 8, G, d=[dict(S=BK, h=H4), dict(S='....X..g....X.g.', h=H4)], fill=(8, 3))
    P.sec('chorus', 8, Ch, d=[dict(S=BK, R=H8, K='X..x..x.X.x...x.'), dict(S='....X.......X..g', R=H8, K='X..x..x.X.x.x...')], lead=Hk + Hk2, kick=None, fill=(8, 2))
    P.sec('riff2', 8, Rv + R, d=[stomp2], fill=(8, 4))
    P.sec('break', 12, ['. ' * 16] * 2 + Bd + Bd + ['t0:16', 't0:8 t1:8'], b=['n0:16', 'n1:16'] + Bd + Bd + ['t0:16', 't0:8 t1:8'], d=[dict(), dict()] + [hv, dict(S='........X..x..g.', X=H4)] * 4 + [dict(K='x...x...x...x...', S='x...x...x.x.x.x.'), dict(K='x.x.x.x.x.x.x.x.', S='xxxxxxxxrrrrX...')], crash=False)
    P.sec('chorus2', 8, Ch, d=[dict(S=BK, C='X.......x.......', R='..x...x...x...x.', K='X..x..x.X.x...x.'), dict(S='....X.......X..g', D='X.......x.......', R='..x...x...x...x.', K='X..x..xxX.x.x...')], lead=Hk2 + Hk, kick=None, fill=(8, 2))
    P.sec('last', 6, R[:2] + Rv, d=[stomp, stomp2], fill=(6, 5))
    P.sec('outro', 2, ['o0:3 . o0:3 . o1:4 o0:4', 'o0:16'], d=[dict(K='X...X...X...X...', S='X...X...X...X...', C='X...X...X...X...'), dict(C='X...............', X='X...............', K='X...............', S='X...............')], crash=False)
    b = Bed(S, C); s = P.starts; q1 = ['M0 m0 . m0 M12 . m0 m0 . M0 m3 . M13 m0 m12 .', 'M0 m0 . m0 M12 . m0 m0 . M0 m6 . M15 m13 m12 .']; q2 = ['M12 m12 m24 m12 m15 m12 m24 m12 M13 m13 m25 m13 m12 m24 m19 m15']
    b.one('machine', 0, 0, .40, .2, i=0, dur=S.bar * 8, cut=5000); b.perc('metal', 0, ['X.......x.......'] * 4 + ['X...x...X...x.x.'] * 4, .24, .35, src='fx'); b.perc('brake', 2, cyc(['....x.......x...', '....x.......x.oo'], 6), .20, .3); b.seq(0, cyc(q1, 8), 37, .15, auto=(130, 1100), res=.55); b.add(np.repeat(morse('SPLIT 1985', .07, 620)[:, None], 2, 1), .03, .3, at=S.at(1)); b.one('steam', 3, 8, .3, .3); b.add(riser(S.bar * 2, 31), .3, .2, at=S.at(6)); b.gang(4, ['X...............', '................', 'X...............', '........x...X...'], 'v_ugh', .2)
    k = s['riff1']; b.one('big', k, 0, .55, .3, i=5); b.seq(k, cyc(q1, 16), 37, .15, cut=800, res=.5); b.perc('metal', k, cyc(['....x.......x...', '....x.......x..x'], 16), .15, .2, src='fx'); b.stab(k + 8, cyc(['. . . . . . . . n3:2 . . n1:2 . .', '. . . . . . . . n6:2 n5:2 n3:2 n1:2'], 8), 49, g=.09); b.gang(k + 8, cyc(['................', '................', '................', '......X..X......'], 8), 'v_hey', .22)
    k = s['drive']; b.seq(k, cyc(q2, 8), 37, .10, cut=700, auto=(500, 2400)); b.pad(k, cyc([[49, 56, 61], [50, 57, 62]], 8), .07, cut=900); b.perc('anvil', k, cyc(['x.....x...x.....'], 8), .10); b.smp('tbs', k, cyc(['. . . . . . . . . . . . M15 . M13 .', '. . . . . . . . M17:2 M18:2 M17 . M15 .'], 8), 37, .3, .3)
    ch = [[49, 56, 61, 64], [45, 52, 57, 61], [42, 54, 57, 61], [50, 54, 57, 62]]
    for k in (s['chorus'], s['chorus2']):
        b.one('big', k, 0, .5, .3, i=6); b.pad(k, cyc(ch, 8), .11, cut=1600, env=1200); b.chords('men', k, cyc([[49, 56], [45, 52], [54, 57], [50, 57]], 8), .36); b.chords('women', k, cyc([[73, 76], [73, 76], [69, 73], [69, 74]], 8), .16); b.seq(k, cyc(['M24 m19 m27 m24 m31 m27 m24 m19 M24 m19 m27 m24 m31 m27 m24 m19', 'M20 m15 m24 m20 m27 m24 m20 m15 M20 m15 m24 m20 m27 m24 m20 m15', 'M17 m12 m20 m17 m24 m20 m17 m12 M17 m12 m20 m17 m24 m20 m17 m12', 'M13 m8 m17 m13 m20 m17 m13 m8 M13 m17 m20 m25 m20 m17 m13 m8'], 8), 37, .07, cut=1100, env=3200); b.smp('hn', k, (Hk + Hk2)[:8], 25, .26, .4)
    k = s['riff2']; b.seq(k, cyc(q1, 8), 37, .15, cut=1100, res=.5); b.add(air_siren(S.bar * 8, 290, 610, 4.53), .22, .4, at=S.at(k)); b.perc('brake', k, cyc(['....X.......X...'], 8), .16); b.stab(k, cyc(['. . . . . . . . n3:2 . . n1:2 . .', '. . . . . . . . n6:2 n5:2 n3:2 n1:2'], 8), 49, g=.10)
    k = s['break']; b.one('boom', k, 0, .8, .4, i=5); b.add(subdrop(2.2), .6, at=S.at(k)); b.add(radio_bed(S.bar * 2.3, 41), .5, .2, at=S.at(k)); b.one('radio', k, 4, .3, .25, i=2, cut=2600, dur=3.5); b.one('machine', k, 0, .3, .2, i=1, dur=S.bar * 10, cut=3000); b.one('big', k + 2, 0, .6, .4, i=7); b.perc('gran', k + 2, cyc(['X.....x.........', 'X.....xx........'], 8), .5, .3); b.perc('metal', k + 2, cyc(['........X.......', '........X..x....'], 8), .22, .35, src='fx'); b.gang(k + 2, cyc(['........X.......', '............x...'], 8), 'v_oh', .24, 9, -1); b.seq(k + 4, cyc(q2, 8), 25, .13, auto=(180, 2600), res=.6); b.chords('men', k + 6, [[37, 44], [38, 45], [37, 44], [43, 50], [37, 44], [38, 45]], .42, .7); b.add(riser(S.bar * 3, 43), .36, .3, at=S.at(k + 9)); b.add(revcym(C['d'], S.bar), .25, at=S.at(k + 11))
    k = s['last']; b.seq(k, cyc(q1, 6), 37, .16, cut=1200, res=.5); b.perc('metal', k, cyc(['....X.......X...'], 6), .18, .2, src='fx'); b.gang(k, cyc(['................', '......X..X......'], 6), 'v_hey', .24); b.stab(k, cyc(['. . . . . . . . n3:2 . . n1:2 . .', '. . . . . . . . n6:2 n5:2 n3:2 n1:2'], 6), 49, g=.10)
    k = s['outro']; b.stab(k, ['n0:3 . n0:3 . n1:4 n0:4', 'n0:12 . . . .'], 37, g=.14); b.one('boom', k + 1, 0, .8, .5, i=6); b.one('machine', k + 1, 0, .3, .3, i=0, dur=S.bar * 1.5)
    lay = C['fx']['metal'][0]['x'].mean(1)[:int(.25 * SR)] * np.exp(-np.arange(int(.25 * SR)) / (.06 * SR)) if C['fx'].get('metal') else None
    return S, stems_std(S, C, b, ('pv', 'evh'), room=1.2, bl=-17.6, layer=hp(lay, 500) * .5 if lay is not None else None, drive=1)
def supply(C):
    """SUPPLY LINES — low-tension piece for building. 96 BPM, A minor. Pulse bass, clean guitar with the leitmotif, dry kit, cold pads. Two stems."""
    S = Song('supply', 96, 45, 68, 53, 'Supply Lines', 'A minor'); P = Part(S); r = '. ' * 16
    ba = ['m0:2 . m0 . m0 m0:2 . m0 . m0 m7 . m10 .', 'm0:2 . m0 . m0 m0:2 . m0 . m0 m12 . m10 .', 'm-4:2 . m-4 . m-4 m-4:2 . m-4 . m-4 m3 . m-2 .', 'm-2:2 . m-2 . m-2 m-2:2 . m-2 . m-2 m5 . m7 .']; bb = ['n5:6 m5 . n5:4 m5 m5 m3 .', 'n0:6 m0 . n0:4 m0 m0 m-2 .', 'n-4:6 m-4 . n-4:4 m-4 m-4 m-2 .', 'n-5:6 m-5 . n-5:4 m-5 m-5 m-1 .']
    Ap = ['p12 p19 p24 p27 p19 p24 p27 p31 p12 p19 p24 p26 p19 p24 p26 p31', 'p12 p19 p24 p27 p19 p24 p27 p31 p12 p19 p24 p22 p19 p24 p22 p19', 'p8 p15 p20 p24 p15 p20 p24 p27 p8 p15 p20 p22 p15 p20 p24 p27', 'p10 p17 p22 p26 p17 p22 p26 p29 p10 p17 p22 p26 p29 p26 p22 p17']
    Th = ['n24:6 n26:2 n27:8', 'n26:6 n24:2 n19:8', 'n20:6 n24:2 n27:4 n26:4', 'n22:12 . . . .', 'n24:6 n26:2 n27:8', 'n29:6 n27:2 n26:8', 'n27:4 n26:4 n24:4 n20:4', 'n22:8 n19:8']; ThB = ['n29:8 n27:4 n24:4', 'n24:12 . . . .', 'n27:6 n26:2 n24:4 n20:4', 'n23:16']
    g1 = dict(K='x.....x...x.....', I='....x.......x...', H='o.xgo.xgo.xgo.xg'); g2 = dict(K='x.....x.x.x.....', I='....x.......x..g', H='x.ogx.ogx.ogx.og'); g3 = dict(K='x..x..x...x.....', S='....o.......o..g', R='x.o.x.o.x.o.x.o.')
    for nm, n, bs, dr, fi in (('intro', 8, [r] * 4 + ba, [dict(H='....o.......o...')] * 4 + [dict(K='x.........x.....', H='o.o.o.o.o.o.o.o.')] * 4, None), ('A', 16, ba, [g1, g2], None), ('B', 8, bb, [g3], None), ('A2', 16, ba, [g2, g3], None), ('C', 12, [r] * 4 + bb + bb, [dict(H='....o.......o...')] * 4 + [g3] * 8, None), ('out', 8, ba[:4] + [r] * 4, [g1] * 4 + [dict(H='....o.......o...')] * 4, None)): P.sec(nm, n, None, b=bs, d=dr, crash=nm in ('B',), kick=None)
    for bar, p in S.d:
        if bar in (23, 31, 47): p.update({'3': '..........o.....', '4': '............o.oo'})
    s = P.starts; clean = [];
    arp = list(S.seq(s['A'], cyc(Ap, 16))) + list(S.seq(s['A2'], cyc(Ap, 16))) + list(S.seq(s['out'], Ap)); mel = list(S.seq(s['A'] + 8, Th)) + list(S.seq(s['B'], ThB * 2)) + list(S.seq(s['A2'], Th * 2)) + list(S.seq(s['C'] + 4, ThB * 2))
    def cl(ev, take, pan, g, dl): 
        di, gate = perform_guitar(S, ev, C['g'], take, transpose=0); y = comp(hp(di, 90), -26, 4, .004, .12, make=8); y = eq(C['rig'].cab(y, {'V30-P1-opus87': 1}), ('pk', 320, -5, .8), ('pk', 600, -2, 1.), ('hs', 2800, 8)); t = np.arange(len(y)) / SR; ch = np.interp(np.arange(len(y)) - (.009 + .002 * np.sin(2 * np.pi * .7 * t)) * SR, np.arange(len(y)), y); st = np.stack([y * (1 - pan) + .4 * ch, y * (1 + pan) - .4 * ch], 1) * .5; st = norm(st, .06); return (st + delay(st, S.bar * 3 / 16, .5, 6) * dl + rev(st, C['irs']['hall']) * .28) * g
    cg = cl(arp, 0, -.35, .8, .3); mg = cl(mel, 1, .2, 1.1, .4)
    b = Bed(S, C); ch = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; cb = [[50, 57, 62, 65], [57, 60, 64], [53, 57, 60], [52, 56, 59]]; q = ['M0 . m0 m12 . m0 . m0 M0 . m0 m15 . m12 m10 .', 'M0 . m0 m12 . m0 . m0 M0 . m0 m10 . m7 m3 .', 'M-4 . m-4 m8 . m-4 . m-4 M-4 . m-4 m12 . m8 m7 .', 'M-2 . m-2 m10 . m-2 . m-2 M-2 . m-2 m14 . m10 m7 .']
    b.add(radio_bed(S.bar * 5, 61), .35, .2, at=0); b.add(np.repeat(morse('DEPOT 7 READY', .075, 700)[:, None], 2, 1), .03, .4, at=S.at(1)); b.one('machine', 0, 0, .22, .2, i=2, dur=S.bar * 8, cut=2500); b.perc('gran', 0, ['X...............', '................'] * 4, .4, .5)
    b.seq(0, cyc(q, 8), 45, .13, auto=(150, 700), res=.5); b.seq(8, cyc(q, 16), 45, .13, cut=650, res=.45); b.seq(32, cyc(q, 16), 45, .13, auto=(600, 1500), res=.45); b.seq(60, cyc(q, 8), 45, .12, auto=(900, 160))
    b.pad(4, cyc(ch, 20), .085, cut=800, env=400); b.pad(24, cyc(cb, 8), .11, cut=1200, env=700); b.pad(32, cyc(ch, 16), .095, cut=1000); b.pad(48, cyc(cb, 12), .11, cut=1100, env=700); b.pad(60, cyc(ch, 8), .08, cut=600)
    b.chords('men', 24, cyc([[50, 57], [45, 52], [53, 57], [52, 56]], 8), .40, .7); b.chords('men', 48, cyc([[50, 57], [45, 52], [53, 57], [52, 56]], 12), .46, .8); b.smp('vc', 40, Th, 45 - 12, .34, .5); b.smp('hn', 48, ThB + ThB, 45 - 12, .30, .6); b.chords('vc', 24, cyc([[50, 57], [45, 52], [41, 48], [40, 47]], 8), .22, .5)
    b.perc('brake', 16, cyc(['............o...', '......o.........'], 8), .10, .5); b.perc('march', 32, cyc(['..g.o..g..g.o.gg'], 16), .10, .4); b.smp('timp', 48, ['n5:8 n5:8', 'n0:8 n0:8', 'n8:8 n8:8', 'n7:4 n7:4 n7:2 n7:2 n7 n7 n7 n7'], 36, .4, .5); b.add(riser(S.bar * 2, 63), .10, .3, at=S.at(46))
    b.auto = [(0, 4), (8, 5.5), (23.5, 5.5), (24, -1), (31.5, -1), (32, 4), (47, 4), (48, -2), (59.5, -2), (60, 4), (68, 4)]; b.dry = eq(b.dry, ('pk', 520, -3, .7)); st = stems_std(S, C, b, None, room=.7, bl=-18.5, dl=-20.5, bass=-19.5, grit=.35)
    n = len(st['rhythm']); g = np.zeros((n, 2)); m = min(n, len(cg)); g[:m] = cg[:m] + mg[:m]; st['rhythm'] = st['rhythm'] + level(g, -20.5); st['bed'][:] = st['bed']; return S, st
def menu(C):
    """COLD FRONT — menu theme. 84 BPM, B minor. Drone, radio, distant drums, the leitmotif in horns and choir, then a slow heavy riff."""
    S = Song('menu', 84, 35, 58, 71, 'Cold Front', 'B minor'); P = Part(S); r = '. ' * 16
    R = ['o0:6 m0 m0 o3:4 o1:4', 'o0:6 m0 m0 . m0 m0 . o-2:2 o1:2', 'o0:6 m0 m0 o3:4 o6:4', 'o5:4 o3:4 o1:4 m1 m1 x1 .']; R2 = ['o0:6 m0 m0 o3:4 o1:4', 'm0 . m0 m0 . m0 m0 . o6:2 o5:2 o3:2 o1:2', 'o0:6 m0 m0 o8:4 o7:4', 'o-4:6 o-2:6 o1:4']
    Hc = ['o0:12 m0 m0 o2:2', 'o-5:12 m-5 m-5 o-5:2', 'o-4:12 m-4 m-4 o-4:2', 'o-5:8 o-1:4 o-1:4', 'o0:12 m0 m0 o2:2', 'o5:12 m5 m5 o5:2', 'o-4:8 o-2:8', 'o-5:8 o-5:4 o-1:4']
    Th = ['n24:6 n26:2 n27:8', 'n26:6 n24:2 n19:8', 'n20:6 n24:2 n27:4 n26:4', 'n19:12 n18:4', 'n24:6 n26:2 n27:8', 'n29:6 n27:2 n26:8', 'n27:4 n26:4 n24:4 n22:4', 'n19:8 n23:8']
    hv = dict(S=HT, O='x...x...x...x...', K='X.....xx..x.....'); hv2 = dict(S='........X.....g.', O='x...x...x...x...', K='X..x..xx..x...x.'); hc = dict(S=HT, C='X...............', R='....x...x...x...', K='X.....x...xx..x.')
    P.sec('intro', 8, None, b=None, d=None); P.sec('A', 8, None, b=['n0:16', 'n-5:16', 'n-4:16', 'n-5:16'], d=None)
    P.sec('build', 8, ['o0:16', r, 'o-4:16', r, 'o0:16', 'o3:8 o1:8', 't0:16', 't0:8 t1:8'], b=['m0:2 . . m0:2 . m0:2 . . m0:2 . . .'] * 6 + ['t0:16', 't0:8 t1:8'], d=[{'K': 'X.........x.....', '4': '......o.....o...'}] * 4 + [{'K': 'X.....x...x.....', '4': '......x.....x...', '3': '..............oo'}] * 2 + [dict(K='x...x...x...x...', S='o...o...x...x.x.'), dict(K='x.x.x.x.x.x.x.x.', S='x.x.x.x.xxxxrrrr')], crash=False, kick=None)
    P.sec('riff', 16, R + R2, d=[hv, hv2], kick=None, fill=(8, 4, 1)); P.sec('hook', 8, Hc, d=[hc], lead=Th, kick=None, fill=(8, 2)); P.sec('riff2', 6, R2 + R[:2], d=[hv2], kick=None, fill=(6, 5)); P.sec('out', 4, ['o0:16', r, r, r], b=['n0:16', r, r, r], d=[dict(C='X...............', X='X...............', K='X...............', S='X...............'), {}, {}, {}], crash=False, kick=None)
    b = Bed(S, C); q = ['m0 m0 m12 m0 m0 m12 m0 m0 M15 m0 m12 m0 m14 m0 m12 m0', 'm0 m0 m12 m0 m0 m12 m0 m0 M15 m0 m12 m0 m10 m0 m7 m0']
    b.pad(0, [[23, 35], [23, 35, 42]] * 4, .10, cut=220, env=160, hall=.6); b.add(radio_bed(S.bar * 9, 71), .5, .25, at=0); b.add(np.repeat(morse('IRON STRAIT 1985', .085, 660)[:, None], 2, 1), .045, .5, at=S.at(1)); b.one('radio', 4, 0, .16, .4, i=0, cut=2400, dur=4); b.one('machine', 0, 0, .28, .3, i=1, dur=S.bar * 10, cut=1800); b.perc('gran', 0, ['X...............', '..........o.o...'] * 8, .55, .7); b.one('boom', 0, 0, .5, .6, i=3); b.one('boom', 4, 0, .4, .6, i=4)
    b.seq(2, cyc(q, 14), 35, .13, auto=(110, 700), res=.5); b.seq(16, cyc(q, 8), 35, .13, auto=(600, 2400), res=.45); ch = [[35, 42, 50, 54], [42, 49, 54, 58], [43, 47, 50, 55], [42, 46, 54, 58]]; b.chords('men', 4, [[35, 42], [35, 42], [43, 50], [42, 49]], .34, .9); b.chords('men', 8, cyc([[35, 42, 50], [42, 49], [43, 47], [42, 46]], 8), .48, .8); b.smp('hn', 8, Th, 35, .46, .6); b.smp('tbn', 12, Th[4:], 23, .3, .5); b.pad(8, cyc(ch, 8), .06, cut=600)
    b.perc('march', 12, ['g.gog.gog.gogrgo', 'g.gog.gog.gogrgr', 'g.ogo.ogo.ogorox', 'o.oxo.oxorororrr'], .16, .5); b.smp('timp', 12, ['n12:4 . . . . . . . . n12:2 n12:2', 'n7:4 . . . . . . . . n7:2 n7:2', 'n8:4 . . . . . . . . n8:2 n8:2', 'n7:4 . . . . n7:2 n7:2 n7 n7 n7 n7'], 35, .5, .5)
    b.perc('gran', 16, cyc(['X.....x...x.....'], 8), .5, .5); b.perc('metal', 16, cyc(['........X.......', '........X.....x.'], 8), .20, .5, src='fx'); b.chords('men', 16, [[35, 42], [35, 42], [43, 47], [43, 47], [35, 42], [38, 45], [35, 42], [36, 43]], .42, .8); b.chords('women', 20, [[66, 71], [69, 74], [66, 71], [67, 72]], .22, .8); b.add(riser(S.bar * 4, 73), .34, .4, at=S.at(20)); b.add(revcym(C['d'], S.bar), .3, at=S.at(23)); b.smp('tbs', 20, ['M12:4 . . . . M12:4 . . . .', 'M15:4 . . . . M13:4 . . . .', 'M12:4 M12:4 M12:4 M12:4', 'M12:2 M12:2 M12:2 M12:2 M13:2 M13:2 M13:4'], 23, .4, .4)
    b.one('big', 24, 0, .7, .4, i=1); b.add(subdrop(2), .6, at=S.at(24)); b.seq(24, cyc(q, 16), 35, .12, cut=900, res=.45); b.smp('tbs', 24, cyc(['M12:4 . . . . M15:4 M13:4', 'M12:4 . . . . . . . . M10:2 M13:2', 'M12:4 . . . . M15:4 M18:4', 'M17:4 M15:4 M13:4 . . . .'], 8), 23, .32, .4); b.perc('metal', 24, cyc(['........X.......'], 16), .16, .3, src='fx'); b.chords('men', 32, cyc([[35, 42], [35, 42], [35, 42], [43, 50]], 8), .36, .6); b.add(air_siren(S.bar * 6, 260, 540, 5.71), .20, .5, at=S.at(33))
    k = P.starts['hook']; hc2 = [[47, 54, 59, 62], [42, 54, 58, 61], [43, 55, 59, 62], [42, 54, 58, 61], [47, 54, 59, 62], [40, 52, 55, 59], [43, 50, 55, 59], [42, 54, 58, 61]]; b.one('big', k, 0, .5, .4, i=2); b.pad(k, hc2, .13, cut=1700, env=1200); b.chords('men', k, [c[:2] for c in hc2], .42, .6); b.smp('women', k, Th, 47, .30, .6); b.smp('hn', k, Th, 35, .40, .5); b.smp('tbn', k, Th, 23, .26, .4)
    k = P.starts['riff2']; b.seq(k, cyc(q, 6), 35, .13, cut=1300, res=.45); b.stab(k, cyc(['n0:4 . . . . n3:4 n1:4', '. . . . . . . . n6:2 n5:2 n3:2 n1:2'], 6), 47, g=.10); b.perc('metal', k, cyc(['........X.......'], 6), .18, .3, src='fx'); k = P.starts['out']; b.one('boom', k, 0, .8, .7, i=2); b.pad(k, [[23, 35, 42], [23, 35], [23, 35], [23]], .11, cut=300, env=200); b.add(radio_bed(S.bar * 3.6, 77), .4, .3, at=S.at(k + .4)); b.chords('men', k, [[35, 42, 47], [35, 42]], .4, .9)
    b.auto = [(0, -2.5), (7.9, -2.5), (8, -6.5), (14, -5), (16, -5.5), (23.9, -1), (24, 0), (58, 0)]; b.dry = eq(b.dry, ('pk', 480, -3, .7)); return S, stems_std(S, C, b, ('drift', 'pv'), room=1.4, bl=-16.8, ll=-20)
ALL = dict(menu=menu, fulda=fulda, shock=third_shock, diesel=diesel, supply=supply)
