import numpy as np
NB=None
def natbias():
    import re,json
    t=open('/home/claude/navegador-municipal/mapa/index.html').read()
    m=re.search(r'const NATBIAS=(\[\[.*?\]\]);',t); return np.array(json.loads(m.group(1)))
NB=natbias()
def load(n):
    z=np.load(f'c{n}.npz'); return z['A'],z['emit'],z['prov']
def order(kind,emit,prov,rng,sig=None,delta=None):
    n=len(emit)
    if kind=='R': return rng.permutation(n)
    s=sig if sig is not None else rng.uniform(0.1,0.5)
    k=np.log(emit+1)+s*rng.standard_normal(n)
    if kind=='I':
        d=delta if delta is not None else rng.uniform(0.6,1.4)
        k=k+d*((prov==32)+0.55*(prov==1))
    return np.argsort(k,kind='stable')
def curve(A,ordr,grid):
    """raw shares (pts) at given pct of colegios"""
    C=np.cumsum(A[ordr],0); n=len(A)
    idx=np.clip(np.round(np.asarray(grid)/100*n).astype(int)-1,0,n-1)
    S=C[idx]; return S/S.sum(1,keepdims=True)*100
def estimate(raw,pct):
    """the wall's current NATBIAS correction. raw: (...,4) pts [PRM,o1,o2,oth] with o1>o2 by count"""
    r=NB[np.clip(np.round(pct).astype(int)-1,0,99)]
    adj=np.zeros_like(raw); adj[...,0]=r[...,0]
    # largest non-PRM by count gets row1, second row2
    big=raw[...,1]>=raw[...,2]
    adj[...,1]=np.where(big,r[...,1],r[...,2]); adj[...,2]=np.where(big,r[...,2],r[...,1])
    s=np.maximum(0,raw-adj); return s/s.sum(-1,keepdims=True)*100
def order2(kind,emit,prov,rng,sig=None,dsd=None,ddn=None):
    """S: smallest first; I: smallest first but SD and DN delayed. Exterior at random positions."""
    n=len(emit)
    if kind=='R': return rng.permutation(n)
    s=sig if sig is not None else rng.uniform(0.1,0.5)
    k=np.log(emit+1)+s*rng.standard_normal(n)
    if kind=='I':
        k=k+(dsd if dsd is not None else rng.uniform(0.9,1.5))*(prov==32)+(ddn if ddn is not None else rng.uniform(0.4,0.9))*(prov==1)
    ext=prov>=61; dom=~ext
    k[ext]=rng.choice(k[dom],ext.sum())
    return np.argsort(k,kind='stable')
