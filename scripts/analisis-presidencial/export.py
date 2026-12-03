import numpy as np, json
CAD=[5,8,11,15,19,24,29,35,41,48,55,62,70,78,86,93,100]
NCOL={'24':18495,'20':17274}
out={'cad':CAD,'ncol':NCOL,'sets':{}}
rng=np.random.default_rng(5)
for tag,k in [('P',600),('R',200)]:
    for n in ['24','20']:
        c=np.load(f'cum{tag}_{n}.npy'); sel=rng.choice(len(c),k,replace=False)
        out['sets'][f'{tag}{n}']=np.round(c[sel][:,np.array(CAD)-1]).astype(int).tolist()
json.dump(out,open('/home/claude/navegador-municipal/mapa/pruebas/repeticiones.json','w'),separators=(',',':'))
