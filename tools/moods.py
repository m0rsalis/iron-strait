# Voices with a mood, for the armies whose language Qwen3-TTS does not speak (3 Czech, 7 Polish, 8 Swedish, 10 Finnish, 12 Norwegian, 14 Danish). Every speaker is invented from a description and then
# recorded calm, in a hurry and shouting; each line is read in the mood it belongs to, together with the others of that mood, so that it has a flow.
#   python tools/moods.py people <VoxCPM2 folder> <scratch> [takes] [army,army]   who they are: a calm sample of each, then the same person in the other moods
#   python tools/moods.py read <VoxCPM2 folder> <scratch> [takes] [army,army]     all but Czech: VoxCPM2 (Apache 2.0) speaks these languages itself
#   python tools/moods.py read3 <MOSS-TTS-Local folder> <its tokenizer> <scratch> <round 1 | 2> [takes]      Czech: MOSS-TTS (Apache 2.0) in those voices. Round 1 has a slight Polish accent,
#                                                                            round 2 takes the cleanest Czech of round 1 as its sample
#   python tools/moods.py judge <whisper folder> <scratch>                   cuts, writes down what is heard, measures pace and pitch
#   python tools/moods.py alone <VoxCPM2 folder> <whisper folder> <scratch> [takes] [army,army]   after judge: lines that ran into each other or were not understood, each on its own
#   python tools/moods.py choose <scratch> [army,army]                       picks.json and cut/ in the form that `voices.py pack` reads
# No real person's voice is used anywhere.
import sys, os, json, glob, time
from voices import SPEAKERS, lines, about, off, split, level
CS, PL = 3, 7; CODE = {CS: 'cs', PL: 'pl', 8: 'sv', 10: 'fi', 12: 'no', 14: 'da'}; CALM, QUICK, LOUD = 's', 'm', 'a'
MOOD = {
 'ann': {'s': 'serious, authoritative, brisk', 'a': 'raising the alarm, loud, urgent, tense, fast'},
 'i1': {'s': 'alert and tense, answers at once', 'm': 'in a hurry, loud, driving the men on, fast', 'a': 'screaming orders at the top of the lungs in the middle of a battle, furious, very fast'},
 'i2': {'s': 'nervous, breathless, answers at once', 'm': 'out of breath from running, eager, fast', 'a': 'screaming in the middle of a battle, close to panic, very fast'},
 'v': {'s': 'loud over the roar of an engine, alert', 'm': 'shouting over the roar of an engine, energetic, fast', 'a': 'yelling at the crew in the heat of battle, furious, very fast'},
 'g': {'s': 'disciplined, brisk, level', 'm': 'loud, brisk, pressing for time', 'a': 'shouting fire commands over the thunder of guns, very fast'},
 'a': {'s': 'relaxed and dry over the radio, quick', 'm': 'dry, quick, sure', 'a': 'tense, focused, fast, going into the attack'},
 't': {'s': 'annoyed, just woken from a nap', 'm': 'grumbling, sarcastic, fast'},
 'e': {'s': 'cheerful, quick', 'm': 'cheerful, confident, quick'} }
CALMEST = {'a', 't', 'e', 'ann'}  # these do not shout when they are in a hurry
def groups(sp, f):  # [(mood, part, [(key, text)])]: what is read in one go, six lines at most
    g = {}
    for k, t in lines(sp, f): g.setdefault(('a' if '!' in t else 's') if sp == 'ann' else k[2], []).append((k, t))
    return [(c, i, L[i * 6:i * 6 + 6]) for c, L in g.items() for i in range((len(L) + 5) // 6)]
def script(sp, c, L): return ' '.join(t if t[-1] in '!?' or c == CALM or sp in CALMEST else t[:-1] + '!' for _, t in L)
def flat(r, np): a = np.array(r.audio).squeeze(); return a.mean(0 if a.shape[0] < a.shape[-1] else 1) if a.ndim > 1 else a
def vox(folder):
    import numpy as np, mlx.core as mx
    from mlx_audio.tts import load
    mx.set_cache_limit(int(6e8)); m = load(folder)
    def say(text, how, seed, ref=None): mx.random.seed(seed); r = list(m.generate(text=text, instruct=how, inference_timesteps=12, cfg_value=2.6 if ref else 2., **({'ref_audio': ref} if ref else {}))); mx.clear_cache(); return np.concatenate([flat(q, np) for q in r]), r[0].sample_rate
    return say
def sample(f): return PL if f == CS else f  # whose lines the samples say: the Czechs speak Polish there, it is the mood and the voice that count
def woman(sp, f): return 'woman' in about(sp, f)
def people(folder, d, takes, armies=(PL, CS)):
    import soundfile as sf
    os.makedirs(d + '/who', exist_ok=True); say = vox(folder)
    for f in armies:
        for sp in SPEAKERS:
            G = {c: L for c, i, L in groups(sp, sample(f)) if i == 0}
            for t in range(takes):
                for c in G:
                    p = f'{d}/who/{sp}_{f}_{c}_{t}.wav'
                    if os.path.exists(p): continue
                    t0 = time.time(); a, sr = say(script(sp, c, G[c]), (('' if woman(sp, f) or 'A man' in about(sp, f) else 'A man with a deep male voice. ') + about(sp, f).rstrip('.') + '. ' if c == CALM else '') + MOOD[sp][c], 100 * f + t, None if c == CALM else f'{d}/who/{sp}_{f}_s_{t}.wav'); sf.write(p, a, sr); print(os.path.basename(p), round(len(a) / sr, 1), 's in', round(time.time() - t0, 1), flush=True)
def best(d, sp, f):  # which of the invented people it is to be (chosen by `judge`)
    return json.load(open(d + '/who.json'))[f'{sp}_{f}']
def read(folder, d, takes, armies=(PL,)):
    import soundfile as sf
    os.makedirs(d + '/raw', exist_ok=True); say = vox(folder)
    for t in range(takes):
        for f in armies:
            for sp in SPEAKERS:
                b = best(d, sp, f)
                for c, i, L in groups(sp, f):
                    p = f'{d}/raw/{sp}_{f}_{c}{i}_{t}.wav'
                    if os.path.exists(p): continue
                    a, sr = say(script(sp, c, L), MOOD[sp][c], 900 + t, f'{d}/who/{sp}_{f}_{c}_{b}.wav'); sf.write(p, a, sr); print(os.path.basename(p), round(len(a) / sr, 1), flush=True)
def read3(folder, tok, d, turn, takes):
    import numpy as np, soundfile as sf, mlx.core as mx
    from mlx_audio.tts import load
    os.makedirs(d + '/raw', exist_ok=True); mx.set_cache_limit(int(6e8)); m = load(folder, lazy=True); own = json.load(open(d + '/own.json')) if turn == 2 else {}
    for sp in SPEAKERS:
        b = best(d, sp, CS)
        for c, i, L in groups(sp, CS):
            src = own.get(f'{sp}_{c}') if turn == 2 else f'{d}/who/{sp}_{CS}_{c}_{b}.wav'
            if not src: src = f'{d}/who/{sp}_{CS}_{c}_{b}.wav'
            todo = [t for t in range(takes) if not os.path.exists(f'{d}/raw/{sp}_{CS}_{c}{i}_{turn * 10 - 10 + t}.wav')]
            if not todo: continue
            code = m.encode_reference_audio(src, num_quantizers=m.config.n_vq, source=tok); mx.eval(code); tx = script(sp, c, L)
            for t in todo: mx.random.seed(500 * turn + t); r = next(m.generate(text=tx, language='Czech', max_tokens=int(12.5 * (len(tx) * .085 + 3)), prompt_audio_codes=code, audio_tokenizer_source=tok)); a = flat(r, np); sf.write(f'{d}/raw/{sp}_{CS}_{c}{i}_{turn * 10 - 10 + t}.wav', a, r.sample_rate); mx.clear_cache()
            print(sp, c, i, len(todo), 'takes', flush=True)
VOWELS = {CS: 'aeiouyáéěíóúůý', PL: 'aeiouyąęó', **{f: 'aeiouyåäöæøé' for f in (8, 10, 12, 14)}}
def syllables(t, f):
    n, V, t = 0, VOWELS[f], t.lower()
    if f > PL: return max(1, sum(c in V and (not i or t[i - 1] not in V) for i, c in enumerate(t)))  # vowels side by side are one syllable up there
    for i, c in enumerate(t):
        if c in V: n += not (f == PL and c == 'i' and i + 1 < len(t) and t[i + 1] in V)
        elif f == CS and c in 'rl' and i and t[i - 1] not in V + ' ' and (i + 1 == len(t) or t[i + 1] not in V): n += 1
    return max(1, n)
def measure(x, sr):  # length without silence, pitch in Hz, how far it moves in semitones
    import numpy as np
    w = int(.02 * sr); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same')); on = np.flatnonzero(e > .06 * e.max()); y = x[on[0]:on[-1] + 1]; W, lo, hi, F = int(.04 * sr), int(sr / 420), int(sr / 65), []
    for i in range(0, len(y) - W - hi, int(.01 * sr)):
        a = y[i:i + W + hi]; a = a - a.mean()
        if np.sqrt((a ** 2).mean()) < .12 * e.max(): continue
        A = np.fft.irfft(np.abs(np.fft.rfft(a * np.hanning(len(a)), 1 << int(np.ceil(np.log2(len(a) * 2))))) ** 2)[:hi + 1]; A = A / (A[0] + 1e-9); k = lo + int(np.argmax(A[lo:hi]))
        if A[k] > .45: F.append(sr / k)
    if len(F) < 4: return len(y) / sr, 0, 0
    F = np.array(F); s = 12 * np.log2(F / np.median(F)); s = s[np.abs(s) < 11]; return len(y) / sr, float(np.median(F)), float(np.percentile(s, 90) - np.percentile(s, 10))
def ear(folder, d):  # writes down what it hears in heard.json: {name: [share of wrong letters, what was heard, seconds, pitch, movement]}
    import numpy as np
    from math import gcd
    from scipy.signal import resample_poly
    from mlx_audio.stt import load
    m = load(folder); p = d + '/heard.json'; H = json.load(open(p)) if os.path.exists(p) else {}
    def hear(x, sr, f): g = gcd(sr, 16000); return m.generate(np.pad(resample_poly(x, 16000 // g, sr // g), 6400).astype(np.float32), language=CODE[f], verbose=False).text.strip()
    def note(n, x, sr, f, text): r = hear(x, sr, f); H[n] = [round(off(text, r), 2), r, *(round(v, 2) for v in measure(x, sr))]
    return H, note, lambda: json.dump(H, open(p, 'w'), ensure_ascii=False)
def alone(vfolder, wfolder, d, takes, armies):  # a line is good when all of it is understood, and three good takes are enough to choose from
    import soundfile as sf
    say = vox(vfolder); H, note, keep = ear(wfolder, d)
    for f in armies:
        for sp in SPEAKERS:
            b = best(d, sp, f)
            for c, i, L in groups(sp, f):
                for k, tx in L:
                    if min((v[0] for n, v in H.items() if n.startswith(f'{k}_{f}_')), default=1) <= .1: continue
                    for t in range(takes):
                        q = f'{k}_{f}_{t}s'
                        if q in H: continue
                        x, sr = say(script(sp, c, [(k, tx)]), MOOD[sp][c], 1700 + t, f'{d}/who/{sp}_{f}_{c}_{b}.wav'); r = split(x, sr, [tx]); y = level(x[r[0][0]:r[0][1]] if r else x, sr); sf.write(f'{d}/bits/{q}.wav', y, sr); note(q, y, sr, f, tx)
                        if sum(v[0] == 0 for n, v in H.items() if n.startswith(f'{k}_{f}_') and n[-1] == 's') > 2: break
                    keep(); T = [v for n, v in H.items() if n.startswith(f'{k}_{f}_') and n[-1] == 's']; v = min(T); print(f, k, len(T), 'takes', v[0], tx, '|', v[1], flush=True)
def judge(folder, d):
    import numpy as np, soundfile as sf
    H, note, keep = ear(folder, d); os.makedirs(d + '/bits', exist_ok=True)
    for w in sorted(glob.glob(d + '/who/*.wav')):
        n = 'who/' + os.path.basename(w)[:-4]
        if n in H: continue
        sp, f, c, t = n[4:].split('_'); f = sample(int(f)); x, sr = sf.read(w); note(n, x, sr, f, script(sp, c, {c: L for c, i, L in groups(sp, f) if i == 0}[c]))
    for w in sorted(glob.glob(d + '/raw/*.wav')):
        n = 'raw/' + os.path.basename(w)[:-4]
        if n in H: continue
        sp, f, ci, t = n[4:].split('_'); f = int(f); L = next(L for c, i, L in groups(sp, f) if f'{c}{i}' == ci); x, sr = sf.read(w); note(n, x, sr, f, ' '.join(q for _, q in L)); done = []
        for way in (0, 1):
            r = split(x, sr, [q for _, q in L], way) if len(L) > 1 else [(0, len(x))]
            if not r or r in done or done and sum(H[f'{k}_{f}_{int(t)}a'][0] for k, _ in L if f'{k}_{f}_{int(t)}a' in H) < .12 * len(L): continue  # the first way of cutting was right
            done.append(r)
            for (k, tx), (a, b) in zip(L, r): y = level(x[a:b], sr); q = f'{k}_{f}_{int(t)}{"ab"[way]}'; sf.write(f'{d}/bits/{q}.wav', y, sr); note(q, y, sr, f, tx)
        keep()
    keep(); who = {}; own = {}
    for f in sorted({int(n.split('_')[1]) for n in H if n.startswith('who/')}):  # the person who is understood in every mood, and whose voice rises when it has to
        for sp in SPEAKERS:
            T = sorted({int(n.rsplit('_', 1)[1]) for n in H if n.startswith(f'who/{sp}_{f}_')}); s = {}
            for t in T:
                g = {c: H[f'who/{sp}_{f}_{c}_{t}'] for c in MOOD[sp]}; rise = 12 * np.log2(max(1, g['a'][3]) / max(1, g['s'][3])) if 'a' in g else 3; low = 0 if woman(sp, f) else max(0, g['s'][3] - 190) / 60
                s[t] = sum(v[0] for v in g.values()) / len(g) * 4 - min(6, rise) * .08 + low + (max(0, 170 - g['s'][3]) / 40 if woman(sp, f) else 0)
            who[f'{sp}_{f}'] = min(T, key=s.get)
        if f == CS:
            for sp in SPEAKERS:
                for c in MOOD[sp]:
                    T = [n for n in H if n.startswith(f'raw/{sp}_{CS}_{c}0_') and int(n.rsplit('_', 1)[1]) < 10]
                    if T: own[f'{sp}_{c}'] = d + '/' + min(T, key=lambda n: H[n][0] * 4 - H[n][3] / 400 * (c == 'a')) + '.wav'
    json.dump(who, open(d + '/who.json', 'w')); json.dump(own, open(d + '/own.json', 'w')); print(who); print({k: (os.path.basename(v), H['raw/' + os.path.basename(v)[:-4]][0]) for k, v in own.items()})
def quicker(x, sr, k):  # the same voice at k times the pace: short pieces laid over each other where they fit best
    import numpy as np
    W, S = int(.030 * sr), int(.010 * sr); n = int(len(x) / k); out = np.zeros(n + 2 * W); sum_ = np.zeros(n + 2 * W); h = np.hanning(W); last = 0
    for o in range(0, n, W // 2):
        a = int(o * k); c = x[last + W // 2:last + W // 2 + W] if o else x[:W]; lo = max(0, a - S); z = x[lo:a + S + W]
        if len(z) < W or len(c) < W: b = min(a, max(0, len(x) - W))
        else: b = lo + int(np.argmax(np.correlate(z, c, 'valid') / (np.sqrt(np.convolve(z ** 2, np.ones(W), 'valid')) + 1e-6)))
        y = x[b:b + W]; out[o:o + len(y)] += y * h[:len(y)]; sum_[o:o + len(y)] += h[:len(y)]; last = b
    return (out / np.maximum(sum_, .3))[:n]
PACE = {'s': 4.8, 'm': 5.0, 'a': 5.0}  # syllables a second. The armies whose voices were liked speak at 4 to 5.7
def choose(d, armies=(CS, PL)):
    import numpy as np, soundfile as sf
    H = json.load(open(d + '/heard.json')); picks = {}; os.makedirs(d + '/cut', exist_ok=True); rows = []
    for f in armies:
        for sp in SPEAKERS:
            for c, i, L in groups(sp, f):
                for k, tx in L:
                    T = {n: v for n, v in H.items() if n.startswith(f'{k}_{f}_') and len(v) == 5}; mid = np.median([v[3] for v in T.values() if v[3]] or [150]); s = {}
                    for n, v in T.items():
                        pace = syllables(tx, f) / max(.2, v[2]); s[n] = min(1, v[0]) * 5 + max(0, PACE[c] - pace) * .30 + max(0, pace - 8) * .8 - min(9, v[4]) * .04 - (12 * np.log2(max(60, v[3]) / mid) * .07 if c == 'a' else 0) + abs(12 * np.log2(max(60, v[3]) / mid)) * (.03 if c == 'a' else .06)
                    n = min(s, key=s.get); v = H[n]; x, sr = sf.read(f'{d}/bits/{n}.wav'); pace = syllables(tx, f) / max(.2, v[2]); q = min(1.22, max(1, PACE[c] / pace)); y = quicker(x, sr, q) if q > 1.02 else x; sf.write(f'{d}/cut/{k}_{f}_0.wav', y, sr); picks[f'{k}_{f}'] = 0; rows.append((k, f, c, n.rsplit('_', 1)[1], v[0], round(pace, 1), round(pace * q, 1), round(v[3]), round(v[4], 1), tx, v[1]))
    json.dump(picks, open(d + '/picks.json', 'w')); json.dump(rows, open(d + '/rows.json', 'w'), ensure_ascii=False)
    for f in armies: print(f, 'lines', sum(r[1] == f for r in rows), {c: 'pace %.1f pitch %d moves %.1f' % tuple(np.median([(r[6], r[7], r[8]) for r in rows if r[1] == f and r[2] == c], 0)) for c in 'sma'}, 'wrong letters', round(np.mean([r[4] for r in rows if r[1] == f]), 3))
    for r in rows:
        if r[4] > .2: print('doubtful', *r)
if __name__ == '__main__':
    a = sys.argv[1:]; n = lambda i, o: int(a[i]) if len(a) > i else o
    arm = lambda i, o: [int(q) for q in a[i].split(',')] if len(a) > i else o
    {'people': lambda: people(a[1], a[2], n(3, 4), arm(4, (PL, CS))), 'read': lambda: read(a[1], a[2], n(3, 6), arm(4, (PL,))), 'read3': lambda: read3(a[1], a[2], a[3], int(a[4]), n(5, 5)), 'judge': lambda: judge(a[1], a[2]), 'alone': lambda: alone(a[1], a[2], a[3], n(4, 8), arm(5, tuple(CODE))), 'choose': lambda: choose(a[1], arm(2, (CS, PL)))}[a[0]]()
