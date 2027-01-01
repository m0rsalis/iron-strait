# The 2S1 Gvozdika, after photographs from both sides, from the front corners and close up of the turret, measured on a side view of 7.26 m. The turret is a low cone with
# a flat roof that stands on a flat deck; the walls of the hull hang out over the tracks. The gun is a piece of its own, see src/render/howitzers.js.
# usage: Blender -b --factory-startup -noaudio -P gvozdika.py -- <outDir>    writes gvozdika.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -1.10  # the turret turns here
WZ = [1.86 - i * .742 for i in range(7)]; WY, WR, TX = .385, .345, 1.215
ROOF, WALL, LOW = 1.66, 1.48, 1.03  # the deck, the upper and the lower edge of the walls
nose = lambda z: 1.19 + (3.60 - z) * .255; SL = math.atan(.255)
def skin(k, L, b=.016): n = len(L[0][1]); k.add([(x, y, z) for y, P in L for x, z in P], [tuple(range(n)), tuple(range(n * (len(L) - 1), n * len(L)))] + [(n * j + i, n * j + (i + 1) % n, n * j + n + (i + 1) % n, n * j + n + i) for j in range(len(L) - 1) for i in range(n)], 'paint', b, 1, False, .12)  # flat plates: [(height, [(x, z)...])...]
both = lambda P: [(-x, z) for x, z in reversed(P)] + P
def plate(k, x, y, z, w, d, rx=0, h=.045, grip=0):  # a cover with its dark joint
    m = k.at(x, y, z, rx); k.box(w + .09, .030, d + .09, 0, .012, 0, 'dark', .002); k.box(w, h, d, 0, h / 2 + .02, 0, b=.012)
    if grip: k.rod([(-.14, h + .02, 0), (-.14, h + .09, 0), (.14, h + .09, 0), (.14, h + .02, 0)], .022, 'dark', 6)
    k.M = m
def hull(k):
    # the lower hull between the tracks; the body above it, which hangs out over them: an upright wall, a narrow slope to the deck, and the nose falling to a sharp edge
    k.prism([(.40, -2.90), (.62, -3.36), (1.05, -3.46), (1.05, 3.40), (.58, 3.16), (.42, 2.70)], -1.00, 1.00, b=.02)
    skin(k, [(LOW, both([(1.20, 3.40), (1.42, 2.95), (1.42, -3.48)])), (1.19, both([(1.24, 3.60), (1.42, 2.45), (1.42, -3.50)])), (WALL, both([(1.14, 2.46), (1.42, 1.02), (1.42, -3.50)])), (ROOF, both([(1.04, 1.72), (1.20, .96), (1.20, -3.42)]))])
    for s in (-1, 1):
        k.prism([(1.06, 3.44), (.60, 3.16), (.60, 3.08), (.92, 2.74), (1.06, 2.40)], s * .99, s * 1.30, b=.014)  # the cheek in front of the track
        # running gear: seven closed discs with a narrow tyre that almost touch, the track lies on them
        for z in WZ:
            k.ring([(WR, -.13), (WR, .13), (WR - .045, .14), (WR - .045, -.14)], s * TX, WY, z, 'rubber', 32); k.ring([(WR - .045, -.12), (WR - .045, .12), (.15, .075), (.04, .075), (.04, -.075), (.15, -.075)], s * TX, WY, z, n=32); k.cyl(.10, .19, s * (TX + .03), WY, z, 'x', n=18, b=.03); k.box(.10, .11, .44, s * 1.03, .50, z + .16, 'dark', .02, rx=.35)
        sp = (2.70, .58, .29); idl = (-3.20, .60, .28)
        for q in (-1, 1):
            c = s * TX + q * .11; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.11, .03), (.11, -.03)], c, sp[1], sp[0]); [k.box(.035, .08, .06, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI / 7 for i in range(14)]]
            k.ring([(idl[2], -.035), (idl[2], .035), (.08, .04), (.08, -.04)], c, idl[1], idl[0])
        k.cyl(.13, .30, s * TX, sp[1], sp[0], 'x', n=18, b=.03); k.cyl(.10, .32, s * TX, idl[1], idl[0], 'x', n=16, b=.03)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .025, -PI / 2, -PI / 2 + .42, 4); ar(sp[0], sp[1], sp[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 22): t = i / 22; P.append((.90 + (.91 - .90) * t - .12 * math.sin(t * PI) ** .40, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .025, -PI / 2 - .48, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .36, .111)
        # on the flank: two welds from top to bottom, rails to hold on to along the slope, the tow rope, rear lamp
        for z in (.75, -1.55): k.box(.016, WALL - LOW - .06, .03, s * 1.421, (WALL + LOW) / 2, z, 'dark', .002)
        k.rod([(s * 1.421, WALL, -3.49), (s * 1.421, WALL, 1.02), (s * 1.421, 1.19, 2.45)], .022, 'paint', 6); k.rod([(s * 1.20, ROOF - .004, -3.42), (s * 1.20, ROOF - .004, .96)], .020, 'paint', 6)  # the welds along both edges
        for z in (-1.15, -2.75): k.rod([(s * 1.24, 1.64, z), (s * 1.31, 1.68, z), (s * 1.31, 1.68, z - .62), (s * 1.24, 1.64, z - .62)], .022, 'dark', 6)
        k.box(.13, .12, .06, s * 1.20, 1.34, -3.52, 'red', .012); k.box(.14, .18, .12, s * .62, .92, 3.40, 'dark', .02)
        # headlamps in the corner of the nose, in a flat housing cut into the slope
        y = nose(3.34); k.box(.34, .13, .26, s * 1.02, y + .02, 3.36, b=.02); k.box(.28, .085, .03, s * 1.02, y + .025, 3.495, 'dark', .004); [k.cyl(.040, .03, s * (1.02 + q), y + .025, 3.505, 'z', 'glass', 14, b=0) for q in (-.07, .07)]
    # the nose: one large cover with three hooks on it, and left of it the driver's window under a flat shutter, his lid behind it
    plate(k, -.34, nose(2.70), 2.70, 1.12, .96, SL, .045); [k.box(.09, .07, .13, x, nose(3.28) + .05, 3.28, 'dark', .012, rx=SL) for x in (-.72, -.34, .04)]
    m = k.at(.72, nose(2.36), 2.36, SL); k.prism([(0, .40), (.10, .30), (.17, -.28), (0, -.40)], -.33, .33, b=.014); k.box(.52, .03, .20, 0, .12, .20, 'glass', .004, rx=.52); k.M = m
    k.cyl(.33, .03, .66, 1.655, 1.50, mt='dark', n=30, b=0); k.cyl(.285, .07, .66, 1.69, 1.50, n=30, b=.018); k.box(.06, .05, .20, .76, 1.74, 1.48, 'dark', .010)
    k.rod([(-1.06, ROOF + .03, 1.0), (-1.10, ROOF + .03, .2), (-1.08, ROOF + .03, -.3), (-1.11, ROOF + .03, -1.2), (-1.09, ROOF + .03, -2.2), (-1.04, ROOF + .03, -2.75)], .032, 'dark', 7)  # the tow rope on the deck
    # the clamp that holds the gun on the march, upright on the nose
    for s in (-1, 1): k.rod([(s * .17, 1.60, 1.98), (s * .10, 1.72, 1.98)], .035, 'paint', 8)
    k.box(.30, .05, .12, 0, 1.74, 1.98, 'dark', .015)
    # engine: the grating left, one dark opening in a heavy frame with a bar across; a raised cover with a round lid right of it
    k.box(.86, .05, 1.06, .62, ROOF + .02, .52, b=.014); k.box(.68, .03, .86, .62, ROOF + .045, .52, 'dark', .004); k.box(.68, .05, .09, .62, ROOF + .055, .52, b=.012)
    plate(k, -.52, ROOF, .58, .98, 1.10, 0, .05); k.cyl(.20, .025, -.52, ROOF + .08, .76, mt='dark', n=24, b=0); k.cyl(.165, .05, -.52, ROOF + .095, .76, n=24, b=.012)
    # the ring of the turret, two covers and the filler caps behind it
    k.cyl(.92, .06, 0, ROOF + .015, TZ - .06, mt='dark', n=48, b=.012); plate(k, .48, ROOF, -3.14, .78, .42, 0, .035); plate(k, -.48, ROOF, -3.14, .78, .42, 0, .035)
    # stern: a large door right, left of it the sloping racks for shells
    k.box(.96, .70, .03, -.34, 1.06, -3.50, 'dark', .004); k.box(.88, .62, .08, -.34, 1.06, -3.53, b=.03); k.box(.06, .20, .05, -.02, 1.06, -3.58, 'dark', .01)
    k.box(.66, .56, .12, .74, 1.14, -3.56, b=.02); [k.box(.07, .58, .04, .53 + i * .21, 1.14, -3.625, b=.01) for i in range(3)]; k.hose((-.80, .80, -3.50), (.30, .80, -3.50), .10, .03, 'dark', 8)
def ring(w, f, r, n=14):  # the turret from above: half an ellipse in front, a fuller one behind; half width, how far forward and back
    P = []
    for i in range(n * 2):
        a = (i + .5) / n * PI; c, s = math.cos(a), math.sin(a); q = lambda v, e: math.copysign(abs(v) ** e, v); P.append((w * q(s, 1 if c > 0 else .62), (f * c if c > 0 else r * q(c, .62))))
    return P
ROOFT = 2.25
def turret(k):
    k.part = 'tur'; L = [(ROOF + .03, ring(1.07, .84, 1.12)), (1.80, ring(1.05, .79, 1.60)), (ROOFT, ring(.84, .48, 1.50))]; n = len(L[0][1])
    k.add([(x, y, TZ + z) for y, P in L for x, z in P], [tuple(range(n)), tuple(range(n * 2, n * 3))] + [(n * j + i, n * j + (i + 1) % n, n * j + n + (i + 1) % n, n * j + n + i) for j in range(2) for i in range(n)], 'paint', .008, 1, False, .8)
    Q = ring(.855, .495, 1.512); k.rod([(x, ROOFT - .012, TZ + z) for x, z in Q + Q[:1]], .020, 'paint', 6); Q = ring(1.055, .80, 1.10); k.rod([(x, 1.775, TZ + z) for x, z in Q if z > -.9], .016, 'dark', 6)  # the weld round the roof, the seam above the ring
    # where the gun comes out: a dark slot, a cheek on either side of it and the round guard above that follows the gun when it rises
    k.box(.50, .44, .46, 0, 1.94, TZ + .62, 'dark', .01)
    arc = [(1.97 + math.sin(a) * .34, TZ + .56 + math.cos(a) * .34) for a in [-.55 + i * .30 for i in range(11)]]; [k.prism([(1.72, TZ + .30)] + [(1.72, TZ + .84)] + arc, s * .25, s * .36, b=.014) for s in (-1, 1)]
    k.cyl(.285, .52, 0, 1.98, TZ + .52, 'x', n=30, b=.014)
    # the gunner's sight in its armoured window left of the gun, the coaxial one right of it, a bulge on the left wall behind it
    k.box(.24, .26, .24, .55, 2.04, TZ + .60, b=.03, ry=.35); k.box(.16, .16, .02, .595, 2.05, TZ + .715, 'dark', .004, ry=.35); k.box(.17, .15, .22, -.50, 2.06, TZ + .58, b=.03, ry=-.3); k.box(.20, .24, .26, .93, 2.00, TZ + .10, b=.05, rz=.42)
    # commander left: the only raised thing, a drum with glass all round and a flat lid, his lamp on it
    X, Z = .40, TZ - .62; k.cyl(.43, .03, X, ROOFT + .018, Z, mt='dark', n=36, b=0); k.cyl(.385, .15, X, ROOFT + .085, Z, n=32, b=.018); k.cyl(.33, .05, X, ROOFT + .18, Z, n=30, b=.014); k.box(.055, .05, .22, X + .12, ROOFT + .215, Z, 'dark', .01)
    for i in range(5): a = -1.3 + i * .65; k.box(.17, .085, .07, X + math.sin(a) * .38, ROOFT + .11, Z + math.cos(a) * .38, b=.012, ry=a); k.box(.13, .055, .014, X + math.sin(a) * .419, ROOFT + .115, Z + math.cos(a) * .419, 'glass', .002, ry=a)
    k.box(.06, .16, .06, X, ROOFT + .24, Z + .34, 'dark', .01); k.cyl(.125, .15, X, ROOFT + .36, Z + .36, 'z', n=22, b=.025); k.cyl(.10, .02, X, ROOFT + .36, Z + .442, 'z', 'glass', 20, b=0)
    # loader right: a flat lid; a low box with glass before it, a cover behind
    k.cyl(.36, .03, -.42, ROOFT + .018, TZ - .48, mt='dark', n=34, b=0); k.cyl(.315, .06, -.42, ROOFT + .040, TZ - .48, n=32, b=.014); k.box(.055, .05, .20, -.32, ROOFT + .085, TZ - .50, 'dark', .01)
    k.box(.26, .12, .24, -.34, ROOFT + .06, TZ + .10, b=.018); k.box(.18, .06, .016, -.34, ROOFT + .07, TZ + .225, 'glass', .003); plate(k, 0, ROOFT, TZ - 1.14, .84, .26, 0, .035)
    # the long box on the rear half of the left wall, with its lid
    k.box(.30, .25, 1.24, 1.08, 1.92, TZ - 1.06, b=.02); k.box(.33, .035, 1.27, 1.08, 2.055, TZ - 1.06, b=.012); k.box(.315, .025, 1.26, 1.08, 2.02, TZ - 1.06, 'dark', .002); [k.box(.03, .10, .07, 1.235, 1.99, TZ - 1.06 + q, 'dark', .01) for q in (-.38, .38)]
    for s in (-1, 1): k.rod([(s * .93, 2.10, TZ - .05), (s * 1.00, 2.13, TZ - .05), (s * 1.00, 2.13, TZ - .42), (s * .93, 2.10, TZ - .42)], .022, 'dark', 6)
    k.part = 'hull'
save('gvozdika', lambda k: (hull(k), turret(k)), OUT)
