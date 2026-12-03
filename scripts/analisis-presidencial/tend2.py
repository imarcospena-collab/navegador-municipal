import numpy as np
from rules import *
for tag in ['M','R']:
  for k in [1.5,2.0]:
    worst=0;wm=None
    for n in ['24','20']:
      for M in [-6,-4,-3,-2,-1,-0.5,0.5,1,2,3,4,6]:
        raw,est,F=scen(n,'margin',M,tag); E=est[:,CAD-1]; h=H(CAD)
        top=np.argmax(E,-1); srt=np.sort(E,-1); lead=srt[...,-1]-srt[...,-2]
        show=(lead>=k*h); win=np.argmax(F,-1)
        fail=(show&(top!=win[:,None])).any(1).mean()*100
        if fail>worst: worst,wm=fail,(n,M)
    print(tag,k,f'peor {worst:.2f}%',wm)
