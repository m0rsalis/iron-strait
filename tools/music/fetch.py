"""Download the openly licensed source samples of the soundtrack into <dl dir> (about 1.6 GB while unpacked; delete it once bank.py has run).
Usage:  uv venv v --python 3.12 && uv pip install --python v/bin/python numpy scipy numba soundfile soxr pyloudnorm matplotlib av
        v/bin/python -I fetch.py <dl> && v/bin/python -I bank.py <dl> <work> && sh build.sh v/bin/python <dl> <work> ../../public/audio/music fulda shock diesel menu supply
After bank.py only <dl>/nam and <dl>/ir are still needed. Everything downloaded is treated as data; nothing from it is executed. Licences: see CREDITS.md, section Music."""
import glob, io, json, os, re, struct, sys, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
D = os.path.abspath(sys.argv[1]); Q = urllib.parse.quote; RAW = 'https://raw.githubusercontent.com/'
def get(u, h={}):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=90).read()
        except Exception as e: err = e
    raise err
def save(f, b): os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(b)
class Remote(io.RawIOBase):
    """Seekable view of a remote file through HTTP ranges, so single hits can be taken out of the 5.6 GB CrocellKit archive."""
    B = 1 << 20
    def __init__(s, u): s.u, s.p, s.c = u, 0, {}; s.n = int(urllib.request.urlopen(urllib.request.Request(u, method='HEAD')).headers['Content-Length'])
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.p
    def seek(s, o, w=0): s.p = (0, s.p, s.n)[w] + o; return s.p
    def read(s, n=-1):
        n = min(s.n - s.p, n if n >= 0 else s.n); out = b''
        while n > 0:
            k = s.p // s.B
            if k not in s.c:
                if len(s.c) > 40: s.c.pop(next(iter(s.c)))
                s.c[k] = get(s.u, {'Range': f'bytes={k * s.B}-{min(s.n, (k + 1) * s.B) - 1}'})
            b = s.c[k][s.p - k * s.B:][:n]; out += b; s.p += len(b); n -= len(b)
        return out
    def readinto(s, b): d = s.read(len(b)); b[:len(d)] = d; return len(d)
# instrument: (number of hits, seconds kept)
KIT = dict(KDrumR=(40, 1), Snare=(60, 1.3), SnareRim=(8, 1.5), Tom1=(12, 2.6), Tom2=(12, 2.6), FTom1=(12, 2.6), FTom2=(12, 2.6), HihatClosed=(36, 1.2), HihatSemiOpen=(20, 2.5), HihatOpen=(14, 2.6), CrashL=(6, 5.1), CrashR=(6, 5.1), ChinaR=(6, 4.1), RideR=(12, 2.6), RideRBell=(8, 2.6))
def kit(a):
    inst, (n, sec) = a; z = zipfile.ZipFile(Remote('https://drumgizmo.org/kits/CrocellKit/CrocellKit1_1.zip')); x = z.read(f'CrocellKit/{inst}/{inst}.xml').decode(); s = sorted(((float(p), f) for p, f in re.findall(r'power="([\d.e-]+)">\s*<audiofile[^>]*file="([^"]+)"', x)), reverse=True)
    top = s[:max(3, n * 2 // 3)]; rest = s[len(top):]; k = n - len(top); top += rest[::max(1, len(rest) // k)][:k] if rest and k > 0 else []; pw = ''
    for i, (p, f) in enumerate(top):
        with z.open(f'CrocellKit/{inst}/{f}') as h:
            b = h.read(4096); j = b.find(b'data'); q = b.find(b'fmt '); _, _, sr, _, al, _ = struct.unpack('<HHIIHH', b[q + 8:q + 24]); need = min(struct.unpack('<I', b[j + 4:j + 8])[0], int(sr * sec) * al); d = b[j + 8:]
            while len(d) < need:
                r = h.read(min(1 << 20, need - len(d)))
                if not r: break
                d += r
            d = d[:need // al * al]; hd = bytearray(b[:j + 8]); hd[4:8] = struct.pack('<I', j + len(d)); hd[j + 4:j + 8] = struct.pack('<I', len(d)); save(f'{D}/crocell/{inst}/{i:02d}.wav', bytes(hd) + d); pw += f'{i:02d} {p}\n'
    save(f'{D}/crocell/{inst}/power.txt', pw.encode()); print(inst, len(top), flush=True)
def renoise(name, path):
    import av, numpy as np, soundfile as sf                                                        # these FLACs are 32-bit, which libsndfile does not read
    z = zipfile.ZipFile(io.BytesIO(get('https://files.renoise.com/forum/downloads/Instruments/' + path))); os.makedirs(f'{D}/{name}/wav', exist_ok=True)
    for n in z.namelist():
        if n.endswith('.flac'): c = av.open(io.BytesIO(z.read(n))); a = np.concatenate([f.to_ndarray() for f in c.decode(audio=0)], -1).reshape(-1); sf.write(f'{D}/{name}/wav/{os.path.basename(n)[:-5]}.wav', (a / 2 ** 31).astype('float32'), 44100, subtype='FLOAT')
    print(name, flush=True)
def tree(repo): return [t['path'] for t in json.loads(get(f'https://api.github.com/repos/{repo}/git/trees/HEAD?recursive=1'))['tree'] if t['type'] == 'blob']
def github(name, repo, pat, flat=False):
    L = [p for p in tree(repo) if re.search(pat, p) and '-looped' not in p]; f = lambda p: save(f"{D}/{name}/{'' if flat else os.path.basename(os.path.dirname(p)) + '/'}{os.path.basename(p)}", get(f'{RAW}{repo}/HEAD/' + Q(p)))
    with ThreadPoolExecutor(12) as e: list(e.map(f, L)); print(name, len(L), flush=True)
if __name__ == '__main__':
    renoise('cb_power', 'Carbonthief-Power_Chords_Std_DI/Power%20Chords%20Std%20DI.xrni'); renoise('cb_seven', 'Carbonthief-Seven_String_Guitar/Guitar%20by%20Carbonthief.xrni')
    github('growlybass', 'sfzinstruments/karoryfer.growlybass', r'^sustain/'); github('sso', 'peastman/sso', r'Samples/(Chorus/|Trombones/trombones-(stc|sus)|Horns/horns-(stc|sus-ff)|Tuba/tuba-stc|Percussion/(timpani|cymbal_roll|piatti)|Celli/celli-sus)')
    github('vcsl', 'sgossner/VCSL', r'(Anvil/|Brake Drum/|Bass Drum 2/bassdrum_hit|Snare Drum, Modern 2/)'); github('orks', 'sfzinstruments/karoryfer.272-merry-orks', r'samples/misc/(hey|oh|ugh)_')
    for f in ('V30-P1-opus87', 'V30-P1-sene935', 'V30-P2-audix-i5', 'V30-P2-sene935'): save(f'{D}/ir/{f}.wav', get(f'{RAW}AidaDSP/aidadsp-lv2/HEAD/irs/deer%20ink%20studios/{f}-deerinkstudios.wav'))
    for f in ('Helga B 5150 BlockLetter - Boosted', 'Helga B 6505+ Red ch - MXR Drive', 'Tudor N Driftwood Nightmare Low Gain   TS', "Tim R JCM2000 L2 G6 805'd"): save(f"{D}/nam/{f.replace(' ', '_')}.nam", get(f'{RAW}pelennor2170/NAM_models/HEAD/' + Q(f + '.nam')))
    with ThreadPoolExecutor(5) as e: list(e.map(kit, KIT.items()))
