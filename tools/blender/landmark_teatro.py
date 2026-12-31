# Teatro dell'Unione, piazza Verdi. Letto da landmark.py dopo landmark_sancarluccio.py.
# Pianta, gronde e pendenza del tetto dalla carta regionale (colmo e falde ricavati dalle tre quote rilevate); ordini, luci e cornici misurati su due fotografie libere (Wikimedia Commons, CC BY-SA 4.0), usate solo come riferimento. Profondità STIMATE.
TE, TEC, TEO, TG = lin('#fff0cf'), lin('#eadcc0'), lin('#d3c3a2'), '#ebe6da'; FL = -2.45; Yt = lambda h: FL + h * .93; CT = 13.6
def fascia(p, y0, y1, sp, m0=None, m1=None, tc=TEC, liv=None): p.box(-sp if m0 is None else m0, p.L + sp if m1 is None else m1, y0, y1, 0, sp, 'cemento', tc, liv=liv)
def dentelli(p, m0, m1, y0, y1, d0, d1, passo=.34):
    n = max(1, round((m1 - m0) / passo)); w = (m1 - m0) / n
    for i in range(n): p.box(m0 + (i + .22) * w, m0 + (i + .78) * w, y0, y1, d0, d1, 'cemento', TEO, facce='fsdb', liv=0)
def semicolonna(p, m, y0, y1, r, ionica):         # mezza colonna addossata: base, fusto rastremato, capitello
    H = y1 - y0; p.box(m - r * 1.45, m + r * 1.45, y0, y0 + .14, 0, r * 1.45, 'cemento', TEC, facce='fsda', liv=0); p.box(m - r * 1.35, m + r * 1.35, y1 - .13, y1, 0, r * 1.35, 'cemento', TEC, facce='fsdab', liv=0)
    p.tornio(m, 0, y0 + .14, [(r * 1.35, 0), (r * 1.35, .1), (r * 1.08, .16), (r * 1.2, .24), (r, .32), (r, H * .4), (r * .86, H - .62), (r * .98, H - .58), (r * .9, H - .53), (r * (.95 if ionica else 1.3), H - .27)], TEC, 14, tipo='cemento', liv=0); p.box(m - r, m + r, y0, y1, 0, r * .9, 'cemento', TEC, facce='fsd', liv=1)
    if ionica:                                      # volute
        for sg in (-1, 1): x = m + sg * r * 1.12; [p.box(x - a, x + a, y1 - .29 - b, y1 - .29 + b, 0, r * 1.2 + c, 'cemento', TEC, facce='fsdab', liv=0) for a, b, c in ((.15, .1, 0), (.1, .15, 0), (.06, .06, .03))]
def lesenaT(p, m, w, y0, y1, d=.16):
    p.box(m - w / 2, m + w / 2, y0, y1, 0, d, 'cemento', TEC, facce='fsd'); p.box(m - w / 2 - .06, m + w / 2 + .06, y0, y0 + .26, 0, d + .07, 'cemento', TEC, facce='fsda', liv=0); p.box(m - w / 2 - .07, m + w / 2 + .07, y1 - .24, y1, 0, d + .08, 'cemento', TEC, facce='fsdab', liv=0)
def trabeazioni(p):                              # le due trabeazioni e l'attico girano anche sui fianchi
    fascia(p, Yt(5.02), Yt(5.5), .4); dentelli(p, 0, p.L, Yt(5.5), Yt(5.62), .3, .5, .3); fascia(p, Yt(5.5), Yt(5.64), .36, liv=0); fascia(p, Yt(5.64), Yt(5.82), .62); fascia(p, Yt(5.82), Yt(5.98), .78)
    fascia(p, Yt(11.25), Yt(11.75), .4); fascia(p, Yt(11.75), Yt(12.15), .34); dentelli(p, 0, p.L, Yt(12.15), Yt(12.36), .34, .56); fascia(p, Yt(12.15), Yt(12.38), .4, liv=0); fascia(p, Yt(12.38), Yt(12.6), .78); fascia(p, Yt(12.6), Yt(12.82), .95)
    p.quad([(-.95, Yt(12.82), .95), (p.L + .95, Yt(12.82), .95), (p.L, Yt(12.95), 0), (0, Yt(12.95), 0)], (0, 1, .1), 'cemento', TEO); fascia(p, Yt(13.95), Yt(14.12), .14); fascia(p, Yt(14.12), Yt(14.3), .24)
# ---- facciata: portico cieco dorico, piano nobile ionico, attico
p = Pezzo('TeaF', (110.5, -370.2), (129.6, -350.9), '#ecdfc4'); R = random.Random(61); L = p.L; CT = L / 2; COL = [CT + s * k for s in (-1, 1) for k in (1.95, 5.8, 7.5, 11.5)]; g = giu(p)
ARC = [ap(CT + k * 3.88, 2.4, FL, Yt(3.42), k='n', r=1.16, inc=.9, dav=0) for k in (-1, 0, 1)]; PL = [ap(CT + k * 9.5, 1.62, FL, Yt(2.85), k='n', inc=.5, dav=0, grata=1, cor='semplice', tc=TEC, l=.22) for k in (-1, 1)]; LUN = [ap(CT + k * 9.5, 1.5, Yt(3.42), Yt(3.43), r=.76, inc=.3, dav=0, telaio='#6d6a62') for k in (-1, 1)]
FIN = [ap(CT + k * 3.88, 2.3, Yt(6.3), Yt(9.8), r=1.12, inc=.4, dav=0, telaio=TG) for k in (-1, 0, 1)]; FL2 = [ap(CT + k * 9.5, 1.05, Yt(7.0), Yt(9.05), inc=.3, telaio=TG, cor='pia', tc=TEC, l=.17) for k in (-1, 1)]
p.parete(0, L, g, FL, 'pietra', PEP); p.parete(0, L, FL, Yt(5.9), 'intonaco', TE, ARC + PL + LUN); p.parete(0, L, Yt(5.9), Yt(14.3), 'intonaco', TE, FIN + FL2)
for o in ARC + PL + LUN + FIN + FL2: p.apri(o, R, TE)
for o in ARC + FIN: p.ghiera(o, .27, 0, .09, TEC, 14); p.ghiera(dict(o, w=o['w'] + .54, r=o['r'] + .27), .1, 0, .14, TEC, 14)
for k in (-1, 1):                                   # finti archi nelle campate laterali
    for y, r in ((Yt(3.42), 1.42), (Yt(9.95), 1.38)): p.ghiera(ap(CT + k * 9.5, 2 * r - .5, y, y, r=r - .25), .25, 0, .08, TEC, 14)
    p.ghiera(ap(CT + k * 9.5, 1.3, Yt(9.95), Yt(9.95), r=.62), .13, 0, .06, TEC, 12); p.ghiera(LUN[(k + 1) // 2], .13, 0, .06, TEC, 12)
for y in (3.36, 9.82):                              # imposta degli archi, fra una colonna e l'altra
    E = sorted(COL + [.5, L - .5])
    for a, b in zip(E, E[1:]):
        for m0, m1 in ([(a + .3, b - .3)] if all(abs(o['m'] - (a + b) / 2) > .3 for o in ARC) else [(a + .3, (a + b) / 2 - 1.22), ((a + b) / 2 + 1.22, b - .3)]): p.box(m0, m1, Yt(y), Yt(y + .17), 0, .09, 'cemento', TEC, liv=0)
for m in COL:
    p.box(m - .52, m + .52, FL - .02, FL + .2, 0, .56, 'cemento', TEC, facce='fsda'); semicolonna(p, m, FL + .2, Yt(5.02), .35, False); p.box(m - .5, m + .5, Yt(5.98), Yt(7.0), 0, .5, 'cemento', TEC, facce='fsda'); p.box(m - .56, m + .56, Yt(6.92), Yt(7.05), 0, .56, 'cemento', TEC, facce='fsdab', liv=0); semicolonna(p, m, Yt(7.05), Yt(11.25), .32, True)
    p.box(m - .42, m + .42, Yt(12.9), Yt(14.0), 0, .13, 'cemento', TEC, facce='fsd')
    p.solido(m - .4, m + .4, FL, FL + 2, 0, .45)
for m in (.42, L - .42): lesenaT(p, m, .84, FL, Yt(5.02)); lesenaT(p, m, .84, Yt(5.98), Yt(11.25)); p.box(m - .42, m + .42, Yt(12.9), Yt(14.0), 0, .13, 'cemento', TEC, facce='fsd')
trabeazioni(p)
for o in FIN: p.balaustra([(o['m'] - 1.2, .16), (o['m'] + 1.2, .16)], Yt(6.0), .93, TEC)
def stecca(p, m, yy, t, a, r0, r1, d, w=.02): c, s_ = math.cos(a), math.sin(a); p.quad([(m + c * r0 - s_ * w, yy + s_ * r0 + c * w, d), (m + c * r1 - s_ * w, yy + s_ * r1 + c * w, d), (m + c * r1 + s_ * w, yy + s_ * r1 - c * w, d), (m + c * r0 + s_ * w, yy + s_ * r0 - c * w, d)], (0, 0, 1), 'metallo', t, liv=0)
for o in ARC + FIN:                                 # ferri del portico e montanti bianchi dei finestroni: raggiera nell'arco
    pt = o in ARC; t = FERRO if pt else lin(TG); d = -.12 if pt else -.36; m, w, y0, y1 = o['m'], o['w'] / 2, o['b'], o['h']; w_ = .016 if pt else .045
    for i in range(1, 12 if pt else 6): a = math.pi * i / (12 if pt else 6); stecca(p, m, y1, t, a, .34, o['r'], d, w_)
    for r in ((.34, .78) if pt else (.4, .8)): [p.quad([(m + (r + s) * math.cos(a + e), y1 + (r + s) * math.sin(a + e), d) for s, e in ((-w_, 0), (-w_, math.pi / 12), (w_, math.pi / 12), (w_, 0))], (0, 0, 1), 'metallo', t, liv=0) for a in [math.pi * i / 12 for i in range(12)]]
    for i in range(19 if pt else 5): x = m - w + 2 * w * (i + (0 if pt else .5)) / (18 if pt else 5); p.box(x - w_, x + w_, y0, y1, d - .02, d, 'metallo', t, facce='f', liv=0)
    for y in ([y0 + .1, y0 + 1.1, y0 + 2.1, y1] if pt else [y0 + (y1 - y0) * k / 5 for k in range(1, 6)]): p.box(m - w, m + w, y - w_ * 1.6, y + w_ * 1.6, d - .02, d + .01, 'metallo', t, facce='fab', liv=0)
for k in (-1, 1):                                   # le due lanterne a braccio
    m = CT + k * 6.65; y = Yt(3.7); tubo(p, [(m, y - .75, .02), (m, y - .7, .35), (m, y - .35, .62), (m, y - .12, .62)], .022, 5); p.tornio(m, .62, y - .12, [(.03, 0), (.12, .06), (.2, .5), (.24, .53), (.13, .72), (.03, .8), (.03, .9)], FERRO, 6, tipo='metallo', liv=0)
    for a in range(6): a = a * math.tau / 6 + .5; p.box(m + .14 * math.cos(a) - .045, m + .14 * math.cos(a) + .045, y - .02, y + .34, .62 + .14 * math.sin(a) - .045, .62 + .14 * math.sin(a) + .045, 'vetro', lin('#d8d2bc'), facce='frsd', liv=0)
# gradini davanti alle porte, che seguono la piazza in pendenza; fra uno e l'altro lo zoccolo di peperino
def gradoni(m0, m1):
    q = min(p.terra(m0, 1.5), p.terra(m1, 1.5), p.terra((m0 + m1) / 2, 1.5)); n = max(1, math.ceil((FL - q - .03) / .165)); a = (FL - q) / n if n else 0
    for i in range(n): y = FL - i * a; d = .62 + i * .31; p.box(m0, m1, min(q, y - a) - .5, y - .015, 0, d, 'pietra', PEP if i % 2 else PEPC, facce='fsda'); p.solido(m0, m1, y - a - .3, y - .015, 0, d)
    return n
X = [(CT - 10.9, CT - 7.95), (CT - 6.1, CT + 6.1), (CT + 7.95, CT + 10.9)]; print('gradini teatro', [gradoni(*x) for x in X])
for a, b in ((0, X[0][0]), (X[0][1], X[1][0]), (X[1][1], X[2][0]), (X[2][1], L)): p.box(a, b, g, FL, 0, .62, 'pietra', PEP, facce='fsda'); p.solido(a, b, g, FL, 0, .62)
# colonnine nere con la catena, a due metri e mezzo dalla facciata
D_ = 3.1; PAL = [-.2, 2.3, 6.9, 9.2, 13.6, 18.0, 20.3, 24.9, 27.4]
for m in PAL: y = p.terra(m, D_); p.tornio(m, D_, y, [(.13, 0), (.13, .1), (.075, .16), (.055, .3), (.05, .82), (.075, .86), (.05, .9), (.08, .97), (.0, 1.04)], FERRO, 8, tipo='metallo'); p.solido(m - .09, m + .09, y, y + 1, D_ - .09, D_ + .09)
for a, b in zip(PAL, PAL[1:]): tubo(p, [(a + (b - a) * i / 10, p.terra(a, D_) * (1 - i / 10) + p.terra(b, D_) * i / 10 + .88 - .3 * 4 * (i / 10) * (1 - i / 10), D_) for i in range(11)], .016, 4)
# ---- risvolti del corpo basso sui due fianchi
for nome, a, b in (('TeaL', (113.75, -373.75), (110.5, -370.2)), ('TeaD', (129.6, -350.9), (132.95, -353.95))):
    p = Pezzo(nome, a, b, '#ecdfc4'); o = ap(p.L / 2, 1.05, Yt(7.0), Yt(9.05), inc=.3, telaio=TG, cor='pia', tc=TEC, l=.17); p.parete(0, p.L, giu(p), FL, 'pietra', PEP); p.parete(0, p.L, FL, Yt(14.3), 'intonaco', TE, [o]); p.apri(o, R, TE); [lesenaT(p, m, .84, y0, y1) for m in (.42, p.L - .42) for y0, y1 in ((FL, Yt(5.02)), (Yt(5.98), Yt(11.25)))]; trabeazioni(p); zoccolo(p, .45, .1, PEP)
# ---- frontone arretrato col finestrone termale e tetto a due falde su tutto il teatro
p = Pezzo('TeaP', (113.75, -373.75), (132.95, -353.95), '#ecdfc4'); L = p.L; C = L / 2; E0, RI, SB, PR = 11.0, 18.1, .75, 48.5; pend = (RI - E0) / C; f = lambda m: E0 + pend * (C - abs(m - C)); N = 12
p.parete(0, L, 8.2, E0, 'intonaco', TE); fascia(p, E0 - .62, E0 - .42, .25); dentelli(p, 0, L, E0 - .42, E0 - .24, .15, .4); fascia(p, E0 - .24, E0 - .02, .6)
for i in range(N): a, b = L * i / N, L * (i + 1) / N; p.quad([(a, E0 - .02, 0), (b, E0 - .02, 0), (b, f(b), 0), (a, f(a), 0)], (0, 0, 1), 'intonaco', TE, (1, 1), [(a + 1, 40), (b + 1, 40), (b + 1, 40 + f(b) - E0), (a + 1, 40 + f(a) - E0)]); p.quad([(a, E0 - 3, -PR), (b, E0 - 3, -PR), (b, f(b), -PR), (a, f(a), -PR)], (0, 0, -1), 'intonaco', TE)
def spiovente(sg, t0, t1, d0, d1, tc, liv=None):   # fascia inclinata lungo lo spiovente
    A, B = (C + sg * (C + SB), E0 - SB * pend), (C, RI)
    for d_, n in ((d1, (0, 0, 1)),): p.quad([(A[0], A[1] + t0, d_), (B[0], B[1] + t0, d_), (B[0], B[1] + t1, d_), (A[0], A[1] + t1, d_)], n, 'cemento', tc, liv=liv)
    p.quad([(A[0], A[1] + t0, d0), (B[0], B[1] + t0, d0), (B[0], B[1] + t0, d1), (A[0], A[1] + t0, d1)], (-sg * pend, -1, 0), 'cemento', tc, liv=liv)
for sg in (-1, 1):
    spiovente(sg, -.75, -.5, 0, .22, TEC); spiovente(sg, -.5, -.2, 0, .3, TEO, 0); spiovente(sg, -.2, 0, 0, .72, TEC); spiovente(sg, 0, .2, .0, .86, TEC); n = 34
    for i in range(n): x = C + sg * (C - .3) * (1 - (i + .5) / n); y = f(x); p.box(x - .1, x + .1, y - .44, y - .2, .28, .62, 'cemento', TEO, facce='fsdb', liv=0)      # modiglioni
    A = C + sg * (C + SB)
    for i in range(8): z0, z1 = .9 - (PR + .9) * i / 8, .9 - (PR + .9) * (i + 1) / 8; p.quad([(A, E0 - SB * pend + .22, z0), (A, E0 - SB * pend + .22, z1), (C, RI + .22, z1), (C, RI + .22, z0)], (sg * pend, 1, 0), 'coppi', lin('#8f5136'), ((PR + .9) / 8, math.hypot(C + SB, RI - E0 + SB * pend)))
    for y0, y1, x0 in ((-.05, .22, SB), (-.35, -.05, .45)): X0, X1 = sorted((C + sg * C, C + sg * (C + x0))); p.box(X0, X1, E0 - SB * pend + y0, E0 - SB * pend + y1, -PR, .1, 'cemento', TEO, facce='sdb')
p.box(C - .12, C + .12, RI + .18, RI + .34, -PR, .8, 'coppi', lin('#8f5136'), facce='fsda')
o = ap(C, 4.5, E0 + .35, E0 + .36, r=2.2, inc=.0, telaio=TG); p.fondo(o, 'vetro', lin(TG), .03, None, .5) if False else [p.fondo(o, 'vetro', lin(TG), .03, l, .5) for l in (0, 1)]
p.ghiera(o, .3, 0, .12, TEC, 18); p.ghiera(dict(o, w=5.3, r=2.6), .16, 0, .2, TEC, 18); p.box(C - 2.9, C + 2.9, E0 + .12, E0 + .35, 0, .24, 'cemento', TEC)
for x in (-1, 1): p.box(C + x * 1.0 - .2, C + x * 1.0 + .2, E0 + .35, E0 + .36 + 2.2 * math.sqrt(1 - (1.0 / 2.25) ** 2), 0, .1, 'cemento', TEC, facce='fsd')
for x in (-.5, 0, .5, -1.6, 1.6): p.box(C + x - .03, C + x + .03, E0 + .35, E0 + .36 + 2.2 * math.sqrt(1 - (x / 2.25) ** 2), 0, .05, 'metallo', lin(TG), facce='f', liv=0)
for y in (.75, 1.45): w = 2.25 * math.sqrt(1 - (y / 2.2) ** 2); p.box(C - w, C + w, E0 + .35 + y - .03, E0 + .35 + y + .03, 0, .05, 'metallo', lin(TG), facce='f', liv=0)
