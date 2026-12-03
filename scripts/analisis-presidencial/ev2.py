import numpy as np, sim
from evalest import cur_h
G=np.arange(1,101).astype(float)
def get(n,tag,T=None):
    c=np.load(f'cum{tag}_{n}.npy')
    if T is not None: c=c@T
    raw=c/c.sum(-1,keepdims=True)*100; F=raw[:,-1]; est=sim.estimate(raw,np.broadcast_to(G,raw.shape[:2]))
    return raw,est,F
P=[3,5,7,10,15,20,25,30,40,50,60,70,80,90,95]
if __name__=='__main__':
    for tag in ['P','M','R']:
        E=[];Rr=[]
        for n in ['24','20']:
            raw,est,F=get(n,tag); e=np.abs(est-F[:,None])[...,:3]; E.append(e); Rr.append(np.abs(raw-F[:,None])[...,:3])
            q=np.percentile(e,95,axis=0).max(1); cov=(e<=cur_h(G)[None,:,None]).mean(0).min(1)
            print(f'{tag} 20{n} p95err',' '.join(f'{p}:{q[p-1]:.2f}' for p in P))
            print(f'{tag} 20{n} cov cur ',' '.join(f'{p}:{cov[p-1]*100:.0f}' for p in P))
        E=np.concatenate(E); q=np.percentile(E,95,axis=0).max(1); np.save(f'q95_{tag}.npy',q)
        print(f'{tag} pooled p95err',' '.join(f'{p}:{q[p-1]:.2f}' for p in P))
