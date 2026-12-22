import random, json, hashlib, argparse, time
from pathlib import Path
from itertools import combinations
class SearchBudget(Exception):pass
levels=['easy','medium','hard','expert']
reasons=['naked-single','hidden-single','pair/common-neighbour','search']
def dimensions(k):
    n=k+5
    return [(n,n),(n,n+1),(min(n+1,8),n+1+(k==3))]
def geometry(h,w):
    cells=range(h*w)
    dist=lambda i,j:(abs(i//w-j//w),abs(i%w-j%w))
    return cells,[{j for j in cells if sum(dist(i,j))==1} for i in cells],[{j for j in cells if i!=j and max(dist(i,j))==1} for i in cells]
def groups(r):
    return [{i for i,x in enumerate(r) if x==v} for v in dict.fromkeys(r)]
def shape(G,w):
    return len(set(map(len,G)))>1 and sum(len({i//w for i in g})>1 and len({i%w for i in g})>1 for g in G)*2>=len(G)
def solver(r,N,deadline):
    G=groups(r)
    P=[N[i]|(G[x]-{i}) for i,x in enumerate(r)]
    def solve(a,k=3,limit=2):
        steps=branches=0
        answers=[]
        def visit(d):
            nonlocal steps,branches
            if limit==1 and branches>5000:raise SearchBudget
            while True:
                if time.monotonic()>deadline: raise TimeoutError
                steps+=1
                for i,s in enumerate(d):
                    if not s:return
                    if len(s)==1:
                        for j in P[i]:
                            d[j]-=s
                            if not d[j]:return
                i=min((i for i,s in enumerate(d) if len(s)>1),key=lambda i:len(d[i]),default=None)
                if i is None:
                    if any(d[t]==d[j] for t in range(len(d)) for j in P[t]):return
                    answers.append([min(s) for s in d])
                    return
                if any(len(s)==1 and any(s&d[j] for j in P[t]) for t,s in enumerate(d)):continue
                if k==0:return
                changed=False
                for g in G:
                    for v in range(1,len(g)+1):
                        loc=[t for t in g if v in d[t]]
                        if not loc:return
                        if len(loc)==1 and len(d[loc[0]])>1:
                            d[loc[0]]={v}
                            changed=True
                        elif k>=2 and len(loc)>1:
                            for j in set.intersection(*(P[t] for t in loc)):
                                if v in d[j]:
                                    d[j].remove(v)
                                    changed=True
                    if k>=2:
                        for x,y in combinations(sorted(g),2):
                            if len(d[x])==2 and d[x]==d[y]:
                                for j in g-{x,y}:
                                    if d[j]&d[x]:
                                        d[j]-=d[x]
                                        changed=True
                if changed:continue
                if k<3:return
                for v in sorted(d[i]):
                    branches+=1
                    b=[s.copy() for s in d]
                    b[i]={v}
                    visit(b)
                    if len(answers)>=limit:return
                return
        visit([{v} if v else set(range(1,len(G[r[i]])+1)) for i,v in enumerate(a)])
        return answers,steps,branches
    return solve
def classify(s,a):
    for k in range(4):
        ans,t,b=s(a,k)
        if ans:return k,t,b
def identity(h,w,r,a):
    return hashlib.sha256(bytes([h,w]+r+a)).hexdigest()[:12]
def candidate(k,h,w,R,timeout):
    end=time.monotonic()+timeout
    I,E,N=geometry(h,w)
    free=set(I)
    r=[-1]*len(I)
    while free:
        g=set()
        front={min(sorted(free),key=lambda i:len(E[i]&free)+R.random())}
        for _ in range(R.choice([4,5,5,5])):
            if not front:break
            x=R.choice(sorted(front))
            free.remove(x)
            g.add(x)
            front=(front|E[x])&free
        for x in g:r[x]=min(g)
    ids=list(dict.fromkeys(r))
    r=[ids.index(x) for x in r]
    if not shape(groups(r),w):return
    s=solver(r,N,end)
    ans=s([0]*len(I),limit=1)[0]
    if not ans:return
    a=ans[0].copy()
    for i in R.sample(list(I),len(I)):
        a[i]=0
        if s(a)[0]!=ans or (k<3 and not s(a,k)[0]):a[i]=ans[0][i]
    level,t,b=classify(s,a)
    if level==k:
        return dict(id=identity(h,w,r,a),rows=h,cols=w,regions=r,givens=a,solution=ans[0],schemaVersion=1,generatorVersion='1',difficulty=levels[k],difficultyReason=reasons[k],steps=t,branches=b)
if __name__=='__main__':
    from validate import validate
    p=argparse.ArgumentParser()
    for name,val in [('count-per-level',50),('max-attempts',10000),('timeout-per-puzzle',10.),('seed',20261222),('output','public/puzzles')]:
        p.add_argument('--'+name,type=type(val),default=val)
    o=p.parse_args()
    path=Path(o.output)/'library.json'
    data=json.loads(path.read_text()) if path.exists() else dict(schemaVersion=1,libraryVersion='1',puzzles=[])
    L=data['puzzles']
    for k,l in enumerate(levels):
        R=random.Random(o.seed+k)
        n=sum(x['difficulty']==l for x in L)
        for j in range(o.max_attempts):
            if n>=o.count_per_level:break
            try:x=candidate(k,*dimensions(k)[n%3],R,o.timeout_per_puzzle)
            except SearchBudget:continue
            except TimeoutError:raise SystemExit('Tidsgrænsen blev overskredet')
            if x and all(y['id']!=x['id'] for y in L):
                L.append(x)
                n+=1
                print(l,n,j,flush=True)
        if n<o.count_per_level:raise SystemExit('For få opgaver')
    data['libraryVersion']=hashlib.sha256(json.dumps(L,sort_keys=True).encode()).hexdigest()[:12]
    validate(data,o.count_per_level)
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data))
    tmp.replace(path)
