# The 2S1 Gvozdika, after photographs (from the front, the side, behind and close up of the turret) and its known measures. Everything on it is flat plate that
# leans, with sharp edges: no part of hull or turret is rounded. The gun is a piece of its own, see src/render/howitzers.js.
# usage: Blender -b --factory-startup -noaudio -P gvozdika.py -- <outDir>    writes gvozdika.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -1.25  # the turret turns here
WZ = [2.13 - i * .735 for i in range(7)]; WY, WR, TX = .385, .335, 1.225
ROOF = 1.60; SL = math.atan2(.40, 2.20)  # the roof, and how much the long nose falls
def louvres(k, w, d, n, rx=.45):
    k.box(w + .10, .03, d + .10, 0, .006, 0, 'dark', .003); [k.box(w, .08, .06, 0, .035, q * (d / 2 - .03), b=.01) for q in (-1, 1)]; [k.box(.06, .08, d, q * (w / 2 - .03), .035, 0, b=.01) for q in (-1, 1)]
    [k.box(w - .09, .03, .10, 0, .045, (i - (n - 1) / 2) * (d - .12) / n, b=.006, rx=rx) for i in range(n)]
def plate(k, x, y, z, w, d, rx=0, h=.045, grip=0):  # a cover with its dark joint
    m = k.at(x, y, z, rx); k.box(w + .09, .020, d + .09, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.012); [k.cyl(.030, .022, p * (w / 2 - .08), h + .006, q * (d / 2 - .08), mt='dark', n=7, b=0) for p in (-1, 1) for q in (-1, 1)]
    if grip: k.rod([(-.12, h, 0), (-.12, h + .06, 0), (.12, h + .06, 0), (.12, h, 0)], .018, 'dark', 6)
    k.M = m
nose = lambda z: ROOF - (z - 1.22) * math.tan(SL)
def hull(k):
    k.prism([(.40, -2.90), (.66, -3.34), (1.08, -3.40), (1.08, 3.10), (.98, 3.44), (.44, 2.62)], -1.00, 1.00, b=.02)
    # body behind: walls leaning in over the tracks; the nose: one long flat plate that falls to the bow, its flanks drawn in
    k.loft([(1.05, 1.24, 1.40), (ROOF, 1.24, 1.20), (ROOF, -3.36, 1.20), (1.05, -3.46, 1.40)], b=.014)
    k.loft([(1.05, 1.22, 1.40), (ROOF, 1.22, 1.20), (1.20, 3.42, .99), (1.05, 3.46, 1.06)], b=.014)
    k.loft([(.92, 3.38, 1.00), (1.07, 3.47, 1.04), (1.20, 3.43, .99), (1.10, 2.9, .99), (.92, 2.9, 1.00)], b=.014)
    for s in (-1, 1):
        # covers over the tracks, thin; bent down in front and behind
        k.box(.42, .030, 6.10, s * 1.215, 1.055, -.20, b=.006)
        k.prism([(1.04, 2.80), (1.07, 2.80), (1.03, 3.18), (.84, 3.42), (.80, 3.39), (.99, 3.15)], s * 1.00, s * 1.41, b=.008); k.prism([(1.04, -3.18), (1.07, -3.18), (.86, -3.46), (.82, -3.43)], s * 1.00, s * 1.41, b=.008)
        # running gear: seven pressed wheels with narrow tyres, the track lies on them; toothed wheel in front, holed wheel behind
        for z in WZ:
            k.ring([(WR, -.13), (WR, .13), (WR - .050, .14), (WR - .050, -.14)], s * TX, WY, z, 'rubber', 32); k.ring([(WR - .05, -.11), (WR - .05, .11), (.22, .05), (.11, .08), (.11, -.08), (.22, -.05)], s * TX, WY, z, n=32); k.cyl(.085, .15, s * (TX + .08), WY, z, 'x', n=16, b=.02)
            [k.box(.03, .11, .045, s * (TX + .075), WY + math.cos(a) * .175, z + math.sin(a) * .175, 'dark', .008, rx=a) for a in [i * PI / 3 for i in range(6)]]; k.box(.10, .11, .44, s * 1.03, .50, z + .16, 'dark', .02, rx=.35)
        sp = (2.93, .70, .29); idl = (-2.98, .66, .265)
        for q in (-1, 1):
            c = s * TX + q * .11; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.11, .03), (.11, -.03)], c, sp[1], sp[0]); [k.box(.035, .08, .06, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI / 7 for i in range(14)]]
            k.ring([(idl[2], -.035), (idl[2], .035), (idl[2] - .055, .04), (idl[2] - .055, -.04)], c, idl[1], idl[0]); [k.box(.04, .17, .085, c, idl[1] + math.cos(a) * .14, idl[0] + math.sin(a) * .14, b=.012, rx=a) for a in [i * PI / 3 for i in range(6)]]
        k.cyl(.13, .30, s * TX, sp[1], sp[0], 'x', n=18, b=.03); k.cyl(.10, .32, s * TX, idl[1], idl[0], 'x', n=16, b=.03)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .025, -PI / 2, -PI / 2 + .50, 4); ar(sp[0], sp[1], sp[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 22): t = i / 22; P.append((1.02 + (.955 - 1.02) * t - .21 * math.sin(t * PI) ** .40, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .025, -PI / 2 - .48, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .36, .111)
        # on the flank: a weld along the edge, hand rails, the tow rope, a flat locker behind
        tl = math.atan2(.20, .55); X = lambda y: s * (1.40 - (y - 1.05) * .364 + .016)
        k.rod([(s * 1.205, ROOF - .004, 1.20), (s * 1.205, ROOF - .004, -3.34)], .016, 'dark', 6)
        for z in (-2.55,): k.rod([(X(1.42), 1.42, z), (X(1.42) + s * .06, 1.42, z), (X(1.42) + s * .06, 1.42, z - .42), (X(1.42), 1.42, z - .42)], .017, 'dark', 6)
        m = k.at(X(1.30), 1.30, .46, 0, 0, s * tl); k.box(.02, .37, 1.29, 0, 0, 0, 'dark', .002); k.box(.05, .29, 1.20, s * .02, 0, 0, b=.012); k.M = m
        k.rod([(X(1.20), 1.20, -.40), (X(1.17), 1.16, -.80), (X(1.17), 1.16, -1.60), (X(1.20), 1.20, -2.20)], .024, 'dark', 7) if s > 0 else k.box(.10, .24, .92, X(1.24) + s * .03, 1.24, -1.55, b=.012, rz=s * tl)
        # headlamp behind its bars at the corner of the nose, tow hook below, rear lamp
        y = nose(3.02); k.lamp(s * .80, y + .11, 3.02, .10); k.box(.24, .04, .20, s * .80, y + .01, 2.98, b=.01); k.box(.10, .15, .12, s * .58, .84, 3.34, b=.02); k.rod([(s * .58, .78, 3.38), (s * .58, .76, 3.50), (s * .58, .90, 3.50)], .026, 'dark'); k.box(.13, .12, .06, s * 1.10, 1.42, -3.42, 'red', .012)
    # on the nose: the cover of the gearbox right, a smaller one left, the folded board against waves along the edge of the bow
    plate(k, -.44, nose(2.26), 2.26, .86, .96, SL, .05, 1); plate(k, .52, nose(2.52), 2.52, .62, .50, SL, .045); m = k.at(0, nose(3.20), 3.20, SL); k.box(1.20, .035, .16, 0, .02, 0, b=.01); [k.box(.10, .06, .12, x, .03, -.02, 'dark', .01) for x in (-.5, 0, .5)]; k.M = m
    # the driver sits left: a flat-topped box rises out of the nose, glass in front, his lid on top
    m = k.at(.66, 0, 0); k.loft([(1.44, 1.94, .37), (1.70, 1.70, .33), (1.70, .96, .33), (1.58, .94, .37)], b=.012); a = math.atan2(.24, .26); q = k.at(0, 1.575, 1.825, a); k.box(.54, .025, .25, 0, .005, 0, 'dark', .003); k.box(.46, .035, .18, 0, .012, 0, 'glass', .004); k.M = q
    k.cyl(.285, .020, 0, 1.706, 1.32, mt='dark', n=30, b=0); k.cyl(.245, .06, 0, 1.73, 1.32, n=30, b=.016); k.box(.05, .05, .18, .10, 1.77, 1.30, 'dark', .010); k.M = m
    # engine right of him: louvres, a second cover behind, the outlet at the edge
    m = k.at(-.50, ROOF, .70); louvres(k, 1.02, .78, 6); k.M = m; plate(k, .42, ROOF, .42, .66, .60, 0, .04, 1); 
    # ring of the turret, roof behind it
    k.cyl(1.16, .05, 0, ROOF + .012, TZ, n=48, b=.012); [k.cyl(.10, .07, x, ROOF + .03, -3.05, n=16, b=.02) for x in (-.9, .9)]; plate(k, 0, ROOF, -3.02, .90, .34)
    # stern: a large door right, left of it the sloping racks for shells with their ribs
    k.box(.96, .72, .03, -.34, 1.06, -3.425, 'dark', .004); k.box(.88, .64, .07, -.34, 1.06, -3.45, b=.03); k.box(.06, .20, .05, -.02, 1.06, -3.49, 'dark', .01); [k.box(.10, .09, .07, -.80, y, -3.46, 'dark', .012) for y in (.84, 1.28)]
    k.box(.62, .56, .24, .72, 1.14, -3.50, b=.02); [k.box(.055, .58, .05, .50 + i * .15, 1.14, -3.63, b=.01) for i in range(4)]; k.hose((-.80, .80, -3.42), (.30, .80, -3.42), .10, .026, 'dark', 8)
# The turret seen from above: a blunt nose in three flats, two long straight walls, a straight back. Every wall leans in by the same amount
# Measured on a side view: 2.8 m long, walls 0.7 m high, the flat roof 2.35 m above the ground and 2.7 m to the top of the lamp
BASE = [(.46, 1.20), (1.09, .80), (1.34, .10), (1.30, -1.36), (1.06, -1.60)]; Y0, Y1 = ROOF + .045, 2.36
TOP = [(.40, .80), (.89, .50), (1.09, -.04), (1.05, -1.22), (.89, -1.36)]
def turret(k):
    k.part = 'tur'; ringOf = lambda P: P + [(-x, z) for x, z in reversed(P)]; n = 10; V = [(x, Y0, TZ + z) for x, z in ringOf(BASE)] + [(x, Y1, TZ + z) for x, z in ringOf(TOP)]
    k.add(V, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], 'paint', .014, cap=.5)
    # welds along the edges, so that the plates read apart
    edge = lambda i, t: tuple(V[i][c] + (V[n + i][c] - V[i][c]) * t + (.004 if c == 1 else 0) for c in range(3)); [k.rod([edge(i, .03), edge(i, .98)], .016, 'dark', 6) for i in (1, 2, 3, 4, 5, 6, 7, 8)]; k.rod([(x * .985, Y1 + .003, TZ + z * .985) for x, z in ringOf(TOP) + [TOP[0]]], .015, 'dark', 6)
    # where the gun comes out: a dark slot between two cheeks, a guard above
    k.box(.52, .52, .50, 0, 1.99, TZ + .88, 'dark', .01); [k.prism([(1.70, TZ + .55), (1.70, TZ + 1.30), (2.06, TZ + 1.20), (2.33, TZ + .88), (Y1, TZ + .50)], s * .27, s * .37, b=.012) for s in (-1, 1)]; k.box(.56, .035, .46, 0, Y1 + .005, TZ + .70, b=.01, rx=.12)
    # commander left behind: the only raised thing, a low drum with glass all round and a flat lid, his lamp on it
    X, Z = .53, TZ - .56; k.cyl(.43, .03, X, Y1 + .008, Z, mt='dark', n=36, b=0); k.cyl(.39, .15, X, Y1 + .075, Z, n=32, b=.018); k.cyl(.33, .05, X, Y1 + .17, Z, n=30, b=.014); k.box(.055, .05, .22, X + .12, Y1 + .205, Z, 'dark', .01)
    for i in range(5): a = -1.3 + i * .65; k.box(.17, .085, .07, X + math.sin(a) * .385, Y1 + .10, Z + math.cos(a) * .385, b=.012, ry=a); k.box(.13, .055, .014, X + math.sin(a) * .424, Y1 + .105, Z + math.cos(a) * .424, 'glass', .002, ry=a)
    # loader right: a flat lid; gunner's sights in front of the commander
    k.cyl(.36, .025, -.48, Y1 + .008, TZ - .30, mt='dark', n=34, b=0); k.cyl(.315, .055, -.48, Y1 + .030, TZ - .30, n=32, b=.014); k.box(.055, .05, .20, -.38, Y1 + .075, TZ - .32, 'dark', .01)
    k.box(.34, .03, .40, .50, Y1 + .008, TZ + .22, 'dark', .003); k.box(.27, .17, .32, .50, Y1 + .085, TZ + .22, b=.016, taper=(.88, .85)); k.box(.19, .08, .016, .50, Y1 + .10, TZ + .375, 'glass', .003); k.box(.16, .11, .20, -.56, Y1 + .055, TZ + .20, b=.014)
    plate(k, -.40, Y1, TZ - .98, .80, .44, 0, .035)
    # on the walls: a pistol port with its chain left, lifting eyes, a bin on the right wall, tarpaulin and box across the back
    for s in (-1, 1):
        m = k.at(s * 1.20, 2.00, TZ - .62, 0, s * PI / 2); k.M = k.M @ Matrix.Rotation(-.335, 4, 'X')
        if s > 0: k.cyl(.10, .03, .25, 0, .02, 'z', 'dark', 20, b=.004); k.cyl(.075, .06, .25, 0, .03, 'z', n=18, b=.012); [k.box(.05, .10, .06, x, .02, .03, 'dark', .01) for x in (-.55, .62)]
        else: k.box(.96, .30, .03, .05, 0, .02, 'dark', .004); k.box(.88, .24, .17, .05, 0, .09, b=.014); [k.box(.06, .25, .02, .05 + q, 0, .18, 'dark', .004) for q in (-.28, .28)]
        k.M = m
        k.rod([(s * .82, 2.22, TZ + .64), (s * .84, 2.38, TZ + .66), (s * .97, 2.36, TZ + .52), (s * .95, 2.22, TZ + .52)], .020, 'dark', 6)
    # the long rack that wraps its back, ribbed like a radiator, and a tarpaulin on top
    k.box(2.06, .035, .46, 0, 1.845, TZ - 1.66, b=.01); k.box(1.98, .34, .36, 0, 2.03, TZ - 1.64, b=.03, taper=(.94, .80)); [k.box(.085, .30, .05, (i - 4.5) * .195, 2.03, TZ - 1.815, b=.012, rx=-.10) for i in range(10)]
    for s in (-1, 1): k.box(.05, .30, .30, s * .985, 2.02, TZ - 1.63, 'dark', .008)
    k.tarp(1.10, .11, -.20, 2.235, TZ - 1.60, 'x', 3, 'canvas')
    k.part = 'hull'
save('gvozdika', lambda k: (hull(k), turret(k)), OUT)
