import numpy as np, sim
G=np.arange(1,101).astype(float)
CAD=np.array([5,8,11,15,19,24,29,35,41,48,55,62,70,78,86,93])
def H(p):
    p=np.asarray(p,float)
    return np.where(p<5,np.nan,np.where(p<10,3,np.where(p<30,2.5,np.where(p<70,2,np.where(p<90,1.5,np.where(p<95,1,0.5))))))
def Tmat(F,kind,target):
    """F final shares (pts) [PRM,o1,o2,oth]. returns 4x4 matrix applied to counts (row vector @ T)"""
    T=np.eye(4)
    if kind=='margin':  # PRM-o1 = target, move PRM->o1
        g=(target+F[1]+F[0])/(2*F[0])
    else:               # PRM share = target, move PRM->o1
        g=target/F[0]
    T[0,0]=g; T[0,1]=1-g; return T
def scen(n,kind,target,tag='P'):
    c=np.load(f'cum{tag}_{n}.npy'); raw0=c[:,-1]; F=raw0.sum(0)/raw0.sum()*100
    c=c@Tmat(F,kind,target); raw=c/c.sum(-1,keepdims=True)*100
    est=sim.estimate(raw,np.broadcast_to(G,raw.shape[:2])); return raw,est,raw[:,-1]
