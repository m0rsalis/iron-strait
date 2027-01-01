# Vehicles written as code, second batch: the Lance and Scud with their missiles, the Patriot and S-300V launchers, and for each side one sheet with
# a repair vehicle, an ambulance and a mine layer (svc0, svc1; they stand AWAY metres apart, so that they do not shade each other while baking).
# special.py takes the shapes from here and writes them out.
from mkit import *
import hmmwv, m809  # the front of the light truck, and that of the five-ton lorry
AWAY = 14
ALL = ('scud0', 'scud1', 'abm0', 'abm1', 'svc0', 'svc1', 'mlay0', 'mlay1')

# running gear of a tracked vehicle on both sides: zs = centres of the road wheels, r their radius, xc the middle of the track, w its width; sprocket and idler as (z, y, r); ret: rollers that carry the upper run
def tracks(k, zs, r, sp, idl, xc, w, ret=(), front=True, link=.17, disc=0):  # disc: closed road wheels, as one plain plate each: that is what is left of a wheel at the size of the game
    yw = r + .05
    for s in (-1, 1):
        x = s * xc
        for z in zs:
            for q in (-1, 1): c = x + q * w * .26; k.ring([(r, -.06), (r, .06), (r - .06, .07), (r - .06, -.07)], c, yw, z, 'rubber', 26); k.ring([(r - .06, -.055), (r - .06, .055), (r * .5, .03), (.09, .06), (.09, -.06), (r * .5, -.03)], c, yw, z, n=26)
            if disc: k.cyl(r - .055, .05, x + s * w * .40, yw, z, 'x', n=26, b=.014)
            k.cyl(.09, .10, x + s * w * .44, yw, z, 'x', n=14, b=.02); k.box(.09, .11, .46, x - s * w * .42, yw + .10, z + .16, 'dark', .02, rx=.35)
        for z, y, R in (sp, idl):
            for q in (-1, 1): k.ring([(R - .02, -.03), (R - .02, .03), (R * .5, .05), (.08, .04), (.08, -.04), (R * .5, -.05)], x + q * w * .28, y, z, n=24)
            k.cyl(.11, .15, x + s * w * .34, y, z, 'x', n=14, b=.02)
        for a in range(11): t = a * PI / 5.5; [k.box(.035, .07, .06, x + q * w * .28, sp[1] + math.cos(t) * sp[2], sp[0] + math.sin(t) * sp[2], 'paint', .008, rx=t) for q in (-1, 1)]
        for z, y in ret: k.cyl(.10, w * .7, x, y, z, 'x', 'dark', 14, b=.02)
        A, B = (sp, idl) if sp[0] > idl[0] else (idl, sp); P = []
        def arc(c, R, a0, a1, n):
            for i in range(n + 1): a = a0 + (a1 - a0) * i / n; P.append((c[1] + math.sin(a) * (R + .03), c[0] + math.cos(a) * (R + .03)))
        fz, bz = max(zs), min(zs); P.append((yw - r - .03, bz)); P.append((yw - r - .03, fz)); arc(A, A[2], -PI / 2 + .55, PI / 2, 9); ya, yb = A[1] + A[2] + .03, B[1] + B[2] + .03
        for i in range(1, 14): t = i / 14; P.append((ya + (yb - ya) * t - .035 * math.sin(t * PI) - .012 * math.sin(t * PI * 5) ** 2, A[0] + (B[0] - A[0]) * t))
        arc(B, B[2], PI / 2, PI * 1.5 - .55, 9); P.append(P[0]); L = [0]; [L.append(L[-1] + math.dist(a, b)) for a, b in zip(P, P[1:])]; n = round(L[-1] / link); j = 0
        for i in range(n):
            d = L[-1] * i / n
            while L[j + 1] < d: j += 1
            t = (d - L[j]) / (L[j + 1] - L[j] or 1); a, b = P[j], P[j + 1]; m = k.at(x, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, math.atan2(-(b[0] - a[0]), b[1] - a[1])); k.box(w, .036, link * .72, 0, 0, 0, 'track', .008); [k.box(w * .36, .024, link * .5, q * w * .25, -.027, 0, 'track', .006) for q in (-1, 1)]; k.box(.035, .075, .05, 0, .05, 0, 'track', .008, taper=(.6, .5)); k.M = m

def glass(k, w, h, x, y, z, rx=0, ry=0, bar=.045):  # pane in a frame, looking along z before it is turned
    m = k.at(x, y, z, rx, ry); k.box(w, h, .02, 0, 0, 0, 'glass', .006); [k.box(w + bar, bar, .05, 0, q * h / 2, .008, b=.010) for q in (-1, 1)]; [k.box(bar, h + bar, .05, q * w / 2, 0, .008, b=.010) for q in (-1, 1)]; k.M = m
def ladder(k, x, y0, y1, z, w=.36, ax='z'):
    n = max(2, round((y1 - y0) / .28)); f = (lambda q: (x + q, z)) if ax == 'z' else (lambda q: (x, z + q)); [k.rod([(f(q)[0], y0, f(q)[1]), (f(q)[0], y1, f(q)[1])], .016, 'paint', 6) for q in (-w / 2, w / 2)]; [k.rod([(f(-w / 2)[0], y0 + (y1 - y0) * (i + .5) / n, f(-w / 2)[1]), (f(w / 2)[0], y0 + (y1 - y0) * (i + .5) / n, f(w / 2)[1])], .013, 'paint', 6) for i in range(n)]
def cross(k, x, y, z, ax, s=.34, out=1):  # red cross on a white field; ax: the way it looks
    if ax == 'y': k.box(s * 2.1, .012, s * 2.1, x, y, z, 'white', .003); k.box(s * 1.5, .012, s * .5, x, y + .010, z, 'red', .003); k.box(s * .5, .012, s * 1.5, x, y + .0105, z, 'red', .003)
    if ax == 'x': k.box(.012, s * 2.1, s * 2.1, x, y, z, 'white', .003); k.box(.012, s * 1.5, s * .5, x + out * .010, y, z, 'red', .003); k.box(.012, s * .5, s * 1.5, x + out * .0105, y, z, 'red', .003)
    if ax == 'z':  # side by side and not one on top of the other, which bakes black, and the red stands out, or the coarser mesh runs both together; the arms reach to the edge, as on the doors of the M997
        a, b = s * .36, s * 1.05; [k.box(b - a, b - a, .014, x + q * (a + b) / 2, y + w * (a + b) / 2, z, 'white', 0) for q in (-1, 1) for w in (-1, 1)]; k.box(a * 2, b * 2, .06, x, y, z, 'red', 0); [k.box(b - a, a * 2, .06, x + q * (a + b) / 2, y, z, 'red', 0) for q in (-1, 1)]
def rocket(k, L, r, nose, fin, z0=0, y=0, mt='round', cap='nose', x=0):  # missile lying along z with its tail at z0
    b = L - nose; k.ring([(r * .96, 0), (r, .05), (r, b)] + [(r * (1 - (i / 9) ** 1.7) + .012, b + nose * i / 9) for i in range(1, 10)] + [(.0, L), (.0, 0)], x, y, z0, mt, 26, 'z'); k.cyl(r * 1.004, .05, x, y, z0 + b - .02, 'z', 'dark', 26, b=0); k.cyl(r * 1.004, .04, x, y, z0 + b * .56, 'z', 'dark', 26, b=0); k.cyl(r * 1.004, .04, x, y, z0 + b * .24, 'z', 'dark', 26, b=0); k.cyl(r * .55, .22, x, y, z0 - .06, 'z', 'dark', 18, r2=r * .32)
    for i in range(4):
        a = PI / 4 + i * PI / 2; m = k.at(x, y, z0, 0, 0, a); h, l = fin; k.add([(q, r * .9, zz) for q in (-.022, .022) for zz in (.04, l)] + [(q, r + h, zz) for q in (-.010, .010) for zz in (.02, l * .52)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mt, .004); k.M = m
    k.ring([(r * 1.006, 0), (r * 1.006, .16), (r * .99, .16), (r * .99, 0)], x, y, z0 + b * .80, cap, 26, 'z')

# ---------------------------------------------------------------- Lance on its M752: low tracked hull, open bed, the missile on a rail that tips up
def scud0(k):  # M752 after its drawing (6.55 m long, 2.69 m over all, walls 1.90 m, 2.72 m with the cab) and six photographs: a blunt bow, thin walls as high as the front deck, and a stern that slants forward to the belly like that of a boat
    F, D, B, R, W = 3.27, 1.93, -3.27, 1.88, 1.30; st = lambda y: B + (R - y) / 1.38  # bow, front deck, stern, rim, half the width; st: how far forward the stern has come at a height
    tracks(k, [-.90, -.195, .51, 1.215, 1.92], .305, (2.58, .66, .27), (-1.62, .56, .25), 1.105, .38, disc=1)
    k.prism([(.42, st(.42)), (1.02, st(1.02)), (1.02, F - .06), (.94, F - .08), (.42, 2.78)], -.90, .90, b=.02)
    for s in (-1, 1):
        k.box(.42, .06, 1.30 - st(1.02), s * 1.09, 1.01, (1.30 + st(1.02)) / 2, b=.012)
        k.prism([(1.00, st(1.00)), (R, B), (R, 1.30), (1.00, 1.30)], s * (W - .085), s * W, b=.014)  # the wall: one thin plate
        k.box(.15, .055, 1.32 - B, s * (W - .05), R, (1.32 + B) / 2, b=.014); k.rod([(s * (W - .03), R - .02, B + .01), (s * (W - .03), 1.02, st(1.02) + .01)], .045, 'paint', 8)  # its rim, and the heavier edge down the stern
        k.box(.035, .06, 4.1, s * (W + .008), 1.09, -.72, b=.012); k.box(.035, .05, 4.1, s * (W + .008), 1.73, -.72, b=.012); [k.box(.035, .60, .07, s * (W + .008), 1.41, z, b=.012) for z in (-2.45, -1.25, -.05, 1.15)]; [k.box(.05, .80, .07, s * (W - .105), 1.44, z, b=.012) for z in (-2.3, -1.4, -.5, .4)]
        # front block: under the cab on the left, over the engine on the right; upright from the deck to the lamps and then drawn in
        x0, x1 = (.44, W) if s > 0 else (-W, -.42); k.prism([(1.00, 1.28), (D, 1.28), (D, F - .05), (D - .05, F - .01), (1.22, F), (.98, F - .10)], x0, x1, b=.018)
        k.cyl(.15, .05, s * .98, 1.50, F + .005, 'z', n=24, b=.014); k.cyl(.115, .03, s * .98, 1.50, F + .035, 'z', 'dark', 22, b=0); k.cyl(.085, .02, s * .98, 1.50, F + .052, 'z', 'white', 20, b=0); k.box(.14, .06, .05, s * 1.14, 1.72, F + .01, 'dark', .012)
        k.prism([(.74, -2.02), (.98, -2.20), (.98, 2.98), (.90, 3.06), (.74, 2.90)], s * (W + .005), s * (W + .045), 'dark', .008); k.box(.05, .045, 5.1, s * (W + .03), .985, .40, b=.012)  # the rubber apron over the track
        k.ring([(.075, -.022), (.075, .022), (.040, .022), (.040, -.022)], s * .52, .80, F - .18, 'dark', 16, 'x'); [k.ring([(.085, -.02), (.085, .02), (.045, .02), (.045, -.02)], s * (W - .05), R + .09, z, 'paint', 16, 'x') for z in (-2.95, .9)]
        k.box(.16, .09, .05, s * 1.08, 1.16, st(1.16) - .05, 'dark', .02); k.cyl(.045, .03, s * 1.08, 1.16, st(1.16) - .085, 'z', 'red', 12, b=0)
    # between the blocks: a low deck under the nose of the missile, and the door of the front plate
    k.prism([(1.00, 1.28), (1.58, 1.28), (1.58, 2.66), (1.74, 2.80), (1.74, F - .05), (1.22, F - .005), (.98, F - .10)], -.45, .47, b=.016); k.box(.74, .52, .05, .01, 1.40, F + .010, b=.022); k.box(.26, .05, .05, .01, 1.30, F + .045, 'dark', .014); [k.box(.10, .07, .06, .01 + s * .30, 1.69, F + .01, 'dark', .014) for s in (-1, 1)]
    k.box(.72, .05, 1.22, -.86, D + .012, 2.42, b=.016); k.box(.52, .03, .34, -.86, D + .034, 2.74, 'dark', .004); [k.box(.52, .035, .06, -.86, D + .042, 2.74 + q * .09, b=.012) for q in (-1, 1)]; k.box(.52, .05, .36, -.86, D + .012, 1.54, 'dark', .012); k.cyl(.075, .44, -.72, D + .08, 1.50, 'x', 'rust', 14, b=.01)
    # cab: two panes on each flank, a screen and a canvas roof
    w, a, b = .39, 1.30, 2.92; m = k.at(.88, 0, 0); k.box(w * 2, .15, b - a, 0, D + .07, (a + b) / 2, b=.016); glass(k, w * 2 - .12, .44, 0, 2.34, b - .01)
    for s in (-1, 1): [glass(k, .64, .44, s * (w - .005), 2.34, z, 0, s * PI / 2, .075) for z in (1.71, 2.48)]
    k.box(w * 2 - .04, .56, .03, 0, 2.34, a + .01, 'canvas', .01); k.loft([(2.58, b + .03, w + .015), (2.66, b + .01, w + .01), (2.715, b - .34, w - .03), (2.715, a + .30, w - .03), (2.66, a, w + .01), (2.58, a - .02, w + .015)], mt='canvas', b=.03); k.box(.16, .24, .05, w + .17, 2.32, b - .14, 'dark', .02); k.rod([(w, 2.16, b - .10), (w + .16, 2.24, b - .14)], .022, 'dark', 6); k.M = m
    # bed: floor, cross bars, seats and lockers along the walls, the bar the cradle tips about
    k.box(1.80, .05, 1.26 - st(1.04), 0, 1.03, (1.26 + st(1.04)) / 2, 'dark', .01); [k.box(1.78, .05, .11, 0, 1.07, -2.35 + i * .58, b=.012) for i in range(6)]; k.box(.90, .46, .05, 0, 1.28, 1.255, b=.015)
    for s in (-1, 1): k.box(.16, .52, .30, s * .60, 1.28, -2.58, b=.03); k.cyl(.10, .26, s * .58, 1.52, -2.70, 'x', 'steel', 18); k.locker(.28, .36, .92, s * 1.02, 1.22, -.02, -s, 2); k.locker(.28, .36, .76, s * 1.02, 1.22, -1.02, -s, 2); k.box(.30, .07, .80, s * 1.02, 1.42, .86, 'canvas', .025); k.box(.05, .34, .80, s * 1.19, 1.56, .86, 'canvas', .02)
    k.cyl(.012, 1.7, 1.20, 2.74, .92, mt='dark', n=6, r2=.004, b=0); k.cyl(.035, .16, 1.20, 1.94, .92, mt='dark', n=10)
    # the door of the stern: closed on the road; to fire it lies on the ground behind the vehicle (real.js turns it about its foot)
    k.part = 'gate'; l = math.atan2(1, 1.38); y0 = .50; m = k.at(0, y0, st(y0) - .035, -l)
    k.box(1.72, 1.50, .06, 0, .78, 0, b=.018); k.box(1.50, .07, .05, 0, .28, -.045, b=.014); k.box(1.50, .07, .05, 0, 1.30, -.045, b=.014); [k.box(.08, 1.0, .05, x, .79, -.045, b=.014) for x in (-.71, .71)]; [k.cyl(.045, .22, x, .02, -.01, 'x', 'dark', 12) for x in (-.55, .55)]; [k.box(1.5, .04, .03, 0, .25 + i * .26, .04, 'dark', .006) for i in range(5)]; k.M = m
    # rail with its rams; it turns on the bar at the back (0, 1.52, -2.70)
    Y = 1.97; k.part = 'tur'
    for s in (-1, 1): k.box(.07, .13, 3.7, s * .30, 1.50, -.86, b=.014); [k.box(.05, .09, .30, s * .34, 1.50, -2.3 + i * .60, 'dark', .012) for i in range(6)]; k.ram((s * .20, 1.36, -1.75), (s * .26, 1.50, -.40), .055)
    [k.box(.66, .06, .11, 0, 1.47, -2.5 + i * .68, b=.016) for i in range(6)]; [k.ring([(.36, -.05), (.36, .05), (.315, .05), (.315, -.05)], 0, Y, z, 'paint', 26, 'z') for z in (-1.62, .72)]; [k.box(.10, .26, .13, s * .29, 1.68, z, b=.02) for s in (-1, 1) for z in (-1.62, .72)]
    k.part = 'srbm'; rocket(k, 6.1, .285, 2.1, (.30, .86), -2.97, Y, 'round', 'white'); k.part = 'hull'
# ---------------------------------------------------------------- Scud on the MAZ-543, after photographs (Wikimedia Commons: "1980s - soviet Scud B" from above and ahead, "SCUD 2" and "Scud SS-1" for the front and
# the right side, "Bratislava 17 Slovakia4" for the left one, "SpB-Museum-artillery-84" and "9P117M in TLT-5323" for the back) and its measures: 13.36 m long with the missile, 3.02 m wide, the missile 11.2 m
def frus(k, a, b, mt='paint', bev=.02):  # a block between two level rectangles (x0, x1, z0, z1, y)
    V = [(x, r[4], z) for r in (a, b) for x, z in ((r[0], r[2]), (r[1], r[2]), (r[1], r[3]), (r[0], r[3]))]; k.add(V, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mt, bev)
def scud1(k):
    Z = (3.62, 1.52, -1.86, -3.96); R = .74; F = 5.90; N = F + .28  # N: the bumper and the grille stand out before the cabs
    for s in (-1, 1): [k.wheel(s * 1.20, R - .01, z, R, .54, s) for z in Z]
    [k.cyl(.11, 2.0, 0, .76, z, 'x', 'dark', 12) for z in Z]; [k.cyl(.28, .36, 0, .78, z, 'z', 'dark', 18, b=.03) for z in Z]; k.cyl(.13, 9.6, 0, .84, -.3, 'z', 'dark', 14); [k.box(.16, .36, 10.8, s * .46, 1.22, -.10, 'dark', .02) for s in (-1, 1)]; k.box(1.50, .05, 9.3, 0, 1.43, -.50, 'dark', .005)
    for s in (-1, 1):
        # cab: a box whose rear corner is cut away over the front wheel, and on it the glass house that leans in on all sides
        k.loft([(1.12, F - .10, 1.47), (1.24, F, 1.50), (1.84, F, 1.50), (1.84, 3.70, 1.50), (1.62, 3.70, 1.50), (1.30, 4.30, 1.50), (1.12, 4.44, 1.47)], (.72, s), b=.025)
        V = [(s * u, 1.84, z) for u, z in ((.72, 3.70), (1.50, 3.70), (1.50, F - .02), (.72, F - .02))] + [(s * u, 2.56, z) for u, z in ((1.04, 3.84), (1.27, 3.84), (1.27, F - .36), (.78, F - .36))]; k.add(V, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'paint', .045)
        glass(k, .58, .46, s * 1.065, 2.19, F - .185, -.46, bar=.06); q = s * PI / 2; [glass(k, w, .36, s * 1.385, 2.19, z, -.31, q, bar=.06) for z, w in ((5.24, .36), (4.72, .36), (4.22, .36))]; glass(k, .58, .32, s * .785, 2.18, 5.10, -.18, -q, bar=.05)
        def cut(m, *c): V = [(x, y, z) for z in (.0, .030) for x, y in c]; k.add(V, [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], 'paint', .004); k.M = m  # corners of the panes that are not square
        cut(k.at(s * 1.065, 2.19, F - .185, -.46), (-s * .31, -.25), (-s * .31, -.01), (-s * .03, -.25)); cut(k.at(s * 1.385, 2.19, 5.24, -.31, q), (-s * .20, .20), (-s * .20, -.10), (-s * .03, .20))
        [k.box(.03, .34, .34, s * 1.508, 1.58, z, b=.03) for z in (4.74, 4.24)]; [k.box(.016, .66, .045, s * 1.502, 1.50, z, 'dark', .004) for z in (5.00, 4.49)]; k.box(.40, .16, .02, s * 1.0, 1.66, F + .005, b=.03)
        k.cyl(.125, .10, s * 1.28, 1.48, F + .03, 'z', n=22, b=.02); k.cyl(.105, .03, s * 1.28, 1.48, F + .085, 'z', 'steel', 20, b=0)
        k.rod([(s * 1.46, 2.02, F - .12), (s * 1.60, 2.10, F - .02)], .022, 'dark', 6); k.box(.15, .30, .05, s * 1.60, 2.12, F - .02, 'dark', .03); ladder(k, s * 1.44, .66, 1.16, 4.96, .40, 'x')
        # cabinet behind it: upright below, leaning in above, its flat lid with broad ribs
        P = [(s * .88, 1.44), (s * 1.50, 1.60), (s * 1.50, 1.90), (s * 1.26, 2.42), (s * .88, 2.42)]; k.along(P, 1.22, 3.58, b=.03); k.box(.03, .09, 2.34, s * 1.505, 1.93, 2.40, b=.012); k.box(.05, .016, 2.1, s * 1.05, 2.425, 2.40, 'dark', .003); k.prism([(1.04, 2.42), (1.48, 2.18), (1.48, 2.96), (1.04, 2.72)], s * 1.40, s * 1.49, b=.012)
        m = k.at(s * 1.372, 2.16, 2.40, 0, 0, s * .464); k.box(.018, .50, .055, 0, 0, -.10, 'dark', .003)
        if s < 0: k.M = m; k.cyl(.21, .05, s * 1.08, 2.43, 1.62, n=24, b=.015); k.cyl(.155, .02, s * 1.08, 2.456, 1.62, mt='dark', n=22, b=0)
        else: k.box(.03, .38, .44, 0, .0, .62, 'dark', .03); k.box(.05, .05, .5, .0, .23, .62, b=.01)
        k.M = m
        # the tall panel with its door between the pairs of wheels; above, it reaches back over the third wheel
        k.prism([(.74, .66), (1.46, .84), (1.64, 1.16), (1.64, -1.06), (.74, -.94)], s * .98, s * 1.50, b=.025); k.prism([(1.62, 1.18), (2.24, 1.18), (2.24, -1.45), (1.62, -1.20)], s * .90, s * 1.50, b=.025); k.prism([(2.22, .58), (2.22, 1.26), (2.54, 1.26), (2.54, 1.14)], s * .92, s * 1.44, b=.02)
        k.cyl(.19, .03, s * 1.505, 1.82, -.42, 'x', n=26, b=.01); k.cyl(.145, .03, s * 1.515, 1.82, -.42, 'x', 'steel', 24, b=0); k.cyl(.15, .03, s * 1.505, 1.92, .52, 'x', n=22, b=.01); k.box(.03, .34, .30, s * 1.505, 1.75, .52, b=.01); [k.box(.016, 1.30, .055, s * 1.502, 1.48, z, 'dark', .003) for z in (.06,)]; k.box(.05, .07, .16, s * 1.52, 1.45, -.08, 'dark', .01)
        k.box(.50, .05, 1.20, s * 1.20, 2.255, -.74, b=.015); k.box(.50, .03, .50, s * 1.20, 2.255, .24, b=.012)
        # low deck over the rear wheels, with its guards and an open rack along the edge
        zs = [(1.16, -4.84), (1.46, -4.62), (1.58, -4.30), (1.58, -1.52), (1.46, -1.20), (1.16, -.98)]
        for p, q in zip(zs, zs[1:]): L = math.dist(p, q); an = math.atan2(q[0] - p[0], q[1] - p[1]); k.box(.60, .05, L + .02, s * 1.20, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.008, rx=-an)
        k.box(.72, .12, 3.90, s * 1.13, 1.68, -3.38, b=.015); k.prism([(1.00, -2.72), (1.60, -2.50), (1.60, -3.32), (1.00, -3.10)], s * 1.40, s * 1.49, b=.012)
        k.box(.10, .30, 1.30, s * 1.40, 1.88, -2.66, 'dark', .004); [k.box(.08, .05, 1.34, s * 1.45, y, -2.66, b=.01) for y in (1.76, 2.03)]; [k.box(.08, .30, .065, s * 1.45, 1.89, -2.03 - i * .21, b=.01) for i in range(7)]
        # legs on which the back stands when the missile is raised
        k.box(.24, .56, .26, s * 1.22, 1.20, -5.26, b=.03); k.box(.24, .12, .06, s * 1.22, 1.38, -5.42, 'red', .02)
        for i in range(2): k.hose((s * .86, 1.62, -5.30 - i * .05), (s * .62, 1.52, -5.44 - i * .05), .62 - i * .14, .035, n=10)
    # right: two boxes of instruments; left: the rounded housing of the gear
    k.locker(.60, .58, .66, -1.14, 2.03, -3.84, -1, 2); k.locker(.56, .74, .62, -1.12, 2.11, -4.62, -1, 2); k.box(.50, .18, .9, 1.12, 1.82, -3.78, b=.03)
    k.prism([(1.74, -4.16)] + [(1.86 + math.sin(a) * .56, -4.72 + math.cos(a) * .56) for a in [i * PI / 10 for i in range(6)]] + [(2.42, -5.08), (2.30, -5.28), (1.74, -5.28)], .84, 1.40, b=.03); k.cyl(.16, .08, 1.41, 1.92, -4.72, 'x', n=20, b=.02)
    # bumper: one black beam with cut corners; the floor of the nose slopes back from it
    k.along([(-1.40, .84), (1.40, .84), (1.50, .96), (1.50, 1.18), (-1.50, 1.18), (-1.50, .96)], N - .36, N + .12, 'dark', .03); k.prism([(.90, N - .10), (1.14, N - .10), (1.14, 4.46), (.66, 4.66)], -.95, .95, 'dark', .02); [k.cyl(.085, .05, x, 1.01, N + .12, 'z', 'glass', 16, b=0) for x in (-1.22, 1.22)]; k.box(.22, .22, .12, 0, 1.01, N + .15, 'steel', .03)
    # engine: a broad grille that stands out before the cabs, upright bars with dark gaps; its lid with four hinged ribs
    k.prism([(1.18, N + .10), (1.82, N + .10), (1.92, N - .06), (1.92, 4.70), (1.18, 4.70)], -.69, .69, b=.03); k.box(1.24, .60, .03, 0, 1.50, N + .105, 'dark', .004); [k.box(.075, .62, .07, -.57 + i * .19, 1.50, N + .135, b=.014) for i in range(7)]; [k.box(1.34, .07, .07, 0, y, N + .13, b=.014) for y in (1.19, 1.82)]
    [k.box(.10, .05, .62, -.48 + i * .32, 1.935, N - .48, b=.018) for i in range(4)]; k.box(1.24, .02, .07, 0, 1.925, N - .86, 'dark', .002); [k.box(1.16, .03, .11, 0, 1.935, N - 1.02 - i * .22, 'dark', .004) for i in range(1)]
    k.rod([(-1.30, 1.06, N + .17), (-.80, .92, N + .19), (-.30, 1.00, N + .19), (.30, 1.00, N + .19), (.80, .92, N + .19), (1.30, 1.06, N + .17)], .040, 'pack', 8)
    # roof of the right cab: aerial socket; of the left one: searchlight in its cage; a rolled sheet on the cabinet behind
    k.cyl(.11, .05, -1.10, 2.58, 4.90, n=18, b=.02); k.cyl(.045, .50, -1.10, 2.82, 4.90, mt='dark', n=10); k.cyl(.19, .20, 1.06, 2.80, 5.06, 'z', n=20, b=.04); k.cyl(.155, .03, 1.06, 2.80, 5.17, 'z', 'steel', 18, b=0); k.cyl(.05, .12, 1.06, 2.60, 5.06, n=10)
    # the beam across the stern with the two brackets that carry the bar; between the cabinets only a bare bed with its cross members: no photograph shows more
    k.box(2.30, .34, .26, 0, 1.36, -5.42, b=.03); [k.prism([(1.20, -5.30), (1.62, -5.30), (2.00, -5.66), (2.00, -5.84), (1.72, -5.84), (1.20, -5.50)], s * .84, s * .96, b=.02) for s in (-1, 1)]; [k.cyl(.11, .44, s * .80, 1.85, -5.75, 'x', 'dark', 18) for s in (-1, 1)]
    [k.box(1.40, .12, .16, 0, 1.50, 4.2 - i * 1.16, 'pack', .02) for i in range(9)]; [k.box(.12, .10, 8.9, s * .62, 1.50, -.40, 'pack', .02) for s in (-1, 1)]
    # ---- what turns on the bar at (0, 1.85, -5.75): two deep beams beside the missile, the yoke under it where the ram pushes, two rings behind the warhead with the levers that hold them, the guard round the nose, the table it stands on
    k.part = 'tur'; y = 2.50; B = .77
    for s in (-1, 1):
        [k.box(.11, .075, 6.70, s * B, q, -1.10, b=.014) for q in (2.27, 2.57)]; k.box(.05, .26, 6.66, s * B, 2.42, -1.10, b=.01); [k.box(.12, .26, .10, s * (B + .005), 2.42, -4.1 + i * .86, b=.015) for i in range(8)]
        k.prism([(1.68, -5.88), (1.68, -5.62), (2.16, -4.40), (2.62, -4.00), (2.62, -5.00), (2.02, -5.92)], s * (B - .13), s * (B + .03), b=.02)
        k.prism([(1.84, -3.96), (1.84, -3.22), (2.30, -3.00), (2.30, -4.18)], s * (B - .07), s * (B + .035), b=.015)
        [k.box(.14, .66, .20, s * .77, 2.58, z, b=.03) for z in (1.26, 2.20)]; k.box(.30, .16, 1.24, s * .30, 3.02, 1.74, b=.03); k.box(.16, .14, .50, s * .58, 2.90, 1.74, b=.03); k.cyl(.07, .34, s * .30, 3.13, 1.50, 'x', n=12, b=.02)
        k.rod([(s * .78, 2.50, 2.26), (s * .74, 2.50, 2.80), (s * .74, 2.50, 3.20), (s * .55, 2.50, 3.60), (s * .55, 2.50, 4.36), (s * .34, 2.50, 4.92), (0, 2.50, 5.06)], .040, 'paint', 8)
    [k.ring([(.53, -.09), (.53, .09), (.45, .09), (.45, -.09)], 0, y, z, 'paint', 30, 'z') for z in (1.26, 2.20)]
    k.along([(-.80, 1.98), (-.80, 1.90), (-.56, 1.80), (.56, 1.80), (.80, 1.90), (.80, 1.98)], -3.96, -3.20, b=.025); [k.box(.10, .16, .26, s * .13, 1.78, -3.70, b=.02) for s in (-1, 1)]
    # the table, folded up behind the tail: a thick ring on four short legs over a cone that spreads the flame, in a bow of thick tube with plates in its corners
    k.ring([(.60, -.09), (.60, .09), (.33, .09), (.33, -.09)], 0, y, -6.50, 'paint', 30, 'z'); [k.box(.15, .15, .46, math.cos(a) * .50, y + math.sin(a) * .50, -6.72, b=.03) for a in [PI / 4 + i * PI / 2 for i in range(4)]]; k.cyl(.44, .36, 0, y, -6.78, 'z', 'dark', 22, r2=.14); k.cyl(.47, .07, 0, y, -6.94, 'z', n=26, b=.02)
    W = [(-.74, 2.02, -5.80), (-.76, 1.84, -6.40), (-.76, 1.84, -6.80), (-.76, 1.96, -6.90), (-.76, 2.92, -6.90), (-.70, 3.06, -6.90), (-.56, 3.12, -6.90)]; k.rod(W + [(-x, *q) for x, *q in reversed(W)], .088, 'paint', 12); k.rod([(-.76, 1.90, -6.90), (.76, 1.90, -6.90)], .075, 'paint', 10)
    [k.box(.05, .62, .44, s * .76, 2.36, -6.66, b=.015) for s in (-1, 1)]; k.box(1.10, .24, .05, 0, 2.99, -6.90, b=.015)
    # the missile: a warhead that tapers in two steps, a coloured tip behind a white ring, four fins
    k.part = 'srbm'; r = .44; T = -6.34; k.ring([(r * .94, 0), (r, .06), (r, 8.06), (r * .96, 8.5), (r * .86, 9.1), (r * .70, 9.75), (r * .50, 10.35), (r * .34, 10.72)] + [(.0, 10.72), (.0, 0)], 0, y, T, 'round', 30, 'z'); k.ring([(r * .345, 10.70), (r * .33, 10.78), (0, 10.78), (0, 10.70)], 0, y, T, 'white', 24, 'z'); k.ring([(r * .33, 10.77), (r * .20, 11.0), (.02, 11.2), (0, 11.2), (0, 10.77)], 0, y, T, 'rust', 24, 'z')
    [k.ring([(r + .006, q - .035), (r + .006, q + .035), (r - .02, q + .035), (r - .02, q - .035)], 0, y, T, 'pack', 30, 'z') for q in (8.06, 5.2, 2.5, 1.0)]; k.ring([(r * .80 + .008, 9.34), (r * .775 + .008, 9.44), (.1, 9.44), (.1, 9.34)], 0, y, T, 'white', 30, 'z'); k.cyl(r * .55, .16, 0, y, T - .04, 'z', 'dark', 18, r2=r * .36)
    for a, z, w, h, mt in ((.38, 6.7, .24, .30, 'dark'), (-.42, 3.9, .24, .30, 'dark'), (.35, 1.8, .22, .26, 'dark'), (-.30, 7.2, .05, .42, 'white'), (.34, 5.9, .05, .36, 'white')): m = k.at(0, y, T, 0, 0, a); k.box(w, .012, h, 0, r + .002, z, mt, .002); mt == 'dark' and k.box(w - .09, .016, h - .09, 0, r + .004, z, 'round', .002); k.M = m
    for i in range(4):
        m = k.at(0, y, T, 0, 0, PI / 4 + i * PI / 2); k.add([(q, r * .9, z) for q in (-.03, .03) for z in (.04, 1.05)] + [(q, r + .44, z) for q in (-.014, .014) for z in (.04, .46)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'round', .004); k.M = m
    k.part = 'hull'

# ---------------------------------------------------------------- Patriot: four canisters on a turntable, on its trailer with the outriggers down
def abm0(k):
    for s in (-1, 1):
        k.box(.20, .34, 7.6, s * .62, 1.02, -.2, b=.025); [k.wheel(s * 1.06, .52, z, .53, .34, s) for z in (-2.36, -3.50)]; k.box(.42, .05, 2.5, s * 1.08, 1.17, -2.93, b=.012); k.box(.40, .30, .03, s * 1.08, .92, -4.18, 'rubber', .006)
        for z in (1.9, -1.3):  # outriggers
            k.box(1.10, .18, .20, s * 1.22, .98, z, b=.022); k.cyl(.075, .72, s * 1.72, .62, z, n=14); k.cyl(.055, .26, s * 1.72, .20, z, mt='steel', n=12); k.cyl(.27, .06, s * 1.72, .05, z, n=22, b=.015); k.box(.18, .30, .22, s * 1.72, .98, z, b=.03)
        k.box(.18, .14, .06, s * .94, .96, -4.06, 'red', .015); k.rod([(s * 1.02, 1.20, 3.4), (s * 1.02, 1.90, 3.4), (s * 1.02, 1.90, 2.2), (s * 1.02, 1.20, 2.2)], .02, 'paint', 7)
    [k.box(1.5, .20, .20, 0, 1.0, z, b=.02) for z in (3.4, 1.9, .5, -1.3, -2.9, -3.9)]; k.box(2.0, .05, 7.6, 0, 1.21, -.2, b=.012); [k.box(1.9, .02, .03, 0, 1.24, -3.8 + i * .36, 'dark', .003) for i in range(21)]; [k.cyl(.10, 2.0, 0, .54, z, 'x', 'dark', 12) for z in (-2.36, -3.50)]; k.cyl(.07, .5, 0, .74, 3.3, mt='steel', n=12)
    # generator and control box at the front, cable drums
    k.box(1.80, .98, 1.16, 0, 1.73, 2.86, b=.04); k.box(1.84, .05, 1.20, 0, 2.23, 2.86, b=.014); [k.box(.02, .035, .62, s * .905, 1.52 + i * .09, 2.98, 'dark', .003) for s in (-1, 1) for i in range(6)]; k.cyl(.22, .04, .40, 2.27, 2.90, n=24, b=.01); [k.box(.36, .02, .05, .40, 2.30, 2.76 + i * .09, 'dark', .003) for i in range(4)]; k.cyl(.05, .40, -.62, 2.42, 3.1, mt='rust', n=12); k.box(.62, .62, .03, -.30, 1.74, 3.455, b=.012); k.box(.24, .16, .02, .46, 1.90, 3.455, 'white', .004); k.cyl(.012, 2.8, .82, 3.6, 2.36, mt='dark', n=6, r2=.004, b=0)
    k.cyl(.98, .16, 0, 1.31, -.90, n=44, b=.02); [k.cyl(.022, .03, math.sin(i * PI / 14) * .90, 1.40, -.90 + math.cos(i * PI / 14) * .90, mt='steel', n=6, b=0) for i in range(28)]
    k.part = 'tur'; k.cyl(.84, .12, 0, 1.45, -.90, n=40, b=.02); [k.loft([(1.50, -.20, .92), (1.78, -.30, .92), (2.02, -1.66, .92), (2.02, -2.02, .92), (1.50, -1.80, .92)], (.74, s), b=.02) for s in (-1, 1)]; k.box(1.5, .14, 1.4, 0, 1.56, -1.0, b=.02)
    g = k.at(0, 2.00, -1.84, -.66); [k.box(.14, .22, 5.0, s * .72, -.02, 2.0, b=.02) for s in (-1, 1)]; [k.box(2.1, .10, .14, 0, -.08, z, b=.02) for z in (-.2, 1.1, 2.4, 3.9)]
    for sx in (-1, 1):
        for i in range(2):
            x, y = sx * .545, .66 + i * 1.08; k.box(1.02, 1.02, 5.3, x, y, 2.15, b=.035); [k.box(1.07, 1.07, .10, x, y, z, b=.018) for z in (-.44, .60, 1.65, 2.70, 3.75, 4.74)]; k.box(.88, .88, .03, x, y, 4.80, 'canvas', .01); [k.box(.90, .03, .02, x, y + q, 4.82, 'dark', .003) for q in (-.22, 0, .22)]; k.box(.90, .90, .04, x, y, -.51, b=.012); k.cyl(.17, .06, x, y + .1, -.54, 'z', 'dark', 18, b=.01); [k.box(.03, .16, .7, x + sx * .515, y, z, b=.008) for z in (.1, 1.1, 2.2, 3.2, 4.2)]
    k.M = g; [k.ram((s * .44, 1.62, -.40), (s * .52, 2.62, .30), .085, .5) for s in (-1, 1)]; k.hose((.3, 1.7, -1.7), (.5, 2.2, -2.2), .15, .045); k.hose((-.3, 1.7, -1.7), (-.5, 2.2, -2.2), .15, .045); k.part = 'hull'

# ---------------------------------------------------------------- S-300V: heavy tracked hull, four tubes standing upright at its back, radar on a mast
def abm1(k):
    tracks(k, [-2.75, -1.85, -.95, -.05, .85, 1.75], .335, (2.72, .78, .30), (-3.62, .70, .30), 1.30, .50, [(-2.3, 1.12), (-.5, 1.12), (1.3, 1.12)], link=.19)
    k.prism([(.48, -3.90), (1.22, -4.02), (1.22, 3.04), (1.04, 3.16), (.48, 2.60)], -1.0, 1.0, b=.02)
    for s in (-1, 1): k.box(.62, .05, 7.1, s * 1.30, 1.23, -.44, b=.012); k.box(.03, .16, 7.0, s * 1.60, 1.16, -.44, b=.008); k.locker(.50, .36, 1.3, s * 1.32, 1.44, -1.0, s, 3); k.locker(.50, .36, 1.0, s * 1.32, 1.44, .35, s, 2); k.lamp(s * 1.16, 1.36, 3.02, .085); k.box(.26, .60, .30, s * 1.12, 1.02, -4.16, b=.03); k.cyl(.08, .5, s * 1.12, .60, -4.16, mt='steel', n=14); k.cyl(.28, .07, s * 1.12, .34, -4.16, n=22, b=.02); k.box(.22, .10, .06, s * 1.34, 1.32, -4.02, 'red', .015)
    k.loft([(1.22, 3.10, 1.20), (1.62, 3.24, 1.34), (2.18, 2.72, 1.28), (2.30, 2.42, 1.24), (2.30, 1.40, 1.24), (1.22, 1.26, 1.34)], b=.035); [glass(k, .84, .40, x, 1.96, 2.99, -.74) for x in (-.60, .60)]; [glass(k, .60, .36, s * 1.30, 1.96, 2.14, 0, s * PI / 2) for s in (-1, 1)]; [k.hatch(x, 2.30, 1.90, .28, 3, -.8, .8) for x in (-.6, .6)]; k.links(4, -.5, 1.44, 3.20, .0, .12, 1.1)
    k.loft([(1.22, 1.20, 1.28), (2.02, 1.14, 1.20), (2.02, -1.50, 1.20), (1.22, -1.56, 1.28)], b=.03); [k.box(.90, .03, .90, x, 2.035, -.90, b=.01) for x in (-.55, .55)]; [k.box(.80, .035, .04, x, 2.05, -1.26 + i * .09, 'dark', .003, rx=.5) for x in (-.55, .55) for i in range(9)]; [k.box(.03, .5, .9, s * 1.255, 1.64, z, b=.012, rz=s * .10) for s in (-1, 1) for z in (.55, -.60)]
    k.cyl(.17, 1.5, .30, 2.55, .72, n=18, b=.03); k.box(.40, .20, .40, .30, 3.36, .72, b=.03); k.ring([(.0, 0), (.20, .03), (.40, .11), (.58, .24), (.58, .27), (.38, .16), (.0, .06)], .30, 3.62, .82, 'paint', 30, 'z'); k.rod([(.30, 3.62, .88), (.30, 3.62, 1.32)], .025, 'dark', 8); k.cyl(.07, .10, .30, 3.62, 1.34, 'z', 'dark', 14, b=.01); k.cyl(.012, 2.2, -1.0, 3.1, -1.3, mt='dark', n=6, r2=.004, b=0)
    # the frame at the back with the tubes upright in it
    [k.box(.22, .90, .34, s * .98, 1.70, -3.40, b=.03) for s in (-1, 1)]; k.cyl(.14, 2.2, 0, 2.02, -3.40, 'x', 'steel', 18); [k.ram((s * .55, 1.40, -1.90), (s * .60, 3.40, -2.92), .11, .5) for s in (-1, 1)]
    for s in (-1, 1): k.box(.12, 5.4, .16, s * .96, 3.75, -3.12, b=.018); k.box(.12, 5.4, .16, s * .02, 3.75, -3.12, b=.018)
    [k.box(2.1, .14, .14, 0, y, -3.12, b=.018) for y in (1.3, 2.4, 3.6, 4.8, 6.2)]
    for x in (-.50, .50):
        for z in (-3.50, -4.42) if False else (-3.62, -4.56):
            k.cyl(.42, 6.2, x, 4.00, z, mt='paint', n=30, b=.03); [k.cyl(.455, .12, x, y, z, n=30, b=.02) for y in (1.02, 2.2, 3.4, 4.6, 5.8, 6.98)]; k.cyl(.40, .10, x, 7.14, z, mt='canvas', n=28, b=.05); k.cyl(.36, .24, x, .82, z, mt='dark', n=24, b=.03); k.box(.16, 2.6, .10, x + (.40 if x > 0 else -.40), 4.2, z, b=.02)
    [k.box(2.0, .16, 1.9, 0, y, -4.08, 'dark', .02) for y in (1.62, 5.2)]

# ---------------------------------------------------------------- lorries: chassis with a bonnet, cab with real windows
def zil(k, Z0, R, f):  # bonnet, wings and face of the ZIL-131, after photographs; Z0: front axle, f: front of the cab
    h = Z0 + .58; k.loft([(.98, h, .59), (1.58, h + .03, .60), (1.70, h - .05, .57), (1.86, f, .66), (.98, f, .68)], b=.035); sl = math.atan2(.16, h - .05 - f)
    m = k.at(0, 1.78, (h + f) / 2 - .02, sl); k.box(.10, .05, h - f - .16, 0, .010, 0, b=.018); k.M = m
    # the face: a heavy frame with two dark openings side by side, two broad bars in each, a slit below them; the edge of the bonnet hangs over it
    k.box(1.20, .62, .06, 0, 1.27, h + .035, b=.022); k.box(1.24, .09, .14, 0, 1.63, h + .01, b=.03)
    for s in (-1, 1): k.box(.50, .33, .03, s * .29, 1.38, h + .062, 'dark', .004); [k.box(.055, .33, .04, s * .29 + q * .085, 1.38, h + .072, b=.010) for q in (-1, 1)]; k.box(.50, .085, .03, s * .29, 1.09, h + .062, 'dark', .004)
    arch = [(R + .69 * math.sin(a), Z0 + .69 * math.cos(a)) for a in [math.radians(145 - i * 11) for i in range(11)]]
    for s in (-1, 1):
        # wing: a broad flat shelf a good step below the bonnet, falling to the front, with a lip along its edge
        k.prism([(.96, f), *arch, (.94, Z0 + .62), (1.26, Z0 + .66), (1.36, Z0 + .56), (1.40, Z0 + .16), (1.40, f + .22), (1.44, f)], s * .56, s * 1.18, b=.03); k.box(.045, .05, Z0 + .30 - f, s * 1.175, 1.395, (Z0 + .30 + f) / 2, b=.014)
        k.cyl(.155, .05, s * .88, 1.13, Z0 + .655, 'z', n=24, b=.014); k.cyl(.125, .03, s * .88, 1.13, Z0 + .685, 'z', 'steel', 22, b=.01); k.cyl(.105, .025, s * .88, 1.13, Z0 + .702, 'z', 'white', 20, b=0); k.box(.10, .07, .05, s * 1.09, 1.26, Z0 + .64, 'orange', .012); k.box(.03, .15, .34, s * .665, 1.66, f + .28, 'dark', .008); k.box(.12, .16, .16, s * .42, R + .20, h + .20, b=.02)

def lorry(k, Z, R, L0, L1, cab, hood, W=1.16, mil=1):  # Z: axles, L0..L1 frame, cab = (back z, front z, roof), hood = (front z, height), or None for the nose of a ZIL
    for s in (-1, 1): [k.wheel(s * (W - .14), R - .01, z, R, .36, s) for z in Z]; k.box(.13, .26, L1 - L0, s * .42, R + .30, (L0 + L1) / 2, 'dark', .015)
    [k.cyl(.09, 1.8, 0, R, z, 'x', 'dark', 12) for z in Z]; [k.cyl(.23, .30, 0, R, z, 'z', 'dark', 18, b=.03) for z in Z]; b, f, top = cab; own = hood is None; hz, hy = hood or (Z[0] + .60, 1.66); w = W - .12; y0 = R + .42
    k.loft([(y0, f + .02, w), (hy + .06, f, w), (top - .16, f - .20, w - .06), (top, f - .36, w - .10), (top, b + .10, w - .10), (top - .10, b, w - .06), (y0, b, w)], b=.03)
    if own: glass(k, w * 1.74, .44, 0, 2.11, f - .075, -.30, 0, .06); m = k.at(0, 2.11, f - .075, -.30); k.box(.045, .44, .05, 0, 0, .008, b=.01); k.M = m; k.box(w * 1.84, .06, .30, 0, top - .03, f - .30, b=.025)  # one wide pane with a bar in the middle, under the lip of the roof
    else: [glass(k, w * .86, top - hy - .34, x * w * .47, (hy + top) / 2 - .02, f - .07, -.30) for x in (-1, 1)]
    for s in (-1, 1): glass(k, (f - b) * .58, top - hy - .36, s * (w - .025), (hy + top) / 2 - .02, (b + f) / 2 + .02, 0, s * PI / 2); k.box(.07, hy - y0 + .02, (f - b) * .80, s * (w + .008), (y0 + hy) / 2 + .02, (b + f) / 2 + .02, b=.018); k.box(.05, .035, .14, s * (w + .055), hy - .08, b + .28, 'steel', .01); k.box(.26, .05, .44, s * (w + .02), y0 - .18, (b + f) / 2 + .06, 'dark', .012); k.box(.26, .06, .06, s * (w + .08), hy + .20, f - .06, 'dark', .012); k.box(.07, .36, .18, s * (w + .19), hy + .32, f - .06, 'dark', .02)
    if own: zil(k, Z[0], R, f)
    else:
        k.loft([(y0 - .02, hz, .50), (hy - .16, hz + .02, .52), (hy - .02, hz - .14, .50), (hy + .04, f, .58), (y0 - .02, f, .58)], b=.035); k.box(.84, hy - y0 - .22, .03, 0, (hy + y0) / 2 - .06, hz + .025, 'dark', .006); [k.box(.045, hy - y0 - .20, .05, -.36 + i * .12, (hy + y0) / 2 - .06, hz + .035, b=.008) for i in range(7)]; [k.box(.03, .16, .60, s * .555, hy - .22, (hz + f) / 2, 'dark', .005) for s in (-1, 1)]
        for s in (-1, 1):  # front mudguards
            P = [(R + .10, Z[0] + R + .16), (R * 2 - .02, Z[0] + R * .72), (R * 2 + .13, Z[0] + .18), (R * 2 + .13, Z[0] - .22), (R * 2 - .06, Z[0] - R * .80), (R + .24, Z[0] - R - .20)]
            for p, q in zip(P, P[1:]): L = math.dist(p, q); an = math.atan2(p[0] - q[0], p[1] - q[1]); k.box(.52, .035, L + .02, s * .84, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.008, rx=-an); k.box(.03, .08, L + .01, s * 1.095, (p[0] + q[0]) / 2 - .025, (p[1] + q[1]) / 2, b=.008, rx=-an)
            k.lamp(s * .80, R * 2 + .02, Z[0] + R * .72 + .16, .095); k.box(.12, .16, .14, s * .42, R + .20, hz + .24, b=.02)
    k.box(W * 2 - .1, .22, .13, 0, R + .28, hz + .20, b=.03); k.box(.34, .11, .012, .30, R + .28, hz + .275, 'white', .004)
    for s in (-1, 1): k.box(.16, .10, .05, s * .80, R + .26, L0 - .03, 'red', .012); k.cyl(.24, .84, s * .82, R + .10, (b + Z[1]) / 2 + .16, 'z', n=20, b=.05) if len(Z) > 2 else None

def crane(k, x, y, z, L, up):  # small slewing crane: post, jib with a sheave, hook
    k.cyl(.26, .20, x, y + .10, z, n=26, b=.03); k.cyl(.18, .80, x, y + .55, z, n=22, b=.03); g = k.at(x, y + .92, z, -up); [k.box(.07, .22, L, q * .12, 0, L / 2 - .25, b=.016) for q in (-1, 1)]; [k.box(.26, .05, .08, 0, q * .10, .1 + i * .42, b=.01) for i in range(int(L / .42)) for q in (-1, 1)]; k.cyl(.13, .20, 0, .02, L - .22, 'x', 'steel', 18, b=.02); k.cyl(.17, .44, 0, .22, -.10, 'x', 'dark', 20, b=.03); k.rod([(0, .22, -.10), (0, .14, L - .22)], .014, 'steel', 6); k.M = g
    hy, hz = y + .92 + math.sin(up) * (L - .1), z + math.cos(up) * (L - .1); k.rod([(x, hy, hz), (x, hy - .55, hz)], .014, 'steel', 6); k.box(.12, .22, .14, x, hy - .62, hz, 'orange', .02); k.rod([(x, hy - .74, hz), (x, hy - .84, hz + .06), (x, hy - .92, hz), (x, hy - .84, hz - .06)], .024, 'dark', 8); k.ram((x, y + .40, z + .20), (x, y + .84 + math.sin(up) * L * .42, z + math.cos(up) * L * .42), .07, .5)

def fixer0(k):  # M816 five-ton wrecker: the crane turns behind the cab, and on the road its boom lies to the rear, over a stand
    k.part = 'fix'; m = k.M.copy(); k.M = m @ Matrix.Translation((0, 0, .12)); m809.chassis(k, (2.50, -1.36, -2.62), (1.02, 1.02), .35, -3.72); m809.front(k); k.M = m; [k.box(.16, .10, .05, s * .80, .80, -3.63, 'red', .012) for s in (-1, 1)]; k.box(2.24, .12, 4.16, 0, 1.12, -1.54, b=.02)
    for s in (-1, 1):  # low side walls with posts, bins between and before the wheels
        k.box(.05, .42, 4.10, s * 1.12, 1.38, -1.54, b=.012); k.box(.08, .05, 4.12, s * 1.12, 1.60, -1.54, b=.012); [k.box(.05, .40, .07, s * 1.16, 1.38, .40 - i * .565, b=.010) for i in range(8)]
        k.locker(.24, .40, .44, s * 1.03, .92, -3.34, s, 1); k.box(.50, .03, 1.5, s * .98, 1.05, -1.87, 'rubber', .008); k.box(.48, .34, .03, s * .96, .84, -3.10, 'rubber', .006)
        k.box(.13, .62, .13, s * .98, .84, -3.66, b=.02); k.cyl(.06, .34, s * .98, .46, -3.66, mt='steel', n=12); k.cyl(.17, .06, s * .98, .28, -3.66, n=18, b=.02)  # jacks
        k.rod([(s * .46, 1.18, -3.44), (s * .24, 2.10, -3.20)], .055, 'paint', 10); k.rod([(s * .46, 1.18, -2.60), (s * .24, 2.10, -3.14)], .045, 'paint', 10); k.box(.04, .10, .90, s * .34, .80, -3.95, b=.012)  # stand and tow bars
        k.box(.09, .20, .12, s * .50, .98, -3.68, b=.02)
    k.box(.66, .09, .22, 0, 2.06, -3.17, b=.02); k.box(.50, .05, .20, 0, 2.12, -3.17, 'rubber', .012); k.cyl(.05, .80, 0, .82, -4.36, 'x', n=12)
    k.box(2.1, .30, .10, 0, 1.0, -3.62, b=.02); [k.box(.36, .16, .012, q, 1.02, -3.675, 'orange' if i % 2 else 'white', .003) for i, q in enumerate((-.72, -.36, 0, .36, .72))]
    # behind the cab: spare wheel, gas bottles in their rack, exhaust stack
    m = k.at(-.62, 1.74, .36, 0, PI / 2); k.wheel(0, 0, 0, .50, .28, 1); k.M = m; [k.cyl(.11, 1.10, .34 + i * .27, 1.76, .40, 'y', c, 16, b=.05) for i, c in enumerate(('bottle', 'orange', 'bottle'))]; [k.box(.90, .05, .28, .61, y, .40, b=.010) for y in (1.48, 1.96)]
    # crane: turntable, two cheeks, seat box with a canopy on the right, counter frame with the winch
    z = -.92; k.cyl(.52, .16, 0, 1.26, z, n=34, b=.03); k.part = 'crane'; k.cyl(.40, .16, 0, 1.40, z, n=30, b=.02); k.bolts([(math.cos(i * PI / 8) * .46, 1.35, z + math.sin(i * PI / 8) * .46) for i in range(16)], .022, .02, 'y', 'steel'); k.box(1.0, .10, 1.10, 0, 1.52, z, b=.02)
    for s in (-1, 1): k.prism([(1.56, z + .48), (2.46, z + .34), (2.52, z + .16), (2.42, z - .06), (1.56, z - .46)], s * .20, s * .27, b=.014); k.cyl(.11, .06, s * .29, 2.34, z + .16, 'x', 'steel', 18, b=.014)
    k.prism([(1.57, z + .50), (2.04, z + .56), (2.40, z + .44), (2.40, z - .02), (2.10, z - .40), (1.57, z - .44)], .32, .92, b=.025); k.box(.50, .03, .44, .62, 2.42, z + .20, b=.012); k.box(.42, .30, .02, .62, 2.16, z - .245, 'glass', .01, rx=-.90); k.box(.02, .34, .44, .93, 2.14, z + .16, 'glass', .01); [k.box(.03, .03, .40, .62 + q, 1.80, z - .50, 'dark', .006) for q in (-.10, 0, .10)]
    k.box(.66, .92, .92, -.66, 2.03, z + .10, b=.035); k.box(.02, .74, .70, -.995, 2.03, z + .10, b=.008)  # the oil tank: from this side the largest body on the crane
    k.cyl(.17, .40, -.52, 2.06, z - .62, 'x', 'dark', 22, b=.02); [k.cyl(.23, .04, -.52 + q, 2.06, z - .62, 'x', n=24, b=.01) for q in (-.20, .20)]; k.box(.40, .20, .30, -.52, 1.80, z - .55, b=.02)
    # boom: two box sections one in the other, winch on top, sheave and hook. It slopes up to the rear and rests on the stand
    g = k.at(0, 2.34, z + .16, 0, PI); k.M = k.M @ Matrix.Rotation(-.055, 4, 'X')
    k.box(.38, .52, 2.35, 0, .06, 1.02, b=.020); k.box(.29, .38, 1.30, 0, .04, 2.72, b=.016); [k.box(.41, .55, .07, 0, .06, q, b=.014) for q in (.0, 1.1, 2.17)]; [k.box(.02, .08, .60, s * .198, 0, q, 'dark', .006) for s in (-1, 1) for q in (.38, 1.12, 1.84)]
    k.cyl(.13, .36, 0, .47, .55, 'x', 'dark', 20, b=.02); [k.cyl(.17, .03, q, .47, .55, 'x', n=22, b=.008) for q in (-.19, .19)]; k.box(.30, .14, .26, 0, .37, .55, b=.02); k.rod([(0, .56, .60), (0, .26, 3.30)], .020, 'dark', 6)
    [k.prism([(-.16, 3.30), (.20, 3.30), (.28, 3.52), (.10, 3.66), (-.14, 3.50)], q * .10, q * .14, b=.010) for q in (-1, 1)]; k.cyl(.15, .14, 0, .10, 3.46, 'x', 'steel', 20, b=.02); k.ram((.0, -.42, .30), (0, -.16, 1.42), .075, .5); k.M = g
    hz, hy = -4.26, 2.52; k.rod([(0, hy, hz), (0, 1.92, hz)], .014, 'steel', 6); k.box(.17, .26, .12, 0, 1.80, hz, 'orange', .03); k.cyl(.08, .14, 0, 1.84, hz, 'x', 'steel', 14, b=.01); k.rod([(0, 1.67, hz), (0, 1.58, hz + .06), (0, 1.50, hz), (0, 1.56, hz - .07)], .026, 'dark', 8); k.part = 'fix'
    # deck: rear winch, chain, tool chest
    k.box(.80, .30, .52, 0, 1.33, -2.10, b=.03); k.cyl(.17, .60, 0, 1.44, -2.72, 'x', 'dark', 20, b=.02); [k.cyl(.23, .04, q, 1.44, -2.72, 'x', n=22, b=.01) for q in (-.32, .32)]; k.locker(.44, .36, .80, -.80, 1.38, -2.30, 0, 0); k.locker(.44, .36, .80, .80, 1.38, -2.30, 0, 0); k.links(3, .78, 1.22, -3.10, 0, -.16)
    k.cyl(.07, .12, -.40, 2.74, .98, mt='orange', n=16, b=.02); k.box(.9, .10, .06, 0, 2.74, 1.44, b=.02); [k.cyl(.045, .05, q, 2.75, 1.48, 'z', 'glass', 12, b=0) for q in (-.34, .34)]; k.part = 'hull'
def fixer1(k):  # MTO-AT workshop: an upright van with skylights in the slope to its roof, a heater and its filters on the front wall above the cab, two legs and a hook on the bumper
    k.part = 'fix'; lorry(k, (2.42, -.92, -2.16), .57, -3.40, 3.10, (.70, 1.66, 2.54), None); k.box(2.10, .10, 4.0, 0, 1.18, -1.42, 'dark', .02)
    Z0, Z1, W = -3.52, .53, 1.19; k.add([(x * w, y, z) for y, w in ((1.10, W), (2.74, W), (3.05, .84)) for x, z in ((-1, Z0), (1, Z0), (1, Z1), (-1, Z1))], [(0, 1, 2, 3), (8, 9, 10, 11)] + [(4 * j + i, 4 * j + (i + 1) % 4, 4 * j + 4 + (i + 1) % 4, 4 * j + 4 + i) for j in (0, 1) for i in range(4)], 'paint', .016, 1, False, .12)
    sl = math.atan2(.31, W - .84)
    for s in (-1, 1):
        k.rod([(s * W, 2.74, Z0), (s * W, 2.74, Z1)], .022, 'paint', 6); k.rod([(s * .84, 3.045, Z0), (s * .84, 3.045, Z1)], .022, 'paint', 6)  # the seams along the slope
        for z in (-.55, -2.45): m = k.at(s * (W + .84) / 2, 2.895, z, 0, 0, -s * sl); k.box(.32, .05, .86, 0, .012, 0, b=.014); k.box(.22, .03, .74, 0, .036, 0, 'glass', .004); k.M = m
        glass(k, .52, .46, s * (W + .005), 2.34, -1.50, 0, s * PI / 2, .09); k.box(.035, .07, Z1 - Z0 - .06, s * (W + .008), 1.20, (Z0 + Z1) / 2, b=.014)
        k.box(.025, .96, .030, s * (W + .004), 1.78, -.28, 'dark', .002); k.box(.025, .96, .030, s * (W + .004), 1.78, .40, 'dark', .002); k.box(.025, .030, .70, s * (W + .004), 2.26, .06, 'dark', .002); k.box(.04, .10, .07, s * (W + .02), 1.80, .30, 'dark', .01)  # the locker reached from outside
        k.box(.025, .030, .70, s * (W + .004), 2.00, -2.80, 'dark', .002); k.box(.025, .60, .030, s * (W + .004), 1.70, -2.45, 'dark', .002); k.box(.025, .60, .030, s * (W + .004), 1.70, -3.15, 'dark', .002)
        k.box(.30, .30, .9, s * .98, .95, -.05, b=.03); k.box(.16, .12, .05, s * 1.06, 1.24, Z0 - .02, 'red', .012)
    # door, steps and the spare wheel at the back
    k.box(.80, 1.44, .05, -.30, 1.92, Z0 - .015, b=.018); k.box(.05, .18, .05, .02, 1.86, Z0 - .05, 'dark', .01); glass(k, .40, .32, -.30, 2.34, Z0 - .04, 0, PI); ladder(k, -.30, .62, 1.14, Z0 - .10, .5)
    k.ring([(.52, -.12), (.52, .12), (.30, .13), (.30, -.13)], .66, 1.72, Z0 - .16, 'rubber', 30, 'z'); k.cyl(.30, .14, .66, 1.72, Z0 - .14, 'z', n=24, b=.03); k.cyl(.09, .10, .66, 1.72, Z0 - .24, 'z', 'dark', 14)
    # on the front wall: cabinet, the two drums of the filters lying on it, the pipe between them, the intake down the side
    k.box(1.24, .36, .40, 0, 2.80, Z1 + .20, b=.025); k.box(1.0, .05, .02, 0, 2.84, Z1 + .405, 'dark', .004); k.cyl(.17, .36, -.40, 3.14, Z1 + .20, 'x', n=22, b=.03); k.cyl(.13, .30, .38, 3.10, Z1 + .20, 'x', n=20, b=.03); k.cyl(.055, .50, 0, 3.10, Z1 + .20, 'x', 'dark', 12); [k.cyl(.178, .035, x, 3.14, Z1 + .20, 'x', 'dark', 22, b=.004) for x in (-.50, -.30)]; k.box(.24, .44, .22, .88, 2.62, Z1 + .11, b=.03)
    k.box(.90, .05, .60, 0, 3.065, -1.10, b=.014); k.cyl(.15, .10, .34, 3.10, -2.70, n=20, b=.02); k.cyl(.21, .05, .34, 3.18, -2.70, n=22, b=.02)
    # on the bumper the two sockets of its crane, which is only put up for work (on the road no photograph shows it), and a coiled rope
    for s in (-1, 1): k.cyl(.07, .16, s * .74, 1.02, 3.36, n=14, b=.02); k.cyl(.045, .03, s * .74, 1.105, 3.36, n=12, mt='dark', b=0)
    for i, r in enumerate((.20, .15)): k.ring([(r + .035, -.03), (r + .035, .03), (r - .035, .03), (r - .035, -.03)], .28, .98 + i * .05, 3.34, 'canvas', 20, 'y')
    k.part = 'hull'

def ambu0(k):  # M997, measured on a photograph from the side: the same light truck (its front comes from hmmwv.py, brought to this length) under one body for four stretchers, which reaches over the cab to the windscreen
    k.part = 'amb'
    for s in (-1, 1): [k.wheel(s * .92, .45, z, .46, .30, s) for z in (1.66, -1.64)]; k.box(.12, .20, 4.3, s * .40, .66, -.1, 'dark', .015); k.box(.10, .18, .06, s * .98, .92, -2.60, 'red', .012)
    [k.cyl(.08, 1.7, 0, .48, z, 'x', 'dark', 12) for z in (1.66, -1.64)]; m = k.M.copy(); k.M = m @ Matrix.Translation((0, 0, -.122)) @ Matrix.Scale(.926, 4); h = hmmwv; h.front(k)
    k.loft([(h.BELT - .04, .985, h.half(h.BELT - .04)), (h.ROOF - .05, .865, h.half(h.ROOF - .05)), (h.ROOF, .80, h.half(h.ROOF)), (h.ROOF, -.20, h.half(h.ROOF)), (h.BELT - .04, -.20, h.half(h.BELT - .04))], b=.028); k.box(2.20, .76, 1.08, 0, .955, .44, b=.02)
    for s in (-1, 1): h.door(k, s, .46, .90)
    k.M = m
    # the body: upright walls, leaning in above a crease; its roof is highest over the back edge of the doors and falls from there to the front of the nose. Its tail is cut off below
    W, A, P, Q = 1.09, 1.12, -.26, -2.60; arch = [(.47 + math.sin(a) * .56, -1.64 + math.cos(a) * .56) for a in [.12 + i * (PI - .24) / 12 for i in range(13)]]
    k.prism([(2.26, P), (.58, P), (.58, -1.02)] + arch + [(.78, -2.30), (1.06, Q), (2.26, Q)], -W, W, b=.02)
    V = [(-W, 2.30, A), (W, 2.30, A), (-W, 2.28, P), (W, 2.28, P), (-W, 2.28, Q), (W, 2.28, Q), (-.84, 2.58, P), (.84, 2.58, P), (-.84, 2.56, Q + .05), (.84, 2.56, Q + .05), (-W, 1.93, A - .03), (W, 1.93, A - .03), (-W, 1.93, P), (W, 1.93, P)]
    k.add(V, [(0, 1, 7, 6), (6, 7, 9, 8), (1, 3, 7), (0, 6, 2), (3, 5, 9, 7), (2, 6, 8, 4), (4, 8, 9, 5), (1, 11, 13, 3), (0, 2, 12, 10), (0, 10, 11, 1), (10, 12, 13, 11), (12, 2, 3, 13), (2, 4, 5, 3)], 'paint', .018, 1, False, .12)
    for s in (-1, 1):
        cross(k, s * (W + .004), 1.74, -.78, 'x', .32, s); k.rod([(s * W, 2.285, A), (s * W, 2.285, Q)], .020, 'paint', 6); k.rod([(s * (W - .01), 2.30, A), (s * .84, 2.575, P)], .018, 'paint', 6); k.rod([(s * .84, 2.57, P), (s * .84, 2.55, Q + .05)], .018, 'paint', 6)
        k.box(.05, .34, .96, s * W, 1.22, -1.66, b=.018); k.box(.025, 1.0, .030, s * (W + .004), 1.72, -2.02, 'dark', .002); k.box(.025, 1.0, .030, s * (W + .004), 1.72, -1.34, 'dark', .002); k.box(.025, .030, .70, s * (W + .004), 2.20, -1.68, 'dark', .002)  # the panel over the wheel, the hatch above it
        k.box(.13, .18, .05, s * .86, .96, -2.50, 'red', .012, rx=-.8); [k.box(.05, .05, .05, s * (W + .01), 2.14, z, 'orange', .012) for z in (A - .14, Q + .14)]
    # cooler on the front of the nose, right; the raised air intake beside the bonnet; small cross on the nose
    k.box(.96, .30, .42, -.42, 2.10, A + .18, b=.045); k.box(.80, .17, .02, -.42, 2.09, A + .395, 'dark', .006); cross(k, .50, 2.11, A - .008, 'z', .13); k.cyl(.085, .62, -.90, 1.58, .98, n=16, b=.02); k.cyl(.12, .08, -.90, 1.90, .98, mt='dark', n=16, b=.02)
    # two doors behind, their crosses, the bumper across the whole width
    k.box(.030, 1.30, .03, 0, 1.68, Q - .005, 'dark', .003); k.box(1.72, .030, .03, 0, 1.06, Q - .005, 'dark', .003); [(cross(k, x, 1.84, Q - .008, 'z', .24, -1), k.box(.05, .20, .05, x * .16, 1.42, Q - .02, 'dark', .01)) for x in (-.48, .48)]
    k.box(2.10, .17, .22, 0, .68, -2.42, 'dark', .02); k.box(.34, .06, .22, .45, .60, -2.56, 'dark', .012); k.part = 'hull'

def ambu1(k):  # UAZ-452: rounded van, after photographs of army ones. Seams, beads and frames are wider than the real ones, or nothing of them is left at the size of the game
    k.part = 'amb'
    for s in (-1, 1): [k.wheel(s * .80, .39, z, .40, .22, s) for z in (1.16, -1.14)]; k.box(.10, .16, 4.0, s * .36, .58, 0, 'dark', .015); k.ring([(.165, -.05), (.165, .07), (.120, .07), (.120, -.05)], s * .67, 1.05, 2.09, n=26, ax='z'); k.cyl(.125, .05, s * .67, 1.05, 2.12, 'z', 'white', 24, b=.012); k.cyl(.065, .05, s * .72, .80, 2.06, 'z', 'orange', 14, b=.01); k.box(.10, .20, .05, s * .84, .92, -2.18, 'red', .012)
    [k.cyl(.07, 1.5, 0, .40, z, 'x', 'dark', 12) for z in (1.16, -1.14)]; P = [(.88, 2.06, .945), (1.22, 2.08, .96), (1.34, 2.04, .95), (1.86, 1.78, .88), (2.02, 1.56, .80), (2.08, 1.20, .74), (2.08, -1.70, .74), (2.02, -2.0, .80), (1.84, -2.12, .88), (1.30, -2.17, .95), (.88, -2.16, .945)]; k.loft(P, b=.06)
    # below the sill: the arches reach .3 m up into the sides, dark behind
    k.box(1.18, .34, 3.96, 0, .73, -.05, 'dark', .02); [k.prism([(.90, 2.055), (.56, 1.97), (.56, 1.64), (.87, 1.46), (.87, .86), (.56, .66), (.56, -.64), (.87, -.84), (.87, -1.44), (.56, -1.62), (.56, -2.13), (.90, -2.155)], s * .60, s * .935, b=.016) for s in (-1, 1)]
    k.prism([(.56, 1.93), (.90, 2.02), (.90, 2.055), (.56, 1.97)], -.62, .62, b=.01); k.prism([(.56, -2.09), (.90, -2.11), (.90, -2.155), (.56, -2.13)], -.62, .62, b=.01)
    # face: two big panes, the grille in its mouth, bumper with its horns
    m = k.at(0, 1.605, 1.925, -.46); k.box(1.66, .54, .04, 0, 0, 0, b=.016); [k.box(.77, .44, .02, x, 0, .022, 'glass', .006) for x in (-.405, .405)]; [k.rod([(x + .1, -.24, .04), (x - .24, -.06, .04)], .014, 'dark', 6) for x in (-.36, .44)]; k.M = m
    k.box(.94, .34, .07, 0, .90, 2.06, b=.03); k.box(.78, .22, .05, 0, .89, 2.085, 'dark', .02); k.box(.46, .10, .03, 0, .63, 2.245, 'white', .006); k.box(1.88, .14, .12, 0, .62, 2.17, 'pack', .03); k.box(1.84, .12, .09, 0, .62, -2.24, 'pack', .03)
    for s in (-1, 1):
        L = math.atan2(.07, .52); X = lambda y: .95 - max(0, y - 1.34) * .135
        # window of the door with its quarter light, two long ones behind: the first is frosted and carries the cross beside it
        for z, w in ((1.16, .74), (-.42, .74), (-1.36, .74)): m = k.at(s * (X(1.62) + .004), 1.62, z, 0, 0, s * L); k.box(.045, .46, w, 0, 0, 0, b=.018); k.box(.03, .36, w - .11, s * .016, 0, 0, 'glass', .006); k.box(.03, .37, .035, s * .020, 0, .14 if z > 0 else 0, b=.005); k.M = m
        for z in (1.58, .70, .06): k.box(.03, 1.18, .035, s * .945, 1.22, z, 'dark', .003, rz=s * .045)
        k.box(.045, .05, 3.96, s * .955, 1.325, -.06, b=.016); k.box(.05, .045, 3.50, s * .885, 1.895, -.16, b=.016); cross(k, s * .945, 1.62, .38, 'x', .17, s)  # swage and gutter
        [k.box(.05, .045, .15, s * .965, 1.20, z, 'dark', .012) for z in (.84, -.06)]; k.box(.03, .16, .14, s * .955, .98, -.52, 'dark', .02)
        k.box(.05, .26, .17, s * 1.14, 1.60, 1.70, 'dark', .02); k.rod([(s * .92, 1.48, 1.68), (s * 1.12, 1.54, 1.70)], .018, 'dark', 6)
    # roof: pressed beads across it, flap of the vent, search light. The big cross is painted between them
    [k.box(1.34, .035, .06, 0, 2.088, z, b=.014) for z in (1.14, .68, -.20, -1.24)]; cross(k, 0, 2.094, -.72, 'y', .38); k.box(.34, .08, .30, -.42, 2.11, .44, b=.03); k.cyl(.07, .10, .44, 2.13, 1.42, 'z', 'steel', 16, b=.02); k.cyl(.03, .10, .44, 2.09, 1.42, mt='dark', n=8)
    k.box(.03, 1.2, .035, 0, 1.36, -2.165, 'dark', .003); [glass(k, .52, .36, x, 1.64, -2.14, .2, PI, .04) for x in (-.37, .37)]; cross(k, .40, 1.12, -2.18, 'z', .17, -1); k.part = 'hull'
def mlay0(k):  # Skorpion on the M548, after the drawing with its measures (5.75 m long, 2.54 m over the hull, 2.69 over the skirts) and photographs of one of the Bundeswehr. Six launchers, each on a turntable of its own: they ride leaning forward and turn outwards to throw
    F, B, H, D = 2.80, -2.80, 1.93, 1.42; tracks(k, [-1.35, -.69, .07, .81, 1.47], .300, (2.15, .58, .25), (-2.05, .50, .22), 1.08, .38)
    k.prism([(.42, -2.20), (.62, -2.74), (.94, B), (.94, 2.42), (.44, 2.20), (.42, 1.72)], -.88, .88, b=.02)
    # nose: upright down to the lamps, then it runs back under itself; a narrow deck in front of the windscreen
    k.prism([(H, 2.40), (H - .02, F - .05), (1.42, F), (.92, 2.40), (.92, .62), (H, .62)], -1.27, 1.27, b=.03)
    k.box(2.30, .04, .05, 0, 1.42, F + .002, 'dark', .006); k.box(1.20, .30, .05, 0, 1.68, F - .018, b=.02); k.box(.56, .13, .02, .0, 1.68, F + .012, 'white', .004); [k.rod([(s * .50, .98, 2.52), (s * .50, .90, 2.62), (s * .50, 1.06, 2.66)], .035, 'dark', 7) for s in (-1, 1)]
    for s in (-1, 1):
        k.cyl(.205, .07, s * .93, 1.69, F - .02, 'z', 'dark', 26, b=.01); k.cyl(.125, .10, s * .93, 1.69, F + .01, 'z', n=22, b=.02); k.cyl(.10, .02, s * .93, 1.69, F + .065, 'z', 'steel', 20, b=0); k.ring([(.225, -.02), (.225, .03), (.185, .03), (.185, -.02)], s * .93, 1.69, F + .03, 'paint', 26, 'z')
        # side wall of the bed, lower than the cab; the skirt over the track with its slots; rounded guards at both ends
        k.box(.16, .36, 3.05, s * 1.19, 1.11, -.925, b=.02); k.box(.09, .32, 4.30, s * 1.30, .82, -.08, b=.02);
        [k.box(.02, .10, .26, s * 1.348, .82, z, 'dark', .02) for z in (-.9, .9)]
        for z0, q in ((2.07, 1), (-2.23, -1)): k.prism([(.98, z0)] + [(.66 + math.cos(a) * .32, z0 + q * math.sin(a) * .36) for a in [i * PI / 12 for i in range(1, 6)]] + [(.62, z0 + q * .36), (.62, z0)], s * .88, s * 1.345, b=.015); k.cyl(.085, .02, s * 1.345, .78, z0 + q * .15, 'x', 'dark', 16, b=0)
        k.box(.28, .14, .07, s * 1.06, .93, B - .05, 'red', .02)
        # cab side: door with its handle, two steps let into the wall
        [k.box(.02, h, .05, s * 1.272, y, z, 'dark', .003) for h, y, z in ((.56, 1.64, 2.37), (.56, 1.64, 1.55))]; k.box(.02, .05, .86, s * 1.272, 1.36, 1.96, 'dark', .003); k.box(.05, .07, .18, s * 1.285, 1.76, 1.74, 'dark', .01); [k.box(.03, .14, .20, s * 1.268, 1.14, z, 'dark', .01) for z in (1.30, 1.84)]
        # mirror on its arm, tubes of the roll cage in front of the windscreen and behind the cab
        k.rod([(s * 1.20, 2.44, 2.34), (s * 1.38, 2.46, 2.38), (s * 1.38, 2.12, 2.38), (s * 1.24, 2.06, 2.38)], .020, 'dark', 7); k.box(.20, .34, .06, s * 1.38, 2.28, 2.40, 'dark', .03)
        k.rod([(s * 1.08, H - .02, 2.60), (s * 1.08, 2.66, 2.44), (s * 1.06, 2.90, 2.20), (s * 1.06, 2.96, 1.90), (s * 1.06, 2.88, 1.44), (s * 1.06, H - .02, 1.30)], .058, 'pack', 12)
    # cab above the sill: windscreen in three panes, a window in each door, canvas over hoops
    V = [(-1.25, H - .01, 1.40), (1.25, H - .01, 1.40), (1.25, H - .01, 2.49), (-1.25, H - .01, 2.49), (-1.17, 2.62, 1.48), (1.17, 2.62, 1.48), (1.17, 2.54, 2.28), (-1.17, 2.54, 2.28)]; k.add(V, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'paint', .04)
    k.add([(-1.12, 2.58, 1.50), (1.12, 2.58, 1.50), (1.12, 2.54, 2.20), (-1.12, 2.54, 2.20), (-.98, 2.70, 1.58), (.98, 2.70, 1.58), (.98, 2.64, 2.10), (-.98, 2.64, 2.10)], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'paint', .03)
    [glass(k, .66, .46, x, 2.235, 2.402, -.325, bar=.07) for x in (-.77, 0, .77)]; [k.rod([(x - .16, 1.98, 2.52), (x + .12, 2.24, 2.43)], .016, 'dark', 5) for x in (-.77, 0, .77)]
    [glass(k, .62, .44, s * 1.222, 2.24, 1.96, -.12, s * PI / 2, bar=.07) for s in (-1, 1)]; [k.box(.50, .30, .03, x, 2.28, 1.435, 'dark', .01, rx=.10) for x in (-.55, .55)]
    # ring on the cage with its machine gun
    [k.rod([(-1.06, 2.95, z), (1.06, 2.95, z)], .050, 'pack', 10) for z in (1.46, 2.14)]; k.ring([(.45, -.04), (.45, .04), (.33, .04), (.33, -.04)], 0, 3.00, 1.80, 'pack', 30, 'y')
    m = k.at(0, 3.17, 2.22, 0, .10); k.cyl(.050, .18, 0, -.10, -.04, mt='dark', n=10); k.box(.11, .13, .54, 0, 0, 0, 'dark', .015); k.cyl(.050, .56, 0, .01, .50, 'z', 'dark', 12); k.box(.15, .16, .20, .13, -.02, .02, 'dark', .02); k.box(.05, .10, .24, 0, -.02, -.36, 'dark', .015); k.M = m
    # behind the cab: covers of the engine, the silencer in its pierced jacket, the smaller pipe of the heater
    for x in (-.24, .74): k.box(.94, .03, .62, x, H + .008, .97, 'dark', .003); k.box(.86, .06, .55, x, H + .024, .97, b=.010)
    k.cyl(.125, .74, -1.02, H + .38, 1.10, mt='pack', n=22, b=.02); [k.cyl(.132, .04, -1.02, H + y, 1.10, mt='dark', n=22, b=.004) for y in (.10, .34, .58)]; k.cyl(.06, .20, -1.02, H + .84, 1.10, mt='dark', n=14, b=.01); k.cyl(.115, .62, 1.10, H + .42, 1.12, mt='pack', n=22, b=.02); k.rod([(1.10, H + .74, 1.12), (1.10, H + .84, 1.14), (1.02, H + .86, 1.34)], .045, 'dark', 9)
    k.box(2.54, .52, .05, 0, H - .26, .63, b=.015); k.box(1.1, .22, .03, 0, H - .22, .60, 'dark', .01)
    # bed: its deck is a little higher along the middle, and falls away at the stern under a laced cover
    k.along([(-1.24, 1.27), (-.98, D), (.98, D), (1.24, 1.27), (1.24, 1.0), (-1.24, 1.0)], -2.42, .64, b=.02); V = [(x, y, z) for z, l in ((-2.41, [(-1.20, 1.27), (-.90, D - .005), (.90, D - .005), (1.20, 1.27), (1.24, .95), (-1.24, .95)]), (B, [(-1.24, 1.13), (-1.10, 1.15), (1.10, 1.15), (1.24, 1.13), (1.24, .90), (-1.24, .90)])) for x, y in l]; k.add(V, [(0, 1, 2, 3, 4, 5), (6, 7, 8, 9, 10, 11)] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], 'paint', .02)
    k.box(2.52, .52, .06, 0, .87, B - .01, b=.02); k.box(.46, .12, .03, -.50, 1.00, B - .045, 'white', .004); k.box(.24, .18, .14, 0, .78, B - .05, 'dark', .03)
    for s in (-1, 1):
        for z in TURN0: k.cyl(.50, .05, s * .70, D + .012, z, n=36, b=.012); k.ring([(.475, -.01), (.475, .012), (.42, .012), (.42, -.01)], s * .70, D + .040, z, 'dark', 36, 'y')
    k.part = 'tube'; launcher(k, .70, D + .05, TURN0[0]); k.part = 'hull'
TURN0 = (.13, -.94, -1.98)  # where the launchers of the Skorpion stand along the bed; real.js puts the one that is baked on all six places
def launcher(k, x, y, z):  # a cradle between two trestles, and in it five flat magazines side by side, with the clips that hold them at their upper end
    k.box(.96, .10, .80, x, y + .05, z, 'pack', .02)
    for s in (-1, 1): [k.rod([(x + s * .485, y + .08, z + q * .36), (x + s * .485, y + .52, z + .03)], .042, 'pack', 8) for q in (-1, 1)]; k.cyl(.10, .07, x + s * .50, y + .52, z + .03, 'x', 'dark', 18, b=.012)
    m = k.at(x, y + .54, z + .02, -.70); k.box(.90, .10, .96, 0, -.28, -.02, 'pack', .02); k.box(.90, .44, .30, 0, -.05, -.38, 'pack', .03)
    for i in range(5): q = (i - 2) * .176; k.box(.122, .50, .88, q, .02, .02, 'pack', .02)
    k.box(.86, .46, .80, 0, .0, .02, 'dark', .01)
    for s in (-1, 1): k.prism([(-.32, -.46), (-.32, .42), (-.02, .30), (.14, -.16), (.06, -.50)], s * .445, s * .475, 'pack', .01)
    k.box(.96, .09, .09, 0, .25, .50, 'pack', .02); [k.box(.120, .34, .05, (i - 2) * .176, -.02, .465, 'dark', .006) for i in range(5)]
    k.M = m
def mlay1(k):  # GMZ-2: the long low deck over the engine in front, the tall box of the mine store behind it, and at the stern the plough, carried folded up over the chute
    F, B, T = 3.50, -3.52, 2.02; Z = [-2.40, -1.54, -.76, .02, .98, 1.70, 2.42]
    tracks(k, Z, .36, (3.15, .76, .31), (-3.17, .66, .28), 1.27, .48, ret=[(z, 1.0) for z in (2.05, .50, -1.15)], link=.19)
    for s in (-1, 1): [k.box(.035, .22, .065, s * 1.405, .41 + math.cos(a) * .17, z + math.sin(a) * .17, b=.008, rx=a) for z in Z for a in [i * PI / 2.5 + z for i in range(5)]]  # five spokes of the dished wheels
    k.prism([(.44, B + .50), (.84, B + .05), (1.16, B), (1.16, F - .25), (.96, F), (.80, F - .05), (.44, F - .78)], -1.0, 1.0, b=.02)
    for s in (-1, 1):
        k.box(.58, .04, 6.30, s * 1.31, 1.17, -.30, b=.010); k.box(.025, .11, 6.30, s * 1.605, 1.13, -.30, b=.008)
        A = [(.68, F + .13), (.88, F + .12), (1.05, F + .03), (1.16, F - .13), (1.205, F - .36), (1.19, F - .62)]
        for p, q in zip(A, A[1:]): L = math.dist(p, q); k.box(.58, .035, L + .03, s * 1.31, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.010, rx=-math.atan2(p[0] - q[0], p[1] - q[1]))
        k.box(.54, .36, .035, s * 1.31, 1.00, B + .02, b=.010, rx=-.25); k.box(.16, .11, .05, s * 1.34, 1.32, B - .03, 'red', .015)
        k.box(.13, .30, .12, s * .74, .80, F - .02, b=.03); k.cyl(.10, .10, s * .74, .68, F + .05, 'x', 'dark', 14, b=.02)
    # one smooth glacis from the cupola down to the nose, as wide as the hull; on its right half the deck over the engine stands up, with an upright face in front and its inner end cut slantwise
    k.loft([(1.16, .10, 1.46), (1.70, .10, 1.42), (1.66, 1.25, 1.41), (1.25, 2.62, 1.38), (1.17, 2.88, 1.40)], b=.02); k.loft([(1.08, 2.0, 1.02), (1.286, 2.5, 1.02), (.98, F + .03, 1.00), (.84, F - .04, 1.00)], b=.015)
    R = [(-1.415, .05), (-1.400, 2.42), (-.10, 2.42), (.24, 1.24), (.24, .05)]; V = [(x, 1.18, z) for x, z in R] + [(x, 1.745 - .05 * z, z) for x, z in R]; k.add(V, [(0, 1, 2, 3, 4), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)], 'paint', .025)
    left = lambda x, z: k.at(x, 1.66 - (z - 1.25) * .299, z, .291); right = lambda x, z: k.at(x, 1.745 - .05 * z, z, .05)
    for z in (.66, 1.62): m = right(-1.07, z); k.box(.64, .08, .56, 0, .01, 0, b=.018); k.box(.50, .03, .42, 0, .045, 0, 'dark', .004); k.M = m  # the two grilles over the engine
    m = right(-.25, 1.16); k.box(.66, .036, .98, 0, .016, 0, 'dark', .003); k.box(.56, .07, .86, 0, .035, 0, b=.016); k.M = m
    m = left(.66, 1.86); k.cyl(.36, .05, 0, .012, 0, mt='dark', n=28, b=.005); k.cyl(.30, .09, 0, .035, 0, n=28, b=.02); k.box(.44, .09, .10, 0, .06, .36, b=.015); k.box(.34, .05, .03, 0, .07, .415, 'dark', .004); k.M = m  # the driver's hatch with its periscopes
    m = left(0, 3.16); k.box(1.72, .20, .05, 0, .10, 0, b=.015); [k.box(.07, .16, .16, q, .07, -.09, b=.012) for q in (-.72, .72)]; k.M = m; [k.box(.09, .12, .09, x, 1.66 - (z - 1.25) * .299 + .05, z, b=.012) for x, z in ((.30, 2.60), (.94, 2.50), (-.62, 2.72))]
    # exhaust: a box with one dark mouth on the right mudguard; both headlamps in hoods like horns
    k.box(.30, .30, .52, -1.40, 1.33, 2.20, b=.025); k.box(.02, .20, .38, -1.555, 1.33, 2.20, 'dark', .004); [k.box(.03, .035, .40, -1.562, 1.28 + i * .10, 2.20, b=.006) for i in range(2)]
    for s in (-1, 1): k.cyl(.19, .36, s * 1.14, 1.40, 2.84, 'z', n=26, r2=.235, b=.02); k.prism([(1.16, 2.20), (1.34, 2.20), (1.56, 2.70), (1.56, 2.84), (1.16, 2.96)], s * 1.14 - .17, s * 1.14 + .17, b=.03); k.cyl(.195, .02, s * 1.14, 1.40, 3.025, 'z', 'dark', 24, b=0); k.cyl(.145, .03, s * 1.14, 1.40, 3.04, 'z', 'steel', 22, b=0)
    # the store: upright walls that lean in a little, its front runs straight across
    V = [(x * w, y, z) for w, y in ((1.035, 1.17), (1, T)) for x, z in ((1.40, .30), (-1.40, .30), (-1.40, B + (.02 if y < T else .12)), (1.40, B + (.02 if y < T else .12)))]; k.add(V, [(0, 1, 2, 3), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], 'paint', .025)
    l = lambda s, y: s * (1.449 - (y - 1.17) * .0577)
    def panel(s, z0, z1, y0, y1, hinge):  # a door in a wall: dark joint, plate, two hinges
        y, z = (y0 + y1) / 2, (z0 + z1) / 2; m = k.at(l(s, y), y, z, 0, 0, s * .0577); k.box(.036, y1 - y0 + .16, z1 - z0 + .16, 0, 0, 0, 'dark', .003); k.box(.07, y1 - y0, z1 - z0, 0, 0, 0, b=.012); [k.box(.09, .09, .13, s * .02, q * (y1 - y0) * .30, hinge * (z1 - z0) / 2, b=.014) for q in (-1, 1)]; k.M = m
    [panel(s, -3.16, -2.34, 1.34, 1.80, 1) for s in (-1, 1)]; panel(-1, .36, .96, 1.28, 1.64, 1)
    for s in (-1, 1):
        for z in (-.45, -1.45): k.box(.10, .07, .16, l(s, 1.86) + s * .03, 1.86, z, b=.014); k.box(.10, .07, .16, l(s, 1.36) + s * .03, 1.36, z - .22, b=.014)
        for i in range(3): m = k.at(l(s, 1.90) + s * .05, 1.90, -3.28 + i * .19, .55, 0, -s * .5); k.cyl(.068, .36, 0, .05, 0, n=14, b=.015); k.cyl(.050, .02, 0, .235, 0, mt='dark', n=12, b=0); k.M = m
        k.box(.05, .08, .66, l(s, 1.80) + s * .02, 1.80, -3.08, b=.01)
    # on the left flank a folded frame of tube and two slanting rods
    Y = 1.53; [k.rod([(Y, *q) for q in l], .040, 'paint', 8) for l in (((1.24, -.10), (1.70, .16), (1.90, -.22), (1.90, -.86), (1.70, -1.24), (1.24, -.98)), ((1.90, -.22), (1.34, -.40), (1.34, -.68), (1.90, -.86)))]; k.box(.07, .18, .34, Y, 1.40, -.54, b=.02)
    for z in (-1.42, -1.88): k.rod([(1.53, 1.24, z), (1.49, 1.94, z - .26)], .045, 'paint', 8); k.box(.07, .22, .20, 1.52, 1.28, z + .02, b=.02)
    # roof: two lids to load the mines through, handles, a rail, the socket of the aerial. No photograph shows it from above, so it stays plain
    for x in (-.69, .69):
        for z in (-1.57,): k.box(1.20, .036, .96, x, T + .014, z, 'dark', .003); k.box(1.04, .07, .80, x, T + .035, z, b=.018); [k.box(.16, .07, .10, x + q, T + .03, z + .40, b=.012) for q in (-.32, .32)]
    [k.rod([(x - .16, T, z), (x - .16, T + .09, z), (x + .16, T + .09, z), (x + .16, T, z)], .030, 'paint', 8) for x, z in ((-.60, -.28), (.62, -.50), (.62, -2.50), (.98, -3.00))]; k.box(2.70, .03, .07, 0, T + .008, -.86, b=.008)
    k.rod([(-1.28, T, .02), (-1.28, T + .12, -.06), (-1.28, T + .12, -1.96), (-1.28, T, -2.04)], .030, 'paint', 8); k.cyl(.075, .16, .10, T + .07, .40, n=14, b=.02); k.cyl(.030, .62, .10, T + .42, .40, mt='dark', n=8, b=0)
    # the commander's cupola on the left: eight slanted faces with windows in the front ones, on its ring a searchlight and the machine gun
    k.ring([(.60, 1.50), (.58, 1.68), (.42, 2.14), (0, 2.14), (0, 1.50)], .60, 0, .86, 'paint', 8, 'y'); k.loft([(1.60, .84, 1.16), (2.08, .74, 1.04), (2.08, .20, 1.04), (1.60, .20, 1.16)], (.16, 1), b=.02)
    for a in (PI / 8, PI * 3 / 8, PI * 5 / 8, PI * 7 / 8): glass(k, .25, .15, .60 + math.cos(a) * .472, 1.92, .86 + math.sin(a) * .472, -.33, math.atan2(math.cos(a), math.sin(a)), bar=.06)
    k.hatch(.60, 2.14, .82, .31, 4, 1.9, .8)
    m = k.at(.60, 2.30, 1.02, -.10); k.box(.14, .16, .52, -.14, .04, .02, 'dark', .02); k.cyl(.036, .84, -.14, .07, .66, 'z', 'dark', 10, b=.004); k.box(.16, .22, .26, .03, .0, .02, 'round', .025); k.cyl(.15, .17, .28, .06, .06, 'z', n=20, b=.03); k.cyl(.125, .02, .28, .06, .155, 'z', 'steel', 18, b=0); k.box(.56, .07, .09, .06, -.09, -.02, b=.012); k.M = m
    # the operator's tower at the back on the right, from where the plough is watched; beside it the roof is flat
    V = [(-.70 + sx * (.64 if h == 0 else .44), T - .02 + h, -2.78 + sz * (.68 if h == 0 else .46)) for h in (0, .36) for sx in (-1, 1) for sz in (-1, 1)]; k.add(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'paint', .025); [glass(k, .34, .13, -.70, T + .17, -2.78 + e * .575, -.55, 0 if e > 0 else PI, bar=.05) for e in (-1, 1)]; glass(k, .34, .13, -1.245, T + .17, -2.78, -.52, -PI / 2, bar=.05); k.hatch(-.70, T + .34, -2.78, .30, 4, .4, 1.5)
    # stern: on the right a spare toothed ring, on the left spare links of the track and a post the plough is locked to
    k.ring([(.37, -.04), (.37, .05), (.25, .05), (.25, -.04)], -1.02, 1.58, B - .03, 'paint', 28, 'z'); [k.box(.10, .11, .07, -1.02 + math.cos(q) * .40, 1.58 + math.sin(q) * .40, B - .04, b=.015, rz=q) for q in [i * PI / 6 for i in range(12)]]; k.cyl(.24, .03, -1.02, 1.58, B + .01, 'z', 'dark', 24, b=0)
    [k.box(.22, .22, .08, 1.02 + q * .14, 1.47 + i * .28, B - .02, b=.02) for i in range(2) for q in (-1, 1)]; k.box(.11, .96, .11, .50, 1.68, B - .03, b=.018); [k.box(.16, .22, .12, s * .74, .96, B, b=.02) for s in (-1, 1)]; k.box(1.50, .26, .16, -.25, 1.24, B - .06, b=.02)
    # ---- what swings on the bar at (-.25, 1.24, -3.60), drawn as it is carried: the chute for the mines hangs below, over it the plough with its two curved shares in a frame of bent tube
    k.part = 'plough'; X = -.25; k.cyl(.10, 1.36, X, 1.24, -3.64, 'x', 'dark', 16)
    k.prism([(.92, -3.66), (1.32, -3.58), (1.80, -4.74), (1.38, -5.02)], X - .50, X + .50, b=.03); k.prism([(1.00, -3.80), (1.36, -4.90), (1.33, -4.95), (.95, -3.74)], X - .42, X + .42, 'dark', .01); k.prism([(1.50, -4.02), (1.74, -3.98), (2.04, -4.70), (1.74, -4.86)], X - .36, X + .36, b=.025); k.box(.56, .20, .03, X, 1.90, -4.80, 'dark', .008, rx=.52); [k.box(.07, .12, .86, X + s * .53, 1.55, -4.28, b=.015, rx=.40) for s in (-1, 1)]
    for s in (-1, 1):
        k.rod([(X + s * .52, 1.36, -3.66), (X + s * .54, 2.10, -3.72), (X + s * .50, 2.46, -3.88), (X + s * .42, 2.60, -4.16), (X + s * .36, 2.52, -4.46)], .075, 'paint', 12)
        # a share: a plate that starts upright in the middle and turns outwards towards its rear edge
        R = [[(X + s * w, y, z) for y, w in ((1.98 + i * .05, .06 + i * .08), (2.30 + i * .05, .14 + i * .17), (2.62 + i * .045, .20 + i * .25))] for i, z in enumerate((-4.02, -4.34, -4.66, -4.96))]; V = [p for r in R for p in r]; W = [(x + s * .05, y - .015, z) for x, y, z in V]; f = lambda i, j: i * 3 + j
        k.add(V + W, [(f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)) for i in range(3) for j in range(2)] + [(12 + f(i, j), 12 + f(i, j + 1), 12 + f(i + 1, j + 1), 12 + f(i + 1, j)) for i in range(3) for j in range(2)] + [(f(i, j), 12 + f(i, j), 12 + f(i + 1, j), f(i + 1, j)) for i in range(3) for j in (0, 2)] + [(f(i, j), f(i, j + 1), 12 + f(i, j + 1), 12 + f(i, j)) for i in (0, 3) for j in range(2)], 'paint', .006)
        k.ram((X + s * .30, 1.50, -3.70), (X + s * .28, 2.34, -4.20), .060, .5)
    k.box(1.00, .09, .10, X, 2.58, -4.14, b=.018); k.box(.30, .10, .90, X, 1.96, -4.44, 'dark', .01, rx=.14); k.part = 'hull'
def side(k, *l):
    for i, f in enumerate(l): m = k.at(0, 0, AWAY * i); f(k); k.M = m
def svc0(k): side(k, fixer0, ambu0)
def svc1(k): side(k, fixer1, ambu1)
