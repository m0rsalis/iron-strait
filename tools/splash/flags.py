# The flags of the eight armies as they were in 1985, 2000 x 1200, for the pictures at the end of a match.   usage: python flags.py <outDir>
import sys, math; from PIL import Image, ImageDraw
W, H, K = 2000, 1200, 2; OUT = sys.argv[1]; R, G = (150, 22, 30), None
def new(c): i = Image.new('RGB', (W * K, H * K), c); return i, ImageDraw.Draw(i)
def rect(d, x0, y0, x1, y1, c): d.rectangle([x0 * W * K, y0 * H * K, x1 * W * K - 1, y1 * H * K - 1], fill=c)
def star(d, x, y, r, c, q=.382, t=0): d.polygon([(x + math.sin(t + i * math.pi / 5) * (r if i % 2 == 0 else r * q), y - math.cos(t + i * math.pi / 5) * (r if i % 2 == 0 else r * q)) for i in range(10)], fill=c)
def ring(d, x, y, r, w, c): d.ellipse([x - r, y - r, x + r, y + r], outline=c, width=int(w))
WH, BL, BK, GO = (226, 220, 206), (24, 38, 92), (20, 19, 20), (214, 160, 40)
def usa():
    i, d = new(WH); [rect(d, 0, k / 13, 1, (k + 1) / 13, (158, 24, 38)) for k in range(0, 13, 2)]; rect(d, 0, 0, .4, 7 / 13, (34, 40, 84)); w, h = .4 * W * K, 7 / 13 * H * K
    for r in range(9):
        for c in range(6 - r % 2): star(d, w * (1 + 2 * c + r % 2) / 12, h * (r + 1) / 10, h * .038, WH)
    return i
def ussr():
    i, d = new((160, 20, 24)); x, y, s = .165 * W * K, .285 * H * K, .115 * H * K; star(d, x, y - s * 1.62, s * .42, GO); star(d, x, y - s * 1.62, s * .25, (160, 20, 24))
    n = 60; o = [(x + math.sin(a) * s * 1.05, y - math.cos(a) * s * 1.05) for a in [math.radians(-8 + 238 * k / n) for k in range(n + 1)]]; q = [(x - s * .13 + math.sin(a) * s * .86, y - s * .10 - math.cos(a) * s * .86) for a in [math.radians(4 + 212 * k / n) for k in range(n + 1)]]; d.polygon(o + q[::-1], fill=GO) # the blade
    def bar(x0, y0, x1, y1, w): a = math.atan2(y1 - y0, x1 - x0) + math.pi / 2; p, r = math.cos(a) * w / 2, math.sin(a) * w / 2; d.polygon([(x0 + p, y0 + r), (x1 + p, y1 + r), (x1 - p, y1 - r), (x0 - p, y0 - r)], fill=GO)
    bar(x - s * .62, y + s * .70, x - s * 1.05, y + s * 1.10, s * .26); bar(x - s * .42, y - s * .42, x + s * .98, y + s * 1.02, s * .21); bar(x - s * .78, y - s * .20, x - s * .16, y - s * .80, s * .40); return i
def uk():
    i, d = new((22, 34, 88)); w, h = W * K, H * K; red, D = (164, 24, 38), math.hypot(w, h)
    def dia(x0, y0, x1, y1, t, c, off=0): a = math.atan2(y1 - y0, x1 - x0) + math.pi / 2; ox, oy = math.cos(a) * off, math.sin(a) * off; p, r = math.cos(a) * t / 2, math.sin(a) * t / 2; d.polygon([(x0 + p + ox, y0 + r + oy), (x1 + p + ox, y1 + r + oy), (x1 - p + ox, y1 - r + oy), (x0 - p + ox, y0 - r + oy)], fill=c)
    dia(0, 0, w, h, h / 5, WH); dia(0, h, w, 0, h / 5, WH); c = (w / 2, h / 2); u = h / 15
    dia(0, 0, *c, u, red, u / 2); dia(*c, w, h, u, red, -u / 2); dia(0, h, *c, u, red, u / 2); dia(*c, w, 0, u, red, -u / 2)
    rect(d, 0, 1 / 3, 1, 2 / 3, WH); rect(d, .4, 0, .6, 1, WH); rect(d, 0, .4, 1, .6, red); rect(d, .44, 0, .56, 1, red); return i
def cs(): i, d = new(WH); rect(d, 0, .5, 1, 1, (172, 26, 34)); d.polygon([(0, 0), (W * K / 2, H * K / 2), (0, H * K)], fill=(26, 52, 112)); return i
def ger(e=False):
    i, d = new(BK); rect(d, 0, 1 / 3, 1, 2 / 3, (168, 24, 24)); rect(d, 0, 2 / 3, 1, 1, GO)
    if e: # wreath of rye, hammer and compasses
        x, y, r = W * K / 2, H * K / 2, H * K * .235; d.ellipse([x - r, y - r, x + r, y + r], fill=GO); d.ellipse([x - r * .80, y - r * .80, x + r * .80, y + r * .80], fill=(168, 24, 24))
        for k in range(34):
            for s in (-1, 1): a = math.radians(14 + k * 4.6); p, q = x + s * math.sin(a) * r * .90, y - math.cos(a) * r * .90; t = a * s + s * .5; d.line([(p - math.sin(t) * r * .07, q + math.cos(t) * r * .07), (p + math.sin(t) * r * .07, q - math.cos(t) * r * .07)], fill=(120, 84, 16), width=int(r * .022))
        w = int(r * .085); d.line([(x, y - r * .58), (x - r * .36, y + r * .46)], fill=GO, width=w); d.line([(x, y - r * .58), (x + r * .36, y + r * .46)], fill=GO, width=w); d.ellipse([x - r * .09, y - r * .68, x + r * .09, y - r * .50], fill=GO); d.line([(x, y - r * .30), (x, y + r * .56)], fill=GO, width=int(r * .11)); d.rectangle([x - r * .30, y - r * .38, x + r * .26, y - r * .16], fill=GO)
        [d.polygon([(x - r * .42, y + r * u), (x + r * .42, y + r * u), (x + r * .36, y + r * (u + .09)), (x - r * .36, y + r * (u + .09))], fill=c) for u, c in ((.80, BK), (.89, (168, 24, 24)), (.98, GO))]
    return i
def fr(): i, d = new((24, 42, 106)); rect(d, 1 / 3, 0, 2 / 3, 1, WH); rect(d, 2 / 3, 0, 1, 1, (170, 26, 36)); return i
def pl(): i, d = new(WH); rect(d, 0, .5, 1, 1, (176, 24, 44)); return i
for n, f in enumerate((usa, ussr, uk, cs, ger, lambda: ger(True), fr, pl)): f().resize((W, H), Image.LANCZOS).save(f'{OUT}/flag{n}.png')
