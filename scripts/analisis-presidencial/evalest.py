import numpy as np, sim
G=np.arange(1,101)
def NAT_H(p): return np.where(p<10,3,np.where(p<30,2.5,np.where(p<70,2,np.where(p<90,1.5,1))))
def cur_h(p):
    r=sim.NB[np.clip(np.round(p).astype(int)-1,0,99)]
    return np.maximum(NAT_H(p),np.round(2*r[...,3]*100*2)/2)
def load(n,fam,T=None):
    c=np.load(f'cum_{n}_{fam}.npy')
    if T is not None: c=c@T
    raw=c/c.sum(-1,keepdims=True)*100; F=raw[:,-1]
    est=sim.estimate(raw,G[None,:].astype(float)+0*raw[...,0])
    return raw,est,F
if __name__=='__main__':
    P=[3,5,10,15,20,30,40,50,60,70,80,90]
    for n in ['24','20']:
        for fam in ['S','I','M','R']:
            raw,est,F=load(n,fam); err=np.abs(est-F[:,None,:])[...,:3]; rerr=np.abs(raw-F[:,None,:])[...,:3]
            h=cur_h(G.astype(float))
            cov=(err<=h[None,:,None]).mean(0)  # (100,3)
            print(f'20{n} {fam}: p95 |err| max cand by pct:',' '.join(f'{p}:{np.percentile(err[:,p-1],95,axis=0).max():.2f}' for p in P))
            print(f'           raw count p95:',' '.join(f'{p}:{np.percentile(rerr[:,p-1],95,axis=0).max():.2f}' for p in P))
            print(f'           coverage cur h (min cand):',' '.join(f'{p}:{cov[p-1].min()*100:.0f}' for p in P))
    print('cur h',' '.join(f'{p}:{cur_h(np.array(float(p)))}' for p in P))
