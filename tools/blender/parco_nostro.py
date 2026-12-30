# Parco circolante di forme nostre: le categorie che si vedono in una città italiana di provincia, senza marchi e senza copiare un modello preciso (misure tipiche di categoria, STIMATE).
# uso: bl.sh -P parco_nostro.py -- <uscita> [nome…] [--foto]   → parco_nostro.glb: nome_a, nome_b, nome_c e l'oggetto 'stili' con le misure
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from kit import S_
import copy
AV=[(0,4)]; DI=[(-4,0)]
def vettura(L,W,H,wf,wr,R,cint,zP,yP,zT,zL,zC,yL,muso,terra=.18,baule=None,p=(4.6,9),e=5,naso=.55,rientro=.04,fianco=.012,wb=None,wt=None,cP=.15,cL=.11,eV=5,mont=(-.20,),sfin=(),zF=None,zR=None,dv=.075,incl=.12,
            faro=None,occhi=(),drl=(),bocca=(),fanale=None,fasi=(),fascia=0,arco=0,rail=0,tettoN=0,ala=0,mini=0,filo=None,scarico=0,giu=0,porte=2,ganasce=0,targa=(.40,.62),specchi=(.62,'vernice'),maniglie=.10,paraurti=None,luY=None,extra=None,track=None,spazio=0,coda_nera=0):
    """zP,yP base del parabrezza; zT,zL inizio e fine del tetto; zC estremo posteriore dell'abitacolo; yL quota bassa del lunotto; muso quota alta del frontale; baule: quota del terzo volume"""
    A=Auto(); wb=wb or W*.472; wt=wt or W*.36; S=dict(L=L,W=W,H=round(H-giu,3),R=R,wf=wf,wr=wr,track=round(track or W/2-.115+spazio,3)); h=L/2
    ret=baule or cint; alto=curva([(-h,ret-.05),(-h+.30,ret)]+([(zC-.05,ret+.012),(zC+.35,cint)] if baule else [])+[(0,cint),(zP-.25,(cint+yP)/2),(zP+.12,yP-.012),(h-.32,muso+.045),(h-.10,muso-.02),(h,muso-.10)]); basso=curva([(-h,terra+.07),(-h+.35,terra),(h-.45,terra),(h,terra+.03)])
    B=A.solido(scocca(L,W*.985,alto,basso,p=p,e=e,naso=naso,rientro=rientro,nz=84,nj=72,fianco=fianco))
    yb=cint-.12; pr=[(zC-.012,yb),(zC,yL-.01)]+([(zC+(zL-zC)*.55,yL+(H-.09-yL)*.62)] if zL-zC>.25 else [])+[(zL-.02,H-.085),(zL+.18,H-.030),((zL*.45+zT*.55),H),(zT,H-.035),(zT+(zP-zT)*.42,H-.035-(H-.035-yP)*.36),(zP,yP),(zP+.13,yP-.10)]; f=curva(pr)
    V=A.solido(abitacolo(pr,yb,wb,wt,cP,cL,e=eV,nz=72,nj=52))
    # vetri laterali: contorno che segue il tetto, montanti lasciati fra un vetro e l'altro
    zF=zF if zF is not None else zP-.13; zR=zR if zR is not None else zC+.42; y0=cint+.022
    def finestra(z1,z0,m,mat,off,d1=0,d0=0):   # da z1 (avanti) a z0 (dietro), rientrata di m
        z1-=m; z0+=m; g=lambda z:min(f(z)-dv-m*.7,H-.115-m*.7); n=12; ze=z0+d0; hz=[z1-(z1-ze)*i/n for i in range(n+1)]; top=[(z,max(g(z),y0+m+.004)) for z in hz]; k=[(z,y) for z,y in top if y>y0+m+.012] or top; P=[(z1,y0+m)]+k+[(z0,y0+m)]; A.pannello(V,P,'x',mat,off,r=[.02]+[.05]+[.0]*(len(k)-2)+[.07]+[.035])
    finestra(zF,zR,0,'lucido',.0026,d0=incl); lim=[zF]+list(mont)+[zR]
    for i in range(len(lim)-1): finestra(lim[i],lim[i+1],.034,'vetro',.0045,d0=incl if i==len(lim)-2 else 0)
    for a,b,ic in sfin: finestra(a,b,0,'lucido',.0026,d0=ic); finestra(a,b,.03,'vetro',.0045,d0=ic)
    # parabrezza e lunotto
    b1=wb-.10; t1=wt-.075; A.pannello(V,[(-b1,yP-.02),(b1,yP-.02),((b1+t1)/2+.02,(yP+H)/2),(t1,H-.065),(-t1,H-.065),(-(b1+t1)/2-.02,(yP+H)/2)],'z','vetro',.0045,[((zP+zT)/2-.55,4)],[.07,.07,.12,.09,.09,.12])
    A.pannello(V,[(-b1,yP-.022),(b1,yP-.022),(b1-.01,yP+.016),(-b1+.01,yP+.016)],'z','nero',.006,[(zT,4)],.01)
    for q in (-1,1): A.scatola((q*W*.16-.05,yP+.020,zP-.01),(W*.115,.005,.008),'nero',.003)
    if luY: A.pannello(V,[(-wb+.17,luY[0]),(wb-.17,luY[0]),(wt-.06,luY[1]),(-wt+.06,luY[1])],'z','vetro',.0045,DI,[.05,.05,.08,.08])
    # frontale
    F=[(h-.62,4)]; lato=lambda q,l:[(q*x,y) for x,y in l]
    for P,mat,off,r in bocca: A.pannello(B,P if any(x<0 for x,y in P) else [(-x,y) for x,y in P[::-1]]+list(P),'z',mat,off,AV,r)
    for q in (-1,1):
        if faro: A.pannello(B,lato(q,faro[0]),'z',faro[1] if len(faro)>1 else 'lucido',.005,F,faro[2] if len(faro)>2 else .035)
        for x,y,rx,ry,ex,m in occhi: A.pannello(B,quadro(x,y,rx,ry,ex,22,q),'z',m,.010,F,0)
        for P,m in drl: A.pannello(B,lato(q,P),'z',m,.0085,F,.008)
        if fanale:
            su,P,m=fanale[:3]; A.pannello(V if su=='V' else B,lato(q,P),'z',m,.006,[(-4,-h+.40)],.03)
            if su=='VB': A.pannello(V,lato(q,P),'z',m,.006,[(-4,-h+.40)],.03)
        for su,P,m in fasi: A.pannello(V if su=='V' else B,lato(q,P),'z',m,.0095,[(-4,-h+.40)],.012)
    # sotto: plastiche nere, passaruota in plastica, minigonne
    if fascia: A.pannello(B,[(wf-R-.13,fascia-.045),(wf-R-.13,fascia+.045),(wr+R+.13,fascia+.045),(wr+R+.13,fascia-.045)],'x','nero',.009,r=.012)
    if arco:
        A.pannello(B,[(h+.1,.05),(h+.1,terra+arco),(-h-.1,terra+arco),(-h-.1,.05)],'x','nero',.004,[(-2,2)],0)
        for z in (wf,wr): t=np.linspace(-.25,math.pi+.25,34); A.pannello(B,[(z+(R+.125)*math.cos(k),R+(R+.125)*math.sin(k)) for k in t]+[(z+(R+.03)*math.cos(k),R+(R+.03)*math.sin(k)) for k in t[::-1]],'x','nero',.010,r=0)
    if paraurti:
        for y1,y2,m,d in paraurti: A.pannello(B,[(-W,y1),(W,y1),(W,y2),(-W,y2)],'z',m,.007,[(h-.42,4)] if d>0 else [(-4,-h+.42)],0)
    # giunti: porte, cofano, portellone
    zA=zF-.03; bp=mont[0] if mont else zR; yg=terra+.115
    if ganasce: ganasce(A,B,V)
    else:
        A.linea(B,[(zA,cint),(zA-.03,.72),(min(zA-.06,wf-R-.16),yg),(bp,yg),(bp,cint)],'x')
        if porte>1: z2=max(zR-.02,wr+.05); A.linea(B,[(bp,yg),(wr+R+.19,yg),(wr+R+.10,.55),(z2+.05,.74),(z2,cint)],'x')
        for i,z in enumerate((bp,zR)[:porte]): A.pannello(B,[(z+maniglie,cint-.172),(z+maniglie+.145,cint-.172),(z+maniglie+.145,cint-.138),(z+maniglie,cint-.138)],'x','lucido' if maniglie else 'nero',.010,r=.014)
        ys=targa[1]-.13; A.linea(B,[(-W*.40,ret-.02),(-W*.395,ys),(W*.395,ys),(W*.40,ret-.02)],'z',.0038,d=DI)
    A.linea(B,[(-W*.37,yP),(-W*.335,muso+.02)],'z',.003,d=[(zP-.05,h-.25)]) if muso<yP-.04 else None
    A.linea(B,[(W*.37,yP),(W*.335,muso+.02)],'z',.003,d=[(zP-.05,h-.25)]) if muso<yP-.04 else None
    A.pannello(B,quadro(wf-R-.10,.72,.028,.012,3),'x','freccia',.006,r=0)
    # tetto
    if tettoN: A.pannello(V,[(-wt+.02,zT-.05),(wt-.02,zT-.05),(wt-.02,zL+.02),(-wt+.02,zL+.02)],'y','lucido',.004,[(H-.09,4)],.09)
    if rail:
        for q in (-1,1): n=11; zz=[zT-.16+(zL+.24-zT+.16)*i/n for i in range(n+1)]; A.solido(tubo([(q*(wt-.045),f(z)+(-.004 if 0<i<n else -.075),z) for i,z in enumerate(zz)],.014,rail))
    if ala:
        y=f(zL)-.004+(ala-1)*.028; A.scatola((0,y,zL-.085),(wt*.93,.013,.09+.02*ala),'lucido' if tettoN or ala>1 else 'vernice',.012,-.12)
        for q in (-1,1): A.scatola((q*wt*.93,y-.035,zL-.085),(.009,.045,.075),'lucido' if tettoN or ala>1 else 'vernice',.008)
    if mini:
        for q in (-1,1):
            A.scatola((q*(W/2-.045),terra+.035,(wf+wr)/2),(.034,.034,(wf-wr)/2-R-.13),'lucido',.016)
            if filo: A.scatola((q*(W/2-.0095),terra+.037,(wf+wr)/2),(.0016,.005,(wf-wr)/2-R-.16),filo,.001)
        A.pannello(B,[(-W,.02),(W,.02),(W,terra+.062),(-W,terra+.062)],'z','lucido',.013,[(h-.36,4)],0)
        if filo: A.pannello(B,[(-W,terra+.062),(W,terra+.062),(W,terra+.074),(-W,terra+.074)],'z',filo,.012,[(h-.36,4)],0)
        A.pannello(B,[(-W*.29,.05),(W*.29,.05),(W*.25,terra+.15),(-W*.25,terra+.15)],'z','lucido',.008,DI,.03)
    xs={0:(),1:(W*.28,),2:(-W*.30,W*.30),3:(-.062,.062),4:(-W*.33,-W*.27,W*.27,W*.33)}[scarico]
    for x in xs: A.solido(cilz(x,terra+.028,.036,-h+.10,-h+.46,'metallo')); A.solido(cilz(x,terra+.028,.029,-h+.097,-h+.16,'giunto'))
    A.targhe(B,*targa); n=len(A.pezzi)
    if specchi: A.specchi(W/2+.055,cint+.085,zP-.33 if specchi[0] is None else specchi[0])
    for o in A.pezzi[n:]:
        for g in o.data.polygons:
            if specchi[1]!='vernice' and g.material_index==ix['vernice']: g.material_index=ix[specchi[1]]
    if extra: extra(A,B,V,S)
    if giu:
        for o in A.pezzi:
            for v in o.data.vertices: v.co.y-=giu
    taglia(A,B,S); return A,S
def tubo(P,r,mat,n=8):
    P=[Vector(p) for p in P]; R=[]
    for i,c in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); u=d.cross(Vector((0,1,0))).normalized(); v=u.cross(d); R.append([tuple(c+r*(math.cos(t)*u+math.sin(t)*v)) for t in np.linspace(0,2*math.pi,n+1)[:-1]])
    return anelli(R,mat,'t')
def trapezio(x0,x1,y0,y1): return [(x0,y0),(x1,y1)]
def bocca(xs,ys,xg,yg,mat='nero',off=.005,r=.04): return ([(xg,yg),(xs,ys)],mat,off,r)
CROMO=lambda x,y,h=.006:([(x,y-h),(x,y+h)],'metallo',.009,0)
def con(b,**k): d=dict(b); d.update(k); return d
# ---- segmento B dei nostri giorni: cinque porte, muso corto, fari tirati
SEGB=dict(L=4.05,W=1.75,H=1.455,wf=1.21,wr=-1.33,R=.305,cint=.925,zP=1.02,yP=.965,zT=.18,zL=-1.38,zC=-1.86,yL=1.02,muso=.80,luY=(1.03,1.34),mont=(-.22,),zR=-1.28,incl=.20,p=(4.2,8),
  faro=([(.46,.665),(.76,.70),(.80,.775),(.70,.800),(.50,.755)],'lucido'),occhi=((.585,.722,.036,.030,2.2,'faro'),(.690,.742,.034,.028,2.2,'metallo')),drl=(([(.475,.675),(.735,.708),(.737,.717),(.474,.684)],'faro'),),
  bocca=(bocca(.44,.715,.40,.640,'nero',.005,.025),CROMO(.42,.700,.004),bocca(.50,.46,.42,.27),([(.56,.43),(.72,.45),(.74,.33),(.60,.30)],'nero',.005,.03)) ,fanale=('VB',[(.55,.80),(.83,.79),(.83,.965),(.73,1.00),(.60,.93)],'coda'),fasi=(('B',[(.60,.835),(.70,.835),(.70,.862),(.60,.862)],'bianco'),),paraurti=((.20,.335,'nero',-1),),targa=(.52,.69),ala=1)
# ---- compatta: più larga e più bassa di cintura
COMP=dict(L=4.29,W=1.80,H=1.46,wf=1.29,wr=-1.34,R=.317,cint=.935,zP=1.06,yP=.985,zT=.18,zL=-1.42,zC=-1.98,yL=1.03,muso=.79,luY=(1.04,1.345),mont=(-.24,),zR=-1.38,incl=.24,p=(4.8,8),naso=.54,
  faro=([(.44,.665),(.80,.70),(.83,.785),(.62,.785),(.47,.745)],'lucido'),occhi=((.56,.715,.034,.030,4,'faro'),(.66,.728,.030,.028,4,'faro')),drl=(([(.45,.672),(.80,.706),(.80,.714),(.45,.680)],'faro'),),
  bocca=(bocca(.43,.755,.41,.680,'lucido',.005,.02),CROMO(.42,.690,.0035),bocca(.60,.46,.52,.27)),fanale=('B',[(.46,.745),(.88,.755),(.88,.89),(.64,.90),(.50,.86)],'coda'),fasi=(('B',[(.52,.775),(.68,.78),(.68,.80),(.52,.795)],'bianco'),),paraurti=((.19,.30,'nero',-1),),targa=(.47,.60),scarico=1)
# ---- SUV compatto e SUV medio: passaruota e fascia bassa in plastica, barre sul tetto
SUVB=dict(L=4.23,W=1.81,H=1.63,wf=1.27,wr=-1.33,R=.335,cint=1.03,zP=1.10,yP=1.08,zT=.30,zL=-1.52,zC=-1.94,yL=1.12,muso=.94,terra=.22,luY=(1.13,1.49),mont=(-.20,),zR=-1.34,incl=.12,p=(5.6,9),e=5.6,naso=.62,
  faro=([(.50,.80),(.83,.80),(.84,.915),(.54,.925)],'lucido'),occhi=((.63,.862,.045,.038,2.4,'faro'),(.745,.862,.030,.034,2.4,'metallo')),drl=(([(.52,.808),(.82,.808),(.82,.818),(.52,.818)],'faro'),),
  bocca=(bocca(.47,.915,.45,.795,'lucido',.005,.02),CROMO(.44,.855,.004),bocca(.52,.60,.46,.40)),fanale=('B',[(.62,.80),(.90,.80),(.90,1.00),(.64,1.00)],'coda'),fasi=(('B',[(.67,.88),(.78,.88),(.78,.915),(.67,.915)],'bianco'),),arco=.13,rail='nero',paraurti=((.20,.47,'nero',-1),(.20,.36,'nero',1)),targa=(.70,.86),specchi=(None,'lucido'))
SUVC=con(SUVB,L=4.47,W=1.85,H=1.66,wf=1.36,wr=-1.33,R=.348,cint=1.02,zP=1.14,yP=1.08,zT=.28,zL=-1.62,zC=-2.08,muso=.90,zR=-1.52,incl=.22,p=(4.8,8),mont=(-.26,),faro=([(.45,.79),(.80,.83),(.87,.905),(.72,.915),(.50,.86)],'lucido'),occhi=((.60,.838,.034,.026,4,'faro'),(.70,.858,.030,.024,4,'faro')),drl=(([(.46,.795),(.82,.838),(.82,.848),(.46,.805)],'faro'),),bocca=(bocca(.42,.885,.36,.70,'lucido',.005,.03),CROMO(.40,.85,.004),CROMO(.38,.77,.004),bocca(.60,.56,.52,.38)),fanale=('B',[(.44,.86),(.92,.85),(.92,.985),(.66,1.00),(.48,.95)],'coda'),arco=.09,rail='metallo',scarico=2)
# ---- familiare e berlina
FAMI=con(COMP,L=4.62,H=1.48,wf=1.42,wr=-1.33,zP=1.18,zT=.28,zL=-1.86,zC=-2.24,yL=1.04,mont=(-.18,),zR=-1.12,incl=.06,sfin=((-1.20,-1.92,.22),),rail='metallo',ala=0,luY=(1.04,1.33),maniglie=.10)
BERL=con(COMP,L=4.62,W=1.82,H=1.445,wf=1.42,wr=-1.38,zP=1.16,zT=.26,zL=-.98,zC=-1.72,yL=1.05,baule=1.005,mont=(-.20,),zR=-1.30,incl=.30,luY=(1.06,1.335),muso=.80,p=(4.6,7.5),targa=(.45,.80),fanale=('B',[(.50,.80),(.88,.79),(.88,.93),(.62,.945)],'coda'),scarico=2,cL=.14)
# ---- monovolume, multispazio (furgoncino con i vetri) e furgoncino da lavoro
MONO=con(COMP,L=4.25,W=1.79,H=1.64,wf=1.30,wr=-1.32,cint=1.0,zP=1.30,yP=1.05,zT=.30,zL=-1.66,zC=-2.02,yL=1.08,muso=.87,luY=(1.10,1.50),mont=(.78,-.18),zR=-1.02,incl=.05,zF=1.12,sfin=((-1.10,-1.70,.12),),p=(4.6,9),naso=.58,faro=([(.46,.72),(.80,.80),(.84,.92),(.70,.915),(.50,.82)],'lucido'),occhi=((.60,.80,.040,.034,2.4,'faro'),(.71,.845,.032,.030,2.4,'metallo')),drl=(),bocca=(bocca(.45,.80,.42,.71,'nero',.005,.03),bocca(.56,.52,.48,.32)),fanale=('V',[(.62,1.00),(.90,1.00),(.90,1.45),(.68,1.45),(.66,1.20)],'coda'),fasi=(('V',[(.70,1.18),(.78,1.18),(.78,1.25),(.70,1.25)],'bianco'),),targa=(.42,.80),scarico=0,cL=.09,specchi=(.90,'vernice'))
def lamiera(z1,z0,y0,y1):                      # fiancata chiusa: nervature e porta scorrevole
    def g(A,B,V):
        pass
    return g
def fianchi(zp,zq,yb,yt,h,W,ret,due=True):      # porta davanti, scorrevole a destra, due battenti dietro
    def g(A,B,V):
        for o in (B,V):
            A.linea(o,[(zp[0],yt-.32),(zp[0]-.05,.70),(zp[1],yb),(zp[2],yb),(zp[2],yt)],'x'); A.linea(o,[(zq[0],yb),(zq[0],yt),(zq[1],yt),(zq[1],yb),(zq[0],yb)],'x',d=[(-2,-.05)])
            A.linea(o,[(0,.44),(0,yt+.02)],'z',.005,d=DI); 
        A.linea(B,[(zq[1]+.05,ret-.03),(-h+.25,ret-.03)],'x',.008,d=[(-2,-.05)]); A.pannello(B,[(zp[2]+.05,ret-.12),(zp[2]+.20,ret-.12),(zp[2]+.20,ret-.085),(zp[2]+.05,ret-.085)],'x','nero',.010,r=.012); A.pannello(B,[(zq[0]-.05,ret-.12),(zq[0]-.20,ret-.12),(zq[0]-.20,ret-.085),(zq[0]-.05,ret-.085)],'x','nero',.010,[(-2,-.05)],.012)
        A.pannello(B,[(.03,ret-.16),(.19,ret-.16),(.19,ret-.12),(.03,ret-.12)],'z','nero',.012,DI,.01)
    return g
FINO=dict(L=4.40,W=1.83,H=1.83,wf=1.42,wr=-1.33,R=.315,cint=1.06,zP=1.36,yP=1.10,zT=.62,zL=-1.96,zC=-2.17,yL=1.14,muso=.93,terra=.18,zF=1.20,zR=.30,incl=0,mont=(),p=(4.6,12),e=6,wb=.875,wt=.72,eV=7,cL=.03,dv=.13,luY=None,naso=.60,
  faro=([(.50,.70),(.80,.76),(.85,.95),(.72,.99),(.53,.84)],'lucido'),occhi=((.64,.81,.046,.042,2.3,'faro'),(.735,.885,.034,.036,2.3,'metallo')),bocca=(bocca(.47,.80,.43,.70,'nero',.005,.03),bocca(.55,.50,.48,.29)),fanale=('V',[(.74,.99),(.95,.99),(.95,1.47),(.74,1.47)],'coda'),fasi=(('V',[(.78,1.06),(.83,1.06),(.83,1.13),(.78,1.13)],'bianco'),),fascia=.46,paraurti=((.18,.42,'nero',-1),(.17,.36,'nero',1)),targa=(.42,.78),specchi=(1.02,'nero'),ganasce=fianchi((1.18,.92,.24),(.14,-.72),.33,1.62,2.2,1.83,1.06))
VETRATO=con(FINO,mont=(.24,-.78),zR=-1.72,incl=.04,luY=(1.16,1.62),fascia=0)
def cassone(A,B,V,S): pass
FURG=dict(L=5.42,W=2.02,H=2.27,wf=1.78,wr=-1.67,R=.345,cint=1.24,zP=1.92,yP=1.27,zT=1.10,zL=-2.48,zC=-2.68,yL=1.40,muso=1.06,terra=.22,zF=1.76,zR=.92,incl=0,mont=(),p=(4.8,14),e=7,wb=.985,wt=.86,eV=9,cL=.02,cP=.20,dv=.20,naso=.66,fianco=.006,
  faro=([(.55,.88),(.86,.95),(.94,1.18),(.86,1.22),(.62,1.02)],'lucido'),occhi=((.70,.985,.052,.046,2.3,'faro'),(.80,1.07,.036,.040,2.3,'metallo')),bocca=(bocca(.52,.96,.48,.80,'nero',.006,.03),bocca(.62,.62,.52,.36)),fanale=('V',[(.86,1.18),(1.05,1.18),(1.05,1.70),(.86,1.70)],'coda'),fasi=(('V',[(.895,1.26),(.945,1.26),(.945,1.34),(.895,1.34)],'bianco'),),fascia=.55,paraurti=((.22,.50,'nero',-1),(.20,.52,'nero',1)),targa=(.52,.86),specchi=(1.52,'nero'),ganasce=fianchi((1.74,1.36,.84),(.66,-.62),.40,2.02,2.71,2.02,1.24),scarico=0)
# ---- due posti e tonda di città
DUEP=dict(L=2.70,W=1.56,H=1.55,wf=.93,wr=-.94,R=.290,cint=.96,zP=.80,yP=1.00,zT=.12,zL=-.92,zC=-1.24,yL=1.05,muso=.84,luY=(1.06,1.42),mont=(),zR=-.55,incl=.18,porte=1,p=(3.8,6),e=4.4,naso=.56,faro=([(.40,.66),(.66,.72),(.70,.84),(.58,.85),(.43,.76)],'lucido'),occhi=((.55,.755,.042,.040,2.2,'faro'),),bocca=(bocca(.34,.60,.28,.53,'nero',.005,.03),bocca(.48,.40,.42,.26)),fanale=('B',[(.56,.74),(.77,.74),(.77,.90),(.58,.90)],'coda'),paraurti=((.18,.36,'nero',-1),),targa=(.47,.66),tettoN=1,terra=.17,specchi=(None,'lucido'),cL=.20)
TONDA=dict(L=3.55,W=1.63,H=1.49,wf=1.13,wr=-1.17,R=.290,cint=.945,zP=.86,yP=.985,zT=.12,zL=-1.02,zC=-1.60,yL=1.02,muso=.83,luY=(1.03,1.33),mont=(),zR=-1.14,incl=.34,porte=1,p=(3.4,4.4),e=4,eV=3.8,naso=.55,rientro=.06,cL=.27,faro=(quadro(.555,.745,.088,.088,2),'metallo',0),occhi=((.555,.745,.072,.072,2,'faro'),(.575,.585,.040,.040,2,'metallo'),(.575,.585,.032,.032,2,'faro')),bocca=(CROMO(.20,.690,.007),bocca(.46,.40,.40,.29,'nero',.005,.03)),fanale=('B',[(.55,.70),(.67,.70),(.67,.90),(.55,.90)],'coda'),fasi=(('B',[(.585,.77),(.635,.77),(.635,.83),(.585,.83)],'vernice'),),targa=(.51,.66))
# ---- utilitarie di una volta, ancora in giro
VECCHIA=dict(L=3.77,W=1.62,H=1.45,wf=1.16,wr=-1.29,R=.283,cint=.92,zP=.94,yP=.955,zT=.14,zL=-1.28,zC=-1.76,yL=1.00,muso=.76,luY=(1.02,1.33),mont=(-.24,),zR=-1.16,incl=.10,p=(5,9),e=5,faro=([(.42,.60),(.72,.615),(.74,.715),(.44,.705)],'metallo'),occhi=((.55,.658,.055,.036,3,'faro'),(.675,.665,.026,.036,3,'freccia')),bocca=(bocca(.38,.665,.38,.625,'nero',.005,.012),bocca(.46,.36,.42,.25)),fanale=('V',[(.60,.96),(.86,.96),(.86,1.36),(.58,1.36)],'coda'),fascia=.50,paraurti=((.42,.54,'nero',-1),(.42,.54,'nero',1)),targa=(.40,.76),specchi=(None,'nero'),maniglie=.09)
SCATOLA=dict(L=3.40,W=1.49,H=1.44,wf=1.02,wr=-1.14,R=.275,cint=.90,zP=.78,yP=.935,zT=.22,zL=-1.46,zC=-1.64,yL=.96,muso=.82,luY=(1.0,1.32),mont=(-.22,),zR=-1.40,incl=.08,porte=1,p=(9,12),e=9,eV=9,naso=.55,rientro=.02,cP=.05,cL=.02,wt=.58,dv=.06,terra=.21,faro=([(.42,.64),(.70,.64),(.70,.78),(.42,.78)],'nero',.012),occhi=((.535,.71,.090,.056,7,'faro'),(.672,.71,.022,.056,7,'freccia')),bocca=(bocca(.41,.78,.41,.64,'nero',.005,.012),CROMO(.40,.71,.003)),fanale=('B',[(.60,.60),(.73,.60),(.73,.76),(.60,.76)],'coda'),fasi=(('B',[(.61,.70),(.72,.70),(.72,.75),(.61,.75)],'freccia'),),fascia=.40,paraurti=((.26,.52,'nero',-1),(.26,.55,'nero',1)),targa=(.42,.42),specchi=(None,'nero'),maniglie=.08)
QUADRO=con(SUVB,L=4.22,W=1.80,H=1.71,cint=1.07,yP=1.11,zP=1.02,zT=.42,zL=-1.72,zC=-1.94,muso=1.00,zR=-1.55,incl=.03,p=(9,12),e=7,eV=7,cP=.08,cL=.03,rientro=.02,naso=.62,faro=(quadro(.63,.87,.115,.10,2.2),'lucido',0),occhi=((.63,.87,.088,.078,2.2,'faro'),),drl=(),bocca=(bocca(.47,.955,.47,.79,'lucido',.005,.02),CROMO(.45,.915,.005),CROMO(.45,.83,.005),bocca(.62,.58,.56,.40)),fanale=('B',[(.68,.80),(.88,.80),(.88,1.00),(.68,1.00)],'coda'),luY=(1.15,1.54),wt=.70,arco=.15,paraurti=((.20,.56,'nero',-1),(.20,.44,'nero',1)))
PICK=con(SUVC,L=5.28,W=1.86,H=1.79,wf=1.62,wr=-1.55,R=.37,cint=1.10,zP=1.24,yP=1.15,zT=.55,zL=-.62,zC=-.92,yL=1.18,muso=1.03,baule=1.12,terra=.30,luY=(1.20,1.60),mont=(.10,),zR=-.80,incl=.05,zF=1.10,faro=([(.52,.86),(.84,.88),(.90,1.02),(.56,1.03)],'lucido'),occhi=((.66,.945,.050,.042,3,'faro'),),drl=(),bocca=(bocca(.48,1.02,.44,.78,'lucido',.006,.03),CROMO(.45,.96,.007),CROMO(.45,.86,.007),bocca(.62,.62,.54,.46)),fanale=('B',[(.80,.76),(.95,.76),(.95,1.06),(.80,1.06)],'coda'),rail=0,scarico=0,targa=(.66,.62),p=(5,14),arco=.10,cL=.02,
  extra=lambda A,B,V,S:(A.pannello(B,[(-.80,-1.02),(.80,-1.02),(.80,-2.56),(-.80,-2.56)],'y','nero',.004,[(1.0,1.6)],.03),A.solido(tubo([(-.78,1.10,-1.0),(-.74,1.62,-1.02),(.74,1.62,-1.02),(.78,1.10,-1.0)],.030,'metallo')))[0])
# ---- elaborazioni da raduno: assetto, minigonne, alettone, tetto nero, scarichi
TUN=dict(giu=.045,mini=1,ala=2,tettoN=1,spazio=.018,specchi=(None,'lucido'))
TUTTE={'segb':SEGB,'segbtun':con(SEGB,**TUN,filo='filo',scarico=2,bocca=(bocca(.44,.735,.40,.640,'lucido',.005,.025),bocca(.66,.50,.56,.25,'nero',.006,.05))),
 'segb3':con(SEGB,L=3.97,wr=-1.30,porte=1,mont=(-.34,),zR=-1.30,incl=.42,H=1.44,faro=([(.44,.68),(.62,.64),(.79,.70),(.81,.80),(.66,.80)],'metallo'),occhi=((.60,.72,.042,.038,2.2,'faro'),(.70,.75,.030,.028,2.2,'freccia')),drl=(),fanale=('V',[(.60,.93),(.88,.93),(.88,1.22),(.70,1.22)],'coda'),fasi=(),ala=0),
 'util':con(SEGB,L=3.88,W=1.65,H=1.48,wf=1.18,wr=-1.18,R=.30,track=.70,zP=.98,zL=-1.24,zC=-1.70,porte=2,mont=(-.22,),zR=-1.14,incl=.16,ala=0,faro=([(.42,.655),(.70,.68),(.75,.79),(.62,.815),(.46,.755)],'lucido'),occhi=((.555,.735,.044,.038,2.2,'faro'),(.655,.752,.026,.028,2.2,'metallo')),drl=(),bocca=(bocca(.36,.735,.32,.665,'nero',.005,.03),bocca(.50,.47,.42,.29)),fanale=('V',[(.56,.90),(.84,.90),(.84,1.20),(.64,1.20)],'coda'),fasi=(('V',[(.66,.98),(.73,.98),(.73,1.03),(.66,1.03)],'bianco'),)), 'comp':COMP,'comptun':con(COMP,**TUN,scarico=4,bocca=(bocca(.45,.765,.41,.66,'lucido',.005,.02),bocca(.72,.50,.60,.25,'nero',.006,.05))),
 'suvb':SUVB,'suvc':SUVC,'quadro':QUADRO,'fami':FAMI,'berl':BERL,'mono':MONO,'fino':FINO,'vetrato':VETRATO,'furg':FURG,
 'furgalto':con(FURG,L=5.98,H=2.52,wf=2.06,wr=-1.95,zP=2.20,zT=1.38,zL=-2.76,zC=-2.96,zF=2.04,zR=1.20,cP=.22,dv=.44,specchi=(1.80,'nero'),ganasce=fianchi((2.02,1.64,1.12),(.94,-.34),.40,2.26,2.99,2.02,1.24)),
 'duep':DUEP,'tonda':TONDA,'tondatun':con(TONDA,**TUN,filo='filo',scarico=2,bocca=(CROMO(.20,.690,.005),bocca(.62,.44,.52,.25,'nero',.006,.04))),'vecchia':VECCHIA,'vecchiatun':con(VECCHIA,**TUN,scarico=1,fascia=0,paraurti=None,bocca=(bocca(.38,.665,.38,.625,'nero',.005,.012),bocca(.60,.44,.52,.25,'nero',.006,.04))),'scatola':SCATOLA,'pick':PICK}
F_={k:(lambda d:lambda:vettura(**d))(v) for k,v in TUTTE.items()}
esegui(F_,'parco_nostro',{k:{'a':8500 if v['L']<5 else 7500,'b':2400,'c':600} for k,v in TUTTE.items()})
