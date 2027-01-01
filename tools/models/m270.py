# The M270 rocket launcher, after photographs (from the front, both sides and behind) and its published measures: 6.97 m long, 2.97 m wide, 2.59 m high
# with the launcher down. The free scan of it was a quarter too wide and too tall for its length.
# usage: Blender -b --factory-startup -noaudio -P m270.py -- <outDir>    writes m270.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -1.50  # the launcher turns here
WZ = [2.10 - i * .84 for i in range(6)]; WY, WR, TX = .345, .305, 1.20
DECK = 1.14; ENG = 2.02  # the flat deck over the tracks, the roof over the engine
def plate(k, x, y, z, w, d, rx=0, h=.045, grip=0):  # a cover with its dark joint
    m = k.at(x, y, z, rx); k.box(w + .09, .020, d + .09, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.012)
    if grip: k.rod([(-.12, h, 0), (-.12, h + .06, 0), (.12, h + .06, 0), (.12, h, 0)], .018, 'dark', 6)
    k.M = m
def well(k, w, d, h=.13):  # a cooling opening: a heavy raised frame around a mesh, which from the height of the camera is one dark, even floor. One broad bar across: anything finer is narrower than two points of the screen and breaks up into a pattern
    k.box(w - .10, .02, d - .10, 0, .012, 0, 'dark', .002)
    for q in (-1, 1): k.box(w, h, .12, 0, h / 2, q * (d / 2 - .06), b=.016); k.box(.12, h, d - .20, q * (w / 2 - .06), h / 2, 0, b=.016)
    k.box(w - .20, .06, .13, 0, .05, 0, b=.014)
def hull(k):
    k.prism([(.44, -3.05), (.72, -3.36), (1.06, -3.40), (1.06, 3.20), (.92, 3.36), (.46, 2.66)], -.92, .92, b=.02)
    # the flat deck, as wide as the whole vehicle, with a low apron over the tracks
    k.box(2.97, .09, 6.72, 0, DECK - .045, -.10, b=.014)
    for s in (-1, 1):
        k.box(.045, .20, 6.50, s * 1.465, .985, -.14, b=.010); [k.box(.05, .20, .03, s * 1.468, .985, z, 'dark', .004) for z in (-2.2, -.9, .4, 1.7)]
        k.prism([(1.05, 3.20), (1.14, 3.26), (.92, 3.50), (.66, 3.58), (.64, 3.54), (.88, 3.44)], s * .95, s * 1.45, b=.010); k.prism([(1.05, -3.42), (1.10, -3.46), (.80, -3.56), (.78, -3.52)], s * .95, s * 1.45, b=.008)
        # running gear: six double wheels with gaps between them, toothed wheel in front, plain one behind, two small rollers on top
        for z in WZ:
            for q in (-1, 1): k.ring([(WR, -.085), (WR, .085), (WR - .055, .09), (WR - .055, -.09)], s * TX + q * .12, WY, z, 'rubber', 30)
            k.ring([(WR - .05, -.03), (WR - .05, .19), (.21, .13), (.10, .15), (.10, -.03)], s * TX if s > 0 else s * TX, WY, z, n=30) if s > 0 else k.ring([(WR - .05, .03), (WR - .05, -.19), (.21, -.13), (.10, -.15), (.10, .03)], s * TX, WY, z, n=30)
            k.cyl(.085, .10, s * (TX + .17), WY, z, 'x', n=14, b=.02); k.box(.10, .11, .42, s * .98, .47, z + .15, 'dark', .02, rx=.35)
        sp = (2.90, .70, .285); idl = (-2.92, .62, .27)
        for q in (-1, 1):
            c = s * TX + q * .17; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.11, .03), (.11, -.03)], c, sp[1], sp[0]); [k.box(.04, .08, .065, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * 2 * PI / 11 for i in range(11)]]
            k.ring([(idl[2], -.06), (idl[2], .06), (.08, .05), (.08, -.05)], s * TX + q * .12, idl[1], idl[0], n=28)
        k.cyl(.13, .44, s * TX, sp[1], sp[0], 'x', n=18, b=.03); k.cyl(.10, .40, s * TX, idl[1], idl[0], 'x', n=16, b=.03)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .025, -PI / 2, -PI / 2 + .50, 4); ar(sp[0], sp[1], sp[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 22): t = i / 22; P.append((1.01 + (.92 - 1.01) * t - .07 * math.sin(t * PI) ** .40, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .025, -PI / 2 - .48, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .53, .153)
        # lamps in a cage at the corner of the cab, tow hooks, rear lamps, a locker on the deck behind the engine
        k.box(.34, .26, .10, s * 1.02, 1.42, 3.245, b=.014); [k.lamp(s * 1.02 + q * .085, 1.43, 3.30, .072) for q in (-1, 1)]; k.box(.10, .16, .12, s * .55, .86, 3.36, b=.02); k.rod([(s * .55, .80, 3.40), (s * .55, .78, 3.54), (s * .55, .92, 3.54)], .028, 'dark'); k.box(.16, .12, .05, s * 1.22, 1.00, -3.49, 'red', .010)
    # the cab across the front: a steep face below, leaning windscreens above, flat roof; its sides lean in a little
    k.loft([(DECK, 3.24, 1.27), (1.66, 3.20, 1.27), (2.50, 2.74, 1.17), (2.56, 2.66, 1.16), (2.56, 1.98, 1.16), (DECK, 1.94, 1.27)], b=.022)
    a = math.atan2(3.20 - 2.74, 2.50 - 1.66); m = k.at(0, 2.085, 2.98, -a)
    # three windscreens behind armoured shutters: broad slats with black slits between them, a heavy frame between the three
    for x in (-.76, 0, .76): k.box(.70, .74, .02, x, .01, -.012, 'dark', .004); [k.box(.68, .135, .045, x, y, .030, b=.012) for y in (-.235, .02, .275)]
    [k.box(.075, .80, .08, x, 0, .02, b=.012) for x in (-1.14, -.38, .38, 1.14)]; k.M = m
    k.box(1.30, .30, .05, 0, 1.38, 3.235, b=.012); k.box(.44, .16, .02, 0, 1.40, 3.265, 'dark', .004); k.box(2.50, .05, .10, 0, 1.68, 3.225, 'dark', .01)
    # doors: joint, window with its frame, step
    for s in (-1, 1):
        m = k.at(s * 1.225, 1.84, 2.36, 0, 0, s * .070); k.box(.03, 1.18, .88, 0, 0, 0, 'dark', .004); k.box(.07, 1.10, .80, s * .006, 0, 0, b=.016); k.box(.08, .40, .54, s * .008, .28, .02, 'dark', .008); k.box(.09, .33, .46, s * .008, .28, .02, 'glass', .006); k.box(.05, .05, .18, s * .055, -.08, -.26, 'dark', .008); k.M = m
        k.rod([(s * 1.18, 2.42, 2.78), (s * 1.42, 2.42, 2.94), (s * 1.42, 2.10, 2.94)], .020, 'dark', 6); k.box(.05, .26, .16, s * 1.42, 2.22, 2.95, 'dark', .012)
    # roof: the hatch with its machine gun ring left, a flat cover right, two aerial feet at the back
    k.cyl(.40, .03, .50, 2.575, 2.30, mt='dark', n=32, b=0); k.cyl(.36, .10, .50, 2.60, 2.30, n=32, b=.016); k.cyl(.27, .05, .50, 2.66, 2.30, n=28, b=.014); k.box(.055, .05, .20, .60, 2.70, 2.28, 'dark', .01)
    plate(k, -.52, 2.56, 2.32, .84, .50, 0, .04); [k.cyl(.055, .12, x, 2.60, 2.04, mt='dark', n=12, b=.01) for x in (-1.0, 1.0)]
    # engine behind the cab: a lower house with two big cooling openings on top, filler caps, louvres in its flank
    k.loft([(DECK, 1.96, 1.24), (ENG, 1.96, 1.20), (ENG, .74, 1.20), (DECK, .66, 1.24)], b=.018)
    for x in (-.59, .59): m = k.at(x, ENG, 1.35); well(k, 1.12, 1.12); k.M = m
    for s in (-1, 1):
        m = k.at(s * 1.235, 1.58, 1.30, 0, 0, s * .045); k.box(.025, .66, .98, 0, 0, 0, 'dark', .004); k.box(.05, .58, .90, s * .008, 0, 0, b=.014); k.box(.06, .24, .50, s * .012, .08, .08, 'dark', .004); [k.box(.07, .05, .48, s * .020, y, .08, b=.008, rz=s * .5) for y in (0, .15)]; k.M = m
        k.cyl(.09, .05, s * 1.36, DECK + .02, .40, n=16, b=.01); k.box(.16, .24, .46, s * 1.35, DECK + .12, 1.10, b=.016)
    # deck behind: the turntable, and dark plates where the launcher rests
    k.cyl(1.02, .10, 0, DECK + .04, TZ, n=48, b=.016); k.cyl(1.10, .03, 0, DECK + .012, TZ, mt='dark', n=48, b=0); [k.box(.30, .03, 1.2, x, DECK + .012, -.15, 'dark', .004) for x in (-1.1, 1.1)]
    k.box(1.60, .30, .05, 0, .92, -3.41, b=.014); k.box(.20, .18, .14, 0, .72, -3.42, b=.02)
W, Y0, Y1, Z0, Z1 = 1.455, 1.235, 2.59, -3.46, .60  # the armoured box of the launcher
def pods(k, z, q):  # the two pods of six tubes at one end of the box, each tube closed by its pale round cover, as on a loaded launcher. q: 1 looks forward, -1 back
    for s in (-1, 1):
        x = s * .70; k.box(1.16, .86, .05, x, 2.03, z, b=.010); k.box(1.09, .79, .012, x, 2.03, z + q * .027, 'dark', .002)
        for i in (-1, 0, 1):
            for j in (-1, 1): X, Y = x + i * .362, 2.03 + j * .195; k.cyl(.158, .016, X, Y, z + q * .040, 'z', 'round', 26, b=0)
    k.box(.10, .90, .09, 0, 2.03, z + q * .01, b=.012)
def launcher(k):
    k.part = 'tur'; k.cyl(.94, .10, 0, DECK + .12, TZ, n=44, b=.016)
    # walls, roof and floor of the box, open at both ends
    for s in (-1, 1): k.box(.07, Y1 - Y0, Z1 - Z0, s * (W - .035), (Y0 + Y1) / 2, (Z0 + Z1) / 2, b=.014)
    k.box(2 * W - .06, .07, Z1 - Z0, 0, Y1 - .035, (Z0 + Z1) / 2, b=.014); k.box(2 * W - .10, .10, Z1 - Z0 - .30, 0, Y0 + .06, (Z0 + Z1) / 2, b=.014); k.box(2 * W - .2, .9, 2.4, 0, 1.95, (Z0 + Z1) / 2, 'dark', .01)
    pods(k, Z1 - .05, 1); pods(k, Z0 + .05, -1)
    # below the pods: cross beams over a dark hollow
    for z, q in ((Z1 - .05, 1), (Z0 + .05, -1)): k.box(2 * W - .18, .30, .04, 0, 1.44, z - q * .05, 'dark', .004); k.box(2 * W - .18, .09, .07, 0, 1.555, z, b=.010); [k.box(.10, .30, .08, x, 1.42, z, b=.012) for x in (-.9, 0, .9)]
    # roof: one joint along the middle, two across, the long channels at its edges in which the hoists run, their heads at the front
    k.box(.05, .012, Z1 - Z0 - .1, 0, Y1 + .002, (Z0 + Z1) / 2, 'dark', 0); [k.box(2.2, .012, .05, 0, Y1 + .002, z, 'dark', 0) for z in (-.55, -2.35)]
    for s in (-1, 1):
        k.box(.20, .014, 3.70, s * 1.22, Y1 + .003, -1.42, 'dark', 0); k.box(.115, .055, 3.60, s * 1.22, Y1 + .018, -1.42, b=.012); k.box(.20, .15, .26, s * 1.22, Y1 - .02, Z1 + .02, b=.018); [k.box(.15, .05, .10, s * 1.22, Y1 + .045, z, 'dark', .01) for z in (-2.9, -1.4, .1)]
        # flanks: one long plain plate with welds, the scorched vent near the front, two lifting eyes
        [k.box(.012, Y1 - Y0 - .08, .035, s * (W + .002), (Y0 + Y1) / 2, z, 'dark', 0) for z in (-.95, -2.45)]
        k.box(.020, .50, .62, s * (W + .004), 1.98, -.14, 'dark', .003); [k.box(.05, .085, .54, s * (W + .012), 1.98 + y, -.14, 'rust', .008) for y in (-.155, 0, .155)]
        k.box(.05, .09, Z1 - Z0 - .1, s * (W + .006), Y0 + .09, (Z0 + Z1) / 2, b=.010)
    k.part = 'hull'
save('m270', lambda k: (hull(k), launcher(k)), OUT)
