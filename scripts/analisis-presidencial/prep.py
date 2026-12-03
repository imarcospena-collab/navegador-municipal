import pandas as pd, numpy as np
def load(n):
    d=pd.read_pickle(f'p{n}.pkl'); c=list(d.columns)
    if n=='24':
        P=c[c.index('PRM'):c.index('JS')+1]; E='EMITIDOS'; V='VALIDOS'
        fp=['FP','BIS','PDI','PQDC','PSC']; own=['PLD','PED','GENS','OD','PRD','PPT','F.AMPLIO','FNP']
        X=d[P].apply(pd.to_numeric,errors='coerce').fillna(0)
        prm=X[[p for p in P if p not in fp+own]].sum(1); o1=X[fp].sum(1); o2=X['PLD']
    else:
        P=c[c.index('PLD'):c.index('PP')+1]; E='emitidos'; V='validos'
        X=d[P].apply(pd.to_numeric,errors='coerce').fillna(0)
        prm=X[['PRM','DXC','F.AMPLIO','MODA','PAL','PCR','PDP','PP','UDC']].sum(1)
        o1=X[['PLD','APD','PHD','PPC','PRD','PRI','PRSD']].sum(1)
        o2=X[['FP','BIS','FNP','PQDC','PRSC','PUN']].sum(1)
    val=X.sum(1); oth=val-prm-o1-o2
    A=np.stack([prm,o1,o2,oth],1).astype(float)
    emit=pd.to_numeric(d[E],errors='coerce').fillna(0).values.astype(float)
    prov=d['cod_prov'].values.astype(int)
    np.savez(f'c{n}.npz',A=A,emit=emit,prov=prov)
    f=A.sum(0)/A.sum()*100
    print(n,len(A),'final',f.round(2),'ext share of valid',A[prov>=61].sum()/A.sum()*100, 'zero-emit',(emit==0).sum())
load('24');load('20')
