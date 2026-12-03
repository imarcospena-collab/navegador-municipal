import numpy as np, sim
G=np.arange(1,101).astype(float)
def rawF(n,tag='P'):
    c=np.load(f'cum{tag}_{n}.npy'); raw=c/c.sum(-1,keepdims=True)*100; return raw,raw[:,-1]
def est_with(raw,tab):
    adj=np.zeros_like(raw); adj[...,:3]=tab[None,:,:3]
    s=np.maximum(0,raw-adj); return s/s.sum(-1,keepdims=True)*100
cur=sim.NB.copy()
tabs={}
for n in ['24','20']:
    raw,F=rawF(n); tabs[n]=np.concatenate([(raw-F[:,None]).mean(0)[:,:3],np.zeros((100,1))],1)
tabs['pool']=(tabs['24']+tabs['20'])/2
P=[5,10,20,30,40,60,80]
for test in ['24','20']:
    raw,F=rawF(test)
    for name,t in [('actual',cur),('cal 2024',tabs['24']),('cal 2020',tabs['20']),('pool',tabs['pool'])]:
        e=np.abs(est_with(raw,t)-F[:,None])[...,:3]; q=np.percentile(e,95,axis=0).max(1); m=e.mean(0).max(1)
        print(f'test 20{test} tabla {name:9s} p95',' '.join(f'{p}:{q[p-1]:.2f}' for p in P),'| media',' '.join(f'{m[p-1]:.2f}' for p in P))
np.save('tab_pool.npy',tabs['pool'])
