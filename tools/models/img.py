# Picture files for packbld.mjs, read and written by Blender's own library so that nothing has to be installed.
# usage: Blender -b --factory-startup -noaudio -P img.py -- raw <in> <out.rgb> ...      every pair becomes plain RGB bytes
#        Blender -b --factory-startup -noaudio -P img.py -- webp <in.grey> <width> <out.webp> ...
import sys
import numpy as np
import OpenImageIO as oiio
a = sys.argv[sys.argv.index('--') + 1:]
if a[0] == 'raw':
    for i in range(1, len(a), 2):
        f = oiio.ImageInput.open(a[i]); s = f.spec(); d = f.read_image(oiio.UINT8).reshape(s.height, s.width, s.nchannels); f.close()
        (d[..., :3] if s.nchannels >= 3 else np.repeat(d[..., :1], 3, 2)).tofile(a[i + 1])
else:
    for i in range(1, len(a), 3):
        w = int(a[i + 1]); d = np.fromfile(a[i], np.uint8).reshape(-1, w); s = oiio.ImageSpec(w, d.shape[0], 3, oiio.UINT8); s.attribute('compression', 'webp:88')
        f = oiio.ImageOutput.create(a[i + 2]); assert f.open(a[i + 2], s), f.geterror(); assert f.write_image(np.repeat(d[..., None], 3, 2)), f.geterror(); f.close()
