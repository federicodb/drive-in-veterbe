# Piazza della Rocca (Digital Twin 1:1 da foto Panoramax + Wikimedia):
# 1) Palazzo dei Portici / Grandori (ED 6291, fronte 51.7 m davanti alla Fontana del Vignola: 11 archi 3+5+3 in bugnato di peperino, balaustra, timpani, 3 piani ocra-sabbia)
# 2) Rocca Albornoz (ED 9475, avancorpo crema-ocra con 2 archi ciechi gemelli in pietra, bandiere Italia/UE, bacheche museo)
# 3) 4 lampioni storici a candelabro a 5 bracci attorno alla Fontana del Vignola (sull'isola pedonale, >3.5 m dalle corsie)
# 4) Paracarri a sfera di peperino sullo spartitraffico centrale (esattamente a metà tra le due carreggiate opposte)

_PEP_SC = lin('#5a544b')   # peperino bugnato scuro (Palazzo dei Portici)
_PEP_CH = lin('#8a8173')   # peperino chiaro (cornici, balaustra, sfere, basamenti)
_OCRA_G = lin('#c9ae84')   # intonaco ocra-sabbia Palazzo Grandori
_CREMA_R = lin('#d8c7a3')  # intonaco crema-ocra Rocca Albornoz
_SCURO_G = '#2d241e'       # persiane scure marrone-antracite
_GHISA = lin('#282b2e')    # ghisa scura dei candelabri storici
_VETRO_C = lin('#fff1cf')  # vetro caldo delle lanterne
_TENDA_G = lin('#ede5d2')  # insegne/tendoni crema Grandori

# ---------------- 1. PALAZZO DEI PORTICI / GRANDORI (ED 6291) ----------------
# Fronte verso Fontana del Vignola: a=(-135.3, -520.7) -> b=(-99.7, -483.15), L=51.74m, normale verso Piazza della Rocca
_pg = Pezzo('RoccaPortici', (-135.3, -520.7), (-99.7, -483.15), '#c9ae84')
_Rg = random.Random(6291)
_Lg = _pg.L
_yg0 = min(_pg.terra(m, .4) for m in (2, _Lg * .25, _Lg * .5, _Lg * .75, _Lg - 2)) - .35
_yp0 = max(_pg.terra(m, .4) for m in (2, _Lg * .25, _Lg * .5, _Lg * .75, _Lg - 2))
_y1 = _yp0 + 5.75   # imposta 1° piano sopra il porticato
_y2 = _y1 + 4.55    # 2° piano
_y3 = _y2 + 4.25    # 3° piano
_ytop = _y3 + 4.05  # gronda principale (~18.6 m fuori terra, coerente con ED 6291 H=20.5m)

# 11 campate (3 sx + 5 centro + 3 dx) separate da 4 grandi lesene bugnate verticali
_marg = 1.15
_passo = (_Lg - 2 * _marg) / 11.0
_arc_g = []
_fin1 = []
_fin2 = []
_fin3 = []
for _i in range(11):
    _mc = _marg + (_i + .5) * _passo
    _aw = _passo * .66
    # Arco a tutto sesto del portico profondo 2.4 m (con vetrina interna)
    _arc_g.append(ap(_mc, _aw, _yg0, _yp0 + 3.45, k='n', r=_aw * .49, inc=2.2, dav=0, telaio='#3b352e', tenda='#ede5d2' if 4 <= _i <= 9 else None))
    # Finestre dei 3 piani superiori (1° piano più alte con timpano triangolare)
    _fin1.append(ap(_mc, 1.48, _y1 + .95, _y1 + 3.55, inc=.30, scuri=_SCURO_G, telaio='#3a352f', cor='semplice', tc=_PEP_SC, l=.20))
    _fin2.append(ap(_mc, 1.42, _y2 + .85, _y2 + 3.15, inc=.26, scuri=_SCURO_G, telaio='#3a352f', cor='semplice', tc=_PEP_SC, l=.18))
    _fin3.append(ap(_mc, 1.38, _y3 + .80, _y3 + 2.85, inc=.24, scuri=_SCURO_G, telaio='#3a352f', cor='semplice', tc=_PEP_SC, l=.16))

# Piano terra in bugnato di peperino scuro + 3 piani superiori in intonaco ocra-sabbia
_pg.parete(0, _Lg, _yg0, _y1, 'pietra', _PEP_SC, _arc_g)
_pg.parete(0, _Lg, _y1, _ytop, 'intonaco', _OCRA_G, _fin1 + _fin2 + _fin3)
for _o in _arc_g + _fin1 + _fin2 + _fin3:
    _pg.apri(_o, _Rg, _OCRA_G)
for _o in _arc_g:
    _pg.ghiera(_o, .32, 0, .14, _PEP_SC, 14)

# Marcapiano in peperino tra piano terra e 1° piano + sotto il cornicione
_pg.box(-.15, _Lg + .15, _y1 - .26, _y1 + .16, 0, .38, 'pietra', _PEP_SC)
_pg.box(-.10, _Lg + .10, _y2 - .12, _y2 + .06, 0, .16, 'pietra', _PEP_CH, liv=0)
_pg.box(-.10, _Lg + .10, _y3 - .12, _y3 + .06, 0, .16, 'pietra', _PEP_CH, liv=0)

# 4 grandi lesene bugnate verticali in peperino che dividono i 3 corpi (0, dopo 3, dopo 8, fine)
for _ml in (0.52, _marg + 3 * _passo, _marg + 8 * _passo, _Lg - 0.52):
    _pg.box(_ml - .55, _ml + .55, _yg0, _ytop, 0, .24, 'pietra', _PEP_SC, facce='fsd')
    # Bugne orizzontali in rilievo sulle lesene (solo LOD 0)
    for _yb in range(int(_y1) + 1, int(_ytop), 1):
        _pg.box(_ml - .58, _ml + .58, _yb, _yb + .46, .20, .30, 'pietra', _PEP_SC, facce='fsdab', liv=0)

# Timpani triangolari in peperino sulle 11 finestre del 1° piano
for _o in _fin1:
    _mc = _o['m']; _yt = _o['y1'] + .16
    _pg.box(_mc - 1.02, _mc + 1.02, _yt, _yt + .16, 0, .30, 'pietra', _PEP_SC, liv=0)
    # Due spioventi del timpano
    _pg.quad([(_mc - 1.0, _yt + .16, .28), (_mc, _yt + .68, .28), (_mc, _yt + .52, .28), (_mc - 1.0, _yt + .16, .28)], (0, 0, 1), 'pietra', _PEP_SC, liv=0)
    _pg.quad([(_mc, _yt + .68, .28), (_mc + 1.0, _yt + .16, .28), (_mc + 1.0, _yt + .16, .28), (_mc, _yt + .52, .28)], (0, 0, 1), 'pietra', _PEP_SC, liv=0)

# Balaustra in peperino al 1° piano sopra i 5 archi centrali (come nella foto reale)
_b0 = _marg + 3 * _passo + .45
_b1 = _marg + 8 * _passo - .45
_pg.box(_b0, _b1, _y1 + .05, _y1 + .22, 0, .55, 'pietra', _PEP_SC)
_pg.balaustra([(_b0 + .15, .44), (_b1 - .15, .44)], _y1 + .22, .92, _PEP_CH)

# Insegne crema GRANDORI sotto gli archi centrali/destri (dentro la galleria, zero sporgenza in strada)
for _i in (4, 5, 6, 8, 9):
    _mc = _marg + (_i + .5) * _passo
    _pg.box(_mc - 1.15, _mc + 1.15, _yp0 + 3.05, _yp0 + 3.55, -1.25, -1.10, 'intonaco', _TENDA_G, facce='f', liv=0)

# Grande cornicione sporgente in peperino a mensole + gronda
_pg.cornice(0, _Lg, _ytop, .68, .72, _PEP_SC, giro=False)
_pg.gronda(_ytop + .68, .55, '#4b433b', '#8d5b3e')

# ---------------- 2. ROCCA ALBORNOZ — AVANCORPO ARCHI CIECHI + BANDIERE (ED 9475) ----------------
# Lato lungo verso Piazza della Rocca: (-212.8, -451.6) -> (-229.85, -467.55), L=23.3m, normale verso NE (strada e prato)
_pr = Pezzo('RoccaArchi', (-212.8, -451.6), (-229.85, -467.55), '#d8c7a3')
_Rr = random.Random(9475)
_Lr = _pr.L
_yr0 = min(_pr.terra(m, .5) for m in (2, _Lr * .5, _Lr - 2)) - .3
_yrp = max(_pr.terra(m, .5) for m in (2, _Lr * .5, _Lr - 2))
_yrtop = _yrp + 13.6

# Finestre alte ad arco e rettangolari + 2 finestrelle quadrate sotto gli archi ciechi (da reale_008.jpg)
_fr_op = [
    ap(4.2, 1.35, _yrp + 8.4, _yrp + 11.2, r=.65, inc=.35, telaio='#463e36', cor='semplice', tc=_PEP_CH, l=.18),
    ap(9.5, 1.35, _yrp + 8.4, _yrp + 11.2, r=.65, inc=.35, telaio='#463e36', cor='semplice', tc=_PEP_CH, l=.18),
    ap(16.0, 1.25, _yrp + 8.6, _yrp + 10.9, inc=.32, telaio='#463e36', cor='semplice', tc=_PEP_CH, l=.16),
    ap(20.2, 1.25, _yrp + 8.6, _yrp + 10.9, inc=.32, telaio='#463e36', cor='semplice', tc=_PEP_CH, l=.16),
    ap(5.2, .95, _yrp + 2.7, _yrp + 3.55, inc=.26, telaio='#463e36', cor='semplice', tc=_PEP_CH, l=.12),
    ap(8.4, .95, _yrp + 2.7, _yrp + 3.55, inc=.26, telaio='#463e36', cor='semplice', tc=_PEP_CH, l=.12),
]
_pr.parete(0, _Lr, _yr0, _yrp + 2.1, 'pietra', _PEP_CH)
_pr.parete(0, _Lr, _yrp + 2.1, _yrtop, 'intonaco', _CREMA_R, _fr_op)
for _o in _fr_op:
    _pr.apri(_o, _Rr, _CREMA_R)

# Due grandi archi ciechi gemelli in peperino (firma visiva della Rocca in reale_008.jpg)
for _ma in (5.2, 8.4):
    _ao = ap(_ma, 2.55, _yrp + 4.0, _yrp + 6.1, r=1.25)
    _pr.ghiera(_ao, .28, 0, .16, _PEP_CH, 14)
    # Piedritti in peperino degli archi ciechi
    _pr.box(_ma - 1.42, _ma - 1.14, _yrp + 4.0, _yrp + 6.1, 0, .16, 'pietra', _PEP_CH, facce='fsd', liv=0)
    _pr.box(_ma + 1.14, _ma + 1.42, _yrp + 4.0, _yrp + 6.1, 0, .16, 'pietra', _PEP_CH, facce='fsd', liv=0)
# Cordolo/marcapiano e gronda della Rocca
_pr.box(0, _Lr, _yrp + 3.85, _yrp + 4.08, 0, .18, 'pietra', _PEP_CH, liv=0)
_pr.box(0, _Lr, _yrp + 7.85, _yrp + 8.08, 0, .18, 'pietra', _PEP_CH, liv=0)
_pr.cornice(0, _Lr, _yrtop, .45, .48, _PEP_CH, giro=False)
_pr.gronda(_yrtop + .45, .45, '#5a493c', '#986346')

# Muretto basso di terrazzo + bandiere Italia/UE sul corpo adiacente della Rocca (-198.1, -439.55) -> (-206.9, -447.7)
_pr2 = Pezzo('RoccaBandiere', (-198.1, -439.55), (-206.9, -447.7), None, fronte=False)
_yb0 = _pr2.terra(_pr2.L * .5, .4)
# Due aste inclinate con bandiera Italia (verde-bianco-rosso) e UE (blu) + 2 bacheche museo sul prato
for _mi, _cols in ((4.2, [lin('#1f7a3e'), lin('#eceae2'), lin('#b82a2a')]), (5.6, [lin('#1c3c8a'), lin('#1c3c8a'), lin('#1c3c8a')])):
    _pr2.box(_mi - .03, _mi + .03, _yb0 + 4.2, _yb0 + 5.7, .05, 1.35, 'metallo', _GHISA, liv=0)
    for _ci, _cc in enumerate(_cols):
        _d0 = .42 + _ci * .28
        _pr2.box(_mi - .02, _mi + .02, _yb0 + 4.55, _yb0 + 5.35, _d0, _d0 + .28, 'intonaco', _cc, liv=0)
# Due pannelli informativi verdi del Museo Nazionale Etrusco sul prato (a 1.6 m dal muro, ben dentro l'aiuola erbosa)
for _mp in (2.2, 4.0):
    _pr2.box(_mp - .62, _mp + .62, _yb0 + .95, _yb0 + 1.85, 1.45, 1.56, 'intonaco', lin('#d8ded4'), liv=0)
    _pr2.box(_mp - .58, _mp - .52, _yb0, _yb0 + 1.0, 1.48, 1.54, 'metallo', lin('#2d5a42'), liv=0)
    _pr2.box(_mp + .52, _mp + .58, _yb0, _yb0 + 1.0, 1.48, 1.54, 'metallo', lin('#2d5a42'), liv=0)

# ---------------- 3. 4 LAMPIONI A CANDELABRO A 5 BRACCI (ATTORNO ALLA FONTANA DEL VIGNOLA) ----------------
# Fontana del Vignola: centro (-126.0, -465.5), raggio vasca 7.8 m; isola pedonale libera fino a ~11 m
_LAMP_ROCCA = [
    (-117.4, -461.4),  # est-sud-est (lato Grandori, 10.4 m da corsia)
    (-120.2, -473.2),  # nord-est (tra Fontana e Grandori, 6.4 m da corsia)
    (-134.2, -470.4),  # nord-ovest (lato ingresso piazza, 5.8 m da corsia)
    (-120.8, -456.8),  # sud-est sull'isola pedonale Fontana (lontano da STR 1177)
]
for _li, (_lx, _lz) in enumerate(_LAMP_ROCCA):
    _lp = Pezzo(f'RoccaCand{_li}', (_lx - .4, _lz), (_lx + .4, _lz), None, fronte=False)
    _yl = suolo(_lx, _lz) - .05
    # Basamento ottagonale in peperino + fusto tornito in ghisa + lanterna alta centrale
    _lp.tornio(.4, 0, _yl, [(.34, 0), (.34, .65), (.28, .72), (.22, .85), (.16, 1.4), (.11, 2.2), (.08, 4.15), (.14, 4.25), (.08, 4.35)], _GHISA, 8, tipo='metallo', liv=0)
    _lp.box(.08, .72, _yl, _yl + .68, -.32, .32, 'pietra', _PEP_CH)
    # Lanterna centrale alta
    _lp.box(.24, .56, _yl + 4.35, _yl + 4.88, -.16, .16, 'vetro', _VETRO_C, liv=0)
    _lp.box(.18, .62, _yl + 4.88, _yl + 5.04, -.22, .22, 'metallo', _GHISA, liv=0)
    # 4 bracci a croce con lanterne laterali
    for _dx, _dz in ((.62, 0), (-.62, 0), (0, .62), (0, -.62)):
        _lp.box(.4 + min(0, _dx) - .03, .4 + max(0, _dx) + .03, _yl + 3.68, _yl + 3.76, min(0, _dz) - .03, max(0, _dz) + .03, 'metallo', _GHISA, liv=0)
        _lp.box(.4 + _dx - .13, .4 + _dx + .13, _yl + 3.76, _yl + 4.22, _dz - .13, _dz + .13, 'vetro', _VETRO_C, liv=0)
        _lp.box(.4 + _dx - .17, .4 + _dx + .17, _yl + 4.22, _yl + 4.34, _dz - .17, _dz + .17, 'metallo', _GHISA, liv=0)
    # LOD 1 semplificato
    _lp.box(.32, .48, _yl + .68, _yl + 4.6, -.08, .08, 'metallo', _GHISA, liv=1)
    _lp.solido(.10, .70, _yl, _yl + 2.2, -.30, .30)

# ---------------- 4. PARACARRI A SFERA DI PEPERINO SULLO SPARTITRAFFICO CENTRALE ----------------
# Esattamente sulla linea mediana tra STR 521 e STR 524, solo tratto centrale libero (>2.8 m da ogni corsia e lontano dai raccordi!)
_SFERE = [(-157.0, -470.8), (-164.8, -461.6), (-172.6, -452.4)]
for _si, (_sx, _sz) in enumerate(_SFERE):
    _sp = Pezzo(f'RoccaSfera{_si}', (_sx - .35, _sz), (_sx + .35, _sz), None, fronte=False)
    _ys = suolo(_sx, _sz) - .04
    # Basamento quadrato + collo + sfera tornita in peperino (come in reale_008.jpg)
    _sp.box(.08, .62, _ys, _ys + .22, -.27, .27, 'pietra', _PEP_CH)
    _sp.tornio(.35, 0, _ys + .22, [(.20, 0), (.15, .07), (.24, .18), (.29, .30), (.28, .42), (.21, .53), (.11, .60), (.02, .63)], _PEP_CH, 10, tipo='pietra', liv=0)
    _sp.box(.15, .55, _ys + .22, _ys + .82, -.20, .20, 'pietra', _PEP_CH, liv=1)
    _sp.solido(.10, .60, _ys, _ys + .82, -.25, .25)
