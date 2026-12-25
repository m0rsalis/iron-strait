import sys,json,urllib.request,os,concurrent.futures as cf
out=sys.argv[1]
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}); return urllib.request.urlopen(r,timeout=60).read()
def go(n):
    j=json.loads(get('https://api.polyhaven.com/files/'+n)); r=[]
    for k,s in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm')):
        if k not in j: r.append('MISSING '+k); continue
        x=j[k]['1k']['jpg']; assert x['url'].startswith('https://dl.polyhaven.org/')
        b=get(x['url']); open(f'{out}/{n}_{s}.jpg','wb').write(b); r.append(len(b)==x['size'])
    return n,r
with cf.ThreadPoolExecutor(10) as ex:
    for x in ex.map(go,sys.argv[2:]): print(*x)
