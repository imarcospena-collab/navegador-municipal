import numpy as np
from rules import *
TS=[46,47,48,49,49.5,50.5,51,52,53,54,56]
def seq(E0,h,pmin,bin_,bout,consec):
    N,K=E0.shape; L=np.zeros((N,K),int); cur=np.zeros(N,int); pend=np.zeros(N,int); cnt=np.zeros(N,int)
    for j in range(K):
        lo=E0[:,j]-h[j]; hi=E0[:,j]+h[j]; ok=CAD[j]>=pmin
        want=np.where(ok&(lo>50+bin_),1,np.where(ok&(hi<50-bin_),-1,0))
        # exit only if range comes back past 50-bout
        keep1=(cur==1)&(lo>50-bout); keep2=(cur==-1)&(hi<50+bout)
        cand=np.where(keep1,1,np.where(keep2,-1,want))
        cnt=np.where(cand==pend,cnt+1,1); pend=cand
        change=(cand!=cur)&((cnt>=consec)|(cand==0))
        cur=np.where(change,cand,cur); L[:,j]=cur
    return L
for pmin,bin_,bout,consec in [(5,0.5,-0.5,1),(5,0.5,0,1),(5,0.5,0.5,1),(10,0.5,0.5,1),(10,0.5,0.5,2),(15,0.5,0.5,1),(10,1,0.5,2),(15,0.5,1,1),(20,0.5,0.5,1)]:
  for tag in ['P','M','R']:
    worst=0;rv=[];first=[]
    for n in ['24','20']:
      for T in TS:
        raw,est,F=scen(n,'share',T,tag); L=seq(est[:,CAD-1,0],H(CAD),pmin,bin_,bout,consec); fin=F[:,0]>50
        bad=np.where(fin[:,None],L==-1,L==1).any(1).mean()*100; worst=max(worst,bad)
        rev=np.zeros(len(L),bool)
        for j in range(1,L.shape[1]): rev|=(L[:,j-1]!=0)&(L[:,j]!=L[:,j-1])
        rv.append(rev.mean()*100)
        if T in (53,47): f=np.where((L!=0).any(1),CAD[np.argmax(L!=0,1)],np.nan); first.append(np.nanmedian(f))
    print(f'pmin={pmin} entra±{bin_} sale si cruza {50-bout if bout else 50} consec={consec} {tag}: fallo {worst:.2f}% · vuelve atrás media {np.mean(rv):.1f}% peor {max(rv):.1f}% · 1er cambio (53/47) {first}')
