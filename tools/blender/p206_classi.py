"""206 a tre porte (modello di bastien, CC BY) dal file raddrizzato alle parti del parco. Paraurti e fasce laterali in tinta e griglia bassa nera, come nelle ultime serie. uso: p206_classi.py dritta.npz uscita.npz"""
import sys,numpy as np; sys.path.insert(0,__file__.rsplit('/',1)[0]); from taglio import Rete
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
z=np.load(sys.argv[1]); P,F,K0=z['P'],z['F'],z['K']; P=P*[.930,1,.972]
M={'206_body_M':'vernice','206_blackpoints_M':'nero','206_backlight_M':'fanale','206_tire_side_M':'ruota','206_tire_bottom_M':'ruota','206_ring_M':'ruota','BlackPoint':'ruota','206_FrontLight_M':'faro','206_glass_M':'vetro','206_Plate_M':'targa','206_Leather_M':'via','206_logo_M':'via','206_frontlight_bottom_M':'nero'}
K=np.array([M[k] for k in K0],object); C=P[F].mean(1); K[(K0=='206_FrontLight_M')&(C[:,1]>0)]='nero'
_,i=np.unique(P.round(4),axis=0,return_inverse=True); f=i.ravel()[F]; n=f.max()+1; l=connected_components(coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(n,n)))[1][f[:,0]]
for t in np.unique(l[K0=='206_blackpoints_M']):
    g=l==t; q=P[np.unique(F[g])]; lo,hi=q.min(0),q.max(0); d=hi-lo; c=(lo+hi)/2; k='nero'
    if abs(c[0])<.1 and d.max()<.2: k='via'                                     # niente marchi
    elif .33<c[2]<.75 and d.max()>.45: k='vernice'                              # paracolpi e fasce in tinta
    K[g&(K0=='206_blackpoints_M')]=k; print(k,g.sum(),lo.round(2),hi.round(2)) if g.sum()>12 else 0
x,y,h=P[F].mean(1).T; bp=K0=='206_blackpoints_M'
K[bp&(h>.36)&(h<.70)&((abs(y)>1.40)|(abs(x)>.735))&(abs(x)<.93)]='vernice'; K[bp&(abs(x)<.075)&(((y>1.6)&(h>.86)&(h<1))|((y<-1.7)&(h>.58)&(h<.72)))]='via'
R=Rete(P,F,K); X=lambda p:np.c_[abs(p[:,0]),p[:,2]]; av=lambda c,n:(c[:,1]<-1.5)&(n[:,1]<-.35)&(R.K=='vernice')
R.poligono(X,[(-.01,.225),(.40,.225),(.445,.27),(.45,.405),(-.01,.41)],av,'nero')
R.poligono(lambda p:np.c_[p[:,1],p[:,2]],[(-2,-.1),(2,-.1),(2,.19),(-2,.19)],lambda c,n:(abs(c[:,0])<.7)&(R.K=='vernice'),'nero')
print({k:int((R.K==k).sum()) for k in np.unique(R.K)}); R.salva(sys.argv[2])
