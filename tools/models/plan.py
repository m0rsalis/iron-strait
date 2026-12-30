import sys,json
from PIL import Image,ImageDraw
f,out,names=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
R=[]
for n in names:
    V=[]
    for v in ('top','right'):
        im=Image.open(f'{f}/{n}_{v}.ppm').convert('RGB'); j=json.load(open(f'{f}/{n}_{v}.json')); d=ImageDraw.Draw(im,'RGBA'); S=j['S']
        a=int(j['u0']*2)-1
        for i in range(a,a+40):
            u=i/2; x=(u-j['u0'])*S
            if 0<=x<im.width: d.line((x,0,x,im.height),fill=(255,255,255,90 if i%2==0 else 40)); 
            if 0<=x<im.width-20: d.text((x+2,1),f"{u*j['us']:g}",fill=(255,240,90))
        for i in range(-12,14):
            w=i/2; y=(j['v1']-w)*S
            if 0<=y<im.height: d.line((0,y,im.width,y),fill=(255,255,255,90 if i%2==0 else 40)); d.text((2,y+1),f"{w*j['vs']:g}",fill=(140,240,255))
        V.append(im)
    w=V[0].width+V[1].width+30; h=max(V[0].height,V[1].height)+18; o=Image.new('RGB',(w,h),(20,20,24)); o.paste(V[0],(0,18)); o.paste(V[1],(V[0].width+20,18)); ImageDraw.Draw(o).text((4,3),n,fill=(255,255,255)); R.append(o)
cols=int(sys.argv[4]) if len(sys.argv)>4 else 2; rows=[R[i:i+cols] for i in range(0,len(R),cols)]
W=max(sum(i.width+12 for i in r) for r in rows); H=sum(max(i.height for i in r)+12 for r in rows); o=Image.new('RGB',(W,H)); y=0
for r in rows:
    x=0
    for i in r: o.paste(i,(x,y)); x+=i.width+12
    y+=max(i.height for i in r)+12
o.save(out); print(o.size)
