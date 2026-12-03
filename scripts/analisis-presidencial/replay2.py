import numpy as np, sim
G=np.arange(1,101)
REAL={'24':(38.03,np.array([1.80,-1.94,0.25])),'20':(23.6,np.array([54.07-52.51,36.02-37.46,8.80-8.90]))}
def run(n,thetas,rng,kind='I'):
    A,e,p=sim.load(n); N=len(thetas); out=np.empty((N,100,4)); F=A.sum(0)/A.sum()*100
    idx=np.clip(np.round(G/100*len(A)).astype(int)-1,0,len(A)-1); pc=REAL[n][0]; kb=int(round(pc/100*len(A)))-1
    dev=np.empty((N,3))
    for r,(s,a,b) in enumerate(thetas):
        o=sim.order2('R',e,p,rng) if kind=='R' else sim.order2('I',e,p,rng,s,a,b)
        C=np.cumsum(A[o],0); out[r]=C[idx]; d=C[kb]/C[kb].sum()*100-F; dev[r]=d[:3]
    return out,dev
if __name__=='__main__':
    rng=np.random.default_rng(7); N=3000
    TH=np.stack([rng.uniform(0.05,0.6,N),rng.uniform(0,2.0,N),rng.uniform(0,1.3,N)],1)
    acc={}
    for n in ['24','20']:
        c,dev=run(n,TH,rng); np.save(f'cumM_{n}.npy',c)
        d=np.sqrt(((dev-REAL[n][1])**2).sum(1)); tol=np.percentile(d,10)
        acc[n]=TH[d<=tol]; print(n,'tol',round(tol,2),'accepted',len(acc[n]),'theta mean',acc[n].mean(0).round(2),'sd',acc[n].std(0).round(2))
    THa=np.concatenate([acc['24'],acc['20']]); np.save('theta_acc.npy',THa)
    # plausible replays: each accepted theta x 5 noise draws, on both years
    THp=np.repeat(THa,5,0)
    for n in ['24','20']:
        c,dev=run(n,THp,rng); np.save(f'cumP_{n}.npy',c)
        pc,rv=REAL[n]; print(n,'plausible set at bulletin: median dev',np.median(dev,0).round(2),'p5',np.percentile(dev,5,0).round(2),'p95',np.percentile(dev,95,0).round(2),'real',rv)
        # which year's thetas
        for src,TT in [('24',acc['24']),('20',acc['20'])]:
            m=np.repeat(np.isin(np.arange(len(THa)),np.arange(len(acc['24'])) if src=='24' else np.arange(len(acc['24']),len(THa))),5)
            print('   thetas from 20'+src,'median dev',np.median(dev[m],0).round(2))
        cr,_=run(n,np.zeros((1000,3)),rng,'R'); np.save(f'cumR_{n}.npy',cr)
