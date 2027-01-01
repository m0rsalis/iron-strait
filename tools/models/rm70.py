# RM-70: forty tubes of the Grad on the armoured Tatra 813, with forty more rockets in a rack behind the cab. After photographs (BAHNA 2018, Prague parade, Brasschaat). Published 8.75 x 2.5 x 2.7 m.
# The axles stand 1.65, 2.20 and 1.45 m apart, measured in side views against the tyre. x to its left, y up, z forward.
# Run through Blender: blender -b -P rm70.py -- <out>; writes rm70a.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *; import mkit
from more import glass
OUT = sys.argv[sys.argv.index('--') + 1]
Z = (2.44, .79, -1.41, -2.86); R = .66; F = 4.20; W = 1.25; Q = 1.96; TOP = 2.68  # axles, tyre, face of the cab, half width, height of the kink, roof

def body(k):
    for s in (-1, 1): [k.wheel(s * 1.02, R - .01, z, R - .01, .39, s) for z in Z]
    # the tube that is the back of every Tatra, half axles, tanks
    k.cyl(.16, 6.6, 0, .74, -.25, 'z', 'dark', 18); [k.cyl(.10, 1.5, 0, .68, z, 'x', 'dark', 12) for z in Z]; [k.cyl(.25, .40, 0, .74, z, 'z', 'dark', 18, b=.03) for z in Z]; k.box(1.10, .30, 7.4, 0, 1.08, -.35, 'dark', .03)
    # ---- cab: upright up to the kink, above it every face leans in
    def shell(a, b, mt='paint', bev=.03): n = len(a); k.add([*a, *b], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mt, bev)
    base = [(-W, F), (W, F), (W, 2.20), (.96, 2.02), (-.96, 2.02), (-W, 2.20)]; roof = [(-.96, F - .60), (.96, F - .60), (1.00, 2.40), (.80, 2.26), (-.80, 2.26), (-1.00, 2.40)]
    shell([(x, 1.22, z) for x, z in base], [(x, Q, z) for x, z in base]); u = .72; mid = [(a + (c - a) * u, b + (d - b) * u) for (a, b), (c, d) in zip(base[:2], roof[:2])]; mid = mid + [(1.06, 2.20), (.84, 2.06), (-.84, 2.06), (-1.06, 2.20)]; Y = Q + (TOP - Q) * u
    shell([(x, Q - .01, z) for x, z in base], [(x, Y, z) for x, z in mid], bev=.012); shell([(x, Y - .005, z) for x, z in mid], [(x, TOP, z) for x, z in roof], bev=.012)  # flat plates with hard edges, and at the back a short slant up to the roof
    k.box(2.30, .30, 1.2, 0, 1.10, 3.50, 'dark', .02)
    slope = math.atan2(.60, TOP - Q)  # of the front; the panes lie in it under their raised shutters
    for s in (-1, 1):
        m = k.at(s * .66, Q + .46, F - .383, -slope); k.box(.72, .44, .03, 0, 0, .008, 'dark', .004); k.box(.62, .34, .03, 0, 0, .018, 'glass', .004); k.M = m
        k.box(.84, .035, .44, s * .66, TOP - .015, F - .40, b=.012, rx=.10); k.box(.30, .02, .12, s * .66, TOP + .008, F - .33, 'dark', .004, rx=.10); [k.rod([(s * .66 + q * .36, TOP - .03, F - .24), (s * .66 + q * .36, TOP - .17, F - .46)], .018, 'dark', 6) for q in (-1, 1)]
        # the big lamps at the corners of the panes, each in its guard
        k.cyl(.155, .22, s * 1.03, Q + .14, F - .10, 'z', n=24, b=.025); k.cyl(.125, .03, s * 1.03, Q + .14, F + .018, 'z', 'steel', 22, b=0); k.rod([(s * 1.20, Q + .02, F - .03), (s * 1.20, Q + .31, F - .03), (s * .86, Q + .31, F - .03)], .020, 'paint', 7)
        # flank: the door with its cut corner, its little window and the shutter beside it; a porthole behind
        lean = math.atan2(W - 1.00, TOP - Q)
        m = k.at(s * (W - .115), Q + .36, 3.30, 0, 0, s * lean)
        k.box(.03, .035 + .58, .05, s * .008, -.02, .46, 'dark', .003); k.box(.03, .60, .05, s * .008, -.02, -.44, 'dark', .003); k.box(.03, .05, .94, s * .008, .28, .01, 'dark', .003)
        k.box(.05, .36, .40, s * .012, .06, .20, b=.03); k.box(.03, .24, .27, s * .032, .06, .20, 'glass', .01); k.box(.055, .44, .26, s * .035, .02, -.18, b=.04); k.M = m
        m = k.at(s * (W - .145), Q + .44, 2.62, 0, 0, s * lean); k.cyl(.135, .05, s * .01, 0, 0, 'x', n=24, b=.012); k.cyl(.095, .03, s * .03, 0, 0, 'x', 'glass', 22, b=0); k.M = m
        [k.box(.016, h, .05, s * (W + .001), y, z, 'dark', .003) for h, y, z in ((.66, 1.62, 3.76), (.40, 1.76, 2.86))]; k.box(.016, .05, .62, s * (W + .001), 1.30, 3.46, 'dark', .003); k.box(.016, .05, .42, s * (W + .001), 1.42, 2.99, 'dark', .003, rx=-.72)
        k.box(.04, .06, .18, s * (W + .015), 1.84, 2.98, 'dark', .01); k.box(.04, .05, 1.86, s * (W - .003), Q - .01, 3.26, b=.012)
        k.box(.04, .30, .20, s * 1.235, Q + .44, F - .22, 'dark', .03); k.rod([(s * 1.16, Q + .22, F - .42), (s * 1.225, Q + .38, F - .24)], .018, 'dark', 6)
        # below it a panel with broad louvres in front of the wheel, and the step
        k.prism([(.86, F - .02), (1.22, F), (1.22, 3.34), (.86, 3.22)], s * 1.00, s * W, b=.015); [k.box(.05, .055, .60, s * (W + .006), .95 + i * .11, 3.64, 'dark', .008) for i in range(3)]; k.rod([(s * 1.16, .86, 3.86), (s * 1.16, .64, 3.78), (s * 1.16, .64, 3.40), (s * 1.16, .86, 3.34)], .026, 'dark', 7)
        # round arch over the first wheel
        A = [(1.00 + .0, Z[0] + .84)] + [(R + math.sin(a) * .86, Z[0] + math.cos(a) * .86) for a in [PI * q / 12 for q in range(2, 9)]]
        for p, q in zip(A, A[1:]): L = math.dist(p, q); k.box(.46, .05, L + .03, s * 1.03, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.01, rx=-math.atan2(q[0] - p[0], q[1] - p[1])); k.box(.10, .15, L + .05, s * 1.265, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.02, rx=-math.atan2(q[0] - p[0], q[1] - p[1]))  # its broad round lip
        k.box(.50, .05, .70, s * 1.03, 1.44, 1.72, b=.012)  # and the wing that joins it to the second wheel
        k.add([(s * u, y, z) for u in (.80, 1.235) for y, z in ((1.22, 3.34), (1.48, 2.90), (1.56, 2.44), (1.48, 2.00), (1.60, 1.96), (1.60, 3.34))], [(0, 1, 2, 3, 4, 5), (6, 7, 8, 9, 10, 11)] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], 'paint', .01)
        # square guards over the others: flat above, bent down at their ends
        for z in Z[1:]: k.box(.46, .045, .86, s * 1.02, 1.44, z, b=.012); [k.box(.46, .045, .36, s * 1.02, 1.36, z + q * .55, b=.012, rx=q * .50) for q in (-1, 1)]
        k.box(.36, .92, .70, s * 1.06, .98, -.31, b=.025); k.box(.02, .05, .72, s * 1.245, 1.37, -.31, 'dark', .003); k.box(.30, .50, .30, s * 1.06, .98, 1.62 - .02, 'dark', .02)
        # an unbroken row of bins along the left edge of the bed, a joint between every two; the right edge is flat
        if s > 0: k.box(.28, .44, 3.10, 1.10, 1.69, .05, b=.02); k.box(.32, .035, 3.14, 1.10, 1.92, .05, b=.01); [k.box(.02, .40, .05, 1.244, 1.69, 1.60 - i * .517, 'dark', .003) for i in range(1, 6)]
        else: k.box(.08, .12, 3.10, -1.20, 1.54, .05, b=.015)
        # stern: flap, box on the guard, lamp
        k.box(.44, .56, .03, s * 1.02, .94, -3.74, 'dark', .01, rx=.10); k.prism([(1.44, -3.30), (1.72, -3.36), (1.72, -3.60), (1.44, -3.72)], s * .80, s * 1.22, b=.02)
        k.box(.34, .22, .10, s * 1.02, 1.24, -3.93, b=.03); k.cyl(.075, .05, s * 1.02, 1.24, -3.99, 'z', 'red', 18, b=.01)
    # face: louvred grille between two plain panels, heavy bumper with twin lamps in its ends
    k.box(1.24, .72, .08, 0, 1.58, F + .01, b=.02); k.box(1.02, .52, .03, 0, 1.58, F + .040, 'dark', .005); [k.box(1.02, .075, .04, 0, 1.45 + i * .13, F + .058, b=.008) for i in range(3)]
    [k.box(.05, .66, .02, s * .66, 1.58, F + .004, 'dark', .003) for s in (-1, 1)]; [k.cyl(.05, .05, s * .84, 1.44, F + .03, 'z', 'rust', 14, b=.01) for s in (-1, 1)]; k.box(.40, .13, .02, -.90, 1.78, F + .012, 'log', .006)
    k.prism([(.82, F - .20), (.94, F + .17), (1.24, F + .17), (1.24, F - .10)], -1.24, 1.24, b=.03)
    for s in (-1, 1): k.box(.44, .20, .03, s * .92, 1.08, F + .172, 'dark', .02); [k.cyl(.082, .04, s * (.92 + q * .10), 1.08, F + .185, 'z', 'steel', 18, b=0) for q in (-1, 1)]; k.cyl(.07, .04, s * .34, 1.10, F + .17, 'z', 'dark', 16, b=0)
    k.box(.30, .17, .14, -.20, 1.00, F + .19, 'rust', .04)
    # roof: hatch with the gun rest before it, two loops to hold on to
    k.hatch(-.36, TOP, 3.06, .29, 0); k.cyl(.13, .20, -.04, TOP + .18, 3.46, 'z', n=22, b=.03); k.cyl(.105, .03, -.04, TOP + .18, 3.57, 'z', 'steel', 20, b=0); k.cyl(.04, .12, -.04, TOP + .04, 3.44, mt='dark', n=10); k.rod([(-.22, TOP, 3.52), (-.22, TOP + .30, 3.52), (-.16, TOP + .35, 3.52), (.08, TOP + .35, 3.52), (.14, TOP + .30, 3.52), (.14, TOP, 3.52)], .030, 'paint', 8); [k.rod([(x, TOP, 3.42), (x, TOP + .22, 3.32), (x, TOP + .22, 3.10), (x, TOP, 2.98)], .024, 'paint', 7) for x in (-.80,)]
    # behind the cab: the silencer upright on the left, on the right the air filter
    k.cyl(.165, .92, 1.02, 1.96, 1.88, n=26, mt='dark', b=.05); k.cyl(.065, .34, 1.02, 2.56, 1.88, mt='dark', n=16, b=.01); [k.cyl(.175, .045, 1.02, y, 1.88, mt='steel', n=26, b=.004) for y in (1.66, 2.24)]
    k.cyl(.19, .74, -1.00, 1.92, 1.88, n=26, b=.03); k.cyl(.23, .12, -1.00, 2.34, 1.88, n=26, b=.03); k.cyl(.20, .05, -1.00, 2.26, 1.88, mt='dark', n=24, b=0)
    k.box(1.44, .30, .58, 0, 2.50, 1.95, b=.02); k.add([(x, y, z) for x in (-.76, .76) for y, z in ((2.65, 2.30), (2.65, 1.62), (2.69, 1.72), (2.71, 2.30))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'paint', .01); k.box(.06, .24, .42, 0, 2.48, 1.85, 'dark', .005)  # two filter boxes under one hood on the rear wall
    # bed, and on it the rack: four rows of ten rockets, their noses to the rear
    k.box(2.30, .06, 5.50, 0, 1.46, -1.10, b=.01); k.box(1.90, .10, 1.70, 0, 1.54, .78, 'dark', .01)
    for i in range(10):
        for j in range(4):
            x, y = (i - 4.5) * .185, 1.68 + j * .185; k.cyl(.070, 2.10, x, y, .62, 'z', 'round', 14, b=.006); k.cyl(.070, .34, x, y, -.58, 'z', 'dark', 14, r2=.024, b=.004) if 0 else k.cyl(.026, .34, x, y, -.58, 'z', 'steel', 14, r2=.068, b=.004)
    for z in (1.58, .72, -.30): k.box(1.96, .035, .06, 0, 2.345, z, b=.01); [k.box(.05, .84, .06, s * .955, 1.94, z, b=.01) for s in (-1, 1)]; [k.box(1.90, .030, .05, 0, 1.772 + j * .185, z, b=.006) for j in range(3)]
    # stern of the frame: cross beam, tow hook, two spades' boxes
    k.box(2.00, .28, .14, 0, 1.16, -3.90, b=.03); k.prism([(1.02, -3.92), (.70, -4.02), (.70, -3.84), (1.02, -3.78)], -.55, .55, b=.02); k.box(.20, .18, .30, 0, 1.06, -4.08, 'dark', .04); [k.rod([(s * .88, .98, -3.97), (s * .88, .84, -4.02), (s * .42, .84, -4.02), (s * .42, .98, -3.97)], .022, 'dark', 7) for s in (-1, 1)]
    k.box(1.50, .20, .80, 0, 1.58, -3.42, b=.03); k.box(.60, .24, .30, .30, 1.76, -3.52, b=.03)
P = -2.88; N, M_, S_, TR, LO, B0, F0 = 10, 4, .158, .071, 2.20, -4.20, -1.20  # the launcher: where it turns; tubes across and up, their spacing, radius, lowest edge, both ends
def launcher(k):  # after BAHNA 136 (stern), Saumur 4 (raised) and a picture of one being laid: no legs under the lorry, a long angular box on the turntable, and on it a closed cradle, deepest at the breech
    k.part = 'foot'; k.cyl(.80, .05, 0, 1.51, P, n=36, mt='dark', b=.008); k.cyl(.74, .10, 0, 1.56, P, n=36, b=.02); k.prism([(1.58, P - .98), (1.78, P - .96), (1.84, P - .55), (1.82, P + .62), (1.58, P + .82)], -.47, .47, b=.03)
    k.box(.24, .30, .44, .60, 1.78, P - .30, b=.03); k.cyl(.14, .05, .76, 1.82, P - .24, 'x', 'dark', 20, b=.01); k.box(.12, .30, .13, .74, 2.02, P - .58, 'dark', .02); k.box(.20, .20, .40, -.58, 1.72, P - .1, b=.03)
    k.part = 'tur'; k.prism([(1.80, P - 1.20), (LO - .01, P - 1.26), (LO - .01, P + .86), (LO - .12, P + .86), (1.90, P - .30)], -.58, .58, b=.02); [k.prism([(1.77, P - 1.22), (LO, P - 1.28), (LO, P + .88), (LO - .15, P + .88), (1.87, P - .30)], s * .58, s * .64, b=.012) for s in (-1, 1)]; k.cyl(.10, 1.36, 0, 1.84, P - 1.0, 'x', 'dark', 20, b=.02)
    w, h = N * S_, M_ * S_
    for i in range(N):
        for j in range(M_):
            x, y = (i - (N - 1) / 2) * S_, LO + (j + .5) * S_
            if i in (0, N - 1) or j in (0, M_ - 1): k.cyl(TR, F0 - B0, x, y, (F0 + B0) / 2, 'z', n=14, b=0)
            else: k.cyl(TR, .30, x, y, F0 - .15, 'z', n=14, b=0)
            [k.cyl(.056, .012, x, y, z, 'z', 'dark', 14, b=0) for z in (F0 + .004, B0 - .004)]
    k.box(w - .14, h - .14, F0 - B0 - .24, 0, LO + h / 2, (F0 + B0) / 2, 'dark', .002)
    for z, d, o in ((F0 - .85, .16, .03), (B0 + .15, .36, .05)): [k.box(w + 2 * o, .045, d, 0, y, z, b=.012) for y in (LO + h + o - .02, LO - o + .02)]; [k.box(.045, h + 2 * o, d, s * (w / 2 + o - .02), LO + h / 2, z, b=.012) for s in (-1, 1)]  # one clamp near the front, the deep frame at the breech
    k.part = 'hull'
save('rm70a', lambda k: (body(k), launcher(k)), OUT)
