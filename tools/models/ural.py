# The Ural-375, after photographs and the drawings of its family: the chassis of the Grad and the lorry with the K-375 box that serves as staff vehicle. Nose and cab are shared.
# usage: Blender -b --factory-startup -noaudio -P ural.py -- <outDir>    writes ural_grad.glb and ural_staff.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *; from m809 import pane
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
def chassis(k, A, R, X, L0):  # A: front axle; the other two stand 3.66 and 5.11 m behind it
    Z = (A, A - 3.66, A - 5.11)
    for s in (-1, 1): k.box(.13, .27, A + 1.05 - L0, s * .43, .96, (A + 1.05 + L0) / 2, 'dark', .015); [k.wheel(s * X, R, z, R, .40, s) for z in Z]
    [k.cyl(.09, 1.9, 0, R, z, 'x', 'dark', 12) for z in Z]; [k.cyl(.25, .32, 0, R, z, 'z', 'dark', 18, b=.03) for z in Z]
def front(k, A):  # everything from the back of the cab to the bumper, measured from the front axle
    M0 = k.M.copy(); k.M = M0 @ Matrix.Translation((0, 0, A))
    # bonnet: narrow at the face and as wide as the cab behind, crowned, with a raised middle and a row of slots along each flank
    k.loft([(1.10, 1.10, .53), (1.66, 1.12, .54), (1.80, 1.00, .50), (1.98, .20, .68), (2.10, -.52, .86), (1.10, -.52, .90), (1.10, .3, .70)], b=.045)
    a = math.atan2(.27, 1.48); m = k.at(0, 1.975, .26, a); k.box(.50, .04, 1.30, 0, .01, 0, b=.016); [k.box(.022, .016, 1.34, q * .29, .012, 0, 'dark', .002) for q in (-1, 1)]; k.M = m
    k.box(.98, .50, .03, 0, 1.38, 1.125, 'dark', .004); [k.box(.05, .50, .07, -.45 + i * .10, 1.38, 1.14, b=.012) for i in range(10)]; [k.box(1.06, .06, .08, 0, y, 1.14, b=.014) for y in (1.11, 1.65)]
    for s in (-1, 1):
        m = k.at(s * .69, 1.77, .20, a, -s * .17); [k.box(.03, .09, .13, 0, 0, -.52 + i * .19, 'dark', .006) for i in range(6)]; k.box(.03, .03, 1.24, s * .006, .075, -.04, b=.008); k.M = m
        # mudguard: flat on top with its edge turned down, sloping to the step behind; the lamp sits in a hood between guard and grille
        P = [(1.24, 1.14), (1.55, 1.00), (1.57, -.28), (1.34, -.52), (.90, -.84)]
        for p, q in zip(P, P[1:]): L = math.dist(p, q); an = math.atan2(p[0] - q[0], p[1] - q[1]); k.box(.66, .04, L + .025, s * 1.00, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.01, rx=-an); k.box(.035, .13, L + .02, s * 1.32, (p[0] + q[0]) / 2 - .05, (p[1] + q[1]) / 2, b=.01, rx=-an)
        k.box(.34, .30, .42, s * .74, 1.43, .92, b=.05); k.cyl(.125, .05, s * .76, 1.43, 1.135, 'z', n=22, b=.014); k.cyl(.10, .03, s * .76, 1.43, 1.155, 'z', 'glass', 20, b=0)
        k.cyl(.055, .09, s * 1.16, 1.62, .90, 'z', 'dark', 14, b=.01); k.cyl(.045, .02, s * 1.16, 1.62, .95, 'z', 'orange', 12, b=0)
        k.box(.34, .05, .66, s * 1.12, .86, -1.10, 'dark', .012); k.box(.12, .18, .12, s * .55, .92, 1.34, 'dark', .03)
    k.box(2.46, .25, .14, 0, 1.06, 1.27, b=.03); k.box(2.48, .03, .15, 0, 1.06, 1.275, 'dark', .004); k.box(.46, .12, .012, .36, 1.12, 1.345, 'white', .003)
    # cab: doors, two panes, roof with its visor and three lamps, mirrors
    w = 1.0; k.loft([(1.08, -.50, w), (2.10, -.50, w), (2.12, -.60, w), (2.12, -1.60, w), (1.08, -1.60, w)], b=.035); k.loft([(2.08, -.54, .97), (2.62, -.80, .90), (2.74, -.92, .84), (2.77, -1.40, .84), (2.68, -1.58, .89), (2.08, -1.60, .97)], b=.05)
    k.box(1.60, .03, .60, 0, 2.765, -1.18, b=.014); [k.box(.05, .035, .56, q * .42, 2.785, -1.18, b=.012) for q in (-1, 0, 1)]; k.box(1.60, .04, .16, 0, 2.68, -.74, b=.014, rx=.22); [k.cyl(.045, .06, q * .30, 2.80, -.90, mt='orange', n=12, b=.014) for q in (-1, 0, 1)]
    rk = -math.atan2(.26, .54); [pane(k, .74, .36, q * .45, 2.345, -.635, rk) for q in (-1, 1)]; [k.box(.03, .24, .02, q * .42, 2.30, -.585, 'dark', .004, rx=rk, rz=.5) for q in (-1, 1)]
    for s in (-1, 1):
        pane(k, .58, .40, s * .945, 2.36, -1.06, 0, s * PI / 2); k.box(.035, .92, .82, s * 1.005, 1.62, -1.08, b=.018); [k.box(.016, .94, .028, s * 1.01, 1.62, z, 'dark', .003) for z in (-.655, -1.505)]; k.box(.05, .045, .16, s * 1.035, 1.90, -1.36, 'dark', .01)
        k.rod([(s * 1.0, 1.96, -.60), (s * 1.27, 2.06, -.54), (s * 1.27, 2.46, -.54), (s * .94, 2.56, -.70)], .018, 'dark', 7); k.box(.19, .32, .035, s * 1.27, 2.26, -.56, 'dark', .012)
    k.box(.80, .30, .03, 0, 2.38, -1.60, 'glass', .01); k.cyl(.06, .92, -.78, 2.20, -1.72, mt='dark', n=12); k.cyl(.10, .50, -.78, 2.24, -1.72, mt='dark', n=16, b=.014)
    k.M = M0
def grad(k):
    A, R = 2.49, .63; chassis(k, A, R, 1.05, -3.70); front(k, A)
    # floor of the launcher, ribbed guards over the rear wheels that bend down behind, frame at the stern with its lamps, tanks under the floor
    k.box(1.50, .09, 2.95, 0, 1.215, -1.88, b=.014)
    for s in (-1, 1):
        for (p, q) in (((1.02, -.36), (1.36, -.62)), ((1.36, -.62), (1.36, -3.02)), ((1.36, -3.02), (1.00, -3.42))):
            L = math.dist(p, q); an = math.atan2(q[0] - p[0], p[1] - q[1]); y, z = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2; k.box(.56, .04, L + .02, s * 1.02, y, z, b=.01, rx=an); [k.box(.05, .035, L, s * (.82 + i * .135), y + .03, z, b=.012, rx=an) for i in range(4)]
        k.box(.035, .11, 2.44, s * 1.30, 1.32, -1.82, b=.01); k.box(.46, .32, .03, s * 1.02, .84, -3.44, 'dark', .006); k.box(.17, .11, .06, s * .84, 1.02, -3.74, 'red', .012)
        k.box(.13, .16, .40, s * .43, 1.02, -3.58, 'dark', .02); k.box(.10, .50, .10, s * .78, .78, -3.62, 'dark', .02)
    k.box(2.10, .16, .12, 0, 1.02, -3.68, b=.03); k.box(.20, .18, .14, 0, .92, -3.76, 'dark', .03)
    k.cyl(.27, .78, 1.02, .94, .30, 'z', n=26, b=.05); [k.cyl(.28, .05, 1.02, .94, .30 + q, 'z', 'dark', 26, b=.01) for q in (-.22, .22)]; k.locker(.44, .44, .72, -1.02, .94, .30, -1, 2)
def staff(k):
    A, R = 2.75, .615; chassis(k, A, R, 1.05, -4.0); front(k, A)
    z0, z1, y0, y1, y2, w = -4.10, .46, 1.34, 2.86, 3.20, 1.22; zm = (z0 + z1) / 2; L = z1 - z0; k.box(1.9, .18, L - .1, 0, 1.24, zm, 'dark', .01)
    # the box: upright walls, roof edges that slope, rounded; cut away over the wheels
    for s in (-1, 1): k.box(.42, .36, 1.30, s * 1.0, 1.50, z1 - .65, b=.03); k.box(.42, .36, .46, s * 1.0, 1.50, z0 + .23, b=.03); k.box(.30, .32, L - 1.7, s * .84, 1.48, zm - .4, 'dark', .01)
    k.box(w * 2, y1 - 1.66, L, 0, (y1 + 1.66) / 2, zm, b=.03); q = .30; k.prism([(y1 - .04, z0), (y1 - .04, z1), (y1, z1), (y2, z1 - .10), (y2, z0 + .10), (y1, z0)], -w + q, w - q, b=.02)
    for s in (-1, 1):
        sl = math.atan2(y2 - y1, q); m = k.at(s * (w - q / 2), (y1 + y2) / 2, zm, 0, 0, -s * sl); k.box(math.hypot(q, y2 - y1) + .02, .05, L - .04, 0, -.02, 0, b=.014)
        for z in (-1.55, .05, 1.50): k.box(.30, .03, .60, 0, .012, z, 'dark', .004); k.box(.22, .04, .52, 0, .016, z, 'glass', .006)
        k.M = m; x = s * w
        [k.box(.03, .05, L, x, y, zm, b=.012) for y in (y1 - .02, 2.02, 1.68)]; [k.box(.026, 1.16, .05, x, 2.26, z, b=.01) for z in (z0 + .03, -2.62, -1.02, z1 - .03)]
        for z in (-3.38, -1.82, -.32): pane(k, .56, .38, x + s * .014, 2.44, z, 0, s * PI / 2); k.box(.09, .035, .62, x + s * .05, 2.71, z, b=.008, rz=-s * .5)
        k.locker(.34, .40, .74, s * 1.00, 1.02, .02, s, 2); k.box(.46, .32, .03, s * 1.02, .84, -3.14, 'dark', .006); k.box(.17, .11, .06, s * .96, 1.26, z0 - .01, 'red', .012)
    # roof: joints, walkway, three vents, folded mast on its rests
    [k.box((w - q) * 2, .016, .03, 0, y2 + .004, z, 'dark', .002) for z in (-2.62, -1.02)]
    for z in (-3.55, -2.0, -.30): k.cyl(.23, .02, .04, y2 + .01, z, mt='dark', n=26, b=0); k.cyl(.15, .12, .04, y2 + .06, z, mt='dark', n=18, b=0); k.cyl(.22, .06, .04, y2 + .14, z, n=26, b=.022)
    [k.box(.24, .07, .06, -.66, y2 + .035, z, 'dark', .01) for z in (-3.4, -1.9, -.4)]; k.rod([(-.60, y2 + .11, -3.75), (-.60, y2 + .11, .10)], .05, 'dark', 10); k.rod([(-.73, y2 + .10, -3.55), (-.73, y2 + .10, -1.2)], .04, 'steel', 10)
    # before the box: filter and heater high up, spare wheel carrier and ladder; behind: door, lamp, steps
    k.box(1.10, .36, .30, 0, 2.98, z1 + .15, b=.035); [k.box(.42, .22, .02, q_ * .26, 2.98, z1 + .305, 'dark', .003) for q_ in (-1, 1)]; k.cyl(.15, .34, .70, 2.96, z1 + .17, 'x', n=20, b=.03); k.box(.60, .50, .24, .30, 1.66, z1 + .13, 'dark', .03)
    k.box(.96, 1.56, .02, 0, 2.16, z0 - .005, 'dark', .003); k.box(.88, 1.48, .05, 0, 2.16, z0 - .02, b=.018); pane(k, .40, .32, 0, 2.56, z0 - .045, 0, PI); k.box(.05, .20, .06, .34, 2.06, z0 - .06, 'dark', .01); k.box(.20, .09, .08, 0, 3.02, z0 - .01, 'orange', .015)
    for s in (-1, 1): k.box(.05, .86, .05, s * .24, .98, z0 - .06, 'dark', .01); pane(k, .26, .30, s * .82, 2.48, z0 - .01, 0, PI)
    [k.box(.50, .04, .12, 0, y, z0 - .07, 'dark', .01) for y in (.62, .90, 1.18)]
for n, f in (('ural_grad', grad), ('ural_staff', staff)): save(n, f, OUT)
