# The Ural-375, after photographs and the drawings of its family: the chassis of the Grad and the lorry with the K-375 box that serves as staff vehicle. Nose and cab are shared.
# usage: Blender -b --factory-startup -noaudio -P ural.py -- <outDir>    writes ural_grad.glb and ural_staff.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *; from m809 import pane
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
def chassis(k, A, R, X, L0, B=(3.66, 5.11)):  # A: front axle; B: how far the other two stand behind it
    Z = (A, A - B[0], A - B[1])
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
    k.box(.80, .30, .03, 0, 2.38, -1.60, 'glass', .01); k.cyl(.07, .60, -1.02, 1.86, -.40, n=14); k.cyl(.125, .17, -1.02, 2.22, -.40, n=20, b=.03)  # the air filter stands on the right mudguard, beside the windscreen
    k.M = M0
BACK = .15  # the rear axles of the Grad stand 3.525 and 4.925 m behind the front one; everything over them was laid out for 3.66 and 5.11 and moves with them
def grad(k):
    A, R = 2.49, .63; chassis(k, A, R, 1.05, -3.55, (3.525, 4.925)); front(k, A)
    # behind the cab, after a photograph from above in Ethiopia and one from the side in Padikovo: a long locker with a ribbed front on each side, between them pipes on a low rack; the tank hangs under the left one
    k.box(1.9, .06, 1.15, 0, 1.22, .10, b=.01)
    for s in (-1, 1): k.box(.56, .38, 1.0, s * .98, 1.43, .14, b=.025); k.box(.60, .05, 1.04, s * .98, 1.62, .14, b=.012); [k.box(.03, .22, .07, s * 1.27, 1.42, .14 + q, b=.01) for q in (-.36, -.12, .12, .36)]
    k.box(1.10, .10, .56, 0, 1.30, -.18, 'dark', .01); [k.cyl(.065, 1.12, 0, 1.42, -.38 + i * .17, 'x', n=14, b=.01) for i in range(3)]; [k.box(.07, .22, .60, x, 1.40, -.18, b=.012) for x in (-.40, .40)]
    k.box(.50, .50, 1.08, 1.02, .93, .24, b=.11); [k.box(.53, .53, .06, 1.02, .93, .24 + q, 'dark', .10) for q in (-.30, .30)]; k.locker(.44, .44, .72, -1.02, .94, .24, -1, 2)
    m = k.at(0, 0, BACK)
    # floor of the launcher; guards over the rear wheels, smooth on top and ribbed where they bend down behind; between them a plate that slopes down to the box at the end of the frame, with its buffers and the hook
    k.box(1.50, .09, 2.95, 0, 1.215, -1.88, b=.014)
    for s in (-1, 1):
        for j, (p, q) in enumerate((((1.02, -.52), (1.36, -.74)), ((1.36, -.74), (1.36, -3.02)), ((1.36, -3.02), (1.00, -3.42)))):
            L = math.dist(p, q); an = math.atan2(q[0] - p[0], p[1] - q[1]); y, z = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2; k.box(.56, .04, L + .02, s * 1.02, y, z, b=.01, rx=an); j == 2 and [k.box(.07, .04, L, s * (.84 + i * .18), y + .03, z, b=.012, rx=an) for i in range(3)]
        k.box(.035, .11, 2.30, s * 1.30, 1.32, -1.88, b=.01); k.box(.46, .32, .03, s * 1.02, .84, -3.44, 'dark', .006); k.box(.20, .12, .06, s * 1.00, .99, -3.47, 'red', .012)
        k.box(.16, .18, .14, s * .36, .97, -3.78, 'dark', .02)
    k.prism([(1.25, -3.10), (1.12, -3.56), (.84, -3.66), (.80, -3.30)], -.72, .72, b=.02); k.box(.98, .28, .20, 0, .97, -3.66, b=.03); k.box(.20, .18, .16, 0, .93, -3.80, 'dark', .03)
    k.M = m
P, N, M_, S_, TR = -1.9, 10, 4, .158, .071  # the launcher: where it turns; tubes across and up, their spacing and radius
HY, HZ, REST = 1.70, P - .98, .17  # the hinge of the cradle, and how far its front stands up on the road: muzzles at 3.1 m, breech at 2.6
def launcher(k):  # after photographs from the side on a rail wagon and firing, from in front in Lesany, from behind in Szczecin: no legs under the lorry, a turntable with a broad ridged gear house and two round-topped boxes before it, a cradle as broad as the tubes and hollow underneath, an arm with the aiming gear out to the left rear
    m0 = k.at(0, 0, BACK); k.part = 'foot'; k.cyl(.80, .05, 0, 1.28, P, n=36, mt='dark', b=.008); k.cyl(.76, .12, 0, 1.35, P, n=36, b=.02)
    k.along([(-.65, 1.40), (.65, 1.40), (.65, 1.64), (.36, 1.86), (-.36, 1.86), (-.65, 1.64)], P - .78, P + .34, b=.02); k.box(.60, .04, .05, 0, 1.87, P - .1, b=.01)
    [k.box(.50, .42, .32, x, 1.60, P + .54, b=.11) for x in (-.36, .36)]; k.box(1.20, .07, .56, 0, 1.39, P + .58, b=.012); k.box(.15, .44, .13, 0, 1.60, P + .80, b=.02)
    for s in (-1, 1): k.prism([(1.38, P - 1.14), (1.82, P - 1.12), (1.82, P - .86), (1.58, P - .58), (1.38, P - .58)], s * .66 - .05, s * .66 + .05, b=.02)
    k.cyl(.12, 1.05, 0, 1.50, P - 1.12, 'x', n=20, b=.03); k.rod([(-.30, 1.50, P - 1.16), (-.34, 1.44, P - 1.42), (-.62, 1.52, P - 1.34)], .05, 'pack', 10)
    k.rod([(.72, 1.64, P - .90), (.94, 1.64, P - 1.06), (.94, 1.62, P - 1.66)], .065, 'paint', 12); k.cyl(.15, .05, .94, 1.62, P - 1.72, 'z', 'dark', 20, b=.01); k.box(.13, .30, .16, .94, 1.46, P - 1.36, b=.02); k.box(.14, .12, .22, .94, 1.76, P - 1.30, 'dark', .02)
    k.part = 'tur'; w, h = N * S_, M_ * S_; LO, B0, F0 = .28, -.36, 2.72; m = k.at(0, HY, HZ, -REST)  # from here on seen from the hinge
    for s in (-1, 1): k.prism([(-.13, -.16), (LO, -.34), (LO, 1.90), (.05, 1.90), (.05, 1.45), (-.13, .24)], s * .755 - .035, s * .755 + .035, b=.012); k.cyl(.13, .12, s * .80, 0, 0, 'x', n=20, b=.02); k.cyl(.07, .16, s * .80, 0, 0, 'x', 'dark', 16, b=.005)
    k.box(w, .24, .12, 0, LO - .12, 1.84, b=.018); k.box(w - .1, .03, 2.1, 0, LO - .02, .78, 'dark', .004); k.along([(-.17, .06), (.17, .06), (.08, -.24), (-.08, -.24)], 1.79, 1.89, b=.012)
    for i in range(N):
        for j in range(M_):
            x, y = (i - (N - 1) / 2) * S_, LO + (j + .5) * S_
            if i in (0, N - 1) or j in (0, M_ - 1): k.cyl(TR, F0 - B0, x, y, (F0 + B0) / 2, 'z', n=14, b=0)
            else: k.cyl(TR, .30, x, y, F0 - .15, 'z', n=14, b=0)
            [k.cyl(.058, .012, x, y, z, 'z', 'dark', 14, b=0) for z in (F0 + .004, B0 - .004)]
    k.box(w - .14, h - .14, F0 - B0 - .24, 0, LO + h / 2, (F0 + B0) / 2, 'dark', .002)
    for z, d, o in ((F0 - .92, .08, .03), (B0 + .17, .38, .05)): [k.box(w + 2 * o, .045, d, 0, y, z, b=.012) for y in (LO + h + o - .02, LO - o + .02)]; [k.box(.045, h + 2 * o, d, s * (w / 2 + o - .02), LO + h / 2, z, b=.012) for s in (-1, 1)]  # the clamp, and the frame at the breech
    k.M = m0; k.part = 'hull'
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
for n, f in (('ural_grad', lambda k: (grad(k), launcher(k))), ('ural_staff', staff)): save(n, f, OUT)
