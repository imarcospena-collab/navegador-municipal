import numpy as np, sim
real={'24':(38.03,[1.80,-1.94,0.25]),'20':(23.6,[54.07-52.51,36.02-37.46,8.80-8.90])}
print('| Año | Orden | PRM (sim. p5–p95) | Oposición 1 | Oposición 2 |')
for n in ['24','20']:
    A,_,_=sim.load(n);F=A.sum(0)/A.sum()*100; pc,rv=real[n]
    for fam in ['S','I','M','R']:
        c=np.load(f'cum_{n}_{fam}.npy'); k=int(round(pc))-1
        # interpolate between grid points
        lo,hi=int(np.floor(pc))-1,int(np.ceil(pc))-1; w=pc-np.floor(pc)
        cc=c[:,lo]*(1-w)+c[:,hi]*w; raw=cc/cc.sum(1,keepdims=True)*100-F
        cells=[]
        for j in range(3):
            q=np.percentile(raw[:,j],[5,50,95]); pr=(raw[:,j]<rv[j]).mean()*100
            cells.append(f'{q[1]:+.2f} ({q[0]:+.2f}…{q[2]:+.2f}) real {rv[j]:+.2f} [pct {pr:.0f}]')
        print(f'| 20{n} {pc}% | {fam} | '+' | '.join(cells)+' |')
    # wall estimate at real bulletin
