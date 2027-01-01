# Ospedale Vecchio (ED 6208 + ED 6210) e Palazzo Farnese (ED 2711 + ED 2679) sul Ponte del Duomo.
# Modellati 1:1 dalle fotografie Street View (ottobre 2025) fornite dall'utente, con fronte=True per sostituire completamente le facciate procedurali generiche.

_OSP_INT = lin('#e7dfd0')   # intonaco avorio-calce storico dell'Ospedale Vecchio
_OSP_PEP = lin('#8a8275')   # peperino grigio-cenere (basamento, conci d'angolo, ghiere)
_OSP_SC = lin('#6d665b')    # peperino scuro (colonnine trifore/bifore, archi, mensole)
_FAR_INT = lin('#ebe6da')   # intonaco bianco-crema pulito di Palazzo Farnese (come in foto!)
_FAR_PEP = lin('#8c867c')   # cornici in peperino di Palazzo Farnese (senza persiane esterne!)
_VANO_SC = lin('#1e2022')   # interno scuro delle trifore/bifore gotiche

# ---------------- 1. OSPEDALE VECCHIO — CORPO PRINCIPALE SUL PONTE (ED 6208) ----------------
# Fronte sud-est verso il Ponte del Duomo: (-360.05, 293.3) -> (-347.35, 300.0), L=14.37 m, top=6.67 m
_po = Pezzo('OspPrinc', (-360.05, 293.3), (-347.35, 300.0), '#e7dfd0')
_Ro = random.Random(6208)
_Lo = _po.L
_yo0 = -9.1
_yop = -1.2     # quota piano ponte / imposta bifore inferiori
_yo1 = 1.65     # marcapiano / davanzale delle 4 grandi trifore gotiche
_yotop = 6.67

# Basamento in conci di peperino a faccia-vista fino a quota ponte + portone ad arco ribassato in basso e finestrelle quadrate
_ops_b = [
    ap(3.2, 1.35, _yo0 + 1.2, _yo0 + 3.2, 'p', r=.55, inc=.42, dav=0, cor='semplice', tc=_OSP_SC, l=.18),
    ap(8.2, 1.05, _yo0 + 4.4, _yo0 + 5.6, inc=.34, cor='semplice', tc=_OSP_SC, l=.14),
    ap(11.6, 1.05, _yo0 + 4.4, _yo0 + 5.6, inc=.34, cor='semplice', tc=_OSP_SC, l=.14),
]
# 4 grandi bifore ogivali inferiori + 4 grandi trifore gotiche superiori + 3 finestre quadrate sottotetto (da foto!)
_ops_u = []
_assi_o = [2.1, 5.5, 8.9, 12.3]
for _mc in _assi_o:
    # Bifora ogivale al piano inferiore (due archi + colonnina centrale)
    _ops_u.append(ap(_mc, 1.55, _yop + .45, _yop + 2.35, r=.76, inc=.38, telaio='#2e2a26', cor='semplice', tc=_OSP_SC, l=.18))
    # Grande trifora gotica al piano nobile (tre archetti con due colonnine in peperino e ghiera ogivale!)
    _ops_u.append(ap(_mc, 2.05, _yo1 + .55, _yo1 + 3.05, r=1.02, inc=.42, telaio='#2a2724', cor='semplice', tc=_OSP_SC, l=.22))
# Finestre quadrate rettangolari del sottotetto (come nella foto reale!)
for _mc in (3.8, 7.2, 10.6):
    _ops_u.append(ap(_mc, 1.08, _yotop - 1.55, _yotop - .48, inc=.28, telaio='#3b352e', cor='semplice', tc=_OSP_PEP, l=.16))

_po.parete(0, _Lo, _yo0, _yop + .2, 'pietra', _OSP_PEP, _ops_b)
_po.parete(0, _Lo, _yop + .2, _yotop, 'intonaco', _OSP_INT, _ops_u)
for _o in _ops_b + _ops_u:
    _po.apri(_o, _Ro, _OSP_INT)

# Dettagli scultorei delle 4 trifore gotiche e delle 4 bifore: ghiere sporgenti + colonnine in peperino!
for _mc in _assi_o:
    # Ghiera sporgente + 2 colonnine sottili per ogni trifora gotica
    _po.ghiera(ap(_mc, 2.05, _yo1 + .55, _yo1 + 3.05, r=1.02), .22, 0, .14, _OSP_PEP, 14)
    _po.box(_mc - 1.15, _mc + 1.15, _yo1 + .40, _yo1 + .58, 0, .20, 'pietra', _OSP_PEP, liv=0)
    for _dx in (-.34, .34):
        _po.tornio(_mc + _dx, -.12, _yo1 + .58, [(.07, 0), (.055, 1.35), (.085, 1.52)], _OSP_PEP, 8, tipo='pietra', liv=0)
    # Ghiera + 1 colonnina centrale per ogni bifora ogivale inferiore
    _po.ghiera(ap(_mc, 1.55, _yop + .45, _yop + 2.35, r=.76), .18, 0, .12, _OSP_PEP, 12)
    _po.tornio(_mc, -.12, _yop + .45, [(.065, 0), (.05, 1.05), (.08, 1.22)], _OSP_PEP, 8, tipo='pietra', liv=0)

# Cantonata angolare in conci di peperino a vista + marcapiano + cornicione/gronda sporgente
_po.box(0, .65, _yo0, _yotop, 0, .12, 'pietra', _OSP_PEP, facce='fsd')
_po.box(_Lo - .65, _Lo, _yo0, _yotop, 0, .12, 'pietra', _OSP_PEP, facce='fsd')
_po.box(0, _Lo, _yo1 + .10, _yo1 + .28, 0, .14, 'pietra', _OSP_PEP, liv=0)
_po.gronda(_yotop + .06, .62, '#5a493c', '#986547')

# Fianco ovest dell'Ospedale Vecchio (lato ponte verso Piazza San Lorenzo): (-359.5, 285.65) -> (-361.75, 291.1)
_po2 = Pezzo('OspFianco', (-359.5, 285.65), (-361.75, 291.1), '#e7dfd0')
_po2.parete(0, _po2.L, _yo0, _yop + .2, 'pietra', _OSP_PEP)
_po2.parete(0, _po2.L, _yop + .2, _yotop, 'intonaco', _OSP_INT, [
    ap(_po2.L * .5, 1.75, _yo1 + .55, _yo1 + 2.95, r=.85, inc=.38, telaio='#2a2724', cor='semplice', tc=_OSP_SC, l=.20)
])
_po2.apri(ap(_po2.L * .5, 1.75, _yo1 + .55, _yo1 + 2.95, r=.85, inc=.38, telaio='#2a2724', cor='semplice', tc=_OSP_SC, l=.20), _Ro, _OSP_INT)
_po2.ghiera(ap(_po2.L * .5, 1.75, _yo1 + .55, _yo1 + 2.95, r=.85), .20, 0, .12, _OSP_PEP, 12)
_po2.gronda(_yotop + .06, .58, '#5a493c', '#986547')

# ---------------- 2. ALA DESTRA ARRETRATA DELL'OSPEDALE VECCHIO (ED 6210) ----------------
# Fronte verso valle/ponte (a destra nella foto): (-353.55, 271.35) -> (-359.5, 285.65), L=15.54 m
_pa = Pezzo('OspAla', (-353.55, 271.35), (-359.5, 285.65), '#e7dfd0')
_Ra = random.Random(6210)
_La = _pa.L
_ya0 = -11.2; _yatop = 4.9
_ops_a = []
for _k in range(5):
    _mc = 1.6 + _k * ((_La - 3.2) / 4.0)
    # Finestre ad arco a tutto sesto su 2 livelli + loggetta ad archetti sotto gronda (da foto!)
    _ops_a.append(ap(_mc, 1.05, -3.5, -1.8, r=.50, inc=.32, telaio='#2f2a26', cor='semplice', tc=_OSP_SC, l=.14))
    _ops_a.append(ap(_mc, 1.10, -.2, 1.85, r=.54, inc=.34, telaio='#2f2a26', cor='semplice', tc=_OSP_SC, l=.16))
    _ops_a.append(ap(_mc, 1.25, 2.95, 4.15, r=.45, inc=.55, telaio='#1f1d1b', cor='semplice', tc=_OSP_SC, l=.12))
_pa.parete(0, _La, _ya0, -4.4, 'pietra', _OSP_PEP)
_pa.parete(0, _La, -4.4, _yatop, 'intonaco', _OSP_INT, _ops_a)
for _o in _ops_a: _pa.apri(_o, _Ra, _OSP_INT)
_pa.box(0, .75, _ya0, _yatop, 0, .12, 'pietra', _OSP_PEP, facce='fsd')
_pa.gronda(_yatop + .06, .52, '#5a493c', '#986547')

# ---------------- 3. PALAZZO FARNESE — FACCIATA SUL PONTE DEL DUOMO (ED 2711) ----------------
# Fronte nord verso il Ponte del Duomo: (-349.65, 311.6) -> (-362.8, 308.65), L=13.48 m + (-363.4, 308.85) -> (-370.35, 307.35), L=7.11 m
# Intonaco bianco-crema pulito (#ebe6da) e finestre alte rettangolari incorniciate in peperino SENZA persiane scure (come nella foto Street View!)
for _fi, (_fa, _fb, _na) in enumerate([
    ((-349.65, 311.6), (-362.8, 308.65), 4),
    ((-363.4, 308.85), (-370.35, 307.35), 2),
]):
    _pf = Pezzo(f'FarnPonte{_fi}', _fa, _fb, '#ebe6da')
    _Rf = random.Random(2711 + _fi)
    _Lf = _pf.L
    _yf0 = -14.2; _yfp = -3.8; _yftop = 5.27
    _pf_ops = []
    _p_f = _Lf / _na
    for _k in range(_na):
        _mc = (_k + .5) * _p_f
        # Due ordini regolari di finestre alte rinascimentali in peperino SENZA persiane esterne!
        _pf_ops.append(ap(_mc, 1.18, _yfp + 1.8, _yfp + 4.1, inc=.28, telaio='#dcd6c8', cor='semplice', tc=_FAR_PEP, l=.18))
        _pf_ops.append(ap(_mc, 1.18, _yfp + 5.4, _yfp + 7.7, inc=.28, telaio='#dcd6c8', cor='semplice', tc=_FAR_PEP, l=.18))
    _pf.parete(0, _Lf, _yf0, _yfp + .4, 'pietra', _FAR_PEP)
    _pf.parete(0, _Lf, _yfp + .4, _yftop, 'intonaco', _FAR_INT, _pf_ops)
    for _o in _pf_ops: _pf.apri(_o, _Rf, _FAR_INT)
    _pf.box(0, _Lf, _yfp + 4.95, _yfp + 5.15, 0, .14, 'pietra', _FAR_PEP, liv=0)
    _pf.cornice(0, _Lf, _yftop, .38, .45, _FAR_PEP, giro=False)
    _pf.gronda(_yftop + .38, .50, '#5a493c', '#986547')

# Palazzo d'angolo ovest del Ponte lato Duomo (ED 2679, a sinistra in Street View: bianco-crema con finestre in peperino senza persiane)
_pe = Pezzo('DuomoAng', (-388.4, 298.35), (-403.55, 292.75), '#ebe6da')
_Re = random.Random(2679)
_Le = _pe.L; _ye0 = -8.6; _yep = -2.2; _yetop = 9.17
_pe_ops = []
for _k in range(5):
    _mc = 1.6 + _k * ((_Le - 3.2) / 4.0)
    _pe_ops.append(ap(_mc, 1.15, _yep + 2.4, _yep + 4.6, inc=.26, telaio='#dcd6c8', cor='semplice', tc=_FAR_PEP, l=.16))
    _pe_ops.append(ap(_mc, 1.15, _yep + 6.0, _yep + 8.2, inc=.26, telaio='#dcd6c8', cor='semplice', tc=_FAR_PEP, l=.16))
_pe.parete(0, _Le, _ye0, _yep + .8, 'pietra', _FAR_PEP)
_pe.parete(0, _Le, _yep + .8, _yetop, 'intonaco', _FAR_INT, _pe_ops)
for _o in _pe_ops: _pe.apri(_o, _Re, _FAR_INT)
_pe.cornice(0, _Le, _yetop, .38, .44, _FAR_PEP, giro=False)
_pe.gronda(_yetop + .38, .48, '#5a493c', '#986547')
print('landmark_ospedale: Ospedale Vecchio (ED 6208/6210) e Palazzo Farnese (ED 2711/2679) scolpiti 1:1', flush=True)
