# Ricuce i riquadri di permea.mjs e dice quali vie sono davvero irraggiungibili (in bici: corpo largo 58 cm, gradino massimo 35 cm) e dove sono strozzate.
# uso: $PY tools/permea.py [x0,z0,x1,z1]  → elenco, tools/out/shots/permea.png
import numpy as np, glob, re, json, gzip, sys
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
Q={tuple(map(int,re.findall(r'-?\d+',f.split('/')[-1])[:2])):f for f in glob.glob('tools/out/perm/*.bin')}; n=360
X0=min(x for x,_ in Q); Z0=min(z for _,z in Q); X1=max(x for x,_ in Q)+90; Z1=max(z for _,z in Q)+90
A=np.full((int(Z1-Z0)*4,int(X1-X0)*4),32767,np.int16)
for (x,z),f in Q.items(): A[(z-Z0)*4:(z-Z0)*4+n,(x-X0)*4:(x-X0)*4+n]=np.fromfile(f,np.int16).reshape(n,n)
H,W=A.shape; ok=A<32766; id=np.arange(H*W).reshape(H,W); e=[]
for a,b,i,j in((A[:,:-1],A[:,1:],id[:,:-1],id[:,1:]),(A[:-1],A[1:],id[:-1],id[1:])):
    m=(a<32766)&(b<32766)&(np.abs(a.astype(int)-b)<=35); e.append((i[m],j[m]))
I=np.concatenate([q[0] for q in e]); J=np.concatenate([q[1] for q in e]); _,L=connected_components(coo_matrix((np.ones(len(I),np.int8),(I,J)),(H*W,H*W)),False)
L=L.reshape(H,W); c=np.bincount(L[ok]); G=c.argmax(); print('celle libere',ok.sum(),'nella rete principale',c[G],f'{c[G]/ok.sum():.1%}')
d=json.loads(gzip.decompress(open('tools/out/vie.json.gz','rb').read())); out={}
for r in d:
    P=r['p']; q=[]
    for a,b in zip(P,P[1:]):
        l=np.hypot(b[0]-a[0],b[1]-a[1]); 
        for t in np.arange(0,l,.5): q.append((a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l))
    f=[]; s=[]
    for x,z in q:
        i=int(round((z-Z0)*4)); j=int(round((x-X0)*4))
        if not(8<=i<H-8 and 8<=j<W-8): continue
        w=slice(i-6,i+7),slice(j-6,j+7); g=ok[w]&(L[w]==G) # libero entro 1,5 m dall'asse
        if not g.any(): (f if (ok[w]).any() else s).append((round(x),round(z)))
    if f or s: out.setdefault((r['n'] or r['kind'],r['kind']),[]).append((len(f)/2,len(s)/2,sorted(set(f+s),key=(f+s).index)))
print('metri di via staccati dalla rete / murati'); R=sorted(((sum(x[0] for x in v),sum(x[1] for x in v),k,[p for x in v for p in (x[2][0],x[2][-1])]) for k,v in out.items()),key=lambda t:-(t[0]+t[1]))
for f,s,k,p in R[:70]: print(f'{f:6.1f} {s:6.1f} {k[0]} [{k[1]}]',' '.join(f'{a},{b}' for a,b in p[:8]))
from PIL import Image
im=np.zeros((H,W,3),np.uint8)+30; im[A==32766]=(170,50,40); im[ok]=(170,70,200); im[ok&(L==G)]=(80,150,90); Image.fromarray(im[::2,::2]).save('tools/out/shots/permea.png')
