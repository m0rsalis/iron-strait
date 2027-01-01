# The M1 Abrams of 1985 with its 105 mm gun, built from photographs and its known measures: the free scan of it had a hull like a bare board at the size the game shows.
# usage: Blender -b --factory-startup -noaudio -P abrams.py -- <outDir>    writes abrams.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -.45  # the turret turns here
WZ = [2.23, 1.485, .735, -.03, -.785, -1.54, -2.29]; WY = .40; WR = .32; TX = 1.42
def line(pts, z): return next(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(pts, pts[1:]) if a[0] >= z >= b[0])
DECK = [(3.95, 1.06), (3.62, 1.185), (2.72, 1.315), (2.40, 1.37), (1.55, 1.47), (-.60, 1.44), (-1.75, 1.59), (-3.90, 1.60)]
top = lambda z: line(DECK, z); lean = lambda z: math.atan2(top(z - .1) - top(z + .1), .2)
def louvres(k, w, d, n, b=.075):
    k.box(w - .06, .02, d - .06, 0, .005, 0, 'dark', .002); [k.box(w, .07, .055, 0, .03, q * (d / 2 - .027), b=.012) for q in (-1, 1)]; [k.box(.055, .07, d, q * (w / 2 - .027), .03, 0, b=.012) for q in (-1, 1)]
    [k.box(w - .08, .05, b * .55, 0, .035, (i - (n - 1) / 2) * (d - .10) / n, b=.006, rx=.35) for i in range(n)]
def plate(k, x, z, w, d, rib=0, h=.045):  # a cover on the deck: dark joint all round, its handles
    m = k.at(x, top(z), z, lean(z)); k.box(w + .07, .016, d + .07, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.box(w - .12, .03, .05, 0, h + .008, (i - (rib - 1) / 2) * d / (rib + 1), b=.008) for i in range(rib)]; k.M = m
def hull(k):
    k.prism([(.48, -3.05), (.66, -3.72), (1.20, -3.86), (1.20, 3.55), (1.06, 3.95), (.94, 3.95), (.50, 2.95)], -1.07, 1.07, b=.02)
    k.loft([(1.10, 3.94, 1.06), (1.185, 3.62, 1.06), (1.315, 2.72, 1.06), (1.37, 2.36, 1.06), (1.10, 2.36, 1.06)], b=.014)
    k.loft([(1.12, 2.42, 1.79), (1.37, 2.40, 1.79), (1.47, 1.55, 1.79), (1.44, -.60, 1.79), (1.59, -1.75, 1.79), (1.60, -3.84, 1.79), (1.08, -3.88, 1.79)], b=.018)
    for s in (-1, 1):
        # broad mudguards in front with their edge bent down, rubber flaps behind
        k.prism([(1.345, 2.38), (1.335, 3.62), (1.27, 3.80), (1.02, 3.93), (1.01, 3.90), (1.245, 3.77), (1.305, 3.60), (1.31, 2.38)], s * 1.04, s * 1.80, b=.01); k.box(.03, .20, 1.24, s * 1.055, 1.26, 3.02, b=.008)
        [k.box(.72, .02, .045, s * 1.42, 1.348, z, b=.006) for z in (2.62, 3.0, 3.38)]
        k.box(.62, .42, .03, s * TX, .92, -3.90, 'rubber', .008)
        # side skirts: heavy plates in front, thin ones behind, the last one cut away round the sprocket
        E_ = [3.66, 2.66, 1.66, .68, -.30, -1.28, -2.26]
        for i, (a, b) in enumerate(zip(E_, E_[1:])): t = .07 if i < 3 else .035; k.box(t, .63 if i else .56, a - b - .045, s * (1.80 + t / 2), 1.005 if i else 1.04, (a + b) / 2, b=.010); k.box(.05, .09, .11, s * (1.81 + t), 1.27, (a + b) / 2 - .25, 'dark', .012); k.box(.05, .09, .11, s * (1.81 + t), 1.27, (a + b) / 2 + .25, 'dark', .012); k.box(.03, .05, .10, s * (1.805 + t), .76, (a + b) / 2, 'dark', .01)
        k.prism([(1.32, -2.285), (1.32, -3.80), (1.10, -3.80), (1.06, -2.98), (.70, -2.62), (.69, -2.285)], s * 1.80, s * 1.835, b=.01); k.box(.05, .09, .11, s * 1.845, 1.27, -2.9, 'dark', .012)
        k.box(.035, .05, 7.3, s * 1.80, 1.345, -.10, b=.01)
        # running gear
        for z in WZ:
            k.ring([(WR, -.25), (WR, -.04), (WR - .06, -.03), (WR - .06, .03), (WR, .04), (WR, .25), (WR - .05, .26), (WR - .05, -.26)], s * TX, WY, z, 'rubber', 30); k.ring([(WR - .05, -.23), (WR - .05, .23), (.20, .15), (.11, .19), (.11, -.19), (.20, -.15)], s * TX, WY, z, n=30)
            k.cyl(.09, .14, s * (TX + .20), WY, z, 'x', n=14, b=.025); [k.cyl(.020, .03, s * (TX + .18), WY + math.cos(a) * .155, z + math.sin(a) * .155, 'x', 'dark', 6, b=0) for a in [i * PI / 5 for i in range(10)]]; k.box(.10, .12, .48, s * 1.10, .52, z + .18, 'dark', .02, rx=.40)
        sp = (-3.10, .78, .32); idl = (3.16, .74, .30)
        for q in (-1, 1):
            c = s * TX + q * .20; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 11 for i in range(11)]]
            k.ring([(idl[2], -.07), (idl[2], .07), (idl[2] - .05, .075), (.10, .05), (.10, -.05), (idl[2] - .05, -.075)], c, idl[1], idl[0])
        k.cyl(.14, .46, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .46, s * TX, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .45, 3); ar(idl[0], idl[1], idl[2] + .03, -1.05, PI / 2, 9)
        for i in range(1, 18): t = i / 18; P.append((idl[1] + idl[2] + .03 + (sp[1] + sp[2] - idl[1] - idl[2]) * t - math.sin(t * PI) * .03, idl[0] + (sp[0] - idl[0]) * t))
        ar(sp[0], sp[1], sp[2] + .03, PI / 2, PI * 1.5 - .52, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .52, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .60, .194)
        # lamps in their guards, tow lugs, lifting eyes, filler caps before the turret
        k.lamp(s * .86, top(3.28) + .15, 3.28, .085); k.box(.14, .11, .16, s * .62, top(3.30) + .05, 3.30, b=.02)
        k.box(.12, .20, .16, s * .62, .86, 3.86, b=.025); k.rod([(s * .62, .80, 3.90), (s * .62, .76, 3.99)], .03, 'dark')
        k.cyl(.17, .05, s * 1.50, top(1.72) + .015, 1.86, n=26, b=.014); k.cyl(.11, .03, s * 1.50, top(1.72) + .045, 1.86, n=20, b=.01)
        [k.rod([(s * 1.66, y - .02, z - .08), (s * 1.66, y + .07, z - .06), (s * 1.66, y + .07, z + .06), (s * 1.66, y - .02, z + .08)], .020, 'dark') for y, z in ((1.47, 1.35), (1.60, -3.62))]
        # engine deck: two fields of louvres across the back, plates before them
        m = k.at(s * .98, 1.60, -3.26); louvres(k, 1.36, .84, 7); k.M = m
        plate(k, s * 1.12, -2.36, 1.10, .68, 0)
        k.box(.16, .12, .06, s * 1.60, 1.40, -3.90, 'red', .015)
    plate(k, 0, -2.36, 1.02, .68, 2); plate(k, 0, -3.26, .44, .78, 0)
    k.cyl(.10, .05, .30, 1.645, -2.50, n=18, b=.012)
    # driver under the gun: lid on its rails behind three periscopes
    z = 2.42; m = k.at(0, top(z) - .01, z, .10); k.add([(x, y, q) for y in (.0, .075) for x, q in ((-.42, -.34), (.42, -.34), (.34, .30), (-.34, .30))], [(0, 1, 2, 3), (7, 6, 5, 4)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], 'paint', .02); k.box(.05, .05, .22, .24, .10, -.04, 'dark', .012); [k.box(.20, .09, .11, x, .035, .38 - abs(x) * .22, b=.018, ry=-x * .8) or k.box(.15, .05, .014, x * 1.03, .045, .437 - abs(x) * .22, 'glass', .002, ry=-x * .8) for x in (-.26, 0, .26)]; k.M = m
    # stern: the big grating of the turbine's exhaust between the rear lamps, pintle, cable
    m = k.at(0, 1.33, -3.885, -PI / 2); louvres(k, 2.30, .42, 4, .09); k.M = m; k.box(.20, .18, .14, 0, .84, -3.80, 'dark', .03); k.box(.10, .10, .16, 0, .84, -3.93, 'dark', .02); k.hose((-1.3, 1.07, -3.90), (1.3, 1.07, -3.90), .12, .028, 'dark', 9)
    k.cyl(1.16, .06, 0, 1.475, TZ, n=48, b=.02)
def turret(k):
    k.part = 'tur'
    half = [[(.34, 1.49, 2.14), (1.50, 1.49, 1.48), (1.56, 1.49, .35), (1.47, 1.52, -.98), (1.40, 1.80, -2.12)], [(.34, 1.70, 2.26), (1.60, 1.70, 1.58), (1.64, 1.70, .35), (1.58, 1.72, -.98), (1.46, 1.88, -2.20)], [(.34, 2.12, 1.98), (1.24, 2.13, 1.40), (1.30, 2.13, .35), (1.27, 2.13, -.98), (1.22, 2.13, -2.16)]]
    V = [p for r in half for p in r + [(-x, y, z) for x, y, z in reversed(r)]]; n = 10
    k.add(V, [tuple(range(n)), tuple(range(2 * n, 3 * n))] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in (0, 1) for i in range(n)], 'paint', .018)
    # seams: where the special armour is closed up, and across the roof
    for s in (-1, 1): a, b = (.40, 2.137, 1.90), (1.22, 2.147, 1.37); k.rod([(s * a[0], *a[1:]), (s * b[0], *b[1:])], .012, 'dark', 6); k.rod([(s * 1.24, 2.143, 1.30), (s * 1.25, 2.143, -2.05)], .012, 'dark', 6)
    k.box(2.44, .012, .035, 0, 2.137, 1.02, 'dark', .002)
    # mantlet, gun with its bulge, muzzle collar, the small gun beside it
    k.box(.60, .50, .46, 0, 1.83, 2.24, b=.05, taper=(.92, .80)); k.box(.42, .34, .26, 0, 1.83, 2.56, b=.06, taper=(.85, .8)); k.cyl(.115, .55, 0, 1.83, 2.90, 'z', n=20, b=.02); k.cyl(.082, 2.75, 0, 1.83, 4.52, 'z', n=18, b=0); k.cyl(.135, .72, 0, 1.83, 3.92, 'z', n=22, b=.05); k.cyl(.098, .15, 0, 1.83, 5.84, 'z', n=18, b=.012); k.cyl(.060, .02, 0, 1.83, 5.925, 'z', 'dark', 14, b=0); k.cyl(.045, .16, -.22, 1.86, 2.48, 'z', 'dark', 10)
    # gunner's sight in its armoured box on the right, doors before the glass
    k.box(.66, .30, .62, -.66, 2.27, .66, b=.03, taper=(.94, .9)); k.box(.24, .17, .016, -.81, 2.28, .96, 'glass', .003); k.box(.24, .17, .016, -.52, 2.28, .96, 'glass', .003); k.box(.70, .035, .22, -.66, 2.42, .90, b=.01)
    # commander: cupola with a crown of glass blocks, the lid thrown open behind
    k.cyl(.47, .10, -.52, 2.17, -.33, n=36, b=.02); k.cyl(.36, .10, -.52, 2.26, -.33, n=32, b=.02); k.cyl(.28, .02, -.52, 2.315, -.33, mt='dark', n=28, b=0)
    for i in range(6): a = -1.15 + i * .46; k.box(.19, .10, .10, -.52 + math.sin(a) * .40, 2.26, -.33 + math.cos(a) * .40, b=.018, ry=a); k.box(.14, .055, .014, -.52 + math.sin(a) * .458, 2.27, -.33 + math.cos(a) * .458, 'glass', .002, ry=a)
    m = k.at(-.52, 2.42, -.76, -1.15); k.cyl(.29, .05, 0, 0, 0, n=28, b=.018); k.M = m; k.box(.18, .09, .10, -.52, 2.30, -.72, 'dark', .015)
    # loader: flat lid on a ring, his gun on the rail left of it
    k.cyl(.45, .05, .50, 2.15, -.27, n=34, b=.014); k.cyl(.40, .06, .50, 2.185, -.27, n=34, b=.02); k.box(.74, .02, .03, .50, 2.22, -.27, 'dark', .004); k.box(.05, .05, .20, .62, 2.23, -.08, 'dark', .012); k.box(.17, .09, .11, .50, 2.20, .24, b=.018); k.box(.12, .05, .014, .50, 2.21, .302, 'glass', .002)
    k.cyl(.03, .20, 1.02, 2.25, .06, mt='dark', n=8, b=0); k.box(.09, .12, .46, 1.02, 2.38, .02, 'dark', .02); k.cyl(.020, .56, 1.02, 2.39, .50, 'z', 'dark', 8, b=0); k.box(.14, .12, .18, 1.13, 2.36, .0, 'pack', .02)
    for s in (-1, 1):
        # blast panels over the magazine, long lockers on the flanks, six smoke tubes on each cheek
        k.box(.72, .016, 1.02, s * .385, 2.137, -1.44, 'dark', .002); k.box(.65, .05, .95, s * .385, 2.155, -1.44, b=.016); [k.cyl(.035, .03, s * .385 + q * .27, 2.185, -1.44 + e * .40, mt='dark', n=8, b=0) for q in (-1, 1) for e in (-1, 1)]
        for a, b in ((.22, -.86), (-.92, -2.02)):
            d = a - b; z = (a + b) / 2; x = s * (1.535 - (0 if a > 0 else .055)); k.box(.20, .33, d, x, 1.94, z, b=.02, ry=s * .045); k.box(.23, .035, d + .02, x, 2.115, z, b=.01, ry=s * .045); [k.box(.03, .08, .07, x + s * .105, 2.05, z + q * d * .3, 'dark', .01) for q in (-1, 1)]; k.box(.016, .28, .02, x + s * .10, 1.94, z, 'dark', .003)
        k.box(.10, .26, .34, s * 1.47, 1.94, .98, b=.015)
        for i in range(3):
            for j in range(2): q = k.at(s * 1.55, 1.88 + j * .13, .86 + i * .125, .80, s * .55); k.cyl(.050, .23, 0, .05, 0, 'y', 'dark', 14, b=.008); k.cyl(.056, .03, 0, .12, 0, 'y', n=14, b=.004); k.M = q
        k.rod([(s * .95, 2.12, 1.14), (s * .95, 2.20, 1.16), (s * .95, 2.20, 1.26), (s * .95, 2.11, 1.30)], .022, 'dark')
    k.cyl(.022, .46, 0, 2.34, -2.08, mt='dark', n=8, b=0); k.cyl(.05, .07, 0, 2.58, -2.08, mt='dark', n=10)
    # basket of tubes behind, with what the crew keeps in it
    for y in (1.84, 2.09): k.rod([(-1.42, y, -2.18), (-1.38, y, -2.74), (1.38, y, -2.74), (1.42, y, -2.18)], .022, 'dark', 7)
    [k.rod([(x, 1.84, -2.74), (x, 2.09, -2.74)], .018, 'dark', 6) for x in (-1.38, -.92, -.46, 0, .46, .92, 1.38)]; [k.rod([(s * 1.40, 1.84, z), (s * 1.40, 2.09, z)], .018, 'dark', 6) for s in (-1, 1) for z in (-2.34, -2.54)]
    k.box(2.72, .03, .54, 0, 1.83, -2.46, 'dark', .004); k.box(.62, .24, .36, -1.00, 1.97, -2.46, 'pack', .05); k.box(.52, .22, .34, 1.06, 1.96, -2.46, 'roll', .05); k.part = 'hull'
save('abrams', lambda k: (hull(k), turret(k)), OUT)
