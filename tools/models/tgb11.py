# The Tgb 11 (Volvo C303): a tall box on portal axles, windscreen in two leaning panes, a door behind the cab. Built from photographs and the known measures (4.35 m long, 1.90 wide, 2.17 high; axles 2.36 m apart). The tyres are not here: src/render/tyres.js puts turning ones in.
# usage: Blender -b --factory-startup -noaudio -P tgb11.py -- <outDir>    writes tgb11a.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
AX = 1.18; W = .95; BELT = 1.36; ROOF = 2.16; LEAN = .085 / (ROOF - BELT); A = math.atan(LEAN)
wall = lambda y: W - max(0, y - BELT) * LEAN
def hull(k):
    # under the floor: a dark box so that nobody looks through, axles high over the hubs, springs
    k.box(1.10, .46, 3.95, 0, .92, -.05, 'dark', .02); k.box(.16, .16, 3.7, -.36, .70, 0, 'dark', .02); k.box(.16, .16, 3.7, .36, .70, 0, 'dark', .02)
    for z in (AX, -AX):
        k.cyl(.06, 1.30, 0, .66, z, 'x', 'dark', 12); k.cyl(.17, .24, .10, .68, z, 'x', 'dark', 18, b=.05)
        for s in (-1, 1): k.box(.16, .36, .22, s * .62, .56, z, 'dark', .05); k.box(.08, .06, .92, s * .50, .60, z, 'dark', .01)
    # lower body with round arches, upper body leaning in, windscreen and nose
    arc = lambda c: [(.46 + .62 * math.sin(a), c + .62 * math.cos(a)) for a in [(.55 + i * (PI - 1.10) / 10) for i in range(11)]]
    F = arc(AX); R = arc(-AX); P = [(.74, 2.02), (1.26, 2.10), (BELT + .02, 2.04), (BELT + .02, -2.10), (.80, -2.10)] + [(.78, R[-1][1])] + R[::-1] + [(.74, R[0][1]), (.74, F[-1][1])] + F[::-1] + [(.74, F[0][1])]
    for s in (-1, 1): k.prism(P, s * .55, s * W, b=.014)
    k.prism([(.74, 2.02), (1.26, 2.10), (BELT + .02, 2.04), (BELT + .02, 1.6), (.74, 1.6)], -.56, .56, b=.014); k.box(1.12, .62, .08, 0, 1.07, -2.06, b=.012)
    k.loft([(BELT, 2.04, W), (BELT + .10, 1.92, W - .01), (ROOF - .05, 1.56, W - .08), (ROOF, 1.46, W - .12), (ROOF + .02, -1.96, W - .12), (ROOF - .04, -2.07, W - .09), (BELT, -2.10, W)], b=.03)
    # gutter round the roof
    for s in (-1, 1): k.box(.035, .035, 3.50, s * (W - .075), ROOF - .035, -.26, b=.01)
    def side(s, y, z, w, h, mt, t=.014, b=.002, out=.004): m = k.at(s * (wall(y) + out), y, z, 0, 0, s * A if y > BELT else 0); k.box(t, h, w, 0, 0, 0, mt, b); k.M = m
    def leaf(s, z0, z1, y0, y1):  # a door: dark joint all round, handle, two hinges
        for z in (z0, z1): side(s, (BELT + y1) / 2, z, .045, y1 - BELT, 'dark'); side(s, (BELT + y0) / 2, z, .045, BELT - y0, 'dark')
        side(s, y1, (z0 + z1) / 2, abs(z1 - z0), .045, 'dark'); side(s, y0, (z0 + z1) / 2, abs(z1 - z0), .045, 'dark')
        side(s, 1.30, min(z0, z1) + .12, .16, .05, 'dark', .05, .012); [side(s, y, max(z0, z1) + .02, .09, .06, 'paint', .05, .012) for y in (1.02, 1.32)]
    def pane(s, z, w, y0, y1): y = (y0 + y1) / 2; side(s, y, z, w + .10, y1 - y0 + .10, 'dark', .016, .002, .006); side(s, y, z, w, y1 - y0, 'glass', .016, .002, .014)
    for s in (-1, 1):
        leaf(s, 1.44, .58, 1.10, 2.06); pane(s, 1.06, .58, 1.52, 1.96); pane(s, .40, .15, 1.52, 1.96); pane(s, -.28, .58, 1.52, 1.96)
        if s < 0: leaf(s, .08, -.66, .84, 2.06)
        # ribs pressed into the sides, rubbing strip, steps, flaps behind the wheels
        [side(s, y, -1.42, .96, .05, 'paint', .034, .012) for y in (1.58, 1.76, 1.94)]; side(s, 1.22, -1.42, .96, .07, 'dark', .034, .01)
        k.box(.24, .035, .62, s * .86, .62, .10, 'dark', .01); [k.box(.30, .40, .03, s * .80, .62, z, 'dark', .006) for z in (.48, -1.92)]
        # round arches: a lip over each wheel
        for c in (AX, -AX): q = [(.46 + .64 * math.sin(a), c + .64 * math.cos(a)) for a in [(.60 + i * (PI - 1.20) / 10) for i in range(11)]] + [(.46 + .59 * math.sin(a), c + .59 * math.cos(a)) for a in [(PI - .60 - i * (PI - 1.20) / 10) for i in range(11)]]; k.prism(q, s * (W - .02), s * (W + .045), 'dark', .008)
        # windscreen in two panes, each with a wiper; mirrors on arms
        y = 1.76; z = 1.92 - (y - 1.46) * (.36 / .65); m = k.at(s * .425, y, z + .02, -math.atan(.36 / .65)); k.box(.84, .66, .016, 0, 0, 0, 'dark', .003); k.box(.74, .55, .016, 0, 0, .010, 'glass', .003); k.rod([(-.10, -.27, .03), (.14, .12, .03)], .012, 'dark', 6); k.M = m
        k.rod([(s * .94, 1.50, 1.62), (s * 1.12, 1.56, 1.70), (s * 1.12, 1.86, 1.70)], .016, 'dark', 6); k.box(.16, .28, .05, s * 1.12, 1.74, 1.72, 'dark', .02)
        # lamps of the nose, indicators, hooks
        k.cyl(.125, .05, s * .68, 1.10, 2.085, 'z', 'dark', 24, b=.01); k.cyl(.095, .03, s * .68, 1.10, 2.115, 'z', 'glass', 22, b=0); k.box(.16, .07, .05, s * .82, .90, 2.06, 'orange', .01); k.box(.10, .13, .12, s * .46, .64, 2.20, 'dark', .02)
        k.box(.12, .22, .06, s * .82, .98, -2.13, 'red', .012); k.box(.30, .14, .14, s * .78, .66, -2.16, b=.02)
    # grille, bumper with the winch plate
    k.box(.84, .36, .03, 0, 1.10, 2.085, 'dark', .004); [k.box(.80, .045, .05, 0, .97 + i * .09, 2.10, b=.008, rx=-.3) for i in range(4)]; k.box(1.86, .20, .13, 0, .70, 2.16, b=.025); k.box(.60, .025, .30, 0, .78, 2.14, 'dark', .006)
    # roof: ring of the gunner, a lid before and behind it, ribs, rack rails
    k.cyl(.50, .03, 0, ROOF + .02, -.10, mt='dark', n=42, b=0); k.cyl(.45, .09, 0, ROOF + .05, -.10, n=42, b=.02); k.cyl(.36, .02, 0, ROOF + .10, -.10, mt='dark', n=36, b=0)
    for z, d in ((.88, .56), (-1.02, .56)): k.box(1.30, .016, d + .08, 0, ROOF + .018, z, 'dark', .002); k.box(1.22, .05, d, 0, ROOF + .035, z, b=.015); [k.box(.06, .05, .12, q, ROOF + .06, z - d / 2, 'dark', .01) for q in (-.4, .4)]
    for s in (-1, 1): k.rod([(s * .70, ROOF + .02, -1.42), (s * .70, ROOF + .13, -1.46), (s * .70, ROOF + .13, -1.90), (s * .70, ROOF + .02, -1.94)], .02, 'dark', 7)
    k.cyl(.10, .08, .62, ROOF + .05, .42, n=18, b=.025)
    # stern: big lid with a window, spare wheel on the right, can on the left, tow hitch
    k.box(1.52, .05, .02, 0, 2.02, -2.10, 'dark', .002); k.box(1.52, .05, .02, 0, BELT + .02, -2.115, 'dark', .002); [k.box(.05, .66, .02, s * .76, 1.70, -2.108, 'dark', .002) for s in (-1, 1)]; k.box(.92, .40, .03, .16, 1.74, -2.10, 'dark', .004); k.box(.82, .30, .03, .16, 1.74, -2.108, 'glass', .003)
    k.ring([(.40, -.10), (.43, -.05), (.43, .05), (.40, .10), (.25, .10), (.25, -.10)], -.42, 1.28, -2.24, 'dark', 30, 'z'); k.cyl(.25, .10, -.42, 1.28, -2.26, 'z', n=24, b=.02); k.cyl(.07, .05, -.42, 1.28, -2.33, 'z', 'dark', 12); k.jerry(.48, 1.16, -2.22); k.box(1.80, .14, .12, 0, .72, -2.16, b=.02); k.box(.16, .14, .16, 0, .60, -2.20, 'dark', .03)
    k.cyl(.05, .12, -.74, ROOF + .05, -1.78, mt='dark', n=10, b=0)
save('tgb11a', hull, OUT)
