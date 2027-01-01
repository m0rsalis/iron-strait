# The Strv 103C: the tank without a turret. Built from photographs, a drawing and the known measures (hull 7.04 m, here 7.3 with the boxes at the stern; width 3.8 m over the cans).
# usage: Blender -b --factory-startup -noaudio -P strv103.py -- <outDir>    writes strv103a.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
WZ = [1.48, .50, -.48, -1.46]; WY = .44; WR = .40; TX = 1.36
DECK = [(3.52, .98), (.72, 1.66), (-.20, 1.82), (-2.30, 1.82), (-3.20, 1.66)]
top = lambda z: next(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(DECK, DECK[1:]) if a[0] >= z >= b[0]); lean = lambda z: math.atan2(top(z - .05) - top(z + .05), .1)
def plate(k, x, z, w, d, rib=0, h=.045):
    m = k.at(x, top(z), z, lean(z)); k.box(w + .08, .016, d + .08, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.box(w - .12, .03, .05, 0, h + .008, (i - (rib - 1) / 2) * d / (rib + 1), b=.008) for i in range(rib)]; k.M = m
def grate(k, x, z, w, d, n):
    m = k.at(x, top(z), z, lean(z)); k.box(w, .02, d, 0, .006, 0, 'dark', .002); [k.box(w, .06, .05, 0, .03, q * (d / 2 - .025), b=.01) for q in (-1, 1)]; [k.box(.05, .06, d, q * (w / 2 - .025), .03, 0, b=.01) for q in (-1, 1)]; [k.box(w - .08, .05, .07, 0, .03, (i - (n - 1) / 2) * (d - .08) / n, b=.008, rx=.35) for i in range(n)]; k.M = m
def hull(k):
    k.prism([(.46, -2.35), (.80, -3.05), (1.20, -3.14), (1.20, 2.60), (.84, 3.36), (.72, 3.30), (.46, 2.30)], -1.06, 1.06, b=.02)
    # the wedge: a slope of more than three metres from a sharp lip to the roof
    k.loft([(.98, 3.52, 1.66), (1.66, .72, 1.46), (1.82, -.20, 1.38), (1.82, -2.30, 1.38), (1.66, -3.20, 1.44), (1.16, -3.24, 1.56), (1.16, 2.20, 1.66), (.86, 3.44, 1.62)], b=.018)
    for s in (-1, 1):
        # a shoulder that rises from the bow along the flank; seam between it and the roof
        V = [(1.40, 1.145, 2.84), (1.70, 1.10, 2.78), (1.70, 1.34, 1.20), (1.72, 1.50, -.30), (1.72, 1.50, -2.55), (1.60, 1.44, -3.20), (1.30, 1.66, -3.16), (1.28, 1.78, -2.30), (1.28, 1.78, -.20), (1.36, 1.60, .74)]
        W = [(x + (.02 if i in (1, 2, 3, 4) else 0), .96 if i == 1 else 1.10, z) for i, (x, y, z) in enumerate(V)]; n = len(V); k.add([(s * x, y, z) for x, y, z in V + W], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], 'paint', .012)
        k.box(.03, .05, 4.9, s * 1.735, 1.30, -.60, b=.008)
        # nine cans of fuel in a rack on each flank, every one its own box with a cap
        for i in range(9): z = 1.34 - i * .425; k.box(.15, .44, .37, s * 1.80, 1.00, z, b=.035); k.box(.16, .05, .30, s * 1.80, 1.02, z, b=.008); k.cyl(.035, .05, s * 1.80, 1.24, z + .10, mt='dark', n=8, b=0)
        k.box(.05, .06, 3.86, s * 1.79, 1.245, -.36, 'dark', .008)
        for z in WZ:
            k.ring([(WR, -.25), (WR, -.05), (WR - .07, -.04), (WR - .07, .04), (WR, .05), (WR, .25), (WR - .05, .26), (WR - .05, -.26)], s * TX, WY, z, 'rubber', 32); k.ring([(WR - .05, -.23), (WR - .05, .23), (.25, .13), (.12, .19), (.12, -.19), (.25, -.13)], s * TX, WY, z, n=32); k.cyl(.10, .13, s * (TX + .19), WY, z, 'x', n=14, b=.03); [k.cyl(.020, .03, s * (TX + .15), WY + math.cos(a) * .19, z + math.sin(a) * .19, 'x', 'dark', 6, b=0) for a in [i * PI / 4 for i in range(8)]]; k.box(.12, .14, .50, s * 1.10, .60, z + .16, 'dark', .02, rx=.40)
        for z in (.98, -.95): k.cyl(.10, .30, s * TX, .99, z, 'x', 'dark', 16, b=.02)
        sp = (2.40, .78, .34); idl = (-2.42, .72, .32)
        for q in (-1, 1):
            c = s * TX + q * .20; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 13 for i in range(13)]]
            k.ring([(idl[2], -.07), (idl[2], .07), (idl[2] - .05, .075), (.10, .05), (.10, -.05), (idl[2] - .05, -.075)], c, idl[1], idl[0])
        k.cyl(.15, .46, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .46, s * TX, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .50, 3); ar(sp[0], sp[1], sp[2] + .03, -1.0, PI / 2, 9)
        for i in range(1, 16): t = i / 16; P.append((sp[1] + sp[2] + .03 + (idl[1] + idl[2] - sp[1] - sp[2]) * t - math.sin(t * PI) * .02, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .50, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .62, .165)
        # bow: lamps in boxes at the corners, hooks, the spade folded under the lip
        m = k.at(s * 1.40, top(3.18) + .02, 3.18, lean(3.18)); k.box(.42, .24, .34, 0, .12, 0, b=.03); [k.cyl(.075, .03, q, .13, .175, 'z', 'glass', 16, b=0) for q in (-.09, .09)]; k.box(.44, .03, .38, 0, .25, 0, b=.01); k.M = m
        k.box(.12, .18, .14, s * .78, .88, 3.50, 'dark', .03); k.rod([(s * .78, .84, 3.56), (s * .78, .74, 3.60), (s * .78, .70, 3.54)], .03, 'dark')
        # bars across the slope on both sides of the gun, that break a shot which skids up
        for i in range(5): z = .86 + i * .24; m = k.at(s * .72, top(z), z, lean(z)); k.box(.90, .075, .07, 0, .035, 0, b=.014); k.box(.90, .012, .05, 0, .006, .06, 'dark', .002); k.M = m
        # boxes low on the slope: the net rolled over one side, kit in the other
        z = 2.62; m = k.at(s * .92, top(z), z, lean(z)); k.box(.62, .15, .40, 0, .075, 0, b=.025); k.box(.63, .016, .41, 0, .11, 0, 'dark', .002); k.M = m
        # lids over the engine and the magazine behind, louvres
        plate(k, s * .78, -2.74, .84, .66, 1); grate(k, s * .94, -1.98, .62, .60, 4)
        # two big boxes hung on the stern
        V = [(s * x, y, z) for x, y, z in ((.10, 1.56, -3.22), (1.42, 1.56, -3.22), (1.34, 1.54, -3.70), (.18, 1.54, -3.70), (.14, 1.02, -3.22), (1.38, 1.02, -3.22), (1.24, 1.14, -3.66), (.28, 1.14, -3.66))]; k.add(V, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'paint', .035)
        m = k.at(s * .76, 1.565, -3.45, -.04); k.box(1.06, .014, .36, 0, 0, 0, 'dark', .002); k.box(.98, .035, .28, 0, .014, 0, b=.012); k.M = m; k.box(.16, .11, .05, s * 1.52, 1.34, -3.24, 'red', .014)
        # smoke tubes, four in a block on each side of the roof
        m = k.at(s * 1.12, 1.84, .12, 0, s * .35); k.box(.40, .06, .34, 0, .02, 0, b=.012); [k.cyl(.055, .26, a, .13, b, 'z', 'dark', 14, b=.008, rx=-.5) or k.cyl(.06, .02, a, .19, b + .115, 'z', 'paint', 14, b=.002, rx=-.5) for a in (-.10, .10) for b in (-.08, .08)]; k.M = m
        k.cyl(.05, .14, s * 1.20, 1.86, -2.28, mt='dark', n=10, b=0)
    k.prism([(.60, 3.02), (.64, 3.20), (.86, 3.66), (.92, 3.64), (.84, 3.44), (.72, 3.12)], -1.64, 1.64, b=.012); k.box(3.20, .05, .05, 0, .80, 3.56, b=.01, rx=-.4)
    k.box(.22, .18, .16, 0, .86, -3.14, 'dark', .03)
    # the gun lies fixed along the middle: thick sleeve out of the slope, drum for the smoke, two clamps on the bow
    y = 1.70; k.loft([(1.60, .96, .30), (1.86, .30, .30), (1.94, -.10, .30), (1.94, -.60, .28), (1.70, -.62, .32), (1.55, .90, .34)], b=.03)
    k.part = 'tur'  # a part of its own only so that the hull is centred without the gun
    k.cyl(.125, 1.75, 0, y, .93, 'z', n=22, b=.02); k.cyl(.142, .62, 0, y, 2.10, 'z', n=22, b=.05); k.cyl(.094, 3.10, 0, y, 3.95, 'z', n=18, b=0); k.cyl(.112, .05, 0, y, 2.55, 'z', n=18, b=.01); k.cyl(.108, .16, 0, y, 5.52, 'z', n=18, b=.012); k.cyl(.064, .02, 0, y, 5.605, 'z', 'dark', 14, b=0)
    k.part = 'hull'
    for z in (2.92, 3.14): h = y - top(z); k.box(.38, h + .06, .05, 0, top(z) + h / 2, z, b=.012, taper=(.66, 1)); k.cyl(.150, .10, 0, y, z, 'z', n=22, b=.02); k.box(.56, .05, .16, 0, top(z) + .03, z, b=.012)
    # commander on the right: a raised cupola that carries two guns in a box and a sight; his lid
    x, z = -.56, -.95; k.cyl(.50, .10, x, 1.85, z, n=40, b=.02); k.cyl(.42, .16, x, 1.97, z, n=36, b=.035); k.cyl(.33, .05, x, 2.07, z, n=30, b=.02); k.box(.05, .05, .20, x + .1, 2.11, z, 'dark', .012)
    for a in (-1.2, -.4, .4, 1.2, 2.2, -2.2): k.box(.20, .10, .09, x + math.sin(a) * .41, 1.99, z + math.cos(a) * .41, b=.018, ry=a); k.box(.15, .06, .014, x + math.sin(a) * .463, 2.00, z + math.cos(a) * .463, 'glass', .002, ry=a)
    # the driver, who aims the gun as well, on the left: low hump with a broad window
    x, z = .58, -.82; k.cyl(.40, .02, x, 1.825, z, mt='dark', n=36, b=0); k.cyl(.35, .07, x, 1.85, z, n=34, b=.022); k.box(.52, .17, .24, x, 1.88, z + .46, b=.035); k.box(.40, .09, .016, x, 1.90, z + .585, 'glass', .003); k.box(.05, .05, .20, x - .1, 1.90, z, 'dark', .012)
    # the third man looks back, his lid behind the driver; roll and box on the roof, exhaust stacks between the lids
    x, z = .44, -1.62; k.cyl(.33, .02, x, 1.825, z, mt='dark', n=34, b=0); k.cyl(.28, .06, x, 1.85, z, n=34, b=.02); k.tarp(.86, .13, -.46, 1.94, -1.78, mt='roll'); k.box(.40, .18, .30, -.02, 1.90, -1.30, 'pack', .05)
    [k.box(.16, .12, .30, q, 1.86, -2.40, 'dark', .03) for q in (-.14, .14)]
save('strv103a', hull, OUT)
