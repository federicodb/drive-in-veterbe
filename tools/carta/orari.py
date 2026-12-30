"""Mezzi pubblici veri: percorsi (relazioni OpenStreetMap, forme GTFS Cotral) e orari ufficiali, ritagliati sull'area di gioco → public/data/viterbo-orari.json
Fonti, tutte rilette il 29/12/2026: PDF «Info linee» Francigena s.r.l. in vigore dal 15/09/2026; GTFS Cotral bus e ferrovie (cotralspa.it/open-data); treni FL3 e Viterbo–Attigliano–Orte da ViaggiaTreno (30/12, 2/1, 3/1).
Minuti dalla mezzanotte all'ingresso nell'area. Per le linee che nascono fuori area l'ingresso è STIMATO dalla distanza percorsa a 24 km/h."""
import csv, io, zipfile, collections, sys
from base import *
F = f'{FONTI}/ferro'; A = box(AREA[0] + 4, AREA[1] + 4, AREA[2] - 4, AREA[3] - 4); hm = lambda s: (lambda a: int(a[0]) * 60 + int(a[1]))(s.replace('.', ':').split(':')); L_ = lambda s: [hm(x) for x in s.split()]; ogni = lambda a, p, n: [hm(a) + p * i for i in range(n)]
# ---------- Francigena: partenze dal capolinea del verso indicato
FR = {('1C', 'Sacrario → Salamaro'): L_('7:35 8:15 8:55 10:10 10:45 11:20 12:30 15:15 16:25 17:35 18:45'), ('1C', 'Salamaro → Sacrario'): L_('7:10 7:50 8:35 9:15 10:30 11:05 11:40 12:50 15:35 16:45 17:55 19:05'),
 ('A', 'Circolare Barco'): [hm('7:20')] + ogni('7:55', 50, 15), ('B', 'Circolare Barco'): ogni('7:30', 50, 15),
 ('2', 'Sacrario → Monterazzano'): L_('7:00 8:00 8:35 9:30 10:10 10:50 12:00 14:15 15:15 16:10 17:55 18:50'), ('2', 'Monterazzano → Sacrario'): L_('7:30 8:20 9:05 9:50 10:30 11:20 12:20 14:45 15:35 16:40 18:15 19:20'),
 ('5', 'Sacrario → Grotte Santo Stefano'): L_('6:25 6:35 7:55 9:30 11:00 13:25 13:45 14:15 16:10 17:30 19:20'), ('5', 'Grotte Santo Stefano → Sacrario'): L_('7:15 8:50 10:25 11:55 14:20 14:35 15:05 16:40 18:25 20:15'),
 ('6', 'Sacrario → Bagnaia'): L_('7:05 7:15 8:00 8:40 10:00 11:00 11:50 13:20 14:15 15:10 16:10 17:00 18:20 19:50'), ('6', 'Bagnaia → Sacrario'): L_('7:25 7:30 8:20 9:05 10:20 11:20 12:15 13:45 14:40 15:30 16:35 17:25 18:40 20:15'),
 ('8', 'Sacrario → Tobia'): L_('6:55 9:15 11:00 14:15 16:10 18:20 19:00'), ('8', 'Tobia → Sacrario'): L_('7:15 9:50 11:35 14:35 16:45 18:40 19:35'),
 ('9', 'Circolare Sacrario'): L_('7:00 7:30 8:50 9:30 10:00 10:30 11:00 11:30 12:00 12:50 13:30 14:15 15:00 16:10 16:30 17:00 17:30 18:00 18:30 19:10'),
 ('11', 'Terminal Riello → San Martino'): L_('6:35 7:55 8:10 9:15 10:00 11:10 11:40 13:00 14:05 15:05 16:10 16:40 17:25 18:10 19:30'), ('11', 'San Martino'): L_('7:15 8:30 8:45 9:50 10:35 11:45 12:15 13:35 14:40 15:40 16:45 17:15 18:00 18:45 20:05'),
 ('12', "Sacrario → Sant'Angelo"): L_('6:20 8:00 12:00 14:15 16:10 18:00'), ('12', "Sant'Angelo → Sacrario"): L_('6:55 8:50 12:50 15:05 17:00 18:50'), ('14', 'Circolare Sacrario'): L_('8:05 9:50 11:05 12:50 15:00 16:40 18:00 19:15'),
 ('6F', 'Terminal Riello → Bagnaia'): L_('8:00 9:50 11:05 15:00 17:20'), ('6F', 'Bagnaia → Terminal'): L_('8:25 10:05 11:20 15:15 17:35'), ('11F', 'Terminal Riello → San Martino'): L_('8:45 12:40 18:10'), ('11F', 'San Martino'): L_('9:20 12:55 17:05 18:30')}
NAV = ogni('7:00', 50, 16)      # navetta Riello – Ospedale Santa Rosa: dentro l'area fa la strada della linea 11
def catena(W):                  # tronchi in ordine: si girano perché si tocchino
    o = []
    for i, w in enumerate(W):
        w = list(w)
        if not o:
            if len(W) > 1 and min(math.dist(w[0], q) for q in (W[1][0], W[1][-1])) < min(math.dist(w[-1], q) for q in (W[1][0], W[1][-1])): w.reverse()
        elif math.dist(o[-1], w[-1]) < math.dist(o[-1], w[0]): w.reverse()
        if o and math.dist(o[-1], w[0]) > 60: return o, i
        o += w if not o else w[1:] if math.dist(o[-1], w[0]) < .5 else w
    return o, len(W)
def dentro_(P):                 # pezzi dentro l'area con la distanza d'ingresso
    l = LineString(P); g = l.intersection(A); g = [q for q in getattr(g, 'geoms', [g]) if q.length > 250]; from shapely.ops import linemerge
    g = linemerge(g) if len(g) > 1 else (g[0] if g else None)
    return [] if g is None else [(q, l.project(Point(q.coords[0]))) for q in getattr(g, 'geoms', [g]) if q.length > 250], l.length
BUS = []; usate = set()
def metti(li, ge, no, P, FE, corse, off=0):
    q = LineString(P).simplify(1.2); BUS.append(dict(l=li, g=ge, n=no, p=[[round(x, 1), round(z, 1)] for x, z in q.coords], f=[[a, round(x, 1), round(z, 1)] for a, x, z in FE], c={k: sorted({int(round(t + off)) for t in v}) for k, v in corse.items() if v}))
R = [e for e in json.load(open(f'{F}/rotte.json'))['elements'] if e['type'] == 'relation']
for e in R:
    t = e['tags']
    if t.get('operator') != 'Francigena': continue
    k = next((k for k in FR if k[0] == t.get('ref') and k[1].split(' → ')[0] in t['name'].split('→')[0].split('=>')[0] and (len(k[1].split(' → ')) < 2 or k[1].split(' → ')[1] in t['name'])), None)
    if not k: continue
    W = [[pj(p) for p in m['geometry']] for m in e['members'] if m['type'] == 'way' and m.get('geometry') and m.get('role', '') in ('', 'forward', 'backward', 'route')]
    if not W: continue
    P, n = catena(W); FE = [(m, pj(m)) for m in e['members'] if m['type'] == 'node' and 'lat' in m]
    if n < len(W): print('  catena interrotta', t['ref'], t['name'], n, 'su', len(W)); 
    ll = LineString(P).length; key = (k, round(ll / 50))
    if k in usate and t['ref'] != 'B': continue
    if k in usate: continue
    pz, tot = dentro_(P)
    if not pz: continue
    usate.add(k)
    for q, s0 in pz:
        fe = []; 
        for m, p in FE:
            if q.distance(Point(p)) < 25 and not any(math.dist(p, f[1:]) < 15 for f in fe): fe.append(('', *p))
        giorni = {'d': FR[k]} if t['ref'].endswith('F') else {'f': FR[k], 's': FR[k]}
        metti(t['ref'].rstrip('F') if t['ref'] != '1C' else '1', 'F', t['name'].split('(', 1)[-1].rstrip(')'), q.coords, fe, giorni, s0 / 400)
        if k == ('11', 'Terminal Riello → San Martino'): metti('N', 'F', 'Navetta ospedale Santa Rosa', q.coords, fe, {'f': NAV, 's': NAV}, s0 / 400)
print('Francigena', len(BUS), 'mancano', [k for k in FR if k not in usate])
# ---------- Cotral
Z = zipfile.ZipFile(f'{F}/gb/b.zip'); leggi = lambda z, n: csv.reader(io.TextIOWrapper(z.open(n), 'utf-8-sig'))
def tab(z, n): r = leggi(z, n); h = next(r); return [dict(zip(h, x)) for x in r]
ST = {}
for s in tab(Z, 'stops.txt'):
    x, z = pj(dict(lat=float(s['stop_lat']), lon=float(s['stop_lon'])))
    if A.contains(Point(x, z)): ST[s['stop_id']] = (s['stop_name'], x, z)
RT = {r['route_id']: r for r in tab(Z, 'routes.txt')}; gi = {}
for c in tab(Z, 'calendar.txt'): gi[c['service_id']] = {('d' if d == 'sunday' else 's' if d == 'saturday' else 'f') for d in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday') if c[d] == '1'} if c['end_date'] >= '20261229' else set()
fer = [c['service_id'] for c in tab(Z, 'calendar.txt') if c['wednesday'] == '1' and c['end_date'] >= '20261229']; PA = collections.defaultdict(list); r = leggi(Z, 'stop_times.txt'); h = next(r); iT, iS, iQ, iD = (h.index(k) for k in ('trip_id', 'stop_id', 'stop_sequence', 'departure_time'))
for x in r:
    if x[iS] in ST: PA[x[iT]].append((int(x[iQ]), x[iS], hm(x[iD])))
G = {}; SH = {}
for t in tab(Z, 'trips.txt'):
    if t['trip_id'] not in PA: continue
    s = t['service_id']; g = {'f'} if s in fer else gi.get(s, set()) - {'f'}
    if not g: continue
    v = sorted(PA[t['trip_id']]); f = [q[1] for q in v]
    if len(v) < 2 and t['shape_id'] == '': continue
    k = (t['shape_id'], tuple(f)); e = G.setdefault(k, dict(t=t, c=collections.defaultdict(list), f=f)); [e['c'][d].append(v[0][2]) for d in g]
vuole = {k[0] for k in G}; r = leggi(Z, 'shapes.txt'); h = next(r); iI, iA, iO, iQ = (h.index(k) for k in ('shape_id', 'shape_pt_lat', 'shape_pt_lon', 'shape_pt_sequence')); SH = collections.defaultdict(list)
for x in r:
    if x[iI] in vuole: SH[x[iI]].append((int(x[iQ]), float(x[iA]), float(x[iO])))
UN = {}
for (sh, f), e in G.items(): # corse con lo stesso percorso dentro l'area insieme
    P = [pj(dict(lat=a, lon=o)) for _, a, o in sorted(SH[sh])]
    if len(P) < 2: continue
    pz, _ = dentro_(P)
    if not pz: continue
    q, s0 = max(pz, key=lambda a: a[0].length); a, b = q.coords[0], q.coords[-1]; k = (f, round(a[0] / 60), round(a[1] / 60), round(b[0] / 60), round(b[1] / 60)); no = (e['t'].get('trip_headsign') or RT[e['t']['route_id']]['route_long_name']).split('#')[0].strip(); s1 = max(0, q.project(Point(ST[f[0]][1:]))); u = UN.setdefault(k, dict(q=q, f=f, c=collections.defaultdict(list), n=collections.Counter())); u['n'][no] += 1
    for d, v in e['c'].items(): u['c'][d] += [t - s1 / 400 for t in v]
n0 = len(BUS)
for u in UN.values(): metti('Cotral', 'C', u['n'].most_common(1)[0][0].title(), u['q'].coords, [(ST[i][0].title(), *ST[i][1:]) for i in u['f']], u['c'])
print('Cotral percorsi', len(BUS) - n0, 'corse feriali', sum(len(b['c'].get('f', [])) for b in BUS[n0:]), 'sabato', sum(len(b['c'].get('s', [])) for b in BUS[n0:]), 'domenica', sum(len(b['c'].get('d', [])) for b in BUS[n0:]))
# ---------- ferrovia
V = json.load(open(f'{F}/vt.json')); T = {}
for g, s, d, n, h_, alt, cat, bn in V:
    k = ({'Wed': 'f', 'Sat': 's', 'Sun': 'd'}[g], n); T.setdefault(k, {})[('PF' if s == 'S08304' else 'PR') + ('p' if d == 'partenze' else 'a')] = (hm(h_), alt.title())
TR = []
for (g, n), v in sorted(T.items()):
    pf, pr = v.get('PFp'), v.get('PRp'); 
    if str(n).startswith(('45', '49')) : TR.append(dict(l='VA', g=g, n=n, v='su' if pf else 'giu', a=(pf or v['PFa'])[0], nome=(pf or v['PFa'])[1])); continue       # Attigliano – Orte
    sud = 'PFp' in v or ('PRp' in v and 'Roma' in v['PRp'][1]); d = dict(l='FL3', g=g, n=n, v='sud' if sud else 'nord')
    if sud: d.update(pf=pf and pf[0], pr=pr and pr[0], nome=(pr or pf)[1])
    else: d.update(pr=(v.get('PRa') or v.get('PRp') or [None])[0], pf=v.get('PFa') and v['PFa'][0], nome='Viterbo Porta Fiorentina' if 'PFa' in v or 'PRp' in v else 'Viterbo Porta Romana', da=(v.get('PRa') or v.get('PFa'))[1])
    TR.append(d)
Z = zipfile.ZipFile(f'{F}/gf/f.zip'); sv = {s['stop_id']: s['stop_name'] for s in tab(Z, 'stops.txt')}; print('fermate RV', [n for n in sv.values() if 'iterbo' in n.lower() or 'agnaia' in n.lower() or 'uercia' in n.lower()]); tp = {t['trip_id']: t for t in tab(Z, 'trips.txt') if t['route_id'] == 'RVEXT'}; tm = collections.defaultdict(list)
for x in tab(Z, 'stop_times.txt'):
    if x['trip_id'] in tp: tm[x['trip_id']].append((int(x['stop_sequence']), sv[x['stop_id']], hm(x['departure_time'])))
cal = {c['service_id']: c for c in tab(Z, 'calendar.txt')}; import datetime
SVD = collections.defaultdict(set)
for c in cal.values():
    a, b = (datetime.date(int(c[k][:4]), int(c[k][4:6]), int(c[k][6:])) for k in ('start_date', 'end_date'))
    while a <= b:
        if c[('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')[a.weekday()]] == '1': SVD[a].add(c['service_id'])
        a += datetime.timedelta(1)
for x in tab(Z, 'calendar_dates.txt'): d = datetime.date(int(x['date'][:4]), int(x['date'][4:6]), int(x['date'][6:])); (SVD[d].add if x['exception_type'] == '1' else SVD[d].discard)(x['service_id'])
gg = {}; 
for d in sorted(SVD, key=lambda d: abs((d - datetime.date(2026, 12, 30)).days)): gg.setdefault('d' if d.weekday() == 6 else 's' if d.weekday() == 5 else 'f', d)
print('giorni scelti per la Roma–Viterbo', gg)
for g, d in gg.items():
    for i, t in tp.items():
        if t['service_id'] not in SVD[d]: continue
        v = sorted(tm[i]); a, b = v[0], v[-1]
        if 'iterbo' in a[1]: TR.append(dict(l='RV', g=g, n=i[-6:], v='su', a=a[2], nome=b[1].title()))
        elif 'iterbo' in b[1]: TR.append(dict(l='RV', g=g, n=i[-6:], v='giu', a=b[2], nome=a[1].title()))
print('treni', collections.Counter((t['l'], t['g'], t['v']) for t in TR)); [print(' ', t) for t in TR[:6]]
json.dump(dict(agg='2026-12-29', bus=BUS, treni=TR), open(sys.argv[1], 'w'), separators=(',', ':'), ensure_ascii=False); import os; print('KB', os.path.getsize(sys.argv[1]) // 1024)
