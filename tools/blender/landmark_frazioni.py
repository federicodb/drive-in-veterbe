# Luoghi simbolo delle frazioni, lette da landmark.py dopo landmark_luoghi.py: basilica e campanile della Quercia, palazzine e fontane di Villa Lante a Bagnaia.
# Piante dalla carta regionale e da OpenStreetMap (vasche); proporzioni dei fronti a occhio dalle foto di Wikimedia Commons elencate in CREDITS.md; spessori, livello dell'acqua e disegno delle statue STIMATI.
PQ, PQS, PQC = lin('#8d8272'), lin('#756b5e'), lin('#a39a8a'); NERO = (.012, .012, .014); BIANCO, AZZ = lin('#dcd8cc'), lin('#6f97c4'); ACQUA = (.02, .045, .04)
def disco(p, m, y, r, d, tipo, tinta, r0=0., n=28, a0=0., a1=math.tau, liv=None):      # tondo o corona sul muro; mezzo tondo con a1 = pi
    for i in range(n):
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; P = lambda k, t: (m + k * math.cos(t), y + k * math.sin(t), d)
        p.quad([P(r, a), P(r, b), P(r0, b), P(r0, a)] if r0 else [P(r, a), P(r, b), (m, y, d), (m, y, d)], (0, 0, 1), tipo, tinta, (.4, .4), liv=liv)
def corona(p, m, y, r0, r1, d0, d1, tinta, n=28, a0=0., a1=math.tau):       # cornice tonda in rilievo
    disco(p, m, y, r1, d1, 'pietra', tinta, r0, n, a0, a1)
    for i in range(n):
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; c = (a + b) / 2
        for r, s_ in ((r1, 1), (r0, -1)): p.quad([(m + r * math.cos(a), y + r * math.sin(a), d0), (m + r * math.cos(b), y + r * math.sin(b), d0), (m + r * math.cos(b), y + r * math.sin(b), d1), (m + r * math.cos(a), y + r * math.sin(a), d1)], (s_ * math.cos(c), s_ * math.sin(c), 0), 'pietra', tinta, liv=0)
def colonna(p, m, d, y0, y1, r, tc):              # base, fusto rastremato, capitello a foglie semplificato
    p.box(m - r * 1.6, m + r * 1.6, y0 - .5, y0 + r * 1.9, d - r * 1.6, d + r * 1.6, 'pietra', tc, facce='frsda'); h = y1 - y0; a = r * 1.9
    p.tornio(m, d, y0, [(r * 1.45, a), (r * 1.45, a + r * .4), (r * 1.1, a + r * .8), (r, a + r), (r * .84, h - r * 3), (r * .95, h - r * 2.9), (r * .9, h - r * 2.6), (r * 1.15, h - r * 1.7), (r * 1.05, h - r * 1.6), (r * 1.5, h - r * .4)], tc, 14)
    p.box(m - r * 1.5, m + r * 1.5, y1 - r * .4, y1, d - r * 1.5, d + r * 1.5, 'pietra', tc, facce='frsdab')
def lesena(p, m, w, y0, y1, d, sp, tc):           # paraste con base e capitello
    p.box(m - w / 2, m + w / 2, y0, y1, d, d + sp, 'pietra', tc, facce='fsd'); p.box(m - w * .6, m + w * .6, y0, y0 + w * .45, d, d + sp * 1.5, 'pietra', tc, facce='fsda')
    for a, b, k in ((.95, .85, 1.06), (.85, .3, 1.14), (.3, 0, 1.36)): p.box(m - w * k / 2, m + w * k / 2, y1 - w * a, y1 - w * b, d, d + sp * (1 + (k - 1) * 3), 'pietra', tc, facce='fsdab', liv=0)
def quercia():                                    # rilievo della quercia: tronco, rami e ciuffi, schiacciati contro il timpano (x fuori dal muro)
    P = [((0, 0, h), (.07, .1, .16)) for h in (.1, .3, .5)]
    for sg in (-1, 1):
        for i in range(9): t = i / 8; P.append(((0, sg * (.05 + 1.05 * t), .55 + .62 * math.sin(t * 2.4)), (.05, .1, .05)))
        for a, h, r in ((.3, 1.1, .17), (.55, .85, .15), (.62, 1.32, .16), (.9, 1.0, .17), (1.05, 1.32, .13), (1.2, .95, .14), (.25, 1.45, .15), (.8, .62, .11)): P.append(((.03, sg * a, h), (.09, r, r * .8)))
    P.append(((.05, 0, 1.0), (.09, .16, .2))); o = fonde(P, .03)
    for v in o.data.vertices: v.co += v.normal * .04 * noise.noise(v.co * 11)
    return o
def moro():                                       # figura in piedi col braccio alzato; x in fuori
    s2 = lambda *a: [((x, sg * y, z), r) for x, y, z, r in a for sg in (-1, 1)]
    return fonde([((0, 0, 1.18), (.14, .2, .27)), ((0, 0, .93), (.14, .17, .15)), ((.02, 0, 1.62), (.1, .09, .13)), ((0, 0, 1.45), (.06, .06, .1)), *s2((0, .1, .68, (.09, .09, .25)), (.02, .11, .28, (.065, .065, .26)), (.07, .11, .04, (.13, .055, .045))), ((-.02, .25, 1.5), (.06, .06, .2)), ((-.08, .24, 1.8), (.05, .05, .2)), ((.04, -.25, 1.2), (.055, .06, .2)), ((.1, -.27, .98), (.05, .05, .16))], .026)
def pegaso():                                     # cavallo impennato con le ali, su x; una sola massa scolpita
    P = [((0, 0, 1.35), (.52, .27, .3), -.5), ((.38, 0, 1.62), (.27, .23, .3)), ((.55, 0, 1.95), (.15, .12, .32), .45), ((.68, 0, 2.2), (.12, .1, .14)), ((.84, 0, 2.12), (.17, .075, .08), .4), ((-.42, 0, 1.12), (.28, .26, .3)), ((-.75, 0, .85), (.09, .08, .4), .3)]
    for sg in (-1, 1):
        P += [((-.4, sg * .16, .75), (.12, .1, .32)), ((-.52, sg * .16, .3), (.07, .07, .32)), ((.62, sg * .13, 1.45), (.24, .08, .09), -.3), ((.8, sg * .13, 1.27), (.06, .055, .2))]
        for i in range(6): P.append(((-.05 - .13 * i, sg * (.28 + .09 * i), 1.8 + .13 * i), (.2, .05, .2 + .02 * i), -.6))
    return fonde(P, .035)
SCOL.update(quercia=quercia, moro=moro, pegaso=pegaso)
# ================= LA QUERCIA: facciata della basilica, bugnato di peperino, tre portali con lunette robbiane, timpano con la quercia fra due leoni
p = Pezzo('QueF', (1833.72, -1339.95), (1834.3, -1321.7), '#8d8272'); g = giu(p); q = p.terra(9.2, 1.2); TOP = 84.6
CE = ap(9.35, 2.3, g, q + 4.6, 'p', cor=None, dav=0, inc=.5, tc=PQC); LA = [ap(m, 1.3, g, q + 2.4, 'p', cor=None, dav=0, inc=.35, tc=PQC) for m in (3.3, 15.35)]
p.parete(0, p.L, g, TOP, 'bugnato', PQ, [CE, *LA]); [p.apri(o, R, PQS, 'bugnato') for o in [CE, *LA]]
for a, b in ((0, 2.3), (4.3, 6.9), (11.8, 14.35), (16.35, p.L)): zoccolo(p, .7, .14, PQC, a, b)
def portale(m, w, h, l, arco, prof):             # stipiti, trabeazione, lunetta smaltata, archivolto
    for sg in (-1, 1): p.box(m + sg * (w / 2 + l / 2) - l / 2, m + sg * (w / 2 + l / 2) + l / 2, g, q + h, 0, prof, 'pietra', PQC, facce='fsd'); p.box(m + sg * (w / 2 + l * .35) - l * .2, m + sg * (w / 2 + l * .35) + l * .2, q, q + h - .1, prof, prof + .1, 'pietra', PQ, facce='fsd', liv=0)
    p.box(m - w / 2 - l, m + w / 2 + l, q + h, q + h + l * .7, 0, prof, 'pietra', PQC, facce='fsdab'); p.cornice(m - w / 2 - l, m + w / 2 + l, q + h + l * .7, l * .4, prof + .15, PQC); y = q + h + l * 1.1
    disco(p, m, y, arco, .06, 'cemento', AZZ, 0, 16, 0, math.pi); corona(p, m, y, arco, arco * 1.3, 0, prof, PQC, 16, 0, math.pi); return y
y = portale(9.35, 2.3, 4.6, 1.1, 1.45, .4)
for x, r in ((0, .3), (-.72, .22), (.72, .22)): p.tornio(9.35 + x, .1, y + .03, [(.0, 0), (r * .9, .02), (r * .75, r * 2), (r * .4, r * 2.4), (r * .42, r * 3), (0, r * 3.4)], BIANCO, 8, 'cemento', kd=.35)
for x in (-1.0, 0, 1.0): disco(p, 9.35 + x, q + 5.0, .27 if x else .36, .62, 'cemento', BIANCO); disco(p, 9.35 + x, q + 5.0, .15 if x else .22, .63, 'cemento', AZZ if x else lin('#b99a4a'))
for m in (3.3, 15.35): yy = portale(m, 1.3, 2.4, .55, 1.0, .25); [p.tornio(m + x, .08, yy + .02, [(0, 0), (.2, .02), (.16, .38), (.09, .46), (.1, .6), (0, .68)], BIANCO, 7, 'cemento', kd=.35) for x in (-.4, 0, .4)]
OY = q + 14.2; disco(p, 9.2, OY, 1.82, .05, 'vetro', lin('#4d5358')); corona(p, 9.2, OY, 1.78, 2.12, 0, .22, BIANCO); corona(p, 9.2, OY, 2.12, 2.3, 0, .14, PQC)
for i in range(4): a = i * math.pi / 4; c, s_ = math.cos(a) * 1.8, math.sin(a) * 1.8; w = .035; p.quad([(9.2 - c - w * s_, OY - s_ + w * c, .09), (9.2 + c - w * s_, OY + s_ + w * c, .09), (9.2 + c + w * s_, OY + s_ - w * c, .09), (9.2 - c + w * s_, OY - s_ - w * c, .09)], (0, 0, 1), 'metallo', FERRO, liv=0)
for m in (3.05, 15.6): disco(p, m, q + 10.2, .42, .05, 'vetro', lin('#4d5358')); corona(p, m, q + 10.2, .42, .85, 0, .16, PQC, 20)
metti(p, 'scudo', 9.2, q + 9.55, .12, 90, 1.25, PQC, (420, 60))
p.box(0, p.L, TOP - .15, TOP + .9, -.3, .06, 'conci', PQC, facce='fsd'); p.cornice(0, p.L, TOP - .4, .3, .16, PQC); p.cornice(0, p.L, TOP + .75, .65, .85, PQC)
for i in range(46): x = (i + .5) * p.L / 46; p.box(x - .1, x + .1, TOP + .5, TOP + .75, .06, .38, 'pietra', PQC, facce='fsdb', liv=0)
YT = TOP + 1.4; HT = 5.2; p.quad([(-.4, YT, .02), (p.L + .4, YT, .02), (p.L / 2, YT + HT, .02), (p.L / 2, YT + HT, .02)], (0, 0, 1), 'bugnato', PQ, (p.L, HT)); p.quad([(-.4, YT, -.4), (p.L + .4, YT, -.4), (p.L / 2, YT + HT, -.4), (p.L / 2, YT + HT, -.4)], (0, 0, -1), 'pietra', PQ, (p.L, HT))
for sg in (-1, 1):                                # spioventi del timpano, con la cornice che sporge
    A, B = (p.L / 2 + sg * (p.L / 2 + .85), YT), (p.L / 2, YT + HT + .45)
    for dy, th, sp in ((-.32, .32, .42), (0, .34, .9)):
        P = [(A[0], A[1] + dy), (B[0], B[1] + dy), (B[0], B[1] + dy + th), (A[0], A[1] + dy + th)]
        p.quad([(*k, sp) for k in P], (0, 0, 1), 'pietra', PQC, (11, th)); p.quad([(*P[0], 0), (*P[1], 0), (*P[1], sp), (*P[0], sp)], (sg * .4, -1, 0), 'pietra', PQ, (11, sp)); p.quad([(*P[3], -.45), (*P[2], -.45), (*P[2], sp), (*P[3], sp)], (sg * .4, 1, 0), 'pietra', PQC, (11, sp)); p.quad([(*k, -.45) for k in P], (0, 0, -1), 'pietra', PQ, (11, th))
metti(p, 'quercia', 9.15, YT + .25, .1, 90, 2.25, PQC, (1500, 220)); metti(p, 'stante', 4.95, YT + .15, .16, 0, 1.7, PQC, (1100, 150)); metti(p, 'stante', 13.35, YT + .15, .16, 180, 1.7, PQC, (1100, 150))
p.box(9.08, 9.18, YT + HT + .5, YT + HT + 2.1, .1, .16, 'metallo', FERRO, facce='frsda'); p.box(8.7, 9.56, YT + HT + 1.45, YT + HT + 1.55, .1, .16, 'metallo', FERRO)
for m in (5.55, 12.75): y0 = p.terra(m, 1.7); colonna(p, m, 1.7, y0, y0 + 8.4, .33, PQS); p.solido(m - .5, m + .5, y0 - .3, y0 + 3, 1.2, 2.2)
y0 = p.terra(19.6, .6); p.box(19.0, 20.5, y0 - .8, y0 + .9, 0, .75, 'pietra', PQS, facce='fsda'); lesena(p, 19.75, 1.15, y0 + .9, y0 + 8.7, 0, .6, PQC); p.solido(19.1, 20.4, y0 - .5, y0 + 3, 0, .7)
k = Pezzo('QueM', (1833.45, -1346.8), (1833.72, -1339.95), '#8d8272'); g = giu(k); h = q + 7.6; o = ap(4.3, 1.5, g, q + 2.7, 'p', r=.75, cor='semplice', l=.4, inc=.5, dav=0, tc=PQC)      # muro col portale a sinistra della facciata
k.parete(0, k.L, g, h, 'bugnato', PQ, [o]); k.apri(o, R, PQS, 'bugnato'); k.cornice(0, k.L, h, .35, .3, PQC); k.box(0, k.L, g, h + .35, -2.2, -2.15, 'bugnato', PQ, facce='r'); k.box(0, k.L, g, h + .35, -2.2, 0, 'bugnato', PQ, facce='sa')
k.box(.1, 1.8, g, q + 1.0, 0, .95, 'pietra', PQS, facce='fsda'); lesena(k, .95, 1.3, q + 1.0, q + 8.6, 0, .75, PQC); k.solido(.1, 1.8, q - .5, q + 3, 0, .9)
# ================= campanile isolato: zoccolo, due ordini di paraste corinzie con nicchie, cella con due archi per lato
NW, NE, SE, SW = (1818.4, -1319.95), (1829.0, -1320.3), (1829.4, -1309.6), (1818.8, -1309.2)
for n_, a, b in (('CamN', NE, NW), ('CamO', NW, SW), ('CamS', SW, SE), ('CamE', SE, NE)):
    p = Pezzo(n_, a, b, '#8d8272'); g = giu(p); L = p.L; Y0, Y1, Y2, Y3 = 67.4, 77.3, 88.6, 99.0
    p.parete(0, L, g, Y0, 'bugnato', PQS); p.box(0, L, Y0 - .45, Y0, 0, .3, 'pietra', PQC, facce='fsdab')
    for m in (1.1, L / 2, L - 1.1): p.box(m - .95, m + .95, g, Y0 - .45, 0, .22, 'pietra', PQ, facce='fsd')
    for ya, yb, e in ((Y0, Y1, .12), (Y1, Y2, .62)):
        W = [ap(m, 1.45, ya + 1.5, ya + 4.9, 'c', r=.72, inc=.6, cor=None, dav=0) for m in (L / 2 - 2.35, L / 2 + 2.35)]; yc = yb - 1.75
        p.parete(e, L - e, ya, yb, 'conci', PQ, W, d=-e)
        for o in W:
            o['z'] = -e; p.apri(o, R, PQS, 'conci'); p.box(o['m'] - .95, o['m'] + .95, ya + 1.28, ya + 1.5, -e, -e + .2, 'pietra', PQC, facce='fsdab')
            for i in range(7): t = math.pi * (i + .5) / 7; c, s_ = math.cos(t), math.sin(t); p.quad([(o['m'] - .04 * s_, o['h'] + .04 * c, -e - .5), (o['m'] + .04 * s_, o['h'] - .04 * c, -e - .5), (o['m'] + .7 * c + .1 * s_, o['h'] + .7 * s_ - .1 * c, -e - .1), (o['m'] + .7 * c - .1 * s_, o['h'] + .7 * s_ + .1 * c, -e - .1)], (0, 0, 1), 'pietra', PQC, liv=0)     # conchiglia
        for m in (e + .62, L / 2, L - e - .62): lesena(p, m, 1.15, ya, yc, -e, .28, PQC); p.box(m - .7, m + .7, yc, yb - .4, -e, -e + .42, 'pietra', PQC, facce='fsd')
        p.box(e, L - e, yc, yb - .5, -e, -e + .22, 'conci', PQC, facce='fsdb'); p.cornice(e, L - e, yb - .5, .5, .85, PQC); p.box(e - .2, L - e + .2, yb - .02, yb, -1.4, .2 - e, 'pietra', PQS, facce='a')
    e = 1.15; O = [ap(L / 2 + s_ * 1.35, 1.55, Y2 + 2.5, Y2 + 5.6, 'c', r=.77, inc=.9, cor='semplice', l=.26, dav=0, tc=PQC, z=-e) for s_ in (-1, 1)]; OC = lin('#b08a5c')
    p.parete(e, L - e, Y2, Y3 - 1.4, 'intonaco', OC, O, d=-e)
    for o in O: p.apri(o, R, PQS, 'conci'); p.fondo(o, 'cemento', NERO, -e - .85, 0, 0); p.pan(o['m'] - .77, o['m'] + .77, o['b'], o['h'] + .55, -e + .03, 'cemento', NERO, 0, 1); p.balaustra([(o['m'] - .77, -e - .15), (o['m'] + .77, -e - .15)], o['b'], .95, PQC)
    for m in (e + .65, L - e - .65): lesena(p, m, 1.2, Y2, Y3 - 1.4, -e, .32, PQC)
    p.box(e + 1.3, L - e - 1.3, Y2 + 2.2, Y2 + 2.5, -e, -e + .16, 'pietra', PQC, facce='fsdab'); p.box(e, L - e, Y3 - 1.4, Y3 - .5, -e, -e + .3, 'pietra', PQC, facce='fsdb'); p.cornice(e, L - e, Y3 - .5, .9, 1.45, PQC); p.box(-.3, L + .3, Y3 + .4, Y3 + .8, -2, .3, 'pietra', PQ, facce='fsda')
    if n_ == 'CamN': p.box(-.3, L + .3, Y3 + .78, Y3 + .8, -L, 0, 'pietra', PQS, facce='a')
# ================= BAGNAIA, Villa Lante: le due palazzine gemelle, loggia di tre archi verso il giardino
PL, PLC = lin('#91897b'), lin('#a89f90')
def lato(nome, a, b, fronte, torre=False):
    p = Pezzo(nome, a, b, '#91897b'); g = giu(p); L = p.L
    if torre:                                     # torretta sul tetto: due finestre per lato fra lesene
        Y = 141.3; G = 144.7; W = [ap(L / 2 + s_ * 1.45, 1.0, Y + .9, Y + 2.4, cor='semplice', l=.16, tc=PLC, telaio='#4d3b2c') for s_ in (-1, 1)]; p.parete(0, L, 137.6, G, 'conci', PL, W); [p.apri(o, R, PLC, 'conci') for o in W]
        for m in (.3, L / 2, L - .3): p.box(m - .28, m + .28, Y, G - .5, 0, .12, 'pietra', PLC, facce='fsd')
        p.cornice(0, L, G - .5, .4, .4, PLC); p.gronda(G + .05, .6, '#6b5a47'); return
    X = [L / 2 + s_ * 5.4 for s_ in (-1, 0, 1)]; q = max(p.terra(x) for x in X); M = 131.6
    if fronte: B = [ap(x, 2.7, g, 128.9, 'c', r=1.35, inc=.95, cor='semplice', l=.35, dav=0, tc=PLC) for x in X]
    else: B = [ap(x, 1.25, q + .9, 130.6, cor='semplice', l=.2, tc=PLC, telaio='#4d3b2c', grata=1) for x in X] if q + 2 < 130.6 else []
    N_ = [ap(x, 1.35, 132.7, 134.9, cor='tim' if i % 2 == 0 else 'cur', l=.2, tc=PLC, telaio='#4d3b2c') for i, x in enumerate(X if fronte else [L / 2 + s_ * 3.6 for s_ in (-2, -1, 0, 1, 2)])]; T_ = [ap(o['m'], .95, 136.55, 137.25, cor='semplice', l=.12, tc=PLC) for o in N_]
    p.parete(0, L, g, M, 'bugnato', PL, B); p.parete(0, L, M, 138.0, 'conci', PL, N_ + T_)
    for o in B:
        p.apri(o, R, PL, 'bugnato')
        if fronte: p.fondo(o, 'cemento', lin('#4a453d'), -.9, 0, 0); p.pan(o['m'] - 1.35, o['m'] + 1.35, g, 129.9, .03, 'cemento', lin('#3a362f'), 0, 1)
    for o in N_ + T_: p.apri(o, R, PLC, 'conci')
    p.cornice(0, L, M - .15, .4, .22, PLC); p.box(0, L, 132.35, 132.55, 0, .1, 'pietra', PLC, facce='fsdab')
    for i in range(int((138 - g) / .62)):          # cantonali a bugne alternate
        y = 138 - (i + 1) * .62; w = .95 if i % 2 else .62; p.box(0, w, y + .03, y + .6, 0, .09, 'pietra', PLC, facce='fsdab', liv=0); p.box(L - w, L, y + .03, y + .6, 0, .09, 'pietra', PLC, facce='fsdab', liv=0)
    zoccolo(p, .5, .1, PLC) if not fronte else None; p.cornice(0, L, 137.75, .4, .4, PLC); p.gronda(138.35, .95, '#6b5a47')
for n_, V4, T4 in (('Mon', ((3997.1, -891.3), (4017.7, -890.6), (4017.2, -870.5), (3996.6, -871.3)), ((4003.4, -884.7), (4010.8, -884.6), (4010.6, -877.3), (4003.2, -877.3))), ('Gam', ((3937.3, -893.1), (3957.7, -892.6), (3957.4, -873.4), (3937.1, -873.6)), ((3943.4, -886.2), (3950.8, -886.3), (3950.7, -878.4), (3943.3, -878.6)))):
    for V_, t in ((V4, False), (T4, True)):
        nw, ne, se, sw = V_
        for c, a, b, f in (('N', ne, nw, True), ('O', nw, sw, False), ('S', sw, se, False), ('E', se, ne, False)): lato(n_ + ('T' if t else '') + c, a, b, f, t)
# ================= fontana del Quadrato: quattro specchi d'acqua attorno all'isola tonda, i Mori reggono i monti con la stella (vasche da OpenStreetMap)
CX, CZ = 3979.05, -929.8; f = Pezzo('LanQ', (CX, CZ), (CX + 1, CZ), None, fronte=False); GL = lin('#8b877c'); BR = lin('#3b372f')
def vasca(p, poli, acqua, bordo, sp, vuoti=(), solidi=True):          # poli: contorno in metri di gioco; muretto col bordo sporgente e specchio d'acqua
    from mathutils.geometry import tessellate_polygon
    c = [(x - p.a[0], z - p.a[1]) for x, z in poli]; ar = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1])); sg = 1 if ar > 0 else -1
    for t in tessellate_polygon([[V((x, z, 0)) for x, z in c]]): P = [(c[i][0], acqua, c[i][1]) for i in t]; p.quad([*P, P[2]], (0, 1, 0), 'metallo', ACQUA)
    for a, b in zip(c, c[1:] + c[:1]):
        l = math.dist(a, b)
        if l < .05: continue
        ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l; nx, nz = uz * sg, -ux * sg; m = max(1, round(l / 3))
        for i in range(m):
            A, B = [(a[0] + ux * l * k / m, a[1] + uz * l * k / m) for k in (i, i + 1)]; O = lambda q, d: (q[0] + nx * d, q[1] + nz * d); b0 = min(suolo(p.a[0] + q[0], p.a[1] + q[1]) for q in (A, B)) - .5
            for d, y0, y1, s_ in ((sp, b0, bordo - .16, 1), (0, acqua - .2, bordo - .16, -1), (sp + .06, bordo - .16, bordo, 1), (-.06, bordo - .16, bordo, -1)): P, Q_ = O(A, d), O(B, d); p.quad([(P[0], y0, P[1]), (Q_[0], y0, Q_[1]), (Q_[0], y1, Q_[1]), (P[0], y1, P[1])], (nx * s_, 0, nz * s_), 'pietra', GL, (l / m, y1 - y0))
            P = [O(A, -.06), O(B, -.06), O(B, sp + .06), O(A, sp + .06)]; p.quad([(x, bordo, z) for x, z in P], (0, 1, 0), 'pietra', lin('#9a958a'), (l / m, sp))
            if solidi: M_ = O(((A[0] + B[0]) / 2, (A[1] + B[1]) / 2), sp / 2); p.sol.append([round(p.a[0] + M_[0], 3), round((b0 + bordo) / 2, 3), round(p.a[1] + M_[1], 3), round(l / m / 2, 3), round((bordo - b0) / 2, 3), round(sp / 2, 3), round(math.atan2(-uz, ux), 4)])
GEO = json.load(open(Q + '/../../public/data/viterbo-est-citta.json'))['elements']; KX = 111320 * math.cos(math.radians(42.41770588479495)); GP = lambda G: [((v['lon'] - 12.10694867873817) * KX, -(v['lat'] - 42.41770588479495) * 111132) for v in G][:-1]
QA = []; BA_ = []; PE = None
for e in GEO:
    t = e.get('tags', {})
    if t.get('natural') == 'water' and e['type'] == 'relation':
        for m_ in e['members']:
            c = GP(m_['geometry']) if m_.get('geometry') else []
            if c and all(abs(x - CX) < 17 and abs(z - CZ) < 17 for x, z in c): (QA if len(c) > 8 else BA_).append(c)
    if e['type'] == 'way' and t.get('natural') == 'water' and len(e['geometry']) == 22: PE = GP(e['geometry'])
AC = max(suolo(x, z) for c in QA for x, z in c) + .12; print('Quadrato: specchi', len(QA), 'barche', len(BA_), 'acqua', round(AC, 2))
for c in QA: vasca(f, c, AC, AC + .42, .5)
for c in BA_:                                     # barchette di pietra
    x, z = sum(a for a, _ in c) / len(c) - CX, sum(b for _, b in c) / len(c) - CZ; a = math.atan2(c[0][1] - CZ - z, c[0][0] - CX - x); ca, sa = math.cos(a), math.sin(a); n = 14; S0 = [(1.35 * math.cos(i / n * math.tau), .62 * math.sin(i / n * math.tau)) for i in range(n)]; W_ = lambda q, k, y: (x + (q[0] * ca - q[1] * sa) * k, y, z + (q[0] * sa + q[1] * ca) * k)
    for A, B in zip(S0, S0[1:] + S0[:1]):
        nn = ((A[0] + B[0]) * ca - (A[1] + B[1]) * sa, .5, (A[0] + B[0]) * sa + (A[1] + B[1]) * ca); f.quad([W_(A, .7, AC - .05), W_(B, .7, AC - .05), W_(B, 1, AC + .5), W_(A, 1, AC + .5)], nn, 'pietra', GL); f.quad([W_(A, .85, AC + .5), W_(B, .85, AC + .5), W_(B, 1, AC + .5), W_(A, 1, AC + .5)], (0, 1, 0), 'pietra', GL); f.quad([W_(A, .85, AC + .5), W_(B, .85, AC + .5), W_(B, .1, AC + .3), W_(A, .1, AC + .3)], (0, 1, 0), 'pietra', PQS)
    f.tornio(x, z, AC + .3, [(.16, 0), (.12, .4), (.17, .6), (.1, .8), (.12, .95), (0, 1.1)], PQC, 8)
IS = max(suolo(CX + 6 * math.cos(i), CZ + 6 * math.sin(i)) for i in range(7)) + .1; n = 40            # vasca tonda e balaustra con le pigne, aperta sui quattro passaggi
vasca(f, [(CX + 4.4 * math.cos(i / n * math.tau), CZ + 4.4 * math.sin(i / n * math.tau)) for i in range(n)], IS + .3, IS + .72, .4, solidi=False); f.solido(-3.4, 3.4, IS - 1, IS + .72, -3.4, 3.4)
for i in range(n):
    a, b = i / n * math.tau, (i + 1) / n * math.tau; c = (a + b) / 2
    if min(abs((c - j * math.pi / 2 + math.pi) % math.tau - math.pi) for j in range(4)) < .16: continue
    P = lambda r, t: (r * math.cos(t), r * math.sin(t)); y = AC + .42
    for y0, y1, w in ((0, .12, .11), (.74, .88, .14)):
        for r, s_ in ((7.35 + w, 1), (7.35 - w, -1)): A, B = P(r, a), P(r, b); f.quad([(A[0], y + y0, A[1]), (B[0], y + y0, B[1]), (B[0], y + y1, B[1]), (A[0], y + y1, A[1])], (s_ * math.cos(c), 0, s_ * math.sin(c)), 'pietra', PQC)
        f.quad([(q[0], y + y1, q[1]) for q in (P(7.35 - w, a), P(7.35 - w, b), P(7.35 + w, b), P(7.35 + w, a))], (0, 1, 0), 'pietra', PQC)
    for r, s_ in ((7.2, -1), (7.5, 1)): A, B = P(r, a), P(r, b); gg = min(suolo(CX + A[0], CZ + A[1]), suolo(CX + B[0], CZ + B[1])) - .4; f.quad([(A[0], gg, A[1]), (B[0], gg, B[1]), (B[0], y, B[1]), (A[0], y, A[1])], (s_ * math.cos(c), 0, s_ * math.sin(c)), 'pietra', GL)
    for j in range(4): t = a + (b - a) * (j + .5) / 4; f.tornio(*P(7.35, t), y + .12, [(.055, 0), (.075, .24), (.03, .45), (.055, .62)], PQC, 5, liv=0)
    if i % 5 == 2: x, z = P(7.35, a); f.box(x - .2, x + .2, y, y + .95, z - .2, z + .2, 'pietra', PQC, facce='frsda'); f.tornio(x, z, y + .95, [(.14, 0), (.08, .08), (.2, .25), (.19, .42), (.09, .62), (0, .7)], PQC, 9)
    x, z = P(7.35, c); f.sol.append([round(CX + x, 3), round(y - .1, 3), round(CZ + z, 3), .6, 1.0, .2, round(math.atan2(-math.cos(c), -math.sin(c)), 4)])
y = IS + .3; f.tornio(0, 0, y - .6, [(1.75, 0), (1.75, .75), (1.6, .85), (1.15, .95), (1.1, 1.5), (1.3, 1.6), (1.3, 1.75), (0, 1.76)], GL, 20); y += 1.15
for i in range(4): a = math.pi / 4 + i * math.pi / 2; metti(f, 'moro', .8 * math.cos(a), y, .8 * math.sin(a), math.degrees(a), 1.18, BR, (1100, 150))
for x, z, h, r in ((0, 0, 2.55, .42), (.3, 0, 2.4, .3), (-.3, 0, 2.4, .3), (0, .3, 2.4, .3), (0, -.3, 2.4, .3), (0, 0, 2.95, .26)): f.tornio(x, z, y + h - r * .6, [(r * .9, 0), (r, r * .4), (r * .75, r), (r * .3, r * 1.4), (0, r * 1.5)], BR, 10)
for i in range(8): a = i * math.pi / 4; c, s_ = math.cos(a), math.sin(a); f.quad([(c * .42, y + 3.75 + s_ * .42, 0), (-s_ * .1, y + 3.75 + c * .1, .05), (0, y + 3.75, .08), (s_ * .1, y + 3.75 - c * .1, .05)], (0, 0, 1), 'metallo', BR); f.quad([(c * .42, y + 3.75 + s_ * .42, 0), (-s_ * .1, y + 3.75 + c * .1, -.05), (0, y + 3.75, -.08), (s_ * .1, y + 3.75 - c * .1, -.05)], (0, 0, -1), 'metallo', BR)
f.box(-.03, .03, y + 3.1, y + 3.7, -.03, .03, 'metallo', BR, facce='frsd')
# ================= fontana del Pegaso, all'ingresso del parco: vasca ovale rilevata, scoglio e cavallo alato
if PE:
    x, z = sum(a for a, _ in PE) / len(PE), sum(b for _, b in PE) / len(PE); f = Pezzo('LanP', (x, z), (x + 1, z), None, fronte=False); AP = max(suolo(*c) for c in PE); AP = min(AP, suolo(x, z) + 1.2) + .15; print('Pegaso', round(x, 1), round(z, 1), 'acqua', round(AP, 2)); vasca(f, PE, AP, AP + .45, .55)
    f.tornio(0, 0, AP - .3, [(2.5, 0), (2.2, .5), (1.5, 1.0), (1.25, 1.7), (.95, 2.2), (0, 2.3)], PQS, 14, forma=lambda a: 1 + .13 * math.sin(3 * a) + .08 * math.sin(7 * a)); metti(f, 'pegaso', 0, AP + 1.9, 0, 90, 1.35, GL, (1800, 240)); f.solido(-1.8, 1.8, AP - 1, AP + 2.2, -1.8, 1.8)
