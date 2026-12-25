# Draws the grass sprites: 8 tufts in a 4 x 2 atlas. RGB = shade of the blade (grey) and dryness, A = coverage.
# r: brightness along the blade, g: how dry the blade is, b: height above the root. Usage: python grass.py out.png
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw
W, H, SS = 256, 256, 4; random.seed(11); out = Image.new('RGBA', (W * 4, H * 2))
def blade(d, x0, y0, L, lean, curl, w, sh, dry):
    n = 14; pts = []; x, y, a = x0, y0, lean
    for i in range(n + 1): pts.append((x, y, a)); x += math.sin(a) * L / n; y -= math.cos(a) * L / n; a += curl / n
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n; (xa, ya, aa), (xb, yb, ab) = pts[i], pts[i + 1]; wa, wb = w * (1 - t0 ** 2.2) + .5, w * (1 - t1 ** 2.2) + .3
        L0, R0 = (xa - math.cos(aa) * wa, ya - math.sin(aa) * wa), (xa + math.cos(aa) * wa, ya + math.sin(aa) * wa); L1, R1 = (xb - math.cos(ab) * wb, yb - math.sin(ab) * wb), (xb + math.cos(ab) * wb, yb + math.sin(ab) * wb)
        v = sh * (.30 + .70 * t0 ** .8); c = lambda k: (int(255 * min(1, v * k)), int(255 * min(1, dry + t0 * .25)), int(255 * min(1, (y0 - ya) / (H * SS * .95))), 255)
        d.polygon([L0, (xa, ya), (xb, yb), L1], fill=c(.82)); d.polygon([(xa, ya), R0, R1, (xb, yb)], fill=c(1.08))
for k in range(8):
    im = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(im); tall = k >= 6; n = [34, 40, 28, 44, 36, 30, 22, 18][k]; bl = []  # blades are drawn thick: on screen a tuft is only 30 to 60 pixels wide
    for i in range(n):
        u = random.gauss(0, .16); x = W * SS * (.5 + max(-.33, min(.33, u))); edge = abs(u) / .34; L = H * SS * random.uniform(.30, .80 if not tall else .94) * (1 - edge * .45)
        bl.append((random.random(), x, L, u * 2.0 + random.gauss(0, .2), random.gauss(0, .5) + u * 1.8, random.uniform(9, 17) * SS / 4 * (1 if not tall else .62), random.uniform(.55, 1.0), random.uniform(0, .5) if random.random() < .65 else random.uniform(.6, 1)))
    for q, x, L, le, cu, w, sh, dr in sorted(bl): blade(d, x, H * SS * (.76 + .24 * q * (1 - (abs(x / W / SS - .5) / .36) ** 2 * .9)), L * .8, le, cu, w, sh * (.45 + .55 * q), dr)
    if tall:
        for i in range(9):
            x = W * SS * random.uniform(.32, .68); le = random.gauss(0, .13); L = H * SS * random.uniform(.7, .92); blade(d, x, H * SS - 2, L, le, le, 5 * SS / 4, .8, .95)
            for j in range(26): t = random.uniform(.74, 1); cx = x + math.sin(le * (1 + t * .5)) * L * t + random.gauss(0, 5); cy = H * SS - math.cos(le) * L * t; d.ellipse([cx - 11, cy - 15, cx + 11, cy + 15], fill=(215, 255, 230, 255))
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; p = (a[..., :3] * al).reshape(H, SS, W, SS, 3).mean((1, 3)); q = al.reshape(H, SS, W, SS, 1).mean((1, 3)); rgb = p / np.maximum(q, 1e-3)
    # spread colour into empty texels so mipmaps have no dark fringe
    mean = (p.sum((0, 1)) / q.sum()); rgb = np.where(q > .02, rgb, mean * np.linspace(1.1, .5, H)[:, None, None]); out.paste(Image.fromarray(np.concatenate([rgb, q * 255], -1).clip(0, 255).astype(np.uint8)), ((k % 4) * W, (k // 4) * H))
out.save(sys.argv[1], optimize=True); print(out.size)
