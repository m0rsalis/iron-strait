# Builds every sound effect of the game from the Sonniss GDC bundles.
# usage: uv run --with numpy,scipy,soundfile python tools/audio.py <folder holding sonniss-audio and sonniss-audio-archive> <scratch folder> <project>/public/audio [name,name | voices | check]
# Sources are read in place and every intermediate is deleted after use. click.m4a and static.m4a are kept from the first version and are not rebuilt here.
# Loops are stored with .12 s of themselves on both sides, so the player can loop [.06, .06 + L] and AAC priming never makes a seam.
import sys, os, glob, subprocess, zlib, concurrent.futures as cf
from math import gcd
import numpy as np
SR = 48000; PAD = .12
# short name: path pattern below the bundle roots
SRC = {
 'chief_ext': '*Chieftain*/Chieftain_t4*', 'chief_drive': '*Chieftain*/Chieftain_t6*', 'chief_idle': '*Chieftain*/Chieftain_t9*', 'sherm': '*Sherman*/*left*', 'siren': '*Sherman*/*siren*',
 'war_ext': '*Warrior*/WR_EXT_Start*', 'war_int': '*Warrior*/WR_ONBD*', 'war_tur': '*Warrior*/WR_INT*', 'taj_drive': '*Tanks and Jet/*Driving*', 'taj_cannon': '*Tanks and Jet/*Cannon*', 'taj_jet': '*Tanks and Jet/*Gripen*',
 'wl_cannon': '*Warfare Library/*t1b*', 'wl_mg': '*Warfare Library/*t2_mg*', 'wl_whiz': '*Warfare Library/*t3*', 'm4': '*Coll Anderson - Guns/*M4 Shots*', 'c50': '*Coll Anderson - Guns/*.50*', 'c38': '*Coll Anderson - Guns/*.38*', 'mortar': '*Coll Anderson - Guns/*Mortar*',
 'gm7': '*Guns, Bullets*/explosion_large_07*', 'flyby': '*Guns, Bullets*/bullet_flyby*', 'gmfar': '*Explosion Sound Pack/*far_distant*', 'gm8': '*Explosion Sound Pack/*large_08*', 'gm3': '*Explosion Sound Pack/*no_tail*', 'gmed': '*Explosion Sound Pack/*med_long*',
 'mine2': '*War Zone*/*mine-explosion-002*', 'mine7': '*War Zone*/*mine-explosion-007*', 'wh20': '*War Zone*/*whooshe-020*', 'ex8': '*Olivier*Explosions/Explosion 8*', 'quake': '*Olivier*Explosions/Earth*', 'volc': '*Olivier*Explosions/Volc*', 'bimp': '*Olivier*Explosions/Bullet*',
 'heli': '*Aviation/Helicopter*', 'truck': '*Pass-By - Trains, Trucks*/VEHFrght*', 'boat': '*/BOATMotr_Diesel*', 'ferry': '*Chain Ferry/*engine start*', 'chain': '*Chain Ferry/*rattle close*', 'rocket': '*STEAMPUNK*/*Rocket Launcher*', 'flame': '*STEAMPUNK*/*Flamer*',
 'splash': '*Rocks Momentum/*Splash*', 'camp': '*Campfire*/24 *', 'rain': '*City Rain/RAINConc*', 'storm': '*/STORM_Texas*', 'thun': '*/THUN_Interior*', 'trees': '*/AMBPark_Berlin*Strong Wind*', 'howl': '*Extreme Winds*/WINDDsgn*', 'waves': '*Rocky Coast*/*Medium Waves*', 'meadow': '*Highlands*/*Meadow*',
 'dirt': '*Rocks/soil and dirt debris heavy*', 'rocks': '*Rocks/rock tumble*', 'house': '*Rocks Momentum/*Collapsed*', 'dirtcol': '*Foley Elements Rocks*/dirt_collapse*', 'bricks': '*You Me*/Brick_bricks*', 'slide': '*Part 02/Crumbling*', 'rockdirt': '*Part 02/Multiple*', 'scrap': '*Junk and Debris/Pile*',
 'mdeb1': '*Metal Debris/*debris_055*', 'mdeb2': '*Metal Debris/*debris_097*', 'rust8': '*Black Metal/dry rusty*collapse*', 'rust20': '*Black Metal/dry hard*', 'tankhit': '*Heavy Metal Impact*/*large_tank*', 'fdoor': '*Heavy Metal Impact*/*factory_door*', 'bolt': '*Metal Hits*/*Bolt_Lock*', 'scrape': '*Heavy Metal!/Metal Scrape Squeak*', 'saiga': '*Gun Foley*/SAIGA*',
}
ROOT = TMP = ''
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly, fftconvolve

def load(k, a=0, b=None):  # reads only the seconds asked for, straight from the bundle: nothing is cached on disk
    import soundfile as sf
    r = sorted(p for R in ('sonniss-audio', 'sonniss-audio-archive/20*') for p in glob.glob(f'{ROOT}/{R}/{SRC[k]}') if p.lower().endswith('.wav')); assert r, ('source not found', k)
    sr = sf.info(r[0]).samplerate; m = .05 if a > .05 else a; i = int((a - m) * sr); x, _ = sf.read(r[0], start=i, stop=None if b is None else int((b + .05) * sr), dtype='float32', always_2d=True); x = x[:, :2]
    if sr != SR: g = gcd(sr, SR); x = resample_poly(x, SR // g, sr // g, axis=0)
    j = round((a - i / sr) * SR); return x[j:] if b is None else x[j:j + int((b - a) * SR)]
# ---- small signal kit; every sound is a float array (samples, 1 or 2 channels) ----
def seg(k, a, b, ch=None):
    x = load(k, a, b).astype(float); return x if ch is None or x.shape[1] == ch else x.mean(1, keepdims=True) if ch == 1 else np.repeat(x, 2, 1)
def shot(k, a, ln, ch=2, th=.12, pre=.0012):  # starts on the transient: first sample above th x peak
    x = seg(k, a, a + ln + .4, ch); m = np.abs(x).max(1); i = int(np.argmax(m > th * m[:int(.5 * SR)].max())); i = max(0, i - int(pre * SR)); x = x[i:i + int(ln * SR)].copy(); n = 24; x[:n] *= np.linspace(0, 1, n)[:, None]; return x
def filt(x, f, kind, o=2, zero=False): s = butter(o, f, kind, fs=SR, output='sos'); return (sosfiltfilt if zero else sosfilt)(s, x, axis=0)
def hp(x, f, o=2, z=False): return filt(x, f, 'highpass', o, z)
def lp(x, f, o=2, z=False): return filt(x, f, 'lowpass', o, z)
def bp(x, a, b, o=2, z=False): return filt(x, (a, b), 'bandpass', o, z)
def rate(x, r):  # play faster (r > 1) or slower, like a tape
    if abs(r - 1) < 1e-4: return x
    n = int(len(x) / r); y = lp(x, min(.48 * SR, .46 * SR / r), 6, len(x) > 400) if r > 1 else x; t = np.arange(n) * r; return np.stack([np.interp(t, np.arange(len(y)), y[:, c]) for c in range(y.shape[1])], 1)
def fade(x, out, inn=0):
    x = x.copy(); n = min(len(x), int(out * SR)); x[len(x) - n:] *= (np.cos(np.linspace(0, np.pi, n)) * .5 + .5)[:, None]; m = int(inn * SR)
    if m: x[:m] *= np.linspace(0, 1, m)[:, None]
    return x
def decay(x, t, hold=0): t0 = np.arange(len(x)) / SR; return x * np.exp(-np.maximum(0, t0 - hold) / t)[:, None]
def sat(x, d): return np.tanh(x * d) / np.tanh(d)
def unit(x): return x / max(1e-9, np.abs(x).max())
def mix(ln, ch, *layers):  # layers: (sound, gain, start s)
    o = np.zeros((int(ln * SR), ch))
    for x, g, *t in layers:
        i = int((t[0] if t else 0) * SR); x = x if x.shape[1] == ch else np.repeat(x, 2, 1) if ch == 2 else x.mean(1, keepdims=True); n = min(len(x), len(o) - i)
        if n > 0: o[i:i + n] += x[:n] * g
    return o
def thump(f0, f1, drop, dec, ln, drive=1.6, att=.002):  # the part you feel: a sine falling from f0 to f1
    t = np.arange(int(ln * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t / drop); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dec) * np.minimum(1, t / att); return fade(sat(y, drive)[:, None], ln * .3)
def rng(name): return np.random.default_rng(zlib.crc32(name.encode()))
def noise(n, r): return r.standard_normal((int(n), 1))
def wide(x, r, ms=14, lo=170):  # mono to stereo: short decorrelating noise filters above `lo`, bass stays in the middle
    x = x.mean(1, keepdims=True); low = lp(x, lo); hi = x - low; n = int(ms * SR / 1000); e = np.exp(-np.arange(n) / (n / 4)); out = []
    for _ in (0, 1): h = r.standard_normal(n) * e; h[0] += 2.2; h /= np.sqrt((h * h).sum()); out.append(fftconvolve(hi[:, 0], h)[:len(x)])
    return np.stack(out, 1) + low
def flat(x, w=.5, amt=1.0, bands=(220, 1800)):  # hold each band at a constant level, so a vehicle driving away becomes a steady one
    parts = []; rest = x
    for f in bands: l = lp(rest, f, 2, True); parts.append(l); rest = rest - l
    parts.append(rest); o = 0; n = int(w * SR); k = np.hanning(n); k /= k.sum()
    for p in parts: e = np.sqrt(np.maximum(1e-14, fftconvolve(np.pad((p * p).mean(1), (n, n), 'reflect'), k, 'same')[n:-n])); o = o + p * ((np.median(e) / e) ** amt)[:, None]
    return o
def loop(x, L, xf=.7, search=.05):
    # Picks the loop length whose ends correlate best, crossfades with gains that keep the power constant for that correlation, then trims the pitch by <1 % to land on exactly L seconds.
    n, k, s = int(L * SR), int(xf * SR), int(search * SR); assert len(x) >= n + k + s, ('too short for loop', len(x) / SR, L + xf + search)
    m = lp(x.mean(1, keepdims=True), 1200, 2, True)[:, 0]; h = m[:k]; best = (-2, n)
    for d in range(-s, s + 1, 6): q = m[n + d:n + d + k]; c = float(h @ q / np.sqrt((h @ h) * (q @ q) + 1e-12)); best = max(best, (c, n + d))
    c, n2 = best; t = np.linspace(0, 1, k)[:, None]; a, b = np.sin(t * np.pi / 2) ** 2, np.cos(t * np.pi / 2) ** 2; g = 1 / np.sqrt(a * a + b * b + 2 * max(0, c) * a * b)
    y = x[:n2].copy(); y[:k] = (x[:k] * a + x[n2:n2 + k] * b) * g; q = np.arange(n) * n2 / n; e = np.concatenate([y, y[:2]]); return np.stack([np.interp(q, np.arange(len(e)), e[:, i]) for i in range(e.shape[1])], 1)
def lay(k, a, L, xf=.7, r=1, tile=1, ch=1, f=None, fl=True):  # one looped layer: L seconds after playing at rate r
    x = rate(seg(k, a, a + (L / tile + xf + .12) * r + .05, ch), r); x = f(x) if f else x; x = flat(x) if fl else x; y = loop(x, L / tile, xf); return np.tile(y / np.sqrt((y * y).mean()), (tile, 1))
def grains(L, r, src, n, g, rates=(.8, 1.25), ch=1, reg=0):  # scatter hits over a loop, wrapping round the end
    o = np.zeros((int(L * SR), ch))
    for i in range(n):
        x = rate(src[r.integers(len(src))], r.uniform(*rates)); t = (i + (r.random() - .5) * (1 - reg)) / n if reg else r.random(); p = (int(t * len(o)) + np.arange(len(x))) % len(o); y = x if x.shape[1] == ch else np.repeat(x, 2, 1)
        if ch == 2: a = r.uniform(.2, .8); y = y * [np.cos(a * np.pi / 2) * 1.41, np.sin(a * np.pi / 2) * 1.41]
        np.add.at(o, p, y * g * r.uniform(.35, 1))
    return o
def cycl(f, x, *a): return f(np.concatenate([x, x, x]), *a)[len(x):2 * len(x)]  # filter a loop without breaking its seam
def rms(x): return float(np.sqrt((x * x).mean()))
def ear(x): return hp(lp(x, 9000, 1), 110, 1)  # rough loudness weighting
def loud(x, w=.35): y = (ear(x) ** 2).mean(1); n = int(w * SR); return float(np.sqrt(max(y[i:i + n].mean() for i in range(0, max(1, len(y) - n), n // 4))))  # loudest third of a second

# ---- the sounds. A[name] = (kind, group, recipe). Kinds: loop (seconds), shot. Takes of one group are matched in loudness. ----
A = {}
def add(names, kind, fn, group=None):
    for i, n in enumerate(names.split()): A[n] = (kind, group or names.split()[0], (lambda i=i, n=n: fn(i, rng(n))))
def limit(x, db):  # push into a fast limiter: density without a clipped top
    from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
    x = x * 10 ** (db / 20) / np.abs(x).max(); e = maximum_filter1d(np.abs(x).max(1), 97); g = np.minimum(1, .92 / np.maximum(e, 1e-9)); g = uniform_filter1d(minimum_filter1d(g, 385), 385); return x * g[:, None]
WL = [16.30, 18.08, 28.32, 29.88, 39.10, 41.40]; TJ = [.02, .67, 1.12, 3.30, 3.76]; M4 = [.98, 6.43, 10.0]; C38 = [.96, 9.19, 15.95, 22.03, 28.9, 34.65]
HOUSE = [.08, 2.48, 5.22, 6.93, 8.58, 10.29, 11.87, 14.47, 16.01, 17.67]
def metal(): return [decay(shot('tankhit', 0, .5, 1), .10), decay(shot('rust20', .05, .5, 1), .08), decay(shot('fdoor', 0, .5, 1), .09), decay(shot('saiga', 2.25, .3, 1), .07), decay(shot('saiga', 7.8, .3, 1), .07), decay(shot('bolt', .4, .4, 1), .08)]

# engines: [idle, load] for each family. NATO heavy = Chieftain, Soviet heavy = the second tank slowed down with a boat diesel under it
L5 = 5.0
def knock(L, r, per, cyl, lo, hi, dec):  # diesel clatter: one short tick per firing, every cylinder a little different, the pattern closing exactly at the seam
    n = round(L * per / cyl) * cyl; o = np.zeros((int(L * SR), 1)); src = unit(bp(noise(SR, r), lo, hi)); G = r.uniform(.45, 1, cyl); D = r.normal(0, .06, cyl); m = int(dec * 6 * SR); w = (np.exp(-np.arange(m) / SR / dec) * np.minimum(1, np.arange(m) / 40))[:, None]
    for j in range(n): c = j % cyl; q = int(r.integers(0, len(src) - m)); np.add.at(o, (int((j + .5 + D[c]) / n * len(o)) + np.arange(m)) % len(o), src[q:q + m] * w * G[c] * r.uniform(.8, 1.1))
    return o / rms(o)
def voice(x, k=None, kg=.3, growl=.7, top=1.6):  # small speakers cannot play what lies under 90 Hz, so the bass also gets overtones (the ear fills in the rest), and the top comes forward
    x = x / rms(x); low = cycl(lp, x, 150, 2); g = cycl(bp, np.tanh(low / rms(low) * 2.2) + .5 * np.tanh(np.maximum(low / rms(low), 0) * 3), 115, 850, 2); g = g / rms(g); y = cycl(hp, x, 52, 2) * .75 + g * growl * .6 + cycl(hp, x, 800, 1) * top
    return y / rms(y) + (k * kg if k is not None else 0)
add('n_tank_idle', L5, lambda i, r: voice(lay('chief_ext', 4.0, L5, 1.2) * .8 + lay('chief_idle', 20, L5, 1.2, f=lambda x: sat(hp(unit(x), 34), 2)) * .75 + lay('chief_ext', 5.2, L5, .8, f=lambda x: hp(x, 700)) * .22, knock(L5, r, 68, 12, 900, 4800, 0.0026), 0.34, 0.8, 1.5))
add('n_tank_load', L5, lambda i, r: voice(lay('chief_ext', 20.3, L5, 1.2, f=lambda x: sat(hp(unit(x), 40), 1.8)) * .85 + lay('chief_drive', 70, L5, 1, f=lambda x: bp(x, 38, 420)) * .55 + lay('chief_ext', 20.8, L5, .8, f=lambda x: hp(x, 900)) * .3, knock(L5, r, 122, 12, 900, 5200, 0.0022), 0.26, 0.6, 1.6))
add('s_tank_idle', L5, lambda i, r: voice(lay('taj_drive', 19.9, L5, .8, .97, f=lambda x: hp(x, 36, 4)) * .75 + lay('boat', 3, L5, 1.2, 1.1, f=lambda x: sat(bp(x, 38, 900, 3) * 6, 1)) * .6 + lay('taj_drive', 20.2, L5, .6, .9, f=lambda x: hp(x, 350, 2)) * .3, knock(L5, r, 58, 12, 700, 4200, 0.0032), 0.38, 0.9, 1.9))
add('s_tank_load', L5, lambda i, r: voice(lay('taj_drive', 31.4, L5, .5, .86, f=lambda x: sat(unit(hp(x, 62, 4)), 2)) * .7 + lay('sherm', 130, L5, 1, .74, f=lambda x: sat(unit(hp(x, 45)), 1.6)) * .6 + lay('chief_drive', 84, L5, 1, .82, f=lambda x: bp(x, 34, 300)) * .45, knock(L5, r, 108, 12, 700, 4600, 0.0026), 0.28, 0.7, 1.7))
add('n_ifv_idle', L5, lambda i, r: voice(lay('war_ext', 2.1, L5, .5, .95, f=lambda x: hp(x, 36)) * .9 + lay('war_ext', 43.4, L5, .5, .95, f=lambda x: hp(x, 500)) * .3, knock(L5, r, 39, 6, 1000, 5200, 0.003), 0.34, 0.6, 1.5))
add('n_ifv_load', L5, lambda i, r: voice(lay('war_ext', 9.3, L5, .3, 1, 2, f=lambda x: sat(unit(hp(x, 45)), 1.8)) * .8 + lay('war_int', 60, L5, 1, f=lambda x: bp(x, 45, 700)) * .5, knock(L5, r, 96, 6, 1000, 5600, 0.0022), 0.26, 0.5, 2.0))
add('s_ifv_idle', L5, lambda i, r: voice(lay('war_ext', 43.5, L5, .5, .84, f=lambda x: sat(unit(hp(x, 36)), 2)) * .75 + lay('boat', 12, L5, 1, 1.35, f=lambda x: sat(bp(x, 40, 1400, 3) * 6, 1)) * .55, knock(L5, r, 41, 6, 850, 4600, 0.0034), 0.38, 0.8, 1.9))
add('s_ifv_load', L5, lambda i, r: voice(lay('sherm', 150, L5, 1, .92, f=lambda x: sat(unit(hp(x, 50)), 2)) * .7 + lay('war_ext', 51.3, L5, .3, .84, 2, f=lambda x: sat(unit(hp(x, 45)), 2)) * .6, knock(L5, r, 104, 6, 850, 5000, 0.0026), 0.28, 0.6, 1.6))
add('truck_idle', L5, lambda i, r: voice(lay('ferry', 14.5, L5, 1, 1.22, f=lambda x: hp(x, 45)) * .8 + lay('boat', 8, L5, 1, 1.9, f=lambda x: sat(bp(x, 60, 2500, 3) * 6, 1)) * .35, knock(L5, r, 31, 6, 900, 5000, 0.0038), 0.42, 0.7, 2.0))
add('truck_load', L5, lambda i, r: voice(lay('ferry', 60, L5, 1, 1.3, f=lambda x: sat(unit(bp(x, 48, 2600)), 2)) * .75 + lay('truck', 1.35, L5, .3, .92, 2, f=lambda x: hp(x, 60)) * .55, knock(L5, r, 84, 6, 900, 5400, 0.0026), 0.28, 0.6, 1.6))
def whine(L, fs, r, wob=.12): t = np.arange(int(L * SR)) / SR; return sum(np.sin(2 * np.pi * round(f * L) / L * t + r.random() * 6 + .5 * np.sin(2 * np.pi * 2 / L * t + r.random() * 6)) * g * (1 + wob * np.sin(2 * np.pi * (3 + i) / L * t + r.random() * 6)) for i, (f, g) in enumerate(fs))[:, None]
# gas turbines of the M1 and the T-80: rushing air and a whine instead of a diesel's hammering, with the weight of the hull underneath
add('turb_idle', L5, lambda i, r: voice(lay('taj_jet', 15.2, L5, 1.2, 1.0, f=lambda x: bp(x, 240, 7000)) * .75 + lay('heli', 44, L5, 1, 1.5, f=lambda x: hp(x, 900)) * .55 + lay('chief_drive', 88, L5, 1, .8, f=lambda x: bp(x, 40, 240)) * .6, whine(L5, [(742, .5), (1484, .34), (2226, .16), (3710, .20), (5194, .07)], r), .22, .4, 1.3))
add('turb_load', L5, lambda i, r: voice(lay('taj_jet', 14.6, L5, 1.2, .9, f=lambda x: sat(unit(hp(x, 110)), 1.6)) * 1.0 + lay('heli', 50, L5, 1, 1.3, f=lambda x: hp(x, 1100)) * .4 + lay('chief_drive', 70, L5, 1, .9, f=lambda x: bp(x, 40, 300)) * .6, whine(L5, [(1010, .5), (2020, .30), (3030, .15), (5050, .14)], r), .17, .5, 1.3))
add('wheels', L5, lambda i, r: lay('truck', 1.4, L5, .3, .85, 2, f=lambda x: bp(x, 260, 7000)) * .7 + grains(L5, r, [hp(unit(shot('dirt', .8, .25, 1)), 200), hp(unit(shot('slide', .4, .2, 1)), 700), hp(unit(shot('bricks', .3, .2, 1)), 500)], 60, 1.0, (.8, 1.6)))
def tracks(i, r):
    # Tonnes of steel laid down link by link: every link is a dull blow with some iron in it, and the road wheels grind over them. Nothing above 3.5 kHz:
    # thin bright ticks sound like cutlery in a drawer
    heavy = i == 0; t = np.arange(int(.22 * SR)) / SR
    def link(q, f): thud = (np.sin(2 * np.pi * f * t * (1 + .35 * np.exp(-t / .012))) * np.exp(-t / .045))[:, None]; iron = decay(bp(unit(q), 260, 2600, 2), .07)[:len(t)]; iron = np.pad(iron, ((0, len(t) - len(iron)), (0, 0))); return unit(thud * .55 + unit(iron) * 1.0)
    m = [link(q[:, :1], f) for q, f in zip(metal(), (128, 142, 120, 135, 150, 131) if heavy else (168, 186, 160, 178, 196, 172))]
    a = lay('chief_drive', 88, L5, 1, .85, f=lambda x: bp(x, 130, 1500, 2)) if heavy else lay('war_int', 74, L5, 1, .95, f=lambda x: bp(x, 150, 1900, 2)); g = lay('sherm', 150, L5, 1, .70 if heavy else .92, f=lambda x: sat(unit(bp(x, 260, 3000, 2)), 1.5))
    return cycl(lp, a / rms(a) * .6 + g / rms(g) * .6 + (lambda k: k / rms(k))(grains(L5, r, m, 60 if heavy else 80, 1.0, (.92, 1.08), reg=.9)) * .75, 3500, 2)
add('trk_heavy trk_light', L5, tracks)
def squeal(i, r):
    a = lay('taj_drive', 5.4, 6, .6, .92, f=lambda x: bp(x, 780, 5200, 4), fl=False); b = lay('scrape', 17.4, 6, .5, .62, f=lambda x: bp(x, 500, 3600, 3), fl=False); c = lay('scrape', 2.9, 6, .4, .5, f=lambda x: bp(x, 500, 3000, 3), fl=False); return a * .5 + b * .55 + np.roll(c, 2 * SR, 0) * .4
add('squeal', 6.0, squeal)
add('turret', 3.0, lambda i, r: lay('war_tur', 11, 3, .5, 1, f=lambda x: bp(x, 160, 5000)))
add('bed', 8.0, lambda i, r: lay('chief_ext', 48, 8, 1.5, .9, ch=2, f=lambda x: bp(x, 40, 1100)) * .7 + lay('chief_drive', 40, 8, 1.5, .8, ch=2, f=lambda x: bp(x, 45, 500)) * .5 + lay('ferry', 90, 8, 1.5, .8, ch=2, f=lambda x: bp(x, 40, 700)) * .35)
# one-shots of the driveline: throttle up on a move order, track squeal when braking
def rev(i, r):
    if i == 5:  # a turbine does not bark, it spools up
        n = int(2.6 * SR); t = np.arange(n) / SR; f = 760 + 520 * (1 - np.exp(-t / .7)); ph = 2 * np.pi * np.cumsum(f) / SR; w = (np.sin(ph) * .5 + np.sin(2 * ph) * .3 + np.sin(5 * ph) * .1)[:, None]; x = unit(hp(flat(seg('taj_jet', 14.0, 16.6, 1), .8, .6), 140))[:n]; e = (.25 + .75 * (1 - np.exp(-t / .45)))[:, None]; return fade(limit((x * .9 + w[:len(x)] * .16) * e[:len(x)], 11), 1.1, .03)
    k, a, ln, q = [('chief_ext', 12.2, 2.7, 1.12), ('taj_drive', 26.55, 3.6, 1.25), ('war_ext', 7.85, 2.3, 1.0), ('war_int', 44.4, 2.6, 1.15), ('ferry', 28.4, 3.2, 1.45)][i]
    x = rate(seg(k, a, a + ln, 1), q); x = hp(x, 45 if i != 1 else 58, 4); x = flat(x, .8, .5); return fade(limit(sat(unit(x), 1.6), 3), .8, .03)
add('rev_ntank rev_stank rev_nifv rev_sifv rev_truck rev_turb', 'shot', rev)
def brake(i, r):
    k = [(17.0, .55, 1.9), (24.3, .6, 1.7), (10.45, .5, 1.6), (2.9, .58, 1.7)][i]; x = bp(rate(seg('scrape', k[0], k[0] + k[2] * k[1] + .3, 1), k[1]), 420, 4200, 2); x = decay(unit(x), .55, .5)
    e = unit(hp(seg('chief_ext', 165.0, 167.2, 1), 50)); m = metal(); return fade(mix(k[2], 1, (x, .8), (e, .55), (hp(unit(m[i]), 200), .6, k[2] * .55), (thump(70, 45, .05, .12, .4), .5, k[2] * .55)), .5, .02)
add('brake1 brake2 brake3 brake4', 'shot', brake)
# helicopters: recorded Bell 222 underneath, blade slap placed on every blade pass (15.6 Hz), turbine whine on its own loop
def rotor(i, r):
    L = 5.0; n = 78; a = lay('heli', 36, L, 1, f=lambda x: hp(x, 40)); T = L / n; t = np.arange(int(L * SR)) / SR; ph = (t / T) % 1; am = .35 + 1.5 * np.exp(-ph * 4.2); src = unit(bp(seg('heli', 80, 84, 1), 260, 4200)); o = np.zeros_like(a)
    for j in range(n):
        p = (int((j * T + r.normal(0, .0012)) * SR) + np.arange(int(.09 * SR))) % len(o); s = int(r.integers(0, len(src) - len(p))); w = np.exp(-np.arange(len(p)) / SR / .013) * np.minimum(1, np.arange(len(p)) / 60)
        o[p] += src[s:s + len(p)] * w[:, None] * r.uniform(1.6, 2.4) + thump(105, 52, .015, .03, .09, 1.3)[:len(p)] * r.uniform(1.1, 1.4) * (1.15 if j % 2 else .9)
    return a * am[:, None] * .5 + o
add('heli_rotor', L5, rotor)
def turbine(i, r): n = int(4 * SR); t = np.arange(n) / SR; w = sum(np.sin(2 * np.pi * round(f * 4) / 4 * t + r.random() * 6) * g for f, g in [(1180, .5), (1768, .22), (2362, .3), (3541, .16), (4720, .12), (7080, .05)])[:, None]; return lay('heli', 44, 4, 1, 1.15, f=lambda x: hp(x, 600)) * .6 + w * .55
add('heli_turb', 4.0, turbine)

# guns. Every big gun: crack (rifle transients), body (recorded cannon), sub thump, breech clank, forest tail in stereo
def clank(r, g=1): m = metal(); return hp(rate(unit(m[r.integers(len(m))]), r.uniform(.8, 1.2)), 280) * g
def tail(k, a, ln, r, lift=6, at=.22):  # recorded tail, brought up after the shot
    x = shot(k, a, ln, 1); t = np.arange(len(x)) / SR; return wide(x * (1 + (10 ** (lift / 20) - 1) * np.clip((t - at * .5) / at, 0, 1))[:, None], r)
def fizz(i, r, q=1.0, d=.07):  # the tearing top of a muzzle blast
    a = decay(hp(unit(rate(shot('gm3', 0, .5), q * (1 + .06 * i))), 2200), d, .008); b = decay(hp(unit(shot('m4', M4[i % 3], .3)), 2600), .03); c = decay(hp(noise(.12 * SR, r), 3800), .012); return limit(mix(.5, 2, (unit(a), 1), (unit(b), .5), (unit(c), .35)), 9)
def tank(i, r):
    a, b = WL[i % 6], WL[(i + 3) % 6]; ck = decay(hp(unit(rate(shot('m4', M4[i % 3], .3), .74 + .04 * i)), 1100), .035); ck2 = decay(hp(unit(shot('wl_cannon', a, .25)), 1400), .05)
    body = decay(lp(unit(shot('taj_cannon', TJ[i % 5], .33)), 2600), .16, .05); boom = decay(lp(hp(unit(shot('mine2', .5, 1.0)), 45), 900), .22, .03)
    return fade(limit(hp(mix(3.0, 2, (ck, .8), (ck2, .7), (unit(shot('wl_cannon', b, .8)), .7), (sat(body, 2.2), .85), (fizz(i, r, 1, .1), 1.0), (boom, .6), (thump(105, 41 + i, .045, .24, .9), .95), (clank(r), .16, .34 + r.random() * .12), (clank(r), .10, .62 + r.random() * .2), (tail('wl_cannon', a, 3.0, r, 9), .55)), 28), 6), 1.2)
add('tank1 tank2 tank3 tank4 tank5', 'shot', tank)
def howitzer(i, r):
    ck = decay(hp(unit(rate(shot('c50', .95, .5), .66 + .05 * i)), 900), .06); body = decay(hp(unit(rate(shot('mine2', .5, 1.6), .82 + .05 * i)), 34), .45, .1); mt = unit(rate(shot('mortar', .22, 1.2), .72 + .05 * i))
    return fade(limit(hp(mix(3.8, 2, (ck, .7), (unit(shot('taj_cannon', TJ[(i + 2) % 5], .3)), .6), (sat(body, 1.8), .9), (fizz(i, r, .85, .14), .8), (mt, .8), (thump(86, 32 + i, .07, .42, 1.4), 1.05), (clank(r), .16, .5), (clank(r), .13, .95), (tail('wl_cannon', WL[(i + 1) % 6], 3.0, r, 10), .65)), 25), 6), 1.6)
add('how1 how2 how3 how4', 'shot', howitzer)
def mid(i, r):  # heard across a field: no crack, more echo
    x = tail('wl_cannon', WL[(i + 2) % 6], 3.0, r, 11, .3); b = decay(lp(unit(shot('taj_cannon', TJ[i % 5], .5)), 700), .2, .05); return fade(limit(hp(lp(mix(3.6, 2, (unit(x), .9), (b, .6), (thump(74, 40, .06, .3, 1), .6), (x, .3, .37 + i * .05), (lp(x, 800), .2, .83)), 2600), 32), 5), 1.4, .002)
add('gunmid1 gunmid2 gunmid3 gunmid4', 'shot', mid)
def far(i, r):  # rolling boom from over the ridge
    o = [(lp(shot('gmfar', 0, 3.4, 2), 260), .8)]; t = .0
    for j in range(7): x = lp(rate(shot('wl_cannon', WL[r.integers(6)], 2.2), r.uniform(.7, .95)), 520 * .86 ** j); o.append((wide(unit(x), r), .8 * .72 ** j, t)); t += r.uniform(.12, .42)
    return fade(limit(hp(sat(unit(mix(4.6, 2, *o)), 1.4), 34), 4), 2.2, .012)
add('far1 far2 far3 far4', 'shot', far)
def cannon25(i, r, gap=.13, n=3, ln=1.7, q=1.0):
    o = []
    for j in range(n):
        t = j * gap + (r.normal(0, .002) if j else 0) ; t = max(0, t); s = decay(unit(rate(shot('c50', .95, .5), q * r.uniform(1.05, 1.2))), .05, .01); b = decay(lp(unit(rate(shot('taj_cannon', TJ[(i + j) % 5], .3), q * 1.5)), 3200), .06, .01); w = decay(hp(unit(shot('wl_cannon', WL[(i + j) % 6], .2)), 900), .04)
        o += [(s, .7, t), (b, .8, t), (w, .7, t), (fizz(i + j, r, 1.2, .035), .55, t), (thump(120 * q, 58 * q, .02, .07, .22), .75, t), (clank(r), .10, t + .05)]
    o += [(tail('c50', .95, min(ln, 3), r, 0), .32, (n - 1) * gap), (tail('wl_cannon', WL[i % 6], min(ln, 3), r, 4), .22, 0)]
    return fade(limit(hp(mix(ln, 2, *o), 35), 6), ln * .55)
add('auto1 auto2 auto3 auto4', 'shot', cannon25)
add('flak1 flak2 flak3 flak4', 'shot', lambda i, r: cannon25(i, r, .058, 8, 1.35, 1.22 if i % 2 else 1.12))
END = [(5.02, 5), (17.52, 6), (31.22, 5), (44.98, 6)]
def mg(i, r):  # the last rounds of a real burst, so the recorded tail follows by itself
    e, n = END[i % 4]; m = load('wl_mg').astype(float); q = np.abs(m[int((e - .6) * SR):int((e + .35) * SR), 0]); lim = q.max() * .45; last = int((e - .6) * SR) + int(np.nonzero(q > lim)[0][-1]); P = int(.0905 * SR); a = last - P * n - int(.05 * SR)
    w = np.abs(m[a:a + P, 0]); a += int(np.argmax(w > w.max() * .5)) - 40; x = m[a:a + int(1.9 * SR), :1].copy(); x[:30] *= np.linspace(0, 1, 30)[:, None]; o = [(wide(x / np.abs(x).max(), r), .8)]
    for j in range(n): t = j * .0905; o += [(fizz(i + j, r, 1.3, .03), .5 * r.uniform(.8, 1.1), t), (thump(130, 68, .015, .045, .14), .5 * r.uniform(.8, 1.1), t)]
    return fade(limit(hp(mix(1.9, 2, *o), 40), 5), 1.0)
add('mg1 mg2 mg3 mg4', 'shot', mg)
def rifle(i, r):  # 1-3 crisp 5.56, 4-6 deeper 7.62
    k = i >= 3; a = unit(rate(shot('m4', M4[i % 3], 1.3), (.84 if k else 1.0) * r.uniform(.98, 1.03))); b = unit(rate(shot('c38', C38[i], .6), .8 if k else 1.0)); return fade(limit(hp(mix(1.2, 2, (a, .85), (b, .35), (decay(hp(b, 2500), .02), .4), (thump(150 if k else 175, 75, .012, .04, .14), .5 if k else .35)), 45), 5), .7)
add('rifle1 rifle2 rifle3 rifle4 rifle5 rifle6', 'shot', rifle)
add('smallmid1 smallmid2 smallmid3', 'shot', lambda i, r: fade(limit(hp(lp(mix(1.6, 2, *[(tail('wl_cannon', WL[(i + j) % 6], 1.5, r, 5), .5, j * .092) for j in range(4)], *[(unit(shot('m4', M4[j % 3], .8)), .6, j * .092) for j in range(4)]), 1500), 60), 4), .8, .002))
def sniper(i, r): a = unit(rate(shot('c50', .95, 2.6), 1.0 - .06 * i)); return fade(limit(hp(mix(2.5, 2, (a, .85), (decay(hp(unit(shot('m4', M4[i], .3)), 2200), .03), .7), (thump(140, 62, .02, .09, .3), .7), (tail('wl_cannon', WL[i], 2.4, r, 6), .25), (hp(unit(shot('saiga', [2.25, 7.8, 13.4][i], .4)), 500), .05, .95)), 40), 5), 1.4)
add('sniper1 sniper2 sniper3', 'shot', sniper)
def roar(r, ln, q, lo=90, hi=6500): x = rate(seg('taj_jet', 14 + r.random(), 14 + 1.2 + ln * q, 2), q); return bp(x[:int(ln * SR)] if len(x) >= ln * SR else np.pad(x, ((0, int(ln * SR) - len(x)), (0, 0))), lo, hi, 2)
def still(x, over=2.0, n=2048, wide=41):  # take the ringing out: whatever sings on one note above its surroundings (a pipe, a sheet of iron, a turbine) is pressed down to them, noise is left alone
    from scipy.signal import stft, istft; from scipy.ndimage import median_filter
    o = []
    for c in range(x.shape[1]): _, _, Z = stft(x[:, c], SR, nperseg=n, noverlap=n * 3 // 4); m = np.abs(Z); f = median_filter(m, (wide, 3)) * over + 1e-12; _, y = istft(Z * np.minimum(1, f / np.maximum(m, 1e-12)), SR, nperseg=n, noverlap=n * 3 // 4); o.append(np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)])
    return np.stack(o, 1)
def rush(r, ln, a, b, dec, sw):  # air torn open: noise whose colour falls from a to b Hz while it fades
    x = np.concatenate([noise(ln * SR, r), noise(ln * SR, r)], 1); t = np.arange(len(x)) / SR; hi = bp(x, a * .45, a * 1.6, 1); lo = bp(x, b * .4, b * 1.8, 1); k = np.exp(-t / sw)[:, None]; return unit(hi * k + lo * (1 - k)) * np.exp(-t / dec)[:, None]
def launch(i, r, q=1.0, ln=2.0, big=0):  # a hard dull bang as the charge throws it out, the blast behind the tube, and then the motor tearing away. No recording of anything made of iron in it
    bang = decay(lp(unit(rate(shot('gm3', 0, .7), q * (1.25 + .08 * i))), 7000, 1), .10 + big * .05, .012); back = rush(r, .7, 2600 * q, 420 * q, .11 + big * .05, .05); j = still(unit(roar(r, ln, 1.35 + .1 * i, 110, 5200))); n = rush(r, ln, 3000 * q, 620 * q, ln * .26, .35); t = np.arange(len(j)) / SR
    up = lambda x, a, d: x * (np.clip((np.arange(len(x)) / SR - .035) / a, 0, 1) * np.exp(-np.arange(len(x)) / SR / d))[:, None]
    return fade(limit(hp(mix(ln, 2, (bang, 1.0), (back, .7), (up(j, .06, ln * .3), .85), (up(n, .05, ln * .34), .75), (thump(125 * q, 46, .035, .13 + big * .2, .7), .85 + big * .3), (still(tail('wl_cannon', WL[i % 6], ln - .3, r, 8)), .22 + big * .25)), 34), 7), ln * .5)
add('launch1 launch2 launch3', 'shot', lambda i, r: launch(i, r, 1.05, 1.9))
add('mlrs1 mlrs2 mlrs3 mlrs4', 'shot', lambda i, r: launch(i, r, .82, 2.3, 1))
add('sam1 sam2', 'shot', lambda i, r: launch(i, r, .7, 2.8, 1.5))
add('motor', 3.0, lambda i, r: lay('taj_jet', 14.2, 3, .6, 1.35, f=lambda x: bp(x, 120, 7000)) * .7 + lay('flame', .7, 3, .15, .8, 3, f=lambda x: hp(x, 200)) * .4)
# close calls
def whistle(i, r):
    ln = 1.9; n = int(ln * SR); t = np.arange(n) / SR; u = t / ln; f = (2300 - 260 * i) * (1 - .62 * u ** 1.7); ph = 2 * np.pi * np.cumsum(f * (1 + .004 * np.sin(2 * np.pi * 31 * t))) / SR; ns = noise(n, r); m = lp(noise(n, r), 40)[:, 0] * 6
    y = (np.sin(ph + m) * .5 + np.sin(2.01 * ph) * .12)[:, None] + bp(ns, 700, 3800) * .5 + lp(ns, 420) * .5 * u[:, None] ** 2; e = (u ** 2.2 * .95 + .02) * np.minimum(1, (1 - u) / .03) ** 2; return y * e[:, None]
add('whistle1 whistle2 whistle3', 'shot', whistle)
def crack(i, r):
    a = unit(hp(shot('wl_whiz', [1.80, 2.29, 2.58, 2.58][i], .16, 1), 700)); f = unit(rate(seg('flyby', .06, .45, 1), 1.3 + .25 * i)); return fade(mix(.45, 1, (decay(a, .03), 1), (hp(f, 500), .5, .004), (decay(hp(noise(.02 * SR, r), 3000), .003), .25)), .2)
add('crack1 crack2 crack3 crack4', 'shot', crack)
def rico(i, r):
    n = int(.95 * SR); t = np.arange(n) / SR; f0, f1 = r.uniform(2600, 4200), r.uniform(900, 1500); f = f1 + (f0 - f1) * np.exp(-t / r.uniform(.18, .4)); f *= 1 + .02 * np.sin(2 * np.pi * r.uniform(24, 46) * t); ph = 2 * np.pi * np.cumsum(f) / SR
    y = (np.sin(ph) + .4 * np.sin(1.52 * ph) + .25 * np.sin(2.76 * ph))[:, None] * np.exp(-t / .22)[:, None]; w = bp(noise(n, r), 1200, 6000) * np.exp(-t / .12)[:, None]; hit = decay(hp(unit(shot(['tankhit', 'rust20', 'fdoor', 'bolt', 'tankhit'][i], .0 if i != 3 else .4, .3, 1)), 900), .03)
    return fade(mix(.95, 1, (hit, .8), (y * .3 + w * .22, 1, .004)), .4)
add('rico1 rico2 rico3 rico4 rico5', 'shot', rico)
def casing(i, r):
    o = np.zeros((int(1.1 * SR), 1)); modes = np.array([3150, 5230, 7420, 9800, 12100]) * [1, .82, 1.15][i]
    for s in range(7):
        t0 = s * .09 + r.uniform(0, .03) * (s > 0); dt = r.uniform(.07, .12); g = 1
        for _ in range(5):
            p = int(t0 * SR); n = min(int(.09 * SR), len(o) - p)
            if n <= 0: break
            t = np.arange(n) / SR; k = r.uniform(.97, 1.03); o[p:p + n, 0] += g * r.uniform(.5, 1) * sum(np.sin(2 * np.pi * f * k * t + r.random() * 6) * np.exp(-t / d) * a for f, d, a in zip(modes, (.022, .016, .012, .008, .006), (1, .9, .7, .5, .3))); t0 += dt; dt *= .62; g *= .5
    return fade(o + 0, .3)
add('casing1 casing2 casing3', 'shot', casing)
add('hitdirt1 hitdirt2 hitdirt3 hitdirt4', 'shot', lambda i, r: fade(limit(hp(mix(.8, 1, (decay(unit(rate(shot('bimp', 0, .8, 1), 1.1 + .15 * i)), .1, .03), .8), (decay(unit(rate(shot('rockdirt', [.6, 1.2, 2.9, 4.63][i], .7, 1), 1.2)), .14), .6), (decay(hp(noise(.1 * SR, r), 1500), .012), .35)), 70), 3), .4))
add('hitmetal1 hitmetal2 hitmetal3 hitmetal4', 'shot', lambda i, r: fade(limit(hp(mix(1.3, 2, (decay(unit(rate(shot(['tankhit', 'fdoor', 'rust20', 'tankhit'][i], .0, 1.3), 1.15 + .12 * i)), .28), .8), (decay(hp(unit(shot('m4', M4[i % 3], .2)), 1800), .02), .6), (thump(160, 70, .02, .06, .2), .55), (decay(unit(shot('gm3', 0, .6)), .09), .45)), 55), 5), .7))

# explosions
add('splash1 splash2 splash3', 'shot', lambda i, r: fade(limit(hp(mix(2.4, 2, (unit(shot('splash', [.2, 8.1, 19.0][i], 2.2)), .9), (thump(90, 40, .05, .16, .5), .8), (decay(lp(unit(shot('gm3', 0, .8)), 900), .12), .5)), 38), 5), 1.2))
def dirtfall(r, ln, dens=26, hard=.5):  # clods and stones coming down again
    src = [unit(hp(shot('rockdirt', a, .5, 1), 120)) for a in (.6, 1.2, 2.9, 4.63, 6.2)] + [unit(hp(shot('house', a, .5, 1), 200)) * hard for a in HOUSE[:4]] + [unit(hp(shot('slide', .3 + .5 * j, .35, 1), 500)) * .7 for j in range(4)]; o = np.zeros((int(ln * SR), 2))
    for _ in range(int(dens * ln)):
        t = r.gamma(2.2, ln * .16); x = rate(src[r.integers(len(src))], r.uniform(.8, 1.7)); p = int(t * SR); n = min(len(x), len(o) - p); a = r.uniform(.1, .9)
        if n > 0: o[p:p + n] += x[:n] * [np.cos(a * 1.571), np.sin(a * 1.571)] * r.uniform(.1, .8) * np.exp(-t / ln)
    return unit(o)
BIG = [('gm8', 0, .92), ('mine2', .5, .9), ('gm7', .02, .82), ('ex8', 0, 1.0)]
def big(i, r):
    k, a, q = BIG[i]; b = unit(rate(shot(k, a, 3.6), q)); ck = decay(hp(unit(rate(shot('mortar', 2.57, .8), .8 + .06 * i)), 700), .09); return fade(limit(hp(mix(4.6, 2, (ck, .7), (sat(b, 1.5), .95), (fizz(i, r, .8, .2), .75), (thump(84, 37 + i, .09, .45, 1.6), .95), (dirtfall(r, 3.6), .30, .35), (tail('wl_cannon', WL[i], 2.8, r, 10), .45)), 34, 4), 7), 2.0)
add('expl1 expl2 expl3 expl4', 'shot', big)
def med(i, r):
    k, a, q = [('gmed', 0, 1.0), ('gm3', 0, .95), ('mortar', 2.57, .9), ('gm8', 0, 1.25)][i]; b = unit(rate(shot(k, a, 2.8), q)); return fade(limit(hp(mix(2.8, 2, (b, .9), (decay(hp(unit(shot('m4', M4[i % 3], .3)), 1500), .03), .6), (thump(98, 42, .05, .22, .8), .85), (dirtfall(r, 2.2, 20), .26, .22), (tail('wl_cannon', WL[(i + 2) % 6], 2.4, r, 8), .35)), 32), 6), 1.3)
add('expm1 expm2 expm3 expm4', 'shot', med)
def small(i, r): return fade(limit(hp(mix(1.7, 2, (decay(unit(rate(shot(['gm3', 'mortar', 'gmed'][i], [0, .22, 0][i], 1.4), 1.3)), .2, .05), .9), (decay(hp(unit(shot('m4', M4[i], .3)), 1300), .03), .7), (thump(120, 52, .03, .1, .4), .75), (dirtfall(r, 1.3, 22), .3, .1), (unit(rate(shot('mdeb2', 0, 1.2), 1.5)), .22, .02)), 40), 6), .9)
add('exps1 exps2 exps3', 'shot', small)
def kill(i, r):  # a vehicle going up: blast, ammunition cooking off, plates landing, fire taking hold
    k, a, q = [('gm8', 0, 1.02), ('mine2', .5, 1.08), ('gm7', .02, .95)][i]; f = unit(hp(rate(seg('flame', .5, 3.2, 2), .75), 60)); return fade(limit(hp(mix(4.4, 2, (sat(unit(rate(shot(k, a, 3), q)), 1.6), .95), (decay(hp(unit(shot('c50', .95, .4)), 1300), .04), .6), (thump(88, 36, .07, .36, 1.2), .95), (unit(shot('gm3', 0, 1.1)), .5, .24 + .09 * i), (unit(rate(shot('mdeb1' if i % 2 else 'mdeb2', 0, 3.2), .85)), .5, .1), (unit(shot('scrap', .4, 1.6)), .22, 1.25 + .2 * i), (unit(clank(r)), .4, 1.0), (f, .4, .12), (dirtfall(r, 3, 14), .18, .5)), 28), 7), 1.6)
add('kill1 kill2 kill3', 'shot', kill)
def collapse(i, r):
    o = [(unit(rate(shot('rust8', .05, 4.2), .8 + .07 * i)), .7, .1), (unit(rate(shot('slide', 0, 4.2), .7 + .05 * i)), .5, .25), (unit(shot('dirtcol', 0, 3.6)), .7, .5), (unit(bp(seg('quake', 14 + 4 * i, 20 + 4 * i, 2), 28, 160)) * (np.minimum(1, np.arange(6 * SR) / SR / .5) * np.exp(-np.arange(6 * SR) / SR / 1.9))[:, None], .75), (dirtfall(r, 5.4, 30, 1), .5, .3)]
    for j in range(9): o.append((lp(unit(rate(shot('house', HOUSE[r.integers(10)], .9), r.uniform(.55, .85))), 5000), r.uniform(.35, .8), .15 + j * .24 + r.uniform(0, .15)))
    return fade(limit(hp(mix(6.0, 2, *o), 28), 6), 2.4, .004)
add('collapse1 collapse2', 'shot', collapse)
add('debris1 debris2 debris3', 'shot', lambda i, r: fade(limit(hp(mix(2.8, 2, (dirtfall(r, 2.6, 40, 1), .9), (unit(shot('rocks', .1 + i, 2.4)), .5), (unit(shot('mdeb2', 0, 2)), .18, .1)), 60), 4), 1.0))
add('rebound1 rebound2', 'shot', lambda i, r: fade(limit(hp(mix(2.4, 2, (unit(rate(shot('mdeb1' if i else 'mdeb2', 0, 2.3), 1.1)), .8), (unit(shot('scrap', .85, 1.3)), .5, .1), (clank(r), .6), (clank(r), .4, .3)), 60), 4), 1.0))
add('mega', 'shot', lambda i, r: fade(limit(hp(mix(13, 2, (decay(hp(unit(shot('c50', .95, .6)), 800), .08), .8), (unit(rate(shot('mine2', .5, 5.4), .7)), .9), (unit(rate(shot('ex8', 0, 11), .85)), .8), (unit(rate(shot('mine7', 1.15, 7), .8)), .7, .5), (thump(62, 24, .25, 1.6, 5), 1.1), (unit(lp(seg('quake', 12, 24, 2), 220)), .4, 1), (dirtfall(r, 8, 24, 1), .3, 1.6)), 22), 8), 5))
def liftoff(i, r):
    v = unit(seg('volc', 2.95, 14, 2)); j = unit(np.concatenate([roar(r, 5, .7, 50), roar(r, 6.2, .75, 50)])); t = np.arange(len(j)) / SR; j = j * (np.minimum(1, t / .6) * np.exp(-np.maximum(0, t - 5) / 2.4))[:, None]; return fade(limit(hp(mix(11, 2, (unit(shot('rocket', 0, 2.2)), .5), (unit(rate(shot('mine2', .5, 4), .8)), .7), (v * np.exp(-np.maximum(0, np.arange(len(v)) / SR - 5) / 2.6)[:, None], .7), (j, .6), (thump(60, 30, .3, 1.2, 4), .8)), 26), 6), 4)
add('blastoff', 'shot', liftoff)
add('siren', 'shot', lambda i, r: fade(mix(10, 2, *[(wide(unit(hp(rate(seg('siren', .2, 13.5, 1), q), 150)), r), g, t) for q, g, t in ((.62, .8, 0), (.5, .55, .25))], (wide(lp(unit(hp(rate(seg('siren', .2, 13.5, 1), .62), 150)), 1200), r, 40), .35, .34)), 3, .05))
add('jet1 jet2', 'shot', lambda i, r: fade(limit(hp(rate(seg('taj_jet', [9.5, 75.5][i], [22.5, 87][i], 2), [1.1, 1.0][i]), 38), 4), 5, 1.0))
def thunder(i, r): x = [lambda: seg('storm', 2.7, 14.5, 2), lambda: seg('storm', 43.0, 54.5, 2), lambda: rate(seg('thun', 2.2, 13.5, 2), .95)][i](); x = lp(hp(x, 26), 4000 if i < 2 else 9000); return fade(limit(mix(len(x) / SR, 2, (x, 1), (thump(48, 26, .3, 1.0, 4), .25 * np.abs(x).max() * (i == 0), .3)), 5), 5, .01)
add('thunder1 thunder2 thunder3', 'shot', thunder)
add('ignite', 'shot', lambda i, r: fade(limit(hp(rate(seg('flame', .5, 3.2, 2), .85), 45), 3), 1.2, .01))
# beds
def crackle(i, r): return lay('camp', 72, 9, 1.5, .8, f=lambda x: hp(x, 60)) * .7 + lay('camp', 24, 9, 1.0, 1, f=lambda x: hp(x, 1400), fl=False) * .55 + lay('flame', .75, 9, .15, .6, 6, f=lambda x: lp(x, 380)) * .25
add('fire', 9.0, crackle)
add('rain', 18.0, lambda i, r: lay('rain', 42, 18, 3, ch=2, f=lambda x: hp(x, 170), fl=False))
add('wind', 20.0, lambda i, r: lay('trees', 6, 20, 4, .92, ch=2, f=lambda x: hp(x, 70), fl=False))
add('howl', 20.0, lambda i, r: lay('howl', 60, 20, 4, .9, ch=2, f=lambda x: hp(x, 60), fl=False))
add('waves', 24.0, lambda i, r: lay('waves', 60, 24, 4, ch=2, f=lambda x: hp(x, 45), fl=False))
add('birds', 24.0, lambda i, r: lay('meadow', 42, 24, 4, ch=2, f=lambda x: hp(x, 2100, 4), fl=False))

def render(n):  # raw recipe, cached so that a group can be balanced afterwards
    k, g, f = A[n]; x = f(); x = x - x.mean(0) if k != 'shot' else x; assert np.isfinite(x).all(), n
    np.save(f'{TMP}/raw_{n}.npy', x.astype('f4')); return n
def encode(n, x, bits, d=None):
    import soundfile as sf
    p = f'{TMP}/{n}.wav'; sf.write(p, x, SR, subtype='PCM_24'); r = subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-s', '3', '-ue', 'vbrq', str(bits), p, f'{d or OUT}/{n}.m4a'], capture_output=True, text=True); assert r.returncode == 0, (n, r.stderr); os.remove(p)
def finish(g):  # same loudness for every take of a group, then one common gain up to -1 dBFS (loops: -20 dB RMS, peaks below -2)
    ns = [n for n in A if A[n][1] == g]; X = {n: np.load(f'{TMP}/raw_{n}.npy').astype(float) for n in ns}; out = []
    if A[ns[0]][0] == 'shot': ref = np.median([loud(x) for x in X.values()]); X = {n: x * ref / loud(x) for n, x in X.items()}; k = (.78 if g == 'collapse1' else .84) / max(np.abs(x).max() for x in X.values()); X = {n: x * k for n, x in X.items()}
    else: X = {n: x * min((.085 / rms(hp(x, 120)) if n.endswith(('_idle', '_load')) else .1 / rms(x)), .79 / np.abs(x).max()) for n, x in X.items()}  # engines: by the part that can be heard
    for n, x in X.items():
        kind = A[n][0]
        if kind != 'shot': p = int(PAD * SR); x = np.concatenate([x[-p:], x, x[:p]])
        os.remove(f'{TMP}/raw_{n}.npy'); encode(n, x, 78 if n not in ('rain', 'wind', 'howl', 'waves', 'birds', 'mega', 'blastoff', 'thunder1', 'thunder2', 'thunder3', 'jet1', 'jet2', 'siren') else 60); out.append((n, kind, x.shape, os.path.getsize(f'{OUT}/{n}.m4a')))
    return out
# ---- measurements on the shipped files (nobody has to listen to find a click) ----
BANDS = [(20, 45), (45, 90), (90, 250), (250, 1000), (1000, 4000), (4000, 16000)]
def bands(x): f = np.fft.rfftfreq(len(x), 1 / SR); P = (np.abs(np.fft.rfft(x * np.hanning(len(x))[:, None], axis=0)) ** 2).sum(1); T = P.sum() + 1e-20; return [10 * np.log10(P[(f >= a) & (f < b)].sum() / T + 1e-9) for a, b in BANDS]
def decode(n):
    import soundfile as sf
    p = f'{TMP}/chk_{n}.wav'; subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEF32', f'{OUT}/{n}.m4a', p], check=True); x, sr = sf.read(p, always_2d=True); os.remove(p); assert sr == SR; return x
def trim(x, L, a=int(.06 * SR), m=int(.025 * SR)):  # what the player does after decoding: exact length, last 25 ms blended into the stored lead-in, so codec noise cannot tick
    y = x[a:a + L].copy(); t = np.linspace(0, 1, m)[:, None]; y[-m:] = y[-m:] * (1 - t) + x[a - m:a] * t; return y
def tick(y, o=32):
    # A click is a sample that the 32 before it do not predict. Fits one linear predictor to the loop and compares its error at the wrap with the 99.9th percentile elsewhere, both in units of the usual error.
    from scipy.linalg import solve_toeplitz
    m = y[:, 0]; r = np.fft.irfft(np.abs(np.fft.rfft(m, 2 * len(m))) ** 2)[:o + 1]; r[0] *= 1 + 1e-9; a = solve_toeplitz(r[:o], r[1:o + 1]); z = np.concatenate([m[-4800:], m]); e = np.abs(sosfilt_fir(z, a)); q = np.median(e) + 1e-12; w = 4800; inside = np.concatenate([e[o:w - 300], e[w + 300:]]); return float(e[w - 2:w + o].max() / q), float(np.percentile(inside, 99.9) / q)
def sosfilt_fir(z, a): return np.convolve(z, np.concatenate([[1], -a]))[:len(z)]
def check(n, x=None):
    kind = A[n][0]; x = decode(n) if x is None else x; bad = []; pk = np.abs(x).max(); dc = abs(x.mean(0)).max()
    if pk > 1.0: bad.append(f'clip {pk:.2f}')
    if dc > .003: bad.append(f'dc {dc:.4f}')
    if kind == 'shot':
        m = np.abs(x).max(1); on = int(np.argmax(m > .1 * m.max())) / SR * 1000; slow = n[:3] in ('far', 'jet', 'thu', 'rev', 'bla', 'sir', 'ign', 'whi', 'bra', 'col', 'deb'); info = f'on {on:5.1f}ms crest {20 * np.log10(pk / rms(x)):4.1f} loud {20 * np.log10(loud(x)):5.1f}'
        if on > 5 and not slow: bad.append(f'late start {on:.1f} ms')
        if np.abs(x[-int(.004 * SR):]).max() > .01: bad.append('cut tail')
    else:
        a = int(.06 * SR); L = int(kind * SR); y = trim(x, L); w = int(.25 * SR); lv = 20 * np.log10(np.sqrt((y[:len(y) // w * w].reshape(-1, w, y.shape[1]) ** 2).mean((1, 2))) + 1e-9); sp = lv.max() - lv.min()
        # seam: jump and spectrum across the wrap against the same measure at 60 places inside the loop
        z = np.concatenate([y, y]); W = int(.04 * SR); win = np.hanning(W)[:, None]
        def dist(p): A_, B_ = [np.log(np.convolve((np.abs(np.fft.rfft(q * win, axis=0)) ** 2).sum(1), np.ones(5) / 5, 'same')[2:320] + 1e-9) for q in (z[p - W:p], z[p:p + W])]; return float(np.abs(A_ - B_).mean())
        ps = np.linspace(W + 9, L - W - 9, 60).astype(int); D = [dist(p) for p in ps]; ds = dist(L); js, jm = tick(y); info = f'spread {sp:4.1f}dB seam {ds:.2f}/{np.median(D):.2f}<{np.max(D):.2f} tick {js:.1f}<{jm:.1f}'
        if ds > np.max(D) * 1.05: bad.append('seam spectrum')
        if js > max(6, jm): bad.append('seam click')
        if sp > (3.5 if n not in ('squeal', 'waves', 'wind', 'howl', 'birds', 'fire', 'rain', 'turret') else 30): bad.append('pumping')
    b = bands(x)
    if n[:4] in ('tank', 'how1', 'how2', 'how3', 'how4', 'expl', 'expm', 'kill') and n != 'tankhit':
        if 10 * np.log10(10 ** (b[0] / 10) + 10 ** (b[1] / 10)) < -9: bad.append('no weight below 90 Hz')
        h = x[:int(.06 * SR)]
        if bands(h)[5] < -22: bad.append('no crack above 4 kHz')
    return f'{n:12s} pk {pk:.2f} {info} | ' + ' '.join(f'{v:4.0f}' for v in b) + ('   <<< ' + ', '.join(bad) if bad else ''), bad
def init(r, t, o): global ROOT, TMP, OUT; ROOT, TMP, OUT = r, t, o
if __name__ == '__main__':
    import multiprocessing as mp
    root, tmp, out = map(os.path.abspath, sys.argv[1:4]); init(root, tmp, out); what = sys.argv[4] if len(sys.argv) > 4 else ''; ctx = mp.get_context('fork')
    if what == 'check':
        with cf.ProcessPoolExecutor(5, ctx) as ex: rows = list(ex.map(check, A))
        print('band dB of total:', BANDS); [print(r) for r, _ in rows]; print(sum(bool(b) for _, b in rows), 'files with problems of', len(rows)); sys.exit(any(b for _, b in rows))
    want = [n for n in A if not what or n in what.split(',') or A[n][1] in what.split(',')]; groups = sorted({A[n][1] for n in want}); want = [n for n in A if A[n][1] in groups]
    with cf.ProcessPoolExecutor(5, ctx) as ex:
        for f in cf.as_completed({ex.submit(render, n): n for n in want}): print(f.result(), end=' ', flush=True)
        print(); tot = 0
        for rows in ex.map(finish, groups):
            for n, k, sh, b in rows: tot += b; print(f'{n:12s} {str(k):5s} {sh[0] / SR:6.2f}s {sh[1]}ch {b / 1024:7.1f}K')
        print(f'{len(want)} files, {tot / 1e6:.2f} MB')
