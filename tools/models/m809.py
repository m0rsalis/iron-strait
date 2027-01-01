# The American five-ton lorry of the M809 family, after photographs and the drawings in its manual: the M813 with a cargo bed and the M820 with the box of a staff.
# The M816 wrecker of more.py takes its front and its cab from here.
# usage: Blender -b --factory-startup -noaudio -P m809.py -- <outDir>    writes m813.glb and m820.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
R = .555; AX = (2.5, -.845, -2.155)
def pane(k, w, h, x, y, z, rx=0, ry=0, b=.05):  # glass in a raised frame; looks along z before it is turned
    m = k.at(x, y, z, rx, ry); k.box(w, h, .02, 0, 0, 0, 'glass', .003); [k.box(w + b * 2, b, .05, 0, q * (h / 2 + b / 2), 0, b=.01) for q in (-1, 1)]; [k.box(b, h, .05, q * (w / 2 + b / 2), 0, 0, b=.01) for q in (-1, 1)]; k.M = m
def chassis(k, AX=AX, X=(1.03, 1.17), W=.28, L0=-3.37):
    for s in (-1, 1): k.box(.12, .26, 3.13 - L0, s * .42, .86, (3.13 + L0) / 2, 'dark', .015); k.wheel(s * X[0], R, AX[0], R, W, s); [k.wheel(s * X[1], R, z, R, W, s) for z in AX[1:]]  # the wheels only to stand on: the game puts its own in their place
    [k.cyl(.08, 1.9, 0, R, z, 'x', 'dark', 12) for z in AX]; [k.cyl(.22, .30, 0, R, z, 'z', 'dark', 18, b=.03) for z in AX]
    # bumper with its ends swept back, hooks, winch behind it
    k.prism([(.74, 3.36), (1.04, 3.36), (1.04, 3.45), (.74, 3.45)], -.80, .80, b=.02); k.box(.90, .24, .26, 0, .96, 3.24, 'dark', .04)
    for s in (-1, 1):
        m = k.at(s * 1.00, .89, 3.345, 0, s * .36); k.box(.46, .30, .09, 0, 0, 0, b=.02); k.M = m; k.box(.10, .10, .07, s * .46, .89, 3.455, 'dark', .02)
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
    k.box(.84, .52, .03, 0, 1.33, 3.28, 'dark', .004); [k.box(.042, .54, .06, -.39 + i * .13, 1.33, 3.30, b=.01) for i in range(7)]; [k.box(.90, .05, .06, 0, y, 3.30, b=.01) for y in (1.05, 1.60)]
    for s in (-1, 1): k.cyl(.115, .08, s * .575, 1.43, 3.30, 'z', n=22, b=.02); k.cyl(.092, .02, s * .575, 1.43, 3.345, 'z', 'glass', 20, b=0); k.cyl(.06, .06, s * .575, 1.20, 3.30, 'z', 'dark', 14, b=.01)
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
    chassis(k); front(k); z0, z1 = -3.46, .62; L = z1 - z0; zm = (z0 + z1) / 2
    k.box(2.20, .11, L, 0, 1.285, zm, b=.014); [k.box(2.10, .12, .08, 0, 1.17, z0 + .25 + i * .72, 'dark', .01) for i in range(6)]
    for s in (-1, 1):
        k.box(.05, .42, L, s * 1.10, 1.51, zm, b=.012); [k.box(.09, .06, L, s * 1.105, y, zm, b=.014) for y in (1.34, 1.72)]
        for i in range(7): k.box(.07, .84, .09, s * 1.14, 1.72, z0 + .20 + i * (L - .40) / 6, b=.012)
        [k.box(.045, .11, L - .12, s * 1.095, y, zm, 'wood', .008) for y in (1.88, 2.05)]
        k.box(.46, .34, .03, s * 1.02, .82, -2.86, 'dark', .006); k.box(.14, .10, .05, s * .86, 1.12, -3.47, 'red', .012); k.box(.10, .10, .08, s * .42, .86, -3.42, 'dark', .02); k.box(.07, .40, .06, s * .98, 1.52, -3.475, 'dark', .012)
    k.box(2.24, .42, .05, 0, 1.51, z0 - .005, b=.012); k.box(2.24, .06, .07, 0, 1.72, z0, b=.014); k.box(2.20, .62, .05, 0, 1.64, z1, b=.012); [k.box(2.10, .11, .045, 0, y, z1, 'wood', .008) for y in (2.03,)]; [k.box(.07, .84, .08, x, 1.72, z1 + .02, b=.012) for x in (-1.02, -.36, .36, 1.02)]
    k.box(.16, .14, .12, 0, .86, -3.44, 'dark', .02)
def m820(k):
    m = k.M.copy(); k.M = Matrix.Translation((0, 0, -.012)) @ Matrix.Scale(1.084, 4); chassis(k); front(k)
    z0, z1, y0, y1, w = -3.44, .56, 1.24, 3.06, 1.12; zm = (z0 + z1) / 2; L = z1 - z0
    k.box(w * 2, y1 - y0, L, 0, (y0 + y1) / 2, zm, b=.03); k.box(1.9, .14, L - .1, 0, 1.15, zm, 'dark', .01)
    # the nose of the box reaches out over the cab and holds the air conditioning
    k.box(1.86, .36, .74, 0, 2.87, z1 + .34, b=.035); [k.box(.62, .22, .02, q * .44, 2.87, z1 + .715, 'dark', .003) for q in (-1, 1)]; [k.box(.64, .03, .05, q * .44, 2.79 + i * .08, z1 + .725, b=.006, rx=.4) for q in (-1, 1) for i in range(3)]
    for s in (-1, 1):
        x = s * w
        # side that slides out: its frame, ribs below the windows, hinges and latches; four small windows high up with their lids
        k.box(.05, .07, L, x, y1 - .04, zm, b=.014); k.box(.06, .07, L, x, y0 + .04, zm, b=.014); [k.box(.05, y1 - y0, .08, x, (y0 + y1) / 2, q, b=.014) for q in (z0 + .04, z1 - .04)]; k.box(.022, y1 - y0 - .14, .03, x + s * .004, (y0 + y1) / 2, z0 + .98, 'dark', .003); k.box(.022, y1 - y0 - .14, .03, x + s * .004, (y0 + y1) / 2, z0 + .22, 'dark', .003)
        [k.box(.04, .05, L - .24, x, 1.46 + i * .20, zm, b=.012) for i in range(4)]
        for z in (-2.84, -1.86, -.98, -.10): pane(k, .44, .34, x + s * .012, 2.44, z, 0, s * PI / 2); k.box(.14, .03, .54, x + s * .07, 2.68, z, b=.008, rz=-s * .5)
        k.box(.05, .05, .16, x + s * .03, 2.00, z0 + .88, 'dark', .01); [k.box(.05, .12, .08, x + s * .012, 1.34, z, 'dark', .012) for z in (-2.0, -1.0, 0)]
        k.locker(.30, .36, .80, s * .98, 1.02, -.18 if s < 0 else -.42, s, 2) if s < 0 else None; k.box(.46, .34, .03, s * 1.02, .80, -2.86, 'dark', .006); k.box(.14, .10, .05, s * .90, 1.12, -3.44, 'red', .012)
    # roof: rim, joints of the sheets, two mushroom vents, lids, a walkway, folded mast and rolled net on their rests
    T_ = y1; [k.box(.07, .05, L, s * (w - .03), T_ + .015, zm, b=.014) for s in (-1, 1)]; [k.box(w * 2, .05, .07, 0, T_ + .015, q, b=.014) for q in (z0 + .035, z1 - .035)]; [k.box(w * 2 - .16, .014, .03, 0, T_ + .006, z, 'dark', .002) for z in (-2.45, -1.45, -.45)]
    for z in (-2.95, -.02): k.cyl(.24, .03, -.52, T_ + .01, z, mt='dark', n=28, b=0); k.cyl(.17, .10, -.52, T_ + .05, z, mt='dark', n=20, b=0); k.cyl(.23, .05, -.52, T_ + .12, z, n=28, b=.02)
    k.box(.84, .016, .84, .44, T_ + .006, -1.95, 'dark', .002); k.box(.76, .06, .76, .44, T_ + .03, -1.95, b=.018); k.box(.05, .04, .30, .44, T_ + .08, -1.95, 'dark', .01)
    k.box(.60, .016, .60, .50, T_ + .006, -.02, 'dark', .002); k.box(.52, .12, .52, .50, T_ + .06, -.02, b=.02); [k.box(.42, .02, .04, .50, T_ + .125, -.02 + (i - 1) * .13, 'dark', .003) for i in range(3)]
    for z in (-2.7, -1.4): k.box(.26, .05, .05, -.92, T_ + .03, z, 'dark', .01)
    k.rod([(-.86, T_ + .10, -2.95), (-.86, T_ + .10, -.55)], .045, 'dark', 10); k.rod([(-.97, T_ + .09, -2.85), (-.97, T_ + .09, -.75)], .035, 'steel', 10)
    k.cyl(.15, 1.18, .40, T_ + .16, -2.98, 'x', 'pack', 18, b=.05); [k.cyl(.158, .05, .40 + q, T_ + .16, -2.98, 'x', 'dark', 18, b=.01) for q in (-.38, 0, .38)]
    [k.cyl(.07, .10, s * .98, T_ + .05, -3.20, mt='dark', n=14, b=.01) for s in (-1, 1)]
    # back: double door with a lamp over it, ladder folded up beside it
    k.box(1.30, 1.62, .03, 0, 2.10, z0 - .01, b=.012); k.box(.025, 1.60, .02, 0, 2.10, z0 - .03, 'dark', .003); [pane(k, .30, .26, q * .33, 2.54, z0 - .025, 0, PI) for q in (-1, 1)]; [k.box(.04, .22, .04, q * .08, 2.0, z0 - .045, 'dark', .01) for q in (-1, 1)]; k.box(.16, .08, .06, 0, 2.99, z0 - .03, 'orange', .015)
    [k.rod([(-.94 + q * .13, 1.30, z0 - .05), (-.94 + q * .13, 2.95, z0 - .05)], .02, 'dark', 7) for q in (-1, 1)]; [k.box(.24, .03, .03, -.94, 1.42 + i * .24, z0 - .05, 'dark', .006) for i in range(7)]; k.M = m
if __name__ == '__main__':
    OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
    for n, f in (('m813', m813), ('m820', m820)): save(n, f, OUT)
