# The Strv 104: the Centurion as Sweden rebuilt it, with armour strips on the bow, an American diesel under a raised deck and boxes all round the turret. Built from photographs and the known measures (hull 7.55 m, here 7.44; width 3.39 m).
# usage: Blender -b --factory-startup -noaudio -P strv104.py -- <outDir>    writes strv104a.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = .15  # the turret turns here
WZ = [2.05, 1.27, .42, -.36, -1.21, -1.99]; WY = .43; WR = .385; TX = 1.33
DECK = [(3.66, .98), (2.28, 1.50), (1.95, 1.55), (-1.20, 1.56), (-1.30, 1.72), (-2.95, 1.72), (-3.62, 1.50)]
top = lambda z: next(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(DECK, DECK[1:]) if a[0] >= z >= b[0]); lean = lambda z: math.atan2(top(z - .04) - top(z + .04), .08)
def plate(k, x, z, w, d, rib=0, h=.045):
    m = k.at(x, top(z), z, lean(z)); k.box(w + .08, .016, d + .08, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.box(w - .12, .03, .05, 0, h + .008, (i - (rib - 1) / 2) * d / (rib + 1), b=.008) for i in range(rib)]; k.M = m
def grate(k, x, z, w, d, n):
    m = k.at(x, top(z), z, lean(z)); k.box(w, .02, d, 0, .006, 0, 'dark', .002); [k.box(w, .06, .05, 0, .03, q * (d / 2 - .025), b=.01) for q in (-1, 1)]; [k.box(.05, .06, d, q * (w / 2 - .025), .03, 0, b=.01) for q in (-1, 1)]; [k.box(w - .08, .05, .07, 0, .03, (i - (n - 1) / 2) * (d - .08) / n, b=.008, rx=.35) for i in range(n)]; k.M = m
def bin(k, s, x0, x1, y0, y1, a, b, n=2):  # a box on the mudguard: joint under the lid, hinges, latches
    z = (a + b) / 2; l = abs(a - b); x = s * (x0 + x1) / 2; w = x1 - x0; k.box(w, y1 - y0, l, x, (y0 + y1) / 2, z, b=.018); k.box(w + .012, .018, l + .012, x, y1 - .055, z, 'dark', .002); k.box(w + .02, .035, l + .02, x, y1 - .005, z, b=.012); [k.box(.035, .09, .07, s * (x1 + .01), y1 - .07, z + ((i + .5) / n - .5) * l, 'dark', .01) for i in range(n)]
def hull(k):
    k.prism([(.48, -2.90), (.78, -3.56), (1.30, -3.66), (1.30, 2.60), (.98, 3.66), (.82, 3.62), (.48, 2.72)], -1.02, 1.02, b=.02)
    k.loft([(.98, 3.66, 1.02), (1.50, 2.28, 1.02), (1.55, 1.95, 1.06), (1.56, -1.22, 1.10), (1.10, -1.22, 1.10), (1.10, 3.20, 1.02)], b=.016)
    k.loft([(1.72, -1.24, 1.02), (1.72, -2.95, 1.02), (1.50, -3.62, 1.00), (1.10, -3.64, 1.00), (1.10, -1.24, 1.02)], b=.018)
    # bow: strips of armour lengthwise on the slope, dark gaps between them, lifting eyes, splash rail
    z = 2.96; m = k.at(0, top(z), z, lean(z)); k.box(1.96, .02, 1.24, 0, .006, 0, 'dark', .002); [k.box(.43, .07, 1.20, x, .035, 0, b=.016) for x in (-.735, -.245, .245, .735)]; k.M = m
    k.box(2.0, .10, .04, 0, top(2.24) + .04, 2.24, b=.01, rx=-.3)
    for s in (-1, 1):
        # mudguards: flat on top, their front end bent down in two steps
        g = [(1.40, 2.30), (1.38, 2.75), (1.22, 3.30), (1.02, 3.66), (.86, 3.74), (.85, 3.71), (.99, 3.63), (1.19, 3.28), (1.34, 2.74), (1.36, 2.30)]; k.prism(g, s * 1.00, s * 1.69, b=.01); k.box(.69, .04, 5.80, s * 1.345, 1.38, -.60, b=.008); k.box(.03, .12, 1.0, s * 1.02, 1.28, 2.85, b=.008, rx=.28)
        k.prism([(1.40, -3.48), (1.30, -3.68), (1.12, -3.74), (1.12, -3.71), (1.27, -3.65), (1.36, -3.48)], s * 1.00, s * 1.69, b=.008); [k.box(.60, .025, .05, s * 1.345, y, z, b=.008, rx=r) for y, z, r in ((1.395, 2.52, .05), (1.325, 3.00, .30))]
        # skirts of steel in three long plates, cut off aslant at both ends
        for a, b, lo0, lo1 in ((3.02, 1.30, 1.10, .74), (1.26, -1.06, .74, .74), (-1.10, -3.30, .74, 1.02)):
            P = [(1.38, a), (1.38, b), (lo1, b), (.74, b + (.9 if lo1 > .8 else 0)), (.74, a - (.8 if lo0 > .8 else 0)), (lo0, a)]; P = [p for i, p in enumerate(P) if p != P[i - 1]]; k.prism(P, s * 1.685, s * 1.715, 'paint', .006)
            [k.box(.025, .05, .05, s * 1.722, 1.30, z, 'dark', .008) for z in (a - .25, (a + b) / 2, b + .25)]; k.box(.025, .05, abs(a - b) - .5, s * 1.722, 1.02, (a + b) / 2, b=.008)
        # boxes on the mudguards, tools and a can between them
        bin(k, s, 1.10, 1.66, 1.40, 1.74, 1.95, .85); bin(k, s, 1.10, 1.66, 1.40, 1.74, .79, -.35); bin(k, s, 1.10, 1.66, 1.40, 1.70, -.41, -1.20)
        # filters for the diesel, louvred boxes beside the raised deck
        k.box(.56, .40, 1.20, s * 1.36, 1.58, -1.95, b=.03); k.box(.44, .016, 1.02, s * 1.36, 1.782, -1.95, 'dark', .002); [k.box(.44, .035, .10, s * 1.36, 1.80, -2.33 + i * .19, b=.01) for i in range(5)]
        k.box(.50, .14, .66, s * 1.36, 1.46, -2.98, b=.025); k.box(.52, .016, .68, s * 1.36, 1.49, -2.98, 'dark', .002)
        for z in WZ:
            k.ring([(WR, -.25), (WR, -.05), (WR - .07, -.04), (WR - .07, .04), (WR, .05), (WR, .25), (WR - .05, .26), (WR - .05, -.26)], s * TX, WY, z, 'rubber', 30); k.ring([(WR - .05, -.23), (WR - .05, .23), (.24, .13), (.12, .19), (.12, -.19), (.24, -.13)], s * TX, WY, z, n=30); k.cyl(.10, .13, s * (TX + .19), WY, z, 'x', n=14, b=.03); [k.cyl(.020, .03, s * (TX + .15), WY + math.cos(a) * .18, z + math.sin(a) * .18, 'x', 'dark', 6, b=0) for a in [i * PI / 4 for i in range(8)]]
        for a, b in ((0, 1), (2, 3), (4, 5)): z = (WZ[a] + WZ[b]) / 2; k.box(.16, .26, .30, s * 1.06, .62, z, 'dark', .03); k.cyl(.07, .50, s * 1.08, .62, z, 'z', 'dark', 12, b=.01)
        sp = (-2.92, .80, .33); idl = (2.95, .76, .33)
        for q in (-1, 1):
            c = s * TX + q * .20; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 12 for i in range(12)]]
            k.ring([(idl[2], -.07), (idl[2], .07), (idl[2] - .05, .075), (.10, .05), (.10, -.05), (idl[2] - .05, -.075)], c, idl[1], idl[0])
        k.cyl(.15, .46, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .46, s * TX, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .45, 3); ar(idl[0], idl[1], idl[2] + .03, -1.05, PI / 2, 9)
        for i in range(1, 18): t = i / 18; P.append((idl[1] + idl[2] + .03 + (sp[1] + sp[2] - idl[1] - idl[2]) * t - math.sin(t * PI) * .03, idl[0] + (sp[0] - idl[0]) * t))
        ar(sp[0], sp[1], sp[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .50, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .60, .17)
        # a pair of lamps on each side of the bow, tow eyes, stern lamps
        for x in (.74, .95): k.lamp(s * x, top(3.34) + .15, 3.36, .075)
        k.box(.12, .20, .16, s * .70, .88, 3.66, b=.03); k.box(.15, .10, .06, s * 1.52, 1.22, -3.74, 'red', .015); k.box(.60, .40, .03, s * 1.345, .96, -3.70, 'rubber', .008); k.box(.14, .20, .14, s * .66, .84, -3.64, 'dark', .03)
        # raised deck of the engine: louvred lids on both sides of a long hump, as on the American tanks with this engine
        grate(k, s * .60, -1.70, .72, .74, 5); grate(k, s * .60, -2.52, .72, .74, 5); plate(k, s * .52, -3.28, .84, .44, 1)
    k.box(.34, .07, 1.64, 0, 1.74, -2.11, b=.025); k.box(1.70, .26, .05, 0, 1.28, -3.66, 'dark', .004); [k.box(1.72, .05, .06, 0, 1.20 + i * .09, -3.69, b=.008, rx=-.3) for i in range(3)]; k.box(.22, .18, .16, 0, .86, -3.66, 'dark', .03)
    k.rod([(.98, 1.05, -3.70), (.40, .98, -3.73), (-.40, .98, -3.73), (-.98, 1.05, -3.70)], .028, 'dark', 7)
    # the driver on the right under two half lids with their periscopes
    x = -.52; z = 1.92; k.box(.80, .016, .56, x, top(z) + .006, z, 'dark', .002); [k.box(.36, .055, .50, x + q * .19, top(z) + .03, z, b=.016) or k.box(.15, .09, .11, x + q * .19, top(z) + .09, z + .12, b=.018) or k.box(.11, .05, .014, x + q * .19, top(z) + .10, z + .182, 'glass', .002) for q in (-1, 1)]
    k.box(.62, .05, .40, .52, top(1.92) + .02, 1.92, b=.016)
    k.cyl(1.16, .08, 0, 1.59, TZ, n=48, b=.02)
def turret(k):
    k.part = 'tur'
    H = [(.50, 1.42), (.86, 1.10), (1.02, .55), (1.06, -.30), (1.02, -.95), (.84, -1.32)]; R_ = [(1.63, 1.04, 0), (1.90, 1.06, .02), (2.26, .94, -.03), (2.40, .84, -.05)]; V = []
    for y, f, dz in R_: V += [(x * f, y - (.03 if y > 2.3 and z > .8 else 0), TZ - .15 + z * (f * .4 + .6) + dz) for x, z in H] + [(-x * f, y - (.03 if y > 2.3 and z > .8 else 0), TZ - .15 + z * (f * .4 + .6) + dz) for x, z in reversed(H)]
    n = 12; k.add(V, [tuple(range(n)), tuple(range(3 * n, 4 * n))] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(3) for i in range(n)], 'paint', .04, seg=3)
    roof = 2.40
    # mantlet under its canvas, the gun in a sleeve with the drum for the smoke near the middle
    k.box(1.02, .56, .10, 0, 1.96, 1.40, 'dark', .03); k.box(.90, .52, .34, 0, 1.96, 1.58, b=.09, taper=(.92, .86)); k.cyl(.20, .30, 0, 1.96, 1.84, 'z', n=24, b=.05, r2=.150); k.cyl(.098, 4.20, 0, 1.96, 4.05, 'z', n=18, b=0); k.cyl(.142, .62, 0, 1.96, 4.30, 'z', n=22, b=.05); [k.cyl(.108, .05, 0, 1.96, z, 'z', n=18, b=.01) for z in (2.55, 3.45, 5.20)]; k.cyl(.112, .14, 0, 1.96, 6.10, 'z', n=18, b=.012); k.cyl(.066, .02, 0, 1.96, 6.175, 'z', 'dark', 14, b=0); k.cyl(.04, .10, .34, 2.00, 1.78, 'z', 'dark', 10)
    for s in (-1, 1):
        # boxes that wrap the turret: two on each side, following its plan; lids with dark joints
        for (x, z, w, d, yw) in ((1.10, .40, .42, .92, .12), (1.14, -.58, .42, .98, -.03)):
            m = k.at(s * x, 2.03, z, 0, -s * yw); k.box(w, .48, d, 0, 0, 0, b=.022); k.box(w + .012, .018, d + .012, 0, .175, 0, 'dark', .002); k.box(w + .02, .035, d + .02, 0, .235, 0, b=.012); [k.box(.03, .09, .07, s * (w / 2 + .012), .15, q * d * .3, 'dark', .01) for q in (-1, 1)]; k.M = m
        # six smoke tubes on each cheek before the boxes
        for i in range(6): q = k.at(s * (1.00 - (i % 3) * .11), 2.10 - (i // 3) * .16, .98 + (i % 3) * .13, .75, s * .50); k.cyl(.048, .24, 0, .03, 0, 'y', 'dark', 14, b=.008); k.cyl(.054, .03, 0, .13, 0, 'y', n=14, b=.004); k.M = q
        k.cyl(.05, .16, s * .70, roof + .04, -1.02, mt='dark', n=10, b=0)
        # the two short tubes that throw flares, on the left half of the roof
    k.at(0, 0, 0); k.M = Matrix()
    k.box(.34, .10, .36, .62, roof + .05, -.86 + .10, b=.02); [k.cyl(.055, .24, .62 + q * .08, roof + .17, -.74, 'z', 'dark', 12, b=.01, rx=-.5) for q in (-1, 1)]
    # basket behind: round corners, tubes, rolls and a box in it
    for y in (1.94, 2.24): k.rod([(.98, y, -1.16), (.96, y, -1.62), (.76, y, -1.88), (-.76, y, -1.88), (-.96, y, -1.62), (-.98, y, -1.16)], .024, 'dark', 7)
    [k.rod([(x, 1.94, z), (x, 2.24, z)], .019, 'dark', 6) for x, z in ((.96, -1.62), (.76, -1.88), (.25, -1.88), (-.25, -1.88), (-.76, -1.88), (-.96, -1.62))]; k.box(1.72, .03, .56, 0, 1.93, -1.58, 'dark', .004)
    k.tarp(1.05, .14, .22, 2.09, -1.66, mt='roll'); k.box(.48, .26, .36, -.60, 2.08, -1.60, 'pack', .05); k.box(.40, .12, .30, .15, 2.06, -1.38, 'log', .03)
    # commander on the right: a low drum with glass all round, two half lids; loader on the left
    x, z = -.44, -.22; k.cyl(.46, .10, x, roof + .03, z, n=38, b=.02); k.cyl(.38, .12, x, roof + .12, z, n=34, b=.025); k.cyl(.31, .05, x, roof + .20, z, n=30, b=.02); k.box(.62, .016, .03, x, roof + .228, z, 'dark', .003)
    for i in range(8): a = i * PI / 4; k.box(.18, .09, .09, x + math.sin(a) * .385, roof + .115, z + math.cos(a) * .385, b=.018, ry=a); k.box(.13, .05, .014, x + math.sin(a) * .438, roof + .12, z + math.cos(a) * .438, 'glass', .002, ry=a)
    k.box(.24, .20, .22, x, roof + .10, .46, b=.03); k.box(.17, .11, .016, x, roof + .13, .575, 'glass', .003)
    x, z = .42, -.14; k.cyl(.36, .02, x, roof + .01, z, mt='dark', n=34, b=0); [k.box(.30, .05, .54, x + q * .16, roof + .03, z, b=.02) for q in (-1, 1)]; k.box(.16, .09, .12, x, roof + .05, .36, b=.018); k.box(.12, .05, .014, x, roof + .06, .426, 'glass', .002)
    k.part = 'hull'
save('strv104a', lambda k: (hull(k), turret(k)), OUT)
