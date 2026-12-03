import numpy as np, sim, json
from rules import H
G=np.arange(1,101)
def ratios(n,thetas,rng,kind):
    A,e,p=sim.load(n); v=A.sum(1); idx=np.clip(np.round(G/100*len(A)).astype(int)-1,0,len(A)-1); out=np.empty((len(thetas),100)); cum=np.empty((len(thetas),100,4))
    for r,(s,a,b) in enumerate(thetas):
        o=sim.order2('R',e,p,rng) if kind=='R' else sim.order2('I',e,p,rng,s,a,b)
        cv=np.cumsum(v[o])[idx]; out[r]=(cv/(idx+1))/236.0; cum[r]=np.cumsum(A[o],0)[idx]
    return out,cum
rng=np.random.default_rng(21)
THp=np.repeat(np.load('theta_acc.npy'),5,0)
NM=2000; THm=np.stack([rng.uniform(0.05,0.6,NM),rng.uniform(0,2.0,NM),rng.uniform(0,1.3,NM)],1)
D={}
for n in ['24','20']:
    for tag,TH,kind in [('P',THp,'I'),('M',THm,'I'),('R',np.zeros((1000,3)),'R')]:
        D[(n,tag)]=ratios(n,TH,rng,kind)
Pr=np.concatenate([D[(n,'P')][0] for n in ['24','20']])
lo=np.percentile(Pr,0.5,0)*0.85; hi=np.percentile(Pr,99.5,0)*1.15
np.save('band.npy',np.stack([lo,hi]))
grid=[5,10,15,20,25,30,40,50,60,70,80,90]
print('band',' '.join(f'{p}:[{lo[p-1]:.2f},{hi[p-1]:.2f}]' for p in grid))
CAD=np.array([5,8,11,15,19,24,29,35,41,48,55,62,70,78,86,93])
for tag in ['P','M','R']:
    fl=[];fp=[]
    for n in ['24','20']:
        r=D[(n,tag)][0][:,CAD-1]; f=(r<lo[CAD-1])|(r>hi[CAD-1]); fl.append(f.any(1)); fp.append(np.where(f.any(1),CAD[np.argmax(f,1)],np.nan))
    fl=np.concatenate(fl); fp=np.concatenate(fp)
    print(tag,f'noches con deriva {fl.mean()*100:.1f}%  primer aviso mediana {np.nanmedian(fp) if fl.any() else "-"}%')
# coverage with drift mode
for tag in ['P','M','R']:
    covN=[];covD=[];tot=[]
    for n in ['24','20']:
        r,c=D[(n,tag)]; raw=c/c.sum(-1,keepdims=True)*100; F=raw[:,-1]
        est=sim.estimate(raw,np.broadcast_to(G.astype(float),raw.shape[:2]))
        h=H(G)[None,:,None]; flag=np.maximum.accumulate((r<lo)|(r>hi),axis=1)  # sticky once flagged
        flag[:, :4]=False
        corr=np.abs(raw-est)
        center=np.where(flag[...,None],raw,est); hh=np.where(flag[...,None],h+corr,h)
        ok=(np.abs(center-F[:,None])<=hh)[...,:3]
        tot.append(ok)
    ok=np.concatenate(tot); cov=ok.mean(0).min(1)
    print(tag,'cobertura con control de deriva (min cand):',' '.join(f'{p}:{cov[p-1]*100:.0f}' for p in grid))
