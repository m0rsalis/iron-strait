# The M270 rocket launcher of the 1980s, after photographs (Wikimedia Commons: "M270 MLRS 058 05" to "09" for front, side and rear, "MLRS (52089433155)" from behind and above,
# "IDF-M270-MLRS--ZE-white" for the raised launcher and the right flank) and its published measures: 6.97 m long, 2.97 m wide, 2.59 m high
# with the launcher down. The free scan of it was a quarter too wide and too tall for its length.
# usage: Blender -b --factory-startup -noaudio -P m270.py -- <outDir>    writes m270.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -1.50  # the launcher turns here
WZ = [2.10 - i * .84 for i in range(6)]; WY, WR, TX = .375, .340, 1.20
DECK = 1.14; ENG = 2.00  # the flat deck over the tracks, the roof over the engine
CAB = 1.72  # the back wall of the cab
def plate(k, x, y, z, w, d, rx=0, h=.045, grip=0):  # a cover with its dark joint
    m = k.at(x, y, z, rx); k.box(w + .09, .020, d + .09, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.012)
    if grip: k.rod([(-.12, h, 0), (-.12, h + .06, 0), (.12, h + .06, 0), (.12, h, 0)], .018, 'dark', 6)
    k.M = m
def hull(k):
    k.prism([(.44, -3.05), (.72, -3.36), (1.06, -3.40), (1.06, 3.20), (.92, 3.36), (.46, 2.66)], -.92, .92, b=.02)
    # the flat deck, as wide as the whole vehicle, with a narrow edge: nothing hides the wheels or the run of the track above them
    k.box(2.97, .09, 6.72, 0, DECK - .045, -.10, b=.014)
    for s in (-1, 1):
        k.box(.045, .11, 6.50, s * 1.465, 1.04, -.14, b=.010)
        k.box(.50, .42, .03, s * 1.20, .87, 3.285, 'dark', .008, rx=-.10); k.box(.50, .34, .03, s * 1.20, .90, -3.475, 'dark', .008, rx=.10)
        # running gear: six double wheels with gaps between them, toothed wheel in front, plain one behind, two small rollers on top
        for z in WZ:
            for q in (-1, 1): k.ring([(WR, -.085), (WR, .085), (WR - .095, .10), (WR - .095, -.10)], s * TX + q * .165, WY, z, 'rubber', 30)
            k.ring([(WR - .09, -.03), (WR - .09, .255), (.06, .255), (.06, -.03)], s * TX if s > 0 else s * TX, WY, z, n=30) if s > 0 else k.ring([(WR - .09, .03), (WR - .09, -.255), (.06, -.255), (.06, .03)], s * TX, WY, z, n=30)
            k.cyl(.085, .09, s * (TX + .235), WY, z, 'x', 'dark', n=18, b=.01); k.box(.10, .11, .42, s * .98, .47, z + .15, 'dark', .02, rx=.35)
        sp = (2.90, .70, .285); idl = (-2.92, .62, .27)
        for q in (-1, 1):
            c = s * TX + q * .17; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.11, .03), (.11, -.03)], c, sp[1], sp[0]); [k.box(.04, .08, .065, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * 2 * PI / 11 for i in range(11)]]
            k.ring([(idl[2], -.06), (idl[2], .06), (.08, .05), (.08, -.05)], s * TX + q * .12, idl[1], idl[0], n=28)
        k.cyl(.13, .44, s * TX, sp[1], sp[0], 'x', n=18, b=.03); k.cyl(.10, .40, s * TX, idl[1], idl[0], 'x', n=16, b=.03)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .025, -PI / 2, -PI / 2 + .50, 4); ar(sp[0], sp[1], sp[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 22): t = i / 22; P.append((1.01 + (.92 - 1.01) * t - .07 * math.sin(t * PI) ** .40, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .025, -PI / 2 - .48, -PI / 2, 3); P.append(P[0]); k.belt(s * (TX - .02), P, .50, .153)
        # tow hooks on the nose, set back under the ledge; rear lamps
        k.box(.10, .16, .10, s * .55, .80, 3.20, b=.02); k.rod([(s * .55, .76, 3.22), (s * .55, .72, 3.30), (s * .55, .84, 3.32)], .026, 'dark'); k.box(.16, .12, .05, s * 1.22, 1.00, -3.47, 'red', .010)
    # the cab: one long slope from the ledge to the roof. Its upper two fifths are three shutters, each in a frame of its own; below them one plain plate with the lamps in its corners
    k.loft([(DECK, 3.24, 1.27), (1.24, 3.24, 1.27), (2.50, 2.56, 1.17), (2.56, 2.49, 1.16), (2.56, CAB, 1.16), (DECK, CAB - .04, 1.27)], b=.022)
    k.box(2.97, .10, .16, 0, DECK + .005, 3.24, b=.014)
    a = math.atan2(3.24 - 2.56, 2.50 - 1.24); at = lambda q: (2.50 - q * math.cos(a), 2.56 + q * math.sin(a))  # q metres down the slope from the edge of the roof
    y, z = at(.38); m = k.at(0, y, z, -a)
    for x in (-.735, 0, .735):
        k.box(.68, .64, .04, x, 0, .006, b=.010); k.box(.50, .48, .02, x, 0, .022, 'dark', .002); [k.box(w, h, .05, x + a, b_, .036, b=.010) for w, h, a, b_ in ((.68, .09, 0, .28), (.68, .09, 0, -.28), (.10, .64, .29, 0), (.10, .64, -.29, 0))]; [k.box(.50, .10, .03, x, q, .032, b=.004) for q in (-.085, .085)]
    k.M = m; y, z = at(1.09); m = k.at(0, y, z, -a)
    for s in (-1, 1):
        k.box(.50, .24, .04, s * .88, 0, .006, 'dark', .006); k.box(.54, .035, .07, s * .88, .135, .02, b=.008)
        k.cyl(.090, .03, s * .74, 0, .030, 'z', 'steel', 20, b=0); k.cyl(.090, .03, s * .93, 0, .030, 'z', 'steel', 20, b=0); k.box(.09, .14, .03, s * 1.07, 0, .030, 'orange', .006)
    k.box(.22, .10, .05, 0, .24, .01, b=.010); k.M = m
    # doors: joint, window with its frame, step; a flat mirror on a stout arm
    for s in (-1, 1):
        m = k.at(s * 1.225, 1.84, 2.16, 0, 0, s * .070); k.box(.03, 1.18, .80, 0, 0, 0, 'dark', .004); k.box(.07, 1.10, .72, s * .006, 0, 0, b=.016); k.box(.08, .40, .50, s * .008, .28, .0, 'dark', .008); k.box(.09, .33, .42, s * .008, .28, .0, 'glass', .006); k.box(.05, .05, .18, s * .055, -.08, -.22, 'dark', .008); k.M = m
        k.box(.20, .06, .06, s * 1.28, 2.16, 2.66, b=.010); k.box(.20, .30, .05, s * 1.385, 2.16, 2.66, b=.012)
    # roof: the hatch on the right, where its gunner stands, a flat cover left
    k.cyl(.38, .03, -.52, 2.575, 2.10, mt='dark', n=32, b=0); k.cyl(.34, .10, -.52, 2.60, 2.10, n=32, b=.016); k.cyl(.25, .05, -.52, 2.66, 2.10, n=28, b=.014); k.box(.055, .05, .20, -.62, 2.70, 2.08, 'dark', .01)
    plate(k, .54, 2.56, 2.10, .84, .54, 0, .04)
    # the engine behind the cab: a low block with a plain lid (no photograph looks down on it), two doors in its left flank; in the right one the tall upright grille and the round pipe before it
    k.loft([(DECK, CAB - .05, 1.24), (ENG, CAB - .05, 1.21), (ENG, .72, 1.21), (DECK, .68, 1.24)], b=.018)
    plate(k, 0, ENG, 1.18, 2.20, .78, 0, .03)
    for z in (1.42, .95): m = k.at(1.235, 1.57, z, 0, 0, .035); k.box(.025, .72, .47, 0, 0, 0, 'dark', .004); k.box(.05, .65, .40, .008, 0, 0, b=.014); k.box(.03, .05, .12, .04, .05, .10, 'dark', .008); k.M = m
    m = k.at(-1.235, 1.57, 1.03, 0, 0, -.035); k.box(.10, .84, .68, -.01, 0, 0, b=.014); k.box(.02, .68, .54, -.062, -.04, 0, 'dark', .003); [k.box(.05, .68, .09, -.070, -.04, q, b=.010) for q in (-.10, .10)]; k.cyl(.11, .68, -.02, .40, 0, 'z', n=18, b=.03); k.M = m
    k.box(.12, .80, .30, -1.235, 1.56, 1.53, b=.030)
    # deck behind: bare but for the turntable, which the frame of the launcher hides
    k.cyl(1.02, .03, 0, DECK + .012, TZ, n=48, b=.008)
    k.box(1.60, .30, .05, 0, .92, -3.41, b=.014); k.box(.20, .18, .14, 0, .72, -3.42, b=.02)
W, Y0, Y1, Z0, Z1, TIP = 1.455, 1.235, 2.59, -3.46, .60, 1.52  # the armoured box of the launcher; how far its hoists reach
PX, PY, PW, PH = .70, 1.97, 1.06, .76  # the two openings of the face: their middle, width and height
def face(k, z, q):  # one end of the box: an armoured plate with two openings, a broad post between them and a broad band above; in each opening six tubes behind pale round covers. q: 1 looks forward, -1 back
    F = lambda x, y, w, h: k.box(w, h, .09, x, y, z, b=.012); hi, lo = PY + PH / 2, PY - PH / 2
    F(0, (hi + Y1 - .03) / 2, 2 * W - .12, Y1 - .03 - hi); F(0, PY, 2 * PX - PW, PH); [F(s * (PX + PW / 2 + W - .03) / 2, PY, W - .03 - PX - PW / 2, PH) for s in (-1, 1)]; F(0, lo - .05, 2 * W - .12, .10)
    for s in (-1, 1):
        k.box(PW + .02, PH + .02, .02, s * PX, PY, z - q * .05, 'dark', .002)
        for i in (-1, 0, 1):
            for j in (-1, 1): k.cyl(.136, .03, s * PX + i * .345, PY + j * .184, z + q * .005, 'z', 'coverf' if q > 0 else 'cover', 26, b=0)
def launcher(k):
    k.part = 'tur'; k.cyl(.94, .10, 0, DECK + .12, TZ, n=44, b=.016)
    # walls (the lower rear corner is cut off), roof and floor of the box, open at both ends
    for s in (-1, 1): (k.prism([(Y0 + .15, Z0 + .22), (Y0 + .15, Z1), (Y1, Z1), (Y1, Z0), (Y0 + .42, Z0)], s * (W - .07), s * W, b=.014), k.box(.10, .10, Z1 - Z0 - .30, s * (W - .09), Y0 + .05, (Z0 + Z1) / 2 + .15, b=.012), k.box(.04, .09, Z1 - Z0 - .30, s * (W - .09), Y0 + .12, (Z0 + Z1) / 2 + .15, 'dark', 0))
    k.box(2 * W - .06, .07, Z1 - Z0, 0, Y1 - .035, (Z0 + Z1) / 2, b=.014); k.box(2 * W - .10, .10, Z1 - Z0 - .70, 0, Y0 + .06, (Z0 + Z1) / 2 + .15, b=.014); k.box(2 * W - .2, .9, 2.4, 0, 1.95, (Z0 + Z1) / 2, 'dark', .01)
    face(k, Z1 - .06, 1); face(k, Z0 + .06, -1)
    # below the tubes a dark hollow with three stout posts
    for z, q in ((Z1 - .06, 1), (Z0 + .30, -1)): k.box(2 * W - .18, .30, .04, 0, 1.40, z - q * .06, 'dark', .004); [k.box(.16, .32, .08, x, 1.38, z, b=.012) for x in (-.95, 0, .95)]
    # the hoists: three arms from the front edge of the roof over the engine, a bar across their heads. Down, they close the space behind the cab; up, they are the open frame over the tubes
    for x in (-1.22, 0, 1.22): k.prism([(2.10, Z1 - .04), (Y1 - .01, Z1 - .04), (Y1 - .01, TIP), (2.24, TIP)], x - .13, x + .13, b=.014); [k.cyl(.055, .275, x, 2.38, z, 'x', 'dark', 14, b=0) for z in (.82, 1.08, 1.34)]
    k.box(2.70, .17, .15, 0, 2.47, TIP - .06, b=.016)
    # roof: two smooth halves with one joint between, broad matt treads that keep boots from slipping
    k.box(.085, .014, Z1 - Z0 - .1, 0, Y1 + .002, (Z0 + Z1) / 2, 'dark', 0)
    for s in (-1, 1): [k.box(.20, .10, .20, s * 1.05, Y1 - .03, z, b=.014) for z in (Z0 + .30,)]
    for s in (-1, 1): k.box(.012, Y1 - Y0 - .08, .05, s * (W + .002), (Y0 + Y1) / 2, -.95, 'dark', 0)
    k.part = 'hull'
save('m270', lambda k: (hull(k), launcher(k)), OUT)
