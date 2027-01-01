# Edificio residenziale in Via dei Monti Cimini 60 (ED 980) e condominio contiguo (ED 979), modellati 1:1 con precisione da geometra.
# Nessuna etichetta pubblica; sostituiscono integralmente le facciate procedurali tramite fronte=True sui vertici reali di viterbo-carta.bin.

BIA_C = lin('#e2e5e6')   # intonaco bianco-ghiaccio
GRG_C = lin('#6a727a')   # parapetti balconi grigio ardesia-antracite
GRG_L = lin('#90979e')   # copertine e cornicioni grigio chiaro
TUF_C = lin('#947458')   # muro di cinta in blocchi di tufo bruno-caldo
VER_C = lin('#21452b')   # ringhiere e cancelli verde scuro
ROS_C = lin('#9a4a36')   # cortina mattoni rosso-terracotta del condominio contiguo (ED 979)
BIA_I = '#d8dce0'        # tapparelle/infissi chiari

# Quote di riferimento comuni per ED 980 (3 piani + piano terra / pilotis)
_R980 = random.Random(980)
_T0 = max(suolo(1416, 648), suolo(1408, 654))
_G0 = _T0 - 1.2
_PT = 2.95               # piano terra / pilotis
_FH = 2.90               # altezza netta di ciascuno dei 3 piani
_TOP = _T0 + _PT + 3 * _FH + 0.35

# 1) Ala sinistra ED 980: [1423.85, 642.35] -> [1420.45, 645.05] (L=4.34 m) — colonna di 3 finestre singole
p = Pezzo('Cim60A', (1423.85, 642.35), (1420.45, 645.05), '#e2e5e6', fronte=True)
O = [ap(p.L * 0.52, 1.18, _T0 + _PT + f * _FH + 0.92, _T0 + _PT + f * _FH + 2.30, 'f', telaio='#4a4e54', dav=0.10, inc=0.22) for f in range(3)]
p.parete(0, p.L, _G0, _TOP, 'intonaco', BIA_C, O)
for o in O:
    p.apri(o, _R980, BIA_C)
p.cornice(0, p.L, _TOP - 0.28, 0.32, 0.38, GRG_L, giro=False, tipo='cemento')

# 2) Blocco balconi sinistro ED 980: [1419.9, 644.4] -> [1413.65, 649.3] (L=7.94 m) — 3 ordini di balconi pieni grigio ardesia + veranda vetrata al 3° piano
p = Pezzo('Cim60B', (1419.9, 644.4), (1413.65, 649.3), '#e2e5e6', fronte=True)
O = []
for f in range(3):
    yf = _T0 + _PT + f * _FH
    O.append(ap(p.L * 0.28, 1.45, yf + 0.15, yf + 2.35, 'f', telaio='#555a60', dav=0, inc=0.24))
    O.append(ap(p.L * 0.72, 1.45, yf + 0.15, yf + 2.35, 'f', telaio='#555a60', dav=0, inc=0.24))
p.parete(0, p.L, _G0, _TOP, 'intonaco', BIA_C, O)
for o in O:
    p.apri(o, _R980, BIA_C)
for f in range(3):
    yf = _T0 + _PT + f * _FH
    # Soletta + parapetto pieno grigio ardesia sporgente 1.25 m
    p.box(0.08, p.L - 0.08, yf - 0.06, yf + 0.16, 0.0, 1.28, 'cemento', GRG_L, facce='fsdab')
    p.box(0.08, p.L - 0.08, yf + 0.16, yf + 1.12, 1.14, 1.28, 'cemento', GRG_C, facce='fsda')
    for xlat in (0.08, p.L - 0.22):
        p.box(xlat, xlat + 0.14, yf + 0.16, yf + 1.12, 0.0, 1.14, 'cemento', GRG_C, facce='fsda')
    # Veranda vetrata all'ultimo piano (f == 2) come nelle foto Street View
    if f == 2:
        p.box(0.20, p.L - 0.20, yf + 1.12, yf + 2.55, 1.16, 1.22, 'vetro', lin('#8aa0b2'), facce='f')
        for xm in (0.20, p.L * 0.34, p.L * 0.66, p.L - 0.20):
            p.box(xm - 0.04, xm + 0.04, yf + 1.12, yf + 2.58, 1.14, 1.26, 'metallo', GRG_L, facce='fsd', liv=0)
p.cornice(0, p.L, _TOP - 0.28, 0.32, 0.48, GRG_L, giro=False, tipo='cemento')

# 3) Rientro centrale ED 980: [1414.95, 651.0] -> [1413.15, 652.4] (L=2.28 m) — finestre strette vano scala
p = Pezzo('Cim60C', (1414.95, 651.0), (1413.15, 652.4), '#e2e5e6', fronte=True)
O = [ap(p.L * 0.5, 0.88, _T0 + _PT + f * _FH + 0.90, _T0 + _PT + f * _FH + 2.15, 'f', telaio='#4a4e54', dav=0.08, inc=0.20) for f in range(3)]
p.parete(0, p.L, _G0, _TOP, 'intonaco', BIA_C, O)
for o in O:
    p.apri(o, _R980, BIA_C)
p.cornice(0, p.L, _TOP - 0.28, 0.32, 0.35, GRG_L, giro=False, tipo='cemento')

# 4) Blocco balconi destro ED 980: [1411.85, 650.7] -> [1405.55, 655.55] (L=7.95 m) — portico/pilotis aperto al PT + 3 ordini di balconi grigio ardesia
p = Pezzo('Cim60D', (1411.85, 650.7), (1405.55, 655.55), '#e2e5e6', fronte=True)
# Pilotis al piano terra (due grandi varchi carrabili con pilastri bianchi quadrati)
O0 = [
    ap(p.L * 0.27, 2.75, _T0 - 0.15, _T0 + _PT - 0.18, 'n', inc=2.4, dav=0),
    ap(p.L * 0.73, 2.75, _T0 - 0.15, _T0 + _PT - 0.18, 'n', inc=2.4, dav=0),
]
O1 = []
for f in range(3):
    yf = _T0 + _PT + f * _FH
    O1.append(ap(p.L * 0.28, 1.45, yf + 0.15, yf + 2.35, 'f', telaio='#555a60', dav=0, inc=0.24))
    O1.append(ap(p.L * 0.72, 1.45, yf + 0.15, yf + 2.35, 'f', telaio='#555a60', dav=0, inc=0.24))
p.parete(0, p.L, _G0, _TOP, 'intonaco', BIA_C, O0 + O1)
for o in O0 + O1:
    p.apri(o, _R980, BIA_C)
# Pilastri bianchi del portico
for xp in (0.28, p.L * 0.50, p.L - 0.28):
    p.box(xp - 0.24, xp + 0.24, _G0, _T0 + _PT, -0.35, 0.08, 'cemento', BIA_C, facce='fsd')
for f in range(3):
    yf = _T0 + _PT + f * _FH
    p.box(0.08, p.L - 0.08, yf - 0.06, yf + 0.16, 0.0, 1.28, 'cemento', GRG_L, facce='fsdab')
    p.box(0.08, p.L - 0.08, yf + 0.16, yf + 1.12, 1.14, 1.28, 'cemento', GRG_C, facce='fsda')
    for xlat in (0.08, p.L - 0.22):
        p.box(xlat, xlat + 0.14, yf + 0.16, yf + 1.12, 0.0, 1.14, 'cemento', GRG_C, facce='fsda')
p.cornice(0, p.L, _TOP - 0.28, 0.32, 0.48, GRG_L, giro=False, tipo='cemento')

# 5) Ala destra ED 980: [1406.1, 656.15] -> [1402.4, 658.8] (L=4.55 m) — colonna finestre singole con tapparelle chiare
p = Pezzo('Cim60E', (1406.1, 656.15), (1402.4, 658.8), '#e2e5e6', fronte=True)
O = [ap(p.L * 0.50, 1.22, _T0 + _PT + f * _FH + 0.92, _T0 + _PT + f * _FH + 2.30, 'f', telaio='#787e84', dav=0.10, inc=0.22) for f in range(3)]
p.parete(0, p.L, _G0, _TOP, 'intonaco', BIA_C, O)
for o in O:
    p.apri(o, _R980, BIA_C)
p.cornice(0, p.L, _TOP - 0.28, 0.32, 0.38, GRG_L, giro=False, tipo='cemento')

# 6) Muro di cinta in blocchi di tufo + ringhiera verde + cancello pedonale e grande cancello carrabile verde davanti a ED 980
p = Pezzo('Cim60M', (1422.5, 639.0), (1400.2, 655.6), '#947458', fronte=False)
L_m = p.L
ym0 = min(p.terra(0), p.terra(L_m / 2), p.terra(L_m)) - 0.5
ym1 = max(p.terra(0), p.terra(L_m / 2), p.terra(L_m))
# Tratto sinistro muro di tufo (0 -> 13.8 m) con ringhiera verde sopra
p.box(0.0, 13.8, ym0, ym1 + 1.55, -0.22, 0.22, 'conci', TUF_C, facce='frsda')
p.box(0.0, 13.8, ym1 + 1.55, ym1 + 1.67, -0.26, 0.26, 'cemento', GRG_L, facce='frsda')
p.box(0.1, 13.7, ym1 + 1.67, ym1 + 2.28, -0.03, 0.03, 'ringhiera', VER_C, facce='f', liv=0)
p.solido(0.0, 13.8, ym0, ym1 + 1.67, -0.26, 0.26)
# Cancelletto pedonale verde (13.8 -> 15.1 m) + pilastro in tufo (15.1 -> 16.0 m)
p.box(13.8, 15.1, ym1 + 0.05, ym1 + 1.72, -0.03, 0.03, 'ringhiera', VER_C, facce='f', liv=0)
p.box(15.1, 16.0, ym0, ym1 + 1.82, -0.28, 0.28, 'conci', TUF_C, facce='frsda')
p.box(15.1, 16.0, ym1 + 1.82, ym1 + 1.94, -0.32, 0.32, 'cemento', GRG_L, facce='frsda')
# Grande cancello carrabile verde a due ante (16.0 -> 20.6 m) con cartello giallo passo carrabile
p.box(16.0, 20.6, ym1 + 0.06, ym1 + 1.76, -0.04, 0.04, 'ringhiera', VER_C, facce='f', liv=0)
p.box(18.05, 18.55, ym1 + 1.15, ym1 + 1.48, 0.04, 0.07, 'cemento', lin('#e4b828'), facce='f', liv=0)
# Pilastro destro e muro di tufo fino al confine (20.6 -> L_m)
p.box(20.6, L_m, ym0, ym1 + 1.65, -0.24, 0.24, 'conci', TUF_C, facce='frsda')
p.box(20.6, L_m, ym1 + 1.65, ym1 + 1.77, -0.28, 0.28, 'cemento', GRG_L, facce='frsda')
p.solido(20.6, L_m, ym0, ym1 + 1.77, -0.28, 0.28)
# Cespugli di pampa grass e siepe verde dietro il muro di tufo (come nelle foto Street View)
pianta(p, 9.2, ym1 + 1.1, -0.8, 1.35, 4, 1.35, '#d8cdb0')
pianta(p, 11.4, ym1 + 1.1, -0.8, 1.25, 4, 1.30, '#d4c8aa')
for xm in (2.0, 4.5, 7.0, 12.6):
    pianta(p, xm, ym1 + 1.2, -0.5, 0.72, 4, 0.95)

# 7) Condominio rosso contiguo (ED 979): [1403.05, 659.25] -> [1367.85, 686.55] (L=44.55 m, h=14.7 m) — cortina rossa + fasce chiare + balconi a ringhiera
p = Pezzo('Cim60R', (1403.05, 659.25), (1367.85, 686.55), '#9a4a36', fronte=True)
R979 = random.Random(979)
t9 = max(p.terra(0), p.terra(p.L / 2), p.terra(p.L))
g9 = t9 - 1.4
top9 = t9 + 14.3
nc9 = 12
w9 = p.L / nc9
O9 = []
for f in range(4):
    yf = t9 + 0.6 + f * 3.15
    for i in range(nc9):
        m = (i + 0.5) * w9
        ha_b = (i % 3 == 1) and f >= 1
        O9.append(ap(m, 1.35 if ha_b else 1.20, yf + (0.20 if ha_b else 0.95), yf + 2.45, 'f', telaio='#d8dce0', dav=0.10, inc=0.22))
p.parete(0, p.L, g9, top9, 'mattone', ROS_C, O9)
for o in O9:
    p.apri(o, R979, ROS_C, 'mattone')
# Fasce marcapiano chiare e balconi con ringhiere scure
for f in range(1, 4):
    yf = t9 + 0.6 + f * 3.15
    p.box(0, p.L, yf - 0.08, yf + 0.14, 0, 0.10, 'cemento', GRG_L, facce='fab')
    for i in range(nc9):
        if i % 3 != 1:
            continue
        m = (i + 0.5) * w9
        p.box(m - 1.65, m + 1.65, yf - 0.06, yf + 0.14, 0, 1.12, 'cemento', GRG_L, facce='fsdab')
        p.box(m - 1.65, m + 1.65, yf + 0.14, yf + 1.06, 1.08, 1.12, 'ringhiera', FERRO, facce='fsd', liv=0)
p.cornice(0, p.L, top9 - 0.32, 0.36, 0.50, GRG_L, giro=False, tipo='cemento')
