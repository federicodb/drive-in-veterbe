# Due elettriche: «utilev», utilitaria tonda a tre porte, e «saetta», due posti cortissima preparata dalla scuderia Bannella Racing (allargata, ribassata, con labbro, minigonne ed estrattore).
# Linee e ingombri ricavati da foto e misure di mezzi in circolazione; niente marchi, scritte o nomi veri.
# uso: bl.sh -P autoev.py -- <uscita> [nome…] [--foto]   → autoev.glb: nome_a (dettaglio), nome_b (lontano), più l'oggetto 'stili' con le misure.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
P_=lambda q,l:[(q*x,y) for x,y in l]
def gonfia(o,z,R,amp,largo=.17):                # passaruota tirato nella lamiera: i pannelli copiati dopo lo seguono
    for v in o.data.vertices:
        d=math.hypot(v.co.z-z,v.co.y-R); t=min(max((R+.075+largo-d)/largo,0),1); k=min(max((abs(v.co.x)-.42)/.22,0),1)
        v.co.x+=math.copysign(amp*t*t*(3-2*t)*k*k*(3-2*k),v.co.x)
def bombato(o,cz,az,ay,amp,y0):                 # dorso morbido della fiancata
    for v in o.data.vertices:
        k=min(max((abs(v.co.x)-.42)/.22,0),1); v.co.x+=math.copysign(amp*k*math.exp(-((v.co.y-y0)/ay)**2-((v.co.z-cz)/az)**2),v.co.x)
def infila(o,y0,h,q):                           # il piede dell'abitacolo rientra sotto la spalla: niente scalino
    zc=sum(v.co.z for v in o.data.vertices)/len(o.data.vertices)
    for v in o.data.vertices: k=1-q*min(max((y0-v.co.y)/h,0),1)**1.5; v.co.x*=k; v.co.z=zc+(v.co.z-zc)*k
def nido(A,o,dentro,asse,mat,r=.021,passo=.050,off=.005,d=AV):   # maglia a esagoni: una sola booleana
    x0,x1,y0,y1=min(p[0] for p in dentro),max(p[0] for p in dentro),min(p[1] for p in dentro),max(p[1] for p in dentro); n=len(dentro)
    def ok(x,y): return all((dentro[(i+1)%n][0]-dentro[i][0])*(y-dentro[i][1])-(dentro[(i+1)%n][1]-dentro[i][1])*(x-dentro[i][0])>r*.8*math.dist(dentro[i],dentro[(i+1)%n]) for i in range(n))
    T=[]; h=passo*.866; m=int((y1-y0)/h)+2; w=int((x1-x0)/passo)+2; cx,cy=(x0+x1)/2,(y0+y1)/2
    for i in range(-m,m+1):
        for j in range(-w,w+1):
            x,y=cx+(j+.5*(i%2))*passo,cy+i*h
            if ok(x,y): T.append(prisma([(x+r*math.sin(math.pi*k/3),y+r*math.cos(math.pi*k/3)) for k in range(6)],asse,*d[0]))
    bpy.ops.object.select_all(action='DESELECT'); [t.select_set(True) for t in T]; bpy.context.view_layer.objects.active=T[0]; bpy.ops.object.join(); t=bpy.context.view_layer.objects.active
    c=o.copy(); c.data=o.data.copy(); bpy.context.scene.collection.objects.link(c); me=c.data; N=[v.normal.copy() for v in me.vertices]
    for v,k in zip(me.vertices,N): v.co+=k*off
    for f in me.polygons: f.material_index=ix[mat]
    booleana(c,t,'INTERSECT'); bm=bmesh.new(); bm.from_mesh(c.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==ix['tmp']],context='FACES'); bm.to_mesh(c.data); bm.free(); c['aperto']=1; A.pezzi.append(c)
def ovale(A,o,x,y,a,b,mat,off,d=AV,e=2.2,inc=0):
    P=[]
    for t in np.linspace(0,2*math.pi,37)[:-1]: u,v=a*S_(math.cos(t),e),b*S_(math.sin(t),e); P.append((x+u*math.cos(inc)-v*math.sin(inc),y+u*math.sin(inc)+v*math.cos(inc)))
    A.pannello(o,P,'z',mat,off,d,0)
# Utilitaria: 3,63 × 1,68 × 1,53 m, passo 2,32. Muso tondo e chiuso, fari ovali tagliati dal cofano, coda spiovente.
def utilev():
    A=Auto(); L,W=3.632,1.683; S=dict(L=L,W=W,H=1.527,R=.312,wf=1.096,wr=-1.226,track=.735)
    alto=curva([(-1.816,.90),(-1.58,.985),(-1.2,1.02),(0,1.05),(.8,1.035),(1.12,.985),(1.42,.90),(1.66,.80),(1.816,.70)]); basso=curva([(-1.816,.25),(-1.45,.20),(0,.18),(1.35,.19),(1.816,.225)])
    B=A.solido(scocca(L,W*.955,alto,basso,p=(5.4,5.0),pv=9,e=4.4,naso=.53,rientro=.07,nz=96,nj=80)); bombato(B,-.1,1.5,.12,.016,.80)
    for z in (S['wf'],S['wr']): gonfia(B,z,S['R'],.040)
    V=A.solido(abitacolo([(-1.62,.90),(-1.565,1.03),(-1.47,1.19),(-1.28,1.40),(-1.10,1.468),(-.70,1.512),(-.28,1.527),(.12,1.497),(.44,1.385),(.80,1.165),(1.09,.955),(1.13,.92)],.84,.755,.545,.20,.20,e=3.7,nz=80,nj=72)); infila(V,1.03,.19,.20)
    # vetri: porta lunga e finestrino di coda che chiude a punta
    A.pannello(V,[(.70,1.072),(.47,1.245),(.19,1.392),(-.12,1.442),(-.60,1.440),(-1.00,1.375),(-1.22,1.225),(-1.29,1.095)],'x','lucido',.0026,r=[.03,.2,.2,.2,.2,.18,.12,.05])
    A.pannello(V,[(.60,1.092),(.43,1.225),(.18,1.360),(-.12,1.410),(-.42,1.411),(-.42,1.092)],'x','vetro',.0045,r=[.03,.15,.18,.05,.03,.03]); A.pannello(V,[(-.51,1.100),(-.51,1.409),(-.62,1.407),(-.97,1.345),(-1.15,1.215),(-1.215,1.112)],'x','vetro',.0045,r=[.03,.03,.06,.16,.10,.04])
    A.pannello(V,[(-.60,.985),(.60,.985),(.535,1.24),(.445,1.452),(-.445,1.452),(-.535,1.24)],'z','vetro',.0045,[(.10,3.4)],[.07,.07,.1,.09,.09,.1]); A.pannello(V,[(-.60,1.045),(.60,1.045),(.50,1.385),(-.50,1.385)],'z','vetro',.0045,DI,.09)
    A.scatola((0,1.447,-1.165),(.40,.012,.12),'vernice',.011,-.12); A.scatola((0,1.431,-1.284),(.13,.006,.005),'coda',.002); A.scatola((0,1.515,-1.02),(.012,.022,.035),'nero',.008); A.scatola((.0,1.045,-1.605),(.21,.007,.010),'nero',.003)
    # fronte: due filetti chiari al posto della calandra, fari ovali con palpebra, luci tonde basse, presa a nido d'ape
    for y in (.665,.690): A.pannello(B,[(-.40,y-.0045),(.40,y-.0045),(.40,y+.0045),(-.40,y+.0045)],'z','metallo',.006,AV,.003)
    for q in (-1,1):
        ovale(A,B,q*.605,.735,.118,.092,'faro',.005,inc=q*.16); ovale(A,B,q*.603,.739,.103,.077,'lucido',.0075,inc=q*.16); ovale(A,B,q*.603,.733,.046,.044,'faro',.0105); A.pannello(B,P_(q,[(.475,.782),(.735,.812),(.735,.826),(.475,.797)]),'z','giunto',.0095,AV,.004)
        ovale(A,B,q*.625,.515,.064,.054,'faro',.006); ovale(A,B,q*.625,.515,.047,.039,'lucido',.009); A.pannello(B,P_(q,[(.50,.300),(.665,.345),(.655,.385),(.53,.345)]),'z','nero',.005,AV,.015)
    G=[(-.47,.265),(.47,.265),(.53,.395),(-.53,.395)]; A.pannello(B,G,'z','nero',.004,AV,.04); nido(A,B,G,'z','lucido',.015,.037,.008)
    A.linea(B,[(-.70,.815),(-.40,.752),(.40,.752),(.70,.815)],'z',.0035,d=AV)                                     # bocca del cofano
    for q in (-1,1): A.linea(B,[(q*.40,.98),(q*.46,1.32)],'y',.0025)                                              # nervature
    # coda: gruppi quadri incavati, targa sul portellone, fascia bassa
    for q in (-1,1):
        ovale(A,B,q*.640,.825,.088,.128,'lucido',.005,[(-3.4,-1.50)],4); ovale(A,B,q*.640,.825,.078,.118,'coda',.0085,[(-3.4,-1.50)],4); ovale(A,B,q*.628,.815,.034,.062,'targa',.0115,DI,4)
        A.pannello(B,P_(q,[(.45,.345),(.66,.365),(.66,.378),(.45,.358)]),'z','nero',.005,DI,.004)
    A.linea(B,[(-.53,1.02),(-.53,.655),(.53,.655),(.53,1.02)],'z',.0045,d=DI); A.linea(B,[(-.36,.945),(0,.925),(.36,.945)],'z',.003,d=DI)
    A.pannello(B,[(-.66,.20),(.66,.20),(.58,.305),(-.58,.305)],'z','nero',.005,DI,.04); A.pannello(B,[(-.11,.255),(.11,.255),(.11,.285),(-.11,.285)],'z','coda',.009,DI,.008)
    # fianchi: una porta lunga, maniglia a filo, sportello di ricarica tondo a destra, sottoporta scuro
    A.pannello(B,[(.78,.10),(.78,.225),(-.90,.225),(-.90,.10)],'x','nero',.004,r=.02)
    A.linea(B,[(.80,1.04),(.79,.72),(.70,.42),(.62,.275),(-.38,.275),(-.46,.40),(-.47,1.05)],'x'); A.pannello(B,[(-.39,.872),(-.21,.872),(-.21,.905),(-.39,.905)],'x','lucido',.004,r=.014); A.linea(B,[(.70,.945),(-1.40,.965)],'x',.0022)
    A.linea(B,[(-1.38+.085*math.cos(t),.80+.085*math.sin(t)) for t in np.linspace(0,2*math.pi,17)],'x',.0028,d=[(.05,1.6)]); A.pannello(B,[(.86,.86),(.93,.86),(.93,.88),(.86,.88)],'x','freccia',.005,r=.006)
    A.targhe(B,.480,.800); A.specchi(.835,1.075,.60); taglia(A,B,S); return A,S
# Saetta: 2,70 × 1,74 × 1,49 m, passo 1,87. Due posti alti e corti, cellula scura a vista, pannelli in tinta; carreggiate larghe e assetto basso.
def saetta():
    A=Auto(); L,W=2.695,1.740; S=dict(L=L,W=W,H=1.490,R=.302,wf=.880,wr=-.993,track=.758,gomma=1.35)
    alto=curva([(-1.3475,.93),(-1.12,.99),(-.7,1.00),(0,.985),(.50,.965),(.80,.905),(1.08,.80),(1.3475,.66)]); basso=curva([(-1.3475,.20),(-1.0,.15),(0,.13),(1.0,.135),(1.3475,.155)])
    B=A.solido(scocca(L,W*.915,alto,basso,p=(6.8,6.0),pv=9,e=4.5,naso=.50,rientro=.06,nz=92,nj=80))
    for z in (S['wf'],S['wr']): gonfia(B,z,S['R'],.066,.20)
    V=A.solido(abitacolo([(-1.285,.90),(-1.25,1.04),(-1.18,1.27),(-1.05,1.400),(-.75,1.470),(-.38,1.490),(-.02,1.442),(.28,1.275),(.58,1.045),(.72,.93),(.77,.89)],.82,.735,.560,.18,.16,e=3.9,nz=76,nj=72)); infila(V,1.00,.18,.20)
    # vetri e cellula: montante di coda e tetto neri, come una gabbia
    A.pannello(V,[(-.44,.80),(-.44,1.005),(1.0,1.005),(1.0,1.60),(-1.05,1.60),(-1.40,1.20),(-1.40,.80)],'x','lucido',.0022,[(0,1.6),(-1.6,0)],0)
    A.pannello(V,[(.40,1.015),(.22,1.180),(-.03,1.355),(-.34,1.412),(-.62,1.385),(-.78,1.24),(-.80,1.015)],'x','lucido',.0028,r=[.03,.15,.2,.2,.16,.14,.05])
    A.pannello(V,[(.32,1.035),(.19,1.165),(-.04,1.325),(-.33,1.380),(-.33,1.035)],'x','vetro',.0048,r=[.03,.14,.18,.03,.03]); A.pannello(V,[(-.40,1.10),(-.40,1.378),(-.60,1.350),(-.72,1.23),(-.735,1.10)],'x','vetro',.0048,r=[.03,.03,.12,.10,.04]); A.pannello(V,[(-.42,1.035),(-.42,1.080),(-.72,1.080),(-.72,1.035)],'x','nero',.006,r=.018)
    A.pannello(V,[(-.585,.955),(.585,.955),(.53,1.20),(.45,1.418),(-.45,1.418),(-.53,1.20)],'z','vetro',.0045,[(.05,3.4)],[.07,.07,.1,.09,.09,.1]); A.pannello(V,[(-.64,1.00),(.64,1.00),(.55,1.395),(-.55,1.395)],'z','lucido',.0035,DI,.08); A.pannello(V,[(-.55,1.045),(.55,1.045),(.48,1.350),(-.48,1.350)],'z','vetro',.0052,DI,.09)
    A.pannello(V,[(-.62,.12),(.62,.12),(.62,-1.12),(-.62,-1.12)],'y','lucido',.004,[(1.33,3)],.06)
    A.scatola((0,1.418,-1.13),(.43,.012,.135),'lucido',.011,-.05); A.scatola((0,1.424,-1.262),(.43,.013,.006),'filo',.004,-.25); A.scatola((0,1.396,-1.250),(.12,.006,.005),'coda',.002)
    # fronte: maglia a nido d'ape in tinta, fari a goccia, sfoghi verticali agli angoli, labbro
    G=[(-.36,.335),(.36,.335),(.44,.46),(.42,.575),(-.42,.575),(-.44,.46)]; A.linea(B,G+G[:1],'z',.004,d=AV); nido(A,B,G,'z','nero',.0215,.048,.005)
    for q in (-1,1):
        A.pannello(B,P_(q,[(.455,.665),(.665,.690),(.735,.815),(.665,.880),(.525,.800)]),'z','lucido',.005,AV,[.06,.07,.07,.07,.07]); ovale(A,B,q*.605,.768,.052,.048,'faro',.0085); A.pannello(B,P_(q,[(.485,.683),(.650,.703),(.700,.800),(.684,.806),(.640,.718),(.488,.697)]),'z','faro',.0085,AV,.006)
        A.pannello(B,P_(q,[(.640,.285),(.715,.300),(.735,.545),(.690,.560)]),'z','nero',.005,AV,.03); ovale(A,B,q*.545,.375,.040,.040,'lucido',.005); ovale(A,B,q*.545,.375,.028,.028,'faro',.008)
        A.pannello(B,[(q*.20,1.04),(q*.36,1.01),(q*.34,.86),(q*.22,.86)],'y','nero',.004,r=.025)                  # sfoghi sul cofano
    A.pannello(B,[(-.62,.10),(.62,.10),(.56,.285),(-.56,.285)],'z','nero',.0045,AV,.03); A.linea(B,[(-.66,.905),(-.50,.655),(.50,.655),(.66,.905)],'z',.0035,d=AV)
    A.pannello(B,[(-.95,.05),(.95,.05),(.95,.185),(-.95,.185)],'z','lucido',.030,[(1.10,3.4)],0); A.pannello(B,[(-.95,.185),(.95,.185),(.95,.194),(-.95,.194)],'z','filo',.030,[(1.10,3.4)],0)
    # fianchi: porta grande, cellula che scende dietro la porta e corre sotto, minigonne
    A.pannello(B,[(-.505,1.12),(-.505,.262),(-.735,.262),(-.735,1.12)],'x','lucido',.003,r=0); A.pannello(B,[(.52,.10),(.52,.255),(-.72,.255),(-.72,.10)],'x','lucido',.0035,r=.02)
    A.linea(B,[(.47,.98),(.47,.60),(.40,.30),(-.36,.30),(-.46,.55),(-.49,1.00)],'x'); A.linea(B,[(.46,.66),(-.46,.70)],'x',.003); A.pannello(B,[(.50,.70),(.56,.70),(.56,.725),(.50,.725)],'x','freccia',.005,r=.008)
    A.linea(B,[(-.98+.075*math.cos(t),.80+.075*math.sin(t)) for t in np.linspace(0,2*math.pi,17)],'x',.0028,d=[(.05,1.6)])
    A.pannello(B,[(.51,.05),(.51,.185),(-.63,.185),(-.63,.05)],'x','lucido',.028,r=0); A.pannello(B,[(.51,.185),(.51,.194),(-.63,.194),(-.63,.185)],'x','filo',.028,r=0)
    # coda: gruppi tondi a scudo, estrattore
    for q in (-1,1): ovale(A,B,q*.640,.800,.092,.108,'lucido',.005,[(-3.4,-1.12)],3); ovale(A,B,q*.640,.800,.082,.098,'coda',.0085,[(-3.4,-1.12)],3); ovale(A,B,q*.640,.790,.042,.050,'targa',.0115,DI,3)
    A.linea(B,[(-.52,.98),(-.52,.590),(.52,.590),(.52,.98)],'z',.0045,d=DI); A.pannello(B,[(-.50,.545),(.50,.545),(.50,.575),(-.50,.575)],'z','nero',.005,DI,.008)
    A.pannello(B,[(-.68,.10),(.68,.10),(.60,.36),(-.60,.36)],'z','nero',.005,DI,.05); A.pannello(B,[(-.045,.285),(.045,.285),(.045,.325),(-.045,.325)],'z','coda',.009,DI,.008)
    for x in (-.36,-.18,0,.18,.36): A.scatola((x,.205,-1.262),(.006,.050,.070),'lucido',.004)
    A.targhe(B,.455,.735); A.specchi(.820,1.035,.34); taglia(A,B,S); return A,S
esegui({'utilev':utilev,'saetta':saetta},'autoev')
