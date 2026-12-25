"""Neural Amp Modeler (WaveNet) inference in plain numpy. Loads a .nam JSON file, runs a mono 48 kHz DI signal through it."""
import json, numpy as np
class Nam:
    def __init__(s, path):
        d = json.load(open(path)); assert d['architecture'] == 'WaveNet', d['architecture']
        w = np.array(d['weights'], np.float32); p = 0; s.arrays = []; s.loud = (d.get('metadata') or {}).get('loudness')
        def take(*sh):
            nonlocal p; n = int(np.prod(sh)); a = w[p:p + n].reshape(sh); p += n; return a
        for c in d['config']['layers']:
            assert not c['gated'] and c['activation'] == 'Tanh'; ch = c['channels']; k = c['kernel_size']
            A = dict(re=take(ch, c['input_size'], 1)[:, :, 0], L=[])
            for dil in c['dilations']: A['L'].append((dil, take(ch, ch, k), take(ch), take(ch, c['condition_size'], 1)[:, :, 0], take(ch, ch, 1)[:, :, 0], take(ch)))
            A['hw'] = take(c['head_size'], ch, 1)[:, :, 0]; A['hb'] = take(c['head_size']) if c['head_bias'] else 0; s.arrays.append(A)
        s.scale = float(w[p]); assert p + 1 == len(w), (p, len(w))
        s.rf = 1 + sum(2 * l[0] for A in s.arrays for l in A['L'])
    def _run(s, x):
        x = x[None].astype(np.float32); cond = x; h = None
        for A in s.arrays:
            y = A['re'] @ x; hs = 0 if h is None else h
            for dil, W, b, mix, o, ob in A['L']:
                n = y.shape[1]; z = W[:, :, 2] @ y
                for j, off in ((1, dil), (0, 2 * dil)): z[:, off:] += W[:, :, j] @ y[:, :n - off]
                z += b[:, None]; z += mix @ cond; np.tanh(z, out=z); hs = hs + z; y = y + (o @ z + ob[:, None])
            h = A['hw'] @ hs + (A['hb'][:, None] if np.ndim(A['hb']) else 0); x = y
        return h[0] * s.scale
    def __call__(s, x, block=1 << 17):
        x = np.concatenate([np.zeros(s.rf, np.float32), np.asarray(x, np.float32)]); out = []
        for i in range(s.rf, len(x), block): out.append(s._run(x[i - s.rf:i + block])[s.rf:])
        return np.concatenate(out)
