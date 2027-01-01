# Piazza San Carluccio, torre di San Biele e ritocchi a piazza delle Erbe. Letto da landmark.py dopo landmark_moderni.py.
# Piante e gronde dalla carta regionale; sedute dall'ortofoto; ordine di porte, finestre, merli ed edera a occhio dalle immagini di ottobre 2025. Luci, quote dei piani e profondità dell'arco di San Biele STIMATE.
SC, SCS, SCC = lin('#978a74'), lin('#857a68'), lin('#a3967e'); ED = ['#3f5729', '#4a6330', '#567038', '#46592c']; LEG = '#3b2c20'
def pianta(p, m, y, d, k, sp=4, alto=1., tinta=None):      # verde del gioco (giardini.js): fogliame vero, stagioni e luce comprese. sp: 3 olivo, 4 cespuglio
    if not hasattr(p, 'verde'): p.verde = []
    q = p.at(m, y, d); p.verde.append([round(q[0], 2), round(q[1], 2), round(q[2], 2), round(k, 2), sp, round(alto, 2), *([int(tinta[1:], 16)] if tinta else [])])
def edera(p, m0, m1, y0, y1, buchi=(), k=.8, d=-.12, seme=1, passo=.75):      # manto d'edera: ciuffi sfalsati, orlo irregolare
    Q_ = random.Random(seme * 31 + int(p.L * 10)); ny = max(1, round((y1 - y0) / passo)); nm = max(1, round((m1 - m0) / passo))
    for j in range(ny):
        for i in range(nm):
            m = m0 + (i + .5 + (j % 2 - .5) * .4 + Q_.uniform(-.15, .15)) * (m1 - m0) / nm; y = y0 + (j + .5 + Q_.uniform(-.2, .2)) * (y1 - y0) / ny
            if any(a - .3 < m < b + .3 and c - .3 < y < e + .3 for a, b, c, e in buchi) or j == ny - 1 and Q_.random() < .3: continue
            q = k * Q_.uniform(.8, 1.2); pianta(p, m, y - .7 * q, d, q, tinta=Q_.choice(ED))
def tavolo(p, m, d, c, sedie=2):
    t = p.terra(m, d); c = lin(c); k = tuple(v * .8 for v in c); p.box(m - .36, m + .36, t + .70, t + .74, d - .36, d + .36, 'portone', c, facce='frsda'); p.box(m - .04, m + .04, t, t + .7, d - .04, d + .04, 'metallo', k, facce='frsd'); p.box(m - .25, m + .25, t, t + .03, d - .25, d + .25, 'metallo', k, facce='frsda', liv=0); p.solido(m - .36, m + .36, t, t + .74, d - .36, d + .36)
    for sg in ((-1, 1) if sedie == 2 else (1,)):
        x = m + sg * .72; p.box(x - .2, x + .2, t + .43, t + .47, d - .2, d + .2, 'portone', c, facce='frsdab', liv=0); b = x + sg * .19; p.box(b - .02, b + .02, t + .47, t + .88, d - .2, d + .2, 'portone', c, facce='frsda', liv=0)
        for a in (-1, 1):
            for e in (-1, 1): p.box(x + a * .17 - .018, x + a * .17 + .018, t, t + .43, d + e * .17 - .018, d + e * .17 + .018, 'portone', k, facce='frsd', liv=0)
def pietra(nome, a, b, top, ops, tinta=SC, m0=0., m1=None, y1=None):
    p = Pezzo(nome, a, b, '#978a74'); R = random.Random(len(nome) * 13 + int(p.L)); p.parete(m0, p.L if m1 is None else m1, giu(p), top, 'conci', tinta, ops); [p.apri(o, R, SCS, 'conci') for o in ops]; return p
# ---- chiesa di San Salvatore: portale col timpano, finestrone a sinistra, edera a destra, mattoni e coppi in alto
G0 = .62; p = pietra('SalF', (-214.8, 339.5), (-218.6, 348.9), 11.0, [ap(2.6, 1.75, 5.0, 8.3, cor='semplice', l=.2, grata=1, telaio='#5b554c'), ap(5.5, 1.55, G0 + .12, 3.25, 'p', cor='semplice', l=.3, dav=0, legno='#2e241c', inc=.4)])
p.cornice(4.15, 6.85, 3.62, .26, .34, SCC); p.timpano(5.5, 1.45, 3.9, .75, .32, SCC, False); p.box(4.35, 6.65, G0 - .4, G0 + .12, 0, .5, 'pietra', PEPC, facce='fsda'); p.box(1.5, 3.7, 8.55, 8.9, 0, .05, 'mattone', lin('#9a6a50'), facce='fsdab', liv=0)
p.ghiera(ap(5.5, .5, 6.1, 6.1, r=.25), .16, 0, .05, SCC); p.gronda(11.15, .4, '#8f8570', '#9c6a4c', travetti=False); zoccolo(p, .35, .06, SCS); edera(p, 7.35, 9.5, 1.0, 9.6, seme=3)
for i, (m, d) in enumerate(((1.2, 1.5), (3.3, 1.7), (7.6, 1.8), (9.4, 1.9))): tavolo(p, m, d, '#8a6238')
# ---- casetta bassa col portone ad arco, terrazzino e tetto di coppi
p = pietra('ArcF', (-219.3, 350.7), (-216.6, 352.2), 4.7, [ap(1.55, 1.9, G0 - .3, 2.1, 'p', r=.95, dav=0, legno='#2a2019', inc=.45)]); o = ap(1.55, 1.9, G0 - .3, 2.1, r=.95); p.ghiera(o, .32, 0, .06, SCC, chiave=True); p.parete(0, p.L, 4.7, 7.8, 'conci', SCS, [w := ap(1.5, .8, 5.35, 6.5, telaio='#4a3626')]); p.apri(w, random.Random(4), SCS, 'conci')
p.quad([(-.3, 4.55, .75), (p.L + .1, 4.55, .75), (p.L + .1, 5.05, 0), (-.3, 5.05, 0)], (0, 1, .6), 'coppi', lin('#9c6a4c'), (p.L, .9)); p.gronda(7.95, .45, '#5d4736', '#9c6a4c')
p = pietra('ArcO', (-216.3, 353.0), (-217.4, 355.2), 7.8, [ap(1.3, .8, 5.2, 6.4, telaio='#4a3626')]); p.gronda(7.95, .45, '#5d4736', '#9c6a4c'); p.box(1.95, 2.13, 3.0, 3.35, .15, .33, 'metallo', FERRO, liv=0)
# ---- casa con la porta rialzata: scala di pietra coi parapetti, lunetta, panca
p = pietra('ScaF', (-217.4, 355.2), (-221.4, 364.6), 9.4, [ap(1.25, 1.5, G0 + .7, G0 + .72, r=.75, k='f', cor='semplice', l=.18, dav=0, telaio='#4a3626'), ap(4.0, 1.05, G0 + 1.55, G0 + 3.75, 'p', cor='semplice', l=.16, dav=0, legno='#3a261b'), ap(7.9, .6, 3.0, 3.8, cor='semplice', l=.1, telaio='#4a3626'), ap(3.7, 1.05, 6.0, 7.5, cor='semplice', l=.13, telaio='#5a3d2a', scuri='#5b4030', mossi=0), ap(7.4, 1.05, 6.0, 7.5, cor='semplice', l=.13, telaio='#5a3d2a', scuri='#5b4030', mossi=0)])
p.box(3.2, 4.85, G0 - .5, G0 + 1.55, 0, 1.25, 'conci', SCS, facce='fsda'); p.solido(3.2, 4.85, G0 - .5, G0 + 1.55, 0, 1.25)
for i in range(8): y = G0 + 1.55 - (i + 1) * .172; x = 4.85 + i * .3; p.box(x, x + .3, G0 - .5, y, 0, 1.25, 'pietra', PEPC, facce='fda'); p.solido(x, x + .3, G0 - .5, y, 0, 1.25)
for i in range(6): x = 3.05 + i * .75 - (.0 if i else .0); y = G0 + 2.45 - max(0, i - 2) * .43; p.box(x, x + .75, G0 - .5, y, 1.25, 1.47, 'conci', SCC, facce='frsda')
p.solido(3.05, 7.4, G0 - .5, G0 + 1.4, 1.25, 1.47); p.box(3.0, 3.2, G0 - .5, G0 + 2.45, 0, 1.47, 'conci', SCC, facce='frsda')
p.box(8.3, 9.9, G0 - .3, G0 + .48, .05, .55, 'pietra', PEP, facce='fsda'); p.solido(8.3, 9.9, G0 - .3, G0 + .48, .05, .55); p.gronda(9.55, .6, '#5d4736', '#9c6a4c'); p.pluviale(9.95, 9.3); zoccolo(p, .3, .05, SCS)
# ---- Fontana medievale di Piazza San Carluccio (XIII sec., peperino): vasca rettangolare addossata alla scalinata, bocca di leone, cannella e stemmi araldici
tf = p.terra(6.1, 1.9); f0, f1, fd0, fd1 = 5.15, 7.15, 1.47, 2.38
p.box(f0 - .08, f1 + .08, tf - .25, tf + .12, fd0, fd1 + .08, 'pietra', PEPS, facce='fsda')                        # gradino di base in peperino
p.box(f0, f1, tf + .12, tf + .86, fd1 - .14, fd1, 'conci', PEP, facce='frsda')                                      # parete frontale della vasca
p.box(f0, f0 + .14, tf + .12, tf + .86, fd0, fd1 - .14, 'conci', PEP, facce='fsda')                                 # fianco sinistro
p.box(f1 - .14, f1, tf + .12, tf + .86, fd0, fd1 - .14, 'conci', PEP, facce='fda')                                  # fianco destro
p.box(f0 - .03, f1 + .03, tf + .86, tf + .94, fd0, fd1 + .03, 'pietra', PEPC, facce='frsdab')                       # orlo superiore modanato
p.quad([(f0 + .14, tf + .76, fd0), (f1 - .14, tf + .76, fd0), (f1 - .14, tf + .76, fd1 - .14), (f0 + .14, tf + .76, fd1 - .14)], (0, 1, 0), 'specchio', lin('#24333a'), (1.7, .8))
for sm in (5.55, 6.15, 6.75):                                                                                       # 3 stemmi araldici scolpiti sulla fronte (Gatti / Anguillara)
    p.box(sm - .15, sm + .15, tf + .36, tf + .70, fd1, fd1 + .045, 'pietra', PEPC, facce='fsdab', liv=0)
    p.box(sm - .10, sm + .10, tf + .30, tf + .36, fd1, fd1 + .04, 'pietra', PEPC, facce='fsdb', liv=0)
p.box(5.78, 6.52, tf + .94, tf + 1.62, fd0 - .02, fd0 + .14, 'pietra', PEP, facce='fsda')                           # schienale in peperino addossato al parapetto
p.box(5.98, 6.32, tf + 1.18, tf + 1.48, fd0 + .14, fd0 + .24, 'pietra', PEPC, facce='fsdab', liv=0)                 # protome / bocca di leone scolpita
p.box(6.12, 6.18, tf + 1.24, tf + 1.30, fd0 + .24, fd0 + .44, 'metallo', FERRO, facce='frsdab', liv=0)              # cannella in ferro
p.solido(f0 - .08, f1 + .08, tf - .2, tf + .94, fd0, fd1 + .08)
# ---- lato sud: muro coperto d'edera col passaggio ad arco, casa bassa di pietra
GS_ = .8; p = Pezzo('EdeM', (-235.1, 363.1), (-242.6, 362.1), '#857a68', fronte=False); o = ap(3.6, 2.7, GS_ - .2, 2.7, 'n', r=.75, dav=0, inc=.5); p.parete(0, p.L, giu(p), 4.5, 'conci', SCS, [o]); p.apri(o, random.Random(2), SCS, 'conci'); p.box(0, p.L, giu(p), 4.5, -.5, 0, 'conci', SCS, facce='rsda'); p.solido(0, p.L, GS_ - 1, 4.5, -.5, .05)
edera(p, .2, p.L - .1, 1.0, 5.1, [(2.25, 4.95, 0, 3.1)], k=2.0, seme=5); pianta(p, 6.9, 1.6, -1.4, 2.3, tinta='#3f5729'); pianta(p, 6.6, 3.6, -1.6, 2.0, tinta='#4a6330'); pianta(p, 7.1, 5.0, -1.4, 1.5, tinta='#46592c')
p = pietra('EdeP', (-225.7, 367.6), (-235.0, 363.6), 5.8, [ap(2.6, 1.0, 2.0, 3.4, telaio='#4a3626', grata=1), ap(6.2, 1.1, .35, 2.5, 'p', dav=0, legno=LEG)], SCS); edera(p, .4, p.L, 3.9, 6.5, seme=6)
# ---- casa a capanna: finestrone con la grata, finestra ad arco, porta ad arco, comignolo
p = pietra('CapF', (-242.3, 354.9), (-241.0, 344.8), 8.1, [ap(5.6, 1.1, 6.2, 8.0, cor='semplice', l=.12, grata=1, telaio='#4a3626'), ap(7.9, 1.5, 3.4, 4.7, r=.5, cor='semplice', l=.24, telaio='#5a3d2a', tc=lin('#a07a5c')), ap(1.7, 1.15, .6, 2.55, 'p', r=.57, cor='semplice', l=.2, dav=0, legno=LEG), ap(7.6, 1.1, 1.0, 1.65, cor='semplice', l=.1, grata=1, k='n', dav=0)])
L = p.L; PK = 10.1; p.quad([(0, 8.1, 0), (L, 8.1, 0), (L * .55, PK, 0), (L * .55, PK, 0)], (0, 0, 1), 'conci', SC, (L, 2), [(1, 38.1), (L + 1, 38.1), (L * .55 + 1, 38.1 + PK - 8.1), (L * .55 + 1, 38.1 + PK - 8.1)])
for a, b, n in (((-.4, 7.98), (L * .55, PK + .14), (-.35, 1, 0)), ((L + .45, 7.95), (L * .55, PK + .14), (.42, 1, 0))):
    w = math.dist(a, b); p.quad([(a[0], a[1], .4), (b[0], b[1], .4), (b[0], b[1], -6), (a[0], a[1], -6)], n, 'coppi', lin('#9c6a4c'), (6.4, w), [(0, 0), (0, w), (6.4, w), (6.4, 0)]); p.quad([(a[0], a[1] - .16, .4), (b[0], b[1] - .16, .4), (b[0], b[1], .4), (a[0], a[1], .4)], (0, 0, 1), 'cemento', lin('#6b5442')); p.quad([(a[0], a[1] - .16, .4), (b[0], b[1] - .16, .4), (b[0], b[1] - .16, 0), (a[0], a[1] - .16, 0)], (0, -1, 0), 'cemento', lin('#5a4533'), liv=0)
p.box(1.6, 2.3, 8.0, 10.2, -2.2, -1.6, 'mattone', lin('#9a6a50')); p.box(1.5, 2.4, 10.2, 10.32, -2.3, -1.5, 'pietra', PEP); p.box(2.7, 2.9, 2.7, 3.05, .12, .3, 'metallo', FERRO, liv=0); p.box(3.1, 3.7, 3.0, 3.35, 0, .03, 'cemento', lin('#d9d4c8'), facce='fsda', liv=0); p.pluviale(.3, 7.9); zoccolo(p, .35, .05, SCS); edera(p, 8.9, 10.2, 1.4, 5.8, seme=7)
# ---- muro merlato di via Macel Maggiore: merli a coda di rondine, orli di cotto, cancello di ferro
p = Pezzo('MerM', (-241.0, 344.8), (-239.7, 331.8), '#978a74', fronte=False); GM = 1.0; o = ap(7.2, 2.1, GM - .1, 2.75, 'n', r=.35, dav=0, inc=.45); TM = 4.6; p.parete(0, p.L, giu(p), TM, 'conci', SC, [o]); p.apri(o, random.Random(2), SCS, 'conci'); p.box(0, p.L, giu(p), TM, -.55, 0, 'conci', SC, facce='rsda'); p.box(0, p.L, TM - .02, TM + .08, -.6, .05, 'mattone', lin('#9a6a50'), facce='frab')
for i in range(17): x = 6.15 + 2.1 * i / 16; p.box(x - .014, x + .014, GM - .1, 2.95, -.12, -.09, 'metallo', FERRO, facce='fsd', liv=0)
for y in (1.2, 1.8, 2.4, 2.75): p.box(6.15, 8.25, y - .02, y + .02, -.12, -.09, 'metallo', FERRO, facce='fab', liv=0)
p.solido(0, p.L, GM - 1.5, 6.2, -.55, 0); n = 8; W = p.L / n
for i in range(n):
    c = (i + .5) * W; h = .5 * W * .66; y0, y1 = TM + .08, TM + 1.0; pt = [(c - h, y1 + .62), (c - h * .55, y1 + .2), (c, y1), (c + h * .55, y1 + .2), (c + h, y1 + .62)]
    for sd, nn in ((0, 1), (-.5, -1)):
        for (xa, ya), (xb, yb) in zip(pt, pt[1:]): p.quad([(xa, y0, sd), (xb, y0, sd), (xb, yb, sd), (xa, ya, sd)], (0, 0, nn), 'conci', SC, (xb - xa, ya - y0), [(xa + 1, y0 + 30), (xb + 1, y0 + 30), (xb + 1, yb + 30), (xa + 1, ya + 30)])
    for (xa, ya), (xb, yb) in zip(pt, pt[1:]): p.quad([(xa, ya, .04), (xb, yb, .04), (xb, yb, -.54), (xa, ya, -.54)], (ya - yb, abs(xb - xa), 0), 'mattone', lin('#9a6a50'), (.4, .58))
    for x, s_ in ((c - h, -1), (c + h, 1)): p.quad([(x, y0, 0), (x, y0, -.5), (x, y1 + .62, -.5), (x, y1 + .62, 0)], (s_, 0, 0), 'conci', SCS, (.5, 1.5))
edera(p, .1, 5.7, 1.2, 4.6, seme=8); edera(p, 8.7, p.L, 1.0, 4.8, seme=9); edera(p, 5.6, 8.8, 3.3, 5.0, seme=10)
# ---- spigolo coperto d'edera alta e tavolini bianchi
p = Pezzo('EdeA', (-230.1, 325.0), (-230.35, 336.9), None, fronte=False); edera(p, 1.5, p.L, 1.1, 6.6, seme=11)
p = Pezzo('EdeB', (-230.3, 336.9), (-215.7, 336.0), None, fronte=False); edera(p, .1, 3.0, 1.1, 6.4, seme=12); tavolo(p, 1.6, 1.7, '#e8e6df'); tavolo(p, 4.0, 1.6, '#e8e6df')
# ---- sedute a ciottolo (stondate ad alta definizione) e vaso con l'ulivo (posizioni dall'ortofoto)
p = Pezzo('Ciot', (-226.7, 344.5), (-225.7, 344.5), None, fronte=False); CI = lin('#8f8c86')
def prof_ciottolo(r, h=.50, n=14):
    # profilo ellittico stondato e levigato (14 anelli verticali invece di 6: zero spigoli low-poly)
    out = []
    for k in range(n + 1):
        a = -math.pi * .36 + (math.pi * .86) * (k / n)
        rk = max(.001, r * math.cos(a))
        hk = (math.sin(a) - math.sin(-math.pi * .36)) / (1.0 - math.sin(-math.pi * .36)) * h
        out.append((rk, hk))
    return out
for i, (x, z, r) in enumerate(((-226.7, 344.5, 1.0), (-224.0, 347.0, .9), (-224.4, 349.6, .85), (-225.6, 352.3, .95), (-228.7, 353.2, .9))):
    m, d = x + 226.7, z - 344.5; t = suolo(x, z); a = i * 1.3; p.tornio(m, d, t - .04, prof_ciottolo(r, .50, 14), CI, 36, forma=lambda q, a=a: 1 + .13 * math.cos(2 * (q - a)) + .04 * math.cos(q - a)); p.solido(m - r * .8, m + r * .8, t - .2, t + .46, d - r * .8, d + r * .8)
x, z = -230.3, 347.3; m, d, t = x + 226.7, z - 344.5, suolo(x, z)
p.tornio(m, d, t - .04, [(.62, 0), (.78, .05), (.94, .12), (1.06, .22), (1.12, .34), (1.10, .46), (1.02, .56), (.88, .64), (.74, .66), (.64, .61), (.60, .50)], CI, 36)
p.tornio(m, d, t + .44, [(.62, 0), (.001, .03)], lin('#4a3a2a'), 24, 'cemento'); p.solido(m - .95, m + .95, t - .2, t + .64, d - .95, d + .95)
pianta(p, m, t + .42, d, 1.25, 3)
# ================= TORRE DI SAN BIELE: due fronti di pietra perfettamente coassiali, volta continua senza fessure e spalle piene
SB, SBS = lin('#8f8779'), lin('#756e62'); SOF = 28.95
def biele(nome, a, b, c, top, prof, D=.06):
    p = Pezzo(nome, a, b, '#8f8779'); g = giu(p) - .6; o = ap(c, 5.5, g, SOF - 1.55, r=1.55); p.parete(0, p.L, g, top, 'conci', SB, [o], d=D); G = ap(c, 5.5, g, SOF - 1.55, r=1.55)
    p.ghiera(G, .52, D, .10, lin('#a39a88'), n=17)
    # spalle interne piene chiuse fino a metà volta (nessun buco laterale)
    for x0, x1 in ((0, c - 2.75), (c + 2.75, p.L)):
        p.box(x0, x1, g, SOF + .2, -prof, D, 'conci', SBS, facce='frsd')
        p.solido(x0, x1, g, SOF, -prof, D)
    N = 14; P = [(c - 2.75 * math.cos(math.pi * i / N), SOF - 1.55 + 1.55 * math.sin(math.pi * i / N)) for i in range(N + 1)]
    for i, ((xa, ya), (xb, yb)) in enumerate(zip(P, P[1:])):
        am = math.pi * (i + .5) / N; w = math.hypot(xb - xa, yb - ya)
        p.quad([(xa, ya, D), (xb, yb, D), (xb, yb, -prof), (xa, ya, -prof)], (math.cos(am), -math.sin(am), 0), 'mattone' if .15 < i / N < .85 else 'conci', lin('#8a6a55') if .15 < i / N < .85 else SBS, (w, prof), [(i * w, 0), ((i + 1) * w, 0), ((i + 1) * w, prof), (i * w, prof)])
    zoccolo(p, .5, D + .08, SBS, 0, c - 2.78); zoccolo(p, .5, D + .08, SBS, c + 2.78, p.L); return p
# Centri coassiali rispetto all'asse stradale: pO.L=9.89 (c=5.25), pE.L=9.53 (c=9.53-5.15=4.38), prof=3.65 (3.65+3.65=7.30 chiude l'intera profondità senza fessure)
p = biele('BieO', (375.3, 750.6), (370.6, 759.3), 5.25, 49.2, 3.65, .06); p.box(4.9, 5.35, 36.2, 37.6, .02, .07, 'metallo', (.02, .02, .02), facce='f'); p.box(5.0, 5.3, 42.5, 43.6, .02, .07, 'metallo', (.02, .02, .02), facce='f')
p = biele('BieE', (376.9, 762.5), (381.4, 754.1), 4.38, 39.7, 3.65, .06); p.box(0, p.L, 39.5, 39.75, -3.5, .12, 'conci', SBS, facce='fsda'); p.box(4.6, 5.0, 34.6, 35.9, .02, .07, 'metallo', (.02, .02, .02), facce='f')
for nome, a, b in (('BieS', (370.6, 759.3), (376.9, 762.5)), ('BieN', (381.4, 754.1), (375.3, 750.6))): p = Pezzo(nome, a, b, '#8f8779'); p.parete(0, p.L, giu(p) - .6, 49.2, 'conci', SB, d=.06)
# ================= PIAZZA DELLE ERBE: palazzo d'angolo di via Roma (vetrine incorniciate di pietra; piani alti STIMATI) e tavolini al posto della ringhiera
p = Pezzo('ErbR', (-103.0, 10.8), (-90.2, -5.2), '#d79a63'); g = giu(p); R = random.Random(8); m = p.muro; VT = lin('#b5a88f'); ops = [ap(x, 3.0, g, .15, 'v', cor='semplice', l=.26, dav=0, tc=VT, inc=.2) for x in (2.6, 7.4, 17.4)] + [ap(12.5, 1.7, g, -.2, 'p', r=.6, cor='semplice', l=.26, dav=0, tc=VT)]; up = [ap(x, 1.15, y, y + h, cor='pia' if y < 3 else 'semplice', scuri='#8c8f86', l=.13, tc=VT) for x in (2.6, 7.4, 12.5, 17.4) for y, h in ((2.2, 2.2), (6.2, 1.8))]
p.parete(0, p.L, g, 10.2, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.cornice(0, p.L, 1.15, .24, .13, VT, giro=False); p.gronda(10.35, .8, '#7a5238'); p.pluviale(p.L - .25, 10.1); p.box(p.L - .5, p.L, g, 1.15, 0, .07, 'pietra', VT, facce='fsd'); zoccolo(p, .4, .05, VT)
p = Pezzo('ErbT', (-83.3, 11.0), (-81.6, 6.6), None, fronte=False); BO = [(-83.2, 10.6), (-82.6, 8.6), (-81.7, 6.6), (-80.2, 5.1), (-78.7, 3.6), (-77.2, 2.6), (-75.2, 3.1)]; loc = lambda x, z: ((x - p.a[0]) * p.u[0] + (z - p.a[1]) * p.u[1], (x - p.a[0]) * p.n[0] + (z - p.a[1]) * p.n[1])
for i, (x, z) in enumerate(BO):
    m, d = loc(x, z); t = suolo(x, z); p.box(m - .42, m + .42, t, t + .55, d - .2, d + .2, 'metallo', (.03, .03, .032), facce='frsda'); p.solido(m - .42, m + .42, t, t + .8, d - .2, d + .2)
    for a in (-.25, .22): pianta(p, m + a, t + .42, d, .34, 4, 1.1)
for x, z in ((-81.2, 9.2), (-79.6, 7.0), (-77.8, 5.0), (-78.6, 9.6), (-76.6, 7.3)): tavolo(p, *loc(x, z), '#2b2a29')
for x, z in ((-80.3, 8.2), (-77.0, 5.9)):         # ombrelloni chiusi
    m, d = loc(x, z); t = suolo(x, z); p.box(m - .3, m + .3, t, t + .1, d - .3, d + .3, 'cemento', lin('#55524c'), facce='frsda'); p.tornio(m, d, t, [(.03, .1), (.03, 1.3)], (.05, .05, .05), 6, 'metallo'); p.tornio(m, d, t + 1.25, [(.05, 0), (.2, .12), (.17, .9), (.1, 1.6), (.02, 1.85)], lin('#6b5d50'), 10, 'cemento')
