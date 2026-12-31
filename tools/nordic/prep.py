import re,os
from PIL import Image
S='../pic/shots/'; h=open('index.html').read(); n=set(re.findall(r"\['(\w+_pair_\w+)'",h))
print(len(n))
for a in sorted(n)+['men_line','arm_line','snow_line']:
    i=Image.open(S+a+'.jpg').convert('RGB'); w=1400 if 'pair' in a else 2200; i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); i.save('img/'+a+'.jpg',quality=84); 
    if 'line' in a: print(a,i.size)
print(sum(os.path.getsize('img/'+f) for f in os.listdir('img'))//1024,'KB')
