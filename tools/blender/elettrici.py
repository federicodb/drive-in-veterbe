# Carrozzerie elettriche ispirate a progetti a hardware aperto (vedi CREDITS.md), superfici ridisegnate da zero: citycar TABBY, goccia CarBEN, furgone.
# uso: bl.sh -P elettrici.py -- <uscita> [nome…] [--foto]   → elettrici.glb: nome_a (dettaglio), nome_b (lontano), più l'oggetto 'stili' con le misure.
# Coordinate del gioco: x destra, y su, z avanti, terra a 0. Ogni corpo è un solido liscio; vetri, fanali e giunti sono pannelli ritagliati con booleane esatte
# da una copia gonfiata di pochi millimetri: seguono la curva vera e hanno il bordo netto.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from kit import S_
# Due posti sulla piattaforma aperta TABBY (OSVehicle/Open Motors, CC BY-SA 4.0): passo corto, arco del tetto in tinta chiara, parafanghi staccati, fari tondi doppi come la Urban TABBY. Misure STIMATE dalle immagini.
def citta():
    A=Auto(); L,W=2.72,1.58; S=dict(L=L,W=W,H=1.56,R=.31,wf=.90,wr=-.90,track=.665); alto=curva([(-1.36,.98),(-.7,.99),(0,.96),(.55,.93),(1.0,.84),(1.36,.70)]); basso=curva([(-1.36,.34),(-.9,.22),(.9,.20),(1.36,.30)])
    B=A.solido(scocca(L,W*.955,alto,basso,p=5,e=4.4,naso=.55,rientro=.07,fianco=.03)); V=A.solido(abitacolo([(-1.22,.92),(-1.14,1.20),(-.95,1.44),(-.55,1.55),(-.10,1.56),(.28,1.47),(.62,1.24),(1.00,.80)],.78,.70,.50,.20,.13,e=3.6))
    A.pannello(V,[(-.95,.98),(.62,.96),(.30,1.28),(.08,1.40),(-.30,1.46),(-.62,1.42),(-.88,1.22)],'x','vetro',.003,r=[.10,.04,.12,.12,.2,.2,.18])
    A.pannello(V,[(.80,.86),(.66,.86),(.20,1.36),(-.02,1.475),(-.45,1.515),(-.80,1.43),(-1.02,1.22),(-1.12,.90),(-1.30,.90),(-1.30,1.70),(.80,1.70)],'x','bianco',.0036,[(.415,1.6),(-1.6,-.415)],[.02,.05,.14,.14,.2,.2,.2,.05,0,0,0]); A.pannello(V,[(-.42,.30),(.42,.30),(.42,-1.02),(-.42,-1.02)],'y','lucido',.0045,r=.10)
    A.pannello(V,[(-.60,.91),(.60,.91),(.52,1.20),(.45,1.42),(-.45,1.42),(-.52,1.20)],'z','vetro',.0048,AV,[.05,.05,.1,.07,.07,.1]); A.pannello(V,[(-.52,1.02),(.52,1.02),(.42,1.36),(-.42,1.36)],'z','vetro',.0048,DI,.08)
    for z in (S['wf'],S['wr']): parafango(A,z,S['R'],W)
    A.pannello(B,[(1.5,.12),(1.5,.31),(-1.5,.33),(-1.5,.12)],'x','nero',.004,r=.02)
    # muso: mascherina a esagono, ottiche scure allungate con due proiettori tondi, fendinebbia bassi
    A.pannello(B,[(-.27,.60),(-.21,.51),(.21,.51),(.27,.60),(.19,.665),(-.19,.665)],'z','lucido',.004,AV,.02); A.linea(B,[(-.22,.585),(.22,.585)],'z',.004,d=AV)
    for q in (-1,1):
        A.pannello(B,[(q*.31,.63),(q*.62,.60),(q*.66,.74),(q*.56,.77),(q*.36,.695)],'z','lucido',.004,AV,.03); faretto(A,B,q*.435,.665,.036); faretto(A,B,q*.545,.685,.043); faretto(A,B,q*.56,.43,.040); A.pannello(B,[(q*.33,.612),(q*.62,.584),(q*.62,.592),(q*.33,.620)],'z','faro',.007,AV,.003)
        A.pannello(B,[(q*.46,.72),(q*.66,.72),(q*.64,.88),(q*.50,.88)],'z','lucido',.004,DI,.03); faretto(A,B,q*.565,.835,.036,'coda',.008,DI); faretto(A,B,q*.565,.757,.026,'coda',.008,DI)
    A.linea(B,[(.50,.90),(.46,.36),(-.42,.36),(-.50,.60),(-.53,.955)],'x'); A.pannello(B,[(-.40,.80),(-.24,.80),(-.24,.83),(-.40,.83)],'x','lucido',.005,r=.012); A.pannello(B,[(-1.08,.80),(-.95,.80),(-.95,.90),(-1.08,.90)],'x','giunto',.0035,[(.05,1.6)],.025); A.pannello(B,[(-1.074,.806),(-.956,.806),(-.956,.894),(-1.074,.894)],'x','vernice',.0045,[(.05,1.6)],.022)
    A.targhe(B,.42,.52); A.specchi(.83,1.00,.44); taglia(A,B,S); return A,S
# Goccia: forma e idee del progetto aperto CarBEN EV5 di Neil Blanchard (Creative Commons): coda rastremata e tronca, ruote carenate, parabrezza avvolgente, prese sul tetto, due tinte divise da un'onda. Superfici ridisegnate da zero.
def goccia():
    A=Auto(); L,W=4.05,1.72; S=dict(L=L,W=W,H=1.54,R=.31,wf=1.18,wr=-1.18,track=.565); alto=curva([(-2.03,1.16),(-1.5,1.27),(-.7,1.44),(-.05,1.535),(.35,1.52),(.80,1.33),(1.22,1.04),(1.6,.90),(2.03,.76)]); basso=curva([(-2.03,.40),(-1.4,.24),(0,.215),(1.5,.22),(2.03,.32)])
    pi=curva([(-2.03,.60),(-1.2,.86),(-.2,.99),(.6,1.0),(1.3,.97),(2.03,.86)]); B=scocca(L,W,alto,basso,p=6,e=3.9,naso=.54,rientro=.20,nz=96,nj=80)
    for v in B.data.vertices: v.co.x*=pi(v.co.z)
    A.solido(B)
    onda=[(2.06,.99),(1.72,.99),(1.30,1.0),(.92,.93),(.60,.74),(.42,.80),(-.30,.86),(-.75,.80),(-.88,.90),(-1.35,.93),(-1.95,.74)]; f=curva(onda); zz=np.linspace(-2.06,2.06,74); g=[(z,f(z)) for z in zz]
    A.pannello(B,g+[(2.06,.05),(-2.06,.05)],'x','scuro',.003,[(-1.6,1.6)],0); A.pannello(B,[(z,f(z)-.012) for z in zz]+[(z,f(z)+.012) for z in zz[::-1]],'x','metallo',.0045,[(-1.6,1.6)],0)
    for z in (S['wf'],S['wr']): A.linea(B,[(z+.42*math.cos(t),.33+.42*math.sin(t)) for t in np.linspace(-.15,math.pi+.15,26)],'x',.003)
    A.pannello(B,[(1.12,1.06),(.72,1.32),(.42,1.42),(-.10,1.44),(-.75,1.355),(-1.30,1.22),(-1.42,1.04),(-.60,1.00)],'x','vetro',.003,r=[.06,.12,.14,.2,.2,.14,.10,.2]); A.linea(B,[(.44,.98),(.40,1.46)],'x',.016); A.linea(B,[(-.36,.98),(-.40,1.46)],'x',.008); A.linea(B,[(-.98,1.0),(-.98,1.36)],'x',.008)
    A.pannello(B,[(-.60,1.22),(.60,1.22),(.63,.92),(.53,.52),(-.53,.52),(-.63,.92)],'y','vetro',.0034,r=[.14,.14,.2,.06,.06,.2])
    for q in (-1,1):
        A.pannello(B,[(q*.13,-.62),(q*.30,-.62),(q*.25,-1.90),(q*.20,-1.90)],'y','lucido',.004,r=[.03,.10,.02,.02]); faretto(A,B,q*.60,.70,.088,'lucido',.004); faretto(A,B,q*.60,.70,.052); A.pannello(B,[(q*.05,.80),(q*.36,.80),(q*.34,1.06),(q*.05,1.10)],'z','vetro',.004,DI,.04)
        A.pannello(B,[(q*.40,.62),(q*.445,.62),(q*.42,1.08),(q*.385,1.08)],'z','coda',.006,DI,.012); A.pannello(B,[(q*.72,.60),(q*.78,.60),(q*.78,.68),(q*.72,.68)],'z','freccia',.006,AV,.01)
    A.linea(B,[(.46,1.0),(.52,.38),(-.36,.38),(-.36,1.0)],'x'); A.linea(B,[(-.36,.38),(-.74,.38),(-.90,.62),(-.98,1.02)],'x'); A.linea(B,[(0,.46),(0,1.12)],'z',.004,d=DI)
    for z in (-.22,-.84): A.pannello(B,[(z-.08,.905),(z+.08,.905),(z+.08,.93),(z-.08,.93)],'x','lucido',.005,r=.012)
    A.targhe(B,.47,.52); A.specchi(.955,1.04,.86); return A,S
# Furgone sulla piattaforma lunga TABBY EVO (stessa licenza): carrozzeria nostra.
def furgone():
    A=Auto(); L,W=4.98,1.94; S=dict(L=L,W=W,H=1.98,R=.345,wf=1.58,wr=-1.50,track=.825); alto=curva([(-2.49,1.90),(-2.2,1.955),(-.5,1.98),(.9,1.965),(1.35,1.86),(1.75,1.54),(2.08,1.16),(2.49,.94)]); basso=curva([(-2.49,.30),(-2.0,.21),(1.9,.19),(2.49,.27)])
    B=A.solido(scocca(L,W,alto,basso,p=9,e=7.5,naso=.62,rientro=.075,nz=88,nj=72,fianco=.012)); V=B
    A.pannello(B,[(2.5,.12),(2.5,.36),(2.12,.36),(-2.05,.34),(-2.5,.40),(-2.5,.12)],'x','nero',.004,r=.02)
    A.pannello(B,[(.42,1.13),(1.78,1.12),(1.40,1.52),(1.12,1.72),(.42,1.72)],'x','vetro',.003,r=[.05,.06,.14,.12,.05]); A.linea(B,[(1.28,1.12),(1.10,1.74)],'x',.012)
    A.pannello(B,[(-.80,1.18),(.80,1.18),(.72,1.76),(.60,1.86),(-.60,1.86),(-.72,1.76)],'z','vetro',.0032,[(.6,3.4)],[.08,.08,.08,.1,.1,.08])
    A.pannello(B,[(-.90,.80),(.90,.80),(.86,1.00),(-.86,1.00)],'z','lucido',.003,AV,.06); A.pannello(B,[(-.60,.965),(.60,.965),(.60,.977),(-.60,.977)],'z','faro',.006,AV,.004)
    for q in (-1,1):
        A.pannello(B,[(q*.62,.83),(q*.86,.83),(q*.84,.975),(q*.66,.975)],'z','faro',.006,AV,.035); A.pannello(B,[(q*.62,.44),(q*.80,.44),(q*.80,.455),(q*.62,.455)],'z','freccia',.006,AV,.005)
        A.pannello(B,[(q*.80,.82),(q*.905,.82),(q*.89,1.55),(q*.80,1.55)],'z','lucido',.003,DI,.025); A.pannello(B,[(q*.825,.86),(q*.885,.86),(q*.875,1.51),(q*.825,1.51)],'z','coda',.006,DI,.015)
        A.pannello(B,[(q*.10,1.22),(q*.66,1.22),(q*.63,1.70),(q*.10,1.70)],'z','vetro',.0035,DI,.04)
    A.linea(B,[(0,.42),(0,1.90)],'z',.005,d=DI); A.linea(B,[(-.78,.42),(-.78,1.84)],'z',.004,d=DI); A.linea(B,[(.78,.42),(.78,1.84)],'z',.004,d=DI)
    A.linea(B,[(1.40,1.10),(1.36,.95),(1.02,.42),(.34,.42),(.34,1.80),(1.02,1.80)],'x'); A.linea(B,[(.24,.42),(.24,1.80),(-1.0,1.80),(-1.0,.42),(.24,.42)],'x',d=[(-1.6,-.05)]); A.linea(B,[(.10,1.17),(-2.25,1.17)],'x',.009,d=[(-1.6,-.05)]); A.linea(B,[(.24,1.17),(-2.25,1.17)],'x',.004,d=[(.05,1.6)])
    for z in (.50,): A.pannello(B,[(z-.09,1.00),(z+.09,1.00),(z+.09,1.03),(z-.09,1.03)],'x','lucido',.005,r=.012)
    A.pannello(B,[(.04,.98),(.16,.98),(.16,1.02),(.04,1.02)],'x','lucido',.005,[(-1.6,-.05)],r=.012); A.pannello(B,[(-.66,.28),(.66,.28),(.60,.40),(-.60,.40)],'z','giunto',.004,AV,.03)
    A.targhe(B,.56,.66); A.specchi(1.045,1.20,1.42); taglia(A,B,S); return A,S
# Utilitaria a due cilindri del 2016 (serie 3), forma e misure dalle foto libere di Commons (vedi CREDITS.md) e dalle quote di listino 3,65 x 1,64 x 1,55, passo 2,30: niente fasce sulle fiancate, niente marchi.
# Elaborazione da officina: assetto -35 mm, tetto e specchi neri, labbro e minigonne con filo rosso, alettone, estrattore con doppio scarico, carreggiata +20 mm.
def bicilindrica(elab=True):                  # elab: elaborata; altrimenti com'esce di fabbrica, per traffico e sosta
    A=Auto(); L,W=3.65,1.655; GIU=.035 if elab else 0; S=dict(L=L,W=W,H=1.55-GIU,R=.292,wf=1.075,wr=-1.225,track=.722 if elab else .704); alto=curva([(-1.825,.96),(-1.2,1.0),(0,.99),(.70,1.00),(1.0,1.0),(1.30,.985),(1.56,.930),(1.74,.86),(1.825,.80)]); basso=curva([(-1.825,.235),(-1.5,.18),(-.8,.175),(.7,.175),(1.4,.17),(1.825,.20)])
    B=A.solido(scocca(L,W*.985,alto,basso,p=(4.7,10),e=5.2,naso=.55,rientro=.045,nz=84,nj=72,fianco=.012)); tetto=[(-1.80,.70),(-1.775,1.00),(-1.70,1.32),(-1.62,1.44),(-1.42,1.512),(-.9,1.546),(-.3,1.55),(.08,1.505),(.42,1.335),(.93,1.00),(1.06,.90)]
    V=A.solido(abitacolo(tetto,.70,.778,.585,.15,.135,e=5,nz=76,nj=56))
    # vetri: due porte, il quadrato stondato dietro, montanti neri come sulle foto; giunti delle porte
    A.pannello(V,[(.72,1.005),(.58,1.15),(.34,1.350),(.10,1.445),(-.30,1.47),(-.86,1.46),(-1.00,1.38),(-1.05,1.005)],'x','lucido',.0026,r=[.03,.2,.2,.16,.2,.08,.08,.05])
    A.pannello(V,[(.58,1.03),(.56,1.155),(.32,1.335),(.09,1.422),(-.21,1.445),(-.21,1.03)],'x','vetro',.0045,r=[.03,.1,.2,.16,.04,.03]); A.pannello(V,[(-.35,1.03),(-.35,1.445),(-.82,1.435),(-.93,1.36),(-.96,1.03)],'x','vetro',.0045,r=[.03,.04,.07,.07,.04])
    A.pannello(V,[(-1.11,1.03),(-1.09,1.42),(-1.47,1.385),(-1.60,1.03)],'x','lucido',.0026,r=[.05,.07,.09,.05]); A.pannello(V,[(-1.15,1.055),(-1.135,1.395),(-1.44,1.36),(-1.52,1.055)],'x','vetro',.0045,r=[.05,.07,.09,.06])
    A.pannello(V,[(-.655,.985),(.655,.985),(.565,1.28),(.475,1.480),(-.475,1.480),(-.565,1.28)],'z','vetro',.0045,[(.10,3.4)],[.07,.07,.1,.09,.09,.1]); A.pannello(V,[(-.655,.98),(.655,.98),(.645,1.018),(-.645,1.018)],'z','nero',.006,[(.5,3.4)],.012)
    for q in (-1,1):
        A.scatola((q*.29-.09,1.016,.945),(.20,.005,.008),'nero',.003)
    # tetto nero e alettone
    if elab: A.pannello(V,[(-.60,.05),(.60,.05),(.60,-1.66),(-.60,-1.66)],'y','lucido',.004,[(1.486,3)],[.10,.10,.05,.05]); A.scatola((0,1.480,-1.665),(.475,.013,.105),'lucido',.012,-.13); A.scatola((0,1.464,-1.768),(.15,.007,.006),'coda',.003)
    else: A.scatola((0,1.462,-1.655),(.15,.010,.012),'coda',.004)
    for q in (-1,1) if elab else (): A.scatola((q*.482,1.435,-1.665),(.009,.050,.075),'lucido',.008)
    # muso: bacchetta con tondo centrale, fari quadrati stondati, prese basse
    A.pannello(B,[(-.50,.695),(-.06,.655),(.06,.655),(.50,.695),(.50,.728),(.06,.692),(-.06,.692),(-.50,.728)],'z','nero',.006,AV,.01); A.pannello(B,quadro(0,.675,.052,.050,2),'z','metallo',.010,AV,0); A.pannello(B,quadro(0,.675,.043,.041,2),'z','lucido',.013,AV,0)
    A.pannello(B,[(-.47,.535),(.47,.535),(.425,.235),(-.425,.235)],'z','nero',.005,AV,[.05,.05,.08,.08]); A.pannello(B,[(-.435,.515),(.435,.515),(.395,.257),(-.395,.257)],'z','giunto',.007,AV,[.035,.035,.06,.06])
    for y in (.475,.295): A.pannello(B,[(-.42,y-.004),(.42,y-.004),(.42,y+.004),(-.42,y+.004)],'z','nero',.010,AV,0)
    F=[(1.22,3.4)]
    for q in (-1,1):
        P=lambda l:[(q*x,y) for x,y in l]
        A.pannello(B,P([(.455,.70),(.60,.665),(.755,.695),(.778,.80),(.745,.895),(.62,.918),(.51,.87)]),'z','metallo',.006,F,[.05,.06,.08,.08,.07,.08,.07]); A.pannello(B,P([(.485,.71),(.60,.685),(.735,.71),(.757,.79),(.722,.872),(.625,.892),(.53,.85)]),'z','lucido',.008,F,[.04,.05,.06,.06,.06,.06,.05]); A.pannello(B,quadro(.635,.778,.062,.050,2.6,24,q),'z','faro',.012,F,0); A.pannello(B,quadro(.545,.770,.026,.034,2.4,18,q),'z','metallo',.011,F,0); A.pannello(B,quadro(.726,.790,.010,.030,2.4,16,q),'z','freccia',.011,F,0)
        A.pannello(B,P([(.525,.500),(.735,.518),(.735,.553),(.525,.535)]),'z','faro',.006,F,.013); A.pannello(B,P([(.49,.235),(.75,.255),(.80,.40),(.52,.425)]),'z','nero',.005,F,.045); A.pannello(B,quadro(.605,.335,.036,.036,2,20,q),'z','metallo',.009,F,0); A.pannello(B,quadro(.605,.335,.028,.028,2,20,q),'z','faro',.012,F,0)
    A.linea(B,[(-.56,.905),(-.62,.965),(-.68,1.0)],'z',.003,d=F); A.linea(B,[(.56,.905),(.62,.965),(.68,1.0)],'z',.003,d=F)
    # coda: fanali alti ai lati del lunotto che girano sul fianco, maniglione, paraurti nero, estrattore
    K=[(-3.4,-1.47)]
    A.pannello(V,[(-.565,1.045),(.565,1.045),(.525,1.415),(-.525,1.415)],'z','vetro',.0045,DI,[.06,.06,.07,.07])
    for q in (-1,1):
        P=lambda l:[(q*x,y) for x,y in l]
        A.pannello(V,P([(.605,1.02),(.90,1.02),(.90,1.45),(.555,1.45),(.560,1.35),(.605,1.28),(.605,1.17),(.575,1.10)]),'z','coda',.008,K,[.03,0,0,.04,.03,.04,.04,.03]); A.pannello(V,P([(.655,1.155),(.690,1.125),(.690,1.305),(.640,1.275)]),'z','bianco',.011,K,.02)
        A.pannello(B,P([(.60,.415),(.76,.415),(.76,.475),(.60,.475)]),'z','coda',.009,DI,.02)
    A.pannello(V,[(-.36,.925),(.36,.925),(.36,.965),(-.36,.965)],'z','lucido',.010,DI,.012); A.pannello(V,quadro(0,1.000,.034,.028,2),'z','metallo',.012,DI,0)
    A.pannello(B,[(-.80,.355),(.80,.355),(.80,.545),(-.80,.545)],'z','nero',.006,[(-3.4,-1.60)],.05); elab and A.pannello(B,[(-.46,.16),(.46,.16),(.40,.325),(-.40,.325)],'z','lucido',.007,DI,.03)
    for x in (-.27,-.09,.09,.27) if elab else (): A.scatola((x,.245,-1.765),(.006,.045,.055),'nero',.003)
    for x in (-.062,.062) if elab else (): A.solido(cilz(x,.275,.040,-1.855,-1.68,'metallo')); A.solido(cilz(x,.275,.032,-1.858,-1.79,'giunto'))
    A.linea(B,[(-.66,.56),(-.665,.95)],'z',.004,d=DI); A.linea(B,[(.66,.56),(.665,.95)],'z',.004,d=DI); A.linea(B,[(-.66,.565),(.66,.565)],'z',.004,d=DI)
    # fiancate lisce: solo giunti, maniglie, sportellino, freccia laterale
    A.linea(B,[(.70,1.0),(.665,.70),(.60,.30),(-.27,.30),(-.27,1.0)],'x'); A.linea(B,[(-.27,.30),(-.72,.30),(-.80,.52),(-.99,.74),(-1.06,1.0)],'x'); A.linea(V,[(.76,1.0),(.60,1.19),(.34,1.385),(.10,1.475),(-.88,1.49),(-1.035,1.39),(-1.075,1.0)],'x',.003)
    for z in (-.12,-.86): A.pannello(B,[(z-.075,.885),(z+.075,.885),(z+.075,.925),(z-.075,.925)],'x','lucido',.012,r=.018)
    A.pannello(B,quadro(.86,.76,.030,.013,3),'x','freccia',.006,r=0); A.linea(B,[(-1.32,.78),(-1.18,.78),(-1.18,.92),(-1.32,.92),(-1.32,.78)],'x',.003,d=[(.05,1.6)])
    # labbro, minigonne e filo rosso
    if elab: A.pannello(B,[(1.95,.10),(1.95,.232),(1.48,.232),(1.48,.10)],'x','lucido',.012,[(-1.6,1.6)],0); A.pannello(B,[(1.95,.232),(1.95,.244),(1.48,.244),(1.48,.232)],'x','filo',.011,[(-1.6,1.6)],0)
    for q in (-1,1) if elab else (): A.scatola((q*.780,.215,-.075),(.030,.034,.735),'lucido',.016); A.scatola((q*.811,.217,-.075),(.0016,.005,.70),'filo',.001)
    A.targhe(B,.385,.80); n=len(A.pezzi); A.specchi(.885,1.075,.57)
    for o in A.pezzi[n:]:
        for f in o.data.polygons:
            if f.material_index==ix['vernice']: f.material_index=ix['lucido']
    for o in A.pezzi:
        for v in o.data.vertices: v.co.y-=GIU
    taglia(A,B,S); return A,S
TUTTE={'cittaev':citta,'goccia':goccia,'furgoneev':furgone,'bicilindrica':bicilindrica,'pandatre':lambda:bicilindrica(False)}
STRADA={'pandatre':{'a':11000,'b':3200,'c':700}}
esegui(TUTTE,'elettrici',STRADA)
