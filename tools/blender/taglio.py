"""Taglio di precisione: divide i triangoli lungo il contorno di un poligono proiettato e dà una classe a quel che sta dentro."""
import numpy as np
from matplotlib.path import Path
from scipy.spatial import ConvexHull
class Rete:
    def __init__(s,P,F,K): s.P=np.asarray(P,float); s.F=np.asarray(F); s.K=np.asarray(K).astype(object)
    def norm(s): n=np.cross(s.P[s.F[:,1]]-s.P[s.F[:,0]],s.P[s.F[:,2]]-s.P[s.F[:,0]]); return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    def linea(s,H,a,b,sel):
        """divide lungo la retta a-b i triangoli scelti che la attraversano vicino al tratto"""
        a,b=np.array(a,float),np.array(b,float); u=b-a; L=np.linalg.norm(u)
        if L<1e-6: return sel
        u/=L; h=H(s.P); d=(h-a)@[-u[1],u[0]]; t=(h-a)@u; D=d[s.F]; D[abs(D)<2e-5]=0; T=t[s.F]; q=sel&(D.min(1)<0)&(D.max(1)>0)&(T.max(1)>-.004)&(T.min(1)<L+.004); i=np.where(q)[0]
        if not len(i): return sel
        D=D[i]; F=s.F[i]; g=np.sign(D); solo=np.where((g>0).sum(1)==1,(g>0).argmax(1),np.where((g<0).sum(1)==1,(g<0).argmax(1),0)); r=np.arange(len(i)); o=[F[r,(solo+k)%3] for k in range(3)]; e=[D[r,(solo+k)%3] for k in range(3)]
        w1=(e[0]/(e[0]-e[1]))[:,None]; w2=(e[0]/(e[0]-e[2]))[:,None]; n=len(s.P); p=s.P[o[0]]*(1-w1)+s.P[o[1]]*w1; q2=s.P[o[0]]*(1-w2)+s.P[o[2]]*w2; ip=n+r; iq=n+len(i)+r; s.P=np.r_[s.P,p,q2]
        N=np.r_[np.c_[o[0],ip,iq],np.c_[ip,o[1],o[2]],np.c_[ip,o[2],iq]]; k=np.ones(len(s.F),bool); k[i]=False; s.F=np.r_[s.F[k],N]; s.K=np.r_[s.K[k],np.tile(s.K[i],3)]; return np.r_[sel[k],np.ones(len(N),bool)]
    def poligono(s,H,Q,cond,k):
        """H: proiezione; cond(C,N): quali facce; k: classe (o funzione sulle classi)"""
        Q=np.array(Q,float); lo,hi=Q.min(0)-.05,Q.max(0)+.05; c=s.P[s.F].mean(1); hc=H(c); sel=cond(c,s.norm())&(hc>lo-.1).all(1)&(hc<hi+.1).all(1)
        for a,b in zip(Q,np.roll(Q,-1,0)): sel=s.linea(H,a,b,sel)
        c=s.P[s.F].mean(1); ok=sel&Path(Q).contains_points(H(c)); s.K[ok]=[k(x) for x in s.K[ok]] if callable(k) else k; return ok
    def striscia(s,H,L,cond,k,w=.004):
        for a,b in zip(L[:-1],L[1:]): a,b=np.array(a,float),np.array(b,float); u=(b-a)/np.linalg.norm(b-a); n=np.array([-u[1],u[0]])*w; s.poligono(H,[a-u*w*.6+n,b+u*w*.6+n,b+u*w*.6-n,a-u*w*.6-n],cond,k)
    def salva(s,f): _,i,v=np.unique((s.P/2e-5).round().astype(np.int64),axis=0,return_index=True,return_inverse=True); F=v.ravel()[s.F]; g=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])&(s.K!='via'); np.savez(f,P=s.P[i],F=F[g],K=s.K[g].astype('U8'))
def contorno(h,allarga,n=28):
    """inviluppo convesso di punti, reso regolare e allargato"""
    c=ConvexHull(h); q=h[c.vertices]; p=np.r_[q,q[:1]]; l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    while len(q)>n: a,b,e=np.roll(q,1,0),q,np.roll(q,-1,0); ar=abs((b-a)[:,0]*(e-a)[:,1]-(b-a)[:,1]*(e-a)[:,0]); q=np.delete(q,ar.argmin(),0)
    a,e=np.roll(q,1,0),np.roll(q,-1,0); t1=q-a; t2=e-q; n1=np.c_[t1[:,1],-t1[:,0]]/np.linalg.norm(t1,axis=1)[:,None]; n2=np.c_[t2[:,1],-t2[:,0]]/np.linalg.norm(t2,axis=1)[:,None]; m=n1+n2; return q+m*(allarga/np.maximum(.5,(1+(n1*n2).sum(1))))[:,None]
