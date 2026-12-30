"""Panda 2012-2016: dal solido unico (STL fornito dall'autore del gioco, 500.000 triangoli, senza materiali) alle parti. I vetri si riconoscono perché chiusi dalle fughe, il resto dalla posizione.
   uso: panda16_classi.py modello.stl uscita.npz"""
import numpy as np,sys
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from matplotlib.path import Path
f=open(sys.argv[1],'rb');f.seek(80);n=int.from_bytes(f.read(4),'little');a=np.frombuffer(f.read(),dtype=np.dtype([('n','<3f4'),('v','<9f4'),('a','<u2')]),count=n)
v=a['v'].reshape(-1,3).astype(float); u,i=np.unique(v.round(6),axis=0,return_inverse=True); F=i.reshape(-1,3); F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])][:,::-1]
P=np.c_[-u[:,0]*3.55,-(u[:,2]-.0009)*4.02,u[:,1]*3.48]  # misure vere: 3,65 x 1,64 x 1,55 m, davanti = -y
N=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); A=np.linalg.norm(N,axis=1)/2; N/=np.maximum(2*A,1e-12)[:,None]; C=P[F].mean(1)
E=np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1); T=np.tile(np.arange(len(F)),3); o=np.lexsort((E[:,1],E[:,0])); E=E[o];T=T[o]; k=(E[1:]==E[:-1]).all(1); a_,b_=T[:-1][k],T[1:][k]
def comp(q): return connected_components(coo_matrix((np.ones(q.sum()),(a_[q],b_[q])),shape=(len(F),)*2))[1]
pezzo=comp(np.ones(len(a_),bool)); liscio=comp((N[a_]*N[b_]).sum(1)>np.cos(np.radians(5))); s=np.bincount(liscio,A)
sys.path.insert(0,__file__.rsplit('/',1)[0]); from taglio import Rete,contorno
corpo=np.bincount(pezzo).argmax(); K=np.where(pezzo!=corpo,'ruota','vernice').astype(object); R=Rete(P,F,K); vetri=[]
for t in np.argsort(-s)[:60]:
    q=P[np.unique(F[liscio==t])]; lo,hi=q.min(0),q.max(0)
    if lo[2]>.90 and hi[2]<1.47 and hi[2]-lo[2]>.3 and s[t]>.2: vetri.append(q); print('vetro',s[t].round(2),lo.round(2),hi.round(2))
AV=lambda p:np.c_[p[:,0],p[:,2]]; FI=lambda p:np.c_[p[:,1],p[:,2]]; X=lambda p:np.c_[abs(p[:,0]),p[:,2]]; car=lambda c:np.ones(len(c),bool)
def ruote(c,n): return abs(c[:,0])<.61
buono=lambda f:(lambda c,n:f(c,n)&(R_ok(c)))
R_ok=lambda c:~((c[:,2]<.62)&(abs(c[:,0])>.60)&((np.hypot(c[:,1]+1.155,c[:,2]-.3)<.32)|(np.hypot(c[:,1]-1.185,c[:,2]-.3)<.32)))
for largo,k in((.020,'gomma'),(.004,'vetro')):
    for q in vetri:
        m=q.mean(0)
        if abs(m[0])>.4: R.poligono(FI,contorno(FI(q),largo*.7),lambda c,n,g=np.sign(m[0]):(c[:,0]*g>.55)&(n[:,0]*g>.25)&~((abs(c[:,0])>.765)),k)
        else: d=np.sign(m[1]); R.poligono(AV,contorno(AV(q),largo),lambda c,n,d=d:(c[:,1]*d>.15)&(c[:,2]>1.0)&(n[:,1]*d>(.36 if d<0 else .3)),k)
    R.poligono(FI,np.array([(1.172,1.118),(1.422,1.135),(1.405,1.338),(1.178,1.342)]) if k=='gomma' else [(1.185,1.130),(1.408,1.146),(1.393,1.326),(1.190,1.330)],lambda c,n:(abs(c[:,0])>.55)&(abs(n[:,0])>.3),k)
av=lambda c,n:(c[:,1]<-1.2)&(n[:,1]<.35)&R_ok(c); avp=lambda c,n:(c[:,1]<-1.55)&R_ok(c); di=lambda c,n:(c[:,1]>1.55)&R_ok(c)
R.poligono(X,[(.405,.785),(.402,.845),(.43,.88),(.48,.905),(.60,.915),(.70,.89),(.735,.82),(.73,.78),(.68,.747),(.52,.745),(.44,.758)],av,'faro')
R.poligono(X,[(.46,.608),(.68,.60),(.69,.648),(.47,.655)],av,'faro')
R.poligono(X,[(-.01,.335),(.30,.335),(.36,.37),(.393,.44),(.395,.62),(.375,.660),(-.01,.665)],avp,'nero')
R.poligono(X,[(.44,.415),(.66,.40),(.71,.44),(.715,.525),(.67,.553),(.45,.535)],av,'nero')
R.poligono(X,[(-.01,.765),(.39,.772),(.39,.815),(-.01,.823)],avp,'nero'); R.poligono(X,[(-.01,.470),(.262,.470),(.262,.580),(-.01,.580)],lambda c,n:avp(c,n)&(n[:,1]<-.5),'targa')
a=np.linspace(0,2*np.pi,25)[:-1]; R.poligono(AV,np.c_[np.cos(a)*.066,.783+np.sin(a)*.066],lambda c,n:c[:,1]<-1.6,'cromo')
R.poligono(X,[(.570,1.035),(.71,1.035),(.71,1.10),(.665,1.33),(.62,1.425),(.560,1.43)],lambda c,n:(c[:,1]>1.482)&(n[:,1]>-.2),'fanale')
R.poligono(X,[(-.01,.695),(.372,.695),(.378,.915),(-.01,.918)],di,'nero'); R.poligono(X,[(-.01,.712),(.262,.712),(.262,.824),(-.01,.824)],lambda c,n:di(c,n)&(n[:,1]>.4),'targa')
R.poligono(X,[(.56,.462),(.66,.465),(.675,.50),(.66,.535),(.56,.538)],di,'fanale'); R.poligono(FI,[(-2,-.1),(2,-.1),(2,.243),(-2,.243)],lambda c,n:abs(c[:,0])<.60,'nero')
c=R.P[R.F].mean(1); n=R.norm(); x,y,z=c.T; ax=abs(x); V=R.K!='ruota'; tondo=np.minimum(np.hypot(y+1.155,z-.3),np.hypot(y-1.185,z-.3)); R.K[V&(tondo<.36)&(ax<.75)&(abs(n[:,0])<.95)&(z<.70)]='nero'; R.K[V&(tondo<.33)&(z<.7)]='nero'
R.K[V&(ax>.77)&(z>.93)&(z<1.15)&(n[:,1]>.75)]='cromo'; R.K[V&(z>1.555)]='nero'
# barre sul tetto, tergicristalli e antenna stanno in rilievo sulla superficie liscia
q=np.unique(liscio[(C[:,2]>1.522)&(abs(C[:,0])>.50)&(abs(C[:,0])<.60)]); alb=cKDTree(C[np.isin(liscio,q)&(abs(C[:,0])>.50)&(C[:,2]>1.42)]); d,_=alb.query(c,distance_upper_bound=.01); R.K[V&(d<.008)]='nero'
sp=V&(R.K!='vetro')&(R.K!='gomma')&(z>1.035)&(((y<-.78)&(y>-1.2)&(ax<.66))|((y>1.66)&(z>1.09)&(z<1.18)&(ax<.47))); R.K[sp]='nero'
for g in vetri: # quel che sporge davanti ai cristalli è il tergicristallo
    m=g.mean(0)
    if abs(m[0])<.4: w=np.linalg.lstsq(np.c_[g[:,0]**2,g[:,2],g[:,2]**2,np.ones(len(g))],g[:,1],rcond=None)[0]; f=np.c_[x**2,z,z**2,np.ones(len(z))]@w; R.K[np.isin(R.K,['vetro','gomma'])&(np.sign(y)==np.sign(m[1]))&(ax<.62)&((y-f)*np.sign(m[1])>.012)&(z<1.2)&(z>1.03)]='nero'
R.K[(z>1.62)]='via'; print({k:int((R.K==k).sum()) for k in np.unique(R.K)}); R.salva(sys.argv[2])
