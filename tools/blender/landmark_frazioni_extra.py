# Fronti 3D reali delle frazioni (La Quercia e Bagnaia), verificati da foto Mapillary (quercia_1.jpg) e Wikimedia Commons (bagnaia_2.jpg).
# Sostituiscono le facciate procedurali generiche con fronte=True sui vertici esatti di viterbo-est-carta.bin.

def _frazione_fronte(nome, a, b, h_muro, tinta_hex, basamento='pietra', bas_hex='#7a6e60', tettoia_coppi=False, balconi_piano=False, timpani=False, n_piani=3, seme=1):
    R = random.Random(seme)
    p = Pezzo(nome, a, b, tinta_hex, fronte=True)
    L = p.L
    g = min(p.terra(0), p.terra(L / 2), p.terra(L)) - 0.8
    t0 = max(p.terra(0), p.terra(L / 2), p.terra(L))
    top = t0 + h_muro
    tin = lin(tinta_hex)
    bas_c = lin(bas_hex)
    pt_h = min(3.7, h_muro * 0.32)
    nf = max(1, n_piani - 1)
    fh = (h_muro - pt_h - 0.45) / nf
    nc = max(2, min(11, int(round(L / 3.4))))
    w = L / nc

    # Aperture piano terra (botteghe / portoni)
    O0 = []
    for i in range(nc):
        m = (i + 0.5) * w
        yt = p.terra(m)
        if i == nc // 2:
            O0.append(ap(m, min(1.55, w * 0.48), yt - 0.1, yt + min(2.75, pt_h - 0.45), 'p', r=0.35 if timpani else 0, inc=0.35, legno='#3d2b1e'))
        else:
            O0.append(ap(m, min(1.85, w * 0.58), yt - 0.05, yt + min(2.65, pt_h - 0.50), 'v' if i % 2 == 0 else 's', inc=0.32))
    p.parete(0, L, g, t0 + pt_h, basamento, bas_c, O0)
    for o in O0:
        p.apri(o, R, bas_c, basamento)
    zoccolo(p, 0.55, 0.08, PEPS)

    # Tettoia sporgente a coppi lungo tutto il piano terra (tipica dell'ingresso di La Quercia, foto Mapillary quercia_1.jpg)
    if tettoia_coppi:
        ytet = t0 + pt_h
        sp = 1.45
        p.quad([(0, ytet + 0.38, 0.02), (L, ytet + 0.38, 0.02), (L, ytet - 0.08, sp), (0, ytet - 0.08, sp)], (0, 0.92, 0.38), 'coppi', lin('#8f5136'), (L, 1.5))
        p.box(0, L, ytet - 0.14, ytet - 0.06, 0.0, sp, 'portone', lin('#4a3525'), facce='fb')
        # Ringhiera bassa sopra la tettoia (come in quercia_1.jpg)
        p.box(0.4, L - 0.4, ytet + 0.38, ytet + 1.12, 0.08, 0.12, 'ringhiera', FERRO, facce='f', liv=0)

    # Piani superiori
    O1 = []
    for f in range(nf):
        yf = t0 + pt_h + f * fh
        for i in range(nc):
            m = (i + 0.5) * w
            ha_bal = balconi_piano and (i % 2 == 1)
            O1.append(ap(m, min(1.25, w * 0.40), yf + (0.25 if ha_bal else 0.95), yf + min(2.45, fh - 0.42), 'f',
                         scuri='#5a3d2b' if not timpani else None, cor=PEP, dav=0.14, inc=0.22))
    tm_su = 'pietra' if basamento == 'pietra' and timpani else 'intonaco'
    p.parete(0, L, t0 + pt_h, top, tm_su, tin, O1)
    for o in O1:
        p.apri(o, R, tin, tm_su)
        if timpani:
            # Timpano triangolare in peperino sopra le finestre nobili (Palazzo Ducale di Bagnaia)
            ym = o['h'] + 0.14
            hw = o['w'] * 0.64
            p.box(o['m'] - hw, o['m'] + hw, ym, ym + 0.14, 0, 0.20, 'pietra', PEPC, facce='fsdab', liv=0)
            p.quad([(o['m'] - hw, ym + 0.14, 0.18), (o['m'] + hw, ym + 0.14, 0.18), (o['m'], ym + 0.48, 0.18), (o['m'], ym + 0.48, 0.18)], (0, 0, 1), 'pietra', PEP, liv=0)

    # Marcapiani e balconi in ferro battuto
    p.cornice(0, L, t0 + pt_h - 0.08, 0.24, 0.18, PEPC if timpani else PEP, giro=False)
    if timpani and nf >= 2:
        p.cornice(0, L, t0 + pt_h + fh - 0.06, 0.20, 0.16, PEPC, giro=False)
    if balconi_piano:
        for f in range(nf):
            yf = t0 + pt_h + f * fh
            for i in range(nc):
                if i % 2 != 1:
                    continue
                m = (i + 0.5) * w
                bw = min(2.4, w * 0.72)
                p.box(m - bw / 2, m + bw / 2, yf + 0.04, yf + 0.22, 0.0, 0.95, 'cemento', lin('#c4bfb4'), facce='fsdab')
                p.box(m - bw / 2, m + bw / 2, yf + 0.22, yf + 1.08, 0.90, 0.95, 'ringhiera', FERRO, facce='fsd', liv=0)

    # Cornicione di gronda sporgente
    p.cornice(0, L, top - 0.35, 0.42, 0.52, PEPC if timpani else PEP, giro=False)

# ================= LA QUERCIA: ingresso Piazza del Santuario (da Mapillary quercia_1.jpg)
# Palazzo giallo-ocra a sinistra (Conad City) con tettoia a coppi su tutto il piano terra
_frazione_fronte('QueCon', (1628.8, -1266.05), (1661.65, -1278.9), 11.4, '#dec182', basamento='pietra', bas_hex='#5e5850', tettoia_coppi=True, balconi_piano=True, n_piani=3, seme=787)
# Palazzina destra ingresso Basilica: basamento in mattoni a cortina rosso-bruno e balconi
_frazione_fronte('QueDes', (1705.6, -1278.95), (1676.65, -1270.7), 10.8, '#d4c3b0', basamento='mattone', bas_hex='#8b5742', balconi_piano=True, n_piani=3, seme=799)
# Proseguimento sinistro verso Piazza della Quercia
_frazione_fronte('QuePza', (1674.95, -1283.95), (1697.1, -1289.45), 9.6, '#d9c5a0', basamento='pietra', bas_hex='#777065', n_piani=3, seme=778)

# ================= BAGNAIA: Palazzo Ducale e Piazza XX Settembre (da Wikimedia bagnaia_2.jpg + carta est)
# Palazzo Ducale di Bagnaia: fronte rinascimentale in peperino scolpito con timpani e portale arcuato
_frazione_fronte('BagDuc', (3967.65, -1048.65), (3972.2, -1025.15), 13.4, '#8d877d', basamento='bugnato', bas_hex='#787269', timpani=True, n_piani=3, seme=321)
# Fronte storico di Piazza XX Settembre in peperino/intonaco caldo con botteghe e balconi
_frazione_fronte('BagPza', (3934.05, -1055.65), (3934.4, -1098.95), 12.2, '#b9a88c', basamento='pietra', bas_hex='#726c63', balconi_piano=True, n_piani=3, seme=1091)
