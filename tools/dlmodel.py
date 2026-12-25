import json,sys,os,urllib.request,concurrent.futures as cf
d,res=sys.argv[1],sys.argv[2]; jobs=[]
for n in sys.argv[3:]:
    p=f'{d}/files/{n}.json'
    j=json.load(open(p)); g=j['gltf'][res]['gltf']; base=os.path.join(d,'models',n)
    items=[(n+'.gltf',g['url'],g['size'])]+[(k,x['url'],x['size']) for k,x in g['include'].items()]
    for k,u,s in items:
        t=os.path.normpath(os.path.join(base,k)); assert t.startswith(base) and u.startswith('https://dl.polyhaven.org/')
        if os.path.exists(t) and os.path.getsize(t)==s: continue
        os.makedirs(os.path.dirname(t),exist_ok=True); jobs.append((u,t,s))
def go(a):
    u,t,s=a; r=urllib.request.Request(u,headers={'User-Agent':'asset-fetch'})
    with urllib.request.urlopen(r,timeout=120) as f, open(t,'wb') as o:
        while (b:=f.read(1<<20)): o.write(b)
    return (t,os.path.getsize(t)==s)
with cf.ThreadPoolExecutor(8) as ex:
    r=list(ex.map(go,jobs)); print(len(r),'files; bad:',[t for t,ok in r if not ok])
