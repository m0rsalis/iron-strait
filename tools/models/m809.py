# The American five-ton lorry of the M809 family, after photographs and the drawings in its manual: the M813 with a cargo bed and the M820 with the box of a staff.
# The M816 wrecker of more.py takes its front and its cab from here.
# usage: Blender -b --factory-startup -noaudio -P m809.py -- <outDir>    writes m813.glb and m820.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
R = .555; AX = (2.5, -1.365, -2.735)  # 4.55 m from the front axle to the middle of the rear ones; the van of the M820 stands on a frame with 5.46 m
BZ = 3.52  # face of the bumper: the lorry without a winch, which carries it close to the grille. With one, the gap read as a bumper that had come loose
def pane(k, w, h, x, y, z, rx=0, ry=0, b=.05):  # glass in a raised frame; looks along z before it is turned
    m = k.at(x, y, z, rx, ry); k.box(w, h, .02, 0, 0, 0, 'glass', .003); [k.box(w + b * 2, b, .05, 0, q * (h / 2 + b / 2), 0, b=.01) for q in (-1, 1)]; [k.box(b, h, .05, q * (w / 2 + b / 2), 0, 0, b=.01) for q in (-1, 1)]; k.M = m
def chassis(k, AX=AX, X=(1.03, 1.17), W=.28, L0=-3.37):
    for s in (-1, 1): k.box(.12, .26, BZ - .12 - L0, s * .42, .86, (BZ - .12 + L0) / 2, 'dark', .015); k.wheel(s * X[0], R, AX[0], R, W, s); [k.wheel(s * X[1], R, z, R, W, s) for z in AX[1:]]  # the wheels only to stand on: the game puts its own in their place
    [k.cyl(.08, 1.9, 0, R, z, 'x', 'dark', 12) for z in AX]; [k.cyl(.22, .30, 0, R, z, 'z', 'dark', 18, b=.03) for z in AX]
    # bumper with its ends swept back, hooks, the cross member behind it
    k.prism([(.72, BZ - .09), (1.04, BZ - .09), (1.04, BZ), (.80, BZ), (.72, BZ - .02)], -.84, .84, b=.02); k.box(1.30, .22, .34, 0, .90, 3.28, b=.02)
    for s in (-1, 1):
        m = k.at(s * 1.01, .90, BZ - .075, 0, s * .17); k.box(.40, .28, .09, 0, 0, 0, b=.02); k.M = m; k.ring([(.075, -.02), (.075, .02), (.04, .02), (.04, -.02)], s * .52, 1.08, BZ - .03, 'dark', 16, 'x')
        # bonnet side with its louvres, wing: flat on top, sloping down in front and behind, rolled edge
        P = [(.98, 3.22), (1.25, 3.02), (1.33, 2.86), (1.33, 2.02), (1.20, 1.86), (.80, 1.66)]
        for p, q in zip(P, P[1:]): L = math.dist(p, q); an = math.atan2(p[0] - q[0], p[1] - q[1]); k.box(.50, .035, L + .02, s * .97, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.008, rx=-an); k.box(.03, .09, L + .015, s * 1.215, (p[0] + q[0]) / 2 - .03, (p[1] + q[1]) / 2, b=.008, rx=-an)
        k.cyl(.065, .12, s * 1.06, 1.40, 2.90, 'z', 'dark', 14, b=.01); k.cyl(.055, .02, s * 1.06, 1.40, 2.965, 'z', 'orange', 12, b=0); k.box(.12, .04, .12, s * 1.06, 1.345, 2.88, 'dark', .01)
        k.box(.02, .30, .86, s * .765, 1.52, 2.44, 'dark', .003); [k.box(.05, .30, .045, s * .775, 1.52, 2.08 + i * .12, b=.01, ry=s * .3) for i in range(7)]
        # step, fuel tank and battery box under the cab, straps round the tank
        k.box(.30, .05, .90, s * 1.02, .74, 1.20, 'dark', .012); k.box(.24, .05, .50, s * 1.06, .50, 1.20, 'dark', .012)
        if s > 0: k.box(.44, .44, .98, 1.00, .84, .12, b=.06); [k.box(.46, .46, .05, 1.00, .84, .12 + q * .28, 'dark', .05) for q in (-1, 1)]; k.cyl(.06, .05, 1.06, 1.08, .36, mt='dark', n=14)
        else: k.locker(.42, .46, .62, -1.00, .84, .28, -1, 2); k.cyl(.16, .50, -.98, .84, -.28, 'z', 'dark', 18, b=.04)
def front(k):
    # bonnet: a board crowned in the middle, seams along it, the face with seven bars between the lamps
    k.loft([(1.02, 3.26, .70), (1.62, 3.28, .71), (1.72, 3.20, .70), (1.89, 1.74, .76), (1.02, 1.74, .76)], b=.05); a = math.atan2(.17, 1.46); m = k.at(0, 1.805, 2.47, a); k.box(.30, .035, 1.40, 0, .012, 0, b=.014); [k.box(.022, .016, 1.40, q * .52, .004, 0, 'dark', .002) for q in (-1, 1)]; [k.box(.10, .05, .16, q * .66, -.01, .2, 'dark', .015) for q in (-1, 1)]; k.M = m
    k.box(.66, .54, .03, 0, 1.33, 3.285, 'dark', .004); [k.box(.050, .56, .07, -.33 + i * .165, 1.33, 3.30, b=.012) for i in range(5)]; [k.box(.72, .06, .07, 0, y, 3.30, b=.012) for y in (1.05, 1.62)]; k.rod([(-.70, 1.66, 3.34), (-.70, 1.08, 3.36), (-.62, 1.02, 3.36), (.62, 1.02, 3.36), (.70, 1.08, 3.36), (.70, 1.66, 3.34)], .024, 'paint', 8)
    for s in (-1, 1): k.cyl(.135, .09, s * .53, 1.47, 3.31, 'z', n=24, b=.016); k.cyl(.108, .02, s * .53, 1.47, 3.362, 'z', 'white', 22, b=0); k.cyl(.065, .07, s * .53, 1.21, 3.30, 'z', 'dark', 14, b=.01)
    # cowl, cab: doors with handle and seam, two panes in front, ribbed roof with a drip rail
    w = .98; k.loft([(.92, 1.76, w), (1.84, 1.76, w), (1.90, 1.70, w), (1.90, .68, w), (.92, .68, w)], b=.03); k.loft([(1.88, 1.70, .93), (2.50, 1.48, .88), (2.60, 1.40, .84), (2.63, .80, .84), (2.55, .68, .88), (1.88, .68, .93)], b=.045)
    k.box(1.74, .03, .88, 0, 2.63, 1.06, b=.014); [k.box(1.66, .035, .05, 0, 2.655, 1.06 + q * .30, b=.012) for q in (-1, 0, 1)]
    rk = -math.atan2(.22, .62); [pane(k, .72, .40, s * .435, 2.17, 1.625, rk) for s in (-1, 1)]; k.box(1.72, .05, .12, 0, 2.47, 1.60, b=.014, rx=.2); [k.box(.03, .26, .02, s * .40, 2.13, 1.68, 'dark', .004, rx=rk, rz=.5) for s in (-1, 1)]
    for s in (-1, 1):
        pane(k, .62, .42, s * .925, 2.16, 1.10, 0, s * PI / 2); k.box(.03, .88, .82, s * .985, 1.42, 1.16, b=.018); k.box(.016, .90, .025, s * .995, 1.42, .73, 'dark', .003); k.box(.05, .04, .15, s * 1.01, 1.72, .90, 'dark', .01); [k.box(.05, .10, .05, s * 1.0, y, 1.59, 'dark', .01) for y in (1.16, 1.68)]
        k.rod([(s * .98, 1.72, 1.66), (s * 1.24, 1.84, 1.72), (s * 1.24, 2.34, 1.72), (s * .92, 2.42, 1.60)], .018, 'dark', 7); k.box(.19, .34, .03, s * 1.24, 2.10, 1.70, 'dark', .012)
    k.box(.86, .30, .03, 0, 2.20, .665, 'glass', .01)
    # drum of the air cleaner on the left wing, the exhaust standing on the right
    k.box(.20, .20, .30, .96, 1.42, 2.28, 'dark', .02); k.cyl(.225, .60, .98, 1.72, 2.28, 'z', n=30, b=.035); [k.cyl(.235, .05, .98, 1.72, 2.28 + q, 'z', 'dark', 30, b=.01) for q in (-.17, .17)]; k.rod([(.98, 1.72, 2.02), (.94, 1.80, 1.88), (.70, 1.78, 1.84)], .07, 'dark', 12)
    k.cyl(.065, 1.0, -1.06, 1.72, 1.86, mt='dark', n=14); k.cyl(.10, .74, -1.06, 1.94, 1.86, mt='dark', n=16, b=.014); [k.cyl(.108, .03, -1.06, y, 1.86, n=16, b=.004) for y in (1.62, 1.94, 2.26)]; k.rod([(-1.06, 2.30, 1.86), (-1.06, 2.78, 1.86), (-1.06, 2.90, 1.78), (-1.06, 2.93, 1.68)], .06, 'dark', 12)
def m813(k):
    o = k.M.copy(); k.M = o @ Matrix.Translation((0, 0, .145)); chassis(k, L0=-4.05); front(k); z0, z1 = -4.14, .14; L = z1 - z0; zm = (z0 + z1) / 2
    k.box(2.20, .11, L, 0, 1.285, zm, b=.014); [k.box(2.10, .12, .08, 0, 1.17, z0 + .25 + i * .72, 'dark', .01) for i in range(6)]
    for s in (-1, 1):
        k.box(.05, .42, L, s * 1.10, 1.51, zm, b=.012); [k.box(.09, .06, L, s * 1.105, y, zm, b=.014) for y in (1.34, 1.72)]
        for i in range(6): k.box(.07, 1.06, .09, s * 1.14, 1.84, z0 + .22 + i * (L - .44) / 5, b=.012)
        [k.box(.05, .19, L - .12, s * 1.095, y, zm, b=.012) for y in (1.95, 2.26)]  # two broad boards: three or more run into a weave at this size
        k.box(.46, .34, .03, s * 1.02, .82, -3.46, 'dark', .006); k.box(.14, .10, .05, s * .86, 1.12, z0 - .01, 'red', .012); k.box(.10, .10, .08, s * .42, .86, z0 + .04, 'dark', .02); k.box(.07, .40, .06, s * .98, 1.52, z0 - .015, 'dark', .012)
    k.box(2.24, .42, .05, 0, 1.51, z0 - .005, b=.012); k.box(2.24, .06, .07, 0, 1.72, z0, b=.014); k.box(2.20, .48, .05, 0, 1.53, z1, b=.012); [k.box(2.16, .19, .05, 0, y, z1, b=.012) for y in (1.95, 2.26)]; [k.box(.07, 1.06, .08, x, 1.84, z1 + .02, b=.012) for x in (-1.02, -.36, .36, 1.02)]
    k.box(.16, .14, .12, 0, .86, z0 + .02, 'dark', .02); k.box(.10, .90, .08, .30, 1.30, .22, 'dark', .012); k.M = o  # and the arm that holds the spare wheel upright behind the cab (real.js)
def m820(k):  # the van: a plain box 5.2 m long behind a gap, with a high nose of its own width over the cab. After the drawings of the M820 and the M934, which carries the same box
    m = k.M.copy(); k.M = m @ Matrix.Translation((0, 0, .565)); chassis(k, (2.5, -2.275, -3.645), L0=-4.90); front(k)
    z0, z1, y0, y1, w, n = -4.97, .22, 1.30, 3.40, 1.22, 1.16; zm = (z0 + z1) / 2; L = z1 - z0
    k.box(w * 2, y1 - y0, L, 0, (y0 + y1) / 2, zm, b=.035); k.box(1.9, .16, L - .1, 0, 1.20, zm, 'dark', .01)
    k.prism([(2.72, z1 - .02), (y1, z1 - .02), (y1, n), (2.86, n), (2.72, n - .16)], -w, w, b=.030)  # the nose
    k.box(1.50, .40, .03, 0, 3.10, n + .012, 'dark', .004); k.box(1.42, .32, .05, 0, 3.10, n + .025, b=.016); [k.rod([(q * .56, 2.98, n + .05), (q * .56, 2.98, n + .11), (q * .56, 3.22, n + .11), (q * .56, 3.22, n + .05)], .020, 'dark', 7) for q in (-1, 1)]
    for s in (-1, 1):
        x = s * (w + .004); k.box(.03, .05, L - .10, x, y0 + .06, zm, b=.012); k.box(.03, .20, .46, x, 3.12, .72, 'dark', .004); [k.box(.05, .035, .48, x + s * .01, 3.05 + i * .14, .72, b=.010) for i in (0, 1)]  # openings of the cooler
        [k.box(.025, y1 - y0 - .12, .035, x, (y0 + y1) / 2, q, 'dark', .003) for q in (z1 - .16, z0 + .14)]  # the joints of the wall that slides out
        for z in (-3.60, -2.60, -1.60, -.60): k.box(.02, .44, .56, x, 2.82, z, 'glass', .004); [k.box(.045, .05, .64, x + s * .006, 2.82 + q * .24, z, b=.012) for q in (-1, 1)]; [k.box(.045, .50, .05, x + s * .006, 2.82, z + q * .30, b=.012) for q in (-1, 1)]
        k.box(.02, 1.72, .84, x, 2.22, -4.34, 'dark', .003); k.box(.045, 1.66, .78, x + s * .006, 2.22, -4.34, b=.014); k.box(.05, .16, .06, x + s * .03, 2.10, -4.05, 'dark', .012)  # the door of the side
        k.locker(.34, .40, 1.05, s * .98, 1.02, -.62, s, 2); k.box(.46, .34, .03, s * 1.02, .80, -4.40, 'dark', .006); k.box(.14, .10, .05, s * .96, 1.20, z0 - .01, 'red', .012); k.box(.10, .10, .05, s * 1.02, 3.28, z0 - .015, 'red', .012)
    # roof: bare sheet with a seam and a rim, one vent; it is what one sees of this lorry, so nothing is laid on it that the drawings do not show
    [k.box(.06, .035, z1 - z0 + .9, s * (w - .04), y1 + .006, (z0 + n) / 2, b=.012) for s in (-1, 1)]; k.box(w * 2 - .14, .03, .05, 0, y1 + .004, z1 - .05, b=.010); k.cyl(.20, .10, .62, y1 + .05, -1.1, n=24, b=.03)
    # back: double door with two panes, steps folded up under it
    k.box(1.50, 1.80, .03, 0, 2.30, z0 - .006, 'dark', .003); [k.box(.71, 1.72, .05, q * .37, 2.30, z0 - .016, b=.016) for q in (-1, 1)]; [pane(k, .36, .36, q * .37, 2.80, z0 - .04, 0, PI) for q in (-1, 1)]; [k.box(.05, .24, .05, q * .10, 2.14, z0 - .05, 'dark', .012) for q in (-1, 1)]; k.box(1.10, .06, .30, 0, 1.12, z0 - .05, 'dark', .014); k.M = m
if __name__ == '__main__':
    OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
    for n, f in (('m813', m813), ('m820', m820)): save(n, f, OUT)
