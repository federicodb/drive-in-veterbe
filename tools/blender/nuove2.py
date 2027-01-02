# 12 auto uniche modellate pulite in Blender (scocca + abitacolo parametrici, zero TripoSG, zero bozze, zero marchi).
# Riferimento fotografico fronte + retro da inbox/auto/nuove/:
# a112, mini, barchetta, niva, iperviola, microgialla, multipla1, gtjunior, defender, lanciay, alfa145, giulia.
# uso: bl.sh -P nuove2.py -- <cartella_uscita> [nome…] [--foto]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

P_ = lambda q, l: [(q * x, y) for x, y in l]

def gonfia(o, z, R, amp, largo=.17):
    for v in o.data.vertices:
        d = math.hypot(v.co.z - z, v.co.y - R)
        t = min(max((R + .075 + largo - d) / largo, 0), 1)
        k = min(max((abs(v.co.x) - .38) / .22, 0), 1)
        v.co.x += math.copysign(amp * t * t * (3 - 2 * t) * k * k * (3 - 2 * k), v.co.x)

def bombato(o, cz, az, ay, amp, y0):
    for v in o.data.vertices:
        k = min(max((abs(v.co.x) - .38) / .22, 0), 1)
        v.co.x += math.copysign(amp * k * math.exp(-((v.co.y - y0) / ay) ** 2 - ((v.co.z - cz) / az) ** 2), v.co.x)

def infila(o, y0, h, q):
    zc = sum(v.co.z for v in o.data.vertices) / len(o.data.vertices)
    for v in o.data.vertices:
        k = 1 - q * min(max((y0 - v.co.y) / h, 0), 1) ** 1.5
        v.co.x *= k
        v.co.z = zc + (v.co.z - zc) * k

def ovale(A, o, x, y, a, b, mat, off, d=AV, e=2.2, inc=0):
    P = []
    for t in np.linspace(0, 2 * math.pi, 37)[:-1]:
        u, v = a * S_(math.cos(t), e), b * S_(math.sin(t), e)
        P.append((x + u * math.cos(inc) - v * math.sin(inc), y + u * math.sin(inc) + v * math.cos(inc)))
    A.pannello(o, P, 'z', mat, off, d, 0)

def _fari(A, o, x0, x1, y0, y1, mat='faro', d=AV, off=.006, r=.018):
    for q in (-1, 1):
        A.pannello(o, P_(q, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 'z', mat, off, d, r)

# ---------------------------------------------------------------------------
# 1. A112 (foto 10 retro rosso + foto 11 fronte beige): 3.23 x 1.48 x 1.36 m
# ---------------------------------------------------------------------------
def a112():
    A = Auto(); L, W, H = 3.23, 1.48, 1.36
    S = dict(L=L, W=W, H=H, R=.265, wf=.98, wr=-1.06, track=.635)
    alto = curva([(-1.615, .78), (-1.40, .82), (-.70, .835), (.55, .83), (1.10, .80), (1.45, .75), (1.615, .66)])
    basso = curva([(-1.615, .24), (-1.30, .20), (0, .185), (1.30, .195), (1.615, .23)])
    B = A.solido(scocca(L, W * .96, alto, basso, p=(9.0, 8.5), pv=11, e=6.2, naso=.50, rientro=.04, nz=84, nj=72))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .022, .13)
    V = A.solido(abitacolo([
        (-1.54, .78), (-1.46, .95), (-1.28, 1.24), (-1.12, 1.335),
        (-.60, 1.36), (.18, 1.352), (.34, 1.31), (.56, 1.06), (.72, .83), (.76, .79)
    ], .74, .695, .565, .10, .09, e=5.4, nz=72, nj=64))
    infila(V, .86, .12, .14)
    # Vetri: porta ampia + grande vetro posteriore, cornici nere sottili
    A.pannello(V, [(.58, .86), (.34, 1.26), (-1.06, 1.27), (-1.34, .88)], 'x', 'nero', .0026, r=.035)
    A.pannello(V, [(.52, .885), (.33, 1.235), (-.30, 1.24), (-.30, .885)], 'x', 'vetro', .0048, r=.022)
    A.pannello(V, [(-.38, .885), (-.38, 1.24), (-1.03, 1.24), (-1.26, .90)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-.55, .86), (.55, .86), (.49, 1.285), (-.49, 1.285)], 'z', 'vetro', .0048, [(.10, 3.4)], .05)
    A.pannello(V, [(-.53, .89), (.53, .89), (.47, 1.275), (-.47, 1.275)], 'z', 'vetro', .0048, DI, .05)
    # Fronte: calandra nera rettangolare, 2 fari tondi cromati, frecce basse, paraurti nero con rostri
    A.pannello(B, [(-.62, .48), (.62, .48), (.62, .67), (-.62, .67)], 'z', 'nero', .005, AV, .016)
    for y in (.54, .58, .62):
        A.pannello(B, [(-.36, y - .004), (.36, y - .004), (.36, y + .004), (-.36, y + .004)], 'z', 'metallo', .007, AV, .002)
    for q in (-1, 1):
        ovale(A, B, q * .49, .575, .090, .090, 'metallo', .008, AV, 2.0)
        ovale(A, B, q * .49, .575, .076, .076, 'faro', .012, AV, 2.0)
        A.pannello(B, P_(q, [(.44, .41), (.61, .41), (.61, .455), (.44, .455)]), 'z', 'freccia', .007, AV, .008)
        A.scatola((q * .35, .36, 1.625), (.020, .048, .024), 'nero', .006)
    A.scatola((0, .355, 1.595), (.64, .032, .036), 'nero', .010)
    # Retro (foto 10): fanali orizzontali bicolore, portellone netto, paraurti nero con rostri, scarico sx
    DR = [(-3.4, -1.42)]
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.40, .51), (.62, .51), (.62, .62), (.40, .62)]), 'z', 'lucido', .006, DR, .008)
        A.pannello(B, P_(q, [(.41, .52), (.54, .52), (.54, .61), (.41, .61)]), 'z', 'coda', .0095, DR, .006)
        A.pannello(B, P_(q, [(.545, .52), (.61, .52), (.61, .61), (.545, .61)]), 'z', 'freccia', .0095, DR, .006)
        A.scatola((q * .35, .36, -1.605), (.020, .048, .024), 'nero', .006)
    A.scatola((0, .355, -1.595), (.64, .032, .036), 'nero', .010)
    A.linea(B, [(-.46, .82), (-.46, .46), (.46, .46), (.46, .82)], 'z', .004, d=DI)
    A.solido(cilz(-.42, .22, .020, -1.67, -1.52, 'metallo'))
    # Fianco: modanatura nera bassa, linea porta, maniglia cromata
    A.pannello(B, [(.65, .21), (.65, .255), (-.72, .255), (-.72, .21)], 'x', 'nero', .004, r=.008)
    A.linea(B, [(.56, .83), (.56, .27), (-.34, .27), (-.34, .83)], 'x', .0035)
    A.pannello(B, [(-.27, .74), (-.14, .74), (-.14, .765), (-.27, .765)], 'x', 'metallo', .006, r=.008)
    A.targhe(B, .265, .545); A.specchi(.76, .89, .45); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 2. MINI COOPER 3P (foto 12 rosso tetto nero): 3.876 x 1.744 x 1.432 m
# ---------------------------------------------------------------------------
def mini():
    A = Auto(); L, W, H = 3.876, 1.744, 1.432
    S = dict(L=L, W=W, H=H, R=.315, wf=1.24, wr=-1.255, track=.765)
    alto = curva([(-1.938, .89), (-1.70, .96), (-.90, .975), (.60, .965), (1.10, .93), (1.52, .85), (1.80, .74), (1.938, .62)])
    basso = curva([(-1.938, .22), (-1.50, .18), (0, .165), (1.50, .175), (1.938, .21)])
    B = A.solido(scocca(L, W * .945, alto, basso, p=(6.2, 5.6), pv=8.5, e=4.6, naso=.50, rientro=.055, nz=92, nj=76))
    bombato(B, 0, 1.6, .14, .016, .74)
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .042, .18)
    # Tetto piatto flottante nero lucido con montanti tutti neri
    V = A.solido(abitacolo([
        (-1.76, .90), (-1.66, 1.12), (-1.50, 1.36), (-1.34, 1.418),
        (-.60, 1.432), (.22, 1.425), (.38, 1.38), (.68, 1.15), (.92, .96), (.98, .91)
    ], .84, .79, .625, .17, .14, e=4.4, nz=76, nj=68, mat='lucido'))
    infila(V, .98, .16, .18)
    # Vetri avvolgenti su abitacolo nero lucido
    A.pannello(V, [(.70, .99), (.38, 1.335), (-1.32, 1.34), (-1.56, 1.00)], 'x', 'vetro', .0045, r=.035)
    A.pannello(V, [(-.42, .97), (-.42, 1.36), (-.50, 1.36), (-.50, .97)], 'x', 'lucido', .007, r=.005)
    A.pannello(V, [(-.64, .97), (.64, .97), (.56, 1.355), (-.56, 1.355)], 'z', 'vetro', .0048, [(.10, 3.4)], .06)
    A.pannello(V, [(-.61, 1.01), (.61, 1.01), (.54, 1.345), (-.54, 1.345)], 'z', 'vetro', .0048, DI, .06)
    A.scatola((0, 1.385, -1.52), (.48, .015, .13), 'lucido', .010, -.08)
    # Fronte: grande calandra esagonale nera, fari ovali inclinati con anello LED
    G = [(-.46, .27), (.46, .27), (.54, .44), (.44, .62), (-.44, .62), (-.54, .44)]
    A.pannello(B, G, 'z', 'lucido', .005, AV, .04)
    A.pannello(B, [(-.41, .30), (.41, .30), (.48, .44), (.40, .59), (-.40, .59), (-.48, .44)], 'z', 'nero', .008, AV, .035)
    A.pannello(B, [(-.46, .42), (.46, .42), (.46, .49), (-.46, .49)], 'z', 'lucido', .011, AV, .012)
    for q in (-1, 1):
        ovale(A, B, q * .625, .715, .122, .096, 'lucido', .006, AV, 2.2, inc=q * .18)
        ovale(A, B, q * .625, .715, .106, .082, 'faro', .0095, AV, 2.2, inc=q * .18)
        ovale(A, B, q * .625, .715, .078, .058, 'lucido', .0125, AV, 2.2, inc=q * .18)
        ovale(A, B, q * .625, .715, .044, .038, 'faro', .015, AV, 2.2, inc=q * .18)
        ovale(A, B, q * .65, .44, .045, .042, 'nero', .006, AV, 2.0)
        ovale(A, B, q * .65, .44, .028, .026, 'faro', .009, AV, 2.0)
    A.linea(B, [(-.72, .85), (-.46, .66), (.46, .66), (.72, .85)], 'z', .0035, d=AV)
    # Retro: fanali verticali ovali rossi, fascia bassa nera, scarico cromato
    DR = [(-3.4, -1.68)]
    for q in (-1, 1):
        ovale(A, B, q * .645, .74, .086, .132, 'lucido', .006, DR, 3.4)
        ovale(A, B, q * .645, .74, .074, .118, 'coda', .0095, DR, 3.4)
        ovale(A, B, q * .645, .74, .032, .050, 'targa', .0125, DR, 3.2)
    A.pannello(B, [(-.68, .18), (.68, .18), (.62, .32), (-.62, .32)], 'z', 'nero', .005, DI, .035)
    A.linea(B, [(-.52, .94), (-.52, .52), (.52, .52), (.52, .94)], 'z', .004, d=DI)
    A.solido(cilz(.0, .23, .034, -1.97, -1.82, 'metallo'))
    # Fianco: cladding nero basso, porta lunga, maniglia cromata
    A.pannello(B, [(.92, .12), (.92, .25), (-.96, .25), (-.96, .12)], 'x', 'nero', .005, r=.015)
    A.linea(B, [(.78, .96), (.74, .28), (-.45, .28), (-.45, .96)], 'x', .0035)
    A.pannello(B, [(-.38, .82), (-.20, .82), (-.20, .855), (-.38, .855)], 'x', 'metallo', .006, r=.012)
    A.targhe(B, .455, .640); A.specchi(.865, 1.00, .54); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 3. BARCHETTA / ROADSTER ARGENTO (foto 13 scoperta): 4.42 x 1.94 x 1.18 m
# ---------------------------------------------------------------------------
def barchetta():
    A = Auto(); L, W, H = 4.42, 1.94, 1.18
    S = dict(L=L, W=W, H=H, R=.355, wf=1.36, wr=-1.34, track=.845, gomma=1.22)
    alto = curva([(-2.21, .78), (-1.90, .91), (-1.34, .92), (-.20, .86), (.75, .86), (1.36, .88), (1.85, .72), (2.21, .52)])
    basso = curva([(-2.21, .18), (-1.60, .135), (0, .125), (1.60, .13), (2.21, .16)])
    B = A.solido(scocca(L, W * .935, alto, basso, p=(4.4, 4.0), pv=7.0, e=3.6, naso=.42, rientro=.10, nz=96, nj=80, fianco=.08))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .072, .24)
    # Roadster SCOPERTA: solo parabrezza avvolgente basso + doppio cupolino/rollbar dietro i sedili!
    W_par = A.solido(abitacolo([
        (-.08, .82), (.15, 1.12), (.42, 1.08), (.84, .85), (.92, .80)
    ], .76, .76, .58, .28, .12, e=3.4, nz=44, nj=48, mat='vetro'))
    infila(W_par, .86, .12, .16)
    # Vano abitacolo aperto scuro tra parabrezza e rollbar
    A.pannello(B, [(-.68, .58), (.68, .58), (.62, -.72), (-.62, -.72)], 'y', 'nero', .006, [(.72, 1.2)], .12)
    # Due sedili scuri + due gobbe/rollbar aerodinamici in tinta dietro i poggiatesta
    for q in (-1, 1):
        A.scatola((q * .32, .89, -.32), (.17, .14, .14), 'nero', .05, .18)
        R_gob = []
        for i in range(1, 18):
            t = i / 18; z = -.52 - t * 1.18; h = .24 * math.sin(math.pi * (1 - t) ** 1.3)
            r_x = .20 * (1 - .45 * t)
            R_gob.append([(q * (.33 + r_x * math.cos(a)), .84 + max(.02, h * max(0, math.sin(a))), z) for a in np.linspace(0, 2 * math.pi, 24)[:-1]])
        A.solido(anelli(R_gob, 'vernice', 'gob'))
        A.scatola((q * .33, 1.07, -.58), (.11, .09, .022), 'metallo', .018)
    # Fronte: bocca inferiore tripartita nera, scudo triangolare pulito senza stemma, fari a lama LED
    DF = [(1.88, 3.4)]; DR = [(-3.4, -1.95)]
    A.pannello(B, [(-.76, .15), (.76, .15), (.70, .38), (-.70, .38)], 'z', 'nero', .005, DF, .04)
    A.pannello(B, [(-.04, .22), (.04, .22), (.20, .54), (-.20, .54)], 'z', 'metallo', .007, DF, .02)
    A.pannello(B, [(-.025, .25), (.025, .25), (.17, .51), (-.17, .51)], 'z', 'nero', .010, DF, .016)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.40, .56), (.78, .63), (.76, .67), (.38, .60)]), 'z', 'lucido', .006, DF, .010)
        A.pannello(B, P_(q, [(.42, .575), (.76, .64), (.75, .66), (.41, .595)]), 'z', 'faro', .010, DF, .006)
        # Sfogo aerodinamico nero sulla fiancata
        A.pannello(B, [(.88, .32), (.88, .62), (.42, .54), (.52, .28)], 'x', 'nero', .005, r=.03)
    # Retro: fascia LED rossa sottile continua + estrattore aggressivo nero
    A.pannello(B, [(-.80, .68), (.80, .68), (.80, .74), (-.80, .74)], 'z', 'lucido', .006, DR, .012)
    A.pannello(B, [(-.78, .695), (.78, .695), (.78, .725), (-.78, .725)], 'z', 'coda', .010, DR, .006)
    A.pannello(B, [(-.74, .14), (.74, .14), (.66, .38), (-.66, .38)], 'z', 'nero', .005, DR, .04)
    for x in (-.42, -.21, 0, .21, .42):
        A.scatola((x, .23, -2.18), (.008, .07, .075), 'lucido', .004)
    A.targhe(B, .31, .50); A.specchi(.92, .85, .42); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 4. LADA NIVA 4x4 (foto 14 verde oliva): 3.74 x 1.68 x 1.64 m
# ---------------------------------------------------------------------------
def niva():
    A = Auto(); L, W, H = 3.74, 1.68, 1.64
    S = dict(L=L, W=W, H=H, R=.345, wf=1.10, wr=-1.10, track=.725, gomma=1.12)
    alto = curva([(-1.87, .98), (-1.65, 1.03), (-.80, 1.04), (.70, 1.035), (1.35, 1.00), (1.72, .95), (1.87, .82)])
    basso = curva([(-1.87, .34), (-1.45, .29), (0, .28), (1.45, .29), (1.87, .33)])
    B = A.solido(scocca(L, W * .95, alto, basso, p=(8.8, 8.2), pv=10, e=6.0, naso=.64, rientro=.04, nz=84, nj=72))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .032, .16)
    V = A.solido(abitacolo([
        (-1.74, .98), (-1.60, 1.24), (-1.38, 1.54), (-1.22, 1.62),
        (-.60, 1.64), (.25, 1.63), (.42, 1.56), (.66, 1.28), (.86, 1.04), (.92, .99)
    ], .92, .77, .625, .10, .10, e=5.2, nz=72, nj=64))
    infila(V, 1.06, .14, .14)
    # Vetri ampi + prese d'aria nere sul montante C
    A.pannello(V, [(.70, 1.07), (.42, 1.54), (-1.18, 1.55), (-1.46, 1.09)], 'x', 'nero', .0026, r=.035)
    A.pannello(V, [(.64, 1.095), (.40, 1.515), (-.26, 1.52), (-.26, 1.095)], 'x', 'vetro', .0048, r=.022)
    A.pannello(V, [(-.34, 1.095), (-.34, 1.52), (-1.14, 1.52), (-1.38, 1.11)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-1.26, 1.18), (-1.26, 1.38), (-1.38, 1.38), (-1.38, 1.18)], 'x', 'nero', .005, r=.015)
    A.pannello(V, [(-.62, 1.07), (.62, 1.07), (.56, 1.565), (-.56, 1.565)], 'z', 'vetro', .0048, [(.15, 3.4)], .05)
    A.pannello(V, [(-.58, 1.10), (.58, 1.10), (.52, 1.545), (-.52, 1.545)], 'z', 'vetro', .0048, DI, .05)
    # Presa aria sul cofano
    A.pannello(B, [(-.28, 1.18), (.28, 1.18), (.28, 1.00), (-.28, 1.00)], 'y', 'nero', .005, [(.95, 1.3)], .018)
    # Fronte: mascherina nera con listelli, 2 fari tondi + frecce ORIZZONTALI ALTE SOPRA I FARI!
    A.pannello(B, [(-.72, .63), (.72, .63), (.72, .84), (-.72, .84)], 'z', 'nero', .005, AV, .018)
    for y in (.69, .735, .78):
        A.pannello(B, [(-.40, y - .004), (.40, y - .004), (.40, y + .004), (-.40, y + .004)], 'z', 'metallo', .007, AV, .002)
    for q in (-1, 1):
        ovale(A, B, q * .565, .735, .098, .098, 'metallo', .008, AV, 2.0)
        ovale(A, B, q * .565, .735, .084, .084, 'faro', .012, AV, 2.0)
        A.pannello(B, P_(q, [(.45, .865), (.67, .865), (.67, .925), (.45, .925)]), 'z', 'freccia', .009, AV, .010)
        A.pannello(B, P_(q, [(.46, .875), (.55, .875), (.55, .915), (.46, .915)]), 'z', 'faro', .012, AV, .006)
        A.scatola((q * .40, .50, 1.91), (.024, .052, .030), 'nero', .008)
    # Paraurti tubolare alluminio anteriore e posteriore staccati
    DR = [(-3.4, -1.65)]
    A.scatola((0, .495, 1.875), (.72, .038, .042), 'metallo', .012)
    A.scatola((0, .495, -1.875), (.72, .038, .042), 'metallo', .012)
    for q in (-1, 1):
        A.scatola((q * .40, .50, -1.89), (.024, .052, .030), 'nero', .008)
        A.pannello(B, P_(q, [(.42, .68), (.74, .68), (.74, .81), (.42, .81)]), 'z', 'lucido', .006, DR, .010)
        A.pannello(B, P_(q, [(.43, .69), (.62, .69), (.62, .80), (.43, .80)]), 'z', 'coda', .0095, DR, .006)
        A.pannello(B, P_(q, [(.63, .69), (.73, .69), (.73, .80), (.63, .80)]), 'z', 'freccia', .0095, DR, .006)
    A.linea(B, [(-.52, 1.02), (-.52, .60), (.52, .60), (.52, 1.02)], 'z', .004, d=DI)
    A.linea(B, [(.68, 1.03), (.68, .35), (-.32, .35), (-.32, 1.03)], 'x', .0035)
    A.pannello(B, [(-.24, .92), (-.11, .92), (-.11, .95), (-.24, .95)], 'x', 'nero', .006, r=.008)
    A.targhe(B, .41, .69); A.specchi(.86, 1.12, .52); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 5. IPERVIOLA (foto 15, 3 viste complete: ant., profilo, post.): 4.68 x 2.02 x 1.22 m
# ---------------------------------------------------------------------------
def iperviola():
    A = Auto(); L, W, H = 4.68, 2.02, 1.22
    S = dict(L=L, W=W, H=H, R=.355, wf=1.40, wr=-1.35, track=.885, gomma=1.25)
    alto = curva([(-2.34, .84), (-2.00, .94), (-1.35, .95), (-.10, .88), (.90, .86), (1.40, .87), (1.95, .70), (2.34, .48)])
    basso = curva([(-2.34, .17), (-1.70, .125), (0, .115), (1.70, .12), (2.34, .145)])
    B = A.solido(scocca(L, W * .93, alto, basso, p=(4.6, 4.2), pv=7.2, e=3.8, naso=.40, rientro=.10, nz=96, nj=80, fianco=.09))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .075, .25)
    # Cabina a goccia molto arretrata tutta nera lucida
    V = A.solido(abitacolo([
        (-1.72, .90), (-1.25, 1.08), (-.65, 1.20), (-.15, 1.225),
        (.32, 1.19), (.76, 1.02), (1.16, .85), (1.24, .81)
    ], .76, .79, .54, .28, .24, e=3.3, nz=80, nj=68, mat='lucido'))
    infila(V, .90, .15, .20)
    # Vetri fusi nella cabina nera
    A.pannello(V, [(.84, .87), (.34, 1.15), (-.42, 1.16), (-.98, 1.00), (-.85, .87)], 'x', 'vetro', .0045, r=.05)
    A.pannello(V, [(-.64, .84), (.64, .84), (.50, 1.17), (-.50, 1.17)], 'z', 'vetro', .0048, [(.10, 3.4)], .07)
    A.pannello(V, [(-.52, .93), (.52, .93), (.42, 1.17), (-.42, 1.17)], 'z', 'vetro', .0048, DI, .06)
    # Grande presa d'aria obliqua nera nella fiancata (visibile nel profilo della foto 15!)
    A.pannello(B, [(.65, .14), (.65, .30), (-.85, .58), (-.85, .14)], 'x', 'nero', .005, r=.035)
    A.pannello(B, [(.82, .12), (.82, .22), (-.95, .22), (-.95, .12)], 'x', 'lucido', .012, r=.01)
    # Fronte: splitter basso nero, lame LED affilate + firma verticale
    DF = [(1.96, 3.4)]; DR = [(-3.4, -2.05)]
    A.pannello(B, [(-.84, .12), (.84, .12), (.76, .35), (-.76, .35)], 'z', 'nero', .005, DF, .035)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.44, .52), (.84, .59), (.82, .63), (.42, .56)]), 'z', 'faro', .010, DF, .008)
        A.pannello(B, P_(q, [(.75, .28), (.83, .28), (.85, .56), (.78, .56)]), 'z', 'faro', .009, DF, .006)
    # Retro (vista 3 della foto 15): fascia LED continua rossa avvolgente + grande diffusore nero
    A.pannello(B, [(-.84, .68), (.84, .68), (.84, .75), (-.84, .75)], 'z', 'lucido', .006, DR, .012)
    A.pannello(B, [(-.82, .70), (.82, .70), (.82, .73), (-.82, .73)], 'z', 'coda', .010, DR, .006)
    A.pannello(B, [(-.82, .13), (.82, .13), (.74, .42), (-.74, .42)], 'z', 'nero', .005, DR, .04)
    for x in (-.48, -.24, 0, .24, .48):
        A.scatola((x, .23, -2.30), (.009, .085, .080), 'lucido', .004)
    A.targhe(B, .26, .49); A.specchi(.96, .87, .55); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 6. MICROGIALLA (foto 2 concept gialla/bianca): 2.68 x 1.48 x 1.54 m
# ---------------------------------------------------------------------------
def microgialla():
    A = Auto(); L, W, H = 2.68, 1.48, 1.54
    S = dict(L=L, W=W, H=H, R=.260, wf=.88, wr=-.88, track=.635)
    alto = curva([(-1.34, .88), (-1.15, .95), (0, .96), (.80, .94), (1.16, .85), (1.34, .68)])
    basso = curva([(-1.34, .22), (-1.00, .18), (0, .17), (1.00, .18), (1.34, .21)])
    B = A.solido(scocca(L, W * .96, alto, basso, p=(4.8, 4.8), pv=7.5, e=4.2, naso=.52, rientro=.05, nz=84, nj=72))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .024, .13)
    # Padiglione superiore BIANCO con montanti sottili bianchi e grandi vetri panoramici!
    V = A.solido(abitacolo([
        (-1.26, .88), (-1.18, 1.15), (-1.04, 1.45), (-.86, 1.525),
        (-.20, 1.54), (.32, 1.525), (.48, 1.46), (.68, 1.20), (.84, .95), (.88, .90)
    ], .84, .725, .60, .14, .14, e=4.4, nz=72, nj=64, mat='bianco'))
    infila(V, .94, .12, .08)
    # Grandi vetri panoramici con montanti bianchi puliti
    A.pannello(V, [(.68, .99), (.44, 1.45), (-.98, 1.45), (-1.16, 1.00)], 'x', 'vetro', .0048, r=.045)
    A.pannello(V, [(-.24, .97), (-.24, 1.48), (-.31, 1.48), (-.31, .97)], 'x', 'bianco', .007, r=.006)
    A.pannello(V, [(-.57, .98), (.57, .98), (.51, 1.46), (-.51, 1.46)], 'z', 'vetro', .0048, [(.10, 3.4)], .06)
    A.pannello(V, [(-.55, 1.00), (.55, 1.00), (.49, 1.45), (-.49, 1.45)], 'z', 'vetro', .0048, DI, .06)
    # Dettaglio barra/alettoncino bianco sul tetto (foto 2)
    A.scatola((0, 1.545, -.52), (.36, .018, .08), 'bianco', .012)
    # Fronte minimalista tondo: 2 fari tondi puliti + feritoia bassa scura
    for q in (-1, 1):
        ovale(A, B, q * .46, .74, .086, .078, 'lucido', .006, AV, 2.2)
        ovale(A, B, q * .46, .74, .072, .064, 'faro', .010, AV, 2.2)
        ovale(A, B, q * .46, .72, .082, .074, 'lucido', .006, DI, 2.2)
        ovale(A, B, q * .46, .72, .068, .060, 'coda', .010, DI, 2.2)
    A.pannello(B, [(-.42, .24), (.42, .24), (.38, .33), (-.38, .33)], 'z', 'nero', .005, AV, .03)
    A.pannello(B, [(-.42, .24), (.42, .24), (.38, .33), (-.38, .33)], 'z', 'nero', .005, DI, .03)
    A.linea(B, [(.52, .94), (.52, .26), (-.32, .26), (-.32, .94)], 'x', .0035)
    A.targhe(B, .44, .44); A.specchi(.74, 1.01, .48); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 7. MULTIPLA 1a SERIE (foto 3 verde scuro): 3.994 x 1.871 x 1.67 m
# ---------------------------------------------------------------------------
def multipla1():
    A = Auto(); L, W, H = 3.994, 1.871, 1.67
    S = dict(L=L, W=W, H=H, R=.308, wf=1.28, wr=-1.385, track=.825)
    # Corpo inferiore molto largo e bombato
    alto = curva([(-1.997, .96), (-1.75, 1.00), (-.80, 1.00), (.75, .98), (1.30, .86), (1.68, .76), (1.997, .64)])
    basso = curva([(-1.997, .24), (-1.55, .19), (0, .18), (1.55, .19), (1.997, .22)])
    B = A.solido(scocca(L, W * .96, alto, basso, p=(6.4, 5.8), pv=8.5, e=4.6, naso=.52, rientro=.05, nz=92, nj=76))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .036, .17)
    # IL FAMOSO GRADINO / MENSOLA SOTTO-PARABREZZA (in tinta carrozzeria!)
    M = A.solido(abitacolo([
        (.35, .92), (.55, 1.14), (.88, 1.135), (1.08, 1.07), (1.18, .95), (1.22, .85)
    ], .78, .865, .795, .18, .08, e=4.2, nz=48, nj=56, mat='vernice'))
    infila(M, .95, .12, .08)
    # Serra vetrata altissima e quasi verticale sopra il gradino (3 finestrini per lato!)
    V = A.solido(abitacolo([
        (-1.86, .96), (-1.78, 1.28), (-1.62, 1.58), (-1.42, 1.655),
        (-.60, 1.67), (.22, 1.66), (.42, 1.61), (.62, 1.36), (.78, 1.12), (.82, 1.06)
    ], .92, .81, .695, .14, .10, e=5.2, nz=76, nj=68))
    infila(V, 1.06, .14, .14)
    # 3 finestrini laterali enormi
    A.pannello(V, [(.66, 1.06), (.42, 1.58), (-1.48, 1.58), (-1.66, 1.06)], 'x', 'nero', .0028, r=.04)
    A.pannello(V, [(.60, 1.09), (.40, 1.55), (-.14, 1.555), (-.14, 1.09)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-.22, 1.09), (-.22, 1.555), (-.88, 1.555), (-.88, 1.09)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-.96, 1.09), (-.96, 1.55), (-1.44, 1.55), (-1.58, 1.09)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-.70, 1.12), (.70, 1.12), (.63, 1.595), (-.63, 1.595)], 'z', 'vetro', .0048, [(.25, 3.4)], .06)
    A.pannello(V, [(-.68, 1.08), (.68, 1.08), (.61, 1.58), (-.61, 1.58)], 'z', 'vetro', .0048, DI, .06)
    # Fronte: 2 abbaglianti alti sulla MENSOLA + 2 fari tondi bassi + 2 fendinebbia nel paraurti nero!
    for q in (-1, 1):
        ovale(A, M, q * .56, 1.04, .084, .066, 'lucido', .006, [(.75, 3.4)], 2.2)
        ovale(A, M, q * .56, 1.04, .072, .054, 'faro', .010, [(.75, 3.4)], 2.2)
        ovale(A, B, q * .66, .66, .105, .076, 'lucido', .006, AV, 2.2)
        ovale(A, B, q * .66, .66, .090, .062, 'faro', .010, AV, 2.2)
        ovale(A, B, q * .60, .36, .052, .042, 'faro', .009, AV, 2.0)
    A.pannello(B, [(-.42, .56), (.42, .56), (.42, .61), (-.42, .61)], 'z', 'nero', .005, AV, .016)
    A.pannello(B, [(-.82, .22), (.82, .22), (.80, .44), (-.80, .44)], 'z', 'nero', .005, AV, .035)
    # Retro: grandi fanali laterali rossi + paraurti nero
    DR = [(-3.4, -1.78)]
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.56, .60), (.82, .60), (.80, .92), (.60, .92)]), 'z', 'lucido', .006, DR, .025)
        A.pannello(B, P_(q, [(.58, .62), (.80, .62), (.78, .90), (.62, .90)]), 'z', 'coda', .0095, DR, .020)
    A.pannello(B, [(-.82, .22), (.82, .22), (.80, .42), (-.80, .42)], 'z', 'nero', .005, DR, .035)
    A.pannello(B, [(1.02, .24), (1.02, .42), (-1.06, .42), (-1.06, .24)], 'x', 'nero', .005, r=.02)
    A.targhe(B, .35, .64); A.specchi(.94, 1.16, .60); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 8. GT JUNIOR BERTONE (foto 4 fronte + foto 5 retro): 4.08 x 1.58 x 1.315 m
# ---------------------------------------------------------------------------
def gtjunior():
    A = Auto(); L, W, H = 4.08, 1.58, 1.315
    S = dict(L=L, W=W, H=H, R=.298, wf=1.16, wr=-1.19, track=.685)
    # Tre volumi basso e filante: cofano lungo, coda bassa leggermente spiovente
    alto = curva([(-2.04, .70), (-1.75, .80), (-1.20, .845), (.55, .85), (1.20, .83), (1.72, .77), (2.04, .65)])
    basso = curva([(-2.04, .24), (-1.55, .19), (0, .175), (1.55, .185), (2.04, .23)])
    B = A.solido(scocca(L, W * .955, alto, basso, p=(7.2, 6.4), pv=9.5, e=4.6, naso=.48, rientro=.055, nz=92, nj=76))
    bombato(B, 0, 1.8, .14, .015, .68)
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .026, .15)
    V = A.solido(abitacolo([
        (-1.38, .82), (-1.12, 1.04), (-.84, 1.24), (-.58, 1.305),
        (-.08, 1.315), (.28, 1.29), (.48, 1.18), (.76, .94), (.88, .84), (.92, .81)
    ], .77, .715, .565, .16, .18, e=4.0, nz=76, nj=68))
    infila(V, .88, .13, .16)
    # Vetri con cornici cromate sottili (stile Bertone anni '60/'70)
    A.pannello(V, [(.66, .88), (.30, 1.24), (-.64, 1.245), (-1.04, .90)], 'x', 'metallo', .0028, r=.04)
    A.pannello(V, [(.60, .90), (.29, 1.22), (-.26, 1.225), (-.26, .90)], 'x', 'vetro', .005, r=.025)
    A.pannello(V, [(-.32, .90), (-.32, 1.225), (-.62, 1.225), (-.98, .92)], 'x', 'vetro', .005, r=.025)
    A.pannello(V, [(-.58, .88), (.58, .88), (.50, 1.255), (-.50, 1.255)], 'z', 'vetro', .005, [(.10, 3.4)], .06)
    A.pannello(V, [(-.56, .88), (.56, .88), (.48, 1.245), (-.48, 1.245)], 'z', 'vetro', .005, DI, .06)
    # Fronte (foto 4): calandra nera orizzontale con listelli cromati + triangolo pulito + 4 FARI TONDI CROMATI!
    A.pannello(B, [(-.70, .50), (.70, .50), (.70, .68), (-.70, .68)], 'z', 'nero', .005, AV, .016)
    for y in (.54, .59, .64):
        A.pannello(B, [(-.66, y - .004), (.66, y - .004), (.66, y + .004), (-.66, y + .004)], 'z', 'metallo', .007, AV, .002)
    A.pannello(B, [(-.055, .44), (.055, .44), (.11, .69), (-.11, .69)], 'z', 'metallo', .008, AV, .010)
    A.pannello(B, [(-.040, .46), (.040, .46), (.092, .67), (-.092, .67)], 'z', 'nero', .0105, AV, .008)
    for q in (-1, 1):
        # Faro esterno più grande + interno più piccolo
        ovale(A, B, q * .58, .59, .082, .082, 'metallo', .009, AV, 2.0)
        ovale(A, B, q * .58, .59, .070, .070, 'faro', .013, AV, 2.0)
        ovale(A, B, q * .38, .59, .066, .066, 'metallo', .009, AV, 2.0)
        ovale(A, B, q * .38, .59, .055, .055, 'faro', .013, AV, 2.0)
        A.pannello(B, P_(q, [(.46, .42), (.62, .42), (.62, .46), (.46, .46)]), 'z', 'freccia', .008, AV, .008)
        A.scatola((q * .38, .37, 2.06), (.020, .048, .024), 'metallo', .007)
    A.scatola((0, .365, 2.025), (.66, .028, .034), 'metallo', .010)
    # Retro (foto 5!): fanali orizzontali classici con cornice cromata, paraurti cromato con rostri, scarico sx
    DR = [(-3.4, -1.82)]
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.38, .52), (.66, .52), (.66, .63), (.38, .63)]), 'z', 'metallo', .007, DR, .012)
        A.pannello(B, P_(q, [(.395, .535), (.55, .535), (.55, .615), (.395, .615)]), 'z', 'coda', .0105, DR, .008)
        A.pannello(B, P_(q, [(.555, .535), (.645, .535), (.645, .615), (.555, .615)]), 'z', 'freccia', .0105, DR, .008)
        A.scatola((q * .38, .37, -2.04), (.020, .048, .024), 'metallo', .007)
    A.scatola((0, .365, -2.025), (.66, .028, .034), 'metallo', .010)
    A.linea(B, [(-.52, .81), (-.52, .46), (.52, .46), (.52, .81)], 'z', .0038, d=DI)
    A.solido(cilz(-.42, .22, .024, -2.10, -1.94, 'metallo'))
    A.linea(B, [(.62, .85), (.62, .26), (-.34, .26), (-.34, .85)], 'x', .0035)
    A.pannello(B, [(-.26, .76), (-.12, .76), (-.12, .785), (-.26, .785)], 'x', 'metallo', .006, r=.008)
    A.targhe(B, .27, .54); A.specchi(.81, .90, .52); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 9. DEFENDER 110 L663 (foto 6 retro bronzo + foto 7 fronte verde): 4.758 x 2.008 x 1.967 m
# ---------------------------------------------------------------------------
def defender():
    A = Auto(); L, W, H = 4.758, 2.008, 1.967
    S = dict(L=L, W=W, H=H, R=.405, wf=1.52, wr=-1.50, track=.875, gomma=1.18)
    alto = curva([(-2.379, 1.22), (-2.10, 1.26), (-1.00, 1.27), (.90, 1.27), (1.65, 1.24), (2.15, 1.18), (2.379, 1.02)])
    basso = curva([(-2.379, .36), (-1.90, .30), (0, .29), (1.90, .30), (2.379, .35)])
    B = A.solido(scocca(L, W * .95, alto, basso, p=(9.2, 8.6), pv=10.5, e=6.2, naso=.78, rientro=.035, nz=92, nj=76))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .042, .20)
    # Tetto flottante nero lucido (foto 6 & 7) + montanti neri
    V = A.solido(abitacolo([
        (-2.26, 1.22), (-2.20, 1.58), (-2.10, 1.88), (-1.92, 1.95),
        (-.80, 1.967), (.55, 1.955), (.76, 1.88), (.96, 1.56), (1.14, 1.28), (1.18, 1.23)
    ], 1.16, .93, .795, .12, .08, e=5.8, nz=80, nj=68, mat='lucido'))
    infila(V, 1.30, .14, .12)
    # 3 grandi vetri laterali + caratteristico pannello in tinta sul montante C ("signature graphic"!)
    A.pannello(V, [(.94, 1.32), (.74, 1.84), (-2.00, 1.85), (-2.12, 1.32)], 'x', 'vetro', .0048, r=.04)
    A.pannello(V, [(-.04, 1.30), (-.04, 1.87), (-.13, 1.87), (-.13, 1.30)], 'x', 'lucido', .007, r=.005)
    A.pannello(V, [(-1.02, 1.30), (-1.02, 1.87), (-1.42, 1.87), (-1.42, 1.30)], 'x', 'vernice', .0075, r=.022)
    A.pannello(V, [(-.76, 1.32), (.76, 1.32), (.70, 1.86), (-.70, 1.86)], 'z', 'vetro', .0048, [(.20, 3.4)], .06)
    A.pannello(V, [(-.74, 1.32), (.74, 1.32), (.68, 1.84), (-.68, 1.84)], 'z', 'vetro', .0048, DI, .06)
    # Portapacchi nero sul tetto (foto 7!)
    for q in (-1, 1): A.scatola((q * .64, 2.00, -.60), (.028, .026, 1.18), 'nero', .008)
    for z in (-1.65, -1.00, -.30, .35): A.scatola((0, 2.01, z), (.66, .016, .026), 'nero', .006)
    # Fronte (foto 7): fari quadrati incassati con anello LED, paraurti robusto con piastra paracolpi
    A.pannello(B, [(-.86, .84), (.86, .84), (.86, 1.12), (-.86, 1.12)], 'z', 'nero', .005, AV, .025)
    A.pannello(B, [(-.52, .94), (.52, .94), (.52, 1.04), (-.52, 1.04)], 'z', 'metallo', .0075, AV, .015)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.56, .86), (.84, .86), (.84, 1.10), (.56, 1.10)]), 'z', 'lucido', .0075, AV, .022)
        ovale(A, B, q * .70, .98, .092, .086, 'faro', .011, AV, 2.2)
        ovale(A, B, q * .70, .98, .056, .052, 'lucido', .0135, AV, 2.2)
        ovale(A, B, q * .70, .98, .034, .032, 'faro', .0155, AV, 2.2)
    A.pannello(B, [(-.88, .32), (.88, .32), (.88, .62), (-.88, .62)], 'z', 'nero', .005, AV, .03)
    A.pannello(B, [(-.52, .34), (.52, .34), (.46, .56), (-.46, .56)], 'z', 'metallo', .008, AV, .02)
    # Retro (foto 6!): portellone piatto con RUOTA DI SCORTA 3D + doppi fanali quadrati verticali!
    A.solido(cilz(.0, 1.08, .395, -2.62, -2.35, 'nero', 32))
    A.solido(cilz(.0, 1.08, .255, -2.635, -2.345, 'metallo', 28))
    A.solido(cilz(.0, 1.08, .09, -2.645, -2.34, 'lucido', 18))
    DR = [(-3.4, -2.15)]
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.70, .74), (.88, .74), (.88, 1.18), (.70, 1.18)]), 'z', 'lucido', .006, DR, .020)
        A.pannello(B, P_(q, [(.73, .79), (.85, .79), (.85, .94), (.73, .94)]), 'z', 'coda', .010, DR, .012)
        A.pannello(B, P_(q, [(.73, .99), (.85, .99), (.85, 1.14), (.73, 1.14)]), 'z', 'coda', .010, DR, .012)
    A.pannello(B, [(-.88, .32), (.88, .32), (.88, .58), (-.88, .58)], 'z', 'nero', .005, DR, .03)
    # Pedane e cladding laterale nero
    A.pannello(B, [(1.14, .26), (1.14, .44), (-1.14, .44), (-1.14, .26)], 'x', 'nero', .005, r=.02)
    A.targhe(B, .70, .54); A.specchi(1.04, 1.38, .92); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 10. LANCIA Y 1996 (foto 8 fronte bianca + foto 9 retro verde): 3.723 x 1.69 x 1.435 m
# ---------------------------------------------------------------------------
def lanciay():
    A = Auto(); L, W, H = 3.723, 1.69, 1.435
    S = dict(L=L, W=W, H=H, R=.288, wf=1.17, wr=-1.21, track=.735)
    alto = curva([(-1.8615, .86), (-1.60, .95), (-.80, .97), (.55, .94), (1.10, .86), (1.50, .75), (1.8615, .58)])
    basso = curva([(-1.8615, .23), (-1.45, .185), (0, .175), (1.45, .185), (1.8615, .215)])
    B = A.solido(scocca(L, W * .95, alto, basso, p=(5.2, 4.8), pv=8.0, e=4.2, naso=.48, rientro=.07, nz=90, nj=76))
    bombato(B, -.1, 1.5, .13, .016, .74)
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .032, .16)
    V = A.solido(abitacolo([
        (-1.68, .88), (-1.56, 1.08), (-1.34, 1.34), (-1.08, 1.415),
        (-.50, 1.435), (.08, 1.41), (.42, 1.28), (.76, 1.04), (.96, .90), (1.02, .86)
    ], .82, .765, .565, .20, .20, e=3.7, nz=76, nj=68))
    infila(V, .95, .16, .18)
    # Vetri 3 porte morbidi
    A.pannello(V, [(.70, .95), (.38, 1.32), (-.98, 1.34), (-1.34, 1.00)], 'x', 'lucido', .0026, r=.06)
    A.pannello(V, [(.62, .97), (.36, 1.29), (-.34, 1.305), (-.34, .97)], 'x', 'vetro', .0048, r=.035)
    A.pannello(V, [(-.42, .975), (-.42, 1.305), (-.94, 1.31), (-1.26, 1.01)], 'x', 'vetro', .0048, r=.04)
    A.pannello(V, [(-.60, .93), (.60, .93), (.51, 1.355), (-.51, 1.355)], 'z', 'vetro', .0048, [(.10, 3.4)], .07)
    A.pannello(V, [(-.57, .98), (.57, .98), (.49, 1.335), (-.49, 1.335)], 'z', 'vetro', .0048, DI, .07)
    # Fronte (foto 8): calandra cromata trapezoidale verticale (senza stemma), fari morbidi, presa bassa + fendinebbia
    A.pannello(B, [(-.21, .49), (.21, .49), (.26, .70), (-.26, .70)], 'z', 'metallo', .006, AV, .022)
    A.pannello(B, [(-.18, .52), (.18, .52), (.225, .67), (-.225, .67)], 'z', 'nero', .009, AV, .018)
    for x in (-.11, -.04, .04, .11):
        A.pannello(B, [(x - .005, .53), (x + .005, .53), (x + .005, .66), (x - .005, .66)], 'z', 'metallo', .011, AV, .002)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.34, .54), (.70, .57), (.72, .67), (.36, .66)]), 'z', 'faro', .008, AV, .025)
        ovale(A, B, q * .56, .34, .044, .038, 'faro', .008, AV, 2.0)
    A.pannello(B, [(-.64, .22), (.64, .22), (.60, .37), (-.60, .37)], 'z', 'nero', .0045, AV, .03)
    # Retro (foto 9!): caratteristici fanali verticali a goccia agli angoli della coda!
    DR = [(-3.4, -1.62)]
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.55, .62), (.72, .65), (.70, .94), (.57, .90)]), 'z', 'lucido', .006, DR, .028)
        A.pannello(B, P_(q, [(.57, .64), (.70, .67), (.68, .91), (.59, .88)]), 'z', 'coda', .0095, DR, .022)
        A.pannello(B, P_(q, [(.60, .82), (.68, .84), (.67, .90), (.60, .88)]), 'z', 'freccia', .012, DR, .010)
    A.linea(B, [(-.50, .96), (-.50, .50), (.50, .50), (.50, .96)], 'z', .004, d=DR)
    A.pannello(B, [(-.66, .20), (.66, .20), (.62, .30), (-.62, .30)], 'z', 'nero', .0045, DR, .025)
    # Fianco: nervatura ascendente + porta grande
    A.linea(B, [(.90, .64), (-1.45, .84)], 'x', .0025)
    A.linea(B, [(.70, .94), (.68, .26), (-.38, .26), (-.38, .94)], 'x', .0035)
    A.targhe(B, .41, .44); A.specchi(.83, .97, .52); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 11. ALFA 145 (foto 1 rosso a cuneo): 4.093 x 1.712 x 1.427 m
# ---------------------------------------------------------------------------
def alfa145():
    A = Auto(); L, W, H = 4.093, 1.712, 1.427
    S = dict(L=L, W=W, H=H, R=.298, wf=1.25, wr=-1.29, track=.745)
    # Cuneo netto con cofano lungo basso e coda tronca alta!
    alto = curva([(-2.0465, .94), (-1.80, .98), (-.80, .96), (.50, .91), (1.15, .84), (1.65, .74), (2.0465, .56)])
    basso = curva([(-2.0465, .23), (-1.60, .18), (0, .17), (1.60, .18), (2.0465, .21)])
    B = A.solido(scocca(L, W * .95, alto, basso, p=(6.6, 6.0), pv=9.0, e=4.8, naso=.46, rientro=.06, nz=92, nj=76))
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .032, .16)
    V = A.solido(abitacolo([
        (-1.92, .94), (-1.82, 1.20), (-1.68, 1.38), (-1.46, 1.42),
        (-.60, 1.427), (.20, 1.40), (.56, 1.22), (.92, .96), (1.08, .88), (1.14, .85)
    ], .82, .775, .60, .20, .12, e=4.4, nz=76, nj=68))
    infila(V, .95, .15, .16)
    # Famosa linea vetri a gradino della 145 (scende in porta, sale decisa dietro!)
    A.pannello(V, [(.82, .93), (.44, 1.34), (-1.52, 1.36), (-1.72, 1.00)], 'x', 'lucido', .0026, r=.04)
    A.pannello(V, [(.74, .95), (.42, 1.31), (-.28, 1.32), (-.28, .92)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-.36, .95), (-.36, 1.32), (-1.48, 1.33), (-1.64, 1.02)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-.62, .92), (.62, .92), (.53, 1.355), (-.53, 1.355)], 'z', 'vetro', .0048, [(.15, 3.4)], .06)
    A.pannello(V, [(-.60, .98), (.60, .98), (.52, 1.35), (-.52, 1.35)], 'z', 'vetro', .0048, DI, .06)
    # Fronte: scudo triangolare pulito (senza stemma), fari rettangolari sottili, fascia bassa nera
    DF = [(1.78, 3.4)]; DR = [(-3.4, -1.82)]
    A.pannello(B, [(-.04, .38), (.04, .38), (.19, .66), (-.19, .66)], 'z', 'metallo', .007, DF, .016)
    A.pannello(B, [(-.025, .41), (.025, .41), (.16, .63), (-.16, .63)], 'z', 'nero', .010, DF, .012)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.32, .57), (.72, .59), (.71, .675), (.33, .66)]), 'z', 'faro', .008, DF, .014)
        A.pannello(B, P_(q, [(.48, .29), (.64, .29), (.64, .35), (.48, .35)]), 'z', 'faro', .008, DF, .008)
        A.pannello(B, P_(q, [(.42, .74), (.72, .74), (.72, .87), (.42, .87)]), 'z', 'coda', .0085, DR, .015)
    A.pannello(B, [(-.72, .22), (.72, .22), (.70, .37), (-.70, .37)], 'z', 'nero', .0045, DF, .025)
    A.pannello(B, [(-.72, .20), (.72, .20), (.70, .34), (-.70, .34)], 'z', 'nero', .0045, DR, .025)
    A.pannello(B, [(.92, .42), (.92, .47), (-.98, .47), (-.98, .42)], 'x', 'nero', .005, r=.008)
    A.linea(B, [(.76, .91), (.72, .26), (-.35, .26), (-.35, .94)], 'x', .0035)
    A.targhe(B, .32, .54); A.specchi(.85, .95, .64); taglia(A, B, S); return A, S

# ---------------------------------------------------------------------------
# 12. GIULIA 952 (foto 16 images.jpg rosso): 4.643 x 1.86 x 1.436 m
# ---------------------------------------------------------------------------
def giulia():
    A = Auto(); L, W, H = 4.643, 1.86, 1.436
    S = dict(L=L, W=W, H=H, R=.330, wf=1.42, wr=-1.40, track=.815, gomma=1.12)
    # Berlina 3 volumi sportiva: cofano lunghissimo, coda compatta con spalla muscolosa
    alto = curva([(-2.3215, .86), (-2.05, .97), (-1.45, .985), (.55, .97), (1.35, .92), (1.92, .80), (2.3215, .58)])
    basso = curva([(-2.3215, .22), (-1.75, .17), (0, .155), (1.75, .165), (2.3215, .195)])
    B = A.solido(scocca(L, W * .94, alto, basso, p=(5.6, 5.2), pv=8.2, e=4.2, naso=.46, rientro=.075, nz=96, nj=80, fianco=.05))
    bombato(B, -.3, 1.8, .15, .022, .78)
    for z in (S['wf'], S['wr']): gonfia(B, z, S['R'], .048, .20)
    V = A.solido(abitacolo([
        (-1.62, .94), (-1.32, 1.16), (-1.02, 1.34), (-.64, 1.425),
        (-.08, 1.436), (.34, 1.38), (.68, 1.18), (.98, .98), (1.06, .93)
    ], .86, .835, .645, .22, .22, e=3.8, nz=80, nj=72))
    infila(V, .98, .16, .18)
    # 4 porte sportive: 3 finestrini con cornice nera lucida
    A.pannello(V, [(.80, .99), (.34, 1.355), (-.88, 1.35), (-1.28, 1.04)], 'x', 'lucido', .0026, r=.05)
    A.pannello(V, [(.72, 1.01), (.33, 1.33), (-.18, 1.335), (-.18, 1.01)], 'x', 'vetro', .0048, r=.025)
    A.pannello(V, [(-.25, 1.01), (-.25, 1.335), (-.84, 1.325), (-1.18, 1.05)], 'x', 'vetro', .0048, r=.03)
    A.pannello(V, [(-.66, .97), (.66, .97), (.56, 1.375), (-.56, 1.375)], 'z', 'vetro', .0048, [(.15, 3.4)], .07)
    A.pannello(V, [(-.64, .99), (.64, .99), (.54, 1.355), (-.54, 1.355)], 'z', 'vetro', .0048, DI, .07)
    # Fronte: TRILOBO PULITO (scudo centrale + 2 prese laterali nere) + fari affilati LED!
    DF = [(1.98, 3.4)]; DR = [(-3.4, -2.06)]
    A.pannello(B, [(-.045, .27), (.045, .27), (.27, .69), (-.27, .69)], 'z', 'lucido', .007, DF, .022)
    A.pannello(B, [(-.030, .30), (.030, .30), (.24, .66), (-.24, .66)], 'z', 'nero', .010, DF, .018)
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.22, .22), (.74, .24), (.70, .43), (.26, .41)]), 'z', 'nero', .005, DF, .03)
        A.pannello(B, P_(q, [(.38, .58), (.80, .65), (.78, .735), (.40, .665)]), 'z', 'lucido', .0065, DF, .018)
        A.pannello(B, P_(q, [(.40, .60), (.78, .665), (.765, .71), (.415, .645)]), 'z', 'faro', .010, DF, .010)
        # Retro: fanali orizzontali affilati + doppio scarico cromato
        A.pannello(B, P_(q, [(.32, .76), (.80, .78), (.78, .87), (.34, .85)]), 'z', 'lucido', .006, DR, .018)
        A.pannello(B, P_(q, [(.34, .775), (.78, .795), (.765, .855), (.355, .835)]), 'z', 'coda', .010, DR, .012)
        A.solido(cilz(q * .54, .24, .038, -2.35, -2.18, 'metallo'))
    # Lip spoiler nero sul baule + estrattore posteriore nero
    A.scatola((0, .945, -2.15), (.54, .014, .048), 'lucido', .008, .10)
    A.pannello(B, [(-.76, .16), (.76, .16), (.70, .38), (-.70, .38)], 'z', 'nero', .005, DR, .035)
    for x in (-.34, -.17, 0, .17, .34):
        A.scatola((x, .22, -2.30), (.007, .055, .055), 'lucido', .004)
    A.pannello(B, [(1.02, .14), (1.02, .24), (-1.04, .24), (-1.04, .14)], 'x', 'lucido', .005, r=.015)
    A.linea(B, [(.78, .96), (.76, .26), (-.20, .26), (-.20, .96)], 'x', .0035)
    A.linea(B, [(-.20, .96), (-.20, .26), (-1.08, .26), (-1.08, .96)], 'x', .0035)
    A.targhe(B, .36, .66); A.specchi(.94, 1.00, .62); taglia(A, B, S); return A, S

TUTTE = {
    'a112': a112, 'alfa145': alfa145, 'barchetta': barchetta, 'defender': defender,
    'giulia': giulia, 'gtjunior': gtjunior, 'iperviola': iperviola, 'lanciay': lanciay,
    'microgialla': microgialla, 'mini': mini, 'multipla1': multipla1, 'niva': niva,
}
if __name__ == '__main__':
    esegui(TUTTE, 'nuove2', {k: dict(a=90000, b=5200, c=1500) for k in TUTTE})
