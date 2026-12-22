from generate import *
def require(ok):
    if not ok:raise ValueError('Ugyldig opgavepakke')
def validate(data,count=50):
    L=data['puzzles']
    require(data['schemaVersion']==1 and data['libraryVersion']==hashlib.sha256(json.dumps(L,sort_keys=True).encode()).hexdigest()[:12])
    seen=set()
    sizes=set()
    for x in L:
        h,w,r,a,z=[x[m] for m in ['rows','cols','regions','givens','solution']]
        k=levels.index(x['difficulty'])
        require((h,w) in dimensions(k) and x['schemaVersion']==1 and x['generatorVersion']=='1')
        I,E,N=geometry(h,w)
        require(all(len(l)==len(I) and all(type(v)==int for v in l) for l in [a,r,z]))
        G=groups(r)
        require(list(dict.fromkeys(r))==list(range(len(G))) and shape(G,w))
        for g in G:
            sizes.add(len(g))
            t={min(g)}
            for _ in g:t|=set.union(*(E[i] for i in t))&g
            require(t==g and len(g)<=5 and {z[i] for i in g}==set(range(1,len(g)+1)))
        require(all(a[i] in (0,z[i]) and all(z[i]!=z[j] for j in N[i]) for i in I))
        require(x['id']==identity(h,w,r,a) and x['id'] not in seen)
        seen.add(x['id'])
        s=solver(r,N,time.monotonic()+10)
        require(s(a)[0]==[z] and classify(s,a)==(k,x['steps'],x['branches']) and x['difficultyReason']==reasons[k])
    for l in levels:
        dims=[(x['rows'],x['cols']) for x in L if x['difficulty']==l]
        require(len(dims)>=count and len(set(dims))>=min(count,2))
    require(count>0 and (count<50 or len(sizes)==5))
    print(len(L),'OK')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--input',default='public/puzzles')
    validate(json.loads((Path(p.parse_args().input)/'library.json').read_text()))
