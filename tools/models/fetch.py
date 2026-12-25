import json,gzip,sys,os,urllib.request,concurrent.futures as cf,struct,re
D=sys.argv[1]; P=json.load(gzip.open(f'{D}/paths.json.gz')); ids=sys.argv[2:]
def go(i):
    u=[k for k in P if k.startswith(i)] if len(i)<32 else [i]
    if len(u)!=1 or u[0] not in P: return i,'missing'
    t=f'{D}/obja/{i[:8]}.glb'
    if not os.path.exists(t):
        with urllib.request.urlopen(urllib.request.Request('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+P[u[0]],headers={'User-Agent':'asset-fetch'}),timeout=100) as f: b=f.read()
        if b[:4]!=b'glTF': return i,'not glb'
        open(t,'wb').write(b)
    b=open(t,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); off=20+n+8; A=j['accessors']
    tri=sum((A[p['indices']]['count'] if 'indices' in p else A[p['attributes']['POSITION']]['count'])//3 for m in j['meshes'] for p in m['primitives'])
    sz=[]
    for im in j.get('images',[]):
        v=j['bufferViews'][im['bufferView']]; d=b[off+v.get('byteOffset',0):][:v['byteLength']]
        if d[:4]==b'\x89PNG': sz.append(struct.unpack('>II',d[16:24])[0])
        else:
            k=2
            while k<len(d)-9:
                if d[k]!=255: break
                if d[k+1] in(0xC0,0xC1,0xC2): sz.append(struct.unpack('>H',d[k+7:k+9])[0]); break
                k+=2+struct.unpack('>H',d[k+2:k+4])[0]
    nm=sum('normalTexture' in m for m in j.get('materials',[])); return i,f'{len(b)>>20}MB tris {tri} mats {len(j.get("materials",[]))} normalmaps {nm} tex {sorted(sz,reverse=True)[:10]}'
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(go,ids): print(*r)
