#!/bin/zsh
# join.sh out width names...: pictures one under the other
cd /private/tmp/claude-502/s/526370027708/scratchpad/pic; uv run --offline --with pillow python -I - "$@" <<'P'
import sys
from PIL import Image
o,w,*n=sys.argv[1:];w=int(w);I=[Image.open(f'shots/{x}.jpg') for x in n];I=[i.resize((w,int(i.height*w/i.width))) for i in I]
S=Image.new('RGB',(w,sum(i.height for i in I)));y=0
for i in I: S.paste(i,(0,y));y+=i.height
S.save(f'shots/{o}.jpg',quality=88);print(S.size)
P
