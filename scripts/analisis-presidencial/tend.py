import numpy as np
from rules import *
res={}
for k in [1.0,1.5,2.0]:
  for pmin in [5,10]:
    worst=0;rows=[]
    for n in ['24','20']:
      for M in [-6,-4,-3,-2,-1,-0.5,0.5,1,2,3,4,6]:
        raw,est,F=scen(n,'margin',M); E=est[:,CAD-1]; h=H(CAD)
        top=np.argmax(E,-1); srt=np.sort(E,-1); lead=srt[...,-1]-srt[...,-2]
        show=(lead>=k*h)&(CAD>=pmin)
        win=np.argmax(F,-1)
        fail=(show&(top!=win[:,None])).any(1).mean()*100
        first=np.where(show.any(1),CAD[np.argmax(show,1)],np.nan)
        rows.append((n,M,fail,np.nanmedian(first) if show.any() else None,show.any(1).mean()*100)); worst=max(worst,fail)
    print(f'k={k} pmin={pmin}: peor fallo {worst:.2f}%')
    if k==2.0 and pmin==5:
        for r in rows: print('   ',r)
