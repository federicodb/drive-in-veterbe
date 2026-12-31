# Monumento di piazza della Repubblica, liceo scientifico Ruffini, chiesa del Murialdo con la fontana della sfera, questura. Letto da landmark.py dopo landmark_buratti.py.
# Piante e gronde dalla carta regionale, posizione del monumento dall'ortofoto; disegno dei fronti a occhio dalle immagini del 2022-2025 indicate dall'utente; misure di dettaglio e numero delle figure STIMATI. Nessuno stemma, nessuna scritta.
def lungo(a, b, r0, r1, n=6): return [((*(a[i] + (b[i] - a[i]) * k / n for i in (0, 1, 2)),), (r0 + (r1 - r0) * k / n,) * 3) for k in range(n + 1)]
def spinge():                                      # figura che regge il pilastro: corpo inclinato in avanti, braccia tese in alto
    P = []
    for s in (-1, 1): P += lungo((-.42 - .12 * s, .1 * s, .05), (-.3 - .05 * s, .1 * s, .5), .055, .07) + lungo((-.3 - .05 * s, .1 * s, .5), (-.12, .09 * s, .95), .075, .105) + [((-.36 - .12 * s, .1 * s, .035), (.13, .05, .035))] + lungo((.1, .19 * s, 1.42), (.3, .24 * s, 1.3), .055, .05) + lungo((.3, .24 * s, 1.3), (.46, .12 * s, 1.74), .048, .036) + [((.48, .11 * s, 1.79), (.05, .035, .07))]
    P += [((-.11, 0, 1.0), (.14, .17, .13)), ((-.04, 0, 1.18), (.12, .14, .15)), ((.04, 0, 1.36), (.12, .19, .13)), ((.12, 0, 1.52), (.055, .055, .08)), ((.17, 0, 1.68), (.1, .085, .125)), ((-.17, 0, .8), (.15, .17, .2)), ((-.23, 0, .62), (.15, .17, .2))]; return fonde(P, .022)
def ritta():                                       # figura in piedi sulla cima, un braccio lungo il fianco e uno sul petto
    P = []
    for s in (-1, 1): P += lungo((.02, .07 * s, .05), (0, .08 * s, .5), .05, .07) + lungo((0, .08 * s, .5), (0, .085 * s, .95), .075, .105) + [((.06, .07 * s, .035), (.12, .045, .035))]
    P += [((0, 0, 1.0), (.12, .17, .13)), ((0, 0, 1.18), (.1, .13, .15)), ((.01, 0, 1.38), (.11, .18, .13)), ((0, 0, 1.55), (.05, .05, .08)), ((.02, 0, 1.71), (.095, .08, .125)), ((-.06, 0, 1.58), (.07, .08, .17)), ((0, 0, .75), (.1, .16, .3))]
    P += lungo((0, .2, 1.43), (-.02, .24, 1.12), .05, .045) + lungo((-.02, .24, 1.12), (.05, .22, .82), .042, .035) + lungo((0, -.2, 1.43), (.03, -.25, 1.15), .05, .045) + lungo((.03, -.25, 1.15), (.15, -.03, 1.33), .042, .035); return fonde(P, .022)
def sfera():                                       # bronzo levigato rotto da spaccature profonde
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1); o = bpy.context.view_layer.objects.active
    for v in o.data.vertices:
        n = v.co.normalized(); k = abs(noise.noise(n * 1.7 + V((3, 1, 7)))); t = max(0, 1 - k / .13); v.co = n * (1 - .2 * min(1, t * 1.5) * (1 + .5 * noise.noise(n * 14)))
    return o
SCOL.update(spinge=spinge, ritta=ritta, sfera=sfera); BRONZO = lin('#4a514a')
def bronzo(p, nome, m, y, d, ang, k, c=BRONZO, tri=(2200, 260)):
    n0 = [len(p.q[0]), len(p.q[1])]; metti(p, nome, m, y, d, ang, k, c, tri)
    for l in (0, 1):
        for q in p.q[l][n0[l]:]: q['t'] = T['metallo']
# ================= PIAZZA DELLA REPUBBLICA: pilastro di bronzo retto da figure, una figura in cima
p = Pezzo('Repub', (-96.8, -152.6), (-95.9, -153.05), fronte=False); g = min(p.terra(m, d) for m in (-2, 0, 2) for d in (-2, 0, 2)); y = max(p.terra(m, d) for m in (-1.9, 1.9) for d in (-1.9, 1.9)) + .38
p.box(-1.95, 1.95, g - .4, y, -1.95, 1.95, 'pietra', lin('#8d8a82')); p.box(-1.8, 1.8, y, y + .12, -1.8, 1.8, 'metallo', BRONZO); p.solido(-1.95, 1.95, g - .4, y + .12, -1.95, 1.95); p.solido(-1.1, 1.1, y, y + 7.4, -1.1, 1.1); y += .12
prof = [(1.78, .80), (2.0, .72), (2.5, .635), (3.3, .575), (4.6, .53), (6.1, .485), (7.35, .45)]
for (h0, r0), (h1, r1) in zip(prof, prof[1:]):
    for q in range(4):
        c = lambda r, k: [(-r, r), (r, r), (r, -r), (-r, -r)][(q + k) % 4]; A, B, C, D = c(r0, 0), c(r0, 1), c(r1, 1), c(r1, 0); p.quad([(A[0], y + h0, A[1]), (B[0], y + h0, B[1]), (C[0], y + h1, C[1]), (D[0], y + h1, D[1])], ([0, 1, 0, -1][q], (r0 - r1) / (h1 - h0), [1, 0, -1, 0][q]), 'metallo', tuple(v * (1.0 + .12 * (q % 2)) for v in BRONZO), (2 * r0, h1 - h0))
p.box(-.8, .8, y + 1.74, y + 1.78, -.8, .8, 'metallo', BRONZO, facce='b'); p.box(-.45, .45, y + 7.35, y + 7.37, -.45, .45, 'metallo', BRONZO, facce='a')
for m, d, a in ((-.42, 1.32, 270), (.45, 1.36, 265), (1.34, .1, 180), (.35, -1.33, 90), (-.45, -1.35, 95), (-1.34, -.05, 0)): bronzo(p, 'spinge', m, y, d, a, 1.0)
bronzo(p, 'ritta', 0, y + 7.36, 0, 90, 1.06)
# ================= LICEO SCIENTIFICO RUFFINI: fronte sul cortile di via della Verità
BIA, MAT, TRA, INF = lin('#e9e6dd'), lin('#a5654a'), lin('#c5b69e'), '#74504a'
def nastro(p, O, c, w, b, h, n): W = w / n; O += [ap(c - w / 2 + W * (i + .5), W - .09, b, h, telaio=INF, dav=0, inc=.2) for i in range(n)]
def ruffini(nome, a, b, tri, sin, ing=None):
    p = Pezzo(nome, a, b, '#e9e6dd'); R = random.Random(len(nome) * 5 + 1); g = giu(p); t0 = max(p.terra(0), p.terra(p.L)); top = 29.4; O0, O1 = [], []; F = [t0 + 5.0 + 3.95 * i for i in range(3)]
    for c, w in tri:
        nastro(p, O0, c, w, t0 + 1.55, t0 + 3.65, 3)
        for f in F: nastro(p, O1, c, w, f + 1.0, f + 3.0, 3)
    for c in sin:
        if ing is None or abs(c - ing) > 1.6: O0.append(ap(c, 1.3, t0 + 1.55, t0 + 3.65, telaio=INF, dav=0))
        for f in F: O1.append(ap(c, 1.3, f + .85, f + 3.0, telaio=INF, dav=0))
    if ing is not None: O0.append(ap(ing, 3.2, t0 + .32, t0 + 3.1, 'v', inc=.7, dav=0))
    p.parete(0, p.L, g, t0 + 4.55, 'pietra', TRA, O0); p.parete(0, p.L, t0 + 4.55, top, 'intonaco', BIA, O1); [p.apri(o, R, TRA, 'pietra') for o in O0]; [p.apri(o, R, BIA) for o in O1]
    p.cornice(0, p.L, t0 + 4.5, .28, .16, TRA, giro=False); zoccolo(p, .7, .07, lin('#a39682'))
    for f in F: p.box(0, p.L, f + 3.42, f + 3.6, 0, .06, 'cemento', lin('#cfcabd'), facce='fab')
    for c, w in tri:                               # pilastrini di mattoni ai lati delle finestre, davanzali continui, tende basse
        for x in (c - w / 2 - .24, c + w / 2 + .24):
            for f in F: p.box(x - .19, x + .19, f + .55, f + 3.38, 0, .16, 'mattone', MAT, facce='fsdab')
        for f in F: p.box(c - w / 2 - .4, c + w / 2 + .4, f + .82, f + .97, 0, .22, 'pietra', TRA, facce='fsdab')
        p.box(c - w / 2, c + w / 2, t0 + 1.4, t0 + 1.53, 0, .18, 'pietra', TRA, facce='fsdab', liv=0)
    if ing is not None:
        p.box(ing - 2.3, ing + 2.3, t0 + 3.35, t0 + 3.52, 0, 1.5, 'cemento', lin('#cfcabd'))
        for i in (0, 1): p.box(ing - 2.4 + .0, ing + 2.4, t0 - .6, t0 + .16 * (i + 1), 0, 1.7 - .35 * i, 'pietra', PEPC, facce='fsda'); p.solido(ing - 2.4, ing + 2.4, t0 - .6, t0 + .16 * (i + 1), 0, 1.7 - .35 * i)
        for c, w in tri:                           # pannelli azzurri sotto le finestre del piano terra, senza scritte
            p.box(c - w / 2, c + w / 2, t0 + .62, t0 + 1.36, .05, .11, 'cemento', lin('#2f62a8'), facce='fsdab')
        for x, col in ((ing - 2.0, ('#1f7a45', '#e8e6e0', '#b32a2a')), (ing + 2.0, ('#23408e',) * 3)):
            p.box(x - .02, x + .02, t0 + 3.5, t0 + 5.4, .3, .34, 'metallo', FERRO, facce='fsd', liv=0)
            for i, c in enumerate(col): p.quad([(x + .05 + .13 * i, t0 + 3.75, .32 + .05 * i), (x + .18 + .13 * i, t0 + 3.7, .37 + .05 * i), (x + .18 + .13 * i, t0 + 5.25, .37 + .05 * i), (x + .05 + .13 * i, t0 + 5.3, .32 + .05 * i)], (0, 0, 1), 'cemento', lin(c), liv=0)
    p.gronda(top + .02, 1.05, '#b9a58c'); p.pluviale(p.L - .5, top - .3, .06); return p
ruffini('LicS', (139.8, 115.8), (163.3, 103.8), [(3.2, 3.8), (7.9, 3.8), (19.3, 3.8), (23.4, 3.5)], [11.2, 13.4, 15.7], 14.55)
ruffini('LicO', (126.3, 93.8), (136.6, 114.2), [(3.6, 4), (9.2, 4), (19.4, 4)], [13.2, 15.4])
ruffini('LicN', (153.3, 80.2), (126.3, 93.8), [(4, 4), (10, 4), (20, 4), (26, 4)], [13.8, 16.2])
ruffini('LicE', (163.6, 100.5), (153.3, 80.2), [(4, 4), (10, 4), (18.5, 4)], [13.4, 15.2])
def cancellata(nome, a, b, alto=1.95, muro=.55, pil=()):
    p = Pezzo(nome, a, b, fronte=False); n = max(1, round(p.L / 1.6)); TU = lin('#7d7566')
    for i in range(n):
        x0, x1 = p.L * i / n, p.L * (i + 1) / n; y0 = max(p.terra(x0, 0), p.terra(x1, 0)); p.box(x0, x1, y0 - .8, y0 + muro, -.17, .17, 'pietra', TU, facce='fra' + ('s' if not i else '') + ('d' if i == n - 1 else '')); p.box(x0, x1, y0 + muro, y0 + muro + .09, -.21, .21, 'pietra', PEPC, facce='frab', liv=0)
        h = y0 + muro + .09; p.quad([(x0, h, 0), (x1, h, 0), (x1, h + alto, 0), (x0, h + alto, 0)], (0, 0, 1), 'ringhiera', (.09, .1, .11), (x1 - x0, alto)); p.box(x0 - .025, x0 + .025, h, h + alto + .12, -.025, .025, 'metallo', (.09, .1, .11), facce='fsdr', liv=0)
        for yy in (h + .22, h + alto * .82): p.box(x0, x1, yy, yy + .035, -.02, .02, 'metallo', (.09, .1, .11), facce='frab', liv=0)
        p.solido(x0, x1, y0 - .8, h + alto, -.17, .17)
    for x in pil: t = p.terra(x, 0); p.box(x - .33, x + .33, t - .5, t + 2.75, -.33, .33, 'pietra', TU); p.box(x - .42, x + .42, t + 2.75, t + 2.95, -.42, .42, 'pietra', PEPC); p.solido(x - .33, x + .33, t - .5, t + 2.9, -.33, .33)
    return p
cancellata('LicC1', (161.8, 129.35), (172.4, 121.9)); cancellata('LicC2', (172.4, 121.9), (176.3, 120.55), pil=(3.9,)); cancellata('LicC3', (176.7, 120.4), (179.7, 118.4), alto=2.35, muro=.04, pil=(3.2,))
# ================= CHIESA DI SAN LEONARDO MURIALDO: corpo alto intonacato, corpo basso bianco con la fascia di mattoni
CA, CB = lin('#d9d2c2'), lin('#ece9e2')
def murialdo(nome, a, b, top, fascia, ops, tinta='#ece9e2'):
    p = Pezzo(nome, a, b, tinta); R = random.Random(len(nome) + 3); g = giu(p); m = p.muro; p.parete(0, p.L, g, top - fascia, 'intonaco', m, ops); [p.apri(o, R, m) for o in ops]
    if fascia: p.box(0, p.L, top - fascia, top, -.1, .07, 'mattone', lin('#a8745a'), facce='fsdab')
    p.box(0, p.L, top, top + .14, -.3, .16, 'cemento', lin('#bdb6a8'), facce='fsdab'); zoccolo(p, .5, .05, lin('#8f8a80')); return p
G = 61.95
p = murialdo('MurO', (1106.2, 446.3), (1099.4, 457.8), 70.9, 1.9, [ap(2.2 + .75 * i, .22, 65.2, 68.0, telaio='#3b3f44', dav=0) for i in range(4)]); p.box(8.3, 9.9, 64.4, 67.8, 0, .08, 'cemento', lin('#2f66a6'), facce='fsdab'); p.box(8.75, 9.45, 65.0, 66.9, .08, .12, 'cemento', lin('#dfe3e6'), facce='fsdab', liv=0)
p = murialdo('MurS', (1099.4, 457.8), (1109.5, 463.3), 70.9, 1.9, [ap(2.6, 2.3, G, 64.9, 'p', legno='#7a5232', inc=.5, dav=0), ap(6.3, .25, 65.2, 68.0, telaio='#3b3f44', dav=0), ap(7.2, .25, 65.2, 68.0, telaio='#3b3f44', dav=0), ap(8.1, .25, 65.2, 68.0, telaio='#3b3f44', dav=0)]); p.box(1.0, 4.3, 65.25, 65.42, 0, 1.3, 'cemento', lin('#bdb6a8')); p.box(4.9, 5.9, 66.4, 67.6, 0, .06, 'cemento', lin('#b8463c'), facce='fsdab')
p = murialdo('MurA', (1110.5, 434.4), (1106.7, 441.2), 78.6, 0, [ap(3.9, 1.1, 64.5, 76.6, telaio='#5b5248', dav=0)], '#d9d2c2'); p.box(3.75, 3.87, 78.6, 81.2, -.6, -.48, 'metallo', FERRO); p.box(3.2, 4.42, 80.2, 80.32, -.6, -.48, 'metallo', FERRO)
murialdo('MurL', (1106.7, 441.2), (1132.3, 456.1), 78.6, 0, [ap(3 + 3.4 * i, 1.3, 75.5, 77.4, telaio='#5b5248', dav=0) for i in range(8)], '#d9d2c2')
# ---- fontana: vasche poligonali a gradoni di granito, massi squadrati, la sfera di bronzo
p = Pezzo('Sfera', (1050.5, 462.2), (1051.4, 462.6), fronte=False); GR = lin('#a9a8a2'); AC = (.05, .075, .07); y = max(p.terra(7.5 * math.cos(a / 4 * math.pi), 7.5 * math.sin(a / 4 * math.pi)) for a in range(8)); g = min(p.terra(7.5 * math.cos(a / 4 * math.pi), 7.5 * math.sin(a / 4 * math.pi)) for a in range(8)) - .5
def vasca(m, d, r, y0, h, n, sp=.42): p.tornio(m, d, y0, [(r, g - y0), (r, h), (r - sp, h)], GR, n, ks=1, kd=1); p.tornio(m, d, y0, [(r - sp, h), (r - sp, h - .32)], GR, n); p.tornio(m, d, y0, [(r - sp, h - .2), (.02, h - .199)], AC, n, 'metallo')
vasca(0, 0, 7.6, y, .48, 9); vasca(1.1, -.9, 5.2, y, .86, 8); vasca(1.9, -1.4, 3.1, y, 1.24, 7)
for m0, m1, d0, d1, h in ((-4.9, -3.2, .6, 2.0, .95), (-2.9, -1.7, 2.7, 4.2, .8), (.4, 1.9, 3.3, 4.6, 1.15), (3.9, 5.3, 1.4, 2.6, 1.3), (-3.9, -2.5, -3.4, -1.9, 1.1), (1.0, 2.8, -2.3, -.5, 1.75), (3.3, 4.3, -3.2, -2.2, 1.5)): p.box(m0, m1, g, y + h, d0, d1, 'pietra', GR)
for a in range(9): t = (a + .5) / 9 * math.tau; q = p.at(6.9 * math.cos(t), y, 6.9 * math.sin(t)); p.sol.append([round(q[0], 3), round(y, 3), round(q[2], 3), .75, .5, 2.6, round(math.atan2(math.cos(math.atan2(q[2] - p.a[1], q[0] - p.a[0])), 0) * 0 - math.atan2(q[2] - p.a[1], q[0] - p.a[0]), 4)])
bronzo(p, 'sfera', 1.9, y + 1.75 + .82, -1.4, 20, .86, lin('#8a6a3c'), (3800, 420))
# ================= QUESTURA: due blocchi a fasce, pannelli bruni e nastri di vetro azzurrato
PAN, CAP = lin('#a2806a'), lin('#a98d78')
def fasce(nome, a, b, top, piani, base, stacco=None):
    p = Pezzo(nome, a, b, '#a2806a'); R = random.Random(len(nome) * 3 + 2); g = giu(p); H_ = 1.75; pas = (top - 1.5 - base) / piani; O = []; n = max(3, round(p.L / 1.45)); W = p.L / n
    for i in range(piani):
        y0 = base + pas * i + pas - H_
        for k in range(n): st = stacco is not None and abs((k + .5) * W - stacco) < W * .55; O.append(ap((k + .5) * W, W - (.42 if st else .07), y0, y0 + H_, telaio='#5a5f63' if not st else '#2b2622', dav=0, inc=.3 if st else .1))
    p.parete(0, p.L, g, top, 'cemento', PAN, O); [p.apri(o, R, PAN, 'cemento') for o in O]
    for i in range(piani + 1):                     # giunti fra i pannelli e filo dei nastri
        y0 = base + pas * i; p.box(0, p.L, y0 - .05, y0 + .02, 0, .05, 'cemento', tuple(v * .72 for v in PAN), facce='fab', liv=0)
    p.box(0, p.L, top - 1.35, top + .1, 0, .5, 'cemento', CAP, facce='fsdab'); zoccolo(p, .8, .08, lin('#6f6a62')); return p
A = dict(top=34.0, piani=5, base=14.6); B = dict(top=33.8, piani=4, base=18.2)
fasce('QueAn', (277.2, 878.2), (268.9, 869.0), stacco=5.3, **A); fasce('QueAe', (263.6, 890.4), (277.2, 878.2), **A); fasce('QueAo', (268.9, 869.0), (246.2, 889.3), **A); fasce('QueAs', (246.2, 889.3), (255.2, 899.4), stacco=6.2, **A)
fasce('QueBo', (257.4, 901.5), (272.4, 918.8), **B); fasce('QueBs', (272.4, 918.8), (280.9, 911.0), stacco=5.6, **B); q = fasce('QueBn', (280.9, 911.0), (266.4, 896.6), **B)
q.box(3.0, 4.1, 20.5, 27.5, .9, 1.05, 'cemento', lin('#2f62a0')); [q.box(x, x + .1, 16.2, 28.0, .92, 1.03, 'metallo', lin('#b9bcbd'), facce='fsdr') for x in (2.85, 4.15)]      # insegna verticale azzurra, senza scritte
