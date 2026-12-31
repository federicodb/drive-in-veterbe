# Schede dei luoghi, lette da landmark.py. s = metri da sinistra guardando il fronte; quote assolute di gioco. Dove non si legge nelle foto: STIMATO.
R = random.Random(11)
def zoccolo(p, h, sp=.09, tc=PEP, m0=0., m1=None):   # segue la via a tratti di un metro e mezzo
    m1 = p.L if m1 is None else m1; n = max(1, round((m1 - m0) / 1.5))
    for i in range(n): a, b = m0 + (m1 - m0) * i / n, m0 + (m1 - m0) * (i + 1) / n; g = max(p.terra(a), p.terra(b)); p.box(a, b, g - .6, g + h, 0, sp, 'pietra', tc, facce='fsda')
def giu(p): return min(p.terra(p.L * i / 8) for i in range(9)) - 1.2
# ================= PIAZZA DEL PLEBISCITO: palazzo della Prefettura (foto dell'utente 34, 35; ottobre 2025)
ROSA, SC = '#d9ab99', '#5e3a2c'; TPR = lin('#a8977f')
def prefettura(nome, a, b, W, centro=False):
    p = Pezzo(nome, a, b, ROSA); m = p.muro; g = giu(p); ops = []; pia = []; att = []; q = max(p.terra(x) for x, *_ in W)
    for x in W:
        c = abs(x[0] - p.L / 2) < .8 and centro
        if c: pia.append(ap(x[0], 1.35, -2.28, .85, cor='cur', tc=TPR, scuri=SC, dav=0))
        else: pia.append(ap(x[0], 1.3, -1.85, .75, cor='cur', tc=TPR, scuri=SC)); 
        pia.append(ap(x[0], 1.25, 3.0, 5.05, cor='semplice', tc=TPR, scuri=SC, l=.13)); att.append(ap(x[0], 1.0, 8.15, 9.75, cor=None, tc=TPR))
        if c: ops.append(ap(x[0], 2.3, g, -3.6, 'n', inc=1.4, tc=TPR, cor='semplice', dav=0))
        else: ops.append(ap(x[0], 1.25, -5.75, -3.95, cor='semplice', tc=TPR, grata=1, l=.12))
    p.parete(0, p.L, g, -2.55, 'intonaco', m, ops); p.parete(0, p.L, -2.55, 7.3, 'intonaco', m, pia); p.parete(0, p.L, 7.3, 11.05, 'intonaco', m, att)
    for o in ops + pia + att: p.apri(o, R, m)
    for x in W:                                      # a piano terra le finestre stanno in arcate appena rilevate
        if abs(x[0] - p.L / 2) < .8 and centro: continue
        if not centro:
            o = ap(x[0], 2.5, g, -4.3, r=.9); p.ghiera(o, .16, 0, .05, m)
            for sg in (-1, 1): e = x[0] + sg * 1.33; p.box(e - .08, e + .08, g, -4.3, 0, .05, 'intonaco', m, facce='fsd')
    p.cornice(0, p.L, -2.7, .3, .12, TPR); p.box(0, p.L, 2.25, 2.4, 0, .06, 'intonaco', m, facce='fab'); p.cornice(0, p.L, 7.25, .5, .5, TPR); p.cornice(0, p.L, 10.85, .3, .28, TPR); zoccolo(p, .55, .08, TPR)
    for e in ((.45, p.L - .45) if not centro else ()):    # lesene agli spigoli
        p.box(e - .42, e + .42, g, -2.7, 0, .09, 'intonaco', m, facce='fsd'); p.box(e - .42, e + .42, -2.4, 7.25, 0, .09, 'intonaco', m, facce='fsd')
    return p
prefettura('PrefE', (-153.4, 128.6), (-164.3, 123.8), [(3.4,), (8.3,)])
p = prefettura('PrefC', (-164.6, 124.5), (-182.8, 116.0), [(2.0,), (5.82,), (9.97,), (14.2,), (17.75,)], True)
for x in (8.55, 11.4): p.box(x - .2, x + .2, p.terra(x), -3.35, 0, .35, 'pietra', TPR); p.mensola(x, -2.5, .3, .8, .75, TPR)
p.balcone(8.0, 11.95, -2.3, 1.05, pietra=TPR); metti(p, 'scudo', 9.97, 7.7, .22, 90, 3.5, TPR, (2400, 300)); p.pluviale(.25, 7.2); p.pluviale(p.L - .25, 7.2)
for x, c in ((9.2, ('#1f6b3a', '#e8e6e0', '#b5262b')), (10.75, ('#1f3f8f',) * 3)):       # bandiere ferme sul balcone
    p.box(x - .025, x + .025, -1.3, 1.9, 1.0, 1.05, 'metallo', lin('#8a8a86'), facce='frsd')
    for i, k in enumerate(c): f = lambda t, y: (x + .05 + .28 * t * (1.8 - y) / 1.8 + .03 * math.sin(t * 5 + y * 2), y, 1.05 + .12 * math.sin(t * 4)); S = [f(i, .1 + .2 * (2 - i)), f(i + 1, .0 + .2 * (1 - i)), f(i + 1, 1.75), f(i, 1.8)]; p.quad(S, (0, 0, 1), 'cemento', lin(k)); p.quad(S, (0, 0, -1), 'cemento', lin(k))
prefettura('PrefO', (-182.6, 115.3), (-193.2, 109.7), [(3.5,), (8.5,)])
# ================= palazzo del Podestà (foto 36 e Commons, Daderot CC0; Sailko CC BY 3.0)
PSC = lin('#dba47c'); BUG = lin('#968a78')
p = Pezzo('PodS', (-169.28, 55.92), (-140.8, 63.9), '#dba47c'); g = giu(p); m = p.muro; ops = []; alte = []
for x in (4.8, 10.6, 20.3, 25.8): alte += [ap(x, 1.15, 1.2, 3.35, cor='tim', telaio='#5b4030'), ap(x + (.2 if x < 15 else -.2), .95, 6.2, 8.0, cor='pia', telaio='#5b4030', l=.1)]
CEN = ap(15.5, 1.95, 1.05, 3.9, r=.97, cor='semplice', telaio='#5b3a28', dav=0, l=.2); NIC = ap(23.4, 1.5, 1.9, 3.45, 'c', r=.75, inc=.16, cor='semplice', l=.1, dav=0); alte += [CEN, NIC]
for x in (4.4, 10.4, 20.6, 26.4): ops.append(ap(x, 1.2, -1.9, -.75, cor=None, telaio='#4b3a2e', dav=0, grata=x in (4.4,)))
ops += [ap(7.4, 1.75, g, -3.2, 'v', cor='pia', l=.2, dav=0), ap(15.5, 2.5, g, -3.0, 'v', r=1.25, inc=.5, cor='semplice', l=.34, dav=0), ap(20.55, 1.9, g, -3.9, 'v', r=.95, cor='semplice', dav=0, l=.2), ap(23.5, 1.85, g, -3.1, 'v', cor='pia', l=.22, dav=0), ap(11.4, 1.6, g, -3.4, 'v', cor='semplice', l=.16, dav=0, tenda='#e6dba6'), ap(18.3, 1.3, g, -3.6, 'v', cor='semplice', dav=0, l=.14)]
p.parete(0, p.L, g, .05, 'bugnato', BUG, ops); p.parete(0, p.L, .05, 9.85, 'intonaco', m, alte)
for o in ops: p.apri(o, R, BUG, 'bugnato')
for o in alte: p.apri(o, R, m)
p.cornice(0, p.L, 0, .3, .14, PEP); p.cornice(0, p.L, .78, .26, .12, PEP); zoccolo(p, .5, .1, PEP)
for sg in (-1, 1): p.box(15.5 + sg * 1.62 - .24, 15.5 + sg * 1.62 + .24, 1.05, 5.2, 0, .16, 'pietra', PEP); p.box(15.5 + sg * 1.62 - .3, 15.5 + sg * 1.62 + .3, 5.2, 5.6, 0, .26, 'pietra', PEPC); p.tornio(15.5 + sg * 1.62, .22, 5.18, [(.05, 0), (.2, .12), (.2, .3), (.1, .42)], PEPC, 8, liv=0)
p.cornice(13.45, 17.55, 5.6, .42, .4, PEP); p.timpano(15.5, 2.25, 6.02, 1.25, .42, PEP, True); metti(p, 'scudo', 15.5, 4.75, .18, 90, .62, PEPC, (500, 60))
p.balcone(12.75, 18.25, .95, 1.15, pietra=PEP, mens=0)
for x in (13.1, 14.35, 16.65, 17.9): p.mensola(x, .82, .34, 1.0, 1.05, PEP)
for x in (13.7, 15.5, 17.3): metti(p, 'scudo', x, -1.55 if x != 15.5 else -1.5, .14, 90, .75, PEPC, (420, 60))
p.gronda(9.9, 1.05, '#a8937c'); p.pluviale(2.6, 9.6, c='#6d4a3a'); p.pluviale(26.95 + .25, 9.6, c='#6d4a3a')
k = Pezzo('PodE', (-140.8, 63.9), (-138.3, 60.0), '#dba47c'); g = giu(k); a1 = [ap(2.75, 1.1, 1.2, 3.3, cor='tim', telaio='#5b4030'), ap(2.75, .75, 6.3, 7.6, cor='semplice', l=.1)]; a0 = [ap(2.7, 1.5, g, -3.6, 'n', inc=.5, cor='tim', dav=0, l=.2)]
k.parete(0, k.L, g, .05, 'conci', lin('#857b6d'), a0); k.parete(0, k.L, .05, 9.85, 'intonaco', PSC, a1)
for o in a0: k.apri(o, R, PEP, 'conci')
for o in a1: k.apri(o, R, PSC)
k.cornice(0, k.L, 0, .3, .14); k.cornice(0, k.L, .78, .26, .12); k.gronda(9.9, .8, '#a8937c')
# colonna col leone e la palma, stemmi sullo spigolo
def colonna_leone(p, m, d, y0, y1, ang, stemmi=()):
    g = min(p.terra(m, d), p.terra(m, d + .4)) - .1; p.box(m - .62, m + .62, g - .3, g + .32, d - .62, d + .62, 'pietra', PEPC); p.tornio(m, d, g + .32, [(.56, 0), (.56, .12), (.46, .2), (.44, .3), (.43, (y0 - g) * .45), (.37, y0 - g - 1.05), (.42, y0 - g - .98), (.42, y0 - g - .9), (.6, y0 - g - .5), (.66, y0 - g - .32)], PEPC, 16)
    p.box(m - .72, m + .72, y0, y0 + .16, d - .72, d + .72, 'pietra', PEPC); p.solido(m - .5, m + .5, g, y0, d - .5, d + .5); metti(p, 'stante', m, y0 + .16, d, ang, 1.18, PEP, (1700, 220)); metti(p, 'palma', m, y0 + .2, d - .45, ang, 1.35, PEP, (700, 90))
colonna_leone(p, 28.05, .82, -.55, 0, 90)
for x, y, s_ in ((27.7, 3.3, 1.5), (26.95, 3.1, .85)): metti(p, 'scudo', x, y, .12, 90, s_, PEP, (900, 110))
metti(k, 'scudo', .75, 3.0, .12, 90, .9, PEP, (700, 90)); metti(k, 'scudo', 2.75, -2.75, .2, 90, .8, PEPC, (420, 60))
# spigolo di fronte alla Prefettura: pilastro bugnato, colonna col leone (foto 34)
GRI = '#cbc3b2'
p = Pezzo('CanO', (-147.0, 110.4), (-148.9, 134.8), GRI); g = giu(p); m = p.muro; W = [4.6, 9.2, 13.8, 18.4, 22.6]; ops = []; pn = []; hi = []; t = 6.35
for i, x in enumerate(W): ops.append(ap(x, 2.1, g, max(p.terra(x) + 2.8, -4.4), 'v' if i % 2 == 0 else 's', cor='semplice', dav=0, l=.22)); pn.append(ap(x, 1.25, -1.3, .95, cor='tim', telaio='#7b6a58', scuri=None)); hi.append(ap(x, 1.0, 3.3, 4.9, cor='semplice', l=.13))
p.parete(0, p.L, g, -2.3, 'intonaco', lin('#b9b0a0'), ops); p.parete(0, p.L, -2.3, t, 'intonaco', m, pn + hi)
for o in ops: p.apri(o, R, lin('#b9b0a0'))
for o in pn + hi: p.apri(o, R, m)
p.cornice(0, p.L, -2.45, .28, .14); p.cornice(0, p.L, -1.75, .2, .1); p.box(0, 1.7, g, 1.9, 0, .22, 'bugnato', PEPS); p.cornice(-.1, 1.8, 1.9, .5, .45, PEPS); p.gronda(t + .15, .95, '#6b5442'); zoccolo(p, .5)
metti(p, 'scudo', 6.9, 2.4, .1, 90, 1.5, PEP, (900, 110))
n = Pezzo('CanN', (-126.6, 131.8), (-147.0, 110.4), GRI); g = giu(n); m = n.muro; W = [n.L - 3.6 - 4.1 * i for i in range(7)]; ops = [ap(x, 1.9, g, max(n.terra(x) + 2.7, -4.4), 'v' if i in (1, 3, 4) else 'p' if i == 2 else 's', cor='semplice', dav=0, l=.18, tenda='#2b2f36' if i == 1 else None) for i, x in enumerate(W)]; pn = [q for x in W for q in (ap(x, 1.15, -1.3, .85, cor='pia', scuri='#6d6656'), ap(x, 1.0, 3.2, 4.8, cor='semplice', l=.12, scuri='#6d6656'))]
n.parete(0, n.L, g, -2.3, 'intonaco', lin('#b9b0a0'), ops); n.parete(0, n.L, -2.3, t, 'intonaco', m, pn)
for o in ops: n.apri(o, R, lin('#b9b0a0'))
for o in pn: n.apri(o, R, m)
n.cornice(0, n.L, -2.45, .28, .14); n.box(n.L - 1.5, n.L, g, 1.9, 0, .22, 'bugnato', PEPS); n.cornice(n.L - 1.6, n.L + .1, 1.9, .5, .45, PEPS); n.gronda(t + .15, .95, '#6b5442'); zoccolo(n, .5)
# torre dell'orologio: muri ciechi di conci, quadrante quadrato a sud, mensole e ringhiera in cima, gabbia di ferro con la campana (Commons, Daderot)
TW = '#8d8471'
for nome, a, b in (('TorS', (-143.7, 56.1), (-138.3, 60.0)), ('TorE', (-138.3, 60.0), (-135.0, 55.0)), ('TorN', (-135.0, 55.0), (-140.4, 51.4)), ('TorO', (-140.4, 51.4), (-143.7, 56.1))):
    q = Pezzo(nome, a, b, TW); y0 = giu(q) if nome == 'TorE' else 8.6; fer = [ap(q.L * .55, .35, y, y + 1.1, 'n', inc=.3, dav=0) for y in ((15.5, 31.5) if nome in ('TorS', 'TorE') else (20.0,))]; q.parete(-.04, q.L + .04, y0, 36.9, 'conci', q.muro, fer, .04); [q.apri(dict(o, z=.04), R, PEPS, 'conci') for o in fer]
    [q.box(.3 + i * (q.L - .6) / 8 - .11, .3 + i * (q.L - .6) / 8 + .11, 36.0, 36.6, 0, .42, 'pietra', PEPS, facce='fsdb', liv=0) for i in range(9)]; q.box(-.5, q.L + .5, 36.6, 36.95, 0, .52, 'pietra', PEP); q.quad([(-.4, 36.97, .4), (q.L + .4, 36.97, .4), (q.L + .4, 37.95, .4), (-.4, 37.95, .4)], (0, 0, 1), 'ringhiera', FERRO, (q.L + .8, 1.)); q.box(0, q.L, 27.8, 28.0, 0, .12, 'pietra', PEP, facce='fab')
    if nome == 'TorS':
        cx, cy, z = q.L / 2, 23.2, .1; AZ = lin('#5f8fa3'); q.box(cx - 1.95, cx + 1.95, cy - 1.95, cy + 1.95, 0, z, 'cemento', AZ); q.box(cx - 1.7, cx + 1.7, cy - 1.7, cy + 1.7, z, z + .02, 'cemento', lin('#d9d3bd'), facce='f'); NU = 28
        for i in range(NU):
            A, B = i / NU * math.tau, (i + 1) / NU * math.tau; P = lambda r, a: (cx + r * math.sin(a), cy + r * math.cos(a), z + .04); q.quad([P(1.25, A), P(1.25, B), P(1.6, B), P(1.6, A)], (0, 0, 1), 'cemento', lin('#ece7d6')); q.quad([P(1.18, A), P(1.18, B), P(1.25, B), P(1.25, A)], (0, 0, 1), 'cemento', lin('#a5803a'))
        for i in range(12): a = i / 12 * math.tau; c, s_ = math.cos(a), math.sin(a); H = lambda u, v: (cx + u * c + v * s_, cy - u * s_ + v * c, z + .06); q.quad([H(-.045, 1.3), H(.045, 1.3), H(.045, 1.56), H(-.045, 1.56)], (0, 0, 1), 'cemento', lin('#26282c'))
        for a, l, w in ((-math.radians(63), .85, .07), (math.radians(-96), 1.2, .05)): c, s_ = math.cos(a), math.sin(a); H = lambda u, v: (cx + u * c + v * s_, cy - u * s_ + v * c, z + .09); q.quad([H(-w, -.2), H(w, -.2), H(w * .3, l), H(-w * .3, l)], (0, 0, 1), 'cemento', lin('#1c1d20'))
        for i in range(8):
            a, r0 = i / 8 * math.tau, 1.0; O = lambda r, y: (cx + r * math.cos(a), y, -3.0 + r * math.sin(a)); pf = [(1.0, 36.9), (.95, 39.0), (.55, 40.2), (.35, 41.0), (.06, 42.4)]
            for (r0, h0), (r1, h1) in zip(pf, pf[1:]): t0, t1 = O(r0, h0), O(r1, h1); q.quad([(t0[0] - .05, t0[1], t0[2]), (t0[0] + .05, t0[1], t0[2]), (t1[0] + .05, t1[1], t1[2]), (t1[0] - .05, t1[1], t1[2])], (0, 0, 1), 'metallo', FERRO); q.quad([(t0[0], t0[1], t0[2] - .05), (t0[0], t0[1], t0[2] + .05), (t1[0], t1[1], t1[2] + .05), (t1[0], t1[1], t1[2] - .05)], (1, 0, 0), 'metallo', FERRO); q.quad([(t0[0] - .05, t0[1], t0[2]), (t0[0] + .05, t0[1], t0[2]), (t1[0] + .05, t1[1], t1[2]), (t1[0] - .05, t1[1], t1[2])], (0, 0, -1), 'metallo', FERRO)
        q.tornio(cx, -3.0, 39.0, [(.55, 0), (.5, .1), (.38, .5), (.3, .85), (.1, 1.0)], lin('#5a5138'), 12, 'metallo'); q.box(cx - .03, cx + .03, 42.3, 44.0, -3.03, -2.97, 'metallo', FERRO, facce='frsd')
# ================= fioriere di ferro nero con bosso a cono o a palla ed edera (posizioni dalle foto 34-36)
def fioriere(nome, L_):
    p = Pezzo(nome, L_[0][:2], (L_[0][0] + 1, L_[0][1]), None, fronte=False)
    for i, (x, z, k) in enumerate(L_):
        m, d = x - L_[0][0], z - L_[0][1]; y = suolo(x, z); w = .47
        p.box(m - w, m + w, y + .16, y + .9, d - w, d + w, 'metallo', (.022, .022, .024), facce='frsd'); p.box(m - w - .03, m + w + .03, y + .86, y + .93, d - w - .03, d + w + .03, 'metallo', (.03, .03, .032), facce='frsdab'); p.box(m - w + .05, m + w - .05, y + .88, y + .94, d - w + .05, d + w - .05, 'cemento', lin('#3b2d22'), facce='a')
        for a in (-1, 1):
            for b in (-1, 1): p.box(m + a * w - .05, m + a * w + .05, y, y + .98, d + b * w - .05, d + b * w + .05, 'metallo', (.022, .022, .024), facce='frsda')
        foglia(p, 'cono' if k else 'palla', m, y + .94, d, i * 53, 1.05 if k else .95, lin('#2d3a20')); p.solido(m - w, m + w, y, y + 1.5, d - w, d + w)
def foglia(p, nome, m, y, d, ang, k, c, tri=(1300, 110)):
    n0 = [len(p.q[0]), len(p.q[1])]; metti(p, nome, m, y, d, ang, k, c, tri)
    for l in (0, 1):
        for q in p.q[l][n0[l]:]: q['t'] = T['foglie']
# segnano il bordo della corsia (chiesto il 31/12/2026): una fila continua a 4,3 m dalla linea di marcia sul lato della piazza, tre sul lato del palazzo; nessuna in mezzo (src/veneto.js, sistemaPlebiscito)
fioriere('Fior1', [(-154.7, 97.6, 0), (-155.1, 93.1, 1), (-155.1, 88.7, 0), (-157.6, 66.2, 0), (-161.4, 64.4, 1), (-164.9, 62.4, 0)])
fioriere('Fior2', [(-154.9, 84.2, 1), (-155.9, 79.9, 0), (-158.7, 76.4, 1), (-162.5, 74.1, 0), (-166.5, 72.0, 1), (-170.1, 69.4, 0)])
fioriere('Fior3', [(-154.9, 104.6, 1), (-155.0, 108.8, 0), (-155.2, 113.0, 1), (-155.4, 117.4, 1), (-172.7, 113.0, 0)])
# ================= PIAZZA DELLE ERBE (foto 37, 38 e Commons)
LIL, CEM = '#ddd3c6', lin('#b3aca1')
def lillaBase(p, ops, y): p.parete(0, p.L, giu(p), y, 'intonaco', CEM, ops); [p.apri(o, R, CEM) for o in ops]
p = Pezzo('LilS', (-70.5, -21.6), (-63.5, -18.1), LIL); g = giu(p); m = p.muro; ops = [ap(2.2, 1.9, g, -.98, 'v', r=.95, cor='semplice', l=.16, dav=0, inc=.35, tc=CEM), ap(5.85, 1.95, g, -.98, 'v', r=.95, cor='semplice', l=.16, dav=0, inc=.35, tc=CEM)]; up = [ap(1.6, 1.15, 1.0, 2.3, r=.57, cor='semplice', l=.12, telaio='#e2ddd2'), ap(4.0, .95, 1.1, 2.1, r=.47, cor='semplice', l=.12, telaio='#e2ddd2')]
LOG = [ap(1.35 + i * 1.08, .86, 4.75, 5.55, r=.43, cor='semplice', l=.09, dav=0, inc=.3, telaio='#e2ddd2') for i in range(4)]
lillaBase(p, ops, .72); p.parete(0, p.L, .72, 8.5, 'intonaco', m, up + LOG)
for o in up + LOG: p.apri(o, R, m)
def loggetta(p, LOG, h=.12):
    p.cornice(LOG[0]['m'] - .75, LOG[-1]['m'] + .75, 4.5, .24, .16)
    for a, b in zip(LOG, LOG[1:]): x = (a['m'] + b['m']) / 2; p.tornio(x, .06, 4.75, [(.11, 0), (.075, .08), (.07, .62), (.12, .78)], PEPC, 8, liv=0)
loggetta(p, LOG); p.cornice(0, p.L, .55, .32, .5, CEM); p.balaustra([(0, .42), (p.L, .42)], .87, 1.2, lin('#7e7a74')); p.tornio(3.0, .0, 7.05, [(.0, 0), (.0, 0)], PEP, 4)
o = ap(3.0, .5, 7.2, 7.2, 'n', r=.25, inc=.2); p.ghiera(o, .1, 0, .05, PEP); p.gronda(8.55, .35, '#8f8a86', travetti=False); zoccolo(p, .5, .06, CEM)
p = Pezzo('LilO', (-69.2, -29.1), (-70.5, -21.6), LIL); g = giu(p); ops = [ap(5.35, 2.7, g, -.35, 'v', cor='semplice', l=.12, dav=0, tc=CEM), ap(1.8, 2.5, g, -.35, 'v', cor='semplice', l=.12, dav=0, tc=CEM)]; up = [ap(4.7, 1.15, 1.35, 3.35, cor='tim', telaio='#e2ddd2'), ap(1.5, 1.15, 1.35, 3.35, cor='tim', telaio='#e2ddd2')]; LOG = [ap(3.7 + i * .95, .76, 4.75, 5.55, r=.38, cor='semplice', l=.08, dav=0, inc=.3, telaio='#e2ddd2') for i in range(4)]
lillaBase(p, ops, .72); p.parete(0, p.L, .72, 8.2, 'intonaco', m, up + LOG); [p.apri(o, R, m) for o in up + LOG]; loggetta(p, LOG); p.cornice(0, p.L, .55, .32, .22, CEM); p.gronda(8.35, 1.1, '#5d4736'); zoccolo(p, .5, .06, CEM)
p = Pezzo('Bianco', (-63.5, -18.1), (-49.7, -11.8), '#e9e2d0'); g = giu(p); m = p.muro; GS = '#8f9ba6'; ops = [ap(2.6, 2.5, g, .1, 'v', cor='semplice', l=.26, dav=0), ap(5.6, .9, g, -.9, 's', cor='semplice', dav=0, l=.1), ap(7.95, 1.1, g, -.35, 'p', r=.55, cor='semplice', l=.2, dav=0), ap(12.6, 2.2, g, -.1, 's', cor='semplice', l=.24, dav=0)]
up = [ap(8.6, 1.1, 1.3, 3.6, cor='pia', scuri=GS, dav=0)] + [ap(x, 1.05, 2.2, 4.2, cor='pia', scuri=GS, l=.12) for x in (2.9, 13.0)] + [ap(x, 1.0, y, y + 1.8, cor='semplice' if y < 6 else None, scuri=GS, l=.11) for x in (2.9, 8.5, 13.0) for y in (5.3, 8.5)]
p.parete(0, p.L, g, 11.7, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.balcone(7.45, 9.75, 1.27, .8, mens=2); p.gronda(11.85, .55, '#a79a86'); p.pluviale(6.6, 11.6, c='#8a8276'); p.pluviale(p.L - .2, 11.6, c='#8a8276'); zoccolo(p, .35, .04, lin('#c9b7a4'))
p = Pezzo('Giallo', (-47.9, -7.4), (-54.6, 6.3), '#e6cb8e'); g = giu(p); m = p.muro; ops = [ap(2.9, 2.0, g, .05, 'v', dav=0, tenda='#16181b'), ap(5.9, 2.0, g, .05, 'v', dav=0, tenda='#16181b'), ap(12.1, 1.9, g, -.2, 's', cor='semplice', l=.42, dav=0)]
up = [ap(x, 1.15, 2.75, 4.5, scuri=GS, l=.1) for x in (2.3, 6.9, 11.9)] + [ap(x, 1.05, 6.35, 7.95, 'i', scuri=GS, cor='semplice', l=.12) for x in (2.0, 6.8, 11.9)]
p.parete(0, p.L, g, 8.75, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.gronda(8.9, .75, '#6b5442'); p.pluviale(9.4, 8.7, c='#7a4a34'); p.pluviale(.2, 8.7, c='#7a4a34'); zoccolo(p, .4, .05, lin('#a99a78'))
# crema con bugnato leggero e giardino pensile
CRE = '#e6d8a8'; CB = lin('#ddcfa4'); VAPS = '#9aa6ad'
def crema(nome, a, b, W, m1, negozi, porta=None):
    p = Pezzo(nome, a, b, CRE); g = giu(p); m = p.muro; ops = [ap(x, w, g, .35, 'v', cor='semplice', l=.12, dav=0, tc=CB) for x, w in negozi] + ([ap(porta, 1.4, g, -.6, 'p', r=.7, cor='semplice', l=.2, dav=0, tc=CB)] if porta else []); up = [ap(x, 1.1, y, y + h, cor='pia' if y < 5 else 'semplice', scuri=VAPS, l=.12, tc=CB) for x in W for y, h in ((3.4, 2.1), (6.95, 1.9))]
    p.parete(0, m1, g, 1.7, 'bugnato', CB, ops); p.parete(0, m1, 1.7, 12.35, 'intonaco', m, up); [p.apri(o, R, CB, 'bugnato') for o in ops]; [p.apri(o, R, m) for o in up]
    p.cornice(0, m1, 1.6, .5, .16, CB); p.box(0, m1, 5.95, 6.1, 0, .05, 'cemento', CB, facce='fab'); p.cornice(0, m1, 12.0, .55, .5, CB); zoccolo(p, .9, .05, lin('#b98a72'), 0, m1); return p
p = crema('CremaN', (-46.9, 14.9), (-71.5, 1.6), [27.97 - x for x in (2.73, 5.7, 8.5, 11.4, 14.3, 17.2, 20.1, 23, 25.8)], 27.97, [(27.97 - 3.0, 1.6), (27.97 - 6.1, 1.6), (27.97 - 12.6, 1.8), (27.97 - 16.4, 1.8), (27.97 - 21.4, 1.8)], 27.97 - 9.2); p.balcone(27.97 - 9.8, 27.97 - 7.2, 3.35, .8, mens=2)
p.balaustra([(27.97 - 6.2, .2), (27.97, .2)], 12.55, 1.05, CB)
w = crema('CremaO', (-71.5, 1.6), (-76.5, 13.95), [1.9, 4.55, 7.2], 8.5, [(1.85, 1.5), (4.55, 1.5), (7.2, 1.4)]); w.balaustra([(0, .2), (8.5, .2)], 12.55, 1.05, CB)
w.box(0, 8.5, 10.2, 12.55, -5.9, -.02, 'intonaco', w.muro, facce='rda')
for i, (x, d, s_) in enumerate(((1.2, -.9, 1.0), (2.7, -.7, .8), (4.4, -1.1, 1.25), (6.1, -.8, .9), (7.6, -1.0, 1.1), (3.4, -3.2, 1.3), (6.6, -3.5, 1.4))): foglia(w, 'palla', x, 12.75, d, i * 71, s_, lin('#394a29'), (420, 60))
ros = lin('#cb8a70'); g = giu(w); ops = [ap(10.9, 1.5, g, -.4, 'v', cor='semplice', dav=0, l=.12)]; up = [ap(10.9, 1.0, 2.0, 4.1, cor='semplice', telaio='#4c5a50', dav=0), ap(10.9, .95, 5.9, 6.9, r=.45, cor='semplice', l=.1)]; w.parete(8.5, w.L, g, 8.2, 'intonaco', ros, ops + up); [w.apri(o, R, ros) for o in ops + up]; w.balcone(9.9, 11.9, 1.97, .7); w.gronda(8.35, .5, m0=8.5)
p = Pezzo('Arancio', (-76.7, 13.8), (-85.0, 11.0), '#dc8a55'); g = giu(p); m = p.muro; ops = [ap(5.2, 2.7, g, .35, 'v', cor='semplice', dav=0, l=.2), ap(1.7, 1.3, g, -.5, 'v', dav=0)]; up = [ap(5.05, 1.2, 2.07, 4.35, cor='tim', scuri='#a9b0b0', dav=0, mossi=0), ap(5.0, 1.05, 6.0, 7.8, cor='semplice', scuri='#a9b0b0', mossi=0), ap(1.6, .9, 2.6, 4.2, 'i', scuri='#a9b0b0'), ap(1.6, .9, 6.1, 7.6, 'i', scuri='#a9b0b0')]
p.parete(0, p.L, g, 9.45, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.balcone(3.85, 6.25, 2.05, .85, mens=2); p.gronda(9.6, .7, '#7a5238'); p.pluviale(p.L - .2, 9.4, c='#7a4a34'); zoccolo(p, .45, .06)
p.quad([(0, 9.95, -.7), (p.L, 9.95, -.7), (p.L, 10.95, -.7), (0, 10.95, -.7)], (0, 0, 1), 'ringhiera', FERRO, (p.L, 1.))
# palazzo di peperino con le arcate e palazzina rosa dirimpetto (Commons, Croberto68)
def grigio(nome, a, b, W, N_, y, t):
    p = Pezzo(nome, a, b, '#7a746b'); g = giu(p); c = p.muro; ops = [ap(x, 2.7, g, .0, 'v', cor='semplice', l=.2, dav=0) for x in N_]; up = [ap(x, 1.3, y, y + 1.55, r=.65, cor='semplice', l=.22, telaio='#7a4b30') for x in W] + [ap(x, .85, t - 1.75, t - .75, telaio='#7a4b30') for x in W]
    p.parete(0, p.L, g, t, 'conci', c, ops + up); [p.apri(o, R, PEPS, 'conci') for o in ops + up]; p.cornice(0, p.L, y - .3, .24, .14, PEPS); p.cornice(0, p.L, t - 2.15, .25, .16, PEPS)
    for i in range(int(p.L / .55)): p.box(.2 + i * .55, .42 + i * .55, t - 2.45, t - 2.15, 0, .13, 'pietra', PEPS, facce='fsdb', liv=0)
    p.gronda(t + .1, .9, '#4d3b2d'); return p
grigio('Grigio1', (-80.2, -18.6), (-75.7, -27.3), [2.4, 7.2], [2.4, 7.2], 1.9, 7.5); grigio('Grigio2', (-75.7, -27.3), (-71.4, -38.6), [2.2, 6.0, 9.8], [2.2, 6.0, 9.8], 1.9, 7.5)
p = Pezzo('Rosa', (-88.3, -7.9), (-83.7, -15.6), '#dd9674'); g = giu(p); m = p.muro; BI = lin('#e6dcc8'); ops = [ap(x, 2.5, g, .1, 'v', cor='semplice', l=.16, dav=0, tc=PEP) for x in (2.5, 6.5)]; up = [q for x in (2.5, 6.5) for q in (ap(x, 1.15, 1.72, 4.0, cor='pia', scuri='#7d8a90', dav=0, tc=BI), ap(x, 1.1, 5.7, 7.6, cor='semplice', scuri='#7d8a90', tc=BI), ap(x, 1.0, 8.6, 9.8, cor='semplice', tc=BI, l=.1))]
p.parete(0, p.L, g, 10.7, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.balcone(1.2, 7.8, 1.7, .85, mens=4); p.cornice(0, p.L, .95, .25, .1, BI); p.cornice(0, p.L, 5.0, .2, .08, BI); p.cornice(0, p.L, 10.45, .4, .45, BI)
for i in range(22): p.box(0, .5 if i % 2 else .32, 1.3 + i * .42, 1.3 + i * .42 + .38, 0, .04, 'cemento', BI, facce='fda', liv=0); p.box(p.L - (.5 if i % 2 else .32), p.L, 1.3 + i * .42, 1.3 + i * .42 + .38, 0, .04, 'cemento', BI, facce='fsa', liv=0)
# fontana dei Leoni: pedana ottagona, vasca mistilinea, pila a volute, quattro leoni con la palla, due tazze e pigna
f = Pezzo('Leoni', (-67.1, -8.3), (-66.1, -8.3), None, fronte=False); BA = suolo(-67.1, -8.3); y0 = min(suolo(-67.1 + 4.9 * math.cos(a), -8.3 + 4.9 * math.sin(a)) for a in np.arange(0, 6.3, .3)); yp = max(suolo(-67.1 + 4.9 * math.cos(a), -8.3 + 4.9 * math.sin(a)) for a in np.arange(0, 6.3, .3)) + .13
def mist(th):                                       # quattro lobi e quattro spigoli
    c, s_ = abs(math.cos(th)), abs(math.sin(th)); q = .74 / max(c, s_); mx, mn = max(c, s_), min(c, s_); d = .5 * .5 - .55 * .55 * mn * mn; return max(q, .55 * mx + math.sqrt(d) if d > 0 else 0)
GF = lin('#7f7b74'); GO = lin('#6f5f4a'); ott = lambda k: [(4.9 * k * math.cos(math.pi / 8 + i * math.pi / 4), 4.9 * k * math.sin(math.pi / 8 + i * math.pi / 4)) for i in range(8)]
for (a, b) in zip(ott(1), ott(1)[1:] + ott(1)[:1]):
    n = (a[0] + b[0], 0, a[1] + b[1]); k = .92; f.quad([(a[0], y0 - .3, a[1]), (b[0], y0 - .3, b[1]), (b[0], yp - .15, b[1]), (a[0], yp - .15, a[1])], n, 'pietra', GF); f.quad([(a[0], yp - .15, a[1]), (b[0], yp - .15, b[1]), (b[0] * k, yp - .15, b[1] * k), (a[0] * k, yp - .15, a[1] * k)], (0, 1, 0), 'pietra', GF); f.quad([(a[0] * k, yp - .15, a[1] * k), (b[0] * k, yp - .15, b[1] * k), (b[0] * k, yp + .02, b[1] * k), (a[0] * k, yp + .02, a[1] * k)], n, 'pietra', GF)
    for t0, t1 in ((.92, .8), (.8, .55)): f.quad([(a[0] * t0, yp + (1 - t0) * .25, a[1] * t0), (b[0] * t0, yp + (1 - t0) * .25, b[1] * t0), (b[0] * t1, yp + (1 - t1) * .25, b[1] * t1), (a[0] * t1, yp + (1 - t1) * .25, a[1] * t1)], (0, 1, 0), 'pietra', GF)
RV = 2.95; NN = 64; f.tornio(0, 0, yp, [(RV + .55, 0), (RV + .55, .2), (RV + .48, .27), (RV + .1, .27)], GF, NN, forma=mist); f.tornio(0, 0, yp, [(RV + .02, .27), (RV + .02, .42), (RV - .16, .5), (RV - .12, .66), (RV + .08, .82), (RV + .1, .95), (RV - .02, 1.06), (RV + .14, 1.13), (RV + .14, 1.24), (RV - .3, 1.24), (RV - .34, .9)], GF, NN, forma=mist)
f.tornio(0, 0, yp, [(RV - .32, 1.06), (.05, 1.061)], (.03, .035, .03), NN, 'vetrina' if False else 'metallo', forma=mist)
f.tornio(0, 0, yp + .9, [(1.05, 0), (1.05, .28), (.85, .36), (.55, .5), (.5, 1.7), (.8, 1.86), (1.0, 1.95), (1.0, 2.06), (.3, 2.06)], GO, 16, forma=lambda a: 1 + .06 * math.cos(4 * a))
for i in range(4):
    a = i * math.pi / 2 + math.pi / 4; c, s_ = math.cos(a), math.sin(a); L_ = lambda r, t, y: (r * c - t * s_, y, r * s_ + t * c); w = .27      # mensolone a voluta sotto ogni leone
    pf = [(.55, 1.05), (.98, 1.12), (.95, 1.5), (.78, 1.9), (.95, 2.3), (1.42, 2.55), (1.52, 2.72), (1.5, 2.86), (.4, 2.86)]
    for (r0, h0), (r1, h1) in zip(pf, pf[1:]): f.quad([L_(r0, -w, yp + h0), L_(r0, w, yp + h0), L_(r1, w, yp + h1), L_(r1, -w, yp + h1)], ((h1 - h0) * c, r0 - r1, (h1 - h0) * s_), 'pietra', GO if h0 < 2.2 else GF)
    for sg in (-1, 1):
        for (r0, h0), (r1, h1) in zip(pf[:-2], pf[1:-1]): f.quad([L_(.35, sg * w, yp + h0), L_(r0, sg * w, yp + h0), L_(r1, sg * w, yp + h1), L_(.35, sg * w, yp + h1)], (-s_ * sg, 0, c * sg), 'pietra', GO)
    e = 1.08; S = [L_(.3, -.42, 0), L_(1.68, -.42, 0), L_(1.68, .42, 0), L_(.3, .42, 0)]; h = yp + 2.86
    for j in range(4): A, B = S[j], S[(j + 1) % 4]; n = (B[2] - A[2], 0, A[0] - B[0]); mid = ((A[0] + B[0]) / 2 - .99 * c, (A[2] + B[2]) / 2 - .99 * s_); sg = 1 if n[0] * mid[0] + n[2] * mid[1] > 0 else -1; f.quad([(A[0], h, A[2]), (B[0], h, B[2]), (B[0], h + .13, B[2]), (A[0], h + .13, A[2])], (n[0] * sg, 0, n[2] * sg), 'pietra', GF)
    f.quad([(q[0], h + .13, q[2]) for q in S], (0, 1, 0), 'pietra', GF); f.quad([(q[0], h, q[2]) for q in S], (0, -1, 0), 'pietra', GF)
    metti(f, 'seduto', 1.12 * c, h + .13, 1.12 * s_, math.degrees(a), 1.02, lin('#8f8b83'), (1300, 170)); P = L_(1.5, -.13, 0); f.tornio(P[0], P[2], h + .13, [(.0, 0), (.12, .04), (.17, .14), (.17, .2), (.12, .3), (0, .34)], lin('#a9a59c'), 10)
    metti(f, 'scudo', (RV - .02) * 1.0 * math.cos(i * math.pi / 2), yp + .42, (RV + .02) * math.sin(i * math.pi / 2), i * 90, .5, GF, (420, 60))
f.tornio(0, 0, yp + 2.9, [(.36, 0), (.3, .3), (.24, .75), (.32, .85), (1.02, 1.16), (1.08, 1.24), (1.08, 1.3), (.95, 1.3), (.3, 1.18)], GO, 18); f.tornio(0, 0, yp + 4.05, [(.2, 0), (.13, .2), (.13, .42), (.5, .64), (.54, .7), (.5, .72), (.12, .7), (.1, .85), (.2, .95), (.21, 1.1), (.12, 1.25), (0, 1.36)], lin('#4d4238'), 14)
f.solido(-2.35, 2.35, yp - .5, yp + 1.15, -2.35, 2.35); f.solido(-2.9, 2.9, yp - .5, yp + 1.15, -1.3, 1.3); f.solido(-1.3, 1.3, yp - .5, yp + 1.15, -2.9, 2.9); f.solido(-1.1, 1.1, yp + 1, yp + 4.6, -1.1, 1.1)
# ================= PIAZZA DELLA ROCCA: fontana di San Pietro (foto dell'utente; pianta: ortofoto 2014-2023, ottagono di 15,7 m con quattro bracci e quattro scalinate). Altezze STIMATE dalla foto sul diametro della tazza
RX, RZ = -126.0, -465.5; f = Pezzo('Rocca', (RX, RZ), (RX + 1, RZ), None, fronte=False); giri = np.arange(0, 6.3, .2); y0 = min(suolo(RX + 7.8 * math.cos(a), RZ + 7.8 * math.sin(a)) for a in giri); yp = max(suolo(RX + 7.8 * math.cos(a), RZ + 7.8 * math.sin(a)) for a in giri) + .12
GS, GC, GB, GN = lin('#75736c'), lin('#8f8d85'), lin('#aeaca3'), lin('#3d3e38'); ott8 = lambda th: 1 / math.cos((th + math.pi / 8) % (math.pi / 4) - math.pi / 8)
f.tornio(0, 0, yp, [(7.85, y0 - yp - .3), (7.85, 0), (7.5, .02), (7.35, -.06), (3.4, -.03)], GC, 32, forma=ott8)                       # pedana col bordo chiaro
AP, YT = 3.75, 1.5
f.tornio(0, 0, yp, [(AP, -.3), (AP, YT)], GS, 32, 'conci', forma=ott8); f.tornio(0, 0, yp, [(AP, YT), (AP - .5, YT + .01)], GC, 32, forma=ott8)
P0 = AP - .42; f.tornio(0, 0, yp + YT, [(P0 + .12, 0), (P0 + .12, .12), (P0, .18), (P0 - .02, .68), (P0 + .1, .76), (P0 + .24, .84), (P0 + .26, .98), (P0 + .16, 1.03), (P0 - .28, 1.03), (P0 - .3, .5)], GS, 32, forma=ott8)      # parapetto della vasca alta
f.tornio(0, 0, yp + YT, [(P0 - .27, .84), (.05, .841)], (.03, .035, .03), 32, 'metallo', forma=ott8)
def blocco(a, r0, r1, t0, t1, h0, h1, tinta, tipo='pietra', h1b=None):   # parallelepipedo in un braccio: a direzione, r lungo il raggio, t di lato; h1b = quota della testa esterna, se in pendenza
    c, s_ = math.cos(a), math.sin(a); Q = lambda r, t, y: (r * c - t * s_, yp + y, r * s_ + t * c); e = h1 if h1b is None else h1b
    f.quad([Q(r0, t0, h1), Q(r1, t0, e), Q(r1, t1, e), Q(r0, t1, h1)], (0, 1, 0), tipo, tinta); nt, nh = max(1, math.ceil((t1 - t0) / .5)), max(1, math.ceil((e - h0) / .35)); T_, H_ = (lambda i: t0 + (t1 - t0) * i / nt), (lambda j: h0 + (e - h0) * j / nh)
    for i in range(nt):      # a riquadri: con quattro soli vertici negli spigoli l'ombra cotta anneriva tutto il pannello
        for j in range(nh): f.quad([Q(r1, T_(i), H_(j)), Q(r1, T_(i + 1), H_(j)), Q(r1, T_(i + 1), H_(j + 1)), Q(r1, T_(i), H_(j + 1))], (c, 0, s_), tipo, tinta)
    f.quad([Q(r0, t0, h0), Q(r0, t1, h0), Q(r0, t1, h1), Q(r0, t0, h1)], (-c, 0, -s_), tipo, tinta)
    for t, sg in ((t0, -1), (t1, 1)): f.quad([Q(r0, t, h0), Q(r1, t, h0), Q(r1, t, e), Q(r0, t, h1)], (-s_ * sg, 0, c * sg), tipo, tinta)
def voluta(a, t, w):   # pilastro di testa con la mensola a ricciolo, inclinato verso fuori
    S = [(5.75, 1.3), (6.02, 1.34), (6.2, 1.22), (6.22, 1.02), (6.1, .86), (6.12, .6), (6.3, .36), (6.5, .2), (6.52, -.1)]; c, s_ = math.cos(a), math.sin(a); Q = lambda r, q, y: (r * c - q * s_, yp + y, r * s_ + q * c)
    for (r0, h0), (r1, h1) in zip(S, S[1:]): f.quad([Q(r0, t - w, h0), Q(r0, t + w, h0), Q(r1, t + w, h1), Q(r1, t - w, h1)], ((h0 - h1) * c, r1 - r0, (h0 - h1) * s_), 'pietra', GC)
    for sg in (-1, 1): [f.quad([Q(5.7, t + sg * w, h0), Q(r0, t + sg * w, h0), Q(r1, t + sg * w, h1), Q(5.7, t + sg * w, h1)], (-s_ * sg, 0, c * sg), 'pietra', GC) for (r0, h0), (r1, h1) in zip(S, S[1:])]
    blocco(a, 5.62, 6.1, t - w - .05, t + w + .05, 1.34, 1.46, GC); P = Q(5.86, t, 0); f.tornio(P[0], P[2], yp + 1.46, [(.2, 0), (.16, .08), (.2, .2), (0, .3)], GC, 10)
for i in range(4):
    a = i * math.pi / 2; c, s_ = math.cos(a), math.sin(a)                    # bracci: due muri con le volute, in mezzo la vasca bassa di marmo chiaro e la bocca scura
    for sg in (-1, 1): blocco(a, AP - .1, 5.7, sg * 2.35 - .24, sg * 2.35 + .24, -.1, 1.5, GS, 'conci', 1.3); blocco(a, AP - .1, 5.72, sg * 2.35 - .3, sg * 2.35 + .3, 1.5, 1.6, GC, h1b=1.4); voluta(a, sg * 2.35, .25)
    blocco(a, 5.05, 5.3, -2.12, 2.12, -.1, .98, GB); blocco(a, 4.98, 5.4, -2.12, 2.12, .98, 1.1, GC); blocco(a, 5.3, 5.38, -2.12, 2.12, -.1, .14, GC); [blocco(a, 5.3, 5.36, t - .09, t + .09, .14, .98, GC) for t in (-2.02, -.7, .7, 2.02)]
    blocco(a, AP - .05, 5.0, -2.1, 2.1, .3, .84, (.03, .035, .03), 'metallo'); blocco(a, AP - .02, AP + .04, -1.15, 1.15, .84, 1.4, GN); blocco(a, AP - .02, AP + .2, -1.35, 1.35, 1.38, 1.5, GC)
    metti(f, 'scudo', (AP + .1) * c, yp + 1.02, (AP + .1) * s_, math.degrees(a), .42, GC, (420, 60))
    b = a + math.pi / 4; n = 8; h = YT / n                                   # scalinate sulle diagonali, scure d'acqua e di muschio, coi fianchi in pendenza
    for j in range(n): blocco(b, AP - .1, AP + .3 * (n - j), -1.5, 1.5, h * j - (.2 if j == 0 else 0), h * (j + 1), lin('#66665c') if j % 2 else lin('#6e6e64'))
    for sg in (-1, 1): blocco(b, AP - .1, AP + 2.35, sg * 1.68 - .18, sg * 1.68 + .18, -.1, 1.72, GC, h1b=.42); blocco(b, AP + 2.35, AP + 2.75, sg * 1.68 - .22, sg * 1.68 + .22, -.1, .55, GC)
    metti(f, 'scudo', (P0 + .06) * math.cos(b), yp + YT + .45, (P0 + .06) * math.sin(b), math.degrees(b), .5, GC, (420, 60))
Y1 = yp + YT; lobi = lambda k, q: lambda th: 1 + q * math.cos(k * th)
f.tornio(0, 0, Y1 + .6, [(1.25, 0), (1.25, .42), (1.12, .5), (.98, .62)], GC, 32, forma=ott8); f.tornio(0, 0, Y1, [(.98, 1.2), (.86, 1.3), (.72, 1.45), (.66, 2.2), (.72, 2.7), (.95, 2.95), (1.02, 3.05)], GS, 32, forma=lobi(8, .06))
f.tornio(0, 0, Y1, [(1.02, 3.05), (1.35, 3.18), (1.85, 3.5), (2.15, 3.9), (2.2, 4.02)], GS, 48, forma=lobi(24, .012)); f.tornio(0, 0, Y1, [(2.2, 4.02), (2.3, 4.08), (2.33, 4.2), (2.26, 4.3), (2.12, 4.3), (2.0, 4.1), (.5, 4.02)], GC, 48); f.tornio(0, 0, Y1, [(2.1, 4.2), (.05, 4.201)], (.03, .035, .03), 32, 'metallo')
[metti(f, 'scudo', 2.27 * math.cos(q), Y1 + 3.98, 2.27 * math.sin(q), math.degrees(q), .3, GC, (300, 40)) for q in (i * math.pi / 4 + math.pi / 8 for i in range(8))]
f.tornio(0, 0, Y1, [(.72, 4.1), (.72, 4.55), (.62, 4.65), (.6, 5.0), (.68, 5.15), (.7, 5.3), (.52, 5.4), (.4, 5.5)], GS, 32, forma=lobi(4, .09)); f.tornio(0, 0, Y1, [(.4, 5.5), (.5, 5.62), (.46, 5.86), (.3, 6.05), (.24, 6.2), (.34, 6.3)], GC, 24, forma=lobi(12, .03))
f.tornio(0, 0, Y1, [(.34, 6.3), (.6, 6.42), (.84, 6.66), (.9, 6.84), (.93, 6.95), (.88, 7.02), (.78, 7.0), (.2, 6.9)], GS, 32, forma=lobi(16, .015)); f.tornio(0, 0, Y1, [(.2, 6.9), (.14, 7.1), (.24, 7.22), (.16, 7.32), (.3, 7.5), (.2, 7.52), (.08, 7.45), (.1, 7.62), (0, 7.74)], GS, 16, forma=lobi(4, .22))
[metti(f, 'scudo', .74 * math.cos(q), Y1 + 5.05, .74 * math.sin(q), math.degrees(q), .42, GC, (420, 60)) for q in (i * math.pi / 2 + math.pi / 4 for i in range(4))]
f.solido(-AP, AP, yp - .5, yp + YT + 1, -1.6, 1.6); f.solido(-1.6, 1.6, yp - .5, yp + YT + 1, -AP, AP); f.solido(-2.75, 2.75, yp - .5, yp + YT + 1, -2.75, 2.75); f.solido(-5.4, 5.4, yp - .5, yp + 1.2, -2.6, 2.6); f.solido(-2.6, 2.6, yp - .5, yp + 1.2, -5.4, 5.4); f.solido(-6.3, 6.3, yp - .5, yp + 1.3, -2.6, -2.1); f.solido(-6.3, 6.3, yp - .5, yp + 1.3, 2.1, 2.6); f.solido(-2.6, -2.1, yp - .5, yp + 1.3, -6.3, 6.3); f.solido(2.1, 2.6, yp - .5, yp + 1.3, -6.3, 6.3); f.solido(-1.1, 1.1, yp + 1, yp + 9, -1.1, 1.1)
# ================= VIA SAFFI, slargo dell'Archetto: casa Poscia col profferlo, casa crema con la terrazza, androne, bastione (foto 33)
p = Pezzo('Poscia', (-37.9, 196.5), (-28.1, 197.05), '#978b78'); g = giu(p); c = p.muro; q0 = 7.75; ops = [ap(4.45, 1.15, q0, 9.55, 'p', r=.57, cor='semplice', l=.26, dav=0), ap(1.6, 1.5, g, 5.4, 'p', r=.75, cor='semplice', l=.28, dav=0), ap(1.7, 1.0, 8.6, 10.2, 'f', r=.5, cor='semplice', l=.2), ap(4.1, .6, 11.4, 12.6, r=.3, cor='semplice', l=.16), ap(4.95, .6, 11.4, 12.6, r=.3, cor='semplice', l=.16), ap(8.2, .8, 11.6, 12.9, cor='semplice', l=.14), ap(2.2, .7, 14.1, 15.2, cor='semplice', l=.12), ap(6.8, .7, 14.1, 15.2, cor='semplice', l=.12), ap(8.0, .7, 8.7, 9.6, cor='semplice', l=.12)]
p.parete(0, p.L, g, 17.3, 'conci', c, ops); [p.apri(o, R, PEP, 'conci') for o in ops]; p.cornice(0, p.L, 11.0, .24, .14); p.gronda(17.4, .5, '#6d5a48')
D = 1.35; m0, m1 = 5.5, 9.55; gs = p.terra(m1, .7); ns = max(8, round((q0 - gs) / .19)); h = (q0 - gs) / ns; pd = (m1 - m0) / ns      # la rampa sale da destra verso il pianerottolo
for i in range(ns): b = m1 - i * pd; y = gs + (i + 1) * h; p.box(m0, b, y - h, y, 0, D - .18, 'pietra', PEPC, facce='da', liv=None); p.box(b - pd, b, gs - .4, y + .85, D - .18, D, 'conci', c, facce='fr'); p.quad([(b - pd, y + .85 + h, D - .18), (b, y + .85, D - .18), (b, y + .85, D), (b - pd, y + .85 + h, D)], (0, 1, 0), 'pietra', PEP); p.quad([(b - pd, y + .85, D), (b, y + .85, D), (b - pd, y + .85 + h, D), (b - pd, y + .85 + h, D)], (0, 0, 1), 'conci', c); p.quad([(b - pd, y + .85, D - .18), (b, y + .85, D - .18), (b - pd, y + .85 + h, D - .18), (b - pd, y + .85 + h, D - .18)], (0, 0, -1), 'conci', c)
p.box(m1 - .02, m1 + .1, gs - .3, gs + 1.15, D - .3, D + .06, 'pietra', PEPC); g2 = p.terra(4.3, D)
A = ap(4.35, 1.5, g2 - .5, 5.6, 'n', r=.75, inc=1.2, z=D, dav=0, cor='semplice', l=.24); p.parete(3.2, m0, g2 - .5, q0, 'conci', c, [A], D); p.apri(A, R, PEP, 'conci'); p.quad([(3.2, g2 - .5, 0), (3.2, g2 - .5, D), (3.2, q0, D), (3.2, q0, 0)], (-1, 0, 0), 'conci', c, (D, 3), [(1, 30), (1 + D, 30), (1 + D, 34), (1, 34)])
p.box(.2, m0, q0 - .22, q0, 0, D + .06, 'pietra', PEPC); [p.mensola(x, q0 - .22, .26, D * .9, .75, PEP) for x in (.45, 1.3, 2.15, 2.95)]; p.balaustra([(.26, D - .04), (m0, D - .04)], q0, .95, PEP); p.balaustra([(.3, 0), (.3, D - .04)], q0, .95, PEP)
for i, x in enumerate((.6, 1.2, 1.9, 2.6, 3.2, 5.2)): p.tornio(x, D + .02, q0 + .95, [(.09, 0), (.13, .2), (.11, .21)], lin('#a5583a'), 8, 'cemento', 0); foglia(p, 'palla', x, q0 + 1.18, D + .02, i * 60, .32, lin('#4a6a2c') if i % 2 else lin('#7e3a30'), (160, 30))
p.solido(m0 - .1, m1, gs - .4, gs + (q0 - gs) * .5, 0, D); p.solido(3.2, m0 + 1.9, gs + 1, q0, 0, D); p.solido(3.2, m0, g2 - .5, q0, 0, D)
p = Pezzo('Barbiere', (-27.9, 198.4), (-19.5, 196.5), '#e8d6b6'); g = giu(p); m = p.muro; LE = '#7a5a40'; ops = [ap(1.35, 1.2, g, 6.75, 'v', cor='semplice', l=.12, dav=0), ap(3.45, 1.4, g, 6.75, 'v', cor='semplice', l=.12, dav=0), ap(5.85, 1.7, g, 6.25, 's', r=.85, cor='semplice', l=.26, dav=0, legno='#7d3a2c'), ap(7.85, 1.0, g, 6.95, 'p', r=.5, cor='semplice', l=.22, dav=0, legno='#5a3320')]
up = [ap(x, 1.05, 8.35, 10.15, 'i', scuri=LE, cor=None) for x in (2.5, 6.75)] + [ap(x, 1.05, 11.2, 13.4, 'i' if x < 5 else 'f', scuri=LE, dav=0, cor='semplice' if x > 5 else None, l=.12, tc=lin('#a8937c')) for x in (2.5, 6.75)]
p.parete(0, p.L, g, 14.0, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.balcone(1.15, 3.85, 11.18, .75, '#d8cdb8'); p.balcone(5.45, 8.05, 11.18, .75, '#d8cdb8'); p.cornice(0, p.L, 13.85, .42, .32, lin('#e2d2b4'))
for x in (.15, 1.6, 3.1, 4.6, 6.1, 7.5, p.L - .15): p.box(x - .15, x + .15, 14.27, 15.5, -.3, 0, 'intonaco', m, facce='frsda')
p.quad([(0, 14.4, -.15), (p.L, 14.4, -.15), (p.L, 15.4, -.15), (0, 15.4, -.15)], (0, 0, 1), 'ringhiera', lin('#6d8aa0'), (p.L, 1.)); p.pluviale(p.L - .12, 13.8, c='#8a7a66'); zoccolo(p, .6, .05, lin('#a59885'))
[foglia(p, 'palla', x, p.terra(x) + .55, .55, 40 * x, .75, lin('#33442a'), (300, 50)) for x in (8.35, .25)]; [p.tornio(x, .55, p.terra(x) - .02, [(.22, 0), (.3, .3), (.3, .55), (.25, .56)], lin('#5c4030'), 10, 'cemento') for x in (8.35, .25)]
p = Pezzo('Androne', (-19.5, 196.5), (-14.6, 195.15), '#ecdcbc'); g = giu(p); m = p.muro; A = ap(2.95, 2.9, g, 6.7, 'n', r=1.2, inc=1.7, dav=0, spalla=lin('#8d8070')); up = [ap(1.95, 1.1, 10.05, 12.0, cor='pia', l=.2)]
p.parete(0, p.L, g, 12.45, 'intonaco', m, [A] + up); [p.apri(o, R, m) for o in [A] + up]; p.gronda(12.6, .5, '#6b5442'); zoccolo(p, .5, .05, lin('#a59885'), 0, 1.4)
for i in range(19): t = i / 18 * math.pi; x, y = 2.95 - 1.75 * math.cos(t), 6.5 + 1.75 * math.sin(t) * .95; foglia(p, 'palla', x, y - .35, .2 + .1 * (i % 2), i * 47, .62 + .1 * (i % 3), lin('#41532b'), (260, 40))
for sg in (-1, 1): [foglia(p, 'palla', 2.95 + sg * 1.78, y, .2, y * 90, .6, lin('#3c4e29'), (220, 40)) for y in (4.5, 5.2, 5.9)]
p = Pezzo('Bastione', (-14.3, 195.2), (-12.4, 199.4), '#ecdcbc'); g = giu(p); m = p.muro; A = ap(2.1, 2.7, g, 6.3, 'c', r=1.35, inc=.7, dav=0, cor='semplice', l=.35); up = [ap(2.4, 1.0, 10.6, 12.3, cor='semplice', scuri='#6d5a44')]
p.parete(0, p.L, g, 8.3, 'conci', lin('#8f8371'), [A]); p.apri(A, R, lin('#7c7160'), 'conci'); p.parete(0, p.L, 8.3, 15.2, 'intonaco', m, up); [p.apri(o, R, m) for o in up]
[p.mensola(.3 + i * .57, 8.5, .26, .6, .55, PEP) for i in range(8)]; p.box(0, p.L, 8.5, 9.75, 0, .62, 'intonaco', m); p.box(-.03, p.L + .03, 9.75, 9.83, 0, .68, 'pietra', PEP); p.gronda(15.3, .5)
[foglia(p, 'palla', .4 + i * .62, 9.6 - .25 * (i % 3), .5, i * 63, .75 + .12 * (i % 2), lin('#4f6233'), (300, 50)) for i in range(7)]

# fianchi dello slargo: la casa crema a destra e quella con l'arcata a sinistra
p = Pezzo('SaffiE', (-12.4, 199.4), (1.1, 218.8), '#ecdcbc'); g = giu(p); m = p.muro; lib = lambda x: p.terra(x); W = [2.6 + 3.6 * i for i in range(6)]; ops = [ap(x, w, g, lib(x) + h, k, r=r_, cor='semplice', l=.2, dav=0) for x, w, h, k, r_ in ((2.6, 1.6, 2.5, 'v', 0), (6.3, 1.2, 2.0, 'p', .6), (9.8, 2.2, 2.6, 's', 0), (13.4, 1.1, 2.0, 'p', .55), (17.0, 2.0, 2.6, 'v', 0), (20.6, 1.2, 2.3, 'p', 0))]; up = [ap(x, 1.05, y, y + 1.7, cor='semplice', scuri='#6d5a44', l=.12) for x in W for y in (9.2, 12.4)]
p.parete(0, p.L, g, 15.2, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.gronda(15.3, .55, '#6b5442'); zoccolo(p, .5, .05, lin('#a59885')); p.pluviale(8.1, 15.1)
p = Pezzo('SaffiO', (-14.4, 209.3), (-19.6, 205.7), '#e6d3b0'); g = giu(p); m = p.muro; ops = [ap(3.9, 2.0, g, p.terra(3.9) + 2.4, 'v', r=1.0, cor='semplice', l=.3, dav=0), ap(1.4, 1.7, g, p.terra(1.4) + 2.7, 'v', cor='semplice', l=.12, dav=0)]; up = [ap(x, 1.0, y, y + 1.6, cor='semplice', scuri='#6d5a44', l=.12) for x in (1.5, 4.6) for y in (9.4, 12.8)]
p.parete(0, p.L, g, 17.5, 'intonaco', m, ops + up); [p.apri(o, R, m) for o in ops + up]; p.gronda(17.6, .6, '#6b5442'); zoccolo(p, .5, .05, lin('#a59885'))

# ================= PIAZZA VITTORIO VENETO: monumento «Ai caduti del mare» (foto dell'utente, settembre 2025; pianta: ortofoto 2020-2023 e OpenStreetMap). Altezze e disegno del nastro d'acciaio STIMATI dalla foto
def tubo(p, S, r, n=6, tipo='metallo', tinta=FERRO, liv=0, chiuso=False):      # tondino lungo una spezzata (m, y, d)
    S = [V(q) for q in S]; N = len(S); C = []
    for i, q in enumerate(S):
        t = (S[(i + 1) % N] - S[i - 1]) if chiuso else (S[min(N - 1, i + 1)] - S[max(0, i - 1)]); t.normalize(); a = t.cross(V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).normalized(); b = t.cross(a); C.append([(a * math.cos(k / n * math.tau) + b * math.sin(k / n * math.tau)) for k in range(n)])
    for i in range(N if chiuso else N - 1):
        j = (i + 1) % N
        for k in range(n):
            h = (k + 1) % n; A, B, D, E = C[i][k], C[i][h], C[j][h], C[j][k]; p.quad([tuple(S[i] + A * r), tuple(S[i] + B * r), tuple(S[j] + D * r), tuple(S[j] + E * r)], tuple(A + B), tipo, tinta, (1, 1), None, 0, liv)
def catena(p, A, B, molla, passo, r, tinta, liv1=True):                       # maglie ovali incrociate, appese fra due punti
    A, B = V(A), V(B); f = lambda t: A.lerp(B, t) - V((0, molla * 4 * t * (1 - t), 0)); lung = sum((f((i + 1) / 24) - f(i / 24)).length for i in range(24)); n = max(2, round(lung / passo))
    for i in range(n):
        c, t = f((i + .5) / n), (f((i + 1) / n) - f(i / n)).normalized(); a = t.cross(V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).normalized(); a = a if i % 2 else t.cross(a)
        tubo(p, [tuple(c + t * passo * .68 * math.cos(k / 7 * math.tau) + a * passo * .36 * math.sin(k / 7 * math.tau)) for k in range(7)], r, 4, 'metallo', tinta, 0, True)
    if liv1: tubo(p, [tuple(f(i / 5)) for i in range(6)], r * 1.4, 3, 'metallo', tinta, 1)
p = Pezzo('Caduti', (466.0, 125.55), (480.15, 126.8), '#8d887d', fronte=False); LP, DP, M0 = 8.2, 5.7, 8.25; q0, q1 = p.terra(.3, 3), p.terra(LP - .3, 3); qp = lambda m: q0 + (q1 - q0) * m / LP + .10
MAR, GHI, ZIN = lin('#c4c0b6'), lin('#2c3237'), lin('#8b8e8e')
nx, nd = 20, 14                                                               # pedana: mattonelle scure posate a correre, bordo di marmo
for i in range(nx):
    for k in range(nd):
        a, b, c, e = LP * i / nx, LP * (i + 1) / nx, DP * k / nd, DP * (k + 1) / nd; t = .8 + .4 * R.random(); p.quad([(a, qp(a), c), (b, qp(b), c), (b, qp(b), e), (a, qp(a), e)], (0, 1, 0), 'cemento', tuple(v * t for v in lin('#4d5152')), (b - a, e - c), None, R.random(), 0)
p.quad([(0, qp(0), 0), (LP, qp(LP), 0), (LP, qp(LP), DP), (0, qp(0), DP)], (0, 1, 0), 'cemento', lin('#4d5152'), (LP, DP), None, 0, 1)
def lastra(m0, d0, m1, d1, su, tinta, giu_=.0, tipo='pietra'):                # striscia in pendenza con i fianchi
    y = lambda m: qp(m) + su; p.quad([(m0, y(m0), d0), (m1, y(m1), d0), (m1, y(m1), d1), (m0, y(m0), d1)], (0, 1, 0), tipo, tinta, (m1 - m0, d1 - d0))
    if giu_: [p.quad([(m0, y(m0) - giu_, d), (m1, y(m1) - giu_, d), (m1, y(m1), d), (m0, y(m0), d)], (0, 0, n), tipo, tinta, (m1 - m0, giu_)) for d, n in ((d0, -1), (d1, 1))]; [p.quad([(m, y(m) - giu_, d0), (m, y(m) - giu_, d1), (m, y(m), d1), (m, y(m), d0)], (n, 0, 0), tipo, tinta, (d1 - d0, giu_)) for m, n in ((m0, -1), (m1, 1))]
for i in range(8): a, b = -.14 + (LP + .14) * i / 8, -.14 + (LP + .14) * (i + 1) / 8; lastra(a, -.14, b, .0, .025, MAR, .45); lastra(a, DP, b, DP + .14, .025, MAR, .45)
for i in range(6): lastra(-.14, DP * i / 6, 0, DP * (i + 1) / 6, .025, MAR, .45)
lastra(3.35, 2.85, 5.0, 2.97, .006, MAR); lastra(3.95, 2.3, 4.07, 3.5, .006, MAR)      # la croce bianca al centro
PO = [(m, 0.08) for m in [.08 + (LP - .3) * i / 5 for i in range(6)]] + [(.08, .08 + (DP - .16) * i / 3) for i in (1, 2)] + [(m, DP - .08) for m in [.08 + (LP - .3) * i / 5 for i in range(6)]]
for m, d in PO: p.tornio(m, d, qp(m), [(.105, 0), (.105, .06), (.065, .09), (.082, .19), (.055, .26), (.045, .32), (.04, .8), (.058, .83), (.05, .87), (.062, .92), (.045, .975), (0, .99)], GHI, 8, 'metallo', 0); p.box(m - .05, m + .05, qp(m), qp(m) + .98, d - .05, d + .05, 'metallo', GHI, facce='frsda', liv=1)
gira = [*reversed(PO[:6]), PO[6], PO[7], *PO[8:]]
for (m, d), (n_, e) in zip(gira, gira[1:]): catena(p, (m, qp(m) + .84, d), (n_, qp(n_) + .84, e), .2, .085, .0095, GHI)
p.solido(0, LP, qp(4), qp(4) + .95, 0, .16); p.solido(0, LP, qp(4), qp(4) + .95, DP - .16, DP); p.solido(0, .16, qp(0), qp(0) + .95, 0, DP)
def ancora(m, d):                                                             # ancora senza ceppo: il fuso appoggia sulla cicala, le marre stanno ritte
    y = qp(m); A, B = V((m, y + .17, d)), V((m + 1.12, y + 1.28, d + .1)); tubo(p, [tuple(A), tuple(A.lerp(B, .5)), tuple(B)], .075, 8, 'metallo', ZIN); tubo(p, [tuple(A), tuple(B)], .08, 4, 'metallo', ZIN, 1)
    tubo(p, [(m, y + .16, d - .4), (m, y + .16, d - .36), (m, y + .16, d + .36), (m, y + .16, d + .4)], .1, 8, 'metallo', ZIN, None); p.tornio(m, d, y, [(.2, 0), (.27, .05), (.24, .16), (.12, .24)], lin('#5d6060'), 10, 'metallo', 0, ks=.8, kd=1.35); p.tornio(B.x, B.z, B.y - .1, [(0, 0), (.1, .03), (.12, .1), (.1, .17), (0, .2)], ZIN, 8, 'metallo', 0)
    for sg in (-1, 1): p.tornio(m - .02, d + sg * .25, y + .12, [(.13, 0), (.14, .14), (.115, .42), (.07, .66), (.012, .84)], ZIN, 8, 'metallo', None, ks=.95, kd=.55)
    f = (B.x + .02, B.y - .05, B.z)
    for j, (e, g) in enumerate(((.05, .12), (-.1, -.05))): catena(p, f, (B.x + e, y + .06, B.z + g), 0, .15, .02, ZIN)
    catena(p, (B.x + .05, y + .04, B.z + .12), (B.x + .5, y + .04, B.z - .25), 0, .15, .02, ZIN); catena(p, (B.x - .1, y + .5, B.z), (m + .2, y + .06, d + .25), .16, .15, .02, ZIN); catena(p, (m + .1, y + .04, d + .45), (m - .45, y + .04, d + .2), 0, .15, .02, ZIN); p.solido(m - .2, m + 1.1, y, y + .9, d - .4, d + .4)
ancora(.95, 1.25); ancora(.95, 4.35)
# muretto con la coperta spiovente e l'iscrizione, dentro ghiaia chiara
QT = 28.32; C1, C2 = lin('#8f897d'), lin('#aaa08f'); M1, D0, D1 = p.L, 0., 5.42
for m0, m1, d0, d1 in ((M0, M1, D0, .3), (M0, M1, D1 - .3, D1), (M0, M0 + .3, .3, D1 - .3), (M1 - .3, M1, .3, D1 - .3)):
    n = max(1, round(max(m1 - m0, d1 - d0) / 1.0)); lungo = m1 - m0 > d1 - d0
    for i in range(n): a, b, c, e = (m0 + (m1 - m0) * i / n, m0 + (m1 - m0) * (i + 1) / n, d0, d1) if lungo else (m0, m1, d0 + (d1 - d0) * i / n, d0 + (d1 - d0) * (i + 1) / n); p.box(a, b, 26.7, QT - .1, c, e, 'cemento', C1, facce='frsd', liv=0)
p.box(M0, M1, 26.7, QT - .1, D0, D1, 'cemento', C1, facce='frsd', liv=1); X0, X1, Z0, Z1 = M0 - .05, M1 + .05, D0 - .05, D1 + .05
for A, B, C, E, n in (((X0, Z0), (X1, Z0), (X1 - .34, Z0 + .34), (X0 + .34, Z0 + .34), (0, 1, -.35)), ((X0, Z1), (X1, Z1), (X1 - .34, Z1 - .34), (X0 + .34, Z1 - .34), (0, 1, .35)), ((X0, Z0), (X0, Z1), (X0 + .34, Z1 - .34), (X0 + .34, Z0 + .34), (-.35, 1, 0)), ((X1, Z0), (X1, Z1), (X1 - .34, Z1 - .34), (X1 - .34, Z0 + .34), (.35, 1, 0))):
    y0, y1 = QT - .12, QT; L_ = math.dist(A, B); N_ = max(1, round(L_ / 1.1)); la = lambda P, Q, t: (P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t)
    for i in range(N_):
        a, b, c, e = la(A, B, i / N_), la(A, B, (i + 1) / N_), la(E, C, (i + 1) / N_), la(E, C, i / N_); t = tuple(v * (.88 + .2 * R.random()) for v in C2); p.quad([(a[0], y0, a[1]), (b[0], y0, b[1]), (c[0], y1, c[1]), (e[0], y1, e[1])], n, 'pietra', t, (L_ / N_, .36)); o = (n[0] / .35, 0, n[2] / .35); p.quad([(a[0], y0 - .07, a[1]), (b[0], y0 - .07, b[1]), (b[0], y0, b[1]), (a[0], y0, a[1])], o, 'pietra', t, (L_ / N_, .07)); p.quad([(c[0], y1, c[1]), (e[0], y1, e[1]), (e[0], y1 - .16, e[1]), (c[0], y1 - .16, c[1])], tuple(-v for v in o), 'pietra', t, (L_ / N_, .16), liv=0)
p.quad([(M0 + .28, QT - .1, .28), (M1 - .28, QT - .1, .28), (M1 - .28, QT - .1, D1 - .28), (M0 + .28, QT - .1, D1 - .28)], (0, 1, 0), 'cemento', lin('#b3ab9b'), (5.3, 4.8)); p.solido(M0, M1, 26.6, QT, D0, D1)
cu = bpy.data.curves.new('scritta', 'FONT'); cu.body = 'AI  CADUTI  DEL  MARE'; cu.size = .27; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2; cu.space_character = 1.35; ot = bpy.data.objects.new('scritta', cu); bpy.context.scene.collection.objects.link(ot); bpy.context.view_layer.update(); me = ot.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
for t in me.loop_triangles: P = [(X0 + .17 + me.vertices[i].co.y * .94, QT - .06 + me.vertices[i].co.y * .35 + .004, D1 / 2 + me.vertices[i].co.x) for i in t.vertices]; p.quad([*P, P[2]], (-.35, 1, 0), 'pietra', lin('#4c463c'), liv=0)
bpy.data.objects.remove(ot)
# la prora: nastri d'acciaio brunito in diagonale, dal lato di via (est) verso la pedana
COR = lin('#4d3228'); a0, a1 = V((M1 - .55, 0, .85)), V((M0 + 1.25, 0, 4.5)); du = (a1 - a0).normalized(); dv = V((-du.z, 0, du.x)); QB = QT - .12
def nastro(S, w, pr):                                                        # S = (lungo, alto); w altezza della lama, pr profondità
    for i in range(len(S) - 1):
        def bordo(k):
            q = V((*S[k], 0)); t = (V((*S[min(len(S) - 1, k + 1)], 0)) - V((*S[max(0, k - 1)], 0))).normalized(); n = V((-t.y, t.x, 0)) * w / 2; return q + n, q - n
        (A, B), (C, D) = bordo(i), bordo(i + 1); Q3 = lambda q, z: tuple(a0 + du * q.x + dv * z + V((0, QB + q.y, 0))); tn = lambda v: tuple(du * v.x + V((0, v.y, 0))); n = (A - B); t_ = tuple(v * (.85 + .3 * R.random()) for v in COR)
        p.quad([Q3(A, -pr), Q3(C, -pr), Q3(C, pr), Q3(A, pr)], tn(n), 'metallo', t_); p.quad([Q3(B, -pr), Q3(D, -pr), Q3(D, pr), Q3(B, pr)], tn(-n), 'metallo', t_)
        for z in (-pr, pr): p.quad([Q3(A, z), Q3(C, z), Q3(D, z), Q3(B, z)], tuple(dv * z), 'metallo', t_)
def morbida(S, k=4): S = [V((*q, 0)) for q in S]; O = [S[0], *S, S[-1]]; return [tuple((.5 * (2 * O[i] + (O[i + 1] - O[i - 1]) * t + (2 * O[i - 1] - 5 * O[i] + 4 * O[i + 1] - O[i + 2]) * t * t + (3 * O[i] - O[i - 1] - 3 * O[i + 1] + O[i + 2]) * t ** 3))[:2]) for i in range(1, len(O) - 2) for t in [j / k for j in range(k)]] + [tuple(S[-1][:2])]
nastro([(0, 0), (.15, .32), (.62, .52), (1.28, .92), (1.24, 1.16), (1.95, 1.6), (2.02, 1.5), (4.6, 2.85)], .24, .28); nastro(morbida([(4.62, 2.8), (4.3, 2.2), (3.95, 1.75), (3.4, 1.35), (3.2, .85), (3.28, .4), (3.72, 0)]), .2, .28)
nastro(morbida([(.25, .02), (.9, .3), (1.45, .68), (2.15, .84), (2.8, .74), (3.1, .4), (3.2, 0)]), .19, .22); nastro([(3.72 + .25 * math.cos(k / 12 * math.tau), 1.22 + .28 * math.sin(k / 12 * math.tau)) for k in range(13)], .07, .24)
for m, d, h in ((M1 - .75, 1.55, 6.6), (M1 - 1.75, 1.0, 5.9)): p.tornio(m, d, QT - .12, [(.075, 0), (.072, h * .5), (.045, h * .5 + .02), (.04, h), (.06, h + .03), (0, h + .08)], lin('#9cc3dd'), 8, 'metallo', None)
for i, c in enumerate(('#2f7a4c', '#d9d9d2', '#b23a3a')):                      # il tricolore, a vento fermo
    for k in range(4): y = QT + 6.3 - k * .3; f = lambda j, y_: (M1 - .8 - .1 * j - .03 * math.sin(y_ * 5 + j), y_ - .1 * j, 1.55 + .05 * math.sin(j * 2 + y_ * 3)); [p.quad([f(i, y), f(i + 1, y), f(i + 1, y - .3), f(i, y - .3)], (0, 0, z), 'cemento', lin(c)) for z in (1, -1)]
# il cippo e il cordolo a strisce gialle e nere, consumate
loc = lambda x, z: ((x - p.a[0]) * p.u[0] + (z - p.a[1]) * p.u[1], (x - p.a[0]) * p.n[0] + (z - p.a[1]) * p.n[1]); m, d = loc(464.3, 127.2); y = suolo(464.3, 127.2); p.tornio(m, d, y, [(.17, 0), (.165, .75), (.13, .82), (.13, .95), (0, .97)], lin('#837d72'), 9, 'cemento', None); p.solido(m - .15, m + .15, y, y + .95, d - .15, d + .15)
K = [(461.35, 126.4), (461.5, 124.35), (461.65, 124), (461.9, 123.55), (462.95, 123), (463.8, 123.05), (468, 123.6), (471, 124), (476, 124.65), (479.7, 125.15), (480.6, 125.5), (481.05, 126.1), (481.2, 126.8), (481.1, 128.35)]; s_ = 0
for (xa, za), (xb, zb) in zip(K, K[1:]):
    L_ = math.dist((xa, za), (xb, zb)); ux, uz = (xb - xa) / L_, (zb - za) / L_; t = 0
    while t < L_ - 1e-4:
        g = min(L_, t + .95 - s_ % .95); g = min(L_, g + .95) if g - t < .02 else g; g = L_ if L_ - g < .03 else g; giallo = int((s_ + .03) / .95) % 2 == 0; W = lambda e, o: (xa + ux * e - uz * o, za + uz * e + ux * o); y = [suolo(*W(e, 1.15)) + .014 for e in (t, g)]; c = tuple(v * (.75 + .35 * R.random()) for v in lin('#b98a35' if giallo else '#3a3935'))
        A, B, C, E = [loc(*W(e, o)) for e, o in ((t, -.012), (g, -.012), (g, .17), (t, .17))]; p.quad([(A[0], y[0], A[1]), (B[0], y[1], B[1]), (C[0], y[1], C[1]), (E[0], y[0], E[1])], (0, 1, 0), 'cemento', c, (g - t, .17)); o = V(p.dir(0, 0, 0)); ou = loc(p.a[0] + uz, p.a[1] - ux); p.quad([(A[0], y[0] - .2, A[1]), (B[0], y[1] - .2, B[1]), (B[0], y[1], B[1]), (A[0], y[0], A[1])], (ou[0], 0, ou[1]), 'cemento', c, (g - t, .2)); s_ += g - t; t = g

# ================= CHIESA DELLA SANTISSIMA TRINITÀ (immagine indicata dall'utente, settembre 2025). Volumi e filo della facciata dalla carta regionale;
# larghezze e altezze ricavate dalla prospettiva dell'immagine sulla navata rilevata (14,2 m). STIMATI: sporgenze, sculture, retro della facciata.
PIE, PIS, RSA = lin('#b3a288'), lin('#96866e'), '#e6c8b6'; CRE = lin('#e9dccb')
def santo(sp=1):
    def f():
        P = [((0, 0, .12), (.3, .34, .14)), ((0, .02 * sp, .5), (.23, .29, .5)), ((.02, .05 * sp, 1.0), (.2, .27, .42)), ((0, .02 * sp, 1.42), (.17, .29, .2)), ((.02, 0, 1.62), (.08, .09, .12)), ((.05, .01 * sp, 1.8), (.13, .115, .155)), ((.0, 0, 1.86), (.12, .13, .12)), ((.1, 0, 1.68), (.08, .08, .11))]
        P += [((.08, -.3 * sp, 1.22), (.1, .09, .27), .3), ((.24, -.24 * sp, 1.06), (.2, .075, .08)), ((.1, .32 * sp, 1.3), (.09, .1, .22), -.4), ((.2, .36 * sp, 1.42), (.08, .08, .2)), ((.12, -.16 * sp, .62), (.13, .1, .5), .12), ((.16, .14 * sp, .42), (.1, .1, .4), -.1), ((.05, .28 * sp, .7), (.13, .09, .55), .1), ((.28, -.2 * sp, 1.2), (.05, .13, .17))]
        o = fonde(P, .03)
        for v in o.data.vertices: q = v.co; v.co += v.normal * (.018 * math.sin(math.atan2(q.y, q.x) * 13 + q.z * 5 * sp + 2 * noise.noise(q * 3)) * max(0, min(1, (1.5 - q.z) / .4)) + .008 * noise.noise(q * 12))
        return o
    return f
def vaso(): return fonde([((0, 0, .06), (.17, .17, .07)), ((0, 0, .2), (.07, .07, .14)), ((0, 0, .5), (.2, .2, .2)), ((0, 0, .7), (.12, .12, .1)), ((0, 0, .82), (.19, .19, .06)), *[((.07 * math.cos(a), .07 * math.sin(a), 1.02), (.08, .08, .16)) for a in (0, 2.1, 4.2)], ((0, 0, 1.2), (.06, .06, .15))], .03)
SCOL.update(santo=santo(1), santo2=santo(-1), vaso=vaso)
p = Pezzo('Trin', (-458.71, -126.15), (-469.46, -147.83), RSA); m = p.muro; g = giu(p); G = -1.85; C = p.L / 2; Y = lambda h: G + h; BO = '#7d6350'
lat = [ap(C - 9.3, 1.75, Y(.15), Y(3.75), 'p', cor='cur', tc=PIE, legno=BO, inc=.45, dav=0, l=.26), ap(C + 9.3, 1.75, Y(1.15), Y(3.95), 'p', cor='cur', tc=PIE, legno=BO, inc=.45, dav=0, l=.26)]
nic = [ap(C + s * 4.85, 1.3, Y(2.55), Y(4.75), 'c', cor='semplice', r=.65, inc=.55, tc=PIE, dav=1, l=.13) for s in (-1, 1)]; por = [ap(C, 2.3, Y(.45), Y(4.25), 'p', tc=PIE, legno=BO, inc=.6, dav=0)]
p.parete(0, p.L, g, Y(7.0), 'intonaco', m, lat + nic + por); [p.apri(o, R, m) for o in lat + nic + por]; zoccolo(p, .75, .2, PIS)
p.box(0, p.L, Y(.9), Y(1.05), 0, .24, 'pietra', PIE, facce='fsdab')
p.box(0, p.L, Y(7.0), Y(10.9), -1.6, 0, 'intonaco', m, facce='fsd'); p.box(0, p.L, g, Y(7), -4, 0, 'intonaco', m, facce='sd'); p.quad([(0, Y(10.9), -1.6), (p.L, Y(10.9), -1.6), (p.L, Y(10.9), 0), (0, Y(10.9), 0)], (0, 1, 0), 'pietra', PIS, (p.L, 1.6)); p.pan(0, p.L, Y(5), Y(10.9), -1.6, 'intonaco', m); p.quad([(0, Y(5), -1.6), (p.L, Y(5), -1.6), (p.L, Y(10.9), -1.6), (0, Y(10.9), -1.6)], (0, 0, -1), 'intonaco', m, (p.L, 5.9))
def trabea(m0, m1, sp):            # architrave a due fasce, fregio, cornicione
    p.box(m0, m1, Y(7.0), Y(7.3), 0, sp, 'pietra', PIE); p.box(m0 - .04, m1 + .04, Y(7.3), Y(7.62), 0, sp + .05, 'pietra', PIE); p.box(m0, m1, Y(7.62), Y(8.35), 0, sp - .02, 'pietra', PIE, facce='fsd')
    p.cornice(m0, m1, Y(8.35), .75, sp + .55, PIE)
trabea(0, p.L, .22); trabea(C - 7.25, C + 7.25, .5)
for s in (-1, 1):
    for e in (3.3, 6.45):          # semicolonne tuscaniche su alto zoccolo
        x = C + s * e; t = p.terra(x); p.box(x - .62, x + .62, min(t, Y(0)) - .5, Y(.9), 0, .85, 'pietra', PIS); p.box(x - .58, x + .58, Y(.9), Y(1.08), 0, .82, 'pietra', PIE)
        p.tornio(x, .24, Y(1.08), [(.54, 0), (.56, .1), (.5, .17), (.47, .22), (.45, .3), (.45, 2.0), (.385, 5.3), (.42, 5.34), (.42, 5.4), (.385, 5.44), (.385, 5.56), (.5, 5.7)], PIE, 16); p.box(x - .54, x + .54, Y(6.78), Y(7.0), 0, .76, 'pietra', PIE)
    for e, w in ((11.55, .5), (7.75, .3)):
        x = C + s * e; p.box(x - w, x + w, Y(1.05), Y(6.55), 0, .16, 'pietra', PIE, facce='fsd'); p.box(x - w - .06, x + w + .06, Y(6.55), Y(7.0), 0, .24, 'pietra', PIE); p.box(x - w - .05, x + w + .05, Y(1.05), Y(1.4), 0, .24, 'pietra', PIE)
    # portale: due colonnine, trabeazione e frontone
    x = C + s * 1.95; p.box(x - .34, x + .34, Y(-.6), Y(1.0), 0, .95, 'pietra', PIS); p.tornio(x, .55, Y(1.0), [(.27, 0), (.27, .1), (.22, .18), (.21, 1.2), (.18, 3.75), (.25, 3.9)], PIE, 12); p.box(x - .3, x + .3, Y(4.88), Y(5.02), 0, .86, 'pietra', PIE); p.box(x - .3, x + .3, Y(1.0), Y(5.0), 0, .14, 'pietra', PIE, facce='fsd')
    p.box(C + min(s * 1.15, s * 1.5), C + max(s * 1.15, s * 1.5), Y(.45), Y(4.6), 0, .12, 'pietra', PIE, facce='fsd')
    metti(p, 'santo' if s < 0 else 'santo2', C + s * 4.85, Y(2.62), -.1, 90, 1.27, CRE, (1500, 160))
    for e, y, k in ((11.6, 10.95, 1.55), (10.2, 10.95, 1.3), (6.85, 19.35, 1.25), (5.75, 19.75, 1.15), (3.2, 20.6, 1.1)): metti(p, 'vaso', C + s * e, Y(y), -.5 if y < 12 else .1, 90, k, PIS, (420, 60))
p.box(C - 1.5, C + 1.5, Y(4.25), Y(4.6), 0, .13, 'pietra', PIE); p.box(C - 2.3, C + 2.3, Y(5.02), Y(5.5), 0, .84, 'pietra', PIE); p.cornice(C - 2.3, C + 2.3, Y(5.5), .22, 1.02, PIE); p.timpano(C, 2.75, Y(5.72), 1.0, 1.0, PIE, False)
metti(p, 'scudo', C, Y(6.95), .55, 90, .95, PIE, (500, 80))
for i, (d, h) in enumerate(((1.5, .45), (1.85, .3), (2.2, .15))):                 # gradini del portale, poi il gradone lungo tutta la facciata
    p.box(C - 3.0 - .3 * i, C + 3.0 + .3 * i, Y(-.7), Y(h), 0, d, 'pietra', PIE, facce='fsda')
n = 12
for i in range(n): a, b = p.L * i / n, p.L * (i + 1) / n; t = max(p.terra(a, 1), p.terra(b, 1)); p.box(a, b, t - .7, t + .14, 0, 1.25, 'pietra', PIS, facce='fsda')
# parapetto: riquadri rosa fra lesenette, balaustra sopra la porta
p.box(0, p.L, Y(9.1), Y(9.45), 0, .3, 'pietra', PIE, facce='fsda'); p.cornice(0, p.L, Y(10.65), .28, .34, PIE)
for s in (-1, 1):
    for e, w in ((2.35, .28), (3.3, .5), (6.45, .55), (7.75, .3), (11.6, .5)): x = C + s * e; p.box(x - w, x + w, Y(9.45), Y(10.65), 0, .24, 'pietra', PIE, facce='fsd')
p.box(C - 2.07, C + 2.07, Y(9.45), Y(10.65), .02, .06, 'pietra', PIS, facce='f'); p.balaustra([(C - 2.07, .2), (C + 2.07, .2)], Y(9.45), 1.2, PIE)
# ordine superiore
a0, a1 = C - 7.1, C + 7.1; nis = [ap(C + s * 4.8, 1.25, Y(12.6), Y(14.7), 'c', cor='semplice', r=.62, inc=.5, tc=PIE, l=.13) for s in (-1, 1)]; fin = ap(C, 1.95, Y(11.25), Y(12.55), 'f', cor=None, r=.55, tc=PIE, telaio='#6d6256', dav=1)
p.parete(a0, a1, Y(10.9), Y(17.3), 'intonaco', m, nis + [fin]); [p.apri(o, R, m) for o in nis + [fin]]; p.box(a0, a1, Y(10.9), Y(19.3), -1.4, 0, 'intonaco', m, facce='rsd')
for s in (-1, 1):
    metti(p, 'santo2' if s < 0 else 'santo', C + s * 4.8, Y(12.65), -.08, 90, 1.22, CRE, (1500, 160)); p.box(C + s * 4.8 - .85, C + s * 4.8 + .85, Y(15.75), Y(15.93), 0, .16, 'pietra', PIE)
    for e, w in ((3.2, .5), (6.45, .6)):
        x = C + s * e; p.box(x - w, x + w, Y(10.9), Y(16.45), 0, .24, 'pietra', PIE, facce='fsd'); p.box(x - w - .07, x + w + .07, Y(10.9), Y(11.3), 0, .33, 'pietra', PIE); p.box(x - w - .04, x + w + .04, Y(16.45), Y(16.55), 0, .3, 'pietra', PIE); p.box(x - w - .1, x + w + .1, Y(17.12), Y(17.3), 0, .42, 'pietra', PIE)
        for k in range(5): xx = x + (k - 2) * w * .5; p.mensola(xx, Y(17.1), .2, .24 + .06 * (k % 2), .5, PIE)                      # foglie del capitello
    x = C + s * 2.1; p.tornio(x, .2, Y(11.25), [(.26, 0), (.26, .1), (.21, .2), (.17, 3.2), (.25, 3.4)], PIE, 10); p.box(x - .32, x + .32, Y(14.65), Y(14.95), 0, .5, 'pietra', PIE); p.box(x - .3, x + .3, Y(10.9), Y(11.25), 0, .5, 'pietra', PIE)
cy, rr = Y(15.05), 1.62; q = 28; ce = lambda t, r, d: (C + r * math.cos(t), cy + r * math.sin(t), d)                                      # la raggiera bianca nell'oculo
for i in range(q):
    t0, t1 = i / q * math.tau, (i + 1) / q * math.tau; tm = (t0 + t1) / 2
    for r0, r1, d, c in ((rr, rr + .36, .26, PIE),): p.quad([ce(t0, r0, d), ce(t1, r0, d), ce(t1, r1, d), ce(t0, r1, d)], (0, 0, 1), 'pietra', c); p.quad([ce(t0, r1, 0), ce(t1, r1, 0), ce(t1, r1, d), ce(t0, r1, d)], (math.cos(tm), math.sin(tm), 0), 'pietra', c, liv=0); p.quad([ce(t0, r0, 0), ce(t1, r0, 0), ce(t1, r0, d), ce(t0, r0, d)], (-math.cos(tm), -math.sin(tm), 0), 'pietra', c, liv=0)
    lu = 1.56 if i % 2 else 1.25; p.quad([ce(t0, rr, .03), ce(t1, rr, .03), ce(tm, 0, .03), ce(tm, 0, .03)], (0, 0, 1), 'cemento', CRE); [q_[-1].update(am=.9) for q_ in p.q]
    for u, k_ in ((t0, 1.0), (t1, .72)): sg = -1 if u < tm else 1; p.quad([ce(tm, .28, .12), ce(u, .95, .06), ce(tm, lu, .1), ce(tm, .95, .19)], (-math.sin(tm) * sg * .7, math.cos(tm) * sg * .7, 1), 'cemento', tuple(v_ * k_ for v_ in lin('#efe9df')), liv=0); p.q[0][-1]['am'] = .9
p.tornio(C, .1, cy - .17, [(0, 0), (.3, .06), (.36, .17), (.3, .28), (0, .34)], CRE, 12, 'cemento')
p.box(a0, a1, Y(17.3), Y(17.75), 0, .26, 'pietra', PIE); p.box(a0, a1, Y(17.75), Y(18.35), 0, .2, 'pietra', PIE, facce='fsd'); p.cornice(a0, a1, Y(18.35), .6, .7, PIE)
# frontone: campo rosa, cornici inclinate, spiovente in peperino
hw, hf, y0 = 7.8, 2.35, Y(18.95); p.quad([(C - hw + .7, y0, .1), (C + hw - .7, y0, .1), (C, y0 + hf, .1), (C, y0 + hf, .1)], (0, 0, 1), 'intonaco', m, (14, 2)); p.quad([(C - hw + .7, y0, -1.4), (C + hw - .7, y0, -1.4), (C, y0 + hf, -1.4), (C, y0 + hf, -1.4)], (0, 0, -1), 'intonaco', m, (14, 2))
for s in (-1, 1):
    for d1, t0, t1 in ((.42, -.1, .2), (.74, .2, .5)):
        A, B_ = (C + s * hw, y0), (C, y0 + hf); up = lambda P, t, d: (P[0], P[1] + t, d)
        p.quad([up(A, t0, d1), up(B_, t0, d1), up(B_, t1, d1), up(A, t1, d1)], (0, 0, 1), 'pietra', PIE); p.quad([up(A, t0, .1), up(B_, t0, .1), up(B_, t0, d1), up(A, t0, d1)], (-s * hf, -hw, 0), 'pietra', PIE); p.quad([up(A, t1, -1.45), up(B_, t1, -1.45), up(B_, t1, d1), up(A, t1, d1)], (s * hf, hw, 0), 'pietra', PIS); p.quad([up(A, t0, -1.45), up(A, t0, d1), up(A, t1, d1), up(A, t1, -1.45)], (s, 0, 0), 'pietra', PIE)
    # volute di raccordo fra i due ordini
    k = 12; f = lambda t: 10.9 + 4.3 * (1 - t) ** 2.3 + .12; X = lambda t: C + s * (7.1 + 3.9 * t)
    for i in range(k):
        t0, t1 = i / k, (i + 1) / k; P = [(X(t0), Y(10.9)), (X(t1), Y(10.9)), (X(t1), Y(f(t1))), (X(t0), Y(f(t0)))]; nn = (s * (f(t0) - f(t1)), 3.9 / k, 0)
        p.quad([(*v, -.15) for v in P], (0, 0, 1), 'intonaco', m, (.4, 1)); p.quad([(*v, -.7) for v in P], (0, 0, -1), 'intonaco', m, (.4, 1)); T_ = [(X(t0), Y(f(t0))), (X(t1), Y(f(t1)))]
        p.quad([(*T_[0], -.8), (*T_[1], -.8), (*T_[1], .12), (*T_[0], .12)], nn, 'pietra', PIE); p.quad([(T_[0][0], T_[0][1] - .3, .12), (T_[1][0], T_[1][1] - .3, .12), (*T_[1], .12), (*T_[0], .12)], (0, 0, 1), 'pietra', PIE)
ap_ = y0 + hf + .5; p.box(C - .35, C + .35, ap_ - .25, ap_ + .5, -.35, .35, 'pietra', PIS, facce='frsda'); tubo(p, [(C, ap_ + .5, 0), (C, ap_ + 2.7, 0)], .035, 6, 'metallo', FERRO, None); tubo(p, [(C - .75, ap_ + 1.85, 0), (C + .75, ap_ + 1.85, 0)], .03, 6, 'metallo', FERRO, None)
for x, y in ((C - .75, 1.85), (C + .75, 1.85), (C, 2.7)): p.tornio(x, 0, ap_ + y - .08, [(0, 0), (.09, .08), (0, .16)], FERRO, 6, 'metallo', 0)
for i in range(8):                                   # paracarri in peperino davanti ai gradini
    x = C - 11 + i * 3.1; y = p.terra(x, 3); p.tornio(x, 2.9, y - .1, [(.17, 0), (.16, .6), (.12, .78), (0, .84)], PIE, 9); p.solido(x - .14, x + .14, y, y + .7, 2.76, 3.04)
p.solido(0, p.L, g, Y(9), -1.4, .1); p.solido(C - 3.1, C + 3.1, Y(-.6), Y(.3), .1, 1.8)
for m_, d_ in ((9.0, 17.5), (17.0, 24.0), (23.5, 14.5)):          # lampioni in ghisa a due bracci; posizioni STIMATE dall'immagine
    P_ = p.at(m_, 0, d_); y = suolo(P_[0], P_[2]) if P_[0] < -421 else None
    if y is None: continue
    GH = lin('#23272a'); p.tornio(m_, d_, y, [(.2, 0), (.2, .1), (.13, .2), (.14, .55), (.1, .7), (.085, .95), (.06, 1.05), (.05, 3.5), (.08, 3.56), (.05, 3.66), (.04, 4.3), (.07, 4.36), (0, 4.5)], GH, 10, 'metallo', None); p.solido(m_ - .1, m_ + .1, y, y + 3.5, d_ - .1, d_ + .1)
    for s in (-1, 1):
        tubo(p, [(m_, y + 3.62, d_), (m_ + s * .25, y + 3.5, d_), (m_ + s * .5, y + 3.6, d_), (m_ + s * .62, y + 3.85, d_)], .02, 5, 'metallo', GH, None); z_ = y + 3.85
        p.tornio(m_ + s * .62, d_, z_, [(.05, 0), (.12, .04), (.12, .07)], GH, 6, 'metallo', None); p.tornio(m_ + s * .62, d_, z_ + .07, [(.12, 0), (.19, .42)], lin('#c9c4b4'), 6, 'cemento', None); p.tornio(m_ + s * .62, d_, z_ + .49, [(.23, 0), (.21, .05), (.08, .2), (.05, .26), (0, .36)], GH, 6, 'metallo', None)
# ================= VIA SAN BONAVENTURA: le case basse ai piedi di San Francesco (immagine indicata dall'utente; carta regionale per i fili)
ARA = '#cf8f6a'; BIA = '#e9e6de'; PG = lin('#8b8478')
p = Pezzo('BonA', (.5, -436.4), (7.4, -438.9), ARA); g = giu(p); t = p.terra(4.4); ops = [ap(4.4, 2.0, g, t + 2.55, 's', cor='semplice', tc=PG, legno='#9a9c9c', dav=0, l=.2), ap(5.9, .75, t + 3.95, t + 5.2, 'f', cor='semplice', tc=PG, telaio='#5a4636', l=.12), ap(2.1, .7, t + 4.0, t + 4.95, 'f', cor='semplice', tc=PG, telaio='#5a4636', l=.12), ap(4.4, 1.9, t + 2.78, t + 3.2, 'f', cor=None, telaio='#5a4636', dav=0)]
p.parete(0, p.L, g, t + 6.35, 'intonaco', p.muro, ops); [p.apri(o, R, p.muro) for o in ops]; zoccolo(p, .7, .05, PG); p.gronda(t + 6.4, .6); p.pluviale(p.L - .15, t + 6.2, c='#7a4a34')
p = Pezzo('BonP', (7.4, -438.9), (13.3, -440.4), BIA); g = giu(p); t = p.terra(4.0); ops = [ap(4.35, 1.3, g, p.terra(4.35) + 2.55, 'v', cor='semplice', tc=PG, dav=0, l=.2, inc=.2), ap(1.6, .85, t + 1.35, t + 2.15, 'f', cor='semplice', tc=PG, grata=1, telaio='#4b3a2e', l=.13), ap(4.6, .95, t + 3.75, t + 5.0, 'f', cor='semplice', tc=PG, telaio='#5a4636', l=.16)]
p.parete(0, p.L, g, t + 5.9, 'intonaco', p.muro, ops); [p.apri(o, R, p.muro) for o in ops]; zoccolo(p, .55, .05, PG); p.gronda(t + 5.95, .55)
for a, b in ((3.72, 3.85), (4.27, 4.4), (4.85, 4.98)): p.box(a, b, p.terra(4.35), p.terra(4.35) + 2.5, -.1, -.03, 'portone', lin('#7a4526'), liv=0)      # la porta a vetri ha i telai di legno
for i in range(4):                                  # paletti e catenella della pedana
    x = .6 + i * 1.75; y = p.terra(x, 2.3); p.tornio(x, 2.3, y, [(.04, 0), (.035, .85), (.055, .9), (0, .98)], FERRO, 7, 'metallo', None); p.solido(x - .04, x + .04, y, y + .9, 2.26, 2.34)
    if i: catena(p, (x - 1.75, p.terra(x - 1.75, 2.3) + .8, 2.3), (x, y + .8, 2.3), .16, .09, .008, FERRO)
p = Pezzo('BonC', (14.2, -438.1), (22.5, -440.1), BIA); g = giu(p); t = p.terra(2.0); y1 = p.terra(1.9) + .75
ops = [ap(1.9, 1.75, y1, y1 + 1.95, 'v', cor='semplice', tc=PG, l=.24, inc=.25), ap(6.0, 2.9, g, p.terra(6) + 2.75, 'v', cor='semplice', tc=PG, dav=0, l=.3, inc=.5), ap(1.9, 1.1, t + 3.75, t + 5.05, 'f', cor='semplice', tc=PG, grata=1, telaio='#4b3a2e', l=.2), ap(6.2, 1.1, t + 3.75, t + 5.05, 'f', cor='semplice', tc=PG, telaio='#4b3a2e', l=.2)]
p.parete(0, p.L, g, t + 5.9, 'intonaco', p.muro, ops); [p.apri(o, R, p.muro) for o in ops]; zoccolo(p, .55, .06, PG); p.gronda(t + 5.95, .6); p.pluviale(p.L - .2, t + 5.7, c='#5a4032')
for s in (-1, 1):                                   # le due inferriate nere aperte ai lati della vetrina
    h = 1.9 + s * .88
    for k in range(7): d = .06 + k * .13; p.box(h - .012, h + .012, y1 - .55, y1 + 2.05, d - .012, d + .012, 'metallo', FERRO, facce='frsd', liv=0)
    for y in (y1 - .5, y1 + .3, y1 + 1.1, y1 + 2.0): p.box(h - .015, h + .015, y - .015, y + .015, .04, .86, 'metallo', FERRO, liv=0)
p.box(0, p.L, giu(p), p.terra(0) + .2, 0, 1.1, 'pietra', PG, facce='fsda')
