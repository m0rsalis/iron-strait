# The NM-116 of Norway: an M24 Chaffee with a French 90 mm gun, a laser over it and smoke tubes. Built from photographs of the one in Oslo and the known measures of the M24 (hull 5.03 m, here 5.2; width 3.0 m).
# usage: Blender -b --factory-startup -noaudio -P nm116.py -- <outDir>    writes nm116a.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = .30  # the turret turns here
WZ = [1.42, .71, 0, -.71, -1.42]; WY = .40; WR = .33; TX = 1.24
DECK = [(2.50, .80), (1.36, 1.43), (1.10, 1.47), (-.95, 1.49), (-1.85, 1.43), (-2.48, 1.14)]
top = lambda z: next(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(DECK, DECK[1:]) if a[0] >= z >= b[0]); lean = lambda z: math.atan2(top(z - .05) - top(z + .05), .1)
def plate(k, x, z, w, d, rib=0, h=.045):
    m = k.at(x, top(z), z, lean(z)); k.box(w + .08, .016, d + .08, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.box(w - .12, .03, .05, 0, h + .008, (i - (rib - 1) / 2) * d / (rib + 1), b=.008) for i in range(rib)]; k.M = m
def grate(k, x, z, w, d, n):
    m = k.at(x, top(z), z, lean(z)); k.box(w, .02, d, 0, .006, 0, 'dark', .002); [k.box(w, .06, .05, 0, .03, q * (d / 2 - .025), b=.01) for q in (-1, 1)]; [k.box(.05, .06, d, q * (w / 2 - .025), .03, 0, b=.01) for q in (-1, 1)]; [k.box(w - .08, .05, .07, 0, .03, (i - (n - 1) / 2) * (d - .08) / n, b=.008, rx=.35) for i in range(n)]; k.M = m
def hull(k):
    # the tub: one long slope in front, its edge low, a belly that rises at both ends; the stern falls away
    k.prism([(.46, -2.05), (.80, -2.56), (1.14, -2.48), (1.14, 1.88), (.80, 2.50), (.70, 2.52), (.44, 1.95)], -.94, .94, b=.02)
    # upper hull, wider, its sides leaning in
    k.loft([(.80, 2.50, .96), (1.43, 1.36, 1.10), (1.47, 1.10, 1.14), (1.49, -.95, 1.14), (1.43, -1.85, 1.12), (1.14, -2.48, 1.04), (1.02, -2.48, 1.04), (1.02, 1.60, 1.10), (.78, 2.42, .94)], b=.016)
    for s in (-1, 1):
        # the shelf over the track with a turned edge, drooping mudguards at both ends
        k.box(.46, .035, 3.35, s * 1.25, 1.10, -.25, b=.008); k.box(.03, .09, 3.35, s * 1.475, 1.075, -.25, b=.008)
        g = [(1.12, 1.42), (1.15, 1.95), (1.10, 2.30), (.96, 2.56), (.84, 2.63), (.82, 2.60), (.93, 2.53), (1.06, 2.28), (1.11, 1.94), (1.08, 1.42)]; k.prism(g, s * .97, s * 1.49, b=.01); k.box(.03, .14, .62, s * .99, 1.06, 2.06, b=.008, rx=.2)
        k.prism([(1.12, -1.90), (1.10, -2.35), (.98, -2.58), (.96, -2.55), (1.06, -2.32), (1.08, -1.90)], s * 1.02, s * 1.49, b=.01)
        # lockers on the shelf: long and low, their lids leaning like the hull
        for z, l in ((-.45, .92), (-1.42, .74)): k.along([(s * 1.14, 1.10), (s * 1.46, 1.10), (s * 1.44, 1.32), (s * 1.14, 1.42)], z - l / 2, z + l / 2, b=.016); k.along([(s * 1.13, 1.365), (s * 1.455, 1.265), (s * 1.455, 1.285), (s * 1.13, 1.385)], z - l / 2 - .006, z + l / 2 + .006, 'dark', .002); [k.box(.03, .07, .07, s * 1.455, 1.25, z + q * l * .3, 'dark', .01) for q in (-1, 1)]
        # tools before them: shovel, axe
        q = k.at(s * 1.30, 1.13, .55); k.rod([(-.05, .02, -.40), (-.05, .02, .30)], .022, 'round', 7); k.box(.19, .03, .24, -.05, .02, .42, 'dark', .012); k.rod([(.10, .02, -.42), (.10, .02, .45)], .022, 'dark', 7); k.M = q
        for z in WZ:
            k.ring([(WR, -.19), (WR, -.04), (WR - .07, -.03), (WR - .07, .03), (WR, .04), (WR, .19), (WR - .06, .20), (WR - .06, -.20)], s * TX, WY, z, 'rubber', 30); k.ring([(WR - .06, -.17), (WR - .06, .17), (.20, .07), (.11, .13), (.11, -.13), (.20, -.07)], s * TX, WY, z, n=30)
            k.cyl(.085, .12, s * (TX + .14), WY, z, 'x', n=14, b=.03); [k.cyl(.018, .03, s * (TX + .10), WY + math.cos(a) * .15, z + math.sin(a) * .15, 'x', 'dark', 6, b=0) for a in [i * PI / 4 for i in range(8)]]; k.box(.10, .12, .40, s * .98, .50, z - .15, 'dark', .02, rx=-.45)
        for z in (.98, -.06, -1.08): k.cyl(.105, .30, s * TX, .90, z, 'x', 'dark', 16, b=.02); k.cyl(.05, .10, s * (TX + .18), .90, z, 'x', n=10, b=.01)
        sp = (2.06, .74, .30); idl = (-2.10, .66, .27)
        for q in (-1, 1):
            c = s * TX + q * .15; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 13 for i in range(13)]]
            k.ring([(idl[2], -.06), (idl[2], .06), (idl[2] - .05, .065), (.10, .05), (.10, -.05), (idl[2] - .05, -.065)], c, idl[1], idl[0])
        k.cyl(.15, .36, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .36, s * TX, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .60, 3); ar(sp[0], sp[1], sp[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 16): t = i / 16; P.append((sp[1] + sp[2] + .03 + (idl[1] + idl[2] - sp[1] - sp[2]) * t - math.sin(t * PI) * .02, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .50, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .42, .14)
        # final drives: the round housings beside the slope, tow eyes, lamps in their guards
        k.cyl(.27, .12, s * .98, .74, 2.06, 'x', n=26, b=.03); k.box(.10, .18, .14, s * .62, .74, 2.50, b=.025); k.lamp(s * .80, top(1.98) + .13, 1.98, .085)
        # crew lids in front: the driver on the left; the other one is closed for good, rounds lie under it
        x = s * .62; z = 1.06; k.cyl(.35, .02, x, top(z) + .008, z, mt='dark', n=34, b=0); k.cyl(.30, .07, x, top(z) + .03, z, n=34, b=.022); k.box(.17, .09, .12, x, top(1.32) + .05, 1.34, b=.018); k.box(.13, .05, .014, x, top(1.32) + .065, 1.404, 'glass', .002); k.box(.10, .05, .16, x - s * .28, top(z) + .05, z, 'dark', .012)
        # stern: lamps, hooks
        k.box(.15, .10, .06, s * .84, 1.06, -2.52, 'red', .015); k.box(.12, .16, .12, s * .56, .78, -2.54, 'dark', .025)
    # the plate over the gearbox in the middle of the slope, bolted, with its two grips; spare links above it
    z = 1.93; m = k.at(0, top(z), z, lean(z)); k.box(.96, .016, .98, 0, .004, 0, 'dark', .002); k.box(.88, .035, .90, 0, .018, 0, b=.012); [k.box(.16, .05, .04, q, .05, .28, 'dark', .012) for q in (-.26, .26)]; k.M = m
    z = 1.52; m = k.at(0, top(1.56), 1.56, lean(1.56)); [k.box(.24, .07, .14, x, .05, 0, 'track', .02) for x in (-.39, -.13, .13, .39)]; k.M = m
    # engine room: a pair of gratings, two lids, the exhausts on the slope of the stern
    for s in (-1, 1): grate(k, s * .46, -1.22, .74, .50, 3); plate(k, s * .46, -1.76, .74, .40, 1); m = k.at(s * .52, top(-2.22), -2.22, lean(-2.22)); k.box(.62, .016, .42, 0, .004, 0, 'dark', .002); k.box(.54, .05, .34, 0, .02, 0, b=.015); k.M = m
    k.box(.22, .05, .50, 0, top(-1.22) + .02, -1.22, b=.016); k.box(.20, .16, .14, 0, .84, -2.56, 'dark', .03)
    k.cyl(.92, .08, 0, 1.50, TZ, n=44, b=.02)
def turret(k):
    k.part = 'tur'
    # cast body, round all about, a bustle that hangs free behind: outline from the front to the back, at four heights
    H = [(.40, 1.02), (.62, .92), (.80, .62), (.89, .15), (.90, -.35), (.82, -.85), (.66, -1.28), (.44, -1.48)]
    R_ = [(1.555, .88, .0, .30), (1.80, 1.0, .0, .10), (2.10, .90, .02, .0), (2.22, .74, .04, .0)]; V = []
    for y, f, dz, up in R_: V += [(x * f, y + (up if z < -1.0 else up * .5 if z < -.7 else 0), TZ - .10 + z * (f * .5 + .5) + dz) for x, z in H] + [(-x * f, y + (up if z < -1.0 else up * .5 if z < -.7 else 0), TZ - .10 + z * (f * .5 + .5) + dz) for x, z in reversed(H)]
    n = 16; k.add(V, [tuple(range(n)), tuple(range(3 * n, 4 * n))] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(3) for i in range(n)], 'paint', .05, seg=3)
    roof = 2.225
    # mantlet: a broad cast shield, rounded, with a dark joint; slim gun, drum for the smoke, brake with a slot on each side
    k.box(.84, .46, .08, 0, 1.88, 1.16, 'dark', .02); k.cyl(.24, .82, 0, 1.88, 1.22, 'x', n=28, b=.07); k.box(.62, .36, .20, 0, 1.88, 1.38, b=.08); k.cyl(.135, .34, 0, 1.88, 1.60, 'z', n=22, b=.03, r2=.105)
    k.cyl(.080, 2.55, 0, 1.88, 2.95, 'z', n=18, b=0); k.cyl(.112, .46, 0, 1.88, 3.20, 'z', n=20, b=.04); k.cyl(.098, .30, 0, 1.88, 4.18, 'z', n=18, b=.02); [k.box(.03, .10, .13, s * .094, 1.88, 4.18, 'dark', .004) for s in (-1, 1)]; k.cyl(.052, .02, 0, 1.88, 4.335, 'z', 'dark', 14, b=0); k.cyl(.035, .10, -.28, 1.90, 1.50, 'z', 'dark', 10)
    # the laser in its armoured box over the gun
    k.box(.30, .25, .42, 0, 2.19, 1.30, b=.03); k.box(.23, .16, .016, 0, 2.20, 1.515, 'glass', .003); k.box(.34, .025, .20, 0, 2.325, 1.44, b=.008)
    # commander on the left: cupola with a ring of glass and his lid; loader on the right
    x, z = .40, -.28; k.cyl(.42, .07, x, roof + .01, z, n=36, b=.02); k.cyl(.35, .13, x, roof + .09, z, n=32, b=.02); k.cyl(.29, .05, x, roof + .18, z, n=30, b=.02)
    for i in range(6): a = i * PI / 3 + .2; k.box(.19, .09, .09, x + math.sin(a) * .345, roof + .09, z + math.cos(a) * .345, b=.018, ry=a); k.box(.14, .05, .014, x + math.sin(a) * .398, roof + .095, z + math.cos(a) * .398, 'glass', .002, ry=a)
    x, z = -.40, -.20; k.cyl(.34, .02, x, roof + .012, z, mt='dark', n=34, b=0); k.cyl(.29, .07, x, roof + .03, z, n=34, b=.022); k.box(.10, .05, .18, x - .27, roof + .05, z, 'dark', .012)
    k.box(.16, .09, .13, .36, roof + .04, .46, b=.018); k.box(.12, .05, .014, .36, roof + .05, .53, 'glass', .002); k.cyl(.11, .07, -.34, roof + .03, .44, n=18, b=.02)
    # the heavy gun behind on its post, folded to the rear
    k.cyl(.035, .30, -.02, roof + .14, -.92, mt='dark', n=10, b=0); k.box(.10, .13, .60, -.02, roof + .33, -.98, 'dark', .02); k.cyl(.024, .80, -.02, roof + .34, -.38, 'z', 'dark', 8, b=0); k.box(.17, .15, .22, .12, roof + .30, -.98, 'pack', .02)
    for s in (-1, 1):
        # four smoke tubes on each cheek
        for i in range(4): q = k.at(s * (.80 - (i % 2) * .02), 2.02 - (i // 2) * .15, .62 - (i % 2) * .19, .75, s * .55); k.cyl(.052, .25, 0, .03, 0, 'y', 'dark', 14, b=.008); k.cyl(.058, .03, 0, .13, 0, 'y', n=14, b=.004); k.M = q
        k.cyl(.05, .14, s * .50, roof + .04, -1.05, mt='dark', n=10, b=0); [k.rod([(s * .84, 2.00, z_ + .10), (s * .92, 2.00, z_ + .08), (s * .92, 2.00, z_ - .08), (s * .84, 2.00, z_ - .10)], .018, 'dark') for z_ in (-.40,)]
    # a box and rolls on the back of the bustle, held by tubes
    k.box(1.00, .30, .26, 0, 2.03, -1.40, b=.025); k.box(1.02, .016, .28, 0, 2.13, -1.40, 'dark', .002); [k.box(.06, .08, .03, q, 2.11, -1.535, 'dark', .01) for q in (-.3, .3)]; k.tarp(.92, .11, 0, 2.28, -1.38, mt='roll')
    k.part = 'hull'
save('nm116a', lambda k: (hull(k), turret(k)), OUT)
