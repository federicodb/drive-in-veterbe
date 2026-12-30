"""Riempie le file di auto in sosta senza cambiare il modo di parcheggiare di ogni via. I posti rilevati dalle ortofoto (anche quelli irregolari ma preferiti) non si toccano.
Modo (in linea, a pettine, a spina di pesce): prima il tag parking:* di OpenStreetMap, per lato; se manca, quello delle auto viste nelle ortofoto su quel lato della via. Dove OSM dice «no» o le foto non mostrano auto, niente.
Nei parcheggi di OSM (amenity=parking) i posti seguono i corridoi rilevati, con l'orientamento del tag o delle auto già viste. Strisce blu dove fee=yes, gialle dove capacity:disabled (quale posto: STIMATO).
Tolte le auto resta sempre la larghezza delle corsie (LIBERO). Passo e profondità dei posti STIMATI (5,35 m in linea; 2,5 m a pettine e a spina).
uso: soste_fila.py carta.bin [scrivi]   (poi: node tools/percorsi_cuoci.mjs)"""
import gzip, pickle, sys, collections
from base import *
from scipy.spatial import cKDTree
f = sys.argv[1]; d = json.loads(gzip.open(f).read()); S = d['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S; D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); ROAD, INT = D['ROAD'], D['INT']; shapely.prepare(INT); shapely.prepare(ROAD)
PED = ('Corso Italia', 'Via Roma', 'Via San Pellegrino', 'Piazza San Pellegrino', 'Piazza San Lorenzo', 'Piazza del Plebiscito', 'Piazza del Gesù', 'Tangenziale', 'Via Tangenziale Ovest', 'Circonvallazione Giorgio Almirante')
TIPI = ('residential', 'living_street', 'unclassified', 'tertiary', 'secondary', 'primary')
LIBERO = lambda uni, tipo, provato: 3.0 if uni else 5.6 if tipo in ('primary', 'secondary') else 3.6 if provato else 4.6     # metri che restano a chi passa; dove le foto mostrano auto sui due lati ci si alterna, come davvero
R = [r for r in d['strade'] if len(r[12]) > 3]; auto = [r for r in R if r[3]]; L = [LineString(an(r[12])) for r in auto]; TL = STRtree(L)
ped = unary_union([LineString(an(r[12])).buffer(r[6] / S / 2 + 3) for r in R if r[0] in PED[:7] or not r[3] and r[1] in ('pedestrian', 'steps')]); shapely.prepare(ped)
ED = [Polygon(an(e[0][0] if isinstance(e[0][0], list) else e[0])).buffer(.25) for e in d['edifici']]; TE = STRtree(ED); GR = [Polygon(an(g[0])).buffer(1.2) for g in d['gradini'] if len(g[0]) > 5]; TG = STRtree(GR); MU = [LineString(an(m[2])).buffer(.2) for m in d['muri'] if len(m[2]) > 3]; TM = STRtree(MU)
PO = unary_union([Polygon(an(p[0])).buffer(8) for p in d['ponti']]); shapely.prepare(PO)
nn = collections.Counter()
for r in R:
    if r[1] in ('footway', 'path', 'steps', 'cycleway'): continue
    for i, q in enumerate(an(r[12])): nn[(round(q[0] * 4), round(q[1] * 4))] += 2 if 0 < i < len(r[12]) / 2 - 1 else 1
KN = cKDTree(np.array([(a / 4, b / 4) for (a, b), k in nn.items() if k > 2]))
nodi = [e for e in osm() if e['type'] == 'node']; tg = lambda e: e.get('tags') or {}; KS = cKDTree(np.array([pj(e) for e in nodi if tg(e).get('highway') in ('crossing', 'traffic_signals')], float))
via_da = [pj(e) for e in nodi if tg(e).get('highway') == 'bus_stop' or tg(e).get('historic') == 'city_gate']; via_da += [q[1:3] for q in json.load(open(f.replace('carta.bin', 'trasporti.json')))['fermate']]; KV = cKDTree(np.array(via_da, float))
base = [[q[0] / S, q[1] / S, q[2] / 100, q[3]] for q in d['soste']]; KB = cKDTree([p[:2] for p in base]); LU, LA_ = 2.35, 1.0
rett = lambda q, l=LU, w=LA_: Polygon([(q[0] + math.sin(q[2]) * a + math.cos(q[2]) * b, q[1] + math.cos(q[2]) * a - math.sin(q[2]) * b) for a, b in ((-l, -w), (l, -w), (l, w), (-l, w))])
tasselli = {}
def strada(x, z):      # la carreggiata a tasselli: tagliare ogni volta il poligono di tutta la città costa troppo
    k = (int(x // 40), int(z // 40))
    if k not in tasselli: tasselli[k] = shapely.clip_by_rect(ROAD, k[0] * 40 - 14, k[1] * 40 - 14, k[0] * 40 + 54, k[1] * 40 + 54)
    return tasselli[k]
OS = list(osm()); vieosm = [(LineString([pj(g) for g in e['geometry']]), tg(e)) for e in OS if e['type'] == 'way' and tg(e).get('highway') and any(k.startswith('parking:') for k in tg(e)) and len(e.get('geometry') or []) > 1]; TO = STRtree([v[0] for v in vieosm])
def tag(l):
    """{lato: 'no' | modo} dal tag OSM della via che le corre sopra; lato 1 = destra nel verso dei punti della carta"""
    c = l.interpolate(.5, normalized=True); u = {}
    for i in TO.query(c.buffer(4)):
        v, T = vieosm[i]; s = v.project(c); A, B = v.interpolate(max(0, s - 1)), v.interpolate(min(v.length, s + 1)); s = l.project(c); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); q = (B.x - A.x) * (b.x - a.x) + (B.y - A.y) * (b.y - a.y); q /= math.dist((A.x, A.y), (B.x, B.y)) * math.dist((a.x, a.y), (b.x, b.y)) or 1
        if abs(q) < .85: continue
        for k, m in (('right', 1), ('left', -1)):
            t = T.get('parking:' + k) or T.get('parking:both'); o = T.get(f'parking:{k}:orientation') or T.get('parking:both:orientation') or t
            if t == 'no': u[m if q > 0 else -m] = 'no'
            elif o in ('parallel', 'perpendicular', 'diagonal'): u[m if q > 0 else -m] = o
    return u
prove = base + [[x, z, a, 0] for x, z, a, v in json.load(open(f'{FONTI}/soste_larghe.json'))]; KP = cKDTree([p[:2] for p in prove])
def modo(a, ux, uz): k = abs(math.sin(a) * ux + math.cos(a) * uz); return 'parallel' if k > .9 else 'perpendicular' if k < .4 else 'diagonal'
tasselli = {}
def strada(x, z):      # la carreggiata a tasselli: tagliare ogni volta il poligono di tutta la città costa troppo
    k = (int(x // 40), int(z // 40))
    if k not in tasselli: tasselli[k] = shapely.clip_by_rect(ROAD, k[0] * 40 - 14, k[1] * 40 - 14, k[0] * 40 + 54, k[1] * 40 + 54)
    return tasselli[k]
nuovi, celle, C, per = [], collections.defaultdict(list), collections.Counter(), collections.Counter()
def vicine(x, z): return [nuovi[i] for a in (-1, 0, 1) for b in (-1, 0, 1) for i in celle[(int(x // 8) + a, int(z // 8) + b)]]
def posa(q, iv, chi, aria=.6):
    b = rett(q); p = Point(*q[:2])
    if not (AREA[0] < q[0] < AREA[2] and AREA[1] < q[1] < AREA[3]): return C.update(['fuori carta'])
    if ped.intersects(b) or PO.intersects(b): return C.update(['pedonale, ponte'])
    if any(ED[i].intersects(b) for i in TE.query(b)) or any(GR[i].intersects(b) for i in TG.query(b)) or any(MU[i].intersects(b) for i in TM.query(b)): return C.update(['muro, scala, casa'])
    if any(i != iv and L[i].distance(b) < min(1.6, auto[i][6] / S / 2) for i in TL.query(p.buffer(6))): return C.update(['corsia di un\'altra via'])
    if any(rett(base[i], 2.3, 1.0).intersects(b) for i in KB.query_ball_point(q[:2], 5.8)) or any(rett(v, 2.3, .98).intersects(b) for v in vicine(*q[:2])): return C.update(['già occupato'])
    celle[(int(q[0] // 8), int(q[1] // 8))].append(len(nuovi)); nuovi.append([*q, int(INT.contains(p))]); per[chi] += 1; return 1
for iv, (r, l) in enumerate(zip(auto, L)):
    if r[1] not in TIPI or r[0] in PED or r[10] or r[11] >= 0 or l.length < 20: C['via esclusa'] += 1; continue
    uni = r[4]; T = tag(l); viste = {1: [], -1: []}; w = r[6] / S
    for q in (prove[i] for i in {i for s in np.arange(0, l.length, 6) for i in KP.query_ball_point(l.interpolate(s).coords[0], 11)}):
        p = Point(*q[:2]); s = l.project(p); dd = l.distance(p)
        if not 1 < s < l.length - 1 or dd > w / 2 + 2.6 or dd < .8 or TL.nearest(p) != iv: continue
        A, B = l.interpolate(s - 1), l.interpolate(s + 1); m = math.dist((A.x, A.y), (B.x, B.y)) or 1; ux, uz = (B.x - A.x) / m, (B.y - A.y) / m; la = 1 if -uz * (q[0] - A.x) + ux * (q[1] - A.y) > 0 else -1; viste[la].append((s, modo(q[2], ux, uz), q[2], math.atan2(ux, uz)))
    for lato in sorted((1, -1), key=lambda k: -len(viste[k])):
        V = viste[lato]; o = T.get(lato); conta = collections.Counter(v[1] for v in V)
        if o == 'no': C['OSM: divieto'] += 1; continue
        M = o or (conta.most_common(1)[0][0] if len(V) > 2 and conta.most_common(1)[0][1] > .6 * len(V) else None)
        if not M: C['nessuna prova di sosta'] += 1; continue
        chi = 'OSM ' + M if o else 'foto ' + M; giri = [(v[2] - v[3] + math.pi) % (2 * math.pi) - math.pi for v in V if v[1] == 'diagonal']      # a spina: l'angolo è quello visto dall'alto, altrimenti 45° nel verso di marcia
        an_ = 0 if M == 'parallel' else math.pi / 2 if M == 'perpendicular' else (float(np.median([(g + math.pi / 2) % math.pi - math.pi / 2 for g in giri])) if len(giri) > 1 else -lato * math.pi / 4); passo = 5.35 if M == 'parallel' else 2.5 if M == 'perpendicular' else max(2.6, 2.4 / max(.5, abs(math.sin(an_))))
        prof = LU * abs(math.sin(an_)) + LA_ * abs(math.cos(an_)); n = int(l.length / passo); off = (l.length - n * passo) / 2; sv = np.array([v[0] for v in V if v[1] == M] or [1e9])
        for k in range(n):
            s = off + (k + .5) * passo
            if not o and np.abs(sv - s).min() > 16: C['lontano dalle auto viste'] += 1; continue
            c = l.interpolate(s); A, B = l.interpolate(max(0, s - 3)), l.interpolate(min(l.length, s + 3)); m = math.hypot(B.x - A.x, B.y - A.y)
            if m < 5.75: C['curva'] += 1; continue
            ux, uz = (B.x - A.x) / m, (B.y - A.y) / m; nx, nz = -uz * lato, ux * lato; x, z = c.x, c.y
            if KN.query((x, z))[0] < 8 or KS.query((x, z))[0] < 6.5 or KV.query((x, z))[0] < 13: C['incrocio, strisce, fermata'] += 1; continue
            t = []
            for e in (-2, 0, 2) if M == 'parallel' else (-1, 1):       # il ciglio più stretto lungo l'auto
                px, pz = x + ux * e, z + uz * e; g = LineString([(px - nx * 13, pz - nz * 13), (px + nx * 13, pz + nz * 13)]).intersection(strada(px, pz)); g = next((q for q in getattr(g, 'geoms', [g]) if q.distance(Point(px, pz)) < .05), None)
                if g is None or g.is_empty: t = None; break
                t.append(sorted((q[0] - px) * nx + (q[1] - pz) * nz for q in (g.coords[0], g.coords[-1])))
            if not t or max(q[1] for q in t) - min(q[1] for q in t) > 1.2: C['ciglio irregolare'] += 1; continue
            qua, la = min(q[1] for q in t), -max(q[0] for q in t)
            if qua > 9: C['slargo'] += 1; continue
            altre = [-((q[0] - x) * nx + (q[1] - z) * nz) - (1 if abs(math.sin(q[2]) * ux + math.cos(q[2]) * uz) > .9 else 2.2) for q in [base[i] for i in KB.query_ball_point((x, z), 8)] + [q for q in vicine(x, z) if math.dist(q[:2], (x, z)) < 8] if (q[0] - x) * nx + (q[1] - z) * nz < -.8 and abs((q[0] - x) * ux + (q[1] - z) * uz) < 4]
            libero = qua - 2 * prof - .1 + min([la] + altre); provato = bool(T.get(-lato, 'no') != 'no' or len(viste[-lato]) > 2)
            if libero < LIBERO(uni, r[1], provato) or qua - 2 * prof < .6: C['non resta la corsia'] += 1; continue
            if (iv * 7 + int(s / 5.35) * 3 + lato) % 13 == 0: C['passo carrabile'] += 1; continue
            a = math.atan2(ux, uz) + an_; posa([x + nx * (qua - prof - .1), z + nz * (qua - prof - .1), a], iv, chi)
# ---- parcheggi: file lungo i corridoi
def poligono(e):
    try: return make_valid(Polygon([pj(g) for g in e['geometry']]))
    except Exception: return None
PA = [(p, tg(e)) for e in OS if e['type'] == 'way' and tg(e).get('amenity') == 'parking' and tg(e).get('parking', 'surface') in ('surface', 'street_side') and tg(e).get('access') not in ('private', 'no') and len(e.get('geometry') or []) > 3 and (p := poligono(e)) is not None and p.area > 60]
corr = [(LineString(an(r[12])), r[6] / S) for r in R if r[1] == 'service']; TC = STRtree([c[0] for c in corr]); lotti = 0
for P, T in PA:
    if T.get('parking') == 'street_side': continue
    B4 = P.buffer(.4); shapely.prepare(B4); dentro_ = [q for q in base if P.contains(Point(*q[:2]))]; prima = len(nuovi)
    for i in TC.query(P):
        c = corr[i][0]; g = c.intersection(P)
        for h in getattr(g, 'geoms', [g]):
            if h.geom_type != 'LineString' or h.length < 9: continue
            for lato in (1, -1):
                for k in range(int((h.length - 4) / 2.5)):
                    s = 2 + (k + .5) * 2.5; x, z = h.interpolate(s).coords[0]; A, B = h.interpolate(max(0, s - 1.2)), h.interpolate(min(h.length, s + 1.2)); m = math.dist((A.x, A.y), (B.x, B.y)); 
                    if m < 2.3: continue
                    ux, uz = (B.x - A.x) / m, (B.y - A.y) / m; nx, nz = -uz * lato, ux * lato; a0 = math.atan2(ux, uz); vic = [((q[2] - a0 + math.pi / 2) % math.pi) - math.pi / 2 for q in dentro_ if math.dist(q[:2], (x, z)) < 22]; md = collections.Counter(modo(q + a0, ux, uz) for q in vic).most_common(1)
                    if md and md[0][1] > .6 * len(vic) and md[0][0] == 'parallel' and len(vic) > 2: continue         # qui le auto stanno lungo il corridoio: non si cambia
                    d1 = 2.75 + LU; q = [x + nx * d1, z + nz * d1, a0 + math.pi / 2]; b = rett(q, 2.2)
                    if not B4.contains(b) or any(j != i and corr[j][0].distance(b) < 1.9 for j in TC.query(b.buffer(2))) or KN.query((x, z))[0] < 4: C['lotto: non ci sta'] += 1; continue
                    posa(q, -1, 'parcheggi')
    lotti += len(nuovi) > prima
print(len(base), '+', len(nuovi), 'posti; in centro', sum(q[3] & 1 for q in base), '+', sum(q[3] for q in nuovi), '| parcheggi arricchiti', lotti, 'su', len(PA)); print(dict(per)); print(dict(C))
# ---- colore delle strisce: 4 = blu (a pagamento), 8 = giallo (disabili)
tutti = base + nuovi; blu = giallo = 0; cavour = unary_union([LineString(an(r[12])).buffer(r[6] / S / 2 + 1.5) for r in R if r[0] == 'Via Cavour'])
for q in tutti:
    if not q[3] & 14 and (cavour.contains(Point(*q[:2])) or any(T.get('fee') == 'yes' and P.contains(Point(*q[:2])) for P, T in PA)): q[3] |= 4; blu += 1
for P, T in PA:
    n = {'yes': 1}.get(T.get('capacity:disabled'), int(T['capacity:disabled']) if str(T.get('capacity:disabled')).isdigit() else 0); l = sorted((q for q in tutti if P.contains(Point(*q[:2]))), key=lambda q: P.exterior.distance(Point(*q[:2])) if P.geom_type == 'Polygon' else 0)
    if any(q[3] & 8 for q in l): continue
    for q in l[:n]: q[3] = q[3] & 3 | 8; giallo += 1
print('strisce blu', blu, 'gialle', giallo)
if len(sys.argv) > 2:
    d['soste'] = [[*o[:3], q[3]] for o, q in zip(d['soste'], base)] + [[round(x * S), round(z * S), round(a * 100), t] for x, z, a, t in nuovi]; open(f, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':')).encode(), 9)); print('scritta', f)
